import {followMetrics,snapshot} from './metrics';
import {logo,type Config} from './common';
import {modelName,specs} from './data/specs';
import {icon} from './ui';

const numberFormat=new Intl.NumberFormat('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2});
const value=(n:number|null,unit:string)=>n==null?'—':numberFormat.format(n)+unit;
type Metric='latency'|'success';

export function benchmarks(root:HTMLElement,c:Config){
 const variants=specs.filter(m=>m.type==='Abliteration');
 const active=variants.filter(m=>c.models.includes(m.id));
 const rows=active.length?active:variants;
 root.innerHTML=`<div class="bench-heading">
   <h2 id="bench-title">Varian <em>Abliteration</em></h2>
   <p class="bench-note">Abliteration adalah teknik untuk mengubah bobot model AI agar model lebih jarang menolak permintaan.${active.length?'':' Semua model nonaktif.'}</p>
   <a class="inline-link" href="#models">Lihat semua model ${icon('arrow')}</a>
   <small class="bench-status" role="status"></small>
  </div>
  <table aria-labelledby="bench-title">
   <thead><tr>
    <th scope="col">Model dasar</th>
    <th scope="col"><button class="plain" data-metric="latency" title="Urutkan dari latensi terendah">Latensi <span aria-hidden="true">↑</span></button></th>
    <th scope="col"><button class="plain" data-metric="success" title="Urutkan dari tingkat sukses tertinggi">Sukses <span aria-hidden="true">↓</span></button></th>
   </tr></thead>
   <tbody></tbody>
  </table>`;
 const controls=root.querySelectorAll<HTMLButtonElement>('[data-metric]');
 const body=root.querySelector('tbody')!;
 const status=root.querySelector<HTMLElement>('.bench-status')!;
 let feed=snapshot();
 let current:Metric='latency';
 function draw(metric:Metric){
  current=metric;
  status.textContent=feed.end===undefined?'Memuat metrik…':!feed.end?'Metrik belum tersedia':
   feed.stale?'Data penyedia tertunda':'Data penyedia';
  const order=metric==='latency'?1:-1;
  controls.forEach(b=>{
   const column=b.closest('th')!;
   if(b.dataset.metric===metric) column.setAttribute('aria-sort',order===1?'ascending':'descending');
   else column.removeAttribute('aria-sort');
  });
  const sorted=rows.map(m=>({m,stats:feed.read(m.id)}))
   .sort((a,b)=>((a.stats[metric]??order*Infinity)-(b.stats[metric]??order*Infinity))*order);
  const focused=body.querySelector('a:focus')?.getAttribute('href');
  body.innerHTML=sorted.map(({m,stats})=>{
   const name=modelName(m).replace(/ Abliteration$/, ' <span class="bench-variant">Abliteration</span>');
   return `<tr>
    <th scope="row"><a href="#models/${m.id}">
     <span class="${m.family.logo}">${logo(m.family)}</span>
     <strong>${name}<small>${m.vendor}</small></strong>
    </a></th>
    <td>${value(stats.latency,' s')}</td>
    <td>${value(stats.success,'%')}${stats.success==null?'':`
     <svg class="success-bar" viewBox="0 0 100 4" aria-hidden="true">
      <path d="M0 2H100" stroke="var(--heavy)"/>
      <path d="M0 2H${stats.success}" stroke="var(--accent)"/>
     </svg>`}</td>
   </tr>`;
  }).join('');
  if(focused) body.querySelector<HTMLAnchorElement>(`a[href="${CSS.escape(focused)}"]`)?.focus({preventScroll:true});
 }
 controls.forEach(b=>b.onclick=()=>draw(b.dataset.metric as Metric));
 draw(current);
 followMetrics(root,data=>{feed=data;draw(current)});
}
