import {reader} from './reader';
import {el,esc,toast,type Config} from './common';
const symbols:Record<string,string>={
 usage:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',chat:'M4 4h16v13H9l-5 4z',models:'M12 2 2 7l10 5 10-5zM2 12l10 5 10-5M2 17l10 5 10-5',
 aktivitas:'M2 12h5l3-9 4 18 3-9h5',api:'M13 11a5.5 5.5 0 1 0-1-2L3 18v3h4v-3h3v-3z',telegram:'M21 3 2 11l7 3 3 7 9-18zM9 14 21 3',
 docs:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',saldo:'M3 7h18v13H3zM3 7l15-4v4M21 12h-6v4h6',
 admin:'M12 2 3 6v6q1 7 9 10 8-3 9-10V6z',out:'M10 4H4v16h6M9 12h12m-5-5 5 5-5 5',arrow:'M5 12h14m-6-6 6 6-6 6',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',copy:'M9 9h12v12H9zM5 15H3V3h12v2',close:'M5 5l14 14M5 19 19 5',filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 4h4v6H7zM13 14h4v6h-4z',menu:'M3 4h18v16H3zM9 4v16',external:'M6 18 18 6M7 6h11v11',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2'
};
export const icon=(name:string)=>`<svg class="ic" aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[name]}"/></svg>`;
export const languages=['cURL','Python','Node.js','PowerShell'];
export const languageHints=[
 'Jalankan cURL di Bash. Perintah ini memakai variabel <code>ABLIROUTE_KEY</code>.',
 'Pasang SDK dengan <code>python -m pip install openai</code> sebelum menjalankan contoh.',
 'Simpan sebagai <code>contoh.mjs</code>, lalu jalankan <code>node contoh.mjs</code> dengan Node.js yang mendukung <code>fetch</code>.',
 'Jalankan di Windows PowerShell atau PowerShell 7. Pastikan <code>$env:ABLIROUTE_KEY</code> tersedia di sesi ini.'
];
export const applicationGuides=[
 {name:'9Router',image:'9router.svg',help:'Di 9Router, tambahkan penyedia OpenAI Compatible. Pilih Chat Completions, isi Base URL dan API key Abliroute, lalu tambahkan ID model. Pastikan 9Router meneruskan ID asli ke Abliroute.',url:'https://github.com/decolua/9router'},
 {name:'Hermes Agent',image:'hermes.png',help:'Jalankan <code>hermes model</code>, pilih <strong>Custom endpoint</strong> lalu Chat Completions. Masukkan Base URL, API key, dan ID model. Jika agen mewajibkan pemanggilan alat, gunakan contoh API teks di halaman ini.',url:'https://hermesagent.com/docs/integrations/providers'},
 {name:'OpenCode',image:'opencode.png',help:'Di <code>opencode.jsonc</code>, tambahkan penyedia OpenAI Compatible dengan Base URL dan ID model Abliroute. Simpan kunci di <code>ABLIROUTE_KEY</code>. Saat agen mewajibkan streaming atau alat, konfigurasi ini tidak cukup untuk menjalankannya.',url:'https://opencode.ai/docs/providers/'},
 {name:'Open WebUI',image:'openwebui.png',help:'Di menu admin, buka Settings → Connections. Tambahkan koneksi OpenAI-Compatible (Chat Completions), lalu isi Base URL dan API key. Pilih model, matikan <strong>Stream Chat Response</strong> di Advanced Params, dan gunakan chat teks tanpa alat.',url:'https://docs.openwebui.com/getting-started/quick-start/connect-a-provider/starting-with-openai-compatible/'}
];
export const compatibilityNote='Abliroute hanya menerima chat teks tanpa streaming dan tanpa pemanggilan alat. Pastikan aplikasi bisa mengirim permintaan dalam format ini.';
export const localEndpoint=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
export function sampleCode(model:string,index:number){
 const url=location.origin+'/v1/chat/completions';
 const payload=`{
    "model": "${model}",
    "messages": [
      {"role":"user","content":"Halo!"}
    ],
    "max_tokens": 512
  }`;
 return [`curl "${url}" \\
  -H "Authorization: Bearer $ABLIROUTE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '${payload}'`,
 `import os
from openai import OpenAI

client = OpenAI(
    base_url="${location.origin}/v1",
    api_key=os.environ["ABLIROUTE_KEY"]
)

reply = client.chat.completions.create(
    model="${model}",
    messages=[
        {"role": "user", "content": "Halo!"}
    ],
    max_tokens=512
)
print(reply.choices[0].message.content)`,
 `const result = await fetch(
  "${url}",
  {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.ABLIROUTE_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(${payload})
  }
);
const data = await result.json();
if (!result.ok) throw new Error(data.error.message);
console.log(data.choices[0].message.content);`,
 `if (-not $env:ABLIROUTE_KEY) {
    throw 'Atur ABLIROUTE_KEY terlebih dahulu.'
}
$body = @{
    model = "${model}"
    messages = @(
        @{ role = "user"; content = "Halo!" }
    )
    max_tokens = 512
} | ConvertTo-Json -Depth 5

$request = @{
    Uri = "${url}"
    Method = "Post"
    Headers = @{ Authorization = "Bearer $env:ABLIROUTE_KEY" }
    ContentType = "application/json; charset=utf-8"
    Body = [Text.Encoding]::UTF8.GetBytes($body)
}
$result = Invoke-RestMethod @request
$result.choices[0].message.content`][index]!;
}
export function highlightCode(code:string,model:string){
 return code.split(/("[^"\n]*"|\b(?:await|import|from|const|print|curl|fetch|Invoke-RestMethod|ConvertTo-Json|512)\b)/g)
  .map((s,i)=>i%2?'<span class="'+(s==='"'+model+'"'?'model-ink':s.startsWith('"')?'literal':'word')+'">'+esc(s)+'</span>':esc(s)).join('');
}
export function snippet(model:string,index=0){
 const code=sampleCode(model,index);
 return `<section class="sample" data-model="${esc(model)}">
  <div class="codebar" role="group" aria-label="Bahasa contoh kode">
   ${languages.map((l,i)=>`<button type="button" class="plain ${i===index?'current':''}" data-lang="${i}" aria-pressed="${i===index}">${l}</button>`).join('')}
   <button type="button" class="plain" aria-label="Salin contoh ${languages[index]}" title="Salin contoh" data-copy="${esc(code)}">${icon('copy')}</button>
  </div>
  <pre tabindex="0" aria-label="Contoh ${languages[index]}">${highlightCode(code,model)}</pre>
  <p>${languageHints[index]}</p>
 </section>`;
}
document.addEventListener('click',e=>{
 const b=(e.target as Element).closest<HTMLButtonElement>('[data-lang]');
 const sample=b?.closest<HTMLElement>('.sample');
 if(b&&sample){
  const parent=sample.parentElement!;
  sample.outerHTML=snippet(sample.dataset.model!,Number(b.dataset.lang));
  parent.querySelector<HTMLButtonElement>('.current[data-lang]')?.focus({preventScroll:true});
 }
});
document.addEventListener('click',async e=>{
 const value=(e.target as Element).closest<HTMLElement>('[data-copy]')?.dataset.copy;
 if(value)try{await navigator.clipboard.writeText(value);toast('Berhasil disalin')}catch{toast('Akses clipboard diblokir. Salin teks secara manual.')}
});
export function docs(root:HTMLElement,c:Config){
 const base=esc(location.origin)+'/v1';
 const copy=(v:string)=>`<button class="plain" data-copy="${v}" aria-label="Salin ${v}" title="Salin">${icon('copy')}</button>`;
 const errors=[
 ['400','Permintaan tidak valid','Periksa JSON, ID model, pesan dan batas token.'],
 ['401','Autentikasi gagal','Gunakan Bearer dengan kunci Abliroute yang masih aktif.'],
 ['402','Saldo kurang','Kurangi max_tokens atau tambah saldo.'],
 ['404','Rute tidak ditemukan','Cek alamat dan metode. ID model yang salah menghasilkan 400.'],
 ['405','Metode tidak didukung','Pakai GET atau POST sesuai endpoint.'],
 ['413','Data terlalu besar','Batasi seluruh body hingga 128.000 byte.'],
 ['429','Batas akun','Tunggu respons sebelumnya atau coba lagi setelah satu menit.'],
 ['500','Kesalahan gateway','Cek riwayat pemakaian sebelum mengirim ulang.'],
 ['502','Gangguan penyedia','Tunggu sebentar. Cek model lain jika gangguan berlanjut.'],
 ['503','Semua rute sibuk','Coba lagi dengan jeda yang bertambah.'],
 ['504','Permintaan kedaluwarsa','Cek riwayat lalu coba dengan percakapan lebih pendek.']
 ];
 const payment=!c.checkout?'Pembayaran QRIS belum dibuka.':
  c.sandbox?'Di mode uji, QRIS hanya untuk simulasi.':
  'Bayar sesuai nominal tagihan QRIS KiPay sebelum batas waktu.';
 reader(root,'Abliroute / API v1','Dokumentasi API',
 'Kirim pesan teks lewat API Chat Completions. Pilih contoh cURL, Python, Node.js, atau PowerShell untuk Windows.',
 [
 ['Koneksi dan API key',`<div class="endpoint"><b>Base URL</b><code>${base}</code>${copy(base)}</div>
 ${c.sandbox?'<p class="notice"><strong>Mode uji aktif.</strong> Akun baru mendapat 100.000 token uji. Abliroute memberi jawaban simulasi tanpa mengirim pesan ke penyedia.</p>':''}
 ${localEndpoint?'<p>Alamat ini hanya berlaku di komputer tempat server berjalan. Untuk integrasi di mesin lain, gunakan alamat HTTPS server Abliroute milikmu.</p>':''}
 <p>Buka <a href="/dashboard.html#api">API key di dasbor</a>, lalu pilih <strong>Buat API key</strong>. Salin kunci saat muncul dan simpan di server sebagai variabel lingkungan <code>ABLIROUTE_KEY</code>. Jauhkan kunci dari kode browser dan repositori.</p>
 <div class="endpoint"><code>Authorization: Bearer $ABLIROUTE_KEY</code>${copy('Authorization: Bearer $ABLIROUTE_KEY')}</div>
 <p>Kunci berlaku 365 hari. Jika bocor, cabut kunci lama dan buat pengganti di dasbor. <a href="/#keamanan">Panduan keamanan</a></p>`,'koneksi'],
 ['Kirim pesan',`<div class="method"><b>POST</b> /v1/chat/completions</div>
 <label class="choose">Model untuk contoh kode<select id="doc-model" ${c.models.length?'':'disabled'}>${c.models.map(m=>'<option>'+esc(m)+'</option>').join('')||'<option>MODEL_ID</option>'}</select></label>
 ${!c.models.length?'<p>Belum ada model aktif. Ganti MODEL_ID setelah penyedia tersambung.</p>':''}
 <div id="doc-code"></div>`,'kirim-pesan'],
 ['Baca respons',`<p>Ambil teks dari <code>choices[0].message.content</code>. Nilai <code>usage.total_tokens</code> menunjukkan jumlah token yang terpakai. Berikut potongan respons ilustratif.</p>
 <pre>{
  "choices": [{
    "message": {"role": "assistant", "content": "Halo!"}
  }],
  "usage": {
    "prompt_tokens": 12,
    "completion_tokens": 3,
    "total_tokens": 15
  }
}</pre>`,'respons'],
 ['Daftar model',`<div class="method"><b>GET</b> /v1/models</div>
 <p>Gunakan nilai <code>data[].id</code> persis seperti yang dikembalikan, termasuk huruf besar dan kecil. Lihat <a href="/#models">katalog model</a> untuk membandingkan varian, latensi dan kecepatan.</p>
 <pre>curl "${base}/models" \\
  -H "Authorization: Bearer $ABLIROUTE_KEY"</pre>`,'model'],
 ['Integrasi aplikasi',`<p class="notice">${compatibilityNote}</p>
  <p>Gunakan Base URL <code>${base}</code> dan ID model dari katalog. Ikuti panduan sesuai versi aplikasi. Pengaturan ini belum diuji di setiap aplikasi.</p>
  <div class="app-guides">${applicationGuides.map(app=>`<details>
   <summary><img src="/assets/logos/${app.image}" alt="" width="20" height="20">${app.name}</summary>
   <p>${app.help}</p>
   <a href="${app.url}" target="_blank" rel="noreferrer">Panduan resmi ${app.name} ${icon('external')}</a>
  </details>`).join('')}</div>
  <p><a href="/#integrasi">Pilih model untuk melihat pengaturan aplikasi</a></p>`,'integrasi'],
 ['Parameter dan batas',`<dl>
 <dt>model</dt><dd>Wajib. ID model aktif dari daftar model.</dd>
 <dt>messages</dt><dd>1–40 pesan. Setiap pesan memuat <code>role</code> dan <code>content</code> berupa teks. Gunakan <code>system</code> untuk instruksi awal, <code>user</code> untuk pertanyaan, dan <code>assistant</code> untuk jawaban sebelumnya. Batas JSON daftar pesan setelah normalisasi 48.000 byte.</dd>
 <dt>max_tokens</dt><dd>1–4.096 token keluaran. Nilai bawaan 1.024.</dd>
 <dt>temperature</dt><dd>Opsional. Gunakan angka 0–2 untuk mengatur variasi jawaban. Jika dikosongkan, penyedia menggunakan setelan bawaannya. Jawaban simulasi di mode uji tetap sama.</dd>
 <dt>stream / tools</dt><dd>Lewati keduanya. Abliroute hanya menerima chat teks tanpa streaming atau pemanggilan fungsi.</dd>
 <dt>Per akun</dt><dd>Satu permintaan chat aktif. Maksimal 30 chat web dan API per menit, dalam batas 120 permintaan terautentikasi per menit.</dd></dl>`,'parameter'],
 ['Harga dan saldo',`<p>Token masuk dan keluar dihitung sama. Contohnya, 350 token masuk dan 150 token keluar memakai 500 token. Abliroute mencadangkan saldo sebelum memproses pesan, lalu menagih sesuai pemakaian. Jika permintaan gagal, cadangan dilepas.</p>
 <p><a href="/#harga">Bandingkan paket token</a> mulai dari Rp15.000 untuk 5 juta token. ${payment} Cek sisa token di menu <a href="/dashboard.html#saldo">Saldo</a>.</p>
 ${c.bot?'<p>Untuk memakai saldo yang sama di Telegram, buat tautan di <a href="/dashboard.html#telegram">Telegram</a> lalu tekan Start dalam lima menit.</p>':''}`,'saldo'],
 ['Kode kesalahan',`<p>Periksa status HTTP dan pesan di <code>error.message</code> untuk mengetahui penyebab kegagalan.</p>
 <pre>{"error":{"message":"Model belum tersedia."}}</pre>
 <table><thead><tr><th>HTTP</th><th>Masalah</th><th>Langkah berikutnya</th></tr></thead><tbody>${errors.map(([s,t,d])=>`<tr><td><code>${s}</code></td><td>${t}</td><td>${d}</td></tr>`).join('')}</tbody></table>
 <p>Gangguan berulang? Periksa <a href="/#status">status layanan</a> atau <a href="/#kontak">hubungi dukungan</a>. Sebutkan kode HTTP, ID model, dan waktu kejadian. Jangan sertakan API key atau isi percakapan.</p>`,'kode-kesalahan'],
 ['Kompatibilitas nbgate',`<p>nbgate adalah salah satu penyedia di balik Abliroute. Gunakan URL dan kunci Abliroute untuk semua contoh di atas. Jangan kirim kunci Abliroute ke server penyedia.</p>
 <p><strong>Anthropic Messages.</strong> Abliroute belum menyediakan <code>POST /v1/messages</code>. Gunakan <code>POST /v1/chat/completions</code> dengan autentikasi Bearer.</p>
 <p><strong>Saldo terpisah.</strong> Saldo dan tagihan Abliroute dikelola di dasbor Abliroute.</p>`,'kompatibilitas']
 ]);
 const select=el('doc-model') as HTMLSelectElement;
 if(c.models.includes('glm-5.3-flash'))select.value='glm-5.3-flash';
 const sample=el('doc-code');
 const update=()=>{
  const language=sample.querySelector<HTMLButtonElement>('.current[data-lang]')?.dataset.lang;
  sample.innerHTML=snippet(select.value,Number(language??0));
 };
 select.onchange=update;
 update();
}
