import {esc,logo,type Config} from './common';
import {modelName,specs} from './data/specs';
import {icon,sampleCode,highlightCode,languageHints,languages,applicationGuides as apps,compatibilityNote,localEndpoint} from './ui';
import './styles/access.css';

const image=(file:string)=>`<img src="/assets/logos/${file}" width="20" height="20" alt="">`;
const copy=(value:string,label:string)=>`<button class="plain" data-copy="${esc(value)}" title="${label}" aria-label="${label}">${icon('copy')}</button>`;
const base=location.origin+'/v1';

export function access(root:HTMLElement,c:Config){
 const choices=specs.filter(m=>c.models.includes(m.id)).sort((a,b)=>Number(b.type==='Abliteration')-Number(a.type==='Abliteration'));
 root.innerHTML=`
 <div class="connect-copy">
  <h2>Hubungkan aplikasi<br>pilihanmu.</h2>
  <p>Pilih aplikasi untuk melihat panduan konfigurasi. Simpan kunci di server sebagai <code>ABLIROUTE_KEY</code>. Jangan masukkan kunci ke kode browser.</p>
  ${c.sandbox?'<small class="integration-status">Mode uji · Jawaban simulasi</small>':''}
  <div class="connect-apps" role="group" aria-label="Panduan aplikasi">
   ${apps.map((a,i)=>`<button class="plain" data-app="${i}">${image(a.image)}${a.name}${icon('arrow')}</button>`).join('')}
  </div>
  <div class="connect-links"><a href="#docs/integrasi">${icon('docs')} Panduan integrasi</a><a id="go-chat" href="dashboard.html#chat">${icon('chat')} Chat web</a>${c.bot?'<a href="dashboard.html#telegram">'+icon('telegram')+' Telegram</a>':''}</div>
 </div>
 <div class="workbench">
   <div class="pick-model"><span></span><select aria-label="Pilih model integrasi" ${!choices.length?'disabled':''}>
    ${choices.map(m=>`<option value="${esc(m.id)}">${esc(modelName(m))}</option>`).join('')||'<option value="MODEL_ID">Belum ada model aktif</option>'}
   </select></div>
   <div class="connect-tabs" role="group" aria-label="Contoh kode">
    ${languages.map((l,i)=>`<button class="plain" data-code="${i}">${l}</button>`).join('')}
    <div id="copy-code"></div>
   </div>
   <div id="connect-view" tabindex="0" role="region" aria-label="Contoh kode dan panduan"></div>
   <div class="connect-base"><span>Base URL</span><code>${esc(base)}</code>${copy(base,'Salin Base URL')}</div>
 </div>`;
 const select=root.querySelector('select')!;
 const view=root.querySelector<HTMLElement>('#connect-view')!;
 const codeButtons=root.querySelectorAll<HTMLButtonElement>('[data-code]');
 const appButtons=root.querySelectorAll<HTMLButtonElement>('[data-app]');
 let lang=0,selected=-1;
 function render(){
  const id=select.value;
  const m=choices.find(m=>m.id===id);
  const app=apps[selected];
  const holder=root.querySelector<HTMLElement>('.pick-model span')!;
  holder.className=m?.family.logo||'';
  holder.innerHTML=m?logo(m.family):icon('models');
  root.querySelector<HTMLAnchorElement>('#go-chat')!.href=m?'dashboard.html?model='+encodeURIComponent(id)+'#chat':'dashboard.html#chat';
  codeButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(!app&&lang===i)));
  appButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(selected===i)));
  const control=root.querySelector<HTMLElement>('#copy-code')!;
  view.scrollTop=0;
  view.scrollLeft=0;
  if(app){
   control.innerHTML=`<button class="plain" id="return-code" aria-label="Kembali ke kode" title="Kembali ke kode">${icon('close')}</button>`;
   control.querySelector('button')!.onclick=()=>{selected=-1;render();codeButtons[lang]?.focus({preventScroll:true})};
   const setup=JSON.stringify({providers:{abliroute:{env:['ABLIROUTE_KEY'],package:'@opencode/ai/providers/openai-compatible',settings:{baseURL:base},models:{[id]:{modelID:id}}}}},null,2);
   view.innerHTML=`<div class="setup-guide">
    <h3>${image(app.image)} ${app.name}<a href="${app.url}" target="_blank" rel="noreferrer">Panduan resmi ${icon('external')}</a></h3>
    <p>${app.help}</p>
    <div class="setup-value"><span>ID model</span><code>${esc(id)}</code>${copy(id,'Salin ID model')}</div>
    ${m&&app.name==='OpenCode'?`<button class="alt" data-copy="${esc(setup)}">${icon('copy')} Salin konfigurasi JSON</button>`:''}
    <p class="support-note">${compatibilityNote}</p>
    ${localEndpoint?'<p>URL lokal hanya berlaku di mesin ini. Untuk aplikasi di server lain, gunakan URL publik Abliroute.</p>':''}
   </div>`;
   return;
  }
  const code=sampleCode(id,lang);
  control.innerHTML=copy(code,'Salin contoh '+languages[lang]);
  view.innerHTML=`<pre><code>${highlightCode(code,id)}</code></pre>
   <p class="install">${languageHints[lang]}</p>`;
 }
 appButtons.forEach((b,i)=>b.onclick=()=>{
  selected=selected===i?-1:i;
  render();
  if(matchMedia('(max-width: 800px)').matches)select.closest('.workbench')!.scrollIntoView({block:'nearest'});
 });
 codeButtons.forEach((b,i)=>b.onclick=()=>{selected=-1;lang=i;render()});
 select.onchange=render;
 render();
}
