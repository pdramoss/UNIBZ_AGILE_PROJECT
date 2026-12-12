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
    cwd, env: {...process.env, PORT: String(port), JWT_SECRET: "inquiries-test-secret"},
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

test('US-12, US-13 and US-15: validated, private, persistent inquiry workflow', async () => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'outerheaven-inquiries-'));
  const port = await freePort();
  const base = `http://127.0.0.1:${port}/api`;
  let child;
  const api = async (route,token,method='GET',body) => {
    const response=await fetch(base+route,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
    return {status:response.status,data:await response.json()};
  };
  try {
    child=await start(cwd,port);
    const db=new Database(path.join(cwd,'data','outerheaven.db'));
    const listing=Number(db.prepare('INSERT INTO accommodation(title,location,price,type,description) VALUES (?,?,?,?,?)').run('Test flat','Bolzano','€600 / month','Apartment','Test listing').lastInsertRowid);
    db.close();
    const register=async name=>{
      const result=await api('/auth/register',null,'POST',{name,email:`${name.toLowerCase()}@example.test`,password:'Password1!'});
      assert.equal(result.status,201);return result.data.token;
    };
    const alice=await register('Alice'),bob=await register('Bob'),admin=await register('Admin');
    const accounts=new Database(path.join(cwd,'data','outerheaven.db'));
    accounts.prepare("UPDATE users SET role='admin' WHERE email='admin@example.test'").run();accounts.close();
    const body={accommodationId:listing,message:' Is it still available? '};
    assert.equal((await api('/inquiries',null,'POST',body)).status,401);
    assert.equal((await api('/inquiries',admin,'POST',body)).status,403);
    for(const invalid of [{...body,message:'   '},{...body,message:123},{...body,message:'x'.repeat(2001)},{...body,accommodationId:0},{...body,accommodationId:true}]) assert.equal((await api('/inquiries',alice,'POST',invalid)).status,400);
    assert.equal((await api('/inquiries',alice,'POST',{...body,accommodationId:999999})).status,404);
    const created=await api('/inquiries',alice,'POST',body);
    assert.equal(created.status,201);assert.equal(created.data.message,'Inquiry sent successfully');
    const inquiry=created.data.inquiry,id=inquiry.id;
    assert.equal(inquiry.message,'Is it still available?');assert.equal(inquiry.status,'pending');assert.equal(inquiry.accommodation_id,listing);
    assert.equal((await api('/inquiries',alice)).data[0].id,id);
    assert.deepEqual((await api('/inquiries',bob)).data,[]);
    assert.equal((await api(`/inquiries/${id}`,bob)).status,404);
    assert.equal((await api('/admin/inquiries',alice)).status,403);
    const received=await api('/admin/inquiries',admin);
    assert.equal(received.status,200);assert.equal(received.data[0].student_name,'Alice');assert.equal(received.data[0].accommodation_title,'Test flat');
    assert.equal((await api(`/admin/inquiries/${id}`,alice,'PATCH',{status:'handled'})).status,403);
    assert.equal((await api(`/admin/inquiries/${id}`,admin,'PATCH',{status:'invalid'})).status,400);
    assert.equal((await api('/admin/inquiries/999999',admin,'PATCH',{status:'handled'})).status,404);
    assert.deepEqual((await api('/notifications',alice)).data,[]);
    const updated=await api(`/admin/inquiries/${id}`,admin,'PATCH',{status:'handled'});
    assert.equal(updated.status,200);assert.equal(updated.data.inquiry.status,'handled');
    assert.equal((await api(`/inquiries/${id}`,alice)).data.status,'handled');
    await api(`/admin/inquiries/${id}`,admin,'PATCH',{status:'handled'});
    await api(`/admin/inquiries/${id}`,admin,'PATCH',{status:'pending'});
    await api(`/admin/inquiries/${id}`,admin,'PATCH',{status:'handled'});
    const notices=(await api('/notifications',alice)).data;
    assert.equal(notices.length,1);assert.equal(notices[0].inquiry_id,id);assert.match(notices[0].description,/handled/);assert.equal(notices[0].read_at,null);
    assert.deepEqual((await api('/notifications',bob)).data,[]);
    assert.equal((await api('/notifications')).status,401);
    assert.equal((await api(`/notifications/${notices[0].id}/read`,bob,'PUT')).status,404);
    assert.equal((await api(`/notifications/${notices[0].id}/read`,alice,'PUT')).status,200);
    assert.ok((await api('/notifications',alice)).data[0].read_at);
    await api(`/admin/inquiries/${id}`,admin,'PATCH',{status:'pending'});
    assert.equal((await api('/notifications',alice)).data.length,2);
    assert.equal((await api('/inquiries',alice,'POST',body)).status,409);
    assert.equal((await api(`/inquiries/${id}/messages`,bob,'POST',{message:'Not mine'})).status,404);
    assert.equal((await api(`/admin/inquiries/${id}/messages`,admin,'POST',{message:'Yes, it is available.'})).status,201);
    assert.equal((await api(`/inquiries/${id}`,alice)).data.status,'answered');
    assert.equal((await api(`/inquiries/${id}`,alice)).data.messages.length,1);
    assert.equal((await api(`/inquiries/${id}/messages`,alice,'POST',{message:'Thank you!'})).status,201);
    assert.equal((await api(`/inquiries/${id}`,alice)).data.messages.length,2);
    await stop(child);child=await start(cwd,port);
    assert.equal((await api(`/inquiries/${id}`,alice)).data.status,'pending');
    assert.equal((await api('/notifications',alice)).data.length,2);
    assert.ok((await api('/notifications',alice)).data.find(x=>x.id===notices[0].id).read_at);
    assert.equal((await api(`/admin/accommodation/${listing}`,admin,'DELETE')).status,200);
    assert.equal((await api(`/inquiries/${id}`,alice)).data.accommodation_id,null);
    assert.equal((await api(`/inquiries/${id}`,alice)).data.accommodation_title,'Test flat');
  } finally {if(child)await stop(child);await rm(cwd,{recursive:true,force:true});}
});
