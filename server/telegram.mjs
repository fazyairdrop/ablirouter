import { env,check,run,one,auth,atomic,origin,spendable,equal } from './store.mjs';
import { models,complete } from './ai.mjs';
export const bot=env.TELEGRAM_BOT_TOKEN&&/^[a-zA-Z0-9_-]{32,256}$/.test(env.TELEGRAM_SECRET||'')&&/^\w+bot$/i.test(env.TELEGRAM_BOT_NAME||'')?env.TELEGRAM_BOT_NAME:null;
export async function telegram(method,body){
 const res=await fetch('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/'+method,{
 method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000),redirect:'error'});
 check(res.ok && (await res.json()).ok,'Telegram gagal memproses permintaan.',502);
}
async function answer(tg,text){
 const site=origin+'/dashboard.html';
 if(text.startsWith('/start ')){
  atomic(()=>{
   const user=auth(text.slice(7),'link');
   check(user&&!user.tg&&!one('SELECT id FROM users WHERE tg=?',tg),'Tautan tidak valid atau akun sudah tertaut.');
   run('UPDATE users SET tg=? WHERE id=?',tg,user.id);
   run("DELETE FROM credentials WHERE kind='link' AND uid=?",user.id);
  });
  return 'Berhasil terhubung. Ketik /model untuk memilih AI, /saldo untuk cek saldo, atau /topup untuk isi saldo.';
 }
 const u=one('SELECT * FROM users WHERE tg=?',tg);
 if(!u)return 'Hubungkan akun di '+site+'#telegram';
 if(text==='/saldo')return spendable(u.id).toLocaleString('id-ID')+' token';
 if(text==='/topup')return site+'#saldo';
 if(!models.length)return 'Model belum tersedia.';
 if(text.startsWith('/model ')){
  const model=models[Number(text.slice(7))-1];
  check(model,'Pilih nomor dari /model.');
  run('UPDATE users SET model=? WHERE id=?',model,u.id);
  return 'Model aktif · '+model;
 }
 const model=models.includes(u.model)?u.model:models[0];
 if(text.startsWith('/'))return 'Aktif · '+model+'\n/saldo · /topup · /model 1\n'+models.map((m,i)=>(i+1)+'. '+m).join('\n')+'\nKirim teks untuk bertanya. Setiap pesan berdiri sendiri.';
 const result=await complete(u.id,{model,messages:[{role:'user',content:text}]},'Telegram');
 return result.choices[0].message.content;
}
export async function receive(secret,update){
 check(bot&&equal(env.TELEGRAM_SECRET,secret),'Ditolak.',401);
 const m=update.message;
 if(m?.chat?.type!=='private'||!m.text||!Number.isSafeInteger(update.update_id))return;
 if(!run('INSERT OR IGNORE INTO updates VALUES(?)',update.update_id).changes)return;
 const tg=String(m.chat.id);
 let reply;
 try{reply=await answer(tg,m.text.trim())}catch(e){reply=e.status?e.message:'Terjadi kendala.'}
 const letters=Array.from(reply);
 for(let i=0;i<letters.length;i+=3500)await telegram('sendMessage',{chat_id:tg,text:letters.slice(i,i+3500).join('')});
}
