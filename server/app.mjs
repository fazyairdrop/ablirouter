import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {accounts,emailAddress,passwordHash} from './account.mjs';
import {env,origin,port,sandbox,one,all,run,issue,auth,hash,random,equal,check,spendable} from './store.mjs';
import {models,complete,performanceStats} from './ai.mjs';
import {supplierMetrics,supplierPricing,pricingInterval} from './nbgate.mjs';
import {webhook,createOrder,qr,checkout} from './payment.mjs';
import {bot,receive} from './telegram.mjs';
const limits=new Map();
setInterval(()=>limits.clear(),60000).unref();
function limit(key,n){
 const count=(limits.get(key)||0)+1;
 limits.set(key,count);check(count<=n,'Terlalu banyak permintaan. Tunggu satu menit.',429);
}
const types={woff2:'font/woff2',html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',svg:'image/svg+xml',jpg:'image/jpeg',png:'image/png'};
const settings={sandbox,models,checkout,bot,emailEnabled:accounts.enabled,
 supportEmail:emailAddress(env.SUPPORT_EMAIL)?env.SUPPORT_EMAIL:null};
const day=86400000;
async function handle(req,res){
 const path=new URL(req.url,origin).pathname;
 const post=req.method==='POST';
 const h=req.headers;
 check(post||req.method==='GET','Metode tidak tersedia.',405);
 const send=(value,type='application/json')=>{
  res.setHeader('Content-Type',type);
  res.end(type==='application/json'?JSON.stringify(value):value);
 };
 if(!post&&(/^\/(index|login|dashboard)\.html$/.test(path)||path==='/'||/^\/assets\/[\w/-]+\.(js|css|jpg|svg|png|woff2)$/.test(path))){
  const file=path==='/'?'/index.html':path;
  const data=await readFile('dist'+file).catch(()=>null);
  check(data,'Halaman tidak tersedia.',404);
  return send(data,types[file.split('.').pop()]);
 }
 if(!post&&path==='/community'){
  const channel=env.TELEGRAM_COMMUNITY||'kineticlabsid';
  check(/^[a-zA-Z0-9_]{5,32}$/.test(channel),'Alamat komunitas belum tersedia.',503);
  res.writeHead(302,{Location:'https://t.me/'+channel});
  return res.end();
 }
 const legacy=h.cookie?.match(/(?:^|; *)kinetic=([a-f0-9]{48})(?:;|$)/)?.[1];
 const cookie=h.cookie?.match(/(?:^|; *)abliroute=([a-f0-9]{48})(?:;|$)/)?.[1]||legacy||'';
 const setCookie=t=>{
  const flags='; Path=/; HttpOnly; SameSite=Lax'+(origin.startsWith('https:')?'; Secure':'');
  const cookies=['abliroute='+t+flags+'; Max-Age='+(t?604800:0)];
  if(legacy)cookies.push('kinetic='+flags+'; Max-Age=0');
  res.setHeader('Set-Cookie',cookies);
 };
 if(legacy&&auth(cookie,'session'))setCookie(cookie);
 if(!post&&path==='/api/config')return send({...settings,signedIn:Boolean(cookie&&auth(cookie,'session'))});
 if(!post&&path==='/api/performance')return send(sandbox?[]:performanceStats());
 if(!post&&path==='/api/status')return send({
  sandbox,checkout,bot:Boolean(bot),
  incidents:all('SELECT title,description,startedAt,resolvedAt FROM incidents ORDER BY (resolvedAt IS NULL) DESC,startedAt DESC LIMIT 40')
 });
 if(!post&&path==='/api/nbgate-metrics')return send(await supplierMetrics());
 if(post&&path.startsWith('/api/'))check(h.origin===origin&&h['content-type']?.startsWith('application/json'),'Origin salah. Periksa PUBLIC_URL.',403);
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;check(size<=128000,'Data terlalu besar.',413);chunks.push(chunk)}
 const raw=Buffer.concat(chunks).toString();
 if(post&&path==='/hooks/kipay'){await webhook(h,raw);return send({ok:true})}
 let b;
 try{b=JSON.parse(raw||'{}')}catch{check(false)}
 check(b&&typeof b==='object');
 if(post&&path==='/hooks/telegram'){await receive(h['x-telegram-bot-api-secret-token'],b);return send({ok:true})}
 if(post&&['/api/request-reset','/api/reset','/api/confirm-email','/api/request-verification'].includes(path)){
  limit('email:'+(h['x-real-ip']||req.socket.remoteAddress),10);
  if(path==='/api/request-reset'){
   const email=String(b.email||'').trim().toLowerCase();
   accounts.sendLink(one('SELECT id,email FROM users WHERE email=?',email),'reset');
  }else if(path==='/api/reset')await accounts.reset(b.token,b.password);
  else if(path==='/api/confirm-email')accounts.confirm(b.token);
  else{
   const account=auth(cookie,'session');
   check(account,'Masuk dahulu untuk memverifikasi email.',401);
   accounts.sendLink(account,'verify');
  }
  return send({});
 }
 if(post&&['/api/login','/api/signup'].includes(path)){
  limit('auth:'+(h['x-real-ip']||req.socket.remoteAddress),12);
  const email=String(b.email||'').trim().toLowerCase();
  check(email.length<255&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&typeof b.password==='string'&&b.password.length>=10&&b.password.length<=128,'Periksa email dan kata sandi (10–128 karakter).');
  const user=one('SELECT * FROM users WHERE email=?',email);
  const salt=user?.password.split(':')[0]||random();
  const password=await passwordHash(b.password,salt);
  let id;
  if(path.endsWith('signup')){
   check(emailAddress(email),'Periksa format alamat email.');
   const r=run('INSERT OR IGNORE INTO users(email,password,balance) VALUES(?,?,?)',email,password,sandbox?100000:0);
   check(r.changes,'Email sudah digunakan.',409);id=r.lastInsertRowid;
  }else{check(user&&equal(one('SELECT password FROM users WHERE id=?',user.id)?.password,password),'Email atau kata sandi salah.',401);id=user.id}
  setCookie(issue(id,'session',7*day));return send({});
 }
 if(post&&path==='/api/logout'){run("DELETE FROM credentials WHERE hash=? AND kind='session'",hash(cookie));setCookie('');return send({})}
 const api=path.startsWith('/v1/');
 const u=api?auth(h.authorization?.match(/^Bearer ((?:kl|ar)_\w+)$/)?.[1]||'','api'):auth(cookie,'session');
 check(u,'Silakan masuk kembali.',401);
 const id=u.id;
 limit('user:'+id,120);
 if(api&&path==='/v1/models'&&!post)return send({object:'list',data:models.map(id=>({id,object:'model',owned_by:'abliroute'}))});
 if(post&&['/api/chat','/v1/chat/completions'].includes(path)){
  limit('chat:'+id,30);return send(await complete(id,b,api?'API':'Web'));
 }
 const admin=String(id)===env.ADMIN_ID;
 if(!post&&path==='/api/analytics')return send(all(`
  SELECT date(created/1000,'unixepoch','+7 hours') day,model,channel,
  sum(input) AS input,sum(output) AS output,count(*) AS requests
  FROM usage WHERE uid=? AND created>=? GROUP BY day,model,channel ORDER BY day DESC
 `,id,Date.now()-91*day));
 if(path==='/api/me'&&!post)return send({...settings,id,email:u.email,emailVerified:accounts.verified(u),balance:spendable(id),linked:!!u.tg,admin,
  keys:all("SELECT label,expires FROM credentials WHERE uid=? AND kind='api' AND expires>?",id,Date.now()),
  usage:all('SELECT channel,model,input,output,created FROM usage WHERE uid=? ORDER BY id DESC LIMIT 40',id),
  orders:all('SELECT * FROM orders WHERE uid=? ORDER BY created DESC LIMIT 20',id)});
 if(path==='/api/admin'&&!post&&admin)return send({
  users:one('SELECT count(*) AS users,sum(balance) AS balance FROM users'),
  sales:one("SELECT count(*) AS count,sum(price) AS gross FROM orders WHERE status='paid'"),
  costs:all('SELECT supplier,model,sum(input) AS input,sum(output) AS output FROM usage GROUP BY supplier,model'),
  pending:all("SELECT id,total,created FROM orders WHERE status='pending' ORDER BY created DESC LIMIT 30"),
  supplierPricing:supplierPricing.report()});
 if(post&&path==='/api/key'){
  limit('key:'+id,10);
  if(b.remove){run("DELETE FROM credentials WHERE uid=? AND kind='api' AND label=?",id,b.remove);return send({})}
  check(one("SELECT count(*) n FROM credentials WHERE uid=? AND kind='api'",id).n<10,'Maksimal 10 kunci.');
  return send({key:issue(id,'api',365*day)});
 }
 if(post&&path==='/api/link'){
  run("DELETE FROM credentials WHERE uid=? AND kind='link'",id);
  if(b.remove){run('UPDATE users SET tg=NULL WHERE id=?',id);return send({})}
  check(bot&&!u.tg,'Bot belum tersedia atau sudah tertaut.');
  return send({url:'https://t.me/'+bot+'?start='+issue(id,'link',300000)});
 }
 if(post&&path==='/api/order'){limit('order:'+id,5);return send(await createOrder(id,b.millions))}
 if(!post&&path.startsWith('/api/qr/')){
  const order=one("SELECT id FROM orders WHERE uid=? AND id=? AND status='pending'",id,path.slice(8));
  check(order,'Invoice tidak tersedia.',404);return send(await qr(order.id),'image/png');
 }
 check(false,'Tidak ditemukan.',404);
}
export const server=createServer((req,res)=>{
 res.setHeader('Cache-Control','no-store');
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
 handle(req,res).catch(e=>{
  res.statusCode=e.status||500;
  if(!e.status)console.error('Kesalahan server',e.code||e.name);
  res.setHeader('Content-Type','application/json');
  res.end(JSON.stringify({error:{message:e.status?e.message:'Layanan sedang bermasalah. Coba lagi.'}}));
 });
});
if(env.NODE_ENV!=='test'){
 server.listen(port,'127.0.0.1',()=>console.log('Abliroute · '+origin));
 void supplierPricing.sync();
 setInterval(()=>void supplierPricing.sync(),pricingInterval).unref();
}

