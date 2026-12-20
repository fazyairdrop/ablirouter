import {el,logo,type Config} from './common';
import {setupFilters} from './catalogFilters';
import {specs,modelName as name} from './data/specs';
import {calculateTokenQuote,formatRupiah,MAX_MILLIONS} from './data/pricing';
import {modelSheet} from './modelSheet';
import {icon} from './ui';
import {followMetrics,snapshot,wib,type Reading} from './metrics';

type Model=typeof specs[number];
const metrics=[
 {key:'success',label:'Sukses',unit:'%',direction:-1},
 {key:'latency',label:'Latensi',unit:' s',direction:1},
 {key:'tps',label:'Token/dtk',unit:'',direction:-1}
] as const;
const decimal=new Intl.NumberFormat('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2});
const format=(n:number|null,unit:string)=>n==null?'—':decimal.format(n)+unit;
const brand=(m:Model)=>`<span class="model-mark ${m.family.logo}">${logo(m.family)}</span>`;
const label=(m:Model)=>name(m).replace('Abliteration','<em>Abliteration</em>');
const copy=(m:Model)=>`<button class="plain copy-id" title="Salin ID" data-copy="${m.id}" aria-label="Salin ID ${m.id}">${m.id} ${icon('copy')}</button>`;

function timeline(reading:Reading,end?:number|null){
 if(!end||!reading.history.length)return '';
 const hour=3600000,last=Math.floor(end/hour);
 const samples=new Map(reading.history.map(([ts,p])=>[Math.floor(ts/hour),p]));
 return '<span class="success-plot" aria-hidden="true">'+Array.from({length:24},(_,i)=>{
  const slot=last-23+i,p=samples.get(slot);
  const level=p==null?'missing':p>=98?'high':p>=90?'medium':'low';
  return `<i class="${level}" title="${wib(slot*hour)} · ${format(p??null,'%')}"></i>`;
 }).join('')+'</span>';
}

export async function explorer(root:HTMLElement,c:Config,initialProvider='',detailId=''){
 let feed=snapshot(),visible:Model[]=[];
 let refreshModal=()=>{};
 const selected=new Set<Model>();
 const price=formatRupiah(calculateTokenQuote(MAX_MILLIONS).ratePerMillion);
 root.innerHTML=`<div class="market catalog-view">
  <div class="catalog-head">
   <div><h1>Katalog model</h1><p>Bandingkan dua atau tiga model untuk chat teks dan API.${c.sandbox?' Mode uji memberi jawaban simulasi.':''}</p></div>
   <a href="/#harga">Mulai ${price} per juta token ${icon('arrow')}</a>
  </div>
  <div class="browse">
   <div id="facets"></div>
   <div class="results">
    <div class="catalog-bar">
     <label class="catalog-search">${icon('search')}<input type="search" autocomplete="off" id="find" placeholder="Cari model, ID atau pengembang" aria-label="Cari model"><kbd>/</kbd></label>
     <button id="filters" class="alt" aria-haspopup="dialog">${icon('filter')}<span>Filter</span></button>
     <select id="sort" aria-label="Urutkan model"><option value="">Urutan katalog</option><option value="name">Nama A–Z</option><option value="-name">Nama Z–A</option>
      <option value="success">Sukses tertinggi</option><option value="-success">Sukses terendah</option>
      <option value="latency">Latensi terendah</option><option value="-latency">Latensi tertinggi</option>
      <option value="tps">Token/dtk tertinggi</option><option value="-tps">Token/dtk terendah</option></select>
    </div>
    <div id="applied"></div>
    <div class="catalog-info"><b id="result-label" aria-live="polite"></b><a href="/#status" title="Lihat status layanan dan data penyedia"><span id="metric-source">${feed.source}</span> ${icon('arrow')}</a></div>
    <div id="cards">
     <table class="model-table" aria-label="Performa model AI">
      <thead><tr><th aria-label="Pilih untuk dibandingkan"></th>
       ${[{key:'name',label:'Model'},...metrics].map(({key,label})=>`<th scope="col"><button class="plain" data-sort="${key}">${label}<span aria-hidden="true">↕</span></button></th>`).join('')}
       <th scope="col">Akses</th>
      </tr></thead>
      <tbody id="model-rows"></tbody>
     </table>
     <div class="no-results" hidden><b>Tidak ada model yang cocok</b><p>Coba kata kunci lain atau hapus filter.</p><button class="alt">Reset pencarian dan filter</button></div>
    </div>
    <div id="picks" hidden><button class="plain" id="clear">Hapus pilihan</button>
     <button id="compare"><span></span> ${icon('arrow')}</button></div>
    <div class="notes"><b>Cara membaca data</b><p>Latensi menunjukkan waktu respons dalam detik. Token/dtk menunjukkan jumlah token keluaran per detik. Buka detail model untuk melihat tingkat keberhasilan per jam selama 24 jam. Data penyedia diperiksa setiap 30 detik. Tanda — berarti data belum tersedia.</p></div>
   </div>
  </div>
 </div>
 <dialog id="filter-sheet" aria-label="Filter model"></dialog>
 <dialog id="model-sheet" aria-labelledby="sheet-name"></dialog>
 <dialog id="detail" class="compare-modal" aria-labelledby="compare-title"></dialog>`;
 const {filter,sort,clear}=setupFilters(root,c,initialProvider,paint);
 const cards=el('cards'),rows=el('model-rows'),picks=el('picks');
 const table=cards.querySelector('table')!;
 const empty=cards.querySelector<HTMLElement>('.no-results')!;
 empty.querySelector('button')!.onclick=clear;
 const headers=table.querySelectorAll<HTMLButtonElement>('[data-sort]');
 for(const button of headers)button.onclick=()=>{
  const key=button.dataset.sort!;
  sort.value=sort.value===key?'-'+key:key;
  paint();
 };

 function show(m:Model,api=false){
  const update=modelSheet(el('model-sheet') as HTMLDialogElement,c,visible.includes(m)?visible:[m],m,feed,api);
  refreshModal=()=>update(feed);
 }
 function compare(){
  const modal=el('detail') as HTMLDialogElement;
  const models=[...selected];
  modal.innerHTML=`<div class="between"><h2 id="compare-title">Bandingkan model</h2><button id="compare-close" autofocus aria-label="Tutup" class="plain">${icon('close')}</button></div>
   <div class="compare-scroll" tabindex="0"><table aria-label="Perbandingan model"><thead><tr><th scope="col">Model</th>
    ${models.map(m=>`<th scope="col">${brand(m)} <b>${label(m)}</b>${copy(m)}</th>`).join('')}
   </tr></thead><tbody>
    <tr><th scope="row">Pengembang</th>${models.map(m=>`<td>${m.vendor}</td>`).join('')}</tr>
    ${metrics.map(({key,label})=>`<tr data-metric="${key}"><th scope="row">${label}</th>${models.map(()=>'<td></td>').join('')}</tr>`).join('')}
    <tr><th scope="row">Keterangan</th>${models.map(m=>`<td>${m.description}</td>`).join('')}</tr>
    <tr><th scope="row">Akses</th>${models.map(m=>`<td><button class="alt" data-inspect>Detail ${icon('arrow')}</button> ${c.models.includes(m.id)?'':'Belum aktif'}</td>`).join('')}</tr>
   </tbody></table></div>
   <p><span id="compare-source"></span> · Angka yang disorot menunjukkan nilai terbaik di antara data yang tersedia.</p>`;
  refreshModal=()=>{
   if(!modal.open)return;
   el('compare-source').textContent=feed.source;
   for(const {key,direction,unit} of metrics){
    const values=models.map(m=>feed.read(m.id)[key]);
    const measured=values.filter((v):v is number=>v!=null);
    const best=direction===1?Math.min(...measured):Math.max(...measured);
    modal.querySelectorAll(`[data-metric="${key}"] td`).forEach((cell,i)=>{
     cell.textContent=format(values[i]??null,unit);
     cell.classList.toggle('leader',values[i]===best&&measured.some(v=>v!==best));
    });
   }
  };
  modal.querySelectorAll<HTMLButtonElement>('[data-inspect]').forEach((btn,i)=>btn.onclick=()=>{
   modal.close();show(models[i]!);
  });
  el('compare-close').onclick=()=>modal.close();
  modal.showModal();modal.scrollTop=0;refreshModal();
 }
 const compareButton=el('compare') as HTMLButtonElement;
 compareButton.onclick=compare;
 el('clear').onclick=()=>{selected.clear();selection()};
 function selection(){
  picks.hidden=!selected.size;
  compareButton.disabled=selected.size<2;
  compareButton.querySelector('span')!.textContent='Bandingkan '+selected.size+' / 3';
  rows.querySelectorAll<HTMLInputElement>('.compareBox').forEach((box,i)=>{
   box.checked=selected.has(visible[i]!);
   box.disabled=!box.checked&&selected.size===3;
  });
 }
 function paint(){
  const shown=filter();
  const key=sort.value.replace(/^-/,'');
  const metric=metrics.find(m=>m.key===key);
  const direction=(metric?.direction??1)*(sort.value.startsWith('-')?-1:1);
  if(!key)shown.sort((a,b)=>Number(b.type==='Abliteration')-Number(a.type==='Abliteration'));
  else if(key==='name')shown.sort((a,b)=>direction*name(a).localeCompare(name(b),'id',{numeric:true}));
  else if(metric)shown.sort((a,b)=>{
   const x=feed.read(a.id)[metric.key],y=feed.read(b.id)[metric.key];
   if(x==null||y==null)return Number(x==null)-Number(y==null);
   return direction*(x-y);
  });
  for(const button of headers){
   const active=button.dataset.sort===key;
   button.parentElement!.setAttribute('aria-sort',active?(direction===1?'ascending':'descending'):'none');
   button.querySelector('span')!.textContent=active?(direction===1?'↑':'↓'):'↕';
  }
  visible=shown;
  el('result-label').textContent=shown.length===specs.length?shown.length+' model':shown.length+' dari '+specs.length+' model';
  const previous=rows.contains(document.activeElement)?document.activeElement?.getAttribute('aria-label'):null;
  table.hidden=!shown.length;empty.hidden=!!shown.length;
  rows.innerHTML=shown.map((m,i)=>{
   const v=feed.read(m.id);
   return `<tr data-row="${m.id}" data-index="${i}">
    <td><label><input class="compareBox" type="checkbox" aria-label="Bandingkan ${m.id}"></label></td>
    <th scope="row"><div class="model-ref">${brand(m)}<div>
     <button class="plain inspect" aria-label="Detail ${name(m)}">${label(m)}</button>
     ${copy(m)}${c.models.includes(m.id)?'':'<small>Belum aktif</small>'}
    </div></div></th>
    ${metrics.map(({label,key,unit})=>`<td class="measure"><small>${label}</small>${key==='success'?timeline(v,feed.end):''}${format(v[key],unit)}</td>`).join('')}
    <td><button class="plain codeLink" aria-label="Kode API ${m.id}">API</button><button class="plain open" aria-label="Buka detail ${m.id}">${icon('arrow')}</button></td>
   </tr>`;
  }).join('');
  selection();
  if(previous)rows.querySelector<HTMLElement>('[aria-label="'+CSS.escape(previous)+'"]')?.focus({preventScroll:true});
 }
 rows.onclick=e=>{
  const target=e.target as Element;
  const row=target.closest<HTMLElement>('[data-row]');
  if(!row||target.closest('input,label,[data-copy]'))return;
  show(visible[Number(row.dataset.index)]!,!!target.closest('.codeLink'));
 };
 rows.onchange=e=>{
  const box=e.target as HTMLInputElement;
  const m=visible[Number(box.closest<HTMLElement>('[data-row]')!.dataset.index)]!;
  if(box.checked)selected.add(m);else selected.delete(m);
  selection();
 };
 const requested=specs.find(m=>m.id===detailId);
 paint();
 followMetrics(cards,data=>{
  feed=data;
  el('metric-source').textContent=feed.source;
  paint();refreshModal();
 });
 if(requested){
  show(requested);
  el('model-sheet').addEventListener('close',()=>{
   if(root.isConnected)history.replaceState(null,'','#models');
  },{once:true});
 }
}
document.addEventListener('keydown',e=>{
 const input=document.querySelector<HTMLInputElement>('#find');
 if(!input||document.querySelector('dialog[open]'))return;
 if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!(e.target as Element).closest('input,textarea,select')){
  e.preventDefault();input.focus();
 }
});
