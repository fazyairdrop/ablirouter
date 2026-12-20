import {el,type Config} from './common';
import {icon} from './ui';
import {calculateTokenQuote,formatRupiah as rp,MIN_MILLIONS,MAX_MILLIONS,packages,validQuantity} from './data/pricing';
import './styles/pricing.css';

export function calculator(c:Config & {signedIn?:boolean}, initial=MIN_MILLIONS, buy?:(millions:number)=>Promise<void>){
 const root=el('pricing');
 const base=calculateTokenQuote(MIN_MILLIONS).ratePerMillion;
 const heading=root.parentElement?.classList.contains('inner')?'h1':'h2';
 const credits=c.bot?'API, chat web, dan Telegram':'API dan chat web';
 const status=!c.checkout?'Pembayaran QRIS belum dibuka. Kamu tetap bisa menghitung biaya.':
  c.sandbox?'QRIS uji hanya untuk simulasi. Tidak ada pembayaran nyata.':
  'Bayar sesuai nominal tagihan QRIS dari KiPay.';
 const action=buy?(c.sandbox?'Buat QRIS uji':'Bayar dengan QRIS'):'Lanjut ke Saldo '+icon('arrow');
 root.innerHTML=`
 <div class="price-layout">
  <div class="price-intro"><span class="price-kicker">HARGA / TOKEN</span>
   <${heading}>${buy&&c.checkout?'Isi saldo':'Harga token'}</${heading}>
   <p>Satu saldo untuk ${credits}. Tarif token masuk dan keluar sama.</p></div><div class="price-workspace">
   <div class="rates" role="group" aria-label="Pilih paket token"><div class="rates-title"><div><small>PAKET</small><h3>Pilih paket</h3></div><p>Tarif per juta turun untuk jumlah yang lebih besar.</p></div>
    <div class="rate-line"><span>Token</span><span>Per juta</span><span>Harga paket</span></div>
    ${packages.map(m=>{
     const q=calculateTokenQuote(m);
     return `<button type="button" class="rate-line" data-m="${m}" aria-label="${m} juta token, ${rp(q.ratePerMillion)} per juta, total ${rp(q.totalIdr)}">
      <span><i></i>${m} juta</span>
      <span><meter min="0" max="${base}" value="${q.ratePerMillion}" aria-hidden="true"></meter>${rp(q.ratePerMillion)}</span>
      <b>${rp(q.totalIdr)}</b>
     </button>`;
    }).join('')}
   </div>

  <form class="purchase inverse" aria-label="Kalkulator harga token"><div class="summary-title"><small>KALKULATOR</small><h3>Hitung biaya</h3></div>
   <div class="purchase-line"><label for="millions">Jumlah token</label><small>${MIN_MILLIONS}–${MAX_MILLIONS} juta</small></div>
   <div class="adjust">
    <button type="button" aria-label="Kurangi satu juta">−</button>
    <input type="number" id="millions" aria-label="Jumlah dalam juta token" min="${MIN_MILLIONS}" max="${MAX_MILLIONS}" required inputmode="numeric" value="${validQuantity(initial)?initial:MIN_MILLIONS}">
    <span>juta</span>
    <button type="button" aria-label="Tambah satu juta">+</button>
   </div>
   <div class="estimate" aria-live="polite" aria-atomic="true"></div>
   ${c.checkout?`<button type="submit">${action}</button>`:''}
   <p class="checkout-note">${status}</p>
  </form></div>
 </div>`;
 const form=root.querySelector('form')!;
 const input=form.querySelector('input')!;
 const submit=form.querySelector<HTMLButtonElement>('button[type=submit]');
 const minus=form.querySelector('button')!;
 const plus=form.querySelector<HTMLButtonElement>('.adjust button:last-child')!;
 const rows=root.querySelectorAll<HTMLButtonElement>('[data-m]');
 const estimate=form.querySelector('.estimate')!;
 function update(){
  const n=input.valueAsNumber;
  const q=validQuantity(n)?calculateTokenQuote(n):null;
  rows.forEach(row=>row.setAttribute('aria-pressed',String(q?.millions===Number(row.dataset.m))));
  minus.disabled=n<=MIN_MILLIONS;
  plus.disabled=n>=MAX_MILLIONS;
  if(submit)submit.disabled=!q;
  input.setAttribute('aria-invalid',String(!q));
  if(!q){
   estimate.innerHTML=`<p role="alert">Masukkan angka bulat dari ${MIN_MILLIONS} sampai ${MAX_MILLIONS} juta.</p>`;
   return;
  }
  const saving=q.millions*base-q.totalIdr;
  estimate.innerHTML=`
   <div class="purchase-line"><span>${q.millions} juta token</span><span>${rp(q.ratePerMillion)} per juta</span></div>
   <div class="purchase-line total"><span>Total</span><strong>${rp(q.totalIdr)}</strong></div>
   <p>${q.millions!==n?'Otomatis naik ke '+q.millions+' juta karena harganya sama atau lebih murah.':
    saving?'<b>Hemat '+rp(saving)+'</b> dibanding tarif '+rp(base)+' per juta.':'Pilih paket atau ketik jumlah dalam jutaan token.'}</p>`;
 }
 rows.forEach(row=>row.onclick=()=>{input.value=row.dataset.m!;update()});
 minus.onclick=()=>{input.stepDown();update()};
 plus.onclick=()=>{input.stepUp();update()};
 input.oninput=update;
 form.onsubmit=async e=>{
  e.preventDefault();
  if(!c.checkout||!submit||submit.disabled||!input.validity.valid)return;
  const {millions}=calculateTokenQuote(input.valueAsNumber);
  if(!buy){location.assign((c.signedIn?'dashboard.html':'login.html')+'?paket='+millions+'#saldo');return}
  root.querySelectorAll('input,button').forEach(control=>control.setAttribute('disabled',''));
  try{await buy(millions)}
  finally{
   if(form.isConnected){
    root.querySelectorAll('input,button').forEach(control=>control.removeAttribute('disabled'));
    update();
   }
  }
 };
 update();
}
