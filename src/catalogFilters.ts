import {el,logo,type Config} from './common';
import {families} from './data/catalog';
import {specs,modelName} from './data/specs';
import {icon} from './ui';
import './styles/catalog.css';

type Model=typeof specs[number];
const sections=[
 {title:'Keluarga model',options:families.map(f=>f.name),match:(m:Model,v:string)=>m.family.name===v},
 {title:'Varian',options:['Abliteration','Flash','Pro','Standar'],match:(m:Model,v:string)=>m.type===v},
 {title:'Grup penyedia',options:['default','free'],match:(m:Model,v:string)=>m.group===v}
];
export function setupFilters(root:HTMLElement,c:Config,initial:string,paint:()=>void){
 const host=root.querySelector<HTMLElement>('#facets')!;
 const dialog=el('filter-sheet') as HTMLDialogElement;
 const panel=document.createElement('div');
 panel.className='facets';
 panel.innerHTML=`<div class="facet-title">${icon('filter')}<b>Filter</b><button id="reset-filter" class="plain">Reset</button>
 <button class="plain" id="dismiss-filter" aria-label="Tutup filter">${icon('close')}</button></div>
 <div class="facet-body">${sections.map((s,i)=>`<details ${i<2?'open':''}><summary>${s.title}</summary>
 ${s.options.map(v=>{
  const f=i===0?families.find(f=>f.name===v):null;
  return `<label><input type="checkbox" value="${v}" data-facet="${i}" ${f?.name===initial?'checked':''}>
   ${f?`<span class="${f.logo}">${logo(f)}</span>`:''}${v}<small></small></label>`;
 }).join('')}</details>`).join('')}
 <label><input type="checkbox" id="available">Hanya yang tersedia</label></div>
 <button id="apply-filters"></button>`;
 host.append(panel);
 const boxes=Array.from(panel.querySelectorAll<HTMLInputElement>('[data-facet]'));
 const available=el('available') as HTMLInputElement;
 const search=el('find') as HTMLInputElement;
 const sort=el('sort') as HTMLSelectElement;
 const apply=el('apply-filters');
 const toggle=el('filters');
 const reset=el('reset-filter') as HTMLButtonElement;
 const close=()=>dialog.close();
 dialog.onclose=()=>host.append(panel);
 dialog.onclick=e=>{if(e.target===dialog)close()};
 apply.onclick=close;
 el('dismiss-filter').onclick=close;
 toggle.onclick=()=>{
  dialog.append(panel);
  dialog.showModal();
 };
 const clear=()=>{
  search.value=sort.value='';
  available.checked=false;
  boxes.forEach(box=>box.checked=false);
  paint();
 };
 reset.onclick=clear;
 panel.onchange=paint;
 search.oninput=sort.onchange=paint;
 const normalize=(s:string)=>s.toLowerCase().replace(/[_-]+|\.(?!\d)/g,' ').trim();
 const index=specs.map(m=>({m,text:normalize([modelName(m),m.id,m.vendor,m.family.name,m.type].join(' '))}));
 function filter(){
  const term=normalize(search.value);
  const words=term.split(/\s+/);
  const checked=boxes.filter(box=>box.checked);
  const base=index.filter(({m,text})=>(!available.checked||c.models.includes(m.id))&&
   words.every(word=>text.includes(word))).map(({m})=>m);
  const groups=sections.map((s,i)=>checked.filter(b=>Number(b.dataset.facet)===i).map(b=>(m:Model)=>s.match(m,b.value)));
  const matches=(m:Model,skip=-1)=>groups.every((g,i)=>skip===i||!g.length||g.some(test=>test(m)));
  const shown=base.filter(m=>matches(m));
  for(const box of boxes){
   const i=Number(box.dataset.facet);
   const count=base.filter(m=>matches(m,i)&&sections[i]!.match(m,box.value)).length;
   box.closest('label')!.querySelector('small')!.textContent=String(count);
   box.disabled=!count&&!box.checked;
  }
  const n=checked.length+Number(available.checked);
  reset.disabled=!n&&!term&&!sort.value;
  toggle.querySelector('span')!.textContent=n?'Filter ('+n+')':'Filter';
  apply.textContent='Lihat '+shown.length+' model';
  const chips=el('applied');
  chips.replaceChildren();
  for(const box of available.checked?[...checked,available]:checked){
   const button=document.createElement('button');
   const label=box===available?'Tersedia':box.value;
   button.className='plain';
   button.setAttribute('aria-label','Hapus filter '+label);
   button.innerHTML=label+icon('close');
   button.onclick=()=>{box.checked=false;paint()};
   chips.append(button);
  }
  return shown;
 }
 return {filter,sort,clear};
}
