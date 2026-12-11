import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TEMPLATES, KATEGORI_GAYA, templatesByCategory, FONTS, FORMATS, formatById,
  recommendedTemplates, parseChartData, carouselScore, RISET_VIRAL,
  mixedFormatTip, defaultBrief, newSlide, newProject, jumlahSlide,
  localFramework, buildCarouselPrompt, parseAiCarousel, textWarning,
  projectToMarkdown,
} from '../core.js';

const brief = { ...defaultBrief(), topik: 'jualan di Shopee', niche: 'bisnis online', penonton: 'pemula' };
const denganFormat = (format, patch = {}) => ({ ...brief, format, ...patch });

test('20 template unik: 8 lama tetap, 12 viral dengan gaya persis kontrak', () => {
  assert.equal(TEMPLATES.length, 20);
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, 20);
  for (const id of ['gelap-elegan', 'terang-bersih', 'gradasi-ungu', 'kuning-bold', 'hijau-bisnis', 'krem-editorial', 'biru-tekno', 'hitam-kuning']) {
    const t = TEMPLATES.find((x) => x.id === id);
    assert.ok(t, `template lama hilang: ${id}`);
    assert.ok(Array.isArray(t.kategori) && t.kategori.length, `${id} belum berkategori`);
    assert.ok(t.kategori.every((k) => ['bisnis', 'kreator', 'estetik'].includes(k)));
  }
  const gayaWajib = {
    'teks-raksasa': 'raksasa', scrapbook: 'scrapbook', 'sticky-note': 'sticky',
    'notes-hp': 'notes', chat: 'chat', polaroid: 'polaroid', majalah: 'majalah',
    'data-bukti': 'data', 'sebelum-sesudah': 'belah', 'breaking-news': 'berita',
    checklist: 'checklist', meme: 'meme',
  };
  const viral = TEMPLATES.filter((t) => t.viral);
  assert.equal(viral.length, 12);
  for (const [id, gaya] of Object.entries(gayaWajib)) {
    const t = TEMPLATES.find((x) => x.id === id);
    assert.ok(t, `template viral hilang: ${id}`);
    assert.equal(t.gaya, gaya);
    assert.equal(t.viral, true);
    assert.ok(t.kategori.includes('viral') && t.kategori.length >= 2, `${id} kategori kurang`);
    assert.ok(t.name && t.deskripsi && typeof t.gelap === 'boolean');
    for (const f of ['bg', 'bg2', 'ink', 'sub', 'accent', 'accent2']) {
      assert.match(t[f], /^#[0-9a-f]{6}$/i, `${id}.${f} bukan hex`);
    }
  }
});

test('filter kategori gaya', () => {
  assert.deepEqual(KATEGORI_GAYA.map((k) => k.id), ['semua', 'viral', 'bisnis', 'kreator', 'estetik']);
  assert.equal(KATEGORI_GAYA[1].label, '🔥 Viral 2026');
  assert.equal(templatesByCategory('semua').length, 20);
  assert.equal(templatesByCategory().length, 20);
  assert.equal(templatesByCategory('viral').length, 12);
  for (const k of ['bisnis', 'kreator', 'estetik']) {
    const hasil = templatesByCategory(k);
    assert.ok(hasil.length >= 4, k);
    assert.ok(hasil.every((t) => t.kategori.includes(k)));
  }
  assert.deepEqual(templatesByCategory('tidak-ada'), []);
});

test('font tulisan tangan, marker, dan serif editorial ada', () => {
  for (const id of ['Caveat', 'Permanent Marker', 'Lora']) {
    assert.ok(FONTS.some((f) => f.id === id && f.label.length > id.length), id);
  }
});

test('17 format lengkap dengan arahan dan gaya yang nyata ada', () => {
  assert.deepEqual(FORMATS.map((f) => f.id), [
    'otomatis', 'framework', 'checklist', 'kesalahan', 'mitos', 'tutorial',
    'resource', 'sebelum-sesudah', 'data', 'hot-take', 'cerita-gagal', 'meme',
    'berita', 'kuis', 'yes-but', 'twist', 'jualan',
  ]);
  assert.deepEqual(FORMATS.map((f) => f.name), [
    'Otomatis', 'Framework / Sistem', 'Checklist Simpan Ini', 'Kesalahan Umum',
    'Mitos vs Fakta', 'Tutorial Langkah', 'Resource List', 'Sebelum vs Sesudah',
    'Data & Bukti', 'Hot Take', 'Cerita Gagal', 'Meme Relatable',
    'Berita / Update', 'Kuis', 'Yes, But...', 'Swipe for the Twist',
    'Jualan Problem–Solve',
  ]);
  const idTemplate = new Set(TEMPLATES.map((t) => t.id));
  for (const f of FORMATS) {
    assert.ok(['Simpanan', 'Bagikan', 'Komentar', 'Klik'].includes(f.tujuanUtama), f.id);
    assert.equal(f.slideSaran.length, 2);
    assert.ok(f.slideSaran[0] >= 5 && f.slideSaran[0] <= f.slideSaran[1] && f.slideSaran[1] <= 12, f.id);
    assert.ok(f.deskripsi.length > 20 && f.arahan.length > 120, `${f.id} arahan terlalu tipis`);
    assert.ok(f.gayaCocok.length >= 2 && f.gayaCocok.every((id) => idTemplate.has(id)), f.id);
  }
  assert.equal(formatById('kuis').name, 'Kuis');
  assert.equal(formatById('ngawur').id, 'otomatis');
});

test('brief dan slide baru punya format, loop, dan data', () => {
  assert.equal(defaultBrief().format, 'otomatis');
  assert.equal(defaultBrief().loop, 'ya');
  assert.equal(newSlide('isi').data, '');
});

test('jumlah otomatis mengikuti format, manual tetap dihormati, lama tidak berubah', () => {
  assert.equal(jumlahSlide(denganFormat('checklist')), 9);
  assert.equal(jumlahSlide(denganFormat('hot-take')), 6);
  assert.equal(jumlahSlide(denganFormat('meme')), 6);
  assert.equal(jumlahSlide(denganFormat('berita')), 7);
  assert.equal(jumlahSlide(denganFormat('checklist', { jumlah: '11' })), 11);
  assert.equal(jumlahSlide(denganFormat('meme', { jumlah: '12' })), 12);
  assert.equal(jumlahSlide({ ...brief, tujuan: 'Edukasi' }), 9);
  assert.equal(jumlahSlide({ ...brief, tujuan: 'Jualan' }), 7);
});

test('format mengubah kerangka lokal secara nyata (8 format dicek)', () => {
  const isi = (format) => localFramework(denganFormat(format)).slides;
  const teks = (slides) => slides.map((s) => `${s.eyebrow} ${s.judul} ${s.isi}`).join('\n');

  assert.ok(teks(isi('mitos')).includes('Mitos:') && teks(isi('mitos')).includes('Faktanya:'));
  assert.ok(teks(isi('checklist')).includes('☐'));
  assert.ok(teks(isi('yes-but')).includes('Yes:') && teks(isi('yes-but')).includes('But:'));
  assert.ok(teks(isi('meme')).includes('Teks atas') && teks(isi('meme')).includes('Teks bawah'));
  assert.ok(teks(isi('tutorial')).includes('Selesai kalau:'));

  const belah = isi('sebelum-sesudah').filter((s) => s.isi.includes('SEBELUM:'));
  assert.ok(belah.length >= 2 && belah.every((s) => s.isi.includes('\nSESUDAH:')));

  const data = isi('data').find((s) => s.data);
  assert.ok(data, 'format data harus punya slide chart');
  assert.ok(/CONTOH/.test(data.isi) && /bukan data nyata/.test(data.isi), 'contoh harus berlabel contoh');
  assert.equal(parseChartData(data.data).length, 3);

  const kuis = isi('kuis');
  const idxTanya = kuis.findIndex((s) => s.eyebrow.startsWith('Pertanyaan'));
  assert.ok(idxTanya > 1);
  assert.ok(kuis[idxTanya + 1].eyebrow.startsWith('Jawaban'), 'jawaban harus slide berikutnya');

  const twist = isi('twist');
  const isiTwist = twist.filter((s) => s.role === 'isi');
  assert.equal(isiTwist.at(-1).eyebrow, 'Twist-nya');

  const jualan = teks(localFramework(denganFormat('jualan', { produk: 'Kelas Shopee' })).slides);
  assert.ok(jualan.includes('Kelas Shopee') && jualan.includes('cara lama mentok'));
  assert.ok(!/Rp\d/.test(jualan), 'kerangka jualan tidak boleh mengarang harga');

  // Struktur peran tidak berubah untuk format apa pun.
  for (const f of FORMATS) {
    const slides = isi(f.id);
    assert.equal(slides[0].role, 'cover', f.id);
    assert.equal(slides.at(-1).role, 'cta', f.id);
    assert.equal(slides.at(-2).role, 'ringkasan', f.id);
    assert.ok(slides.every((s) => s.judul && s.isi && s.promptGambar), f.id);
  }
});

test('slide 2 selalu cover kedua yang bisa berdiri sendiri', () => {
  for (const f of FORMATS) {
    const slides = localFramework(denganFormat(f.id)).slides;
    assert.equal(slides[1].eyebrow, 'Baru lihat dari sini?', f.id);
    assert.ok(slides[1].isi.includes('jualan di Shopee'), `${f.id}: slide 2 harus menyebut topiknya lagi`);
    assert.ok(!/^(halo|hai|selamat datang)/i.test(slides[1].judul), f.id);
    assert.ok(['masalah', 'isi'].includes(slides[1].role), f.id);
  }
  const pendek = localFramework(denganFormat('checklist', { jumlah: '5' })).slides;
  assert.equal(pendek.length, 5);
  assert.equal(pendek[1].eyebrow, 'Baru lihat dari sini?');
});

test('loop pattern: CTA menyinggung janji cover hanya bila diminta', () => {
  const ya = localFramework(denganFormat('checklist', { loop: 'ya' })).slides.at(-1);
  assert.ok(ya.isi.includes('Balik ke cover') && ya.isi.includes('jualan di Shopee'));
  const tidak = localFramework(denganFormat('checklist', { loop: 'tidak' })).slides.at(-1);
  assert.ok(!tidak.isi.includes('Balik ke cover'));
  assert.ok(buildCarouselPrompt(denganFormat('checklist', { loop: 'ya' })).includes('Loop pattern'));
  assert.ok(!buildCarouselPrompt(denganFormat('checklist', { loop: 'tidak' })).includes('Loop pattern'));
});

test('prompt memuat format, tujuan utama, cover kedua, 40 kata, dan larangan data karangan', () => {
  const p = buildCarouselPrompt(denganFormat('checklist'));
  for (const s of ['FORMAT: Checklist Simpan Ini', 'tujuan utama: Simpanan', '☐', 'COVER KEDUA', 'maks 40 kata', '"data"', 'mengarang data chart', 'HANYA SATU aksi', '8-10']) {
    assert.ok(p.includes(s), `prompt kehilangan: ${s}`);
  }
  assert.ok(!p.includes('maks 45 kata'));
  const belah = buildCarouselPrompt(denganFormat('sebelum-sesudah'));
  assert.ok(belah.includes('"SEBELUM: ..."') && belah.includes('"SESUDAH: ..."'));
  const data = buildCarouselPrompt(denganFormat('data', { fakta: 'Penjualan: Januari 40, Februari 65' }));
  assert.ok(data.includes('Data & Bukti') && data.includes('Label: 40') && data.includes('Januari 40'));
  assert.ok(buildCarouselPrompt(denganFormat('hot-take')).includes('6 slide persis'));
});

test('skor carousel: yang rapi jauh di atas yang berantakan, rentang 0-100', () => {
  const bagus = { ...newProject(), brief: denganFormat('checklist'), slides: localFramework(denganFormat('checklist')).slides };
  const buruk = {
    ...newProject(), brief,
    slides: [
      newSlide('cover', { judul: 'Beberapa hal yang mungkin perlu kamu ketahui tentang banyak hal dalam hidup ini sekarang juga', isi: 'kata '.repeat(80) }),
      newSlide('masalah', { judul: 'Halo semuanya', isi: 'Di postingan ini kita akan membahas banyak hal. ' + 'kata '.repeat(60) }),
      newSlide('cta', { judul: 'Jangan lupa ya', isi: 'Simpan, follow, komen, klik link di bio, DM saya, dan bagikan ke teman-teman kamu sekarang juga.' }),
    ],
  };
  const a = carouselScore(bagus);
  const b = carouselScore(buruk);
  assert.ok(a.total >= 80, `skor bagus cuma ${a.total}`);
  assert.ok(b.total < 50, `skor buruk malah ${b.total}`);
  assert.ok(a.total > b.total);
  for (const s of [a, b]) {
    assert.ok(s.total >= 0 && s.total <= 100);
    assert.equal(s.items.length, 6);
    assert.equal(s.items.reduce((x, i) => x + i.maks, 0), 100);
    assert.ok(s.items.every((i) => i.nama && i.pesan && i.skor >= 0 && i.skor <= i.maks));
    assert.ok(Array.isArray(s.saran) && s.saran.length && s.label);
  }
  assert.ok(b.saran.length >= 3);
  assert.ok(a.saran[0].includes('teks kerangka'), 'kerangka belum diedit harus diperingatkan, bukan dipuji skornya');
  assert.ok(a.catatan.includes('perkiraan'));
  assert.equal(carouselScore({ ...newProject(), slides: [] }).total, 0);
  assert.equal(carouselScore(null).total, 0);
});

test('parseChartData tahan format bebas pengguna', () => {
  assert.deepEqual(parseChartData('Januari: 40\nFebruari = 65%\nMaret 80'), [
    { label: 'Januari', value: 40 }, { label: 'Februari', value: 65 }, { label: 'Maret', value: 80 },
  ]);
  assert.deepEqual(parseChartData('Carousel: 6,90%\nPenonton 1.250\nSlide 2: 40'), [
    { label: 'Carousel', value: 6.9 }, { label: 'Penonton', value: 1250 }, { label: 'Slide 2', value: 40 },
  ]);
  assert.deepEqual(parseChartData('• Toko A - 12\nTurun: -5\ntanpa angka\n\n'), [{ label: 'Toko A', value: 12 }]);
  assert.equal(parseChartData(Array.from({ length: 9 }, (_, i) => `B${i}: ${i + 1}`).join('\n')).length, 6);
  assert.deepEqual(parseChartData(''), []);
  assert.deepEqual(parseChartData(null), []);
});

test('rekomendasi gaya mengikuti format, lalu tujuan bila otomatis', () => {
  assert.equal(recommendedTemplates(denganFormat('checklist'))[0], 'checklist');
  assert.equal(recommendedTemplates(denganFormat('data'))[0], 'data-bukti');
  assert.equal(recommendedTemplates(denganFormat('meme'))[0], 'meme');
  const jualan = recommendedTemplates({ ...brief, tujuan: 'Jualan' });
  const edukasi = recommendedTemplates({ ...brief, tujuan: 'Edukasi' });
  assert.ok(jualan.includes('sebelum-sesudah'));
  assert.notDeepEqual(jualan, edukasi);
  const idTemplate = new Set(TEMPLATES.map((t) => t.id));
  for (const f of FORMATS) assert.ok(recommendedTemplates(denganFormat(f.id)).every((id) => idTemplate.has(id)), f.id);
});

test('riset viral: angka persis beserta batasnya, tanpa karangan', () => {
  const semua = [...RISET_VIRAL.sumber, ...RISET_VIRAL.poin].join('\n');
  for (const s of ['Buffer', '52 juta', '6,90%', '109%', 'Socialinsider', '31-35 juta', '2,33%', '1,80%', '8-10 slide', '30-40 kata', 'cover kedua', 'bukan jaminan']) {
    assert.ok(semua.includes(s), `riset kehilangan: ${s}`);
  }
  assert.ok(semua.includes('jangkauannya lebih luas'), 'Reels jangkauan lebih luas harus disebut');
  assert.ok(semua.includes('paling banyak disimpan'));
});

test('saran mixed-format jujur soal export gambar dan posisinya masuk akal', () => {
  const umum = mixedFormatTip({ ...newProject(), brief, slides: localFramework(brief).slides });
  assert.ok(umum.includes('mengekspor gambar') && umum.includes('manual') && umum.includes('slide 2'));
  const slidesData = localFramework(denganFormat('data')).slides;
  const posisi = slidesData.findIndex((s) => s.data) + 1;
  const tip = mixedFormatTip({ ...newProject(), brief: denganFormat('data'), slides: slidesData });
  assert.ok(tip.includes(`slide ${posisi}`) && tip.includes('2,33%') && tip.includes('bukan jaminan'));
});

test('parser AI menerima field data teks maupun daftar objek', () => {
  const buat = (data) => JSON.stringify({
    slides: [
      { role: 'cover', judul: 'Data toko saya', isi: 'Angkanya dulu.' },
      { role: 'isi', judul: 'Chart-nya', isi: 'Januari ke Maret.', data },
      { role: 'cta', judul: 'Simpan postingan ini', isi: 'Cek angkamu sendiri.' },
    ],
  });
  assert.equal(parseAiCarousel(buat('Januari: 40\nMaret: 80'), brief).slides[1].data, 'Januari: 40\nMaret: 80');
  assert.equal(
    parseAiCarousel(buat([{ label: 'Januari', value: 40 }, { label: 'Maret', value: 80 }]), brief).slides[1].data,
    'Januari: 40\nMaret: 80',
  );
  assert.equal(parseAiCarousel(buat(undefined), brief).slides[1].data, '');
});

test('peringatan teks sekarang di atas 40 kata', () => {
  assert.equal(textWarning({ judul: 'Judul pas', isi: 'kata '.repeat(40) }).ok, true);
  const panjang = textWarning({ judul: 'Judul pas', isi: 'kata '.repeat(41) });
  assert.equal(panjang.ok, false);
  assert.ok(panjang.pesan.includes('≤40'));
});

test('markdown memuat format, skor perkiraan, dan data chart', () => {
  const p = { ...newProject(), brief: denganFormat('data'), slides: localFramework(denganFormat('data')).slides };
  const md = projectToMarkdown(p);
  assert.ok(md.includes('Format: Data & Bukti'));
  assert.ok(/Skor carousel \(perkiraan[^)]*\): \d+\/100/.test(md));
  assert.ok(md.includes('Contoh A: 40'));
  assert.ok(!projectToMarkdown({ ...newProject(), brief, slides: [] }).includes('Skor carousel'));
});
