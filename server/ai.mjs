import { readFileSync,existsSync } from 'node:fs';
import { catalog } from '../src/data/catalog.ts';
import { check,sandbox,env,run,one,all,atomic,spendable,random } from './store.mjs';

export function recordMetric(model,elapsed,output){
 const hour=Math.floor(Date.now()/3600000);
 const ok=output===null?0:1;
 run(`INSERT INTO performance_hour VALUES(?,?,1,?,?,?)
 ON CONFLICT(hour,model) DO UPDATE SET attempts=attempts+1,ok=ok+excluded.ok,
 elapsed=elapsed+excluded.elapsed,output=output+excluded.output`,hour,model,ok,ok?Math.max(1,elapsed):0,output??0);
 run('DELETE FROM performance_hour WHERE hour<?',hour-168);
}
export function performanceStats(){
 return all(`SELECT model,sum(attempts) attempts,sum(ok) ok,sum(elapsed) elapsed,sum(output) output
 FROM performance_hour WHERE hour>? GROUP BY model`,Math.floor(Date.now()/3600000)-24);
}

const routes=env.NODE_ENV==='test'?[]:existsSync('suppliers.json')?JSON.parse(readFileSync('suppliers.json','utf8').replace(/^\uFEFF/,'')):[];
for(const r of routes){
 const url=new URL(r.base);
 check(url.protocol==='https:' && !url.username && !url.password && !url.search && !url.hash,'URL supplier salah');
 check(Object.keys(r.models).every(m=>catalog.includes(m)),'Model di suppliers.json tidak sesuai katalog');
}
const active=routes.filter(r=>env[r.keyEnv] && !new URL(r.base).hostname.endsWith('.invalid'));
export const models=sandbox?catalog:catalog.filter(m=>active.some(r=>r.models[m]));
export async function supplierChat(providers,model,clean,limit,temperature){
 const signal=AbortSignal.timeout(95000);
 for(const r of providers.filter(r=>r.models[model])){
  const response=await fetch(r.base.replace(/\/$/,'')+'/chat/completions',{
   method:'POST',redirect:'error',signal,
   headers:{Authorization:'Bearer '+env[r.keyEnv],'Content-Type':'application/json'},
   body:JSON.stringify({model:r.models[model],messages:clean,max_tokens:limit,temperature,stream:false})
  });
  if(response.status===429||response.status===503)continue;
  check(response.ok,'Supplier menolak permintaan.',502);
  return {result:await response.json(),supplier:r.name};
 }
 check(false,'Semua rute model ini sibuk.',503);
}
export async function complete(uid,body,channel){
 const {model,messages,max_tokens:limit=1024,temperature}=body;
 check(models.includes(model),'Model belum tersedia.');
 check(!body.stream && !body.tools,'Hanya chat teks non-streaming.');
 check(Number.isInteger(limit)&&limit>=1&&limit<=4096,'max_tokens harus 1–4096.');
 check(temperature===undefined||(Number.isFinite(temperature)&&temperature>=0&&temperature<=2),'temperature harus berupa angka dari 0 sampai 2.');
 check(Array.isArray(messages)&&messages.length>0&&messages.length<=40&&messages.every(m=>
  m && ['system','user','assistant'].includes(m.role)&&typeof m.content==='string'&&m.content.trim()
 ),'Pesan harus berupa teks.');
 const clean=messages.map(({role,content})=>({role,content}));
 const bytes=Buffer.byteLength(JSON.stringify(clean));
 check(bytes<=48000,'Percakapan terlalu panjang. Mulai chat baru.');
 const reserve=bytes+limit+256;
 const started=Date.now();
 atomic(()=>{
  check(!one('SELECT uid FROM holds WHERE uid=?',uid),'Tunggu jawaban sebelumnya.',429);
  check(spendable(uid)>=reserve,'Saldo kurang untuk batas jawaban ini. Isi saldo atau kurangi max_tokens.',402);
  run('INSERT INTO holds VALUES(?,?,?)',uid,reserve,started);
 });
 let measured=null;
 try{
  let result, supplier='Demo';
  if(sandbox){
   result={choices:[{message:{content:'Ini contoh respons sandbox. Pesanmu belum dikirim ke supplier AI. Coba ganti model atau lihat pemakaian saldo uji di Aktivitas.'}}],usage:{prompt_tokens:Math.ceil(bytes/4),completion_tokens:Math.min(limit,35)}};
  }else{
   ({result,supplier}=await supplierChat(active,model,clean,limit,temperature));
  }
  const content=result?.choices?.[0]?.message?.content;
  const {prompt_tokens:i,completion_tokens:o}=result?.usage||{};
  check(typeof content==='string'&&content.trim()&&[i,o].every(n=>Number.isSafeInteger(n)&&n>=0)&&i+o>0,'Respons atau hitungan token supplier tidak valid.',502);
  measured=o;
  atomic(()=>{
   check(run('DELETE FROM holds WHERE uid=? AND created=?',uid,started).changes,'Permintaan kedaluwarsa.',504);
   check(run('UPDATE users SET balance=balance-? WHERE id=? AND balance>=?',i+o,uid,i+o).changes,'Saldo kurang.',402);
   run('INSERT INTO usage(uid,channel,model,supplier,input,output,created) VALUES(?,?,?,?,?,?,?)',uid,channel,model,supplier,i,o,Date.now());
  });
  return {id:'chatcmpl-'+random(),created:Math.floor(Date.now()/1000),object:'chat.completion',model,
   choices:[{index:0,message:{role:'assistant',content},finish_reason:result.choices[0].finish_reason||'stop'}],
   usage:{prompt_tokens:i,completion_tokens:o,total_tokens:i+o}};
 } catch(e){
  if(e.status)throw e;
  check(false,'Koneksi ke supplier gagal. Coba lagi nanti.',502);
 } finally{
  run('DELETE FROM holds WHERE uid=? AND created=?',uid,started);
  if(!sandbox)recordMetric(model,Date.now()-started,measured);
 }
}
