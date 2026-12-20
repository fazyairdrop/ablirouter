import {main,request,logo,type Config} from './common';
import {families} from './data/catalog';
import {icon} from './ui';

// Brand panel shared by sign-in and recovery; lists the real model families.
export const entryNote=`<aside class="entry-note inverse" aria-label="Tentang Abliroute"><span class="kicker">Abliroute</span><p>Satu saldo untuk semua model.</p><ul>${families.map(f=>`<li>${logo(f)}${f.name}</li>`).join('')}</ul></aside>`;
export async function recovery(action:'verify'|'reset'){
 const [,token='']=location.hash.split('/');
 const verify=action==='verify';
 const heading=verify?'Verifikasi email':token?'Kata sandi baru':'Lupa kata sandi?';
 if(token)history.replaceState(null,'','login.html#'+action);
 document.title=heading+' · Abliroute';
 main.innerHTML=`${entryNote}
  <form class="account-form"><h1>${heading}</h1><p role="status">Memeriksa layanan…</p></form>`;
 const form=main.querySelector('form')!;
 const link=verify?'dashboard.html#usage':'login.html';
 const back=`<a href="${link}">${verify?'Buka dashboard':'Kembali ke halaman masuk'}</a>`;
 const show=(text:string,next=back)=>{
  form.innerHTML=`<h1>${heading}</h1><p role="status">${text}</p><div class="again">${next}<a href="/#kontak">Hubungi dukungan</a></div>`;
 };
 const config=await request<Config & {signedIn:boolean}>('config').catch(()=>null);
 if(!form.isConnected)return;
 if(!config)return show('Koneksi terputus. Coba muat ulang halaman.');
 if(!token&&!config.emailEnabled)return show('Pengiriman email belum aktif di layanan ini. Hubungi dukungan untuk bantuan akses akun. Jangan bagikan kata sandi atau API key.');
 if(verify&&!token&&!config.signedIn)return show('Masuk ke akunmu lalu pilih Verifikasi email di Ringkasan.','<a href="login.html">Masuk</a>');
 const description=verify?(token?'Konfirmasikan bahwa alamat email ini milikmu.':'Kami akan mengirim tautan ke email akunmu. Tautan berlaku sekali selama 60 menit.'):
  token?'Gunakan kata sandi baru sepanjang 10–128 karakter.':'Masukkan alamat email akunmu untuk meminta tautan pemulihan. Tautan berlaku sekali selama 15 menit.';
 const submitText=token?(verify?'Verifikasi email':'Simpan kata sandi'):'Kirim tautan';
 form.innerHTML=`<h1>${heading}</h1><p>${description}</p>
  ${verify?'':token?
   '<label for="new-pass">Kata sandi baru</label><input id="new-pass" type="password" name="password" minlength="10" maxlength="128" autocomplete="new-password" required aria-describedby="entry-error"><p class="note">Semua sesi, API key, dan hubungan Telegram akun ini akan dicabut. Saldo dan riwayat tetap tersimpan.</p>':
   '<label for="recovery-email">Email</label><input type="email" id="recovery-email" name="email" placeholder="nama@email.com" autocomplete="email" required aria-describedby="entry-error">'}
  <p role="alert" id="entry-error" hidden></p>
  <button id="submit">${submitText} ${icon('arrow')}</button>
  <div class="again">${back}${token?'<a href="login.html#'+action+'" id="again">Minta tautan baru</a>':''}</div>`;
 const again=form.querySelector<HTMLAnchorElement>('#again');
 if(again)again.onclick=e=>{e.preventDefault();void recovery(action)};
 const submit=form.querySelector('button')!;
 const error=form.querySelector<HTMLElement>('[role=alert]')!;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(submit.disabled)return;
  submit.disabled=true;error.hidden=true;
  try{
   const path=verify?(token?'confirm-email':'request-verification'):(token?'reset':'request-reset');
   await request(path,{...Object.fromEntries(new FormData(form)),token});
   if(!form.isConnected)return;
   show(verify?(token?'Email telah diverifikasi.':'Jika email belum terverifikasi, periksa kotak masuk dan folder spam.'):(token?'Kata sandi sudah diperbarui. Masuk kembali dengan kata sandi yang baru.':'Jika alamat ini terdaftar, tautan pemulihan akan dikirim ke email tersebut. Periksa juga folder spam.'));
  }catch(err){
   error.textContent=err instanceof Error&&!(err instanceof TypeError)?err.message:'Koneksi terganggu. Coba lagi.';
   error.hidden=false;submit.disabled=false;
   (form.querySelector('input')??submit).focus();
  }
 };
}
