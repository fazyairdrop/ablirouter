import {icon} from './ui';
import type {Config} from './common';

export function questions(c:Config,compact=false){
 const pay=!c.checkout?'Pembayaran QRIS belum dibuka. Kamu masih bisa menghitung biaya di <a href="#harga">halaman harga</a>.':
  c.sandbox?'QRIS saat ini hanya untuk simulasi. Buka <a href="dashboard.html#saldo">Saldo</a> untuk membuat tagihan uji.':
  'Buka <a href="dashboard.html#saldo">Saldo</a>, pilih jumlah token dan buat tagihan. Bayar sesuai nominal sebelum batas waktu. Saldo bertambah setelah server memverifikasi pembayaran. Jika status belum berubah, simpan ID transaksi untuk menghubungi dukungan.';
 const items=[
  ['Bagaimana cara mencoba model?','Pilih model di <a href="#models">katalog</a> dan buka Chat. Masuk atau daftar, lalu tulis pesan pertamamu.'+(c.sandbox?' Dalam mode uji, akun baru mendapat 100.000 token uji. Jawaban disimulasikan.':'')],
  ['Apakah semua model memakai saldo yang sama?','Ya. Saldo token di akunmu berlaku untuk semua model. Setiap permintaan menghitung token masuk dan keluar. Contohnya, pesan 350 token dan jawaban 150 token menggunakan total 500 token. Konteks percakapan yang dikirim ulang juga dihitung.'],
  ['Bagaimana cara isi saldo lewat QRIS?',pay],
  ['Bagaimana cara menghubungkan aplikasi ke API?','Buat kunci di <a href="dashboard.html#api">API key</a>. Simpan kunci di server aplikasimu. Pilih model dan bahasa pemrograman di <a href="#docs">dokumentasi</a>, lalu gunakan contoh permintaan di sana.'],
  ['Bagaimana cara membandingkan model?','Di <a href="#models">katalog model</a>, pilih dua atau tiga model untuk dibandingkan. Latensi menunjukkan waktu respons dan Sukses menunjukkan persentase permintaan berhasil. Data penyedia dapat berbeda dari hasilmu. Tanda — berarti data belum tersedia.'],
  ['Bagaimana jika saya lupa kata sandi?',c.emailEnabled?'Minta <a href="login.html#reset">tautan pemulihan</a>. Tautan berlaku 15 menit. Mengganti kata sandi melalui tautan ini akan mencabut semua sesi, API key, dan hubungan Telegram sebelumnya.':'Pemulihan lewat email belum aktif. Buka <a href="#kontak">Kontak</a> untuk meminta bantuan akses akun.'],
  ['Bagaimana cara mengecek gangguan?','Buka <a href="#status">Status layanan</a> untuk melihat gangguan yang tercatat dan riwayat respons penyedia model. Untuk masalah integrasi, lihat <a href="#docs/kode-kesalahan">panduan kode kesalahan</a>.'],
  ['Bagaimana cara memakai Telegram?',c.bot?'Di <a href="dashboard.html#telegram">Telegram</a>, buat tautan sekali pakai. Tekan Start di chat pribadi dalam 5 menit. Gunakan /saldo untuk memeriksa saldo dan /model untuk memilih model. Setiap pesan diproses secara terpisah.':'Bot Telegram belum terhubung. Gunakan <a href="dashboard.html#chat">chat web</a> atau <a href="#docs">API</a> untuk mengakses model.'],
  ['Apakah percakapan saya disimpan?','Chat web disimpan di memori tab. Memuat ulang halaman akan menghapus riwayat dari tampilan. Server mencatat model, kanal, waktu, dan jumlah token. Dalam produksi, pesan diteruskan ke penyedia AI. Baca <a href="#privasi">kebijakan privasi</a> untuk rinciannya.'],
  ['Di mana saya bisa melihat pemakaian token?','Buka <a href="dashboard.html#aktivitas">Riwayat</a> untuk melihat pemakaian per permintaan. Lihat <a href="dashboard.html#usage">Ringkasan</a> untuk meninjau pola pemakaian akunmu.']
 ];
 return items.slice(0,compact?4:items.length).map(([q,a])=>`<details><summary>${q}</summary><p>${a}</p></details>`).join('');
}

export function help(root:HTMLElement,c:Config){
 root.innerHTML=`<div class="support">
  <div>
   <h1>Pusat bantuan</h1>
   <p>Cari jawaban tentang model, saldo, atau akses ke akunmu.</p>
   <label>${icon('search')}<input type="search" aria-label="Cari pertanyaan" placeholder="Cari pertanyaan…" autocomplete="off"></label>
   <div class="answers">${questions(c)}</div>
   <p role="status" hidden>Tidak ada jawaban yang cocok. Coba kata lain atau buka <a href="#docs">dokumentasi</a>.</p>
  </div>
  <div class="contact">
   <img class="print" src="/assets/dish.jpg" width="300" height="300" alt="">
   <h2>Masih butuh bantuan?</h2>
   <p>Pilih topik dan siapkan pertanyaan untuk pengelola. Jangan sertakan kata sandi atau API key.</p>
   <div class="row"><a class="inline-link" href="#kontak">Kontak ${icon('arrow')}</a><a class="inline-link" href="#keamanan">Keamanan ${icon('arrow')}</a></div>
  </div>
 </div>`;
 const input=root.querySelector('input')!;
 const details=Array.from(root.querySelectorAll('details'));
 const empty=root.querySelector<HTMLElement>('[role=status]')!;
 input.oninput=()=>{
  const terms=input.value.trim().toLowerCase().split(/\s+/);
  for(const row of details)row.hidden=!terms.every(term=>row.textContent?.toLowerCase().includes(term));
  empty.hidden=details.some(row=>!row.hidden);
 };
}
