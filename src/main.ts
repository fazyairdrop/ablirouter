import {main,mark,header,request,el,logo,type Config} from './common';
import {benchmarks} from './benchmarks';
import {families,catalog} from './data/catalog';
import {calculateTokenQuote,formatRupiah,MIN_MILLIONS} from './data/pricing';
import {demo} from './demo';
import {statusPage} from './status';
import {information} from './information';
import {access} from './access';
import {icon,docs} from './ui';
import {explorer} from './explorer';
import {calculator} from './tokenPicker';
import {legal} from './legal';
import {help,questions} from './help';
import './styles/site.css';
import './styles/landing.css';

type PublicConfig=Config & {signedIn:boolean};
const nav='<a href="#home">Beranda</a><a href="#models">Model</a><a href="#harga">Harga</a><a href="dashboard.html#chat">Chat</a><a href="#docs">Docs</a><a href="#status">Status</a><a href="#bantuan">Bantuan</a>';
header(nav,'<a href="login.html">Masuk</a><a class="btn" href="login.html?daftar">Daftar '+icon('external')+'</a>');
// A repeat click on the current public page does not fire hashchange.
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const a=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('.bar a,.site-foot a'):null;
 if(!a||a.href!==location.href||['#integrasi','#demo'].includes(a.hash))return;
 event.preventDefault();
 window.scrollTo(0,0);
});
const footer=`<footer class="site-foot inverse">
 <div class="wrap foot-grid">
  <div>
   <a class="brand" href="#home">${mark}Abliroute</a>
   <p>Satu saldo untuk semua model.</p>
   <a class="to-top" href="#home" data-top>Kembali ke atas ${icon('arrow')}</a>
  </div>
  <div><b>Produk</b><a href="#models">Semua model</a><a href="#harga">Harga token</a><a href="dashboard.html#chat">Chat</a><a href="#demo">Demo dashboard</a></div>
  <div><b>Pengembang</b><a href="#docs">Dokumentasi</a><a href="#integrasi">Integrasi</a><a href="dashboard.html#api">API key</a><a href="#status">Status layanan</a></div>
  <div><b>Akun</b><a href="dashboard.html">Dashboard</a><a href="dashboard.html#saldo">Saldo</a><a href="dashboard.html#aktivitas">Riwayat</a><a href="#keamanan">Keamanan</a></div>
  <div><b>Abliroute</b><a href="#tentang">Tentang kami</a><a href="#bantuan">Pusat bantuan</a><a href="#kontak">Kontak</a><a href="/community" target="_blank" rel="noreferrer">Komunitas ${icon('external')}</a></div>
 </div>
 <div class="wrap foot-base"><span>© ${new Date().getFullYear()} Abliroute</span><a href="#privasi">Kebijakan privasi</a><a href="#perjanjian">Perjanjian pengguna</a></div>
</footer>`;

function home(root:HTMLElement,c:PublicConfig){
 root.className='landing';
 const price=calculateTokenQuote(MIN_MILLIONS);
 const count=catalog.filter(id=>c.models.includes(id)).length;
 root.innerHTML=`
 <section class="lead wrap" aria-labelledby="home-title">
  <div class="pitch">
   <h1 id="home-title">${count?count+' model AI.':'Model AI.'}<br><em>Satu API.</em></h1>
   <p>Bandingkan model, hitung biaya dalam rupiah, lalu gunakan satu saldo untuk chat dan API.</p>
   <div class="row">
    <a class="btn" href="#models">Jelajahi model ${icon('arrow')}</a>
    <a class="btn alt" href="#demo"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="10" cy="10" r="8.4"/><path d="M8 6.2v7.6l6-3.8Z" fill="currentColor" stroke="none"/></svg> Coba demo</a>
   </div>
  </div>
  <dl class="lead-facts">
   <div><dt>Mulai dari</dt><dd><a href="#harga">${formatRupiah(price.totalIdr)}</a><small>${price.millions} juta token</small></dd></div>
   <div><dt>Akses</dt><dd>${c.bot?'API, chat web, Telegram':'API dan chat web'}</dd></div>
   <div><dt>Tarif token</dt><dd>Masuk dan keluar sama<small>Satu saldo untuk semua model</small></dd></div>
   <div><dt>Pembayaran</dt><dd>${!c.checkout?'Belum dibuka':c.sandbox?'QRIS uji':'QRIS'}<small>${c.sandbox?'Mode uji · jawaban simulasi':'Saldo prabayar'}</small></dd></div>
  </dl>
 </section>
 ${brandStrip()}
 <div class="wrap sections">
  <section id="demo" class="tour" tabindex="-1" aria-label="Demo dashboard"></section>
  <section class="bench" aria-label="Perbandingan model Abliteration"></section>
  <section id="integrasi" class="access inverse" tabindex="-1" aria-label="Integrasi Abliroute"></section>
  <section id="pricing"></section>
  <section class="faq"><div><h2>Pertanyaan umum</h2><a class="inline-link" href="#bantuan">Pusat bantuan ${icon('arrow')}</a></div><div class="answers">${questions(c,true)}</div></section>
 </div>`;
 benchmarks(root.querySelector<HTMLElement>('.bench')!,c);
 demo(el('demo'),location.hash==='#contoh',c.signedIn);
 access(el('integrasi'),c);
 root.querySelectorAll<HTMLAnchorElement>('[data-vendor]').forEach(a=>a.onclick=()=>{vendor=a.dataset.vendor!});
 calculator(c);
}
function brandStrip(){
 const links=families.map(f=>`<a href="#models" data-vendor="${f.name}" class="${f.logo}" aria-label="Lihat model ${f.name}">
  ${logo(f)}<span>${f.name}</span>
 </a>`).join('');
 return `<div class="brands"><nav class="wrap" aria-label="Model menurut keluarga">${links}</nav></div>`;
}
let vendor='';
async function start(){
 const c=await request<PublicConfig>('config');
 if(c.signedIn){
  document.querySelector('.bar .row a:not(.btn)')?.remove();
  const link=document.querySelector<HTMLAnchorElement>('.bar .btn')!;
  link.href='dashboard.html';link.innerHTML='Dashboard '+icon('arrow');
 }
 function route(){
  const page=location.hash.startsWith('#models/')?'#models':location.hash.startsWith('#docs/')?'#docs':location.hash||'#home';
  const titles:Record<string,string>={'#models':'Katalog model','#harga':'Harga token','#docs':'Dokumentasi','#bantuan':'Pusat bantuan','#privasi':'Kebijakan privasi','#perjanjian':'Perjanjian pengguna','#status':'Status layanan','#kontak':'Kontak','#tentang':'Tentang kami','#keamanan':'Keamanan'};
  document.title=(titles[page]||'Model AI untuk API dan chat')+' · Abliroute';
  const navPage=['#demo','#contoh','#integrasi'].includes(page)?'#home':page;
  document.querySelectorAll('header nav a').forEach(a=>{
   if(a.classList.toggle('on',a.getAttribute('href')===navPage))a.setAttribute('aria-current','page');
   else a.removeAttribute('aria-current');
  });
  main.className='public';
  main.innerHTML='<section class="wrap inner" id="page"></section>'+footer;
  main.querySelector<HTMLAnchorElement>('[data-top]')!.onclick=e=>{
   e.preventDefault();window.scrollTo(0,0);document.querySelector<HTMLElement>('.bar .brand')?.focus({preventScroll:true});
  };
  const root=el('page');
  if(page==='#docs')docs(root,c);
  else if(page==='#status')statusPage(root,c);
  else if(page==='#tentang'||page==='#keamanan'||page==='#kontak')information(root,c,page);
  else if(page==='#privasi'||page==='#perjanjian')legal(root,page==='#privasi');
  else if(page==='#harga'){
   root.innerHTML='<section id="pricing"></section>';calculator(c);
  }else if(page==='#bantuan')help(root,c);
  else if(page==='#models')void explorer(root,c,vendor,location.hash.slice('#models/'.length));
  else home(root,c);
  vendor='';
  if(page==='#contoh'||page==='#integrasi'||page==='#demo'){
   const section=el(page==='#contoh'?'demo':page.slice(1));
   section.focus({preventScroll:true});section.scrollIntoView({block:'start'});
  }else if(!location.hash.startsWith('#docs/'))window.scrollTo(0,0);
 }
 window.onhashchange=route;route();
}
void start().catch(()=>{
 main.innerHTML='<section class="wrap inner stack"><h1>Halaman belum bisa dimuat.</h1><p>Periksa koneksi lalu coba kembali.</p><div><button type="button">Coba lagi</button></div></section>';
 main.querySelector('button')!.onclick=()=>location.reload();
});
