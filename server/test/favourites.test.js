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
    cwd, env: {...process.env, PORT: String(port), JWT_SECRET: "favourites-test-secret"},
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

test("favourites are authenticated, per-user, removable and survive restart", async () => {
  const cwd = await mkdtemp(path.join(tmpdir(), "outerheaven-favourites-"));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}/api`;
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
  try {
    child = await start(cwd, port);
    const db = new Database(path.join(cwd, "data", "outerheaven.db"));
    const id = Number(db.prepare("INSERT INTO accommodation (title,location,price,type,description) VALUES (?,?,?,?,?)")
      .run("Test flat", "Bolzano", "€600.00 / month", "Apartment", "A test listing").lastInsertRowid);
    db.close();
    const alice = (await api("/auth/register", null, "POST", {name: "Alice Test", email: "alice@example.test", password: "Password1!"})).data.token;
    const bob = (await api("/auth/register", null, "POST", {name: "Bob Test", email: "bob@example.test", password: "Password1!"})).data.token;
    assert.equal((await api("/favourites")).status, 401);
    assert.equal((await api(`/favourites/${id}`, null, "PUT")).status, 401);
    assert.equal((await api(`/favourites/${id}`, null, "DELETE")).status, 401);
    assert.equal((await api("/favourites/0", alice, "PUT")).status, 400);
    assert.equal((await api("/favourites/999999", alice, "PUT")).status, 404);
    assert.equal((await api(`/favourites/${id}`, alice, "PUT")).status, 200);
    assert.equal((await api(`/favourites/${id}`, alice, "PUT")).status, 200);
    assert.deepEqual((await api("/favourites", bob)).data, []);
    assert.equal((await api("/favourites", alice)).data[0].id, id);
    assert.equal((await api("/favourites", alice)).data[0].monthlyPrice, 600);

    await stop(child);
    child = await start(cwd, port);
    const relogin = await api("/auth/login", null, "POST", {email: "alice@example.test", password: "Password1!"});
    assert.equal(relogin.status, 200);
    assert.equal((await api("/favourites", relogin.data.token)).data[0].id, id);
    assert.equal((await api(`/favourites/${id}`, relogin.data.token, "DELETE")).status, 200);
    assert.deepEqual((await api("/favourites", relogin.data.token)).data, []);
    assert.equal((await api(`/favourites/${id}`, relogin.data.token, "DELETE")).status, 200);
  } finally {
    if (child) await stop(child);
    await rm(cwd, {recursive: true, force: true});
  }
});
