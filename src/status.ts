import {esc,logo,request,type Config} from './common';
import {specs,modelName} from './data/specs';
import {followMetrics,snapshot,wib,type Reading} from './metrics';
import {icon} from './ui';
import './styles/status.css';

interface Incident {title:string;description:string;startedAt:string;resolvedAt:string|null}
interface Status {sandbox:boolean;checkout:boolean;bot:boolean;incidents:Incident[]}
const hour=3600000;
const date=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',day:'numeric',month:'short',year:'numeric'});
const percent=new Intl.NumberFormat('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2});
const ratio=(value:number|null)=>value==null?'—':percent.format(value)+'%';
const stamp=(ms:number)=>date.format(ms)+' · '+wib(ms);
const validDate=(v:unknown)=>typeof v==='string'&&Number.isFinite(Date.parse(v));
function validStatus(s:Status){
 return [s?.sandbox,s?.checkout,s?.bot].every(v=>typeof v==='boolean')&&Array.isArray(s.incidents)
  &&s.incidents.every(i=>typeof i?.title==='string'&&typeof i.description==='string'&&validDate(i.startedAt)
    &&(i.resolvedAt===null||validDate(i.resolvedAt)));
}
function incidentMarkup(item:Incident){
 const ended=item.resolvedAt;
 return `<article class="incident ${ended?'ended':'ongoing'}">
  <strong>${ended?'Selesai':'Berlangsung'}</strong>
  <h3>${esc(item.title)}</h3><p>${esc(item.description)}</p>
  <small>Mulai ${stamp(Date.parse(item.startedAt))}</small>
  ${ended?`<small>Selesai ${stamp(Date.parse(ended))}</small>`:''}
 </article>`;
}
function incidentLog(list:Incident[]){
 if(!list.length)return '<p>Belum ada insiden yang dicatat operator.</p>';
 const ordered=[...list].sort((a,b)=>Date.parse(b.startedAt)-Date.parse(a.startedAt));
 const open=ordered.filter(i=>!i.resolvedAt),closed=ordered.filter(i=>i.resolvedAt);
 return (open.length?open.map(incidentMarkup).join(''):'<p>Belum ada insiden aktif yang dicatat operator.</p>')+
  (closed.length?`<details><summary>Insiden selesai (${closed.length})</summary>${closed.map(incidentMarkup).join('')}</details>`:'');
}
function historySlots(reading:Reading,times:number[]){
 const samples=new Map(reading.history.map(([at,value])=>[Math.floor(at/hour)*hour,value]));
 return times.map(at=>samples.get(at)??null);
}
function strip(values:(number|null)[],times:number[],chosen:number){
 if(!values.some(v=>v!=null))return '<span class="unmeasured">Tanpa riwayat</span>';
 return '<span class="status-strip" aria-hidden="true">'+values.map((v,i)=>{
  const level=v==null?'missing':v>=98?'high':v>=90?'mid':'low';
  return `<i class="${level}${times[i]===chosen?' chosen':''}" data-hour="${times[i]}" title="${wib(times[i]!)} · ${v==null?'Tanpa data':ratio(v)}"></i>`;
 }).join('')+'</span>';
}

export function statusPage(root:HTMLElement,c:Config){
 root.innerHTML=`<div class="service-page">
  <div class="service-title"><h1>Status <em>layanan</em></h1><a href="#bantuan" class="inline-link">Pusat bantuan ${icon('arrow')}</a></div>
  <div class="service-columns">
   <div class="service-overview">
    <section aria-labelledby="service-heading">
     <div class="service-heading"><h2 id="service-heading">Abliroute</h2><button class="plain" id="refresh-status">Periksa lagi</button></div>
     <p class="service-time" role="status" id="service-time">Memeriksa server…</p>
     <div id="service-settings"></div>
    </section>
    <section aria-labelledby="incident-heading">
     <h2 id="incident-heading">Catatan insiden</h2>
     <div id="service-incidents"><p>Memuat catatan operator…</p></div>
    </section>
   </div>
   <section class="provider-report" aria-labelledby="provider-heading">
    <div class="service-heading">
     <h2 id="provider-heading">Performa penyedia</h2>
     <select aria-label="Waktu pengamatan tingkat keberhasilan" id="observation" disabled><option value="">Ringkasan</option></select>
    </div>
    <p class="service-time" id="provider-time" role="status">Memuat data nbgate…</p>
    <p>Persentase permintaan yang berhasil menurut nbgate. Pengalaman di Abliroute bisa berbeda.</p>
    <div class="status-legend" aria-label="Tingkat keberhasilan per jam">
     <span class="high">≥ 98%</span><span class="mid">90% hingga di bawah 98%</span><span class="low">&lt; 90%</span><span class="missing">Tanpa data</span>
    </div>
    <table aria-labelledby="provider-heading">
     <thead><tr><th scope="col">Model</th><th scope="col">Riwayat 24 jam</th><th scope="col">Sukses</th></tr></thead>
     <tbody>${specs.map(m=>`<tr><th scope="row"><a href="#models/${m.id}">
      <span class="${m.family.logo}">${logo(m.family)}</span>
      <span>${modelName(m)}${c.models.includes(m.id)?'':'<small>Belum aktif di Abliroute</small>'}</span>
     </a></th><td class="status-history">—</td><td>—</td></tr>`).join('')}</tbody>
    </table>
    <p class="service-key">Setiap garis mewakili satu jam, dari yang terlama di kiri. Pilih jam untuk membandingkan model pada waktu yang sama. Tanda — berarti persentase belum tersedia. Data diperiksa setiap 30 detik saat halaman terlihat.</p>
    <a class="inline-link" href="#models">Bandingkan latensi dan kecepatan ${icon('arrow')}</a>
   </section>
  </div>
 </div>`;
 const page=root.querySelector<HTMLElement>('.service-page')!;
 const get=<T extends HTMLElement=HTMLElement>(id:string)=>page.querySelector<T>('#'+id)!;
 const settings=get('service-settings'),log=get('service-incidents'),time=get('service-time');
 const retry=get<HTMLButtonElement>('refresh-status');
 let checked=0,lastAttempt=0,latestLog='';
 async function check(){
  if(retry.disabled||!page.isConnected)return;
  retry.disabled=true;
  lastAttempt=Date.now();
  try{
   const s=await request<Status>('status');
   if(!page.isConnected)return;
   if(!validStatus(s))throw Error('Data status tidak lengkap.');
   checked=Date.now();
   time.textContent='Server merespons · '+wib(checked);
   time.classList.remove('delayed');
   settings.innerHTML=`<dl>
    <div><dt>Chat dan API</dt><dd>${s.sandbox?'Mode uji':'Produksi'}</dd></div>
    <div><dt>Pembayaran QRIS</dt><dd>${!s.checkout?'Belum dibuka':s.sandbox?'Mode uji':'Diaktifkan'}</dd></div>
    <div><dt>Bot Telegram</dt><dd>${s.bot?'Dikonfigurasi':'Belum diatur'}</dd></div>
   </dl>
   <p>${s.sandbox?'Chat dan API memberi jawaban simulasi. ':''}Informasi ini menunjukkan pengaturan server. Koneksi ke layanan pihak ketiga belum diuji.</p>`;
   const next=incidentLog(s.incidents);
   if(next!==latestLog){
    const expanded=log.querySelector('details')?.open;
    log.innerHTML=latestLog=next;
    const details=log.querySelector('details');
    if(details&&expanded)details.open=true;
   }
  }catch{
   time.classList.add('delayed');
   time.textContent=checked?'Pembaruan gagal. Data terakhir '+stamp(checked):'Status server belum bisa diperiksa.';
   if(!checked)log.innerHTML='<p>Catatan insiden belum dapat dimuat.</p>';
  }finally{retry.disabled=false}
 }
 retry.onclick=()=>void check();
 void check();
 let feed=snapshot();
 const select=get<HTMLSelectElement>('observation');
 const table=page.querySelector('tbody')!;
 function draw(){
  if(!feed.end)return;
  const end=Math.floor(feed.end/hour)*hour;
  const times=Array.from({length:24},(_,i)=>end-(23-i)*hour);
  const chosen=Number(select.value);
  specs.forEach((m,i)=>{
   const reading=feed.read(m.id),values=historySlots(reading,times);
   const cells=table.rows[i]!.cells;
   cells[1]!.innerHTML=strip(values,times,chosen);
   cells[2]!.textContent=ratio(chosen?values[times.indexOf(chosen)]??null:reading.success);
  });
 }
 select.onchange=draw;
 table.onclick=e=>{
  const at=(e.target as HTMLElement).dataset.hour;
  if(!at)return;
  select.value=select.value===at?'':at;
  draw();
 };
 followMetrics(page,next=>{
  if(Date.now()-lastAttempt>15000)void check();
  const source=get('provider-time');
  source.classList.toggle('delayed',!!next.stale);
  source.textContent=next.end?'nbgate · '+(next.stale?'Data lama · ':'')+stamp(next.end):'Data nbgate belum tersedia. Pemeriksaan akan diulang.';
  const showHistory=!!next.end&&specs.some(m=>next.read(m.id).history.length);
  select.disabled=!showHistory;
  if(!next.end){
   for(const row of table.rows){
    row.cells[1]!.textContent='—';
    row.cells[2]!.textContent='—';
   }
  }
  if(!next.end||!showHistory)select.innerHTML='<option value="">Ringkasan</option>';
  else if(!feed.end||Math.floor(next.end/hour)!==Math.floor(feed.end/hour)||select.length===1){
   const previous=select.value;
   const end=Math.floor(next.end/hour)*hour;
   select.innerHTML='<option value="">Ringkasan</option>'+Array.from({length:24},(_,i)=>{
    const at=end-i*hour;
    return `<option value="${at}">${wib(at).slice(0,5)} WIB</option>`;
   }).join('');
   if(previous&&Number(previous)>end-24*hour&&Number(previous)<=end)select.value=previous;
  }
  feed=next;
  draw();
 });
}
