import './styles/app.css';
import './styles/platform.css';
import {initThemeToggle} from './lib/theme';
import { families } from './data/catalog';
export const main=document.querySelector('main')!;
export const el=(id:string)=>document.getElementById(id)!;
export const esc=(v:unknown)=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const num=(n:number)=>(n||0).toLocaleString('id-ID');
export const logo=(f:typeof families[number])=>f.logo?'<img alt="" width="30" height="30" src="/assets/logos/'+f.logo+(f.logo==='kimi'?'.png':'.svg')+'">':'<b class="mi">mi</b>';
export interface Config {sandbox:boolean;models:string[];checkout:boolean;bot:string|null;emailEnabled?:boolean;supportEmail?:string|null}
let timer=0;
export function toast(message:string){
 const t=el('toast') || document.body.appendChild(document.createElement('div'));t.id='toast';t.textContent=message;t.hidden=false;
 const dialog=document.querySelector<HTMLDialogElement>('dialog[open]');
 if(dialog){
  dialog.append(t);
  dialog.addEventListener('close',()=>document.body.append(t),{once:true});
 }
 clearTimeout(timer);timer=window.setTimeout(()=>t.hidden=true,5500);
}
// Network failures and non-JSON replies (such as a proxy error page) surface as a TypeError with a readable message.
export async function request<T=unknown>(path:string,data?:unknown):Promise<T>{
 let res:Response,body:{error?:{message?:string}};
 try{
  res=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
  body=await res.json();
 }catch{throw new TypeError('Koneksi terganggu. Coba lagi.')}
 if(!res.ok){
  if(res.status===401&&location.pathname==='/dashboard.html')location.replace('login.html'+location.search+location.hash);
  throw Error(body.error?.message||'Permintaan belum berhasil. Coba lagi.');
 }
 return body as T;
}
window.addEventListener('unhandledrejection',e=>toast(e.reason?.message||'Koneksi terganggu.'));
export const mark='<span class="mark" aria-hidden="true"></span>';
export function header(nav:string,buttons:string){
 const mast=document.querySelector('header')!;
 mast.innerHTML=`<svg width="0" height="0" class="ink-filter" aria-hidden="true"><defs>
  <filter id="night-print" color-interpolation-filters="sRGB">
   <feColorMatrix type="matrix" values="0 0 -1 0 1  0 -.3 -.7 0 1  -1 0 0 0 1  0 0 0 1 0"/>
  </filter></defs></svg><div class="wrap bar">
   <a href="/#home" class="brand">${mark}Abliroute</a>
   <nav id="navigation" aria-label="Navigasi utama">${nav}</nav>
   <div class="row">
    <button class="plain theme" data-theme-toggle aria-label="Ubah tema">
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" width="19" height="19" aria-hidden="true">
      <path class="moon" d="M10 3a9 9 0 1 0 11 11A8 8 0 0 1 10 3Z"/>
      <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></g>
     </svg>
    </button>${buttons}
    <button class="plain nav-trigger" aria-label="Menu navigasi" aria-expanded="false" aria-controls="navigation">
     <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="21" height="21" aria-hidden="true"><path d="M2 6h20M2 12h20M2 18h20"/></svg>
    </button>
   </div>
  </div>`;
 initThemeToggle(()=>{});
 const trigger=mast.querySelector<HTMLButtonElement>('.nav-trigger')!;
 const setOpen=(open:boolean)=>{
  trigger.setAttribute('aria-expanded',String(open));
  mast.classList.toggle('expanded',open);
 };
 trigger.onclick=()=>{
  const opening=!mast.classList.contains('expanded');
  setOpen(opening);
  if(opening)mast.querySelector<HTMLElement>('nav a')?.focus({preventScroll:true});
 };
 document.addEventListener('click',e=>{
  if(e.target instanceof Element&&(!mast.contains(e.target)||e.target.closest('a')))setOpen(false);
 });
 mast.addEventListener('keydown',e=>{
  if(e.key==='Escape'){setOpen(false);trigger.focus()}
 });
 mast.addEventListener('focusout',e=>{if(e.relatedTarget instanceof Node&&!mast.contains(e.relatedTarget))setOpen(false)});
}
export {packages} from './data/pricing';



