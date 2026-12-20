import {scrypt} from 'node:crypto';
import {promisify} from 'node:util';
import nodemailer from 'nodemailer';
import {auth,atomic,check,env,hash,issue,one,origin,random,run} from './store.mjs';

const scryptAsync=promisify(scrypt);
export async function passwordHash(password,salt=random()){
 check(typeof password==='string'&&password.length>=10&&password.length<=128,'Kata sandi harus 10–128 karakter.');
 const key=await scryptAsync(password,salt,64,{N:32768,maxmem:64*1024*1024});
 return salt+':'+key.toString('hex');
}
export const emailAddress=value=>typeof value==='string'&&value.length<255&&/^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value);
const verified=user=>!!one('SELECT uid FROM verified_emails WHERE uid=? AND email=?',user.id,user.email);
const verify=user=>run('INSERT OR REPLACE INTO verified_emails(uid,email,verified_at) VALUES(?,?,?)',user.id,user.email,Date.now());
const minutes={verify:60,reset:15};
function smtp(){
 const port=Number(env.SMTP_PORT||465);
 if(env.NODE_ENV==='test'||!env.SMTP_HOST||![465,587].includes(port)||!env.SMTP_USER||!env.SMTP_PASSWORD||!emailAddress(env.SMTP_FROM)||!origin.startsWith('https:'))return null;
 const transport=nodemailer.createTransport({
  host:env.SMTP_HOST,port,secure:port===465,requireTLS:true,connectionTimeout:10000,socketTimeout:20000,
  auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD},disableUrlAccess:true,disableFileAccess:true
 });
 return message=>transport.sendMail({from:env.SMTP_FROM,...message});
}
export function accountService(deliver){
 const enabled=typeof deliver==='function';
 function sendLink(user,kind){
  check(enabled,'Layanan email belum aktif. Hubungi dukungan.',503);
  check(kind==='reset'||kind==='verify');
  if(!user||!emailAddress(user.email)||(kind==='verify'&&verified(user)))return;
  const ttl=minutes[kind]*60000;
  const purpose='email-'+kind;
  const recent=one('SELECT count(*) AS n, max(expires) AS latest FROM credentials WHERE uid=? AND kind=? AND expires>?',user.id,purpose,Date.now());
  if(recent.n>=3||recent.latest>Date.now()+ttl-60000)return;
  const token=issue(user.id,purpose,ttl,'email');
  const action=kind==='reset'?'Atur ulang kata sandi':'Verifikasi alamat email';
  // Keep the secret in the fragment so that it never reaches HTTP request logs.
  const url=origin+'/login.html#'+kind+'/'+token;
  const text=action+' untuk akun Abliroute melalui tautan berikut.\n\n'+url+
   '\n\nTautan berlaku sekali selama '+minutes[kind]+' menit. Jika kamu tidak meminta tautan ini, abaikan email ini. Jangan teruskan tautan kepada siapa pun.';
  // Do not wait for SMTP in the recovery response, even for a registered account.
  Promise.resolve().then(()=>deliver({to:user.email,subject:action+' · Abliroute',text})).catch(()=>{
   run('DELETE FROM credentials WHERE hash=? AND kind=?',hash(token),purpose);
   console.error('Pengiriman email akun gagal. Periksa konfigurasi SMTP.');
  });
 }
 function owner(token,kind){
  const u=typeof token==='string'&&/^[a-f0-9]{48}$/.test(token)&&auth(token,'email-'+kind);
  check(u,'Tautan sudah digunakan, tidak valid, atau kedaluwarsa. Minta tautan baru.');
  return u;
 }
 function confirm(token){
  atomic(()=>{
   const u=owner(token,'verify');
   verify(u);
   run("DELETE FROM credentials WHERE uid=? AND kind='email-verify'",u.id);
  });
 }
 async function reset(token,password){
  owner(token,'reset');
  const next=await passwordHash(password);
  atomic(()=>{
   const u=owner(token,'reset');
   run('UPDATE users SET password=?,tg=NULL WHERE id=?',next,u.id);
   run('DELETE FROM credentials WHERE uid=?',u.id);
   verify(u);
  });
 }
 return {enabled,verified,sendLink,confirm,reset};
}
export const accounts=accountService(smtp());
