import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
Object.assign(process.env,{NODE_ENV:'test',KIPAY_MODE:'sandbox',KIPAY_API_KEY:'mock',KIPAY_WEBHOOK_SECRET:'local-test',TELEGRAM_BOT_TOKEN:'mock',TELEGRAM_SECRET:'t'.repeat(40),TELEGRAM_BOT_NAME:'testbot',PUBLIC_URL:'http://127.0.0.1:8765',ADMIN_ID:'1'});
const {server}=await import('./app.mjs');
const {origin}=await import('./store.mjs');
const real=fetch;
const invoice={trx_id:'SBX-123',mode:'sandbox',requested_amount:15000,amount:15012,status:'pending',expires_at:'2026-12-31'};
const replies=[];
global.fetch=async(url,req)=>{
 if(url.startsWith('https://api.telegram.org/')){
  replies.push(JSON.parse(req.body).text);
  return Response.json({ok:true});
 }
 assert.match(url,/^https:\/\/api.kipay.biz.id\//);
 if(req.method==='POST')assert.equal(JSON.parse(req.body).amount,15000);
 return Response.json(invoice);
};
test('Akun, saldo 3 kanal, isolasi, webhook KiPay',async t=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>{global.fetch=real;server.close()});
 let cookie='';
 async function call(path,data,status=200,headers={}){
  const r=await real('http://127.0.0.1:'+server.address().port+path,{method:data?'POST':'GET',headers:{origin,cookie,'content-type':'application/json',...headers},body:data?JSON.stringify(data):undefined});
  const result=await r.json();
  assert.equal(r.status,status,path+' '+JSON.stringify(result));
  if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
  return result;
 }
 const me=()=>call('/api/me');
 const account={email:'test@example.org',password:'example-pass-1'};
 await call('/api/signup',account);
 const statusView=await call('/api/status');
 assert.deepEqual(statusView,{sandbox:true,checkout:true,bot:true,incidents:[]});
 await call('/api/request-reset',{email:account.email},503);
 assert.equal((await call('/api/config')).emailEnabled,false);
 assert.match(cookie,/^abliroute=/);
 cookie=cookie.replace(/^abliroute=/,'kinetic=');
 assert.equal((await call('/api/config')).signedIn,true);
 assert.match(cookie,/^abliroute=/);
 assert.equal((await me()).balance,100000);
 await call('/api/key',{},403,{origin:'https://invalid.test'});
 const {key}=await call('/api/key',{});
 assert.match(key,/^ar_/);
 const chat={model:'deepseek-v4-flash',messages:[{role:'user',content:'test'}]};
 await call('/api/chat',{...chat,temperature:0});
 await call('/api/chat',{...chat,temperature:2.1},400);
 await call('/api/chat',{...chat,temperature:'0'},400);
 const headers={authorization:'Bearer '+key};
 await call('/v1/chat/completions',chat,200,headers);
 const {url}=await call('/api/link',{});
 const tg=(id,text)=>call('/hooks/telegram',{update_id:id,message:{chat:{type:'private',id:77},text}},200,{'x-telegram-bot-api-secret-token':process.env.TELEGRAM_SECRET});
 await tg(1,'/start '+url.split('=')[1]);
 await tg(2,'halo');await tg(2,'halo');
 assert.equal(replies.length,2);
 const user=await me();
 const stats=await call('/api/analytics');
 assert.equal(stats.reduce((sum,r)=>sum+r.requests,0),3);
 assert.deepEqual(await call('/api/performance'),[]);
 assert.deepEqual(user.usage.map(x=>x.channel),['Telegram','API','Web']);
 assert.equal(user.balance,100000-user.usage.reduce((s,x)=>s+x.input+x.output,0));
 await call('/api/key',{remove:user.keys[0].label});
 await call('/v1/chat/completions',chat,401,headers);
 await call('/api/order',{millions:4,price:1},400);
 await call('/api/order',{millions:5,price:1});
 const hook='/hooks/kipay';
 const event={event:'transaction.paid',transaction:{...invoice,status:'paid'}};
 const timestamp=new Date().toISOString();
 const signature=createHmac('sha256','local-test').update(timestamp+'.delivery.'+JSON.stringify(event)).digest('hex');
 const signed={'x-webhook-timestamp':timestamp,'x-webhook-delivery':'delivery','x-webhook-signature':'sha256='+signature};
 await call(hook,event,401);
 await call(hook,event,409,signed);
 invoice.status='paid';invoice.amount=100;
 await call(hook,event,409,signed);
 assert.equal((await me()).balance,user.balance);
 invoice.amount=15012;
 await Promise.all([call(hook,event,200,signed),call(hook,event,200,signed)]);
 assert.equal((await me()).balance,user.balance+5000000);
 assert.equal((await call('/api/admin')).sales.gross,15000);
 await call('/api/logout',{});
 assert.equal((await call('/api/config')).signedIn,false);
 await call('/api/me',null,401);
 await call('/api/login',{...account,password:'wrong-password'},401);
 await call('/api/signup',{...account,email:'two@example.org'});
 assert.equal((await me()).orders.length,0);
 assert.deepEqual(await call('/api/analytics'),[]);
 await call('/api/admin',null,404);
 await call('/api/qr/SBX-123',null,404);
 await call('/api/login',account);
 assert.equal((await me()).balance,user.balance+5000000);
});
test('Statistik produksi menghitung kegagalan tanpa menambah token',async()=>{
 const {performanceStats,recordMetric}=await import('./ai.mjs');
 recordMetric('model-a',1000,110);
 recordMetric('model-a',2000,100);
 recordMetric('model-a',500,null);
 assert.deepEqual({...performanceStats()[0]},{model:'model-a',attempts:3,ok:2,elapsed:3000,output:210});
});
test('Harga 5–100 juta selalu naik atau tetap',async()=>{
 const {calculateTokenQuote}=await import('../src/data/pricing.ts');
 let last=0;
 assert.equal(calculateTokenQuote(5).totalIdr,15000);
 for(let m=5;m<=100;m++){
  const q=calculateTokenQuote(m);
  assert.ok(q.millions>=m && q.totalIdr>=last);
  assert.equal(q.totalIdr,q.millions*q.ratePerMillion);
  last=q.totalIdr;
 }
 assert.equal(calculateTokenQuote(9).millions,10);
 assert.equal(calculateTokenQuote(9).totalIdr,25000);
});
test('Rute cadangan memakai ID model milik supplier kedua',async t=>{
 const {supplierChat}=await import('./ai.mjs');
 const providers=['a','b'].map(name=>({name,models:{model:'id-'+name},keyEnv:'TEST_KEY',base:'https://'+name+'.invalid/v1'}));
 process.env.TEST_KEY='dummy';
 const seen=[];
 t.mock.method(global,'fetch',async(url,req)=>{
  assert.equal(req.headers.Authorization,'Bearer dummy');
  seen.push(JSON.parse(req.body).model);
  return url.includes('a.invalid')?new Response(null,{status:429}):Response.json({ok:true});
 });
 const result=await supplierChat(providers,'model',[{role:'user',content:'tes'}],32);
 assert.equal(result.supplier,'b');
 assert.deepEqual(seen,['id-a','id-b']);
});

test('Ringkasan nbgate menyaring ID, mengonversi latensi dan menyatukan permintaan',async()=>{
 const {createFeed}=await import('./nbgate.mjs');
 let now=1797163321000,calls=0,fail=false;
 const feed=createFeed(async()=>{
  calls++;
  if(fail)throw Error();
  return {success:true,data:{window_end:Math.floor(now/1000),models:[
   {model_name:'glm-5.3',avg_tps:calls*10,avg_latency_ms:1210,success_rate:0,recent_success_series:[{ts:1797163200,success_rate:50}]},
   {model_name:'unknown',avg_tps:999}
  ]}};
 },()=>now);
 const [a,b]=await Promise.all([feed(),feed()]);
 assert.deepEqual(a,b);
 assert.deepEqual(a.models,{'glm-5.3':{latency:1.21,tps:10,success:0,history:[[1797163200000,50]]}});
 await feed();assert.equal(calls,1);
 now+=30000;
 assert.equal((await feed()).models['glm-5.3'].tps,20);
 fail=true;now+=30000;
 const old=await feed();assert.equal(old.stale,true);assert.equal(old.models['glm-5.3'].tps,20);
 now+=3600000;
 assert.deepEqual((await feed()).models,{});
});

test('Data nbgate tidak valid tidak dianggap sebagai angka aktual',async()=>{
 const {createFeed}=await import('./nbgate.mjs');
 const feed=createFeed(async()=>({success:true,data:{window_end:Math.floor(Date.now()/1000),models:[
  {model_name:'glm-5.3',avg_tps:-1,avg_latency_ms:null,success_rate:101}
 ]}}));
 assert.equal((await feed()).end,null);
});

test('Harga nbgate dicatat sebagai pantauan tanpa mengubah harga jual',async()=>{
 const {createPricingSync,normalizePricing}=await import('./nbgate.mjs');
 const {catalog}=await import('../src/data/catalog.ts');
 const [a,b]=catalog;
 const row=(model_name,model_ratio,extra={})=>({model_name,quota_type:0,model_ratio,completion_ratio:1,...extra});
 assert.throws(()=>normalizePricing({success:true,data:[row('unknown',1)],group_ratio:{default:1}}));
 assert.throws(()=>normalizePricing({success:false,data:[row(a,1)],group_ratio:{default:1}}));
 let now=1797163321000,payload={success:true,pricing_version:'v1',group_ratio:{default:1},data:[row(a,0.008),row(b,0.02,{completion_ratio:-1})]};
 const pricing=createPricingSync(async()=>{if(!payload)throw Error();return payload},()=>now);
 assert.equal(pricing.report().stale,true);
 await pricing.sync();
 let report=pricing.report();
 assert.equal(report.stale,false);assert.equal(report.version,'v1');
 const find=id=>pricing.report().models.find(m=>m.model===id);
 assert.deepEqual(find(a),{model:a,listed:true,ratio:0.008,completion:1,changed:null,previousRatio:null,previousCompletion:null});
 assert.equal(find(b).ratio,null);
 assert.equal(find(catalog.at(-1)).listed,catalog.length===2);
 now+=1000;payload={...payload,data:[row(a,0.01,{completion_ratio:2})]};
 await pricing.sync();
 assert.deepEqual(find(a),{model:a,listed:true,ratio:0.01,completion:2,changed:now,previousRatio:0.008,previousCompletion:1});
 assert.equal(find(b).listed,false);
 payload=null;now+=1000;
 await pricing.sync();
 report=pricing.report();
 assert.equal(report.stale,true);assert.equal(find(a).ratio,0.01);
});
