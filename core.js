// Mesin lokal CarouselAI Studio — semua yang bisa jalan tanpa AI dan tanpa
// internet ada di sini, supaya aplikasi tidak pernah jadi layar kosong:
// struktur slide, kerangka lokal, generator prompt, parser hasil AI,
// antrean Prompt Bubble, penamaan export, dan pembuat file ZIP.
//
// Catatan jujur: aplikasi ini dibangun dari alur carousel AI yang umum
// (ide -> hook -> struktur slide -> kunci gaya visual -> edit -> export),
// bukan meniru desain kreator tertentu.

export const FLOW_URL = 'https://labs.google/fx/tools/flow';
export const GEMINI_URL = 'https://gemini.google.com/';
export const CHATGPT_URL = 'https://chatgpt.com/';
export const CLAUDE_URL = 'https://claude.ai/';

export const SIZES = [
  { id: '4x5', label: 'Instagram 4:5 — 1080×1350 (disarankan)', w: 1080, h: 1350 },
  { id: '1x1', label: 'Persegi 1:1 — 1080×1080', w: 1080, h: 1080 },
  { id: '3x4', label: 'Potret 3:4 — 1080×1440', w: 1080, h: 1440 },
  { id: '9x16', label: 'TikTok/Story 9:16 — 1080×1920', w: 1080, h: 1920 },
];
export const sizeById = (id) => SIZES.find((s) => s.id === id) || SIZES[0];

// 20 template: 8 gaya dasar + 12 gaya viral 2026. Palet boleh ditimpa brand
// kit pengguna. Template lama memakai "dekor" (blob, titik, garis,
// lingkaran, editorial, diagonal); template viral memakai "gaya" — bahasa
// visual utuh yang ditiru dari format yang memang ramai di feed (teks
// raksasa, scrapbook, tangkapan layar notes/chat, polaroid, dst), bukan
// sekadar ganti warna. "dekor" tetap diisi di template viral sebagai
// cadangan bila renderer lama yang menggambarnya.
export const TEMPLATES = [
  { id: 'gelap-elegan', name: 'Gelap Elegan', bg: '#12101c', bg2: '#1d1830', ink: '#f5f1ff', sub: '#b7aedd', accent: '#f0b429', accent2: '#a855f7', dekor: 'lingkaran', gelap: true, kategori: ['bisnis', 'estetik'] },
  { id: 'terang-bersih', name: 'Terang Bersih', bg: '#fbfbfd', bg2: '#eef0f7', ink: '#14162b', sub: '#5b6079', accent: '#4f46e5', accent2: '#06b6d4', dekor: 'titik', gelap: false, kategori: ['bisnis'] },
  { id: 'gradasi-ungu', name: 'Gradasi Ungu-Pink', bg: '#2a1d5c', bg2: '#7c2d6b', ink: '#ffffff', sub: '#e9d5ff', accent: '#fb923c', accent2: '#ec4899', dekor: 'blob', gelap: true, gradasi: true, kategori: ['kreator', 'estetik'] },
  { id: 'kuning-bold', name: 'Kuning Bold Kreator', bg: '#ffd60a', bg2: '#ffbe0b', ink: '#111111', sub: '#3d3a2a', accent: '#111111', accent2: '#e63946', dekor: 'diagonal', gelap: false, kategori: ['kreator'] },
  { id: 'hijau-bisnis', name: 'Hijau Bisnis', bg: '#06231a', bg2: '#0a3a2a', ink: '#ecfdf5', sub: '#9fd8c0', accent: '#22c55e', accent2: '#facc15', dekor: 'garis', gelap: true, kategori: ['bisnis'] },
  { id: 'krem-editorial', name: 'Krem Editorial', bg: '#f6f0e6', bg2: '#ede2d0', ink: '#2b2118', sub: '#7a6a58', accent: '#b45309', accent2: '#7f1d1d', dekor: 'editorial', gelap: false, serif: true, kategori: ['estetik'] },
  { id: 'biru-tekno', name: 'Biru Teknologi', bg: '#06142e', bg2: '#0b2a5b', ink: '#eaf3ff', sub: '#9db9dd', accent: '#38bdf8', accent2: '#818cf8', dekor: 'titik', gelap: true, gradasi: true, kategori: ['bisnis', 'kreator'] },
  { id: 'hitam-kuning', name: 'Hitam-Kuning Peringatan', bg: '#0c0c0c', bg2: '#191919', ink: '#ffffff', sub: '#c9c9c9', accent: '#facc15', accent2: '#f97316', dekor: 'diagonal', gelap: true, kategori: ['kreator', 'bisnis'] },
  // --- 12 gaya viral 2026 ---
  { id: 'teks-raksasa', name: 'Teks Raksasa', bg: '#050505', bg2: '#101010', ink: '#ffffff', sub: '#cfcfcf', accent: '#c8ff00', accent2: '#ff3131', dekor: 'diagonal', gelap: true, gaya: 'raksasa', viral: true, kategori: ['viral', 'kreator'], deskripsi: 'Huruf memenuhi layar di atas hitam pekat — hook yang tidak bisa dilewatkan begitu saja.' },
  { id: 'scrapbook', name: 'Scrapbook Kertas', bg: '#f3e5cf', bg2: '#e6d0ae', ink: '#33261a', sub: '#6f5a44', accent: '#c73e2e', accent2: '#2563a8', dekor: 'editorial', gelap: false, gaya: 'scrapbook', viral: true, kategori: ['viral', 'estetik', 'kreator'], deskripsi: 'Kertas krem, selotip, coretan, dan foto miring seperti jurnal tempel.' },
  { id: 'sticky-note', name: 'Sticky Note Kuning', bg: '#f7f3e8', bg2: '#ece2cc', ink: '#2b2718', sub: '#6d6450', accent: '#ffd83d', accent2: '#d6452c', dekor: 'titik', gelap: false, gaya: 'sticky', viral: true, kategori: ['viral', 'kreator', 'estetik'], deskripsi: 'Satu ide per kertas tempel kuning, ditulis tangan — terasa personal dan gampang disimpan.' },
  { id: 'notes-hp', name: 'Catatan HP', bg: '#f7f7f5', bg2: '#e9e9ec', ink: '#111114', sub: '#68686f', accent: '#0a6cff', accent2: '#e8a317', dekor: 'titik', gelap: false, gaya: 'notes', viral: true, kategori: ['viral', 'kreator', 'bisnis'], deskripsi: 'Seperti tangkapan layar aplikasi catatan HP — format "catatan jujur" yang dipercaya orang.' },
  { id: 'chat', name: 'Gelembung Chat', bg: '#dce9dc', bg2: '#c4dccb', ink: '#12211a', sub: '#52655a', accent: '#128c4b', accent2: '#075e54', dekor: 'titik', gelap: false, gaya: 'chat', viral: true, kategori: ['viral', 'kreator'], deskripsi: 'Isi disampaikan sebagai percakapan chat tanya-jawab, enak dibaca sampai habis.' },
  { id: 'polaroid', name: 'Polaroid Malam', bg: '#241a16', bg2: '#3a2920', ink: '#fff7ea', sub: '#d6c2ae', accent: '#f2c879', accent2: '#d96f4e', dekor: 'lingkaran', gelap: true, gaya: 'polaroid', viral: true, kategori: ['viral', 'estetik', 'kreator'], deskripsi: 'Foto berbingkai polaroid di latar gelap hangat, keterangan ditulis tangan.' },
  { id: 'majalah', name: 'Sampul Majalah', bg: '#faf8f4', bg2: '#eee9e1', ink: '#111111', sub: '#5c5852', accent: '#d71920', accent2: '#111111', dekor: 'editorial', gelap: false, serif: true, gaya: 'majalah', viral: true, kategori: ['viral', 'estetik', 'bisnis'], deskripsi: 'Tipografi editorial putih-merah ala majalah, bikin akun terlihat seperti media.' },
  { id: 'data-bukti', name: 'Data & Bukti', bg: '#061527', bg2: '#0a2440', ink: '#eef7ff', sub: '#9fc0dc', accent: '#22d3ee', accent2: '#facc15', dekor: 'garis', gelap: true, gaya: 'data', viral: true, kategori: ['viral', 'bisnis'], deskripsi: 'Navy gelap dengan chart batang cyan-kuning untuk angka yang jadi bukti.' },
  { id: 'sebelum-sesudah', name: 'Belah Sebelum–Sesudah', bg: '#ece7dd', bg2: '#18241e', ink: '#171717', sub: '#5e5a52', accent: '#c0392b', accent2: '#159947', dekor: 'diagonal', gelap: false, gaya: 'belah', viral: true, kategori: ['viral', 'bisnis', 'kreator'], deskripsi: 'Layar dibelah dua nada: kiri kondisi lama, kanan hasil sesudahnya.' },
  { id: 'breaking-news', name: 'Breaking News', bg: '#ffffff', bg2: '#f1f1f1', ink: '#111111', sub: '#555555', accent: '#d60000', accent2: '#111111', dekor: 'garis', gelap: false, gaya: 'berita', viral: true, kategori: ['viral', 'kreator', 'bisnis'], deskripsi: 'Spanduk merah berita terkini untuk update dan kabar yang harus cepat dibaca.' },
  { id: 'checklist', name: 'Checklist Kertas', bg: '#fbf8ef', bg2: '#eef3e4', ink: '#1d2a1d', sub: '#5f6d5f', accent: '#16834a', accent2: '#e8a317', dekor: 'garis', gelap: false, gaya: 'checklist', viral: true, kategori: ['viral', 'bisnis', 'kreator'], deskripsi: 'Daftar centang di kertas bergaris — format yang paling sering disimpan orang.' },
  { id: 'meme', name: 'Meme Hitam', bg: '#000000', bg2: '#141414', ink: '#ffffff', sub: '#d0d0d0', accent: '#ffd60a', accent2: '#ff4d4d', dekor: 'diagonal', gelap: true, gaya: 'meme', viral: true, kategori: ['viral', 'kreator'], deskripsi: 'Teks atas-bawah huruf tebal di atas hitam, siap diisi foto meme kamu.' },
];
export const templateById = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];

export const KATEGORI_GAYA = [
  { id: 'semua', label: 'Semua' },
  { id: 'viral', label: '🔥 Viral 2026' },
  { id: 'bisnis', label: 'Bisnis' },
  { id: 'kreator', label: 'Kreator' },
  { id: 'estetik', label: 'Estetik' },
];

export function templatesByCategory(id) {
  if (!id || id === 'semua') return [...TEMPLATES];
  return TEMPLATES.filter((t) => (t.kategori || []).includes(id));
}

export const FONTS = [
  { id: 'Poppins', label: 'Poppins (modern, aman)' },
  { id: 'Montserrat', label: 'Montserrat (bold kreator)' },
  { id: 'Space Grotesk', label: 'Space Grotesk (teknologi)' },
  { id: 'Playfair Display', label: 'Playfair Display (editorial mewah)' },
  { id: 'Caveat', label: 'Caveat (tulisan tangan, scrapbook & sticky)' },
  { id: 'Permanent Marker', label: 'Permanent Marker (spidol & meme)' },
  { id: 'Lora', label: 'Lora (serif editorial, majalah)' },
];

export const TUJUAN = ['Edukasi', 'Jualan', 'Personal branding', 'Affiliate', 'Lead magnet'];
export const PLATFORM = ['Instagram', 'TikTok', 'Threads', 'LinkedIn'];
export const CTA_PILIHAN = ['Simpan postingan ini', 'Follow untuk lanjutan', 'Komen kata kunci', 'Klik link di bio', 'DM untuk info'];
export const NADA = ['Santai dan akrab', 'Tegas dan nendang', 'Profesional', 'Lucu ringan', 'Hangat dan memotivasi'];

// 17 format carousel. Format menentukan STRUKTUR isi (bukan cuma tampilan):
// "arahan" masuk ke prompt AI, kerangka lokal mengikuti pola yang sama, dan
// "slideSaran" dipakai jumlah otomatis. Tujuan utama jujur disebut supaya
// pengguna memilih berdasarkan hasil yang dicari, bukan nama yang keren.
export const FORMATS = [
  {
    id: 'otomatis', name: 'Otomatis', tujuanUtama: 'Simpanan', slideSaran: [8, 10],
    deskripsi: 'Struktur umum yang aman: hook, masalah, poin-poin konkret, ringkasan, CTA.',
    arahan: 'Pakai struktur umum paling cocok untuk topik dan tujuan brief: cover satu janji besar, slide 2 menguatkan hook, lalu satu ide konkret per slide isi dengan contoh atau langkah nyata. Tutup dengan ringkasan 3 hal terpenting dan satu CTA saja.',
    gayaCocok: ['teks-raksasa', 'terang-bersih', 'gradasi-ungu'],
  },
  {
    id: 'framework', name: 'Framework / Sistem', tujuanUtama: 'Simpanan', slideSaran: [8, 10],
    deskripsi: 'Sistem bernama dengan tahap-tahap jelas — orang menyimpannya sebagai peta kerja.',
    arahan: 'Beri sistemnya nama pendek yang gampang diingat dan sebut jumlah tahapnya di cover. Satu slide = satu tahap: nama tahap, tujuannya satu kalimat, aksi konkretnya, dan tanda tahap itu selesai. Slide ringkasan menampilkan seluruh sistem dalam satu daftar utuh supaya layak di-screenshot.',
    gayaCocok: ['terang-bersih', 'data-bukti', 'teks-raksasa'],
  },
  {
    id: 'checklist', name: 'Checklist Simpan Ini', tujuanUtama: 'Simpanan', slideSaran: [8, 10],
    deskripsi: 'Daftar centang yang dipakai ulang tiap kali — alasan menyimpan paling kuat.',
    arahan: 'Susun checklist yang benar-benar dipakai berulang, bukan daftar tips: tiap slide isi satu kelompok berisi 3-4 baris diawali ☐, tiap baris aksi yang bisa dicentang (kata kerja + objek jelas). Urutkan sesuai urutan mengerjakannya di dunia nyata. Cover menjanjikan momen pakainya, misalnya sebelum posting atau sebelum buka toko.',
    gayaCocok: ['checklist', 'notes-hp', 'sticky-note'],
  },
  {
    id: 'kesalahan', name: 'Kesalahan Umum', tujuanUtama: 'Simpanan', slideSaran: [8, 10],
    deskripsi: 'Kesalahan yang diam-diam dilakukan penonton, plus gantinya yang benar.',
    arahan: 'Tiap slide isi satu kesalahan spesifik yang benar-benar dilakukan target penonton: sebut kesalahannya sebagai judul, jelaskan ruginya dalam satu kalimat, lalu beri gantinya yang konkret dan bisa dilakukan hari ini. Simpan kesalahan paling tidak disadari untuk slide isi terakhir dan singgung itu di cover. Nada menolong, bukan menghakimi.',
    gayaCocok: ['teks-raksasa', 'hitam-kuning', 'sticky-note'],
  },
  {
    id: 'mitos', name: 'Mitos vs Fakta', tujuanUtama: 'Komentar', slideSaran: [7, 9],
    deskripsi: 'Membantah kepercayaan umum satu per satu — memancing orang ikut berpendapat.',
    arahan: 'Tiap slide isi satu mitos yang sungguhan dipercaya di niche ini, ditulis dengan pola "Mitos: ..." lalu "Faktanya: ..." beserta alasan singkatnya. Jangan mengarang statistik untuk membantah mitos; pakai logika, mekanisme, atau fakta dari brief saja. Akhiri dengan mitos paling kontroversial supaya komentar ramai.',
    gayaCocok: ['sebelum-sesudah', 'teks-raksasa', 'breaking-news'],
  },
  {
    id: 'tutorial', name: 'Tutorial Langkah', tujuanUtama: 'Simpanan', slideSaran: [8, 10],
    deskripsi: 'Satu hasil jelas, langkah berurutan yang bisa diikuti sambil menggeser.',
    arahan: 'Cover menjanjikan satu hasil akhir yang jelas dan untuk siapa. Tiap slide isi satu langkah berurutan: aksi persisnya (tombol, takaran, atau kalimatnya), lalu "selesai kalau..." sebagai tanda berhasil. Jangan melompat langkah dan jangan menggabungkan dua aksi besar dalam satu slide; slide ringkasan adalah daftar langkah versi satu baris.',
    gayaCocok: ['notes-hp', 'terang-bersih', 'checklist'],
  },
  {
    id: 'resource', name: 'Resource List', tujuanUtama: 'Simpanan', slideSaran: [8, 10],
    deskripsi: 'Kumpulan tools, situs, atau bahan pilihan — disimpan untuk dibuka lagi nanti.',
    arahan: 'Tiap slide isi satu resource: namanya, buat apa dalam satu kalimat, kapan memakainya, dan satu catatan jujur (gratis/berbayar atau kekurangannya) hanya bila kamu yakin. Sebut hanya resource nyata yang kamu yakini ada dan jangan mengarang harga atau fitur; bila ragu, tulis jenis resource-nya dan tandai untuk dicek pengguna. Urutkan dari yang paling sering dipakai.',
    gayaCocok: ['notes-hp', 'scrapbook', 'checklist'],
  },
  {
    id: 'sebelum-sesudah', name: 'Sebelum vs Sesudah', tujuanUtama: 'Bagikan', slideSaran: [6, 8],
    deskripsi: 'Transformasi yang terlihat bedanya — format yang paling gampang dibagikan.',
    arahan: 'Tiap slide isi membandingkan satu hal yang sama dalam dua kondisi, dan isi WAJIB berformat persis "SEBELUM: ..." di baris pertama lalu "SESUDAH: ..." di baris berikutnya. Bedanya harus konkret dan terukur dari fakta brief, bukan kata sifat; jangan mengarang angka hasil. Satu slide isi khusus menjelaskan apa yang diubah di antara keduanya, karena itu yang dicari pembaca.',
    gayaCocok: ['sebelum-sesudah', 'polaroid', 'data-bukti'],
  },
  {
    id: 'data', name: 'Data & Bukti', tujuanUtama: 'Bagikan', slideSaran: [7, 9],
    deskripsi: 'Angka pengguna sendiri jadi chart dan cerita — bukti, bukan klaim.',
    arahan: 'Bangun carousel di sekeliling angka dari fakta brief: slide chart utama memakai field "data" (satu baris per batang, format "Label: 40", maks 6 batang), lalu slide yang menjelaskan arti angkanya, sumber dan batasnya, dan keputusan yang diambil karenanya. DILARANG mengarang atau membulatkan naik data chart; bila brief tidak memuat angka, kosongkan field data dan tulis slide sebagai kerangka berlabel contoh yang harus diganti data pengguna. Sebut periode dan sumber angka supaya bisa dipercaya.',
    gayaCocok: ['data-bukti', 'majalah', 'terang-bersih'],
  },
  {
    id: 'hot-take', name: 'Hot Take', tujuanUtama: 'Komentar', slideSaran: [5, 7],
    deskripsi: 'Satu pendapat berani yang dipertahankan singkat — bahan bakar komentar.',
    arahan: 'Cover adalah pendapatnya sendiri, tegas dan tanpa pagar "menurut saya mungkin". Slide isi memberi alasan satu per satu dari pengalaman atau logika, lalu satu slide mengakui sisi lain yang benar supaya pendapatnya terasa dewasa, bukan asal bunyi. CTA mengajak orang menyatakan setuju atau tidak beserta alasannya.',
    gayaCocok: ['teks-raksasa', 'chat', 'notes-hp'],
  },
  {
    id: 'cerita-gagal', name: 'Cerita Gagal', tujuanUtama: 'Komentar', slideSaran: [8, 10],
    deskripsi: 'Kegagalan nyata diceritakan berurutan sampai pelajarannya — membangun kepercayaan.',
    arahan: 'Ceritakan berurutan seperti adegan: awal yang kelihatan baik, tanda yang diabaikan, titik jatuhnya, yang akhirnya diubah, lalu pelajarannya. Detail kecil yang spesifik membuat cerita dipercaya, tapi JANGAN mengarang pengalaman, angka kerugian, atau hasil akhir; bila brief tidak memuat detail ceritanya, tulis kerangkanya dengan tanda [isi ceritamu] di bagian yang hanya pengguna yang tahu. Pelajaran di akhir harus bisa dipakai pembaca, bukan sekadar motivasi.',
    gayaCocok: ['polaroid', 'scrapbook', 'chat'],
  },
  {
    id: 'meme', name: 'Meme Relatable', tujuanUtama: 'Bagikan', slideSaran: [5, 7],
    deskripsi: 'Situasi niche yang semua orang alami — dibagikan ke teman yang "ini kamu banget".',
    arahan: 'Tiap slide isi satu meme mandiri: judul adalah teks atas (situasinya, maks 8 kata) dan isi adalah teks bawah (punchline-nya, maks 12 kata), tanpa penjelasan tambahan. Situasinya harus spesifik niche ini sampai pembaca merasa ketahuan, bukan lelucon umum. promptGambar menggambarkan ekspresi atau adegan meme-nya tanpa teks di gambar.',
    gayaCocok: ['meme', 'chat', 'teks-raksasa'],
  },
  {
    id: 'berita', name: 'Berita / Update', tujuanUtama: 'Bagikan', slideSaran: [6, 8],
    deskripsi: 'Perubahan terbaru dijelaskan cepat: apa, siapa terdampak, harus apa.',
    arahan: 'Cover seperti judul berita: apa yang berubah, tanpa dilebih-lebihkan. Slide isi berurutan menjawab apa yang berubah, siapa yang terdampak, kapan berlaku, dan apa yang perlu dilakukan pembaca, dengan fakta dan pendapat dipisah jelas. Hanya pakai tanggal, angka, dan kutipan dari brief; bila sumber resminya tidak diberikan, tulis [cek sumber resmi] daripada mengarangnya.',
    gayaCocok: ['breaking-news', 'majalah', 'data-bukti'],
  },
  {
    id: 'kuis', name: 'Kuis', tujuanUtama: 'Komentar', slideSaran: [7, 9],
    deskripsi: 'Pertanyaan dan jawaban bergantian — orang menggeser untuk mengecek skornya.',
    arahan: 'Slide isi bergantian ketat: satu slide pertanyaan dengan 3 pilihan (A, B, C) dan ajakan menjawab dalam hati, slide berikutnya jawabannya plus penjelasan satu-dua kalimat. Pertanyaan menguji hal yang sungguhan sering salah di niche ini, bukan hafalan sepele. Slide ringkasan berisi arti skor dan ajakan menulis skor di komentar.',
    gayaCocok: ['sticky-note', 'teks-raksasa', 'kuning-bold'],
  },
  {
    id: 'yes-but', name: 'Yes, But...', tujuanUtama: 'Komentar', slideSaran: [7, 9],
    deskripsi: 'Mengakui yang kelihatan enak, lalu membuka sisi yang tidak diceritakan orang.',
    arahan: 'Tiap slide isi satu pasangan dengan pola persis "Yes: ..." (sisi enaknya, jujur diakui) lalu "But: ..." (harga atau sisi gelapnya yang jarang diceritakan). Keduanya harus sama-sama benar supaya formatnya terasa adil, bukan menjatuhkan. Pasangan paling mengejutkan disimpan untuk slide isi terakhir.',
    gayaCocok: ['chat', 'scrapbook', 'sticky-note'],
  },
  {
    id: 'twist', name: 'Swipe for the Twist', tujuanUtama: 'Bagikan', slideSaran: [7, 9],
    deskripsi: 'Setup yang kelihatan biasa, petunjuk kecil, lalu belokan di dekat akhir.',
    arahan: 'Bangun satu cerita atau argumen yang arahnya kelihatan jelas, tanam petunjuk kecil yang adil di slide-slide awal, lalu balikkan maknanya di slide isi terakhir sebagai twist. Twist harus mengubah cara membaca slide sebelumnya, bukan sekadar info baru, dan tidak boleh menipu: semua petunjuknya sudah ada. Slide ringkasan menarik pelajarannya dalam satu kalimat yang layak dibagikan.',
    gayaCocok: ['teks-raksasa', 'polaroid', 'chat'],
  },
  {
    id: 'jualan', name: 'Jualan Problem–Solve', tujuanUtama: 'Klik', slideSaran: [7, 8],
    deskripsi: 'Masalah yang dirasakan, kenapa cara lama mentok, lalu produk sebagai jawabannya.',
    arahan: 'Urutan wajib: masalah yang dirasakan penonton dengan kata-kata mereka sendiri, kenapa cara lama mentok, solusinya, cara kerjanya dalam langkah singkat, apa saja yang didapat, lalu harga dan cara mulai. Harga, bonus, garansi, dan bukti HANYA dari fakta brief; yang tidak diberikan jangan dikarang, cukup lewati. Satu CTA klik atau chat saja di akhir, tanpa tekanan palsu seperti stok atau tenggat karangan.',
    gayaCocok: ['sebelum-sesudah', 'data-bukti', 'hijau-bisnis', 'terang-bersih'],
  },
];
export const formatById = (id) => FORMATS.find((f) => f.id === id) || FORMATS[0];

/** Id template yang paling cocok untuk brief ini, urut dari yang teratas. */
export function recommendedTemplates(brief) {
  const format = formatById(brief?.format);
  if (format.id !== 'otomatis') return [...format.gayaCocok];
  return {
    Edukasi: ['notes-hp', 'checklist', 'terang-bersih'],
    Jualan: ['sebelum-sesudah', 'data-bukti', 'hijau-bisnis'],
    'Personal branding': ['polaroid', 'majalah', 'scrapbook'],
    Affiliate: ['sticky-note', 'sebelum-sesudah', 'kuning-bold'],
    'Lead magnet': ['checklist', 'data-bukti', 'terang-bersih'],
  }[brief?.tujuan] || [...format.gayaCocok];
}

export function defaultBrief() {
  return {
    topik: '', niche: '', penonton: '', tujuan: 'Edukasi', nada: NADA[0],
    platform: 'Instagram', jumlah: 'otomatis', cta: CTA_PILIHAN[0],
    kataKunci: '', produk: '', fakta: '', hindari: '',
    format: 'otomatis', loop: 'ya', konsepId: '',
  };
}

export function defaultBrand() {
  return { handle: '@usernamekamu', nama: '', font: 'Poppins', warnaUtama: '', warnaAksen: '', warnaLatar: '' };
}

let uidCounter = 0;
export function uid() {
  uidCounter += 1;
  return `id-${Date.now().toString(36)}-${uidCounter}-${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export function jumlahSlide(brief) {
  const n = Number(brief?.jumlah);
  if (Number.isFinite(n) && n >= 5 && n <= 12) return Math.round(n);
  // Otomatis + format spesifik: titik tengah saran formatnya (hot take dan
  // meme memang harus pendek, checklist butuh ruang).
  const format = formatById(brief?.format);
  if (format.id !== 'otomatis') {
    const [min, max] = format.slideSaran;
    return Math.max(5, Math.min(12, Math.round((min + max) / 2)));
  }
  // Otomatis tanpa format: edukasi butuh ruang, jualan harus cepat sampai CTA.
  return { Edukasi: 9, Jualan: 7, 'Personal branding': 8, Affiliate: 7, 'Lead magnet': 8 }[brief?.tujuan] || 8;
}

/** Struktur slide: cover, (masalah), isi satu ide per slide, ringkasan, CTA. */
export function planStructure(count) {
  const n = Math.max(5, Math.min(12, Math.round(count) || 8));
  const roles = ['cover'];
  if (n >= 7) roles.push('masalah');
  const isi = n - roles.length - 2;
  for (let i = 0; i < isi; i++) roles.push('isi');
  roles.push('ringkasan', 'cta');
  return roles;
}

export const ROLE_LABEL = { cover: 'Cover / Hook', masalah: 'Masalah', isi: 'Isi', ringkasan: 'Ringkasan', cta: 'CTA Penutup' };

export function newSlide(role = 'isi', patch = {}) {
  return {
    id: uid(), role, eyebrow: '', judul: '', isi: '', ikon: '',
    visual: '', promptGambar: '', layout: 'standar', image: '',
    // Data chart opsional, satu batang per baris: "Label: 40".
    data: '',
    ...patch,
  };
}

const judulTopik = (brief) => String(brief.topik || 'topik kamu').trim();

// ---------------------------------------------------------- kerangka lokal
// Satu pola per format, dipakai kerangka tanpa AI. Semua teks di sini adalah
// kerangka berlabel jelas untuk diedit — tidak ada statistik, harga, atau
// cerita yang dikarang seolah nyata; yang hanya pengguna yang tahu ditulis
// sebagai instruksi atau tanda [isi ...].

function coverKerangka(format, brief, total) {
  const t = judulTopik(brief);
  const visual = 'Subjek utama besar di tengah, ekspresi/kontras kuat, ruang kosong di atas untuk judul';
  const peta = {
    framework: { eyebrow: 'Framework', judul: `Sistem ${t} dalam ${total} tahap`, isi: 'Bukan tips acak — urutan kerja yang bisa diulang tiap kali. Simpan dulu, pakai berkali-kali.', ikon: '🧭' },
    checklist: { eyebrow: 'Checklist — simpan ini', judul: `Checklist ${t} sebelum mulai`, isi: 'Centang satu-satu tiap kali. Yang sering kelewat ada di tengah.', ikon: '☑️' },
    kesalahan: { eyebrow: 'Kesalahan umum', judul: `${total} kesalahan ${t} yang diam-diam merugikan`, isi: 'Yang terakhir paling jarang disadari. Cek kamu kena yang mana.', ikon: '🚫' },
    mitos: { eyebrow: 'Mitos vs fakta', judul: `Mitos ${t} yang masih dipercaya`, isi: 'Beberapa di antaranya mungkin kamu pegang sampai hari ini.', ikon: '🕵️' },
    tutorial: { eyebrow: 'Tutorial langkah', judul: `Cara ${t}, langkah demi langkah`, isi: 'Ikuti sambil menggeser. Tidak ada langkah yang dilompat.', ikon: '🛠️' },
    resource: { eyebrow: 'Resource list', judul: `${total} resource untuk ${t}`, isi: 'Yang benar-benar dipakai, bukan daftar panjang yang tidak dibuka lagi.', ikon: '🧰' },
    'sebelum-sesudah': { eyebrow: 'Sebelum vs sesudah', judul: `${t}: sebelum dan sesudahnya`, isi: 'Bedanya kelihatan. Yang diubah di tengah-tengahnya saya bongkar juga.', ikon: '🔁' },
    data: { eyebrow: 'Data & bukti', judul: `Data ${t} yang perlu kamu lihat`, isi: 'Angkanya dulu, kesimpulannya belakangan. Sumbernya saya sebut di dalam.', ikon: '📊' },
    'hot-take': { eyebrow: 'Hot take', judul: `Pendapat tidak populer soal ${t}`, isi: 'Tulis pendapatmu yang sebenarnya di judul ini — tegas, tanpa pagar.', ikon: '🌶️' },
    'cerita-gagal': { eyebrow: 'Cerita jujur', judul: `Saya gagal di ${t}. Ini ceritanya`, isi: 'Bukan cerita sukses yang dirapikan. Yang jatuh beneran, plus pelajarannya.', ikon: '🧳' },
    meme: { eyebrow: 'Ini kita semua', judul: `POV: lagi urusan ${t}`, isi: 'Geser. Minimal satu di antaranya kamu banget.', ikon: '😂' },
    berita: { eyebrow: 'Update terbaru', judul: `Update penting: ${t}`, isi: 'Apa yang berubah, siapa yang kena, dan kamu harus apa. Singkat saja.', ikon: '📰' },
    kuis: { eyebrow: 'Kuis cepat', judul: `Seberapa paham kamu soal ${t}?`, isi: 'Jawab dalam hati tiap pertanyaan. Skor jujurmu di slide terakhir.', ikon: '❓' },
    'yes-but': { eyebrow: 'Yes, but...', judul: `${t}? Yes, but...`, isi: 'Sisi enaknya benar. Sisi yang jarang diceritakan juga benar.', ikon: '⚖️' },
    twist: { eyebrow: 'Geser sampai twist-nya', judul: `Awalnya ${t} ini kelihatan biasa`, isi: 'Perhatikan detail kecilnya. Di akhir, semuanya kebaca beda.', ikon: '🌀' },
    jualan: { eyebrow: brief.niche || 'Buat yang lagi mentok', judul: `Masih mentok di ${t}?`, isi: 'Bukan salahmu sepenuhnya — cara lamanya yang memang mentok. Ini jalan keluarnya.', ikon: '🎯' },
  };
  const pilihan = peta[format.id];
  if (pilihan) return { visual, ...pilihan };
  return {
    eyebrow: brief.niche || brief.platform || 'Carousel',
    judul: `${total} Hal tentang ${t} yang Jarang Dibahas`,
    isi: 'Yang terakhir paling sering dilewatkan. Geser sampai habis ya.',
    ikon: '🔥', visual,
  };
}

/**
 * Slide 2 = cover kedua. Instagram sering menampilkan slide 2 duluan ke
 * orang yang melewatkan cover, jadi slide ini harus bisa berdiri sendiri:
 * topiknya disebut lagi, janjinya diulang dengan sudut lain, dan ada
 * jawaban singkatnya — bukan basa-basi "halo, di postingan ini kita akan...".
 */
function coverKeduaKerangka(format, brief, total) {
  const t = judulTopik(brief);
  const peta = {
    checklist: { judul: 'Satu daftar, dipakai berkali-kali', isi: `Ini checklist ${t} versi lengkapnya. Jawaban singkatnya: [tulis 1 hal yang paling sering kelewat]. Sisanya tinggal dicentang.` },
    kesalahan: { judul: 'Yang paling mahal justru yang sepele', isi: `Carousel ini membongkar kesalahan ${t} satu-satu. Yang paling menentukan: [tulis kesalahan terbesarmu dalam 1 kalimat].` },
    mitos: { judul: 'Setengah yang kamu dengar itu mitos', isi: `Kita bedah mitos ${t} satu-satu. Mulai dari yang paling sering diulang orang — mungkin termasuk kamu.` },
    data: { judul: 'Kesimpulannya dulu, angkanya menyusul', isi: `Data ${t} ini menunjukkan [tulis kesimpulan utamamu]. Chart dan sumbernya ada di slide berikutnya — cek sendiri.` },
    'hot-take': { judul: 'Iya, saya serius soal ini', isi: `Pendapatku soal ${t} memang tidak populer. Ini alasannya satu-satu — lalu kamu boleh tidak setuju di komentar.` },
    'cerita-gagal': { judul: 'Mulai dari bagian yang memalukan', isi: `Ini cerita gagal ${t} yang sebenarnya. [Tulis momen jatuhnya dalam 1 kalimat jujur] — sisanya bagaimana sampai ke situ.` },
    meme: { judul: 'Baru bangun, langsung kepikiran ini', isi: `[Teks bawah: punchline paling relatable soal ${t}]` },
    berita: { judul: 'Intinya dalam 10 detik', isi: `Update ${t}: [apa yang berubah, 1 kalimat]. Siapa yang terdampak dan harus apa, ada di slide berikutnya.` },
    kuis: { judul: 'Kuisnya mulai sekarang', isi: `Seberapa paham kamu soal ${t}? Jawab dalam hati sebelum menggeser — jangan ngintip jawabannya.` },
    twist: { judul: 'Kelihatannya jelas. Kelihatannya.', isi: `Cerita ${t} ini arahnya seperti sudah ketebak. Simpan dulu kesimpulanmu sampai slide terakhir.` },
    jualan: { judul: 'Masalahnya bukan di kamu', isi: `Kalau ${t} terasa mentok terus, biasanya caranya yang salah urutan. Ini yang diubah — dan kenapa itu bekerja.` },
    'sebelum-sesudah': { judul: 'Bedanya bukan di bakat', isi: `Sebelum dan sesudah ${t} ini orangnya sama. Yang beda cuma beberapa hal kecil — itu yang kita bedah.` },
    'yes-but': { judul: 'Dua-duanya benar, itu masalahnya', isi: `${t} itu enak dan berat di saat yang sama. Kita akui dua-duanya, satu pasang per slide.` },
  };
  const pilihan = peta[format.id] || {
    judul: 'Intinya dulu, baru detailnya',
    isi: `Carousel ini membongkar ${t} jadi ${total} poin yang bisa langsung dipakai. Jawaban singkatnya: [tulis kesimpulan utamamu dalam 1 kalimat].`,
  };
  return {
    eyebrow: 'Baru lihat dari sini?',
    ikon: '👀',
    visual: 'Subjek yang sama dengan cover dari sudut lain, kontras tetap kuat, ruang kosong untuk teks',
    ...pilihan,
  };
}

// Pilih tahap dari daftar berurutan tanpa mengacak urutannya: slide lebih
// sedikit dari tahapnya -> tahap-tahap awal berurutan dan tahap penutup
// selalu kepakai (berita 3 slide isi: apa, siapa, harus apa); slide lebih
// banyak -> kelebihannya jadi detail tambahan sebelum tahap penutup.
function pilihTahap(tahap, tambahan, ke, total) {
  if (total === 1) return tahap[0];
  if (total <= tahap.length) return ke === total ? tahap.at(-1) : tahap[ke - 1];
  if (ke < tahap.length) return tahap[ke - 1];
  if (ke === total) return tahap.at(-1);
  return tambahan(ke - tahap.length + 1);
}

function isiKerangka(format, brief, ke, total) {
  const t = judulTopik(brief);
  const visual = `Ilustrasi/foto pendukung poin ${ke}, satu subjek jelas, latar bersih`;
  const ikonIsi = ['✅', '💡', '🎯', '🚀', '🧠', '📌', '⚡', '🏆'][ke - 1] || '✅';
  switch (format.id) {
    case 'framework': return {
      eyebrow: `Tahap ${ke} dari ${total}`, judul: `Tahap ${ke}: beri nama tahapnya`,
      isi: 'Tujuannya: satu kalimat.\n• Aksi konkretnya apa\n• Selesai kalau: tanda yang kelihatan',
      ikon: ikonIsi, visual,
    };
    case 'checklist': return {
      eyebrow: `Checklist ${ke} dari ${total}`, judul: `Bagian ${ke}: yang wajib dicek`,
      isi: '☐ Aksi pertama yang bisa dicentang\n☐ Aksi kedua, kata kerja + objek jelas\n☐ Yang paling sering kelewat di bagian ini',
      ikon: '☑️', visual: 'Checklist kertas di meja, pena di sampingnya, cahaya terang',
    };
    case 'kesalahan': return {
      eyebrow: `Kesalahan ${ke} dari ${total}`, judul: `Kesalahan ${ke}: tulis kesalahannya`,
      isi: 'Kenapa rugi: satu kalimat yang terasa.\nGantinya: satu aksi konkret yang bisa dilakukan hari ini.',
      ikon: '🚫', visual,
    };
    case 'mitos': return {
      eyebrow: `Mitos ${ke} dari ${total}`, judul: `Mitos ${ke}: yang masih dipercaya`,
      isi: 'Mitos: tulis kepercayaan umumnya persis seperti kata orang.\nFaktanya: yang sebenarnya terjadi, plus alasannya singkat.',
      ikon: '🕵️', visual,
    };
    case 'tutorial': return {
      eyebrow: `Langkah ${ke} dari ${total}`, judul: `Langkah ${ke}: satu aksi saja`,
      isi: 'Lakukan: aksi persisnya — tombol, takaran, atau kalimatnya.\nSelesai kalau: tanda berhasil yang bisa dilihat.',
      ikon: ikonIsi, visual,
    };
    case 'resource': return {
      eyebrow: `Resource ${ke} dari ${total}`, judul: `Resource ${ke}: tulis namanya`,
      isi: 'Buat apa: satu kalimat.\n• Kapan memakainya\n• Catatan jujur: gratis/berbayar atau kekurangannya',
      ikon: '🧰', visual,
    };
    case 'sebelum-sesudah': return ke === total && total >= 3 ? {
      eyebrow: 'Yang diubah', judul: 'Yang diubah di tengah-tengahnya',
      isi: 'Bukan sulap. Tulis 2-3 perubahan persisnya:\n• Perubahan pertama\n• Perubahan kedua\n• Berapa lama sampai kelihatan',
      ikon: '🔧', visual,
    } : {
      eyebrow: `Perbandingan ${ke} dari ${total}`, judul: `Perubahan ${ke}: satu hal yang beda`,
      isi: 'SEBELUM: kondisi lamanya, konkret dan jujur.\nSESUDAH: kondisi sekarang, hal yang sama supaya bedanya kelihatan.',
      ikon: '🔁', visual: 'Dua kondisi subjek yang sama, komposisi sejajar supaya bedanya langsung kelihatan',
    };
    case 'data': {
      if (ke === 1) return {
        eyebrow: 'Chart utama', judul: 'Contoh chart — ganti datamu',
        isi: 'Angka di chart ini CONTOH, bukan data nyata. Ganti dengan angkamu sendiri di kolom data slide, satu baris per batang.',
        data: 'Contoh A: 40\nContoh B: 25\nContoh C: 15',
        ikon: '📊', visual: 'Latar gelap bersih, tanpa subjek ramai — chart-nya yang jadi bintang',
      };
      if (ke === total) return {
        eyebrow: 'Keputusannya', judul: 'Jadi, yang diubah apa?',
        isi: 'Data tanpa keputusan cuma hiasan.\n• Satu hal yang dihentikan\n• Satu hal yang digandakan\n• Kapan dicek lagi',
        ikon: '🎯', visual,
      };
      return ke === 2 ? {
        eyebrow: 'Arti angkanya', judul: 'Yang sebenarnya dikatakan data ini',
        isi: 'Tulis bacaan jujurnya: pola apa yang kelihatan, dan apa yang TIDAK bisa disimpulkan dari angka segini.',
        ikon: '🔍', visual,
      } : {
        eyebrow: 'Sumber & batas', judul: 'Dari mana angka ini, sebatas apa',
        isi: 'Sebut sumber dan periodenya: [sumber, tanggal/periode].\nBatasnya: [sampel kecil / akun sendiri / musim tertentu]. Jujur di sini bikin dipercaya.',
        ikon: '🧾', visual,
      };
    }
    case 'hot-take': return ke === total && total >= 3 ? {
      eyebrow: 'Biar adil', judul: 'Yang benar dari sisi sebelah',
      isi: 'Akui bagian yang memang benar dari pendapat lawan. Pendapatmu tetap berdiri, tapi terasa dewasa — bukan asal bunyi.',
      ikon: '⚖️', visual,
    } : {
      eyebrow: `Alasan ${ke} dari ${total}`, judul: `Alasan ${ke}: satu bukti nyata`,
      isi: 'Dari pengalaman atau logika yang bisa dicek pembaca, bukan perasaan. Satu contoh konkret mengalahkan tiga kata sifat.',
      ikon: '🌶️', visual,
    };
    case 'cerita-gagal': return {
      visual: 'Momen cerita yang jujur dan tidak dibuat-buat, cahaya alami',
      ...pilihTahap([
        { eyebrow: 'Babak awal', judul: 'Awalnya kelihatan baik-baik saja', isi: '[Ceritamu: mulai dari mana, harapannya apa]. Detail kecil yang spesifik bikin orang percaya.', ikon: '🌱' },
        { eyebrow: 'Tanda-tandanya', judul: 'Tanda yang saya abaikan', isi: '[Ceritamu: sinyal pertama yang kamu anggap sepele]. Sekarang kelihatan jelas, waktu itu tidak.', ikon: '⚠️' },
        { eyebrow: 'Titik jatuhnya', judul: 'Di sini semuanya jatuh', isi: '[Ceritamu: momen jatuhnya persisnya]. Tulis apa adanya — bagian ini yang membuat orang lanjut menggeser.', ikon: '🧱' },
        { eyebrow: 'Yang diubah', judul: 'Yang akhirnya saya ubah', isi: 'Bukan semuanya sekaligus. [Satu-dua perubahan pertama yang kamu lakukan], lalu lihat apa yang terjadi.', ikon: '🔧' },
        { eyebrow: 'Pelajarannya', judul: 'Kalau mengulang, ini yang beda', isi: '• Pelajaran yang bisa dipakai pembaca hari ini\n• Yang akan kamu cek lebih dulu\n• Yang ternyata tidak sepenting itu', ikon: '🧭' },
      ], (n) => ({ eyebrow: `Di tengah cerita ${n}`, judul: 'Satu adegan lagi yang menentukan', isi: '[Ceritamu: kejadian spesifik berikutnya, satu adegan saja per slide].', ikon: '🎬' }), ke, total),
    };
    case 'meme': return {
      eyebrow: `Meme ${ke} dari ${total}`, judul: `[Teks atas: situasi ${t} yang semua alami]`,
      isi: '[Teks bawah: punchline-nya, maks 12 kata]',
      ikon: '😂', visual: 'Ekspresi atau adegan meme yang jelas terbaca dari jauh, tanpa teks di gambar',
    };
    case 'berita': return {
      visual: 'Foto atau ilustrasi berita yang netral dan jelas, tanpa dramatisasi',
      ...pilihTahap([
        { eyebrow: 'Apa yang berubah', judul: 'Yang berubah, persisnya', isi: 'Faktanya saja: [perubahan resminya apa]. Belum pakai pendapat — itu slide belakangan.', ikon: '📰' },
        { eyebrow: 'Siapa yang kena', judul: 'Siapa yang terdampak', isi: '• Kelompok yang langsung kena\n• Yang tidak berubah apa-apa\n• Yang masih belum jelas', ikon: '👥' },
        { eyebrow: 'Kapan berlaku', judul: 'Kapan mulai berlaku', isi: '[Tanggal resminya, dari sumbernya — jangan ditebak]. Kalau bertahap, tulis tahapannya singkat.', ikon: '🗓️' },
        { eyebrow: 'Artinya buat kamu', judul: 'Artinya buat kamu', isi: 'Ini bagian pendapat/analisismu, sebut sebagai itu. Satu-dua akibat praktis yang paling terasa.', ikon: '🔍' },
        { eyebrow: 'Yang perlu dilakukan', judul: 'Yang perlu kamu lakukan', isi: '☐ Aksi pertama minggu ini\n☐ Yang dicek di sumber resmi: [nama sumbernya]\n☐ Yang tidak perlu panik', ikon: '✅' },
      ], (n) => ({ eyebrow: `Detail ${n}`, judul: 'Detail yang sering salah dibaca', isi: 'Satu detail dari sumber resminya yang banyak disalahartikan, dijelaskan pelan-pelan.', ikon: '📌' }), ke, total),
    };
    case 'kuis': {
      const nomor = Math.ceil(ke / 2);
      return ke % 2 === 1 ? {
        eyebrow: `Pertanyaan ${nomor}`, judul: `Pertanyaan ${nomor}: yang sering salah`,
        isi: 'A. Pilihan pertama\nB. Pilihan kedua\nC. Pilihan ketiga\nJawab dalam hati, baru geser.',
        ikon: '❓', visual: 'Tanda tanya besar atau situasi pertanyaannya, bersih dan terbaca jauh',
      } : {
        eyebrow: `Jawaban ${nomor}`, judul: `Jawabannya: [hurufnya]`,
        isi: 'Kenapa itu yang benar, satu-dua kalimat.\nYang bikin orang salah pilih biasanya: [jebakannya].',
        ikon: '✅', visual,
      };
    }
    case 'yes-but': return {
      eyebrow: `Pasangan ${ke} dari ${total}`, judul: `Yes, but... bagian ${ke}`,
      isi: 'Yes: sisi enaknya, diakui jujur.\nBut: harga atau sisi yang jarang diceritakan orang.',
      ikon: '⚖️', visual,
    };
    case 'twist': return ke === total ? {
      eyebrow: 'Twist-nya', judul: 'Twist-nya: selama ini kebalik',
      isi: '[Belokannya: hal yang mengubah cara membaca slide-slide sebelumnya]. Petunjuknya sudah ada dari awal — sebut yang mana.',
      ikon: '🌀', visual: 'Subjek yang sama dengan slide awal, tapi konteksnya sekarang terbaca beda',
    } : {
      eyebrow: `Bagian ${ke} dari ${total}`, judul: ke === 1 ? 'Kelihatannya sudah jelas' : `Lalu ada detail kecil ini (${ke})`,
      isi: 'Satu adegan atau argumen yang arahnya kelihatan pasti.\nTanam satu petunjuk kecil yang adil — nanti twist-nya terasa pantas, bukan menipu.',
      ikon: '👀', visual,
    };
    case 'jualan': return {
      visual: 'Produk atau hasil kerjanya dalam situasi nyata, bersih dan bisa dipercaya',
      ...pilihTahap([
        { eyebrow: 'Kenapa mentok', judul: 'Kenapa cara lama mentok', isi: 'Bukan kurang usaha. [Akar masalahnya dalam 1-2 kalimat], dan itu sebabnya nambah tenaga tidak menolong.', ikon: '🧱' },
        { eyebrow: 'Solusinya', judul: brief.produk ? `Kenalan: ${brief.produk}` : 'Solusinya: tulis nama produkmu', isi: 'Dibuat untuk masalah persis tadi. Satu kalimat apa ini, satu kalimat buat siapa.', ikon: '🎯' },
        { eyebrow: 'Cara kerjanya', judul: 'Cara kerjanya, singkat saja', isi: '1. Langkah pertama pengguna\n2. Langkah kedua\n3. Hasil yang dia pegang', ikon: '🛠️' },
        { eyebrow: 'Yang kamu dapat', judul: 'Yang kamu dapat persisnya', isi: '• Isi utamanya\n• Bonus atau pendampingnya bila ada\n• Bukti nyata bila punya — yang belum ada, jangan dikarang', ikon: '📦' },
        { eyebrow: 'Harga & mulai', judul: 'Harga dan cara mulainya', isi: '[Harga persis dari datamu] — sekali bayar atau masa aktifnya sebut jelas.\nMulai dari: [link/chat yang sebenarnya]. Tanpa tenggat karangan.', ikon: '🏷️' },
      ], (n) => ({ eyebrow: `Keberatan ${n}`, judul: '"Tapi kalau saya...?"', isi: 'Jawab satu keberatan yang paling sering ditanyakan calon pembeli, jujur termasuk batasnya.', ikon: '💬' }), ke, total),
    };
    default: return {
      eyebrow: `Poin ${ke} dari ${total}`,
      judul: `Langkah ${ke}: tulis satu ide di sini`,
      isi: 'Jelaskan satu ide saja dalam 2–3 kalimat pendek.\n• Contoh nyatanya\n• Angka atau buktinya bila ada',
      ikon: ikonIsi, visual,
    };
  }
}

function ringkasanKerangka(format, total) {
  // Kuis dengan slide isi ganjil: pertanyaan terakhir belum terjawab, jadi
  // ringkasan yang membayarnya sebelum menghitung skor.
  if (format.id === 'kuis' && total % 2 === 1) return {
    eyebrow: 'Jawaban terakhir + skor', judul: 'Jawaban terakhir, lalu skormu',
    isi: 'Jawabannya: [hurufnya] — [alasannya satu kalimat].\nSekarang hitung yang benar dan tulis skormu di komentar, jujur ya.',
    ikon: '🏆', visual: 'Checklist rapi di meja kerja',
  };
  const peta = {
    framework: { eyebrow: 'Sistemnya utuh', judul: 'Satu slide untuk di-screenshot', isi: `Tulis ${total} tahapnya versi satu baris di sini, urut. Slide ini alasan orang menyimpan carousel-nya.`, ikon: '🧭' },
    checklist: { eyebrow: 'Sebelum mulai', judul: 'Simpan, lalu centang dari atas', isi: '• Bagian yang paling sering kelewat\n• Satu hal yang dicek paling dulu\n• Kapan checklist ini dipakai lagi', ikon: '☑️' },
    data: { eyebrow: 'Kesimpulan jujur', judul: 'Yang bisa dan tidak bisa disimpulkan', isi: '• Yang ditunjukkan angkanya\n• Yang belum bisa disimpulkan\n• Keputusan yang diambil karenanya', ikon: '📊' },
    kuis: { eyebrow: 'Skor kamu', judul: 'Berapa yang benar?', isi: 'Semua benar: kamu sudah di atas rata-rata.\nSetengah: normal, jebakannya memang di situ.\nTulis skormu di komentar — jujur ya.', ikon: '🏆' },
    meme: { eyebrow: 'Ngaku saja', judul: 'Yang mana kamu banget?', isi: 'Kirim ke teman yang paling kena slide tadi. Dia tahu dia siapa.', ikon: '😂' },
    berita: { eyebrow: 'Intinya', judul: 'Tiga hal yang perlu diingat', isi: '• Yang berubah\n• Kapan dan buat siapa\n• Satu aksi minggu ini', ikon: '📰' },
    twist: { eyebrow: 'Pelajarannya', judul: 'Satu kalimat untuk dibawa pulang', isi: '[Pelajaran dari twist-nya dalam 1 kalimat yang layak dibagikan].\nSlide awalnya sekarang kebaca beda, kan?', ikon: '🌀' },
    jualan: { eyebrow: 'Ringkasnya', judul: 'Masalahnya jelas, jalannya ada', isi: '• Masalah yang tadi kita bedah\n• Yang berubah kalau pakai ini\n• Langkah pertamanya kecil saja', ikon: '🎯' },
    'hot-take': { eyebrow: 'Posisiku tetap', judul: 'Setuju atau tidak, ini intinya', isi: '[Pendapatmu diulang dalam 1 kalimat paling tajam].\nAlasan terkuatnya satu baris. Sisanya kita ributkan di komentar.', ikon: '🌶️' },
  };
  return {
    visual: 'Checklist rapi di meja kerja',
    ...(peta[format.id] || {
      eyebrow: 'Ringkasannya', judul: 'Kalau cuma ingat 3 hal',
      isi: '• Poin terpenting pertama\n• Poin terpenting kedua\n• Satu aksi kecil untuk hari ini',
      ikon: '🧾',
    }),
  };
}

/** Kerangka lokal tanpa AI — jujur diberi label kerangka, tinggal diedit. */
export function localFramework(brief) {
  const t = judulTopik(brief);
  const format = formatById(brief.format);
  const roles = planStructure(jumlahSlide(brief));
  // Slide 2 selalu cover kedua, apa pun perannya di struktur (masalah pada
  // 7+ slide, isi pada yang lebih pendek) — jadi poin isi yang dihitung dan
  // dinomori adalah slide isi sesudahnya.
  const isiTotal = Math.max(1, roles.filter((r, i) => r === 'isi' && i !== 1).length);
  let isiKe = 0;
  const slides = roles.map((role, i) => {
    if (i === 0) return newSlide('cover', coverKerangka(format, brief, isiTotal));
    if (i === 1) return newSlide(role, coverKeduaKerangka(format, brief, isiTotal));
    if (role === 'isi') {
      isiKe += 1;
      return newSlide(role, isiKerangka(format, brief, isiKe, isiTotal));
    }
    if (role === 'ringkasan') return newSlide(role, ringkasanKerangka(format, isiTotal));
    return newSlide('cta', {
      eyebrow: 'Giliran kamu', judul: brief.cta || 'Simpan postingan ini',
      // Loop pattern: slide terakhir menyinggung janji cover, jadi carousel
      // terasa melingkar dan orang terdorong menggeser balik / menyimpan.
      isi: brief.loop === 'ya'
        ? `${ctaBody(brief)}\n\nBalik ke cover sebentar: janji soal ${t} di awal tadi sekarang sudah ada langkahnya.`
        : ctaBody(brief),
      ikon: '👇', visual: 'Latar bersih warna brand, tanpa subjek ramai',
    });
  });
  slides.forEach((s, i) => { s.promptGambar = imagePromptFor(s, brief, i, slides.length); });
  return {
    slides,
    hooks: localHooks(brief),
    caption: `${t} — versi ringkas yang bisa langsung dipraktikkan.\n\nGeser sampai slide terakhir, lalu ${String(brief.cta || 'simpan postingan ini').toLowerCase()}.\n\nBagian mana yang paling kena di kamu? Tulis di komentar.`,
    hashtag: localHashtags(brief),
    sumber: 'kerangka-lokal',
  };
}

export function ctaBody(brief) {
  const k = brief.kataKunci ? ` "${brief.kataKunci}"` : '';
  return {
    'Simpan postingan ini': 'Simpan sekarang supaya tidak hilang, lalu praktikkan satu poin hari ini juga.',
    'Follow untuk lanjutan': 'Follow akun ini — lanjutan dan contoh nyatanya saya bahas di postingan berikutnya.',
    'Komen kata kunci': `Komen${k || ' kata kuncinya'} di bawah, nanti saya kirim detailnya.`,
    'Klik link di bio': 'Detail lengkapnya ada di link bio. Klik sekarang sebelum lupa.',
    'DM untuk info': `DM saya${k} untuk info lengkapnya — saya balas satu-satu.`,
  }[brief.cta] || 'Simpan postingan ini dan praktikkan satu poin hari ini.';
}

export function localHooks(brief) {
  const t = judulTopik(brief);
  const n = planStructure(jumlahSlide(brief)).filter((r) => r === 'isi').length;
  return [
    { text: `${n} hal tentang ${t} yang jarang dibahas`, skor: 8, alasan: 'Angka + rasa penasaran, janji jelas.' },
    { text: `Berhenti lakukan ini kalau mau ${t} berhasil`, skor: 8, alasan: 'Larangan menghentikan scroll.' },
    { text: `Saya salah soal ${t} selama ini`, skor: 7, alasan: 'Pengakuan jujur, relatable.' },
    { text: `${t} untuk pemula, tanpa ribet`, skor: 7, alasan: 'Sasaran jelas, hambatan rendah.' },
    { text: `Yang terakhir soal ${t} paling penting`, skor: 6, alasan: 'Mendorong geser sampai habis.' },
  ];
}

export function localHashtags(brief) {
  const bersih = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/\s+/g, '');
  const tags = [bersih(brief.niche), bersih(brief.topik).slice(0, 28), 'belajarbareng', 'tipsindonesia', 'kontenkreator', 'carouselinstagram']
    .filter(Boolean);
  return [...new Set(tags)].slice(0, 8).map((t) => `#${t}`).join(' ');
}

/** Prompt gambar AI per slide — konsisten: gaya sama, tanpa teks di gambar. */
export function imagePromptFor(slide, brief, index = 0, total = 1, template) {
  const gaya = template?.gelap ? 'moody premium lighting, dark background' : 'bright clean lighting, minimal background';
  return [
    `Ilustrasi/foto vertikal 4:5 untuk slide ${index + 1} dari ${total} carousel ${brief?.platform || 'Instagram'} tentang "${judulTopik(brief || {})}".`,
    `Adegan: ${slide.visual || slide.judul || 'subjek utama yang relevan'}.`,
    `Gaya konsisten satu seri: ${gaya}, warna aksen sama di semua slide, satu subjek jelas, komposisi dengan ruang kosong di bagian atas/bawah untuk teks.`,
    'PENTING: tanpa tulisan, tanpa huruf, tanpa logo, tanpa watermark di dalam gambar. Kualitas tinggi, tajam, tidak ada tangan/wajah cacat.',
  ].join(' ');
}

// ---------------------------------------------------------------- prompt AI

const SCHEMA = `{
  "hooks": [{"text": "hook cover maks 9 kata", "skor": 8, "alasan": "kenapa hook ini menghentikan scroll, 1 kalimat"}],
  "slides": [{
    "role": "cover|masalah|isi|ringkasan|cta",
    "eyebrow": "label kecil di atas judul, maks 4 kata",
    "judul": "maks 8 kata, besar dan nendang",
    "isi": "2-3 kalimat pendek ATAU 3 poin diawali • , total maks 40 kata",
    "data": "OPSIONAL, hanya bila fakta pengguna memuat angka untuk chart: satu baris per batang, format Label: 40, maks 6 batang. Kosongkan bila tidak ada data pengguna — dilarang mengarang data chart",
    "ikon": "satu emoji",
    "visual": "arahan visual slide ini, 1 kalimat",
    "promptGambar": "prompt gambar AI lengkap untuk slide ini, tanpa teks di gambar"
  }],
  "caption": "caption siap posting dengan baris pertama nendang dan ajakan komen",
  "hashtag": "#tag1 #tag2 (5-10 hashtag relevan)"
}`;

function briefLines(brief) {
  const rows = [
    ['Topik/ide', brief.topik], ['Niche', brief.niche], ['Target penonton', brief.penonton],
    ['Tujuan', brief.tujuan], ['Format carousel', brief.format ? formatById(brief.format).name : ''],
    ['Nada bahasa', brief.nada], ['Platform', brief.platform],
    ['CTA penutup', brief.cta], ['Kata kunci komen/DM', brief.kataKunci],
    ['Produk/jasa', brief.produk],
  ].filter(([, v]) => String(v || '').trim());
  return rows.map(([k, v]) => `- ${k}: ${v}`).join('\n');
}

export function buildCarouselPrompt(brief, hookPilihan = '') {
  const n = jumlahSlide(brief);
  const roles = planStructure(n);
  const format = formatById(brief.format);
  const artiTujuan = {
    Simpanan: 'buat isinya layak disimpan dan dibuka lagi (langkah, daftar, atau sistem yang dipakai berulang)',
    Bagikan: 'buat ada minimal satu slide yang orang ingin kirim ke temannya',
    Komentar: 'buat orang punya alasan nyata untuk ikut berpendapat atau menjawab',
    Klik: 'antar pembaca dari masalah ke satu klik atau chat, tanpa berputar-putar',
  }[format.tujuanUtama];
  const catatanJumlah = n >= 8 && n <= 10
    ? `Jumlah ${n} slide ini ada di rentang 8-10 yang dalam riset postingan publik cenderung bekerja lebih kuat daripada 3-5 slide — isi tiap slide dengan nilai nyata, jangan digelembungkan.`
    : `Riset postingan publik menunjukkan 8-10 slide cenderung lebih kuat daripada 3-5, tapi brief ini ${n} slide persis (format atau pilihan pengguna) — ikuti brief, dan buat tiap slide padat nilai.`;
  return `Kamu adalah strategist carousel ${brief.platform || 'Instagram'} Bahasa Indonesia yang sudah membuktikan banyak postingan disimpan orang. Buatkan SATU carousel lengkap dari brief ini.

BRIEF:
${briefLines(brief)}
- Jumlah slide: ${n} persis, dengan urutan peran: ${roles.join(', ')}.
${hookPilihan ? `- Hook cover yang sudah dipilih pengguna (pakai ini sebagai judul cover, boleh dirapikan sedikit): "${hookPilihan}"` : ''}
${brief.fakta ? `\nFAKTA/POIN WAJIB (satu-satunya sumber harga, angka, dan klaim — JANGAN mengarang di luar ini):\n${brief.fakta}` : '\nTidak ada data harga/angka yang diberikan: JANGAN mengarang harga, statistik, testimoni, atau janji hasil.'}
${brief.hindari ? `\nKATA/KLAIM YANG DIHINDARI: ${brief.hindari}` : ''}

FORMAT: ${format.name} — tujuan utama: ${format.tujuanUtama} (${artiTujuan}).
Arahan struktur format ini, ikuti sungguhan: ${format.arahan}

ATURAN CAROUSEL YANG DISIMPAN ORANG:
1. Cover hanya satu janji besar, maks 9 kata, membuat orang wajib menggeser. Tanpa clickbait yang tidak dibayar isinya.
2. Slide 2 adalah COVER KEDUA: Instagram sering menampilkan slide 2 duluan ke orang yang melewatkan cover, jadi slide 2 harus bisa berdiri sendiri — sebut lagi topiknya, ulangi janjinya dari sudut lain, dan beri jawaban singkat atau nilai pertamanya. Dilarang basa-basi seperti "halo", "di postingan ini kita akan membahas", atau perkenalan.
3. Satu slide = satu ide. Judul maks 8 kata. Isi maks 40 kata (target 30-40), terbaca dalam 2 detik. Kalimat pendek.
4. Slide isi harus konkret: langkah, contoh, kesalahan umum, atau kalimat siap pakai — bukan teori umum.
5. Setiap slide isi menutup dengan alasan kecil untuk menggeser lagi (tanpa menulis "geser" berulang-ulang).
6. ${catatanJumlah}
7. Ringkasan = 3 hal terpenting + satu aksi hari ini. CTA sesuai brief dan HANYA SATU aksi — jangan minta simpan, follow, komen, dan klik sekaligus.${brief.loop === 'ya' ? ' Loop pattern: slide CTA menyinggung lagi janji persis di cover (sebut janjinya, bukan sekadar "seperti di awal"), jadi carousel terasa melingkar dan pembaca terdorong menggeser balik atau menyimpannya.' : ''}
8. Field "data" hanya diisi bila fakta pengguna benar-benar memuat angka untuk chart, satu baris per batang dengan format "Label: 40", maks 6 batang, angka persis dari pengguna. Dilarang mengarang data chart, membulatkan naik, atau mengisi contoh seolah data nyata.
9. Bahasa Indonesia ${String(brief.nada || 'santai').toLowerCase()}, seperti ngobrol dengan ${brief.penonton || 'penontonnya'}. Tanpa bahasa kaku terjemahan.
10. promptGambar tiap slide: satu gaya visual konsisten satu seri, vertikal 4:5, ruang kosong untuk teks, TANPA tulisan/logo/watermark di gambar.
11. Berikan juga 5 pilihan hook berbeda sudut (angka, larangan, pengakuan, rahasia, hasil) dengan skor 1-10 dan alasannya.

KELUARAN: HANYA JSON valid sesuai skema ini, tanpa penjelasan, tanpa pagar markdown:
${SCHEMA}`;
}

export function buildHooksPrompt(brief) {
  return `Kamu adalah penulis hook carousel ${brief.platform || 'Instagram'} Bahasa Indonesia.

BRIEF:
${briefLines(brief)}
${brief.fakta ? `\nFakta yang boleh dipakai (jangan mengarang angka/klaim di luar ini):\n${brief.fakta}` : '\nJangan mengarang harga, statistik, atau janji hasil.'}
${brief.hindari ? `\nHindari: ${brief.hindari}` : ''}

Buat 5 hook cover berbeda sudut: angka, larangan/kesalahan, pengakuan jujur, rahasia yang jarang dibahas, dan hasil konkret. Tiap hook maks 9 kata, menghentikan scroll dalam 1 detik, dan janjinya bisa dibayar isi carousel.

KELUARAN: HANYA JSON valid, tanpa penjelasan, tanpa pagar markdown:
{"hooks": [{"text": "...", "skor": 8, "alasan": "1 kalimat"}]}`;
}

export function buildRewritePrompt(brief, slide, gaya) {
  const arahan = {
    singkat: 'Jauh lebih singkat: judul maks 6 kata, isi maks 25 kata, buang semua kata yang tidak bekerja.',
    nendang: 'Lebih nendang: judul lebih berani dan spesifik, isi lebih konkret dengan contoh/aksi, tetap jujur tanpa mengarang angka.',
    santai: 'Lebih santai dan akrab, seperti ngobrol dengan teman, tanpa kehilangan isinya.',
  }[gaya] || 'Lebih baik dan lebih jelas.';
  return `Tulis ulang SATU slide carousel Bahasa Indonesia ini. ${arahan}

Konteks carousel: ${judulTopik(brief)} • tujuan ${brief.tujuan} • nada ${brief.nada} • peran slide: ${slide.role}.
${brief.fakta ? `Fakta yang boleh dipakai: ${brief.fakta}` : 'Jangan mengarang harga, statistik, atau janji hasil.'}

Slide sekarang:
- Eyebrow: ${slide.eyebrow}
- Judul: ${slide.judul}
- Isi: ${slide.isi}

KELUARAN: HANYA JSON valid, tanpa penjelasan, tanpa pagar markdown:
{"eyebrow": "...", "judul": "maks 8 kata", "isi": "maks 40 kata", "ikon": "satu emoji"}`;
}

// ---------------------------------------------------------------- parser AI

export function extractJson(text) {
  const raw = String(text || '').replace(/```(?:json)?/gi, '').trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  const candidate = raw.slice(start, end + 1);
  try { return JSON.parse(candidate); } catch { /* coba perbaiki ringan */ }
  try {
    return JSON.parse(candidate.replace(/,\s*([}\]])/g, '$1').replace(/[“”]/g, '"').replace(/[‘’]/g, "'"));
  } catch { return null; }
}

const str = (v, max = 2000) => String(v ?? '').trim().slice(0, max);

export function normalizeHooks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((h) => (typeof h === 'string' ? { text: h } : h || {}))
    .filter((h) => str(h.text))
    .slice(0, 8)
    .map((h) => ({
      text: str(h.text, 140),
      skor: Math.max(1, Math.min(10, Number(h.skor) || 7)),
      alasan: str(h.alasan, 220),
    }));
}

// AI kadang mengembalikan data chart sebagai daftar objek, bukan teks
// "Label: 40" per baris seperti skema — terima dua-duanya, simpan sebagai
// teks yang sama dengan yang diedit pengguna di editor.
function normalizeChartText(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((d) => (d && typeof d === 'object' ? `${str(d.label || d.nama, 60)}: ${d.value ?? d.nilai ?? ''}` : str(d, 120)))
      .filter((line) => /:\s*-?[\d.,]+/.test(line))
      .slice(0, 6)
      .join('\n');
  }
  return str(raw, 500);
}

/**
 * Ubah teks hasil AI jadi carousel. Mengembalikan {ok, ...} atau
 * {ok:false, error} dengan cara memperbaikinya — slide lama tidak disentuh.
 */
export function parseAiCarousel(text, brief) {
  const data = extractJson(text);
  if (!data) return { ok: false, error: 'Hasil AI tidak terbaca sebagai JSON. Minta AI-nya: "Ulangi jawabanmu HANYA JSON valid sesuai skema, tanpa penjelasan", lalu tempel lagi di sini. Slide kamu yang sekarang tidak berubah.' };
  const rawSlides = Array.isArray(data.slides) ? data.slides : Array.isArray(data.slide) ? data.slide : null;
  if (!rawSlides || rawSlides.length < 3) return { ok: false, error: 'JSON terbaca, tapi daftar slide-nya tidak ada/kurang dari 3. Minta AI mengulang dengan kunci "slides" berisi semua slide, lalu tempel lagi. Slide kamu yang sekarang tidak berubah.' };
  const roles = planStructure(Math.max(5, Math.min(12, rawSlides.length)));
  const slides = rawSlides.slice(0, 12).map((s, i) => {
    const role = ['cover', 'masalah', 'isi', 'ringkasan', 'cta'].includes(s?.role) ? s.role : (roles[i] || 'isi');
    const slide = newSlide(i === 0 ? 'cover' : i === rawSlides.length - 1 ? 'cta' : role, {
      eyebrow: str(s?.eyebrow, 60), judul: str(s?.judul || s?.title, 160),
      isi: str(s?.isi || s?.body || s?.teks, 900), ikon: str(s?.ikon || s?.emoji, 8),
      visual: str(s?.visual, 300), promptGambar: str(s?.promptGambar || s?.prompt_gambar, 1200),
      data: normalizeChartText(s?.data),
    });
    if (!slide.judul) slide.judul = `Slide ${i + 1}`;
    if (!slide.promptGambar) slide.promptGambar = imagePromptFor(slide, brief, i, rawSlides.length);
    return slide;
  });
  return {
    ok: true, slides,
    hooks: normalizeHooks(data.hooks),
    caption: str(data.caption, 3000),
    hashtag: str(data.hashtag || data.hashtags, 600),
    sumber: 'ai',
  };
}

export function parseHooks(text) {
  const data = extractJson(text);
  const hooks = normalizeHooks(data?.hooks);
  return hooks.length ? { ok: true, hooks } : { ok: false, error: 'Daftar hook tidak terbaca. Minta AI menjawab HANYA JSON {"hooks":[...]}, lalu coba lagi.' };
}

export function parseSlideRewrite(text) {
  const data = extractJson(text);
  if (!data || !str(data.judul || data.title)) return { ok: false, error: 'Hasil tulis ulang tidak terbaca. Slide tidak diubah — coba sekali lagi.' };
  return {
    ok: true,
    patch: {
      eyebrow: str(data.eyebrow, 60), judul: str(data.judul || data.title, 160),
      isi: str(data.isi || data.body, 900), ...(str(data.ikon, 8) ? { ikon: str(data.ikon, 8) } : {}),
    },
  };
}

// ---------------------------------------------------------------- kualitas teks

/** Indikator "terbaca 2 detik" per slide. */
export function textWarning(slide) {
  const judulKata = str(slide.judul).split(/\s+/).filter(Boolean).length;
  const isiKata = str(slide.isi).split(/\s+/).filter(Boolean).length;
  const masalah = [];
  if (judulKata > 10) masalah.push(`judul ${judulKata} kata (target ≤8)`);
  if (isiKata > 40) masalah.push(`isi ${isiKata} kata (target ≤40, idealnya 30-40)`);
  if (!str(slide.judul)) masalah.push('judul masih kosong');
  return masalah.length
    ? { ok: false, pesan: `Kepanjangan untuk dibaca 2 detik: ${masalah.join(', ')}. Font akan dikecilkan otomatis, tapi lebih bagus dipendekkan — pakai tombol "Lebih singkat".` }
    : { ok: true, pesan: `Pas: judul ${judulKata} kata, isi ${isiKata} kata. Terbaca sekali lirik.` };
}

// ------------------------------------------------- chart, riset, dan skor

/**
 * Baca data chart dari teks bebas pengguna, satu batang per baris.
 * Tahan "Label: 40", "Label = 40%", "Label 40", desimal koma ("6,90"),
 * dan ribuan titik ("1.250"). Maks 6 batang, nilai negatif dibuang.
 */
export function parseChartData(text) {
  const angka = (raw) => {
    let s = String(raw || '').trim();
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return Number(s);
  };
  const hasil = [];
  for (const barisMentah of String(text || '').split(/\r?\n/)) {
    const baris = barisMentah.replace(/^[\s•*☐☑-]+/, '').trim();
    if (!baris) continue;
    let label = '';
    let nilaiMentah = '';
    const berpisah = baris.match(/^(.+)\s*[:=]\s*([^:=]+)$/);
    const nilaiBerpisah = berpisah?.[2].trim().match(/^(-?[\d.,]+)\s*%?/);
    if (berpisah && nilaiBerpisah) {
      [, label] = berpisah;
      nilaiMentah = nilaiBerpisah[1];
    } else {
      const ekor = baris.match(/^(.+?)\s+(-?[\d.,]+)\s*(%|[a-zA-Z]+)?$/);
      if (!ekor) continue;
      [, label, nilaiMentah] = ekor;
    }
    const value = angka(nilaiMentah);
    label = label.replace(/[\s:=–—-]+$/, '').trim();
    if (!label || !Number.isFinite(value) || value < 0) continue;
    hasil.push({ label, value });
    if (hasil.length === 6) break;
  }
  return hasil;
}

// Angka riset yang jadi dasar fitur v1.1 — ditulis apa adanya beserta
// batasnya, supaya tidak berubah jadi janji hasil di layar pengguna.
export const RISET_VIRAL = {
  sumber: [
    'Buffer (2026) — 52 juta postingan',
    'Socialinsider (2026) — 31-35 juta postingan',
  ],
  poin: [
    'Buffer (2026, 52 juta postingan): carousel median engagement 6,90%, sekitar 109% lebih tinggi per orang yang dijangkau dibanding Reels — tapi Reels jangkauannya lebih luas, jadi dua-duanya punya tugas beda.',
    'Socialinsider (2026, 31-35 juta postingan): carousel engagement-nya tertinggi dan paling banyak disimpan dibanding format lain.',
    'Socialinsider (2026): carousel mixed-format (gambar + klip video) engagement 2,33% vs gambar saja 1,80%.',
    'Slide 2 adalah cover kedua: Instagram sering menampilkannya duluan ke orang yang melewatkan cover, jadi slide 2 harus bisa berdiri sendiri, bukan basa-basi.',
    '8-10 slide cenderung bekerja lebih kuat daripada 3-5 slide.',
    'Maks 30-40 kata per slide supaya terbaca sekali lirik.',
    'Batasnya: ini studi postingan publik dalam jumlah besar, bukan jaminan hasil untuk akun kamu — niche, audiens, dan konsistensi posting tetap menentukan.',
  ],
  batas: 'Studi postingan publik, bukan jaminan hasil untuk akun pengguna.',
};

const jumlahKata = (s) => str(s).split(/\s+/).filter(Boolean).length;
const KATA_KUAT = /\b(kesalahan|berhenti|jangan|rahasia|cara|kenapa|sebelum|tanpa|ternyata|salah|gagal|wajib|stop|mitos|checklist|langkah|gratis|persis|sebenarnya|diam-diam|mentok|twist)\b/i;
const BASA_BASI = /^(halo|hai|hei|selamat datang|assalamualaikum|perkenalkan)\b|di postingan ini|kali ini kita akan|mari kita (bahas|mulai|simak)|kenalan dulu|sebelum mulai,? (follow|jangan lupa)/i;
const AKSI_CTA = [
  /\bsimpan\b/i, /\b(follow|ikuti)\b/i, /\b(komen|komentar)\b/i,
  /\b(klik|link di bio|link bio)\b/i, /\b(dm|chat|whatsapp)\b/i,
  /\b(bagikan|share|kirim ke teman)\b/i, /\b(daftar|beli|order|checkout)\b/i,
];
const KATA_UMUM = new Set('yang dan di ke dari untuk dengan ini itu kamu saya kita orang hal cara tentang jadi sudah akan tidak bisa ada saja juga atau tapi karena kalau saat lagi lebih paling semua satu dua tiga dalam pada nya pun lah kah ya'.split(' '));
const kataPenting = (s) => new Set(
  str(s).toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/)
    .filter((w) => w.length >= 4 && !KATA_UMUM.has(w)),
);

/**
 * Skor carousel 0-100 dari hal yang bisa dicek mesin: hook, cover kedua,
 * kepadatan teks, jumlah slide, satu CTA, konsistensi + loop. Ini
 * PERKIRAAN kerapian struktur, bukan ramalan performa — isi yang bagus
 * di niche yang tepat tetap tidak terbaca dari sini.
 */
export function carouselScore(project) {
  const slides = project?.slides || [];
  const format = formatById(project?.brief?.format);
  const definisi = [
    ['Hook cover', 20], ['Cover kedua (slide 2)', 15], ['Kepadatan teks', 20],
    ['Jumlah slide', 15], ['CTA satu aksi', 15], ['Konsistensi & loop', 15],
  ];
  if (!slides.length) {
    return {
      total: 0, label: 'Belum ada slide',
      items: definisi.map(([nama, maks]) => ({ nama, skor: 0, maks, pesan: 'Belum ada slide untuk dinilai.' })),
      saran: ['Buat kerangka atau generate carousel-nya dulu, baru skornya berarti.'],
      catatan: 'Skor perkiraan kerapian struktur, bukan jaminan performa.',
    };
  }
  const [cover, kedua] = slides;
  const terakhir = slides.at(-1);
  const items = [];
  const saran = [];
  const nilai = (nama, maks, skor, pesan, saranItem) => {
    const bersih = Math.max(0, Math.min(maks, Math.round(skor)));
    items.push({ nama, skor: bersih, maks, pesan });
    if (saranItem && bersih < maks * 0.75) saran.push(saranItem);
  };

  // Hook cover: pendek, spesifik (angka/harga), ada kata yang menghentikan
  // scroll, dan isi cover tidak ikut berteriak.
  const kataCover = jumlahKata(cover.judul);
  let hook = 0;
  if (kataCover >= 4 && kataCover <= 9) hook += 8;
  else if (kataCover >= 1 && kataCover <= 12) hook += 5;
  else if (kataCover > 12) hook += 2;
  if (/\d|%|rp\s?\d/i.test(cover.judul || '')) hook += 5;
  else if (/[:?]/.test(cover.judul || '')) hook += 2;
  if (KATA_KUAT.test(cover.judul || '')) hook += 4;
  const kataIsiCover = jumlahKata(cover.isi);
  if (kataIsiCover >= 1 && kataIsiCover <= 25) hook += 3;
  else if (kataIsiCover > 25) hook += 1;
  nilai('Hook cover', 20, hook,
    !kataCover ? 'Judul cover masih kosong.'
      : `Judul ${kataCover} kata${/\d/.test(cover.judul) ? ', ada angkanya' : ', tanpa angka'}${KATA_KUAT.test(cover.judul || '') ? ', ada kata penghenti scroll' : ''}. Target: 4-9 kata, spesifik, satu janji.`,
    'Pendekkan cover jadi 4-9 kata dengan angka atau hal spesifik ("5 kesalahan...", "sebelum kamu...") dan satu janji saja.');

  // Slide 2 sebagai cover kedua: ada, judulnya utuh, bukan basa-basi, kuat.
  let skorKedua = 0;
  const basaBasi = kedua ? BASA_BASI.test(`${kedua.judul || ''} ${kedua.isi || ''}`.trim()) : false;
  if (kedua) {
    skorKedua += 4;
    const kataKedua = jumlahKata(kedua.judul);
    if (kataKedua >= 3 && kataKedua <= 10) skorKedua += 5;
    else if (kataKedua >= 1) skorKedua += 2;
    if (!basaBasi && kataKedua) skorKedua += 3;
    if (/\d|\?/.test(kedua.judul || '') || KATA_KUAT.test(`${kedua.judul || ''} ${kedua.eyebrow || ''}`)) skorKedua += 3;
  }
  nilai('Cover kedua (slide 2)', 15, skorKedua,
    !kedua ? 'Belum ada slide 2.'
      : basaBasi ? 'Slide 2 masih basa-basi — padahal Instagram sering menampilkannya duluan.'
        : 'Slide 2 bisa berdiri sendiri untuk orang yang melewatkan cover.',
    'Tulis ulang slide 2 sebagai cover kedua: sebut lagi topiknya, ulangi janjinya dari sudut lain, beri jawaban singkatnya. Tanpa "halo" dan perkenalan.');

  // Kepadatan: isi 1-40 kata dan judul yang tidak jadi paragraf.
  const isiPas = slides.filter((s) => { const k = jumlahKata(s.isi); return k >= 1 && k <= 40; }).length;
  const judulPas = slides.filter((s) => { const k = jumlahKata(s.judul); return k >= 1 && k <= 10; }).length;
  nilai('Kepadatan teks', 20, (isiPas / slides.length) * 14 + (judulPas / slides.length) * 6,
    `${isiPas} dari ${slides.length} slide isinya ≤40 kata, ${judulPas} judulnya ≤10 kata. Target riset: 30-40 kata per slide.`,
    'Pendekkan slide yang isinya di atas 40 kata — satu ide per slide, sisanya pindah ke slide berikutnya atau caption.');

  // Jumlah: 8-10 ideal umum; format yang memang pendek (meme, hot take)
  // tidak dihukum penuh bila masih di dalam saran formatnya.
  const n = slides.length;
  const dalamSaran = n >= format.slideSaran[0] && n <= format.slideSaran[1];
  const skorJumlah = n >= 8 && n <= 10 ? 15
    : dalamSaran ? 12
      : n === 7 || n === 11 ? 11
        : n === 6 || n === 12 ? 9
          : n === 5 ? 7
            : n >= 3 ? 4 : 2;
  nilai('Jumlah slide', 15, skorJumlah,
    `${n} slide. Rentang kuat umumnya 8-10; saran format ${format.name} ${format.slideSaran[0]}-${format.slideSaran[1]} slide.`,
    n < 8 ? 'Tambah slide bernilai nyata (contoh, bukti, atau langkah yang selama ini dilompat) sampai mendekati 8-10 — jangan digelembungkan.'
      : 'Pangkas slide yang mengulang poin sebelumnya sampai 8-10 slide.');

  // CTA: slide penutup ada, tepat satu aksi, dan ada kalimat penjelasnya.
  const teksCta = `${terakhir.judul || ''} ${terakhir.isi || ''}`;
  const aksi = AKSI_CTA.filter((r) => r.test(teksCta)).length;
  let skorCta = terakhir.role === 'cta' ? 4 : 0;
  skorCta += aksi === 1 ? 8 : aksi === 2 ? 5 : aksi > 2 ? 2 : 0;
  if (jumlahKata(terakhir.isi) >= 3) skorCta += 3;
  nilai('CTA satu aksi', 15, skorCta,
    aksi === 1 ? 'Satu aksi jelas di slide penutup.'
      : aksi === 0 ? 'Slide penutup belum meminta aksi apa pun.'
        : `Ada ${aksi} aksi sekaligus di slide penutup — pembaca yang bingung tidak melakukan satu pun.`,
    'Pilih SATU aksi di slide terakhir (simpan, komen, klik, atau chat) dan hapus ajakan lainnya.');

  // Konsistensi & loop: eyebrow rapi, satu template, arah visual/foto ada,
  // dan slide akhir menyinggung janji cover (eksplisit atau kata penting
  // cover muncul lagi).
  const eyebrowAda = slides.filter((s) => str(s.eyebrow)).length;
  const visualAda = slides.filter((s) => s.image || str(s.visual) || str(s.promptGambar)).length;
  const fotoAda = slides.filter((s) => s.image).length;
  const kataCoverPenting = kataPenting(cover.judul);
  const tumpang = [...kataPenting(teksCta)].filter((w) => kataCoverPenting.has(w)).length;
  const adaLoop = /balik ke cover|cover tadi|slide pertama|di awal tadi|janji (di|soal|tadi|awal)/i.test(teksCta) || tumpang >= 2;
  const skorKonsisten = (eyebrowAda / slides.length) * 5
    + (TEMPLATES.some((t) => t.id === project.template) ? 3 : 0)
    + (visualAda / slides.length) * 3
    + (adaLoop ? 4 : 0);
  nilai('Konsistensi & loop', 15, skorKonsisten,
    `Eyebrow di ${eyebrowAda}/${slides.length} slide, satu gaya template, foto terpasang ${fotoAda}/${slides.length}, loop ke cover ${adaLoop ? 'ada' : 'belum terdeteksi'}.`,
    adaLoop
      ? 'Rapikan eyebrow tiap slide dengan pola yang sama dan pasang foto/arah visual satu gaya.'
      : 'Tutup dengan loop: singgung lagi janji persis di cover di slide terakhir, dan rapikan eyebrow tiap slide.');

  const total = Math.max(0, Math.min(100, items.reduce((a, i) => a + i.skor, 0)));
  // Kerangka lokal memang rapi strukturnya, jadi skornya tinggi sebelum
  // diedit pun — katakan itu terus terang daripada membiarkan angka 90-an
  // terasa seperti carouselnya sudah jadi.
  const masihKerangka = slides.some((s) => /\[[^\]]{3,}\]|tulis satu ide|beri nama tahapnya|ganti datamu|CONTOH, bukan data/i.test(`${s.judul || ''} ${s.isi || ''}`));
  if (masihKerangka) saran.unshift('Masih ada teks kerangka ([...] atau contoh) yang belum diganti isimu sendiri — skor ini baru menilai strukturnya, belum isinya.');
  if (!saran.length) saran.push('Strukturnya sudah rapi — sekarang yang menentukan isi dan konsistensi posting. Posting, lalu baca angka simpanan dan bagikannya.');
  return {
    total,
    label: total >= 85 ? 'Kuat' : total >= 70 ? 'Bagus' : total >= 55 ? 'Cukup' : total >= 40 ? 'Perlu dirapikan' : 'Masih lemah',
    items, saran,
    catatan: 'Skor perkiraan kerapian struktur dari hal yang bisa dicek mesin, bukan jaminan performa akun kamu.',
  };
}

/**
 * Saran mixed-format yang jujur: aplikasi ini mengekspor gambar, klip
 * videonya ditambah manual saat mengunggah. Posisi yang disarankan
 * mengikuti formatnya — bukti untuk format bukti, slide 2 untuk sisanya.
 */
export function mixedFormatTip(project) {
  const slides = project?.slides || [];
  const format = formatById(project?.brief?.format);
  const jujur = 'Aplikasi ini mengekspor gambar, jadi klipnya ditambah manual saat mengunggah carousel di Instagram';
  const alasan = 'Di riset Socialinsider 2026, carousel gambar + video engagement-nya 2,33% vs gambar saja 1,80% — studi publik, bukan jaminan.';
  if (['data', 'sebelum-sesudah', 'jualan', 'cerita-gagal', 'tutorial'].includes(format.id)) {
    const idxData = slides.findIndex((s) => str(s.data));
    const idxBukti = idxData >= 0 ? idxData
      : slides.findIndex((s, i) => i > 1 && s.role === 'isi');
    const posisi = idxBukti >= 0 ? idxBukti + 1 : Math.min(3, Math.max(2, slides.length));
    return `${jujur}: selipkan satu klip pendek bukti nyata (proses, hasil, atau layar kerjamu) di sekitar slide ${posisi}, sesudah klaimnya disebut dan sebelum ringkasan. ${alasan}`;
  }
  return `${jujur}: selipkan satu klip pendek di posisi slide 2 — wajahmu menyebut hook-nya atau prosesnya langsung — karena slide 2 sering tampil duluan ke orang yang melewatkan cover. ${alasan}`;
}

// ---------------------------------------------------------------- bubble & export

export function buildImageQueue(project) {
  const slides = project.slides || [];
  return slides.map((s, i) => ({
    kind: 'gambar',
    scene: i + 1,
    totalScenes: slides.length,
    title: `Slide ${i + 1} — ${s.judul || ROLE_LABEL[s.role] || 'Slide'}`,
    meta: `${ROLE_LABEL[s.role] || s.role} • vertikal ${sizeById(project.size).w}×${sizeById(project.size).h} • tanpa teks di gambar`,
    prompt: s.promptGambar || imagePromptFor(s, project.brief, i, slides.length, templateById(project.template)),
    hint: 'Generate gambarnya, unduh, lalu upload balik ke slide ini di studio.',
  }));
}

export function slugify(text) {
  return String(text || 'carousel').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'carousel';
}

export function exportFileName(project, index) {
  return `${String(index + 1).padStart(2, '0')}-${slugify(project.brief?.topik || project.name)}.png`;
}

// ZIP tanpa dependency (metode store). PNG sudah terkompresi, jadi store
// bukan kerugian — dan satu dependency lebih sedikit berarti satu sumber
// error lebih sedikit saat deploy.
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function makeZip(files, date = new Date()) {
  const enc = new TextEncoder();
  const dosTime = ((date.getHours() & 31) << 11) | ((date.getMinutes() & 63) << 5) | ((Math.floor(date.getSeconds() / 2)) & 31);
  const dosDate = (((Math.max(1980, date.getFullYear()) - 1980) & 127) << 9) | (((date.getMonth() + 1) & 15) << 5) | (date.getDate() & 31);
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const file of files) {
    const name = enc.encode(file.name);
    const data = file.data instanceof Uint8Array ? file.data : new Uint8Array(file.data);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // nama UTF-8
    local.setUint16(8, 0, true); // store
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, data);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(12, dosTime, true);
    cen.setUint16(14, dosDate, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true);
    cen.setUint16(28, name.length, true);
    cen.setUint32(42, offset, true);
    central.push(new Uint8Array(cen.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const centralSize = central.reduce((a, c) => a + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let pos = 0;
  for (const c of all) { out.set(c, pos); pos += c.length; }
  return out;
}

export function newProject(patch = {}) {
  return {
    id: uid(), name: 'Carousel baru', createdAt: Date.now(), updatedAt: Date.now(),
    brief: defaultBrief(), brand: defaultBrand(), template: 'gradasi-ungu',
    size: '4x5', seamless: true, slides: [], hooks: [], hookPilihan: '',
    caption: '', hashtag: '', sumber: '',
    ...patch,
  };
}

export function projectToMarkdown(project) {
  const skor = (project.slides || []).length ? carouselScore(project) : null;
  const lines = [
    `# ${project.brief?.topik || project.name}`,
    '',
    `- Platform: ${project.brief?.platform} • Tujuan: ${project.brief?.tujuan} • Ukuran: ${sizeById(project.size).w}×${sizeById(project.size).h}`,
    `- Format: ${formatById(project.brief?.format).name} (tujuan utama: ${formatById(project.brief?.format).tujuanUtama}) • Template: ${templateById(project.template).name} • Handle: ${project.brand?.handle || '-'}`,
    ...(skor ? [`- Skor carousel (perkiraan struktur, bukan jaminan performa): ${skor.total}/100 — ${skor.label}`] : []),
    '',
  ];
  (project.slides || []).forEach((s, i) => {
    lines.push(`## Slide ${i + 1} — ${ROLE_LABEL[s.role] || s.role}`, '');
    if (s.eyebrow) lines.push(`*${s.eyebrow}*`, '');
    lines.push(`**${s.judul}**`, '', s.isi, '');
    if (s.data) lines.push('Data chart:', '', '```', s.data, '```', '');
    if (s.promptGambar) lines.push('Prompt gambar:', '', '```', s.promptGambar, '```', '');
  });
  lines.push('## Caption', '', project.caption || '-', '', project.hashtag || '');
  return lines.join('\n');
}

// ------------------------------------------------------------------ AI langsung dari browser
// Cadangan bila perantara /api/ai tidak ada di server (folder api/ tidak
// ikut terupload ke GitHub/Vercel — kejadian nyata 11 Des 2026, error
// "Server menjawab 404"). Groq dan Gemini sama-sama menerima fetch
// langsung dari browser dengan key milik pengguna sendiri, jadi aplikasi
// tetap jalan penuh tanpa folder api/. Perantara /api/ai tetap dipakai
// lebih dulu bila ada, karena gerbang kode akses ditegakkan di sana.
export function friendlyAiError(status, providerName) {
  if (status === 401 || status === 403) {
    return `API key ${providerName} ditolak (${status}). Periksa key-nya di Pengaturan — mungkin salah salin, sudah dihapus, atau belum aktif. Prompt cadangan tetap bisa kamu pakai di bawah.`;
  }
  if (status === 404) {
    return `Model ${providerName} tidak ditemukan (404). Nama model mungkin berubah/dipensiunkan — pilih model lain di Pengaturan atau ketik nama model terbaru.`;
  }
  if (status === 429) {
    return `Kuota gratis ${providerName} sedang habis atau terlalu cepat (429). Tunggu beberapa menit, ganti model, atau pakai prompt cadangan di bawah sekarang juga.`;
  }
  if (status >= 500) {
    return `Server ${providerName} sedang bermasalah (${status}). Ini bukan salah key kamu — coba lagi sebentar lagi, atau pakai prompt cadangan.`;
  }
  return `${providerName} menolak request (${status}). Periksa key dan nama model di Pengaturan, atau pakai prompt cadangan di bawah.`;
}

export async function callAiDirect({ provider, apiKey, model, prompt, action }, fetchFn = fetch) {
  const test = action === 'test';
  const nama = provider === 'gemini' ? 'Gemini' : 'Groq';
  let res;
  try {
    if (provider === 'gemini') {
      res = await fetchFn(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: test ? 'Balas hanya dengan kata: OK' : prompt }] }],
          generationConfig: test ? { temperature: 0, maxOutputTokens: 10 } : { temperature: 0.8, maxOutputTokens: 8192 },
        }),
      });
    } else {
      res = await fetchFn('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: 'Kamu adalah asisten pembuat carousel media sosial. Ikuti format keluaran yang diminta pengguna persis.' },
            { role: 'user', content: test ? 'Balas hanya dengan kata: OK' : prompt },
          ],
          temperature: test ? 0 : 0.8,
          max_tokens: test ? 10 : 6000,
        }),
      });
    }
  } catch {
    throw new Error(`Browser tidak bisa menghubungi ${nama} langsung (jaringan/CORS) dan perantara /api/ai tidak ada di server ini. Upload folder api/ ke repo (lihat PANDUAN-DEPLOY-VERCEL.md), atau pakai prompt cadangan di bawah.`);
  }
  if (!res.ok) throw new Error(friendlyAiError(res.status, nama));
  const data = await res.json().catch(() => null);
  const text = provider === 'gemini'
    ? (data?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim()
    : data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error(`${nama} membalas tanpa teks. Coba lagi, atau ganti model di Pengaturan.`);
  return text;
}
