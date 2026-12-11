# CarouselAI Studio by Onetobot v1.3.1

Web app pembuat carousel Instagram/TikTok/Threads/LinkedIn: **pilih konsep viral / satu ide → 5 hook → teks semua slide → desain konsisten → Prompt Bubble gambar → export PNG urut + caption.**

Siap deploy ke Vercel tanpa database dan tanpa konfigurasi. Lihat **PANDUAN-DEPLOY-VERCEL.md**.

## Catatan jujur soal video referensi

Aplikasi ini diminta setelah menonton video carousel seorang kreator di Instagram, **tetapi isi/transkrip video itu tidak bisa diakses saat aplikasi dibangun** (Instagram hanya memberikan metadata). Jadi aplikasi ini **bukan** salinan cara atau desain kreator tersebut. Yang dipakai adalah alur carousel AI yang umum dan terbukti: ide → hook yang menghentikan scroll → struktur slide (cover, masalah, satu ide per slide, ringkasan, CTA) → kunci gaya visual → edit tiap slide → export ukuran Instagram → caption.

Kalau gaya persis video itu mau dijadikan template, kirim **screenshot 2–3 slide-nya** (cover, isi, penutup) — template-nya bisa ditambahkan meniru *bahasa visualnya* (warna, tata letak, tipografi), bukan menyalin karya orangnya.

## Fitur

### 1. Brief — mulai dari bank konsep viral
Di bagian atas brief ada **Bank Konsep Carousel Viral: 47 konsep siap pilih** (lihat bagian v1.2.0 di bawah). Atau isi manual: topik, niche, target penonton, tujuan (edukasi/jualan/personal branding/affiliate/lead magnet), nada, platform, jumlah slide 5–12 atau otomatis, CTA + kata kunci komen/DM, produk/jasa, **fakta/poin wajib** (satu-satunya sumber harga dan klaim AI), dan kata yang dihindari.

### 2. AI membantu penuh — atau tanpa key sama sekali
Tiga mesin, dipilih pengguna:

| Mesin | Cara kerja |
|---|---|
| **Otomatis** (disarankan) | Ada key → AI jalan di aplikasi. Tidak ada → dikasih prompt lengkap. Tidak pernah error hanya karena key kosong. |
| **API Key** | Groq gratis (utama) atau Gemini gratis, key milik pengguna sendiri. Tes koneksi, pilihan model + ketik manual, panduan ambil key di dalam aplikasi. |
| **Prompt Saja** | Aplikasi membikinkan prompt lengkap yang sudah jadi → salin ke Gemini/Claude/ChatGPT gratis → tempel jawabannya balik, slide tersusun otomatis. |

Yang dibuatkan AI: **5 pilihan hook** dengan skor dan alasan, struktur + teks semua slide (label kecil, judul maks 8 kata, isi satu ide per slide, ikon, arahan visual, **prompt gambar per slide**), caption + hashtag. Plus tombol **tulis ulang per slide** (lebih singkat / lebih nendang / lebih santai) dan cari hook saja.

Ditambah **kerangka lokal tanpa AI**: struktur benar langsung jadi tanpa internet, teksnya tinggal diisi.

> **Groq, bukan Grok.** Yang dipakai Groq dari groq.com yang gratis — bukan Grok xAI yang berbayar.

**Privasi key:** key hanya disimpan di localStorage browser pengguna. Saat AI dipanggil, key diteruskan sekali jalan lewat Vercel Function aplikasi ini ke Groq/Google (supaya tidak ditolak CORS), lalu selesai — tidak disimpan, tidak dicatat di log. Tidak ada API key tertanam di kode.

Kalau AI gagal (key salah 401, model hilang 404, kuota 429, jaringan), pesannya Bahasa Indonesia **dan prompt cadangannya langsung tampil** — pekerjaan tidak hilang. Tempelan hasil AI yang berantakan ditolak dengan cara memperbaikinya; slide lama tidak rusak dan tempelan pengguna tidak dihapus.

### 3. Editor desain nyata
- **Canvas**: pratinjau dan PNG export digambar fungsi yang sama persis.
- **Ukuran**: 1080×1350 (4:5, default Instagram), 1080×1080, 1080×1440, 1080×1920 (TikTok/story).
- **8 template**: Gradasi Ungu-Pink, Gelap Elegan, Terang Bersih, Kuning Bold Kreator, Hijau Bisnis, Krem Editorial, Biru Teknologi, Hitam-Kuning Peringatan. Cover, isi, dan CTA punya tata letak berbeda; ada nomor halaman besar, indikator "Geser →", titik progres, handle, dan nama brand.
- **Brand kit**: warna latar/utama/aksen, 4 font (Poppins, Montserrat, Space Grotesk, Playfair Display), handle, nama brand. Latar diganti terang = teks otomatis jadi gelap.
- **Edit per slide**: label, judul, isi (baris `•` jadi poin), ikon, tata letak (standar/tengah/kartu), peran, tambah/hapus/duplikat/urutkan.
- **Foto per slide**: upload sendiri, dipotong cover-fit, overlay gelap otomatis, dikompres sebelum disimpan.
- **Seamless**: satu gradasi raksasa membentang semua slide + pita aksen yang menyambung persis antar slide.
- **Anti-tumpah**: font mengecil otomatis sampai muat + indikator "terbaca 2 detik" per slide.

### 4. 🫧 Prompt Bubble gambar
Satu klik: prompt gambar slide pertama tersalin, bubble melayang (Document Picture-in-Picture di Chrome/Edge desktop) membawa antrean semua slide di atas Gemini/Flow/ChatGPT. **Selesai, Lanjut** memajukan antrean dan langsung menyalin prompt berikutnya. Di HP/Safari/Firefox muncul panel di halaman.

### 5. Export
- **ZIP** berisi semua PNG bernama urut (`01-…png`, `02-…png`) + `caption.txt` + `naskah.md`. ZIP dibuat kode sendiri tanpa dependency (metode store — PNG sudah terkompresi).
- PNG per slide, salin caption + hashtag, naskah `.md`, proyek `.json` (export/import).

### 6. Proyek & gerbang jualan
Banyak proyek local-first (duplikat/hapus, brand kit ikut ke proyek baru). Gerbang kode akses **opsional**: env `ACCESS_CODES` kosong = terbuka; diisi = pembeli memasukkan kode sekali per browser. Titik integrasi lisensi per pembeli ada di satu fungsi `verifyAccessCode` di `api/access.js`.

## Perbaikan v1.3.1 — AI tetap jalan tanpa folder api (error "Server menjawab 404")

v1.3.0 berhasil deploy dan aplikasi tampil, tapi Tes koneksi Gemini menjawab **"Server menjawab 404"** karena folder `api/` tetap belum ada di repo, sehingga perantara `/api/ai` tidak ditemukan. Sejak v1.3.1: bila `/api/ai` menjawab 404 tanpa pesan error (atau tidak terjangkau), aplikasi **otomatis memanggil Groq/Gemini langsung dari browser** dengan key milik pengguna (`callAiDirect` di `core.js`) — AI jalan penuh tanpa folder `api/`. Perantara tetap dipakai lebih dulu bila ada, karena gerbang kode akses ditegakkan di sana; tanpa folder `api/`, kode akses tidak bisa dipasang. Panduan deploy ditulis ulang langkah demi langkah di `PANDUAN-DEPLOY-VERCEL.md` (bagian paling atas: update `app.js`+`core.js`, lalu buat `api/ai.js` dan `api/access.js` manual lewat Create new file).

## Perbaikan v1.3.0 — struktur FLAT, anti folder hilang saat upload GitHub

Deploy berikutnya (21:11 WIB) gagal lagi dengan `Failed to resolve /src/app.js from index.html`: kali ini folder `src/` yang tidak ikut terupload ke repo. Polanya jelas — upload lewat web GitHub berulang kali menghilangkan folder. Karena itu sejak v1.3.0 **semua file aplikasi ada di akar project** (`app.js`, `core.js`, `konsep.js`, `render.js`, `render-viral.js`, `bubble.js`, `style.css`, `favicon.svg` sejajar `index.html` dan `package.json`); tidak ada lagi folder `src/` dan `public/`. Satu-satunya folder yang wajib ikut hanya `api/` (dua file function Vercel). Zip v1.3.0 juga flat: extract langsung menghasilkan file-file siap upload, tanpa folder pembungkus. Folder `contoh/` dan `tests/` tidak dibutuhkan untuk deploy.

## Perbaikan v1.2.2 — build tahan folder api hilang

Setelah v1.2.1, deploy berikutnya membuktikan akar masalahnya: **folder `api/` tidak ikut terupload ke repo GitHub**, sehingga `vite build` gagal dengan `Could not resolve "./api/access.js"` karena `vite.config.js` meng-import handler api secara statis untuk middleware dev lokal. Sejak v1.2.2 handler dimuat dinamis saat request pertama: build tidak lagi gagal total bila folder `api/` hilang, dan endpoint lokal menjawab 404 jujur. **Folder `api/` tetap wajib ada di repo** (sejajar `package.json`) — tanpa itu aplikasi tampil, tapi AI dan kode akses di Vercel tidak jalan.

## Perbaikan v1.2.1 — deploy Vercel (error unused_function)

Deploy v1.2.0 gagal di Vercel dengan error `[unused_function] The pattern "api/ai.js" defined in functions doesn't match any Serverless Functions`. Penyebabnya blok `"functions"` di `vercel.json`: pola file persis seperti `api/ai.js` tidak cocok saat Root Directory project Vercel berupa subfolder repo (misalnya folder `carouselai-studio` di dalam repo GitHub). Perbaikannya: blok `functions` **dihapus dari `vercel.json`** dan batas durasi dipindah ke tiap file function sebagai `export const config = { maxDuration: 60 }` (`api/ai.js`) dan `{ maxDuration: 10 }` (`api/access.js`). Vercel menemukan function di folder `api/` secara otomatis, jadi tidak ada fitur yang hilang. Jangan menambahkan lagi blok `functions` ke `vercel.json`.

## Baru di v1.2.0 — Bank Konsep Carousel Viral (47 konsep siap pilih)

Pengguna yang bingung mulai dari mana sekarang tidak menghadap kolom kosong. Di atas brief ada daftar konsep yang bisa **dicari, disaring per kategori dan per hasil yang dicari** (Simpanan/Bagikan/Komentar/Klik), dilihat struktur slide-nya, lalu dipakai satu klik.

### Isi bank konsepnya
- **🎄 Lagi ramai akhir tahun (8):** photo dump 2026, 2027 IN vs OUT, hal-hal kecil 2026, favorit 2026, statistik akhir tahun, highlight 12 bulan, prediksi 2027, gift guide.
- **💰 Bisnis & jualan (9):** kesalahan jualan sepi, checklist sebelum posting produk, bedah jujur klaim cuan dari HP, sebelum–sesudah katalog, FAQ pembeli, breakdown harga transparan, kata pembeli (UGC), evaluasi bisnis tutup tahun, problem–solve produk.
- **🤖 Kreator & AI (8):** carousel sepi vs ramai, cheatsheet struktur 8 slide, paid vs free AI tools, prompt siap salin, formula storytelling, tier list, kuis interaktif, screenshot hot take.
- **🎓 Edukasi & karier (8):** mitos vs fakta, glosarium istilah, CV per level, framework bernama, timeline 90 hari, bedah contoh, resource gratis, checklist dokumen.
- **🥗 Sehat & gaya hidup (8):** makan sehat murah, mitos diet nasi, resep tanggal tua, urutan skincare pemula, outfit mix and match, itinerary hemat, yes-but diet, checklist belanja sehat.
- **💬 Personal & relatable (6):** cerita gagal, yes-but peran hidup, meme relatable, chat tanya-jawab, kalah minggu ini (losses), zoom out.

### Cara kerjanya
Tiap konsep membawa hook/judul, alasan kenapa pola itu bekerja, outline slide per slide, format konten, gaya desain, jumlah slide, CTA + kata kunci, data yang **wajib diisi pengguna sendiri**, dan hal yang harus dihindari. Tombol **Pakai konsep ini** mengisi brief otomatis (outline masuk ke kolom fakta supaya AI mengikuti strukturnya dan tidak mengarang data pengguna); tombol **Pakai + buat kerangka slide** langsung membuat kerangka lokal tanpa AI. Bagian judul bertanda `[kurung]` wajib diganti niche/produk pengguna supaya hasilnya tidak sama dengan orang lain. Brief yang sudah terisi tidak ditimpa diam-diam — ada konfirmasi dulu, dan slide lama tidak dihapus kecuali pengguna memilih membuat kerangka.

### Dasar riset dan batas jujurnya
Konsep disusun dari penelusuran postingan Instagram publik Sep–Des 2026 (kata kunci carousel, bisnis/jualan, AI tools, kesehatan, karier, kuliner; diurutkan dari engagement yang terlihat) ditambah studi publik Buffer/Socialinsider/Metricool 2026 yang sudah dipakai di v1.1.0. Pola yang berulang: checklist & tutorial yang disimpan, mitos vs fakta, paid vs free, tier list, screenshot teks/hot take, formula storytelling, kuis interaktif, photo dump, dan konsep musiman akhir tahun (recap 2026, in/out 2027, prediksi 2027 — format Desember yang memang sedang ramai). **Batasnya:** Instagram tidak membuka angka simpanan/bagikan per postingan publik, jadi "viral" di sini berarti pola yang terbukti ramai dan masuk akal mekanismenya, **bukan jaminan viral**. Semua konsep ditulis ulang dengan bahasa sendiri; tidak menyalin teks, foto, atau desain kreator mana pun, dan konsep yang butuh bukti (testimoni, statistik, harga) mewajibkan data asli pengguna.

## Baru di v1.1.0 — gaya & format viral hasil riset

### Data riset yang jadi dasar (dan batasnya)
- **Buffer 2026** (52 juta postingan): carousel median engagement **6,90%**, sekitar **109% lebih tinggi per orang yang dijangkau** dibanding Reels — Reels tetap lebih luas jangkauannya.
- **Socialinsider 2026** (31–35 juta postingan): carousel format engagement tertinggi dan paling banyak disimpan; format campuran gambar+klip **2,33%** vs gambar saja **1,80%**.
- **Slide 2 adalah "cover kedua"**: Instagram bisa menampilkan ulang carousel mulai slide 2 ke orang yang melewatkannya.
- 8–10 slide umumnya lebih kuat dari 3–5; teks maks 30–40 kata/slide; satu ide per slide; cover terbaca 1–2 detik; satu CTA jelas.

> Angka di atas dari studi publik Buffer dan Socialinsider sebagaimana dikutip publik. Itu rata-rata jutaan akun, **bukan jaminan hasil akunmu** — niche, kualitas ide, dan konsistensi posting tetap penentunya. Jangan pakai angka ini sebagai janji penjualan.

### 12 gaya visual viral baru (total 20 template)
Masing-masing tata letak sungguhan, bukan ganti warna: **Teks Raksasa** (oversized type + stabilo), **Scrapbook Kolase** (selotip, doodle, foto miring), **Kertas & Sticky Note** (tulisan tangan Caveat), **Screenshot Notes** (ala catatan HP), **Gelembung Chat** (tanya-jawab), **Photo Dump Polaroid**, **Majalah Editorial**, **Data & Bukti** (angka raksasa + bar chart dari data yang kamu isi — tanpa data, tidak ada angka karangan), **Sebelum vs Sesudah**, **Breaking News**, **Checklist Simpan Ini**, **Meme Relatable**. Galeri gaya bisa difilter Semua / 🔥 Viral 2026 / Bisnis / Kreator / Estetik, pratinjaunya digambar mesin render asli memakai cover kamu, dan ada tanda ★ Disarankan sesuai format.

### 17 format konten
Otomatis, Framework/Sistem, Checklist, Kesalahan Umum, Mitos vs Fakta, Tutorial Langkah, Resource List, Sebelum–Sesudah, Data & Bukti, Hot Take, Cerita Gagal, Meme Relatable, Berita/Update, Kuis, Yes But, Swipe for the Twist, Jualan Problem–Solve. Tiap format berlabel tujuan utama (Simpanan/Bagikan/Komentar/Klik) + saran jumlah slide, dan benar-benar mengubah struktur kerangka lokal maupun prompt AI.

### Aturan viral di mesin + Skor Carousel
Slide 2 diperlakukan cover kedua, peringatan bila isi >40 kata, saran 8–10 slide, satu CTA, loop pattern opsional (penutup menyinggung janji cover). Panel **Skor Carousel** 0–100 menilai hook, cover kedua, kepadatan teks, jumlah slide, CTA, konsistensi — **perkiraan struktur, bukan jaminan viral**.

### Format campuran (jujur)
Aplikasi mengekspor **gambar**. Untuk format campuran yang engagement-nya lebih tinggi di studi di atas, sisipkan sendiri 1 klip video pendek saat upload di Instagram — aplikasi memberi saran posisi slide videonya di kartu export (umumnya slide 2, atau slide bukti/data).

Contoh visual: `contoh/contoh-gaya-viral.png` (12 gaya) dan `contoh/contoh-set-teks-raksasa.png`. Catatan: contoh digambar di server uji dengan font pengganti lokal; di browser fontnya Google Fonts asli (Poppins, Caveat, Permanent Marker, Playfair, Lora), jadi hasilnya lebih tepat dari contoh.

## Batas jujur

- **Aplikasi tidak men-generate gambar sendiri.** Prompt gambarnya dibikinkan dan dibawa bubble; gambarnya dibuat di Gemini/Flow/ChatGPT lalu diupload balik ke slide. Itu sebabnya tidak ada biaya gambar dan tidak ada kuota yang kamu tanggung.
- **Web tidak bisa mengisi kolom website lain.** Di Gemini/Flow pengguna menekan Ctrl+V sekali per prompt.
- **Skor hook dan Skor Carousel adalah perkiraan struktur**, bukan jaminan viral atau disimpan orang.
- **Gaya viral mengabaikan pita seamless** (sticky note/chat/polaroid tidak masuk akal disambung gelombang); seamless tetap jalan di 8 template lama.
- **Centang di gaya Checklist adalah bahasa visual**, bukan status tugas sungguhan.
- **Tanggal/jam di gaya Notes/Polaroid/Majalah/Berita** mengikuti waktu proyek terakhir diubah.
- **AI bisa salah fakta.** Kolom fakta mengurangi karangan, tapi harga, angka, dan janji wajib diperiksa manusia sebelum posting.
- **Gaya gambar AI bisa bergeser antar slide** meski prompt-nya dikunci satu gaya. Periksa hasilnya.
- **Seamless menyambungkan latar dan elemen**, bukan foto per slide; Instagram tetap memberi jarak kecil antar slide.
- **Proyek ada di browser pengguna** (sekitar 5 MB). Ganti HP atau bersihkan data browser = proyek lokal hilang. Export JSON untuk yang penting.
- **Kode akses bersama bisa bocor.** Untuk jualan serius sambungkan `verifyAccessCode` ke server lisensimu.
- **Kuota gratis Groq/Gemini ada batasnya** dan nama model bisa berubah — karena itu model bisa diketik manual dan mode Prompt Saja selalu tersedia.
- Jangan pakai foto, karya, atau wajah orang tanpa izin, dan jangan janjikan hasil pasti ke pembeli.

## Menjalankan lokal

```bash
npm install
npm run dev      # aplikasi + api/ jalan bersama
npm test         # 64 tes mesin lokal, render, format, dan bank konsep
npm run build    # build produksi ke dist/
```

## Struktur

```
konsep.js      bank 47 konsep carousel viral siap pilih
core.js          mesin lokal: struktur, prompt, parser AI, bubble queue, ZIP
render.js      mesin gambar Canvas (pratinjau = PNG export)
render-viral.js  12 tata letak gaya viral 2026
bubble.js      Prompt Bubble (Picture-in-Picture + cadangan)
app.js            UI studio
api/ai.js      perantara Groq/Gemini (key pengguna, tidak disimpan)
api/access.js  gerbang kode akses opsional
tests/         tes node --test
contoh/        contoh PNG hasil mesin render
```
