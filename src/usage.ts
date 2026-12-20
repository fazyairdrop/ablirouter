import {el,esc,request,num} from './common';
import {icon} from './ui';
interface Row{day:string;model:string;channel:string;input:number;output:number;requests:number}
import {specs,modelName} from './data/specs';
const palette=['var(--accent)','var(--ink)','#839079','#b57745','#888da4','#ab9764'];
const shortNumber=new Intl.NumberFormat('id-ID',{notation:'compact',maximumFractionDigits:1});
const axis=(n:number)=>n<10000?num(n):shortNumber.format(n);
const metrics=['Token','Permintaan','Input','Output'];
const dateKey=(ms:number)=>new Date(ms+7*3600000).toISOString().slice(0,10);
const label=(date:string)=>new Date(date).toLocaleDateString('id-ID',{day:'numeric',month:'short',timeZone:'UTC'});
let range=30,metric=0,channel='';
export async function overview(root:HTMLElement,keyCount:number){
 const rows=await request<Row[]>('analytics').catch(()=>null);
 if(!rows){
  root.innerHTML='<div class="between"><p role="alert">Pemakaian belum bisa dimuat.</p><button class="alt">Coba lagi</button></div>';
  root.querySelector('button')!.onclick=()=>void overview(root,keyCount);
  return;
 }
 const source=rows;
 if(!root.isConnected)return;
 function paint(){
  const dates=Array.from({length:91},(_,i)=>dateKey(Date.now()-(90-i)*86400000));
  const period=dates.slice(-range);
  const filtered=source.filter(r=>!channel||r.channel===channel);
  const data=filtered.filter(r=>period.includes(r.day));
  const sum=(list:Row[])=>list.reduce((s,r)=>s+(metric===0?r.input+r.output:metric===1?r.requests:metric===2?r.input:r.output),0);
  const top=[...new Set(data.map(r=>r.model))].map(m=>({m,n:sum(data.filter(r=>r.model===m))})).sort((a,b)=>b.n-a.n);
  const max=Math.max(1,...period.map(d=>sum(data.filter(r=>r.day===d))));
  const total=sum(data);
  const chart=period.map(d=>{
   const points=data.filter(r=>r.day===d);
   let pos=100;
   return `<svg viewBox="0 0 10 100" preserveAspectRatio="none"><title>${label(d)} · ${num(sum(points))}</title>${top.map(({m},i)=>{
    const h=100*sum(points.filter(r=>r.model===m))/max;pos-=h;
    return '<rect x="1" y="'+pos+'" width="8" height="'+h+'" fill="'+palette[i%palette.length]+'"/>';
   }).join('')}</svg>`;
  }).join('');
  const levels=dates.map(d=>filtered.filter(r=>r.day===d).reduce((s,r)=>s+r.requests,0));
  const heatMax=Math.max(...levels,1);
  root.innerHTML=`<div class="between"><div class="switch" role="group" aria-label="Periode">${[7,30,90].map(n=>'<button aria-pressed="'+(n===range)+'" class="period '+(n===range?'active':'')+'">'+n+' hari</button>').join('')}</div>
  <select aria-label="Kanal" id="channel"><option value="">Semua kanal</option><option>Web</option><option>API</option><option>Telegram</option></select></div>
  <div class="graphs"><section class="panel"><div class="between"><h3>Pemakaian</h3><div class="switch" role="group" aria-label="Metrik">${metrics.map((v,i)=>'<button aria-pressed="'+(metric===i)+'" class="metric '+(metric===i?'active':'')+'">'+v+'</button>').join('')}</div></div>
  <strong aria-live="polite">${num(total)} <small>${metrics[metric]!.toLowerCase()} · WIB</small></strong>
  <div class="plot" aria-hidden="true"><span title="${num(max)}">${axis(max)}</span><span>0</span>${chart}${!data.length?'<div class="no-data">Belum ada aktivitas pada periode ini.</div>':''}</div>
  <div class="between axis">${label(period[0]!)}<span>${label(period[Math.floor(range/2)]!)}</span>${label(period[range-1]!)}</div>
  <details><summary>Lihat tabel harian</summary>${period.slice().reverse().map(d=>'<div class="between line">'+label(d)+'<b>'+num(sum(data.filter(r=>r.day===d)))+'</b></div>').join('')}</details></section>
  <section class="panel"><h3>Model teratas</h3>${top.map(({m,n},i)=>{
   const spec=specs.find(item=>item.id===m);
   return `<div class="rank"><div class="between"><b title="${esc(m)}">${esc(spec?modelName(spec):m)}</b>${num(n)}</div><svg height="5" width="100%"><rect width="${100*n/Math.max(1,top[0]!.n)}%" height="5" rx="2" fill="${palette[i%palette.length]}"/></svg></div>`}).join('')||'<div class="empty">'+icon('models')+'<h3>Belum ada pemakaian</h3><p>Coba periode lain atau mulai chat.</p><a class="btn alt" href="#chat">Buka chat →</a></div>'}</section></div>
  <section class="panel"><div class="between"><h3>Distribusi kanal</h3><a href="#api">${keyCount?'Kelola API key':'Buat API key'} ${icon('arrow')}</a></div>
  ${['Web','Telegram','API'].map(ch=>{
   const n=sum(data.filter(r=>r.channel===ch)),pct=total?100*n/total:0;
   return '<div class="line channel">'+ch+'<progress aria-label="'+ch+'" value="'+pct+'" max="100"></progress><span>'+pct.toLocaleString('id-ID',{maximumFractionDigits:1})+'%</span><b>'+num(n)+'</b></div>';
  }).join('')}</section>
  <section class="panel"><div class="between"><h3>Aktivitas · 13 minggu</h3><small>${levels.filter(Boolean).length} hari aktif · WIB</small></div>
  <div class="heat">${levels.map((n,i)=>'<div title="'+label(dates[i]!)+' · '+num(n)+' permintaan" class="level'+Math.ceil(n*4/heatMax)+'"></div>').join('')}</div><div class="between axis">${label(dates[0]!)}<span>Hari ini</span></div></section>`;
  const select=el('channel') as HTMLSelectElement;select.value=channel;
  select.onchange=()=>{channel=select.value;paint();el('channel').focus({preventScroll:true})};
  root.querySelectorAll<HTMLButtonElement>('.period').forEach((b,i)=>b.onclick=()=>{range=[7,30,90][i]!;paint();root.querySelector<HTMLButtonElement>('.period.active')!.focus({preventScroll:true})});
  root.querySelectorAll<HTMLButtonElement>('.metric').forEach((b,i)=>b.onclick=()=>{metric=i;paint();root.querySelector<HTMLButtonElement>('.metric.active')!.focus({preventScroll:true})});
 }
 paint();
}
