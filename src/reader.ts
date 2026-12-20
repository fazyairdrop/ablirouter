import './styles/reader.css';

type Section=[heading:string,html:string,slug?:string];

export function reader(root:HTMLElement,label:string,title:string,intro:string,sections:Section[]){
 const number=(i:number)=>String(i+1).padStart(2,'0');
 const searchable=sections.some(section=>section[2]);
 const dashboard=root.classList.contains('view-docs');
 const href=(slug:string)=>dashboard?'?bagian='+slug+'#docs':'#docs/'+slug;
 root.innerHTML=`<div class="reader">
  <nav class="contents" aria-label="Daftar isi">
   <b>Di halaman ini</b>
   ${searchable?`<div class="doc-search">
    <input type="search" placeholder="Cari dokumentasi" aria-label="Cari dokumentasi" aria-controls="doc-sections" aria-keyshortcuts="/">
    <kbd aria-hidden="true">/</kbd>
   </div><output class="doc-count" aria-live="polite"></output>`:''}
   ${sections.map(([heading],i)=>`<button type="button" class="plain" data-section="${i}"><span aria-hidden="true">${number(i)}</span>${heading}</button>`).join('')}
   <label>Bagian<select aria-label="Pilih bagian">
    ${sections.map(([heading],i)=>`<option value="${i}">${number(i)} · ${heading}</option>`).join('')}
   </select></label>
  </nav>
  <article id="doc-sections">
   <div class="byline">${label}</div><h1>${title}</h1><p>${intro}</p>
   ${searchable?'<p class="notice no-match" hidden>Tidak ada bagian yang cocok. Coba “API key”, “PowerShell”, atau “429”.</p>':''}
   ${sections.map(([heading,html,slug],i)=>`<section>
    <h2 tabindex="-1"><span aria-hidden="true">${number(i)}</span>${heading}
     ${slug?`<a class="section-link" href="${href(slug)}" aria-label="Tautan ke ${heading}" title="Tautan ke bagian ini">#</a>`:''}
    </h2>${html}
   </section>`).join('')}
  </article>
 </div>`;
 const headings=root.querySelectorAll<HTMLElement>('article h2');
 const links=root.querySelectorAll<HTMLButtonElement>('[data-section]');
 const select=root.querySelector<HTMLSelectElement>('nav select')!;
 const search=root.querySelector<HTMLInputElement>('.doc-search input');
 const events=new AbortController();
 let previous=-1;
 const update=()=>{
  if(!headings[0]?.isConnected){events.abort();return}
  const offset=parseFloat(getComputedStyle(headings[0]).scrollMarginTop)+4;
  const bottom=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2;
  let active=-1;
  headings.forEach((h,i)=>{
   if(!links[i]?.hidden&&(active<0||bottom||h.getBoundingClientRect().top<=offset))active=i;
  });
  if(active===previous)return;
  previous=active;
  select.selectedIndex=active;
  links.forEach((b,i)=>{
   if(active===i)b.setAttribute('aria-current','location');
   else b.removeAttribute('aria-current');
  });
 };
 const filter=()=>{
  if(!search)return;
  const words=search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let count=0;
  headings.forEach((h,i)=>{
   const section=h.parentElement!;
   const text=section.textContent!.toLowerCase();
   const match=words.every(word=>text.includes(word));
   section.querySelectorAll('details').forEach(detail=>{
    const summaryMatches=words.length>0&&words.every(word=>detail.textContent!.toLowerCase().includes(word));
    if(summaryMatches&&!detail.open){
     detail.open=true;
     detail.dataset.searchOpened='true';
    }else if(detail.dataset.searchOpened&&!summaryMatches){
     detail.open=false;
     delete detail.dataset.searchOpened;
    }
   });
   section.hidden=!match;
   links[i]!.hidden=!match;
   select.options[i]!.disabled=!match;
   select.options[i]!.hidden=!match;
   if(match)count++;
  });
  root.querySelector<HTMLElement>('.no-match')!.hidden=!!count;
  root.querySelector<HTMLElement>('.doc-count')!.textContent=words.length?count+' bagian cocok':'';
  select.disabled=!count;
  select.selectedIndex=-1;
  previous=-1;
  update();
 };
 const jump=(index:number)=>{
  const target=headings[index];
  if(!target)return;
  if(search?.value){search.value='';filter()}
  const slug=sections[index]?.[2];
  if(slug)history.replaceState(history.state,'',href(slug));
  target.focus({preventScroll:true});
  target.scrollIntoView({block:'start'});
  update();
 };
 links.forEach((b,i)=>b.onclick=()=>jump(i));
 root.querySelectorAll<HTMLAnchorElement>('.section-link').forEach((link,i)=>link.onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  jump(i);
 });
 select.onchange=()=>jump(select.selectedIndex);
 if(search){
  search.oninput=()=>{
   filter();
   const first=Array.from(headings).find(h=>!h.parentElement!.hidden);
   (first??root.querySelector('.no-match'))?.scrollIntoView({block:'start'});
  };
  search.onkeydown=e=>{
   if(e.key==='Enter'){e.preventDefault();jump(Array.from(links).findIndex(b=>!b.hidden))}
  };
  window.addEventListener('keydown',e=>{
   if(!search.isConnected){events.abort();return}
   if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target instanceof Element&&!e.target.closest('input,textarea,select,[contenteditable]')){
    e.preventDefault();
    search.focus();
    search.select();
   }
  },{signal:events.signal});
  const slug=dashboard?new URLSearchParams(location.search).get('bagian'):location.hash.slice('#docs/'.length);
  if(slug)requestAnimationFrame(()=>{
   if(!search.isConnected)return;
   const target=sections.findIndex(section=>section[2]===slug);
   if(target!==-1)jump(target);
   else window.scrollTo(0,0);
  });
 }
 update();
 window.addEventListener('scroll',update,{passive:true,signal:events.signal});
 window.addEventListener('resize',update,{signal:events.signal});
 window.addEventListener('hashchange',()=>events.abort(),{once:true});
}
