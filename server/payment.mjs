import { createHmac } from 'node:crypto';
import { env,check,sandbox,mode,equal,random,run,one,atomic } from './store.mjs';
import { calculateTokenQuote, validQuantity } from '../src/data/pricing.ts';
import { models } from './ai.mjs';
const base=env.KIPAY_BASE||'https://api.kipay.biz.id';
check(['https://api.kipay.biz.id','https://api.kipay.id'].includes(base),'KIPAY_BASE tidak valid');
export const checkout=Boolean(env.KIPAY_API_KEY&&env.KIPAY_WEBHOOK_SECRET&&models.length&&(sandbox||env.SALES_ENABLED==='true'));
async function kipay(path,body){
 const res=await fetch(base+'/api/pay/'+encodeURIComponent(env.KIPAY_API_KEY)+'/transactions'+path,{
 method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(12000),
 headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 check(res.ok,'KiPay belum bisa memproses transaksi.',502);
 if(path.endsWith('.png')){
  check(res.headers.get('content-type')?.startsWith('image/png'),'QR tidak valid.',502);
  return Buffer.from(await res.arrayBuffer());
 }
 const data=await res.json();
 return data.data??data;
}
export async function createOrder(uid,m){
 check(validQuantity(m),'Jumlah pembelian harus 5–100 juta token.');
 check(checkout,'Pembayaran belum dibuka.',503);
 const {totalIdr:price,millions}=calculateTokenQuote(m);
 const t=await kipay('',{amount:price,note:'AR-'+random().slice(0,16)});
 check(t.mode===mode&&t.requested_amount===price&&Number.isSafeInteger(t.amount)&&t.amount>=price&&
 typeof t.trx_id==='string'&&/^[\w-]+$/.test(t.trx_id)&&t.status==='pending'&&typeof t.expires_at==='string','Data invoice KiPay tidak cocok.',502);
 run('INSERT INTO orders VALUES(?,?,?,?,?,?,?,?)',t.trx_id,uid,price,t.amount,millions*1e6,'pending',t.expires_at,Date.now());
 return {id:t.trx_id};
}
export const qr=id=>kipay('/'+encodeURIComponent(id)+'/qr.png');
export async function webhook(headers,raw){
 const time=headers['x-webhook-timestamp'], delivery=headers['x-webhook-delivery'];
 check(env.KIPAY_WEBHOOK_SECRET && env.KIPAY_API_KEY && delivery && Math.abs(Date.now()-Date.parse(time))<=300000,'Webhook ditolak.',401);
 const sig=createHmac('sha256',env.KIPAY_WEBHOOK_SECRET).update(time+'.'+delivery+'.'+raw).digest('hex');
 check(equal('sha256='+sig,headers['x-webhook-signature']),'Tanda tangan salah.',401);
 const {event,transaction:t}=JSON.parse(raw);
 if(event==='webhook.test')return;
 check(['transaction.paid','transaction.expired'].includes(event)&&t?.mode===mode);
 const order=one('SELECT * FROM orders WHERE id=?',t.trx_id);
 check(order,'Order belum ditemukan.',404);
 if(order.status==='paid')return;
 const current=await kipay('/'+encodeURIComponent(order.id));
 check(current.trx_id===order.id&&current.mode===mode&&current.requested_amount===order.price&&
 current.amount===order.total&&current.status===event.split('.')[1],'Status KiPay belum cocok.',409);
 atomic(()=>{
  if(run("UPDATE orders SET status=? WHERE id=? AND status!='paid'",current.status,order.id).changes&&current.status==='paid'){
   run('UPDATE users SET balance=balance+? WHERE id=?',order.tokens,order.uid);
  }
 });
}
