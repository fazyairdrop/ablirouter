import {logo,packages,type Config} from './common';
import {modelName,specs} from './data/specs';
import {calculateTokenQuote,formatRupiah} from './data/pricing';
import {icon,snippet} from './ui';
import {snapshot,wib} from './metrics';
import './styles/sheet.css';

type Model=typeof specs[number];
type Feed=ReturnType<typeof snapshot>;
const fmt=(n:number|null)=>n==null?'—':n.toLocaleString('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2});
const chevron='<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m6 3 5 5-5 5"/></svg>';

export function modelSheet(dialog:HTMLDialogElement,config:Config,models:Model[],first:Model,feed:Feed,api=false){
 const get=<T extends HTMLElement=HTMLElement>(id:string)=>dialog.querySelector<T>('#'+id)!;
 let index=models.indexOf(first);
 let qty=packages[0]!;
 let language=0;
 dialog.innerHTML=`<div class="sheet-bar">
  <button class="plain" id="older" aria-label="Model sebelumnya">${chevron}</button>
  <span id="position"></span>
  <button class="plain" id="newer" aria-label="Model berikutnya">${chevron}</button>
  <button class="plain" id="share-model" title="Salin tautan model" aria-label="Salin tautan model"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M9 15l6-6m-5-2 3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3"/></svg></button>
  <button class="plain" id="exit-sheet" aria-label="Tutup" autofocus>${icon('close')}</button>
 </div>
 <div id="sheet-title" aria-live="polite"></div>
 <div class="sheet-body" id="sheet-body"></div>
 <div id="sheet-actions"></div>`;
 const active=()=>models[index]!;
 function quote(){
  const q=calculateTokenQuote(qty);
  get('estimate').innerHTML=`<div><strong>${formatRupiah(q.totalIdr)}</strong><small>${formatRupiah(q.ratePerMillion)} / juta token</small></div>
  ${config.checkout?`<a href="/dashboard.html?paket=${qty}#saldo">${config.sandbox?'Simulasikan':'Pilih paket'} ${icon('arrow')}</a>`:'<small>QRIS belum dibuka</small>'}`;
 }
 function performance(){
  if(api)return;
  const m=active(),v=feed.read(m.id);
  const metric=(label:string,n:number|null,unit:string)=>`<div>${label}<strong>${fmt(n)}<small>${n==null?'':unit}</small></strong></div>`;
  get('readings').innerHTML=metric('Sukses',v.success,'%')+metric('Latensi',v.latency,' s')+metric('Token/dtk',v.tps,'');
  get('source-time').textContent=feed.source;
  const last=Math.floor((feed.end??0)/3600000);
  const samples=new Map(v.history.map(([ts,p])=>[Math.floor(ts/3600000),p]));
  const graph=get('hour-plot');
  const caption=get('hour-value');
  const points=Array.from({length:24},(_,i)=>{
   const slot=last-23+i,p=samples.get(slot);
   return {time:wib(slot*3600000).slice(0,5),p};
  });
  const known=points.filter(point=>point.p!=null).length;
  graph.hidden=!feed.end||!known;
  get('hour-labels').hidden=graph.hidden;
  const captionFor=(i:number)=>{
   if(!feed.end){caption.textContent=feed.source;return}
   const point=points[i]!;
   caption.textContent=point.time+' WIB · '+(point.p==null?'Tanpa data':fmt(point.p)+'%');
   graph.setAttribute('aria-valuetext',caption.textContent);
   graph.setAttribute('aria-valuenow',String(i));
   Array.from(graph.children).forEach((node,j)=>node.classList.toggle('hovered',i===j));
  };
  graph.innerHTML=points.map(({p})=>`<svg viewBox="0 0 12 44" preserveAspectRatio="none" aria-hidden="true">
   <rect width="12" height="44" rx="2" fill="var(--line)"/>
   ${p==null?'':`<rect y="${44-Math.max(1,p*.44)}" width="12" height="${Math.max(1,p*.44)}" rx="2" fill="${p>=98?'var(--green)':p>=90?'var(--accent)':'var(--red)'}"/>`}
  </svg>`).join('');
  const reset=()=>{
   caption.textContent=known?known+' dari 24 jam tercatat':feed.end===undefined?'Memuat…':'Belum ada data';
   graph.querySelector('.hovered')?.classList.remove('hovered');
  };
  graph.onpointermove=graph.onpointerdown=e=>{
   const rect=graph.getBoundingClientRect();
   captionFor(Math.max(0,Math.min(23,Math.floor((e.clientX-rect.left)*24/rect.width))));
  };
  graph.onpointerleave=e=>{if(e.pointerType==='mouse')reset()};
  graph.onblur=reset;
  const pos=()=>Number(graph.getAttribute('aria-valuenow'));
  graph.onfocus=()=>captionFor(pos());
  graph.onkeydown=e=>{
   if(!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
   e.preventDefault();
   captionFor(e.key==='Home'?0:e.key==='End'?23:Math.min(23,Math.max(0,pos()+(e.key==='ArrowRight'?1:-1))));
  };
  if(document.activeElement===graph)captionFor(pos());else reset();
  get('hour-labels').innerHTML=feed.end?[0,6,12,18,23].map(i=>'<span>'+points[i]!.time+'</span>').join(''):'';
  const peers=specs.filter(x=>x.vendor===m.vendor).sort((a,b)=>(feed.read(b.id).tps??-1)-(feed.read(a.id).tps??-1));
  get('speeds').innerHTML=peers.map(x=>`<div class="${x===m?'current':''}"><span>${modelName(x)}</span><b>${fmt(feed.read(x.id).tps)}</b></div>`).join('');
 }
 function render(){
  const m=active();
  const url='/dashboard.html?model='+encodeURIComponent(m.id);
  const enabled=config.models.includes(m.id);
  get('position').textContent=(index+1)+' / '+models.length;
  get<HTMLButtonElement>('older').disabled=index===0;
  get<HTMLButtonElement>('newer').disabled=index===models.length-1;
  get('share-model').dataset.copy=location.origin+'/#models/'+m.id;
  get('sheet-title').innerHTML=`<div class="sheet-brand ${m.family.logo}">${logo(m.family)}</div>
  <div><small>${m.vendor}${m.type==='Abliteration'?'':' &nbsp; / &nbsp; '+m.type}</small>
  <h2 id="sheet-name">${modelName(m).replace('Abliteration','<em>Abliteration</em>')}</h2>
  <button class="plain sheet-id" data-copy="${m.id}" aria-label="Salin ID ${m.id}" title="Salin ID model">${m.id} ${icon('copy')}</button></div>`;
  const body=get('sheet-body');
  const limits=`<details class="technical sheet-limits">
    <summary>Chat teks dan batas API</summary>
    <dl>
     <div><dt>Format</dt><dd>Chat Completions, teks saja</dd></div>
     <div><dt>Riwayat</dt><dd>1–40 pesan per permintaan</dd></div>
     <div><dt>Ukuran pesan</dt><dd>Maksimal 48.000 byte untuk seluruh daftar pesan dalam JSON setelah normalisasi</dd></div>
     <div><dt>Jawaban</dt><dd>1–4.096 token, bawaan 1.024</dd></div>
    </dl>
    <p>Gambar, streaming dan pemanggilan alat belum didukung di Abliroute.</p>
   </details>`;
  body.innerHTML=api?`<button class="plain" id="back-model">${chevron} Kembali ke detail</button>
   <div class="sheet-path"><b>POST</b> /v1/chat/completions</div>${snippet(m.id,language)}
   <p>Simpan kunci di server sebagai <code>ABLIROUTE_KEY</code>.</p>${limits}<a href="/#docs">Dokumentasi API ${icon('external')}</a>`:
   `<p>${m.description}</p><div id="readings"></div>
   <div class="hour-head"><b>Sukses per jam</b><span id="hour-value"></span></div>
   <div id="hour-plot" role="slider" aria-label="Keberhasilan per jam" tabindex="0" aria-valuemin="0" aria-valuemax="23" aria-valuenow="23"></div>
   <div id="hour-labels"></div>
   <div class="sheet-source"><small id="source-time"></small><a href="/#status">Status layanan ${icon('arrow')}</a></div>
   ${limits}
   <div class="quote-head"><label for="token-package">Paket token</label><select id="token-package">${packages.map(n=>`<option value="${n}" ${qty===n?'selected':''}>${n} juta token</option>`).join('')}</select></div>
   <div id="estimate" aria-live="polite"></div>
   <details class="technical"><summary>Kecepatan model dari ${m.vendor}</summary>
    <div class="speed-key"><b>${m.vendor}</b><span>Token/dtk</span></div>
    <div id="speeds"></div>
   </details>`;
  if(api)get('back-model').onclick=()=>{language=Number(dialog.querySelector<HTMLElement>('[data-lang].current')?.dataset.lang??0);api=false;render();get('use-api').focus()};
  else{
   get<HTMLSelectElement>('token-package').onchange=()=>{qty=Number(get<HTMLSelectElement>('token-package').value);quote()};
   quote();performance();
  }
  body.scrollTop=0;
  get('sheet-actions').innerHTML=`<small>${!enabled?'Belum aktif':config.sandbox?'Mode uji':'Tersedia'}</small>
   ${api?`<a class="btn alt" href="${url}#api">API key</a>`:'<button class="alt" id="use-api">Kode API</button>'}
   ${enabled?`<a class="btn" href="${url}#chat">${icon('chat')} Buka chat</a>`:''}`;
  if(!api)get('use-api').onclick=()=>{api=true;render();get('back-model').focus()};
 }
 function step(direction:number){
  language=Number(dialog.querySelector<HTMLElement>('[data-lang].current')?.dataset.lang??language);
  index+=direction;
  render();
  if(location.hash.startsWith('#models/'))history.replaceState(null,'','#models/'+active().id);
 }
 get('older').onclick=()=>step(-1);
 get('newer').onclick=()=>step(1);
 get('exit-sheet').onclick=()=>dialog.close();
 dialog.onclick=e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
 };
 render();
 dialog.showModal();
 return (next:Feed)=>{if(dialog.open){feed=next;performance()}};
}
