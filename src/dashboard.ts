import {main,mark,el,request,esc,num,toast,type Config} from './common';
import {calculator} from './tokenPicker';
import {validQuantity,MIN_MILLIONS,formatRupiah as rp} from './data/pricing';
import {modelName,specs} from './data/specs';
import {explorer} from './explorer';
import {docs,icon,snippet} from './ui';
import {overview} from './usage';
import {initThemeToggle} from './lib/theme';
import './styles/console.css';

interface Order {id:string;tokens:number;price:number;total:number;status:string;expires:string;created:number}
interface User extends Config {
 email:string;emailEnabled?:boolean;emailVerified?:boolean;id:number;linked:boolean;balance:number;admin:boolean;
 keys:{label:string;expires:number}[]; orders:Order[];
 usage:{created:number;model:string;channel:string;input:number;output:number}[]
}
const date=(n:number)=>new Date(n).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'});
const params=new URLSearchParams(location.search);
let u:User,model=params.get('model')||'',busy=false;
let messages:Turn[]=[];
let draft='';
const tabs:Record<string,string>={usage:'Ringkasan',chat:'Chat',models:'Model',aktivitas:'Riwayat',api:'API key',telegram:'Telegram',docs:'Dokumentasi',saldo:'Saldo'};
function current(){
 const hash=location.hash.slice(1);
 return Object.hasOwn(tabs,hash)?hash:params.has('model')?'chat':'usage';
}
function balance(){
 main.querySelectorAll('[data-balance]').forEach(node=>node.textContent=num(u.balance));
}
async function refresh(){
 u=await request<User>('me');
 balance();
}
function setDrawer(open:boolean){
 main.classList.toggle('opened',open);
 el('mobile').setAttribute('aria-expanded',String(open));
 el('work').inert=open;
 if(open)el('collapse').focus();
}
async function start(){
 u=await request<User>('me');
 if(u.admin)tabs.admin='Admin';
 main.className='console';
 const nav=(key:string)=>`<a aria-label="${tabs[key]}" title="${tabs[key]}" href="#${key}">${icon(key)}<span>${tabs[key]}</span></a>`;
 main.innerHTML=`
 <aside id="rail" aria-label="Dashboard">
  <div class="between"><a class="brand" href="/">${mark}<span>Abliroute</span></a><button id="collapse" class="plain" title="Ubah ukuran menu" aria-label="Ubah ukuran menu" aria-expanded="true">${icon('menu')}</button></div>
  <nav class="navgroup" aria-label="Menu utama">
   <small>Ruang kerja</small>${['usage','chat','models','aktivitas'].map(nav).join('')}
   <small>Kelola akun</small>${['saldo','api','telegram',...(u.admin?['admin']:[])].map(nav).join('')}
  </nav>
  <nav class="navgroup bottom" aria-label="Panduan">
   ${nav('docs')}
   <a href="/#bantuan" title="Bantuan" aria-label="Bantuan">${icon('chat')}<span>Bantuan</span>${icon('external')}</a>
   <a href="/community" target="_blank" rel="noreferrer" aria-label="Komunitas Telegram" title="Komunitas Telegram">${icon('telegram')}<span>Komunitas</span>${icon('external')}</a>
  </nav>
  <div class="account"><b>${esc(u.email[0]?.toUpperCase())}</b><div><span title="${esc(u.email)}">${esc(u.email)}</span><p>Akun #${u.id}</p></div><button id="logout" class="plain" title="Keluar" aria-label="Keluar">${icon('out')}</button></div>
 </aside>
 <button class="shade" aria-label="Tutup menu" tabindex="-1"></button>
 <section class="workspace" id="work" aria-labelledby="section">
  <div class="between heading">
   <button class="plain" id="mobile" aria-label="Buka menu" aria-controls="rail" aria-expanded="false">${icon('menu')}</button>
   <div class="trail"><a href="#usage">Dashboard</a><span>/</span><h1 id="section" tabindex="-1"></h1></div>
   <div class="row">${u.sandbox?'<small class="sandbox" title="Saldo uji dan respons contoh">Sandbox</small>':''}
    <button class="plain theme" aria-label="Ubah tema" data-theme-toggle>
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" width="19" height="19" aria-hidden="true">
      <path class="moon" d="M10 3a9 9 0 1 0 11 11A8 8 0 0 1 10 3Z"/>
      <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g>
     </svg>
    </button>
    <a class="funds" href="#saldo"><span><b data-balance></b> token</span><strong>${u.checkout?'+ Isi saldo':'Lihat saldo'}</strong></a>
   </div>
  </div>
  <div id="pane"></div>
 </section>`;
 initThemeToggle(()=>{});
 const logout=el('logout') as HTMLButtonElement;
 logout.onclick=async()=>{
  logout.disabled=true;
  try{await request('logout',{});sessionStorage.removeItem('abliroute-draft');location.replace('/')}
  finally{logout.disabled=false}
 };
 const mobile=matchMedia('(max-width: 800px)');
 const close=()=>{setDrawer(false);el('mobile').focus()};
 mobile.onchange=()=>setDrawer(false);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&main.classList.contains('opened'))close()});
 el('collapse').onclick=()=>{
  if(mobile.matches)return close();
  el('collapse').setAttribute('aria-expanded',String(!main.classList.toggle('collapsed')));
 };
 main.querySelector<HTMLButtonElement>('.shade')!.onclick=close;
 el('mobile').onclick=()=>setDrawer(true);
 el('rail').onclick=e=>{if((e.target as Element).closest('a')&&mobile.matches)close()};
 balance();
 window.onhashchange=()=>{render();el('section').focus({preventScroll:true})};
 render();
 setInterval(async()=>{
  if(document.hidden||ordering||(busy&&current()!=='saldo'))return;
  if(current()==='saldo'&&el('invoices')?.querySelector('.qr')){
   const active=u.orders.find(o=>o.id===selected);
   if(active&&expiry(active)<=Date.now())invoices();
  }
  const previous=u;
  await refresh();
  const changed=(field:'orders'|'usage')=>JSON.stringify(previous[field])!==JSON.stringify(u[field]);
  const tab=current();
  if(tab==='saldo'&&!ordering&&el('invoices')){
   if(previous.checkout!==u.checkout)billing();
   else if(changed('orders'))invoices();
  }
  if(
    (tab==='telegram'&&previous.linked!==u.linked)||
    (tab==='aktivitas'&&changed('usage'))||
    (tab==='usage'&&(changed('usage')||previous.linked!==u.linked||previous.keys.length!==u.keys.length||previous.emailVerified!==u.emailVerified))){
   const y=scrollY;
   render(false);
   window.scrollTo(0,y);
  }
 },10000);
}
function render(resetScroll=true){
 const key=current();
 if(resetScroll)window.scrollTo(0,0);
 main.querySelectorAll('#rail a').forEach(a=>{
  const active=a.getAttribute('href')==='#'+key;
  a.classList.toggle('active',active);
  if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 el('section').textContent=tabs[key]!;
 document.title=tabs[key]+' · Abliroute';
 el('pane').innerHTML=`<div id="body" class="stack view-${key}"></div>`;
 switch(key){
 case 'usage':{
  el('body').innerHTML=`
   <div class="desk-title between"><h2>Ringkasan akun</h2><a class="btn" href="#chat">${icon('chat')} Buka chat</a></div>
   <div class="totals">
    <a href="#saldo"><span>Saldo ${u.sandbox?'uji':'token'} ${icon('arrow')}</span><strong data-balance>${num(u.balance)}</strong></a>
    <a href="#api"><span>API key aktif ${icon('arrow')}</span><strong>${u.keys.length} <i>/ 10</i></strong></a>
    <a href="#telegram"><span>Telegram ${icon('arrow')}</span><strong class="connection">${!u.bot?'Belum tersedia':u.linked?'Terhubung':'Hubungkan akun'}</strong></a>
   </div>
   <div class="account-checks row">
    ${u.emailEnabled?u.emailVerified?'<span class="good">Email terverifikasi</span>':'<a href="/login.html#verify">Verifikasi email '+icon('arrow')+'</a>':''}
    <a href="/#status">Status layanan ${icon('external')}</a>
   </div>
   <div id="graphs" class="stack"><p role="status">Memuat pemakaian…</p></div>`;
  return void overview(el('graphs'),u.keys.length);
 }
 case 'models':return void explorer(el('body'),u);
 case 'docs':return docs(el('body'),u);
 case 'saldo':return billing();
 case 'telegram':return link();
 case 'api':return keys();
 case 'aktivitas':return activity();
 case 'admin':if(u.admin)return void admin();return;
 case 'chat':return chat();
 }
}
const friendly=(id:string)=>{
 const item=specs.find(s=>s.id===id);
 return item?modelName(item):id;
};
const examples=[
 ['Belajar','Jelaskan cara kerja API dengan contoh sederhana.'],
 ['Kode','Buat rencana belajar Python selama 14 hari.'],
 ['Menulis','Bantu saya menyusun email penawaran produk.']
];
interface TokenCount {prompt_tokens:number;completion_tokens:number;total_tokens:number}
interface Turn {
 role:'assistant'|'user';content:string;model?:string;usage?:TokenCount;truncated?:boolean;
}
interface Reply {
 model:string;usage:TokenCount;
 choices:{message:{content:string};finish_reason:string}[];
}
const defaults={system:'',maxTokens:1024,temperature:''};
let preferences={...defaults};
let failure='';
const custom=()=>preferences.system!==''||preferences.maxTokens!==defaults.maxTokens||preferences.temperature!=='';
const contextLimit=38; // 19 pairs, leaving space for an optional system prompt and the new message.
function openSettings(){
 const dialog=el('options') as HTMLDialogElement;
 dialog.innerHTML=`<form class="stack" autocomplete="off">
  <div class="between"><h2 id="options-title">Pengaturan chat</h2><button class="plain" type="button" aria-label="Tutup" id="dismiss-options">${icon('close')}</button></div>
  <label for="system">Instruksi sistem <small>Opsional</small></label>
  <textarea id="system" rows="4" maxlength="4000" placeholder="Contoh: Jawab dalam bahasa Indonesia dan sertakan contoh kode."></textarea>
  <p>Instruksi ini ikut dikirim setiap kali kamu mengirim pesan. Hindari kata sandi, API key, dan data pribadi.</p>
  <div class="parameters">
   <label>Batas token jawaban
    <input required type="number" inputmode="numeric" id="max-tokens" name="max_tokens" min="1" max="4096" value="${preferences.maxTokens}">
    <small>1 hingga 4.096 token</small>
   </label>
   <label>Temperature
    <input type="number" inputmode="decimal" id="temperature" name="temperature" min="0" max="2" step="any" value="${esc(preferences.temperature)}" placeholder="Bawaan model">
    <small>0 hingga 2, opsional</small>
   </label>
  </div>
  <p>Temperature rendah cenderung menghasilkan jawaban yang lebih konsisten. ${u.sandbox?'Mode uji hanya mengembalikan jawaban contoh.':'Kosongkan untuk mengikuti pengaturan model.'}</p>
  <p>Chat baru atau memuat ulang halaman akan menghapus percakapan dan pengaturan ini.</p>
  <div class="between"><button type="button" class="plain" id="defaults">Pulihkan bawaan</button><button type="submit">Terapkan</button></div>
 </form>`;
 const prompt=el('system') as HTMLTextAreaElement;
 const limit=el('max-tokens') as HTMLInputElement;
 const temperature=el('temperature') as HTMLInputElement;
 prompt.value=preferences.system;
 el('dismiss-options').onclick=()=>dialog.close();
 el('defaults').onclick=()=>{
  prompt.value=defaults.system;
  limit.value=String(defaults.maxTokens);
  temperature.value=defaults.temperature;
 };
 dialog.querySelector('form')!.onsubmit=e=>{
  e.preventDefault();
  preferences={system:prompt.value.trim(),maxTokens:limit.valueAsNumber,temperature:temperature.value};
  dialog.close();
  el('configure').classList.toggle('custom',custom());
  el('configure').setAttribute('aria-label',custom()?'Pengaturan chat diubah':'Pengaturan chat');
  el('limit-value').textContent=num(preferences.maxTokens);
  toast('Pengaturan diterapkan untuk pesan berikutnya.');
 };
 dialog.onclose=()=>dialog.replaceChildren();
 dialog.showModal();
}
function turnMarkup(m:Turn,index:number){
 const mine=m.role==='user',usage=m.usage;
 const copy=mine?'Salin pesan':'Salin jawaban';
 return `<article class="turn ${mine?'mine':''}">
   <div class="between"><strong>${mine?'Kamu':esc(friendly(m.model||model))}</strong><button class="plain" data-message="${index}" aria-label="${copy}" title="${copy}">${icon('copy')}${mine?'':' Salin'}</button></div>
   <div class="turn-text">${esc(m.content)}</div>
   ${usage?`<p class="turn-meta">${num(usage.prompt_tokens)} masuk · ${num(usage.completion_tokens)} keluar · ${num(usage.total_tokens)} token${u.sandbox?' uji':''}</p>`:''}
   ${m.truncated?'<p class="warn">Jawaban terpotong karena mencapai batas token.</p>':''}
  </article>`;
}
function chat(){
 if(!u.models.includes(model))model=u.models[0]||'';
 const noChat=!messages.length;
 const total=messages.reduce((s,m)=>s+(m.usage?.total_tokens??0),0);
 const pending=busy?'disabled':'';
 el('body').innerHTML=`
 <div class="chat-tools">
  <label for="model">Model</label>
  <select id="model" aria-label="Model AI">${u.models.map(m=>`<option value="${esc(m)}">${esc(friendly(m))}</option>`).join('')||'<option value="">Belum tersedia</option>'}</select>
  <button class="alt ${custom()?'custom':''}" id="configure" aria-label="${custom()?'Pengaturan chat diubah':'Pengaturan chat'}" title="Pengaturan chat" aria-haspopup="dialog" ${pending}>${icon('filter')}<span>Pengaturan</span></button>
  <button class="alt" id="reset" ${pending}>+ Chat baru</button>
 </div>
 <div class="dialogue" id="thread" role="log" aria-label="Percakapan" tabindex="0">${noChat&&!failure?`
  <div class="welcome">
   ${mark}
   <h2>${model?'Apa yang ingin kamu <em>bahas?</em>':'Belum ada model aktif'}</h2>
   ${model?`<div class="suggestions">${examples.map(([label,text],index)=>`<button type="button" class="plain" data-example="${index}"><span>${label}</span>${text}${icon('arrow')}</button>`).join('')}</div>`:'<p>Hubungi pengelola untuk mengaktifkan model.</p>'}
  </div>`:messages.map(turnMarkup).join('')}
  ${busy?`<p class="responding" role="status">Menunggu jawaban ${esc(friendly(model))}…</p>`:''}
  ${failure?`<div class="chat-error" role="alert"><strong>Jawaban belum diterima</strong><p>${esc(failure)}</p><p>Pesan tetap di kolom tulis. Cek <a href="#aktivitas">riwayat pemakaian</a> sebelum mengirim ulang.</p></div>`:''}
 </div>
 <div class="composer">
  <form id="send">
   <textarea required maxlength="12000" autocomplete="off" aria-label="Pesan" placeholder="Tulis pesan…" rows="2" ${busy||!model?'disabled':''}></textarea>
   <div class="between">
    <p class="chat-meter">${total?`<strong>${num(total)} token${u.sandbox?' uji':''}</strong> di chat ini`:u.sandbox?'Jawaban contoh · Token uji':'Riwayat ikut memakai token'}<span>Batas jawaban <b id="limit-value">${num(preferences.maxTokens)}</b> token</span></p>
    <button ${busy||!model?'disabled':''}>${busy?'Menunggu':failure?'Kirim ulang':'Kirim'} ${icon('arrow')}</button>
   </div>
  </form>
  <p class="chat-help">${messages.length>contextLimit?'Hanya 19 pasang pesan terakhir yang disertakan.':'Enter untuk mengirim · Shift + Enter untuk baris baru'}${total?' · Riwayat ikut memakai token':''}</p>
 </div>
 <dialog id="options" aria-labelledby="options-title"></dialog>`;
 const field=main.querySelector<HTMLTextAreaElement>('#send textarea')!;
 const submit=main.querySelector<HTMLButtonElement>('#send button')!;
 const update=()=>{draft=field.value;submit.disabled=busy||!model||!draft.trim()};
 field.value=draft;
 field.oninput=update;
 update();
 if(!busy&&field.value)field.focus({preventScroll:true});
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!e.repeat){e.preventDefault();if(!submit.disabled)field.form!.requestSubmit()}};
 const select=el('model') as HTMLSelectElement;
 select.value=model;select.disabled=busy||!model;
 select.onchange=()=>{
  model=select.value;update();
  if(messages.length)toast('Model baru akan menerima riwayat saat kamu mengirim pesan berikutnya.');
 };
 el('configure').onclick=openSettings;
 el('reset').onclick=()=>{
  if(busy)return;
  if((messages.length||draft.trim()||custom())&&!confirm('Mulai chat baru? Percakapan, draf, dan pengaturan chat ini akan dihapus.'))return;
  messages=[];draft='';failure='';preferences={...defaults};
  chat();
  main.querySelector<HTMLTextAreaElement>('#send textarea')!.focus();
 };
 const thread=el('thread');
 thread.querySelectorAll<HTMLButtonElement>('[data-example]').forEach((b,i)=>b.onclick=()=>{
  field.value=examples[i]![1]!;
  update();field.focus();
 });
 thread.querySelectorAll<HTMLButtonElement>('[data-message]').forEach((b,i)=>b.onclick=async()=>{
  try{await navigator.clipboard.writeText(messages[i]!.content);toast('Teks disalin')}
  catch{toast('Salin teks secara manual.')}
 });
 if(!noChat||failure)thread.scrollTop=thread.scrollHeight;
 el('send').onsubmit=async e=>{
  e.preventDefault();
  const content=field.value.trim();
  if(!content||busy||!model||!u.models.includes(model))return;
  const history=messages.slice(-contextLimit).map(({role,content})=>({role,content}));
  const payload=[...(preferences.system?[{role:'system',content:preferences.system}]:[]),...history,{role:'user',content}];
  if(new TextEncoder().encode(JSON.stringify(payload)).length>48000){
   failure='Percakapan terlalu panjang. Persingkat pesan atau mulai chat baru.';
   chat();return;
  }
  draft='';failure='';busy=true;messages.push({role:'user',content});chat();
  try{
   const r=await request<Reply>('chat',{
    model,messages:payload,max_tokens:preferences.maxTokens,
    ...(preferences.temperature===''?{}:{temperature:Number(preferences.temperature)})
   });
   const answer=r.choices[0];
   if(!answer?.message?.content||!Number.isSafeInteger(r.usage?.total_tokens))throw new TypeError();
   messages.push({role:'assistant',content:answer.message.content,model:r.model,usage:r.usage,truncated:answer.finish_reason==='length'});
  }catch(err){
   draft=content;messages.pop();
   failure=err instanceof TypeError||err instanceof SyntaxError?'Koneksi terputus atau respons tidak lengkap.':(err as Error).message||'Layanan belum merespons.';
   if(current()!=='chat')toast('Jawaban belum diterima. Periksa chat.');
  }finally{
   busy=false;
   if(current()==='chat'){chat();main.querySelector<HTMLTextAreaElement>('#send textarea')!.focus({preventScroll:true})}
   await refresh();
  }
 };
}

const preset=Number(params.get('paket'));
let qty=validQuantity(preset)?preset:MIN_MILLIONS;
let selected='';
let ordering=false;
const orderState=(status:string)=>({paid:'Lunas',pending:'Menunggu',expired:'Kedaluwarsa'}[status]||esc(status));
// Without a zone offset, retain KiPay's own deadline string instead of assuming local time.
const expiry=(order:Order)=>/(Z|[+-]\d\d:?\d\d)$/i.test(order.expires)?Date.parse(order.expires):NaN;
function receipt(order:Order){
 const pending=order.status==='pending';
 const expires=expiry(order);
 const passed=Number.isFinite(expires)&&expires<=Date.now();
 const deadline=Number.isFinite(expires)?date(expires)+' waktu lokal':esc(order.expires);
 const canPay=pending&&!passed&&u.checkout;
 const caption=pending?
  passed?'Batas waktu sudah lewat. Jangan bayar lagi. Periksa status terakhir.':
  !u.checkout?'Pembayaran sedang dinonaktifkan. Jangan melakukan pembayaran baru.':
  u.sandbox?'QRIS uji untuk simulasi. Jangan kirim pembayaran nyata.':
  'Pindai QRIS dan bayar sesuai total tagihan. Jika sudah membayar, tunggu konfirmasi tanpa membayar ulang.':
  order.status==='paid'?'Saldo sudah ditambahkan ke akun.':
  order.status==='expired'?'Batas pembayaran sudah lewat. Tagihan ini tidak dapat dibayar.':'Periksa status transaksi sebelum membayar.';
 return `<section class="receipt" id="receipt" tabindex="-1" aria-label="Detail tagihan">
  <div class="stack">
   <div class="between"><span class="status ${order.status==='paid'?'good':''}">${orderState(order.status)}${u.sandbox?' · Uji':''}</span>
   <button class="plain" data-copy="${esc(order.id)}" title="Salin ID tagihan"><code>${esc(order.id)}</code>${icon('copy')}</button></div>
   <p>Total tagihan</p><h2>${rp(order.total)}</h2>
   <dl class="bill-details">
    <dt>Jumlah token</dt><dd>${num(order.tokens)}</dd>
    <dt>Dibuat</dt><dd>${date(order.created)}</dd>
    ${order.price!==order.total?`<dt>Harga paket</dt><dd>${rp(order.price)}</dd><dt>Selisih nominal KiPay</dt><dd>${rp(order.total-order.price)}</dd>`:''}
    ${pending?`<dt>Batas bayar</dt><dd>${deadline}</dd>`:''}
   </dl>
   <p>${caption}</p>
   ${pending?'<small>Status diperbarui setiap 10 detik selama halaman ini aktif.</small>':''}
  </div>
  ${canPay?`<div class="qr"><img width="208" height="208" alt="QRIS KiPay" src="/api/qr/${encodeURIComponent(order.id)}"><p hidden>QRIS belum bisa dimuat. Perbarui status untuk mencoba lagi.</p></div>`:''}
 </section>`;
}
function invoices(focus=false){
 const list=el('invoices');
 const pending=u.orders.find(o=>o.status==='pending');
 el('history').innerHTML=icon('saldo')+(pending?' Tagihan tertunda':' Riwayat transaksi');
 const order=u.orders.find(o=>o.id===selected)??pending;
 selected=order?.id||'';
 const rows=u.orders.map(o=>`
  <button type="button" class="plain invoice" data-id="${esc(o.id)}" aria-pressed="${order===o}">
   <span class="bill-id"><code>${esc(o.id)}</code><small>${date(o.created)}</small></span>
   <span class="bill-tokens">${num(o.tokens)} token</span>
   <span class="bill-status ${o.status==='paid'?'good':''}">${orderState(o.status)}</span>
   <b>${rp(o.total)}</b>${icon('arrow')}
  </button>`).join('');
 list.innerHTML=`
  <div class="between"><h3>Riwayat transaksi</h3><button class="alt" id="sync-orders">${icon('aktivitas')} Perbarui status</button></div>
  ${order?receipt(order):''}
  ${rows?`<p>Hingga 20 transaksi terbaru · Waktu lokal</p><div class="bill-list">${rows}</div>`:'<p>Belum ada transaksi. Rincian tagihan akan muncul di sini.</p>'}`;
 const qr=list.querySelector<HTMLImageElement>('.qr img');
 if(qr)qr.onerror=()=>{qr.hidden=true;qr.parentElement!.querySelector('p')!.hidden=false};
 list.querySelectorAll<HTMLButtonElement>('.invoice').forEach(b=>b.onclick=()=>{
  selected=b.dataset.id!;
  invoices(true);
 });
 const sync=el('sync-orders') as HTMLButtonElement;
 sync.onclick=async()=>{
  sync.disabled=true;sync.textContent='Memeriksa…';
  try{
   await refresh();
   if(!sync.isConnected)return;
   invoices();
   el('sync-orders').focus({preventScroll:true});
   toast('Status transaksi diperbarui.');
  }catch{
   sync.disabled=false;sync.textContent='Coba lagi';
   toast('Status belum bisa dimuat. Coba perbarui lagi.');
  }
 };
 if(focus){
  const target=order?el('receipt'):list;
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'center'});
 }
}
function billing(){
 el('body').innerHTML=`
 <div class="desk-title between">
  <div><p>Saldo ${u.sandbox?'uji':'tersedia'}</p><h2><span data-balance>${num(u.balance)}</span> token</h2></div>
  <div class="row"><button type="button" class="alt" id="history"></button>
  <a class="plain btn" href="#aktivitas">Pemakaian ${icon('arrow')}</a></div>
 </div>
 <div id="pricing"></div>
 <section id="invoices" tabindex="-1" class="stack" aria-label="Riwayat transaksi"></section>`;
 el('history').onclick=()=>{
  selected=u.orders.find(o=>o.status==='pending')?.id||'';
  invoices(true);
 };
 invoices();
 calculator(u,qty,async millions=>{
  if(ordering||!u.checkout)return;
  const duplicate=u.orders.find(o=>o.status==='pending'&&o.tokens===millions*1e6);
  if(duplicate&&!confirm('Ada tagihan dengan jumlah token yang sama. Tetap buat tagihan baru?')){
   selected=duplicate.id;
   invoices(true);
   return;
  }
  ordering=true;
  qty=millions;
  try{
   selected=(await request<{id:string}>('order',{millions})).id;
   await refresh();
   if(current()==='saldo')invoices(true);
  }catch(err){
   toast(err instanceof TypeError?'Koneksi terputus. Periksa riwayat transaksi sebelum membuat tagihan baru.':(err as Error).message);
   if(current()==='saldo')el('sync-orders').focus();
  }finally{ordering=false}
 });
}
function link(){
 if(!u.bot&&!u.linked){
  el('body').innerHTML=`<div class="desk-title"><h2>Bot Telegram</h2></div>
   <section class="connector stack"><h3>Bot belum tersedia</h3>
   <p>Saat ini kamu bisa menggunakan saldo token di chat web atau melalui API.</p>
   <div class="row"><a class="btn" href="#chat">Buka chat ${icon('arrow')}</a><a class="btn alt" href="#api">Kelola API key</a></div></section>`;
  return;
 }
 el('body').innerHTML=`
 <div class="desk-title"><h2>Bot Telegram</h2><p>${u.bot?'Kirim pesan pribadi ke bot dengan saldo akun Abliroute. Setiap pesan diproses terpisah.':'Bot Telegram belum tersedia. Gunakan chat web atau API untuk mengakses model.'}</p></div>
 <section class="connector">
  <div class="between"><div><h3>${u.bot?'@'+esc(u.bot):'Telegram'}</h3><p>${u.linked?'Akun terhubung.':'Buka tautan sekali pakai, lalu tekan Start di Telegram.'}</p></div>
  <button id="link" class="${u.linked?'alt':''}">${u.linked?'Putuskan koneksi':'Buat tautan sekali pakai'}</button></div>
  <div id="url" role="status"></div>
 </section>
 <section class="ledger"><h3>Perintah bot</h3>
 ${[['/model','Lihat daftar model'],['/model 1','Pilih model pertama'],['/saldo','Cek sisa token'],['/topup','Buka halaman saldo']].map(([cmd,description])=>`<div class="line between"><code>${cmd}</code>${description}<button class="plain" aria-label="Salin ${cmd}" data-copy="${cmd}">${icon('copy')}</button></div>`).join('')}</section>`;
 const button=el('link') as HTMLButtonElement;
 button.onclick=async()=>{
  if(u.linked&&!confirm('Putuskan koneksi akun Telegram ini?'))return;
  button.disabled=true;
  try{
   const r=await request<{url?:string}>('link',{remove:u.linked});
   if(r.url&&button.isConnected)el('url').innerHTML='<a class="btn" href="'+esc(r.url)+'" target="_blank" rel="noreferrer">Buka Telegram ↗</a> Berlaku 5 menit. Jangan bagikan.';
   else{await refresh();render()}
  }finally{button.disabled=false}
 };
}
function keys(){
 el('body').innerHTML=`
 <div class="desk-title between"><h2>API key <small>${u.keys.length} / 10</small></h2><button id="create" ${u.keys.length>=10?'disabled':''}>+ Buat API key</button></div>
 <p>Kunci berlaku satu tahun. Simpan di server aplikasi. Semua permintaan memakai saldo akun ini.</p>
 <div id="secret" role="status"></div>
 <div class="ledger">
 ${u.keys.map(k=>`<div class="line between"><code>${esc(k.label)}…</code><span>Berlaku hingga ${date(k.expires)}</span><button class="alt revoke" data-label="${esc(k.label)}" aria-label="Cabut kunci ${esc(k.label)}…">Cabut</button></div>`).join('')||'<p>Belum ada API key aktif.</p>'}</div>
 <section class="stack"><div class="between"><h3>Uji integrasi</h3><a href="#docs">Dokumentasi ${icon('arrow')}</a></div>
 <p>Gunakan variabel <code>ABLIROUTE_KEY</code>. Temukan ID model di <a href="#models">katalog</a>.</p>${snippet(u.models.includes(model)?model:u.models[0]||'MODEL_ID')}</section>`;
 const create=el('create') as HTMLButtonElement;
 create.onclick=async()=>{
  create.disabled=true;
  try{
   const r=await request<{key:string}>('key',{});
   if(current()==='api'){
    el('secret').innerHTML='<p>Salin sekarang. Kunci hanya tampil sekali.</p><pre>'+esc(r.key)+'</pre><button class="alt" data-copy="'+esc(r.key)+'">Salin API key</button> <button class="plain" id="hide-key">Selesai</button>';
    el('hide-key').onclick=()=>{el('secret').replaceChildren();keys()};
   }
   await refresh();
   if(current()==='api'){
    const secret=el('secret');
    keys();
    if(secret.childElementCount){
     el('secret').replaceWith(secret);
     (el('create') as HTMLButtonElement).disabled=true;
    }
   }
  }finally{create.disabled=u.keys.length>=10||Boolean(main.querySelector('#secret:not(:empty)'))}
 };
 el('body').querySelectorAll<HTMLButtonElement>('.revoke').forEach(b=>b.onclick=async()=>{
  if(!confirm('Cabut akses kunci ini?'))return;
  b.disabled=true;b.textContent='Mencabut…';
  try{await request('key',{remove:b.dataset.label})}
  catch(err){b.disabled=false;b.textContent='Cabut';return toast((err as Error).message)}
  await refresh();
  if(current()==='api')render();
 });
}
function table(label:string,heads:string[],rows:string[][]){
 return `<div class="logs" tabindex="0" role="region" aria-label="${label}"><table><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(value=>`<td>${value}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function activity(){
 el('body').innerHTML=`<div class="desk-title"><h2>Riwayat pemakaian</h2><p>Hingga 40 permintaan terakhir dari semua kanal. Waktu mengikuti perangkatmu.</p></div>`+
 (u.usage.length?table('Riwayat pemakaian',['Waktu lokal','Kanal','Model','Input','Output','Total'],u.usage.map(r=>[date(r.created),esc(r.channel),esc(r.model),num(r.input),num(r.output),num(r.input+r.output)])):
 `<section class="empty">${icon('aktivitas')}<h3>Belum ada pemakaian</h3><p>Setelah kamu memakai model, rincian token akan muncul di sini.</p><a class="btn" href="#chat">Buka chat ${icon('arrow')}</a></section>`);
}
interface SupplierPrice {model:string;listed:boolean;ratio:number|null;completion:number|null;changed:number|null;previousRatio:number|null;previousCompletion:number|null}
interface SupplierPricing {checked:number|null;stale:boolean;group:number|null;version:string|null;models:SupplierPrice[]}
const ratioText=(n:number|null)=>n==null?'—':n.toLocaleString('id-ID',{maximumSignificantDigits:4});
function priceNote(m:SupplierPrice){
 if(!m.listed)return '<span class="warn">Tidak tercantum di NBgate</span>';
 if(m.ratio==null)return '<span class="warn">Bukan tarif per token</span>';
 const notes:string[]=[];
 if(m.changed){
  const before=m.previousRatio==null?'':' dari '+ratioText(m.previousRatio)+(m.previousRatio?' ('+(m.ratio>m.previousRatio?'+':'')+((m.ratio/m.previousRatio-1)*100).toLocaleString('id-ID',{maximumFractionDigits:1})+'%)':'');
  notes.push('<span class="warn">Berubah '+date(m.changed)+before+'</span>');
 }
 if(m.completion!==1)notes.push('<span class="warn">Token keluar ×'+ratioText(m.completion)+', Abliroute menagih sama</span>');
 return notes.join('<br>')||'Sesuai';
}
// Supplier ratios are read-only signals: sell prices stay as defined in data/pricing.
function supplierPrices(p:SupplierPricing){
 const state=p.checked?(p.stale?'Data lama · ':'Diperiksa ')+date(p.checked):'Belum berhasil diperiksa sejak server berjalan';
 const flagged=p.models.filter(m=>!m.listed||m.ratio==null||m.changed||m.completion!==1).length;
 return `<section class="stack supplier-prices"><div class="between"><h3>Harga pemasok NBgate</h3><small class="${p.stale?'warn':''}">${state}</small></div>
 <p>Rasio dari daftar harga publik NBgate${p.group!=null&&p.group!==1?' · rasio grup default '+ratioText(p.group):''}. Harga paket Abliroute tidak ikut berubah. ${flagged?`<b>${flagged} model perlu ditinjau.</b>`:'Tidak ada perubahan yang perlu ditinjau.'}</p>
 ${p.models.length?table('Harga pemasok NBgate',['Model','Rasio model','Rasio keluar','Catatan'],p.models.map(m=>[esc(m.model),ratioText(m.ratio),ratioText(m.completion),priceNote(m)])):'<p>Belum ada data harga pemasok.</p>'}</section>`;
}
async function admin(){
 const root=el('body');
 root.innerHTML='<p role="status">Memuat penjualan…</p>';
 const r=await request<{users:{users:number;balance:number};sales:{count:number;gross:number};costs:{supplier:string;model:string;input:number;output:number}[];pending:{id:string;total:number}[];supplierPricing:SupplierPricing}>('admin').catch(()=>null);
 if(!root.isConnected)return;
 if(!r){
  root.innerHTML='<div class="between"><p role="alert">Data penjualan belum bisa dimuat.</p><button class="alt">Coba lagi</button></div>';
  root.querySelector('button')!.onclick=()=>void admin();
  return;
 }
 root.innerHTML=`<div class="desk-title"><h2>Penjualan</h2><p>${num(r.users.balance)} token tersisa di akun pelanggan</p></div>
 <div class="totals"><div><span>Penjualan bruto</span><strong>${rp(r.sales.gross||0)}</strong></div><div><span>Pembayaran</span><strong>${num(r.sales.count)}</strong></div><div><span>Akun</span><strong>${num(r.users.users)}</strong></div></div>
 <h3>Pemakaian per penyedia</h3>${r.costs.length?table('Pemakaian per penyedia',['Penyedia','Model','Input','Output'],r.costs.map(c=>[esc(c.supplier),esc(c.model),num(c.input),num(c.output)])):'<p>Belum ada pemakaian.</p>'}
 ${supplierPrices(r.supplierPricing)}
 <section class="ledger"><h3>Menunggu pembayaran</h3>${r.pending.map(o=>`<div class="line between"><code>${esc(o.id)}</code><b>${rp(o.total)}</b></div>`).join('')||'<p>Tidak ada tagihan tertunda.</p>'}</section>`;
}
void start().catch(()=>{
 main.innerHTML='<div class="empty" role="alert"><h2>Dashboard belum bisa dibuka</h2><p>Periksa koneksi, lalu coba lagi.</p><button class="btn" id="retry">Muat ulang</button></div>';
 el('retry').onclick=()=>location.reload();
});
