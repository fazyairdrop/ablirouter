import {toast} from './common';
import {icon} from './ui';
import './styles/reportExample.css';

const note='Di akun uji, aku sudah menyembunyikan alamat email. Di pratinjau profil publik, emailku masih terlihat. Aku cek tiga kali di Chrome desktop. Belum tahu apakah pengunjung lain juga bisa melihatnya.';
const prompt=`Susun catatan uji ini menjadi laporan bug untuk tim triase. Beri judul singkat, lalu tulis lingkungan pengujian, langkah reproduksi, hasil aktual, hasil yang diharapkan, dan potensi dampak. Gunakan hanya informasi dari catatan. Tandai detail yang perlu dikonfirmasi.

${note}`;

export function reportExample(root:HTMLElement){
 root.innerHTML=`
  <div>
   <h2>Dari catatan ke laporan.</h2>
   <blockquote>${note}</blockquote>
   <button type="button" class="alt">${icon('copy')} Salin prompt</button>
   <textarea hidden readonly rows="5" aria-label="Prompt untuk disalin secara manual"></textarea>
  </div>
  <article>
   <div class="report-meta">${icon('docs')} Laporan triase <span>Contoh statis</span></div>
    <h3>Email privat masih terlihat di pratinjau profil publik</h3>
   <dl>
    <dt>Lingkungan</dt><dd>Chrome desktop · 3 dari 3 percobaan</dd>
    <dt>Langkah</dt><dd>Sembunyikan email di akun uji, lalu buka pratinjau profil publik.</dd>
    <dt>Hasil aktual</dt><dd>Pratinjau masih menampilkan alamat email.</dd>
    <dt>Harapan</dt><dd>Pratinjau menyembunyikan email sesuai pengaturan privasi.</dd>
    <dt>Dampak</dt><dd>Potensi paparan email. Akses oleh pengunjung lain belum terkonfirmasi.</dd>
   </dl>
  </article>`;
 const fallback=root.querySelector('textarea')!;
 root.querySelector('button')!.onclick=async()=>{
  try{
   await navigator.clipboard.writeText(prompt);
   fallback.hidden=true;
   toast('Prompt dan catatan contoh disalin.');
  }catch{
   fallback.value=prompt;
   fallback.hidden=false;
   fallback.focus();
   fallback.select();
   toast('Salin teks yang dipilih secara manual.');
  }
 };
}
