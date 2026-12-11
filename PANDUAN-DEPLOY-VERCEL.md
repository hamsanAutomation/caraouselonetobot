# Panduan Deploy CarouselAI Studio ke Vercel

## 🚑 Aplikasi sudah tampil tapi AI error "Server menjawab 404"? Ikuti ini

Itu artinya folder `api/` belum ada di repo GitHub kamu. Dua langkah, urut:

**Langkah 1 — update 2 file supaya AI jalan lagi (2 menit).**
Sejak v1.3.1, kalau perantara `/api/ai` tidak ditemukan, aplikasi otomatis memanggil Groq/Gemini **langsung dari browser** memakai key kamu sendiri. Jadi cukup:

1. Extract `carouselai-studio-v1.3.1-vercel.zip`.
2. Buka repo GitHub kamu → **Add file → Upload files**.
3. Drag file **`app.js`** dan **`core.js`** dari hasil extract (dua file ini saja sudah cukup; drag semua file akar juga boleh).
4. Klik **Commit changes**. Vercel deploy ulang sendiri, tunggu sampai hijau.
5. Buka URL aplikasimu, tekan **Ctrl+Shift+R** (muat ulang tanpa cache), lalu **Tes koneksi Gemini/Groq** lagi. Harusnya sekarang hijau.

**Langkah 2 — lengkapi folder `api/` supaya gerbang kode akses bisa dipakai (5 menit, sekali saja).**
Upload folder lewat web GitHub sering menghilangkan folder, jadi buat filenya manual:

1. Di repo GitHub klik **Add file → Create new file**.
2. Di kotak nama file ketik persis: `api/ai.js` — garis miringnya otomatis membuat folder `api`.
3. Buka file `api/ai.js` dari zip hasil extract (klik kanan → Open with → Notepad), salin **seluruh** isinya, paste ke editor GitHub.
4. Klik **Commit changes**.
5. Ulangi persis sama untuk `api/access.js`.
6. Tunggu deploy Vercel hijau, lalu buka `https://DOMAIN-KAMU.vercel.app/api/access` di browser. Jawaban yang benar: `{"required":false,"ok":true}`. Kalau masih 404, folder `api/` belum di akar repo — ulangi langkah 1–5 dan pastikan nama file tidak jadi `api-ai.js` atau masuk subfolder lain.

Setelah langkah 2 beres, kamu bisa memasang kode akses: Vercel → project → **Settings → Environment Variables** → tambah `ACCESS_CODES` berisi kode dipisah koma → **Deployments → titik tiga → Redeploy**.

---


## ⚠️ Baca ini dulu: paket gratis Vercel

Paket **Hobby (gratis) Vercel diperuntukkan penggunaan non-komersial**. Untuk tes, demo, dan pakai sendiri silakan. **Begitu aplikasi ini dijual ke pembeli, cek ketentuan terbaru Vercel** — kemungkinan kamu perlu paket Pro, atau pindah ke server kamu sendiri. Jangan sampai aplikasi pembeli mati di tengah jalan karena aturan paket. Kodenya tidak terikat Vercel secara dalam: folder `api/` hanya dua function kecil, sisanya file statis.

## Cara tercepat (drag & drop)

1. Extract `carouselai-studio-v1.3.1-vercel.zip` — isinya langsung file-file aplikasi (flat, tanpa folder pembungkus), termasuk `package.json`.
2. Buka **vercel.com** → login → **Add New… → Project**.
3. **Seret folder hasil extract** ke area upload. (Kalau area seret tidak muncul di akunmu, pakai cara GitHub atau CLI di bawah — hasilnya sama.)
4. Setting yang muncul **jangan diubah**: Framework **Vite**, Build Command `npm run build`, Output Directory `dist`. Itu sudah dikunci `vercel.json`.
5. **Environment Variables kosongkan dulu.**
6. Klik **Deploy**, tunggu sampai hijau, buka URL `…vercel.app`-nya.
7. Jalankan checklist tes live di bawah. Baru setelah sehat, pasang kode akses dan domain.

## Cara GitHub (disarankan untuk update)

1. Extract zip v1.3.1, buka folder hasil extract, pilih **semua file** (Ctrl+A), lalu di repo GitHub klik **Add file → Upload files** dan drag semuanya. Sejak v1.3.0 struktur FLAT: semua file aplikasi di akar, jadi tidak ada folder `src/` yang bisa hilang di jalan. Folder `contoh/` dan `tests/` boleh tidak diupload.
2. **Cek daftar wajib di akar repo sebelum commit** — 13 file ini harus terlihat: `index.html`, `app.js`, `core.js`, `konsep.js`, `render.js`, `render-viral.js`, `bubble.js`, `style.css`, `favicon.svg`, `package.json`, `package-lock.json`, `vite.config.js`, `vercel.json` — plus folder **`api/`** berisi `ai.js` dan `access.js`.
3. Kalau folder `api/` lagi-lagi tidak ikut terupload, buat manual: **Add file → Create new file**, ketik nama `api/ai.js` (garis miringnya membuat folder `api` otomatis), paste isi file `api/ai.js` dari zip, commit. Ulangi untuk `api/access.js`.
4. Vercel → **Add New… → Project → Import** repo itu.
5. Setting biarkan otomatis (Framework Vite, Build `npm run build`, Output `dist`), env kosongkan, **Deploy**.
6. Update berikutnya cukup push ke GitHub — Vercel deploy sendiri, dan versi lama bisa di-rollback.

## Cara CLI

```bash
npm i -g vercel
cd carouselai-studio
vercel --prod
```

Jawab pertanyaan bawaannya dengan Enter. `vercel.json` sudah menjawab sisanya.

## Environment variables (semua opsional)

| Nama | Isi | Akibat |
|---|---|---|
| `ACCESS_CODES` | `CUAN-001,CUAN-002` (dipisah koma) | Aplikasi meminta kode akses sekali per browser. **Kosong = terbuka bebas.** |

Tidak ada env untuk API key AI — dan memang jangan pernah ada. Key Groq/Gemini milik tiap pengguna, disimpan di browser mereka sendiri. Kalau kamu menaruh key-mu di server, kuotamu dipakai semua pembeli.

Setelah mengubah env: **Deployments → titik tiga → Redeploy**. Env baru tidak berlaku ke deployment lama.

Batas jujur kode akses: kode bersama bisa dibagikan orang. Untuk lisensi per pembeli (mis. masaaktif.onetobot.com), ganti isi satu fungsi `verifyAccessCode` di `api/access.js` — komentarnya sudah menunjukkan tempatnya.

## Domain sendiri

1. Project → **Settings → Domains → Add** → misalnya `carousel.onetobot.com`.
2. Vercel menampilkan record DNS yang harus dibuat (biasanya **CNAME** ke nilai yang ditampilkan layar itu — salin persis dari sana, jangan dari panduan mana pun, nilainya bisa berbeda per akun).
3. Buat record itu di pengelola DNS domainmu, tunggu verifikasi hijau. HTTPS otomatis.

## Update dan rollback

- **Update**: push GitHub, atau seret folder versi baru, atau `vercel --prod` lagi. Proyek pembeli ada di browser mereka, jadi update tidak menghapus carousel siapa pun — selama domainnya sama.
- **Rollback**: Deployments → pilih deployment sehat sebelumnya → **Promote to Production**.

## ✅ Checklist tes live 10 menit (urut, jangan dilompati)

Ini yang membuktikan, bukan tes di komputer pembuatnya.

1. **Tanpa key dulu.** Buka URL-nya, isi topik, klik **Kerangka lokal tanpa AI**. Slide harus langsung muncul.
2. Ganti 3 template, ubah judul cover, lihat pratinjau ikut berubah. Coba judul sangat panjang — font harus mengecil, bukan tumpah.
3. **Export ZIP**, buka isinya: PNG urut `01-` dst + `caption.txt`. Buka satu PNG, pastikan 1080×1350 dan teksnya tajam.
4. **Mode Prompt Saja** → Buat carousel lengkap → salin prompt → tempel ke Gemini gratis → tempel jawabannya balik → slide tersusun.
5. **Prompt Bubble** di Chrome desktop: bubble harus melayang di atas tab Gemini, prompt pertama sudah tersalin (Ctrl+V), tombol **Selesai, Lanjut** menyalin prompt berikutnya. *Ini bagian yang paling wajib dibuktikan di Chrome kamu.*
6. Generate satu gambar di Gemini, unduh, **upload balik ke slide** — foto harus memenuhi slide dan teks tetap terbaca.
7. **Key Groq asli**: Pengaturan → tempel key → **Tes koneksi** harus hijau → Buat carousel lengkap → slide AI muncul langsung. Kalau 404, nama modelnya berubah: pilih/ketik model terbaru dari console.groq.com.
8. **HP asli**: buka URL-nya, edit satu slide, export satu PNG. Editor harus tetap bisa dipakai.
9. **Upload beneran ke Instagram** sebagai draf/postingan tes: urutan, potongan 4:5, dan seamless-nya terlihat seperti apa.
10. Baru isi `ACCESS_CODES`, redeploy, dan tes di jendela incognito: kode salah ditolak, kode benar masuk.

## Troubleshooting

| Gejala | Sebab & jalan keluar |
|---|---|
| Build gagal | Biasanya folder yang diupload salah tingkat (ada folder di dalam folder). `package.json` harus di akar project, atau set Root Directory ke folder yang berisi `package.json`. |
| `unused_function` / pola `api/ai.js` tidak cocok | `vercel.json` versi lama (≤ v1.2.0) punya blok `"functions"`. Hapus blok itu seluruhnya — sejak v1.2.1 durasi function diatur `export const config` di file `api/`, dan `vercel.json` sengaja tanpa `functions`. Lalu redeploy. |
| 404 di halaman utama | Output Directory bukan `dist`. Hapus override manual, biarkan `vercel.json` bekerja. |
| "Server menjawab 404" saat Tes koneksi / buat AI | Folder `api/` tidak ada di repo, jadi perantara `/api/ai` tidak ditemukan. **Sejak v1.3.1 aplikasi otomatis memanggil Groq/Gemini langsung dari browser** dengan key pengguna, jadi AI tetap jalan. Folder `api/` tetap disarankan dilengkapi (langkah di bagian atas panduan) supaya gerbang kode akses bisa dipakai. |
| `Could not resolve "./api/access.js"` saat build | Folder `api/` tidak ada di repo (versi ≤ v1.2.1). Upload folder `api/` ke akar repo; sejak v1.2.2 build tidak gagal total, tapi folder `api/` tetap wajib supaya AI jalan. |
| `Failed to resolve /src/app.js` saat build | Folder `src/` tidak ikut terupload (versi ≤ v1.2.2). Sejak v1.3.0 struktur flat tanpa folder `src/` — upload ulang file-file akar dari zip v1.3.0. |
| Env belum terbaca | Env baru butuh **Redeploy**. Deployment lama tidak berubah. |
| Bubble tidak melayang | Butuh Chrome/Edge desktop dan HTTPS. Di HP/Safari/Firefox panel di halaman adalah perilaku yang benar, bukan bug. Cek juga izin popup/Picture-in-Picture situsnya. |
| Salin otomatis ditolak | Browser menolak clipboard tanpa fokus/izin. Klik kotaknya lalu Ctrl+A, Ctrl+C — aplikasi sudah mengatakan ini saat terjadi. |
| AI 401 / 404 / 429 | 401 key salah salin. 404 nama model berubah — ganti model. 429 kuota gratis habis — tunggu, ganti provider, atau mode Prompt Saja. Prompt cadangan selalu tampil. |
| Hasil AI tidak jadi slide | Minta AI: "Ulangi HANYA JSON valid sesuai skema, tanpa penjelasan", lalu tempel lagi. Slide lama tidak pernah dirusak tempelan gagal. |
| Proyek "hilang" | Proyek ada di localStorage browser+domain itu. Ganti domain/HP atau bersihkan data = mulai kosong. Export JSON untuk pindah. |
| Penyimpanan penuh | Terlalu banyak foto. Export JSON proyek penting, hapus proyek/foto lama. Foto sudah dikompres otomatis, tapi batas browser sekitar 5 MB. |
| Font di PNG beda | Google Fonts belum termuat (internet lambat/diblokir). Muat ulang, tunggu sebentar, export lagi. |

## Sebelum dijual

- [ ] Checklist tes live 10 menit lolos semua, terutama bubble dan upload Instagram asli
- [ ] Paket Vercel sesuai pemakaian komersial, atau pindah server sendiri
- [ ] Kode akses / lisensi per pembeli terpasang dan dites incognito
- [ ] Domain sendiri + HTTPS hijau
- [ ] Halaman jualan jujur: gambar dibuat di Gemini/Flow lalu diupload balik, skor hook perkiraan, kuota AI gratis ada batasnya, tidak ada janji viral
- [ ] Harga, masa aktif, dan checkout diputuskan
- [ ] Satu carousel contoh asli buatanmu sendiri untuk demo (bukan contoh dari aplikasi)

## Tambahan tes live v1.1.0 (5 menit)

1. Buka galeri gaya → filter **🔥 Viral 2026** → coba Teks Raksasa, Sticky Note, Chat, Polaroid: pratinjau harus berubah tata letak, bukan cuma warna, dan font tulisan tangannya muncul (butuh internet ke Google Fonts).
2. Pilih format **Data & Bukti** → kerangka lokal → isi field Data chart dengan angkamu → gaya Data & Bukti: grafik batang harus sesuai angkamu. Kosongkan data: harus muncul kerangka "Belum ada data", bukan angka karangan.
3. Cek slide 2 bertanda **Cover kedua** dan panel **Skor Carousel** berubah saat teks dipendekkan.
4. Export ZIP satu set gaya viral, buka PNG-nya di HP: teks terbaca, tidak ada yang tumpah.
5. Upload beneran ke Instagram; bila mau format campuran, sisipkan 1 klip pendek di posisi yang disarankan kartu export.

## Tambahan tes live v1.2.0 — bank konsep viral (5 menit)

1. Buka brief → **Bank Konsep Carousel Viral** harus tampil di atas kolom topik, dengan chip kategori dan target hasil.
2. Klik kategori **🎄 Lagi ramai: akhir tahun** → 8 konsep; cari "AI" di kotak pencarian → konsep paid vs free muncul; hapus pencarian.
3. Klik **Lihat struktur** pada satu konsep → outline slide, data wajib isi, dan hal yang dihindari tampil.
4. Klik **Pakai konsep ini** → topik, format, jumlah slide, CTA, fakta (berisi outline), dan gaya desain terisi; ganti bagian `[kurung]` lalu buat carousel lengkap atau kerangka lokal.
5. Isi brief manual dulu, lalu pakai konsep lain → harus muncul konfirmasi sebelum brief ditimpa, dan slide lama tidak hilang.
6. Di HP: kartu konsep jadi 1 kolom dan tombolnya gampang ditekan.
