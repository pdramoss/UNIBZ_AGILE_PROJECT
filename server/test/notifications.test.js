import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";

const entry = fileURLToPath(new URL("../src/index.js", import.meta.url));

async function freePort() {
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  socket.close();
  await once(socket, "close");
  return port;
}

async function start(cwd, port) {
  const child = spawn(process.execPath, [entry], {
    cwd, env: {...process.env, PORT: String(port), JWT_SECRET: "notifications-test-secret"},
    stdio: ["ignore", "ignore", "pipe"]
  });
  let stderr = "";
  child.stderr.on("data", chunk => { stderr += chunk; });
  for (let attempt = 0; attempt < 100; attempt++) {
    if (child.exitCode !== null) throw new Error(`Server exited: ${stderr}`);
    try {
      if ((await fetch(`http://127.0.0.1:${port}/api/health`)).ok) return child;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  child.kill();
  throw new Error(`Server did not start: ${stderr}`);
}

async function stop(child) {
  if (child.exitCode === null) {
    child.kill();
    await once(child, "exit");
  }
}

const addAdmin = (file, name, email) => {
  const db = new Database(file);
  const id = Number(db.prepare("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'admin')")
    .run(name, email, bcrypt.hashSync("Password1!", 12)).lastInsertRowid);
  db.close();
  return id;
};

test("admin notifications are filtered, scoped, transactional and retractable", async () => {
  const cwd = await mkdtemp(path.join(tmpdir(), "outerheaven-notifications-"));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}/api`;
  const file = path.join(cwd, "data", "outerheaven.db");
  let child;
  const api = async (route, token, method = "GET", body) => {
    const response = await fetch(base + route, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? {Authorization: `Bearer ${token}`} : {})
      },
      ...(body ? {body: JSON.stringify(body)} : {})
    });
    return {status: response.status, data: await response.json()};
  };
  const register = async (name, email) => {
    const {data} = await api("/auth/register", null, "POST", {name, email, password: "Password1!"});
    return {token: data.token, id: data.user.id};
  };
  try {
    child = await start(cwd, port);
    const ana = await register("Ana Test", "ana@example.test");
    const bruno = await register("Bruno Test", "bruno@example.test");
    const carla = await register("Carla Test", "carla@example.test");
    // Ana has a programme, Bruno deliberately leaves his blank.
    await api("/profile", ana.token, "PUT", {name: "Ana Test", programme: "Computer Science", campus: "Bolzano", bio: ""});
    const adminId = addAdmin(file, "OuterHeaven Administrator", "admin@example.test");
    const admin = (await api("/auth/login", null, "POST", {email: "admin@example.test", password: "Password1!"})).data.token;

    // auth
    assert.equal((await api("/admin/students")).status, 401);
    assert.equal((await api("/admin/students", ana.token)).status, 403);
    assert.equal((await api("/admin/notifications", ana.token, "POST", {title: "T", description: "D", recipientIds: [ana.id]})).status, 403);

    // directory: every student, including the one with a blank programme (Review Focus 5)
    const all = (await api("/admin/students", admin)).data;
    assert.equal(all.length, 3);
    assert.ok(all.every(s => s.role === undefined && s.password_hash === undefined));
    assert.ok(all.some(s => s.programme === ""));
    assert.ok(all.some(s => s.programme === "Computer Science"));

    // Review Focus 1: an administrator id is not a valid recipient
    assert.equal((await api("/admin/notifications", admin, "POST", {title: "T", description: "D", recipientIds: [adminId]})).status, 400);
    // transactionality: one bad id writes nothing at all
    assert.equal((await api("/admin/notifications", admin, "POST", {title: "T", description: "D", recipientIds: [ana.id, 999999]})).status, 400);
    assert.equal((await api("/admin/notifications", admin)).data.length, 0);

    // validation
    assert.equal((await api("/admin/notifications", admin, "POST", {title: "", description: "D", recipientIds: [ana.id]})).status, 400);
    assert.equal((await api("/admin/notifications", admin, "POST", {title: "T", description: "", recipientIds: [ana.id]})).status, 400);
    assert.equal((await api("/admin/notifications", admin, "POST", {title: "T", description: "D", recipientIds: []})).status, 400);
    assert.equal((await api("/admin/notifications", admin, "POST", {title: "T".repeat(5001), description: "D", recipientIds: [ana.id]})).status, 400);

    // duplicates are de-duplicated, not a 500 from the UNIQUE constraint
    const dup = await api("/admin/notifications", admin, "POST", {title: "Dup", description: "D", recipientIds: [ana.id, ana.id]});
    assert.equal(dup.status, 201);
    assert.equal(dup.data.recipients, 1);
    assert.equal((await api(`/admin/notifications/${dup.data.id}`, admin, "DELETE")).status, 200);
    assert.equal((await api(`/admin/notifications/${dup.data.id}`, admin, "DELETE")).status, 404);

    // send to two of three
    const sent = await api("/admin/notifications", admin, "POST", {title: "Enrolment", description: "Deadline is Friday.", recipientIds: [ana.id, bruno.id]});
    assert.equal(sent.status, 201);
    assert.equal(sent.data.recipients, 2);
    const batches = (await api("/admin/notifications", admin)).data;
    assert.equal(batches.length, 1);
    assert.equal(batches[0].recipients, 2);
    assert.equal(batches[0].read, 0);
    assert.equal(batches[0].sender, "OuterHeaven Administrator");
    const batchId = sent.data.id;

    // scoping: only the addressed students see it
    assert.equal((await api("/notifications")).status, 401);
    assert.equal((await api("/notifications", carla.token)).data.length, 0);
    const anaList = (await api("/notifications", ana.token)).data;
    assert.equal(anaList.length, 1);
    assert.equal(anaList[0].title, "Enrolment");
    assert.equal(anaList[0].description, "Deadline is Friday.");
    assert.equal(anaList[0].sender, "OuterHeaven Administrator");
    assert.equal(anaList[0].read_at, null);

    // Review Focus 3: another student's notification is a 404, not a 403
    assert.equal((await api(`/notifications/${anaList[0].id}/read`, carla.token, "PUT")).status, 404);
    assert.equal((await api("/notifications/999999/read", ana.token, "PUT")).status, 404);
    assert.equal((await api("/notifications/0/read", ana.token, "PUT")).status, 400);

    // marking read is per-copy and idempotent
    assert.equal((await api(`/notifications/${anaList[0].id}/read`, ana.token, "PUT")).status, 200);
    const firstReadAt = (await api("/notifications", ana.token)).data[0].read_at;
    assert.ok(firstReadAt);
    assert.equal((await api(`/notifications/${anaList[0].id}/read`, ana.token, "PUT")).status, 200);
    assert.equal((await api("/notifications", ana.token)).data[0].read_at, firstReadAt);
    assert.equal((await api("/notifications", bruno.token)).data[0].read_at, null);
    assert.equal((await api("/admin/notifications", admin)).data[0].read, 1);

    // Review Focus 4: deleting the sender keeps the message, with a fallback name
    const admin2Id = addAdmin(file, "Second Administrator", "admin2@example.test");
    const direct = new Database(file);
    direct.prepare("DELETE FROM users WHERE id=?").run(adminId);
    direct.close();
    assert.equal(admin2Id > 0, true);
    assert.equal((await api("/notifications", ana.token)).data[0].sender, "A platform administrator");

    // the deleted administrator's token is rejected, a surviving administrator still works
    assert.equal((await api("/admin/students", admin)).status, 401);
    const admin2 = (await api("/auth/login", null, "POST", {email: "admin2@example.test", password: "Password1!"})).data.token;

    await stop(child);
    child = await start(cwd, port);
    assert.equal((await api("/notifications", bruno.token)).data.length, 1);

    // retraction removes every copy
    assert.equal((await api(`/admin/notifications/${batchId}`, admin2, "DELETE")).status, 200);
    assert.equal((await api("/notifications", bruno.token)).data.length, 0);
    assert.equal((await api("/notifications", ana.token)).data.length, 0);
  } finally {
    if (child) await stop(child);
    await rm(cwd, {recursive: true, force: true});
  }
});
