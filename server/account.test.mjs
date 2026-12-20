import test from 'node:test';
import assert from 'node:assert/strict';
Object.assign(process.env,{NODE_ENV:'test',KIPAY_MODE:'sandbox',PUBLIC_URL:'http://127.0.0.1:8765'});
const {accountService,passwordHash}=await import('./account.mjs');
const {run,one,issue,auth}=await import('./store.mjs');

test('Verifikasi memakai tautan sekali pakai dan membatasi pengiriman ulang',async()=>{
 const id=run('INSERT INTO users(email) VALUES(?)','preview@example.org').lastInsertRowid;
 const user=one('SELECT * FROM users WHERE id=?',id);
 const inbox=[];
 const service=accountService(message=>inbox.push(message));
 assert.equal(service.verified(user),false);
 service.sendLink(user,'verify');
 service.sendLink(user,'verify');
 await Promise.resolve();
 assert.equal(inbox.length,1);
 const token=inbox[0].text.split('#verify/')[1].split('\n')[0];
 await assert.rejects(service.reset(token,'contoh-password'),/Tautan/);
 service.confirm(token);
 assert.equal(service.verified(user),true);
 assert.throws(()=>service.confirm(token),/Tautan/);
});

test('Pemulihan memeriksa masa berlaku, mencabut akses lama, dan mempertahankan saldo',async()=>{
 const id=run('INSERT INTO users(email,balance,tg) VALUES(?,?,?)','recovery@example.org',1024,'12345').lastInsertRowid;
 const user=one('SELECT * FROM users WHERE id=?',id);
 const session=issue(id,'session',60000),key=issue(id,'api',60000);
 const inbox=[];
 const service=accountService(message=>inbox.push(message));
 service.sendLink(undefined,'reset');
 service.sendLink(user,'reset');
 await Promise.resolve();
 assert.equal(inbox.length,1);
 const token=inbox[0].text.split('#reset/')[1].split('\n')[0];
 assert.throws(()=>service.confirm(token),/Tautan/);
 await assert.rejects(service.reset(token,'short'),/Kata sandi/);
 const expired=issue(id,'email-reset',-1000);
 await assert.rejects(service.reset(expired,'contoh-password'),/Tautan/);
 const done=await Promise.allSettled([service.reset(token,'contoh-password'),service.reset(token,'contoh-password')]);
 assert.equal(done.filter(r=>r.status==='fulfilled').length,1);
 assert.equal(auth(key,'api'),undefined);
 assert.equal(auth(session,'session'),undefined);
 const changed=one('SELECT * FROM users WHERE id=?',id);
 assert.equal(changed.balance,1024);
 assert.equal(changed.tg,null);
 assert.equal(service.verified(user),true);
 assert.equal(changed.password,await passwordHash('contoh-password',changed.password.split(':')[0]));
});

test('Parameter suhu diberikan ke rute model hanya jika dipilih',async t=>{
 const {supplierChat}=await import('./ai.mjs');
 const old=global.fetch;
 t.after(()=>{global.fetch=old});
 const calls=[];
 global.fetch=async(_,options)=>{calls.push(JSON.parse(options.body));return Response.json({})};
 const routes=[{name:'mock',base:'https://example.invalid/v1',models:{demo:'demo'}}];
 await supplierChat(routes,'demo',[],100,0);
 await supplierChat(routes,'demo',[],100);
 assert.equal(calls[0].temperature,0);
 assert.equal('temperature' in calls[1],false);
});
