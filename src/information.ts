import {esc,type Config,toast} from './common';
import {icon} from './ui';
import './styles/information.css';

const topics=[
 ['Akses akun','Periksa alamat email dan buka halaman pemulihan akun.','Saya perlu bantuan masuk ke akun. Pesan kesalahan yang muncul …'],
 ['Saldo dan pembayaran','Periksa status tagihan di menu Saldo. Simpan ID transaksi hanya untuk dukungan privat.','Saya ingin memeriksa status pembayaran. Waktu transaksi (WIB) … Status terakhir di Saldo …'],
 ['Model dan API','Periksa status model dan panduan kode kesalahan sebelum melapor.','Saya mengalami masalah pada model … Waktu (WIB) … Kode HTTP … Hasil yang diharapkan …'],
 ['Keamanan dan privasi','Minta kontak pribadi pengelola. Jangan ungkap rincian sensitif di grup.','Saya ingin menghubungi pengelola secara pribadi terkait keamanan atau privasi. Mohon informasi kanal yang sesuai.']
] as const;
const pages={
 '#tentang':'Tentang Abliroute',
 '#keamanan':'Keamanan',
 '#kontak':'Kontak'
};
export function information(root:HTMLElement,c:Config,page:keyof typeof pages){
 const about=page==='#tentang',contact=page==='#kontak';
 const items=about?[
  ['Pilih model yang sesuai','Cari model berdasarkan nama atau pengembang, lalu bandingkan latensi dan tingkat keberhasilan hingga tiga model. Angka yang ditampilkan berasal dari penyedia.','#models','Bandingkan model'],
  ['Hitung biaya dalam rupiah','Saldo berkurang sesuai jumlah token yang dibaca dan dihasilkan model. Gunakan kalkulator harga untuk melihat total setiap paket.','#harga','Hitung biaya'],
  ['Pantau pemakaian','Lihat token masuk dan keluar, kanal, serta model yang dipakai. Coba contoh dashboard tanpa membuat akun.','#demo','Coba demo'],
 ]:[
  ['Lindungi akses akun',c.emailEnabled?'Buka Ringkasan untuk memverifikasi email. Pemulihan kata sandi mencabut semua sesi, API key, dan tautan Telegram lama.':'Keluar dari akun setelah menggunakan perangkat bersama. Layanan verifikasi dan pemulihan melalui email belum aktif di situs ini. Untuk masalah akses, hubungi pengelola.',c.emailEnabled?'login.html#reset':'#kontak',c.emailEnabled?'Pulihkan akun':'Hubungi pengelola'],
  ['Simpan API key di server','Kunci lengkap hanya diperlihatkan saat dibuat. Jangan memasukkannya ke kode halaman web atau tangkapan layar. Jika kunci terpapar, segera cabut lalu buat pengganti.','dashboard.html#api','Kelola API key'],
  ['Periksa alur data','Pesan chat berada di memori tab. Dalam produksi, aplikasi meneruskan pesan ke penyedia model dan mencatat pemakaian token. Hindari memasukkan data pribadi dan rahasia.','#privasi','Baca kebijakan privasi'],
  ['Laporkan masalah secara pribadi','Jika melihat aktivitas yang tidak dikenali, catat waktu dan jenis aktivitas. Hubungi pengelola tanpa membagikan kredensial atau percakapan.','#kontak','Pilih kanal kontak']
 ];
 const support=c.supportEmail?`<a class="inline-link" href="mailto:${esc(c.supportEmail)}">${esc(c.supportEmail)} ${icon('external')}</a>`:'';
 root.innerHTML=`<div class="info-view">
  <nav aria-label="Informasi Abliroute">${Object.entries(pages).map(([hash,title])=>`<a href="${hash}" ${hash===page?'aria-current="page"':''}>${title}</a>`).join('')}</nav>
  <div class="info-grid">
   <div class="info-lead">
    <h1>${contact?'Hubungi <em>kami.</em>':about?'Tentang <em>Abliroute.</em>':'Keamanan <em>akun.</em>'}</h1>
    <p>${contact?'Pilih topik untuk menyiapkan pertanyaan. Kamu bisa menyalin teksnya dan mengirimkannya sendiri.':about?'Abliroute menyediakan akses ke beberapa model AI melalui chat dan satu API dengan sistem saldo token prabayar.':'Kelola akses, jaga kerahasiaan kunci, dan pahami bagaimana pesanmu diproses.'}</p>
    ${about?'<img class="print" alt="" width="1536" height="1024" src="/assets/relay.jpg">':'<a class="inline-link" href="#status">Status layanan '+icon('arrow')+'</a>'}
   </div>
   ${contact?`<div class="contact-steps">
    <label for="topic">Topik bantuan</label>
    <select id="topic">${topics.map(([title])=>'<option>'+title+'</option>').join('')}</select>
    <p aria-live="polite"></p>
    <label for="draft">Draf pertanyaan</label>
    <textarea rows="4" id="draft" readonly></textarea>
    <button>${icon('copy')} Salin draf</button>
    <h2>Saluran bantuan</h2>
    <div class="row">${support}<a class="inline-link" href="/community" target="_blank" rel="noreferrer">Komunitas Telegram ${icon('external')}</a></div>
    <p>Untuk urusan akun, gunakan jalur pribadi. Jangan kirim kata sandi, API key, atau rincian pembayaran di grup.</p>
   </div>`:`<div class="info-list">${items.map(([title,text,href,label])=>`<section><h2>${title}</h2><p>${text}</p><a class="inline-link" href="${href}">${label} ${icon('arrow')}</a></section>`).join('')}</div>`}
  </div>
 </div>`;
 if(!contact)return;
 const select=root.querySelector('select')!;
 const draft=root.querySelector('textarea')!;
 const update=()=>{
  const topic=topics[select.selectedIndex]!;
  root.querySelector<HTMLElement>('.contact-steps p')!.textContent=topic[1];
  draft.value=topic[2];
 };
 select.onchange=update;update();
 root.querySelector('button')!.onclick=async()=>{
  try{await navigator.clipboard.writeText(draft.value);toast('Draf disalin.')}
  catch{draft.focus();draft.select();toast('Salin teks yang dipilih.')}
 };
}
