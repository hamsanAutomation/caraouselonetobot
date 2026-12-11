import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KONSEP_VIRAL, KATEGORI_KONSEP, HASIL_KONSEP,
  konsepById, filterKonsep, briefDariKonsep,
} from '../konsep.js';
import {
  FORMATS, TEMPLATES, TUJUAN, CTA_PILIHAN, NADA,
  defaultBrief, jumlahSlide, localFramework, buildCarouselPrompt,
} from '../core.js';

test('bank konsep: 47 konsep unik, semua kategori terisi', () => {
  assert.equal(KONSEP_VIRAL.length, 47);
  assert.equal(new Set(KONSEP_VIRAL.map((k) => k.id)).size, 47);
  assert.equal(new Set(KONSEP_VIRAL.map((k) => k.judul)).size, 47);
  for (const kat of KATEGORI_KONSEP.filter((k) => k.id !== 'semua')) {
    assert.ok(filterKonsep({ kategori: kat.id }).length >= 6, `kategori ${kat.id} terlalu sedikit`);
  }
  // Konsep musiman akhir tahun hasil riset Desember harus ada.
  for (const id of ['photo-dump-2026', 'in-out-2027', 'prediksi-2027', 'gift-guide']) {
    assert.ok(konsepById(id), `konsep akhir tahun hilang: ${id}`);
  }
});

test('tiap konsep menunjuk format, gaya, tujuan, CTA, nada yang sungguhan ada', () => {
  const formatIds = new Set(FORMATS.map((f) => f.id));
  const templateIds = new Set(TEMPLATES.map((t) => t.id));
  const kategoriIds = new Set(KATEGORI_KONSEP.map((k) => k.id));
  for (const k of KONSEP_VIRAL) {
    assert.ok(formatIds.has(k.format), `${k.id}: format tidak dikenal ${k.format}`);
    assert.ok(templateIds.has(k.gaya), `${k.id}: gaya tidak dikenal ${k.gaya}`);
    assert.ok(kategoriIds.has(k.kategori) && k.kategori !== 'semua', `${k.id}: kategori`);
    assert.ok(HASIL_KONSEP.includes(k.hasil) && k.hasil !== 'Semua', `${k.id}: hasil`);
    assert.ok(TUJUAN.includes(k.tujuan), `${k.id}: tujuan ${k.tujuan}`);
    assert.ok(CTA_PILIHAN.includes(k.cta), `${k.id}: cta ${k.cta}`);
    assert.ok(NADA.includes(k.nada), `${k.id}: nada ${k.nada}`);
    assert.ok(k.slide >= 5 && k.slide <= 12, `${k.id}: jumlah slide`);
    assert.ok(k.judul.length >= 20 && k.kenapa.length >= 40, `${k.id}: judul/kenapa terlalu pendek`);
    assert.ok(Array.isArray(k.outline) && k.outline.length >= 6, `${k.id}: outline kurang`);
    assert.ok(k.outline.every((o) => typeof o === 'string' && o.length >= 10), `${k.id}: outline kosong`);
    assert.ok(k.isiDulu.length >= 20 && k.hindari.length >= 20, `${k.id}: isiDulu/hindari`);
    assert.ok(k.niche && k.penonton && k.emoji, `${k.id}: niche/penonton/emoji`);
  }
});

test('filter konsep: kategori, hasil, dan pencarian kata', () => {
  assert.equal(filterKonsep().length, 47);
  assert.equal(filterKonsep({ kategori: 'semua', hasil: 'Semua' }).length, 47);
  const bisnis = filterKonsep({ kategori: 'bisnis' });
  assert.ok(bisnis.every((k) => k.kategori === 'bisnis'));
  const simpanan = filterKonsep({ hasil: 'Simpanan' });
  assert.ok(simpanan.length >= 15 && simpanan.every((k) => k.hasil === 'Simpanan'));
  const ai = filterKonsep({ q: 'AI tools' });
  assert.ok(ai.some((k) => k.id === 'paid-vs-free-ai'));
  assert.deepEqual(filterKonsep({ q: 'kata-yang-tidak-ada-xyz' }), []);
  const gabungan = filterKonsep({ kategori: 'bisnis', hasil: 'Klik' });
  assert.ok(gabungan.length >= 3 && gabungan.every((k) => k.kategori === 'bisnis' && k.hasil === 'Klik'));
});

test('pakai konsep mengisi brief lengkap dan outline masuk ke fakta', () => {
  const konsep = konsepById('paid-vs-free-ai');
  const lama = { ...defaultBrief(), platform: 'TikTok', produk: 'kelasku' };
  const brief = briefDariKonsep(konsep, lama);
  assert.equal(brief.konsepId, 'paid-vs-free-ai');
  assert.equal(brief.topik, konsep.judul);
  assert.equal(brief.format, 'resource');
  assert.equal(brief.jumlah, konsep.slide);
  assert.equal(jumlahSlide(brief), konsep.slide);
  assert.equal(brief.cta, konsep.cta);
  assert.equal(brief.kataKunci, 'GRATIS');
  assert.equal(brief.hindari, konsep.hindari);
  // Pilihan pengguna yang tidak diatur konsep tidak ditimpa.
  assert.equal(brief.platform, 'TikTok');
  assert.equal(brief.produk, 'kelasku');
  for (const baris of konsep.outline) assert.ok(brief.fakta.includes(baris), `outline hilang: ${baris}`);
  assert.ok(brief.fakta.includes(konsep.isiDulu));
  assert.match(brief.fakta, /jangan dikarang/i);
});

test('brief dari konsep langsung jalan di kerangka lokal dan prompt AI', () => {
  for (const id of ['photo-dump-2026', 'kesalahan-jualan-sepi', 'mitos-diet-nasi', 'meme-relatable']) {
    const konsep = konsepById(id);
    const brief = briefDariKonsep(konsep, defaultBrief());
    const r = localFramework(brief);
    assert.equal(r.slides.length, konsep.slide, `${id}: kerangka lokal jumlah slide`);
    assert.ok(r.slides[0].judul.length > 0, `${id}: cover kerangka kosong`);
    const prompt = buildCarouselPrompt(brief, konsep.judul);
    assert.ok(prompt.includes(konsep.judul), `${id}: prompt tidak membawa judul konsep`);
    assert.ok(prompt.includes(konsep.outline[0]), `${id}: prompt tidak membawa outline konsep`);
  }
});

test('konsep tidak menjanjikan hasil pasti dan tidak mengarang testimoni', () => {
  const teks = KONSEP_VIRAL.map((k) => `${k.judul} ${k.kenapa}`).join(' ');
  assert.doesNotMatch(teks, /pasti viral|dijamin viral|pasti laku|dijamin cuan/i);
  // Konsep bukti/testimoni wajib menuntut data asli pengguna.
  assert.match(konsepById('kata-pembeli').isiDulu, /asli/i);
  assert.match(konsepById('statistik-akhir-tahun').hindari, /mengarang/i);
  assert.match(konsepById('bedah-klaim-cuan-hp').hindari, /menjanjikan penghasilan/i);
});
