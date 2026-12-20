import {main,header,el,request} from './common';
import {icon} from './ui';
import './styles/site.css';
import './styles/entry.css';
import {recovery} from './recovery';

const destination:Record<string,string>={
 api:'mengelola API key',chat:'melanjutkan ke chat',saldo:'melihat saldo dan transaksi',
 telegram:'menghubungkan Telegram',aktivitas:'melihat riwayat',models:'membandingkan model'
};
let signup=new URLSearchParams(location.search).has('daftar');
const nav='<a href="/#home">Beranda</a><a href="/#models">Model</a><a href="/#harga">Harga</a><a href="/#docs">Docs</a><a href="/#bantuan">Bantuan</a>';
header(nav,'<a class="back-home" href="/">Kembali '+icon('arrow')+'</a>');
main.className='auth-page wrap';
function render(email=''){
 const hash=location.hash.slice(1);
 const purpose=Object.hasOwn(destination,hash)?destination[hash]:'mengakses dashboard';
 const title=signup?'Buat akun':'Masuk';
 document.title=title+' · Abliroute';
 main.innerHTML=`<div class="entry-art"><img class="print" src="/assets/dish.jpg" alt="" width="1254" height="1254"></div>
 <form class="account-form">
  <h1>${signup?'Buat <em>akun.</em>':'Selamat <em>datang.</em>'}</h1>
  <p>${signup?'Daftar':'Masuk'} untuk ${purpose}.</p>
  <label for="email">Email</label>
  <input name="email" id="email" type="email" autocomplete="email" required placeholder="nama@email.com" aria-describedby="entry-error">
  <div class="between">
   <label for="password">Kata sandi</label>
   ${signup?'<small>Minimal 10 karakter</small>':'<a class="forgot" href="login.html#reset">Lupa kata sandi?</a>'}
  </div>
  <div class="password-field">
   <input name="password" id="password" type="password" minlength="10" maxlength="128" autocomplete="${signup?'new':'current'}-password" required aria-describedby="entry-error" placeholder="${signup?'Buat kata sandi':'Masukkan kata sandi'}">
   <button class="plain" type="button" id="reveal" aria-label="Tampilkan kata sandi" aria-pressed="false" aria-controls="password">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
     <path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3L21 21"/>
    </svg>
   </button>
  </div>
  ${signup?'<small class="conditions">Sebelum mendaftar, baca <a href="/#perjanjian" target="_blank" rel="noopener">perjanjian pengguna</a> dan <a href="/#privasi" target="_blank" rel="noopener">kebijakan privasi</a>.</small>':''}
  <p role="alert" id="entry-error" hidden></p>
  <button id="submit">${title} ${icon('arrow')}</button>
  <p class="alternate">${signup?'Sudah punya akun?':'Belum punya akun?'} <button class="plain" type="button" id="switch">${signup?'Masuk':'Daftar'}</button></p>
 </form>`;
 const form=main.querySelector('form')!;
 const mail=main.querySelector<HTMLInputElement>('#email')!;
 const password=main.querySelector<HTMLInputElement>('#password')!;
 const submit=main.querySelector<HTMLButtonElement>('#submit')!;
 const flip=main.querySelector<HTMLButtonElement>('#switch')!;
 const reveal=el('reveal');
 const error=el('entry-error');
 mail.value=email;
 reveal.onclick=()=>{
  const show=password.type==='password';
  password.type=show?'text':'password';
  reveal.setAttribute('aria-pressed',String(show));
  reveal.setAttribute('aria-label',show?'Sembunyikan kata sandi':'Tampilkan kata sandi');
 };
 flip.onclick=()=>{
  signup=!signup;
  const url=new URL(location.href);
  if(signup)url.searchParams.set('daftar','');else url.searchParams.delete('daftar');
  history.replaceState(null,'',url);
  render(mail.value);
  el(mail.value?'password':'email').focus();
 };
 form.onsubmit=async e=>{
  e.preventDefault();
  if(submit.disabled)return;
  submit.disabled=flip.disabled=true;error.hidden=true;
  submit.textContent=signup?'Membuat akun…':'Memeriksa akun…';
  try{
   await request(signup?'signup':'login',Object.fromEntries(new FormData(form)));
   const url=new URL('dashboard.html'+location.search+location.hash,location.href);
   url.searchParams.delete('daftar');
   location.replace(url);
  }catch(err){
   error.textContent=err instanceof Error&&!(err instanceof TypeError)?err.message:'Koneksi terganggu. Coba lagi.';
   error.hidden=false;
   submit.disabled=flip.disabled=false;
   submit.innerHTML=title+' '+icon('arrow');
   const field=signup?mail:password;field.focus();field.select();
  }
 };
}
function route(){
 const action=location.hash.slice(1).split('/')[0];
 if(action==='reset'||action==='verify')void recovery(action);
 else render();
}
window.addEventListener('hashchange',route);
route();
