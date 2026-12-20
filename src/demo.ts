import {icon} from './ui';
import {logo,num} from './common';
import {specs,modelName} from './data/specs';
import {reportExample} from './reportExample';
import './styles/demo.css';

// This preview is deliberately independent of account data and live API calls.
const modelIds=['glm-5.3-flash','deepseek-v4-pro','Kimi-k3.1-pro-abliteration'];
const models=modelIds.map(id=>specs.find(m=>m.id===id)!);
const labels=['Sen','Sel','Rab','Kam','Jum','Sab','Min'];
const entries=[
 [640,390,880],[1920,340,478],[810,420,224],[1380,907,1260],[530,150,310],[950,560,614],[1370,620,815]
].flatMap((row,d)=>row.map((tokens,m)=>({
 day:labels[d]!,model:models[m]!,channel:(m+d)%3===0?'Chat':'API',
 input:Math.round(tokens*.65),output:tokens-Math.round(tokens*.65),tokens
})));
const total=(list:typeof entries)=>list.reduce((s,x)=>s+x.tokens,0);
export function demo(root:HTMLElement,initialChat:boolean,signedIn:boolean){
 root.innerHTML=`<div class="tour-intro">
   <h2>Kenali <em>dashboard.</em></h2>
   <p>Telusuri pemakaian token dan lihat bagaimana setiap permintaan memengaruhi saldo.</p>
   <div class="demo-tabs" role="group" aria-label="Pilih tampilan demo">
    ${[['usage','Ringkasan'],['aktivitas','Riwayat'],['chat','Contoh chat']].map(([symbol,label],i)=>`<button class="plain" data-demo="${i}">${icon(symbol!)} ${label} ${icon('arrow')}</button>`).join('')}
   </div>
   <a class="inline-link" href="${signedIn?'dashboard.html':'login.html?daftar'}">${signedIn?'Buka dashboard':'Buat akun'} ${icon('external')}</a>
  </div>
  <div class="tour-preview">
   <div class="tour-head"><strong></strong><small>Data contoh</small>
    <select aria-label="Kanal pemakaian demo"><option value="">Semua kanal</option><option>Chat</option><option>API</option></select>
   </div>
   <div class="tour-body"></div>
  </div>`;
 const view=root.querySelector<HTMLElement>('.tour-body')!;
 const heading=root.querySelector<HTMLElement>('.tour-head strong')!;
 const select=root.querySelector('select')!;
 const controls=root.querySelectorAll<HTMLButtonElement>('[data-demo]');
 let current=initialChat?2:0;
 function update(){
  const rows=entries.filter(e=>!select.value||e.channel===select.value);
  controls.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===current)));
  heading.textContent=['Pemakaian','Riwayat','Chat'][current]!;
  select.hidden=current===2;
  if(current===2){
   view.innerHTML='<div class="report-example"></div>';
   reportExample(view.querySelector<HTMLElement>('.report-example')!);
   return;
  }
  if(current===1){
   view.innerHTML=`<div class="tour-history" tabindex="0" aria-label="Riwayat contoh"><table><thead><tr><th>Model</th><th>Kanal</th><th>Masuk</th><th>Keluar</th></tr></thead>
    <tbody>${[...rows].reverse().map(e=>`<tr><td>${modelName(e.model)}</td><td>${e.channel}</td><td>${num(e.input)}</td><td>${num(e.output)}</td></tr>`).join('')}</tbody></table></div>
    <p class="tour-note">${rows.length} permintaan · ${num(total(rows))} token</p>`;
   return;
  }
  const daily=labels.map(label=>total(rows.filter(e=>e.day===label)));
  const peak=Math.max(...daily,1);
  const top=models.map(m=>({m,n:total(rows.filter(r=>r.model===m))})).sort((a,b)=>b.n-a.n);
  view.innerHTML=`<div class="tour-summary">
    <div><small>Token terpakai</small><b>${num(total(rows))}</b></div>
    <div><small>Permintaan</small><b>${num(rows.length)}</b></div>
    <div><small>Sisa saldo akun</small><b>${num(100000-total(entries))}</b></div>
   </div>
   <div class="demo-period"><b>7 hari</b><output aria-live="polite"></output></div>
   <div class="tour-chart" role="group" aria-label="Pilih hari untuk melihat jumlah token">
   ${daily.map((n,i)=>{
    const h=Math.max(1,Math.round(90*n/peak));
    return `<button aria-label="${labels[i]} ${num(n)} token" class="plain" data-day="${i}"><svg aria-hidden="true" width="48" height="100" viewBox="0 0 48 100" preserveAspectRatio="none"><rect x="4" width="40" rx="1.5" height="${h}" y="${100-h}"/></svg>${labels[i]}</button>`;
   }).join('')}
   </div>
   <div class="tour-models">${top.map(({m,n})=>`<div><span class="${m.family.logo}">${logo(m.family)} ${modelName(m)}</span><b>${num(n)} token</b></div>`).join('')}</div>`;
  const bars=view.querySelectorAll<HTMLButtonElement>('[data-day]');
  const highlight=(i:number)=>{
   bars.forEach((bar,k)=>bar.setAttribute('aria-pressed',String(i===k)));
   view.querySelector('output')!.textContent=labels[i]+' · '+num(daily[i]!)+' token';
  };
  bars.forEach((bar,i)=>{bar.onclick=()=>highlight(i);bar.onfocus=()=>highlight(i);bar.onpointerenter=()=>highlight(i)});
  highlight(daily.indexOf(peak));
 }
 controls.forEach((btn,i)=>btn.onclick=()=>{current=i;update()});
 select.onchange=update;
 update();
}
