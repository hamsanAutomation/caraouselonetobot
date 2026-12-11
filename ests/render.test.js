import test from 'node:test';
import assert from 'node:assert/strict';
import { wrapText, fitText, drawSlide, resolvePalette, isDark } from '../render.js';
import { defaultBrief, localFramework, newProject, TEMPLATES, SIZES } from '../core.js';

// Canvas tiruan yang MENGUKUR teks secara masuk akal (lebar ~ ukuran font)
// dan mencatat semua yang digambar, supaya tumpahan teks ketahuan di tes.
function fakeCtx() {
  const calls = [];
  const ctx = {
    font: '500 30px Poppins', fillStyle: '', strokeStyle: '', lineWidth: 1,
    textAlign: 'left', textBaseline: 'top', lineCap: 'butt',
    shadowColor: '', shadowBlur: 0, shadowOffsetY: 0, calls,
    measureText(text) {
      const size = Number(/(\d+(?:\.\d+)?)px/.exec(ctx.font)?.[1] || 30);
      const bold = /^(700|800)/.test(ctx.font) ? 1.08 : 1;
      return { width: String(text).length * size * 0.54 * bold };
    },
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({}),
  };
  for (const m of ['save', 'restore', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'arcTo',
    'fill', 'stroke', 'fillRect', 'strokeRect', 'clearRect', 'translate', 'rotate', 'drawImage',
    'clip', 'rect', 'ellipse', 'quadraticCurveTo', 'bezierCurveTo', 'setLineDash']) {
    ctx[m] = (...args) => calls.push({ m, args });
  }
  ctx.fillText = (text, x, y) => calls.push({ m: 'fillText', text: String(text), x, y, font: ctx.font, align: ctx.textAlign, width: ctx.measureText(text).width });
  ctx.strokeText = (text, x, y) => calls.push({ m: 'strokeText', text: String(text), x, y, font: ctx.font, align: ctx.textAlign, width: ctx.measureText(text).width });
  return ctx;
}

/** Semua teks (isi maupun outline) harus tinggal di dalam kanvas. */
function assertDalamKanvas(ctx, size, label) {
  for (const c of ctx.calls.filter((x) => (x.m === 'fillText' || x.m === 'strokeText') && x.text.trim())) {
    const left = c.align === 'center' ? c.x - c.width / 2 : c.align === 'right' ? c.x - c.width : c.x;
    assert.ok(left >= -4, `${label} teks keluar kiri: "${c.text}" di ${left}`);
    assert.ok(left + c.width <= size.w + 4, `${label} teks keluar kanan: "${c.text}" sampai ${left + c.width}`);
    assert.ok(c.y >= -4 && c.y <= size.h, `${label} teks keluar vertikal: "${c.text}" y=${c.y}`);
  }
}

const teksDari = (ctx) => ctx.calls.filter((c) => c.m === 'fillText').map((c) => c.text);
const slideContoh = (patch = {}) => ({
  role: 'isi', eyebrow: 'Bisnis online', judul: 'Judul slide contoh', isi: '', ikon: '🔥',
  layout: 'standar', data: '', ...patch,
});
const gambar = (template, size, slide, { index = 1, total = 5, image = null, brand = null } = {}) => {
  const p = { ...newProject(), template, size: size.id, slides: [slide] };
  if (brand) p.brand = { ...p.brand, ...brand };
  const ctx = fakeCtx();
  const r = drawSlide(ctx, { slide, index, total, project: p, image });
  return { ctx, r, p };
};

const brief = { ...defaultBrief(), topik: '5 kesalahan pemula jualan di Shopee', niche: 'bisnis online' };

test('pembungkus teks: baris tidak melewati kolom, kata raksasa dipotong', () => {
  const ctx = fakeCtx();
  ctx.font = '800 70px Poppins';
  const lines = wrapText(ctx, 'Lima kesalahan pemula yang membuat toko Shopee sepi pembeli setiap hari', 800);
  assert.ok(lines.length >= 3);
  assert.ok(lines.every((l) => ctx.measureText(l).width <= 800));
  const raksasa = wrapText(ctx, 'A'.repeat(90), 800);
  assert.ok(raksasa.length > 1 && raksasa.every((l) => ctx.measureText(l).width <= 800));
  assert.deepEqual(wrapText(ctx, '   ', 800), []);
});

test('font menyesuaikan: judul panjang dikecilkan, bukan tumpah', () => {
  const ctx = fakeCtx();
  const pendek = fitText(ctx, 'Judul pendek', { maxWidth: 880, maxLines: 4, start: 96, min: 38 });
  const panjang = fitText(ctx, 'Ini judul yang sangat panjang sekali tentang kesalahan pemula jualan online di marketplace Indonesia', { maxWidth: 880, maxLines: 4, start: 96, min: 38 });
  assert.equal(pendek.size, 96);
  assert.ok(panjang.size < 96);
  assert.ok(panjang.lines.length <= 4);
  const mustahil = fitText(ctx, 'kata '.repeat(120), { maxWidth: 880, maxLines: 4, start: 96, min: 38 });
  assert.equal(mustahil.lines.length, 4);
  assert.equal(mustahil.clipped, true);
  assert.ok(mustahil.lines.at(-1).endsWith('…'));
});

test('palet brand kit: latar terang memaksa teks gelap', () => {
  const p = { ...newProject(), template: 'gelap-elegan' };
  p.brand.warnaLatar = '#ffffff';
  const palet = resolvePalette(p);
  assert.equal(palet.gelap, false);
  assert.ok(!isDark(palet.ink) === false);
  p.brand.warnaAksen = '#ff0000';
  assert.equal(resolvePalette(p).accent, '#ff0000');
  p.brand.warnaAksen = 'bukan-warna';
  assert.notEqual(resolvePalette(p).accent, 'bukan-warna');
});

test('semua template x semua ukuran x semua peran tergambar tanpa teks keluar kanvas', () => {
  const slides = localFramework(brief).slides;
  let digambar = 0;
  for (const t of TEMPLATES) {
    for (const size of SIZES) {
      const p = { ...newProject(), brief, template: t.id, size: size.id, slides };
      slides.forEach((slide, i) => {
        const ctx = fakeCtx();
        const r = drawSlide(ctx, { slide, index: i, total: slides.length, project: p });
        assert.deepEqual([r.w, r.h], [size.w, size.h]);
        assertDalamKanvas(ctx, size, `${t.id}/${size.id}/slide${i + 1}`);
        digambar += 1;
      });
    }
  }
  assert.equal(digambar, TEMPLATES.length * SIZES.length * slides.length);
});

test('foto: cover-fit memenuhi slide dan overlay digambar', () => {
  const slides = localFramework(brief).slides;
  const p = { ...newProject(), brief, slides };
  const ctx = fakeCtx();
  drawSlide(ctx, { slide: slides[0], index: 0, total: slides.length, project: p, image: { width: 1600, height: 900 } });
  const img = ctx.calls.find((c) => c.m === 'drawImage');
  assert.ok(img, 'foto harus digambar');
  const [, x, y, w, h] = img.args;
  assert.ok(x <= 0 && y <= 0 && x + w >= 1080 && y + h >= 1350, 'foto harus menutup penuh tanpa celah');
  assert.ok(ctx.calls.filter((c) => c.m === 'fillRect').length >= 2, 'overlay gelap harus ada');
});

test('seamless: pita penghubung menyambung persis antar slide', () => {
  const slides = localFramework(brief).slides;
  const p = { ...newProject(), brief, slides, seamless: true };
  const yDi = (index, xTarget) => {
    const ctx = fakeCtx();
    drawSlide(ctx, { slide: slides[index], index, total: slides.length, project: p });
    const titik = ctx.calls.filter((c) => (c.m === 'moveTo' || c.m === 'lineTo') && Math.abs(c.args[0] - xTarget) < 6 && c.args[1] > 1000);
    return titik.at(-1)?.args[1];
  };
  const kananSlide1 = yDi(0, 1080);
  const kiriSlide2 = yDi(1, 0);
  assert.ok(Number.isFinite(kananSlide1) && Number.isFinite(kiriSlide2));
  assert.ok(Math.abs(kananSlide1 - kiriSlide2) < 2, `pita patah: ${kananSlide1} vs ${kiriSlide2}`);
});

test('tata letak kartu dan tengah tidak error, judul kosong tetap tergambar', () => {
  const slides = localFramework(brief).slides;
  const p = { ...newProject(), brief, slides };
  for (const layout of ['standar', 'tengah', 'kartu']) {
    const ctx = fakeCtx();
    drawSlide(ctx, { slide: { ...slides[2], layout, judul: '', isi: '' }, index: 2, total: slides.length, project: p });
    assert.ok(ctx.calls.length > 10);
  }
});

// --- 12 gaya viral v1.1.0 --------------------------------------------------

const VIRAL = TEMPLATES.filter((t) => t.viral);

test('viral: 12 gaya berbeda, bukan template lama ganti warna', () => {
  assert.equal(VIRAL.length, 12);
  assert.equal(new Set(VIRAL.map((t) => t.gaya)).size, 12);
  const size = SIZES[0];
  const slide = slideContoh({ judul: 'Kenapa toko kamu sepi', isi: 'Bukan soal harga.\n• Foto produk gelap\n• Judul tidak dicari orang' });
  const ciri = {
    'breaking-news': ['BREAKING', 'TERKINI', 'POIN PENTING'],
    checklist: ['SIMPAN INI'],
    'notes-hp': ['Catatan', 'Aa'],
    chat: ['online'],
    'sebelum-sesudah': ['SEBELUM', 'SESUDAH'],
    majalah: ['EDISI'],
  };
  for (const [id, kata] of Object.entries(ciri)) {
    const { ctx } = gambar(id, size, slide);
    const semua = teksDari(ctx).join(' | ');
    for (const k of kata) {
      // Teks ber-spasi huruf digambar per karakter, jadi bandingkan tanpa pemisah juga.
      assert.ok(semua.includes(k) || teksDari(ctx).join('').includes(k.replace(/\s+/g, '')), `${id} harus memuat "${k}"`);
    }
  }
  // Tata letaknya benar-benar beda: jumlah & posisi gambar tiap gaya tidak sama.
  const sidik = VIRAL.map((t) => {
    const { ctx } = gambar(t.id, size, slide);
    return ctx.calls.filter((c) => c.m === 'fillText').map((c) => `${Math.round(c.x)},${Math.round(c.y)}`).join(';');
  });
  assert.equal(new Set(sidik).size, 12, 'dua gaya viral menggambar teks di posisi yang sama persis');
});

test('viral: teks panjang x semua ukuran x cover/isi/cta tetap di dalam kanvas', () => {
  const panjang = (role) => slideContoh({
    role,
    eyebrow: 'Kesalahan yang paling sering diulang pemula',
    judul: 'Lima kesalahan pemula jualan online yang membuat toko sepi pembeli setiap hari',
    isi: 'Kebanyakan orang mengira masalahnya harga, padahal urutan langkahnya yang terbalik sejak awal.\n'
      + '• Foto produk gelap dan tidak menunjukkan ukuran aslinya sama sekali\n'
      + '• Judul produk tidak memakai kata yang benar-benar dicari pembeli\n'
      + '• Deskripsi hanya menyalin kompetitor tanpa alasan untuk percaya\n'
      + '• Tidak ada bukti, tidak ada garansi, tidak ada jawaban cepat',
    data: 'Carousel: 6,90%\nReels: 3,30%\nFoto tunggal: 2,10%\nStory: 1,40%\nLive: 0,90%\nLainnya: 0,50%',
  });
  let digambar = 0;
  for (const t of VIRAL) {
    for (const size of SIZES) {
      ['cover', 'isi', 'cta'].forEach((role, i) => {
        const { ctx, r } = gambar(t.id, size, panjang(role), { index: i * 2, total: 5 });
        assert.deepEqual([r.w, r.h], [size.w, size.h]);
        assertDalamKanvas(ctx, size, `viral-panjang ${t.id}/${size.id}/${role}`);
        assert.ok(teksDari(ctx).some((x) => x.includes('@usernamekamu')), `${t.id}/${role} handle harus tampil`);
        digambar += 1;
      });
    }
  }
  assert.equal(digambar, 12 * SIZES.length * 3);
});

test('viral: slide kosong dan foto tidak error di gaya mana pun', () => {
  for (const t of VIRAL) {
    for (const size of SIZES) {
      const kosong = gambar(t.id, size, slideContoh({ judul: '', isi: '', eyebrow: '', ikon: '' }));
      assertDalamKanvas(kosong.ctx, size, `viral-kosong ${t.id}/${size.id}`);
      const berfoto = gambar(t.id, size, slideContoh({
        judul: 'Hasilnya kelihatan beda', isi: 'Satu perubahan kecil tiap hari.\n• Konsisten\n• Terukur',
        data: 'Sebelum: 12\nSesudah: 47',
      }), { image: { width: 1600, height: 1200 } });
      assertDalamKanvas(berfoto.ctx, size, `viral-foto ${t.id}/${size.id}`);
      assert.ok(berfoto.ctx.calls.some((c) => c.m === 'drawImage'), `${t.id} harus memakai foto upload`);
    }
  }
});

test('data: batang dari data pengguna, angka raksasa, persen dipertahankan', () => {
  const slide = slideContoh({
    eyebrow: 'Buffer', judul: 'Carousel menang engagement',
    isi: 'Format yang disimpan orang, bukan cuma dilewati.',
    data: 'Carousel: 6,90%\nReels: 3,30%\nFoto: 2,10%',
  });
  for (const size of SIZES) {
    const { ctx } = gambar('data-bukti', size, slide);
    assertDalamKanvas(ctx, size, `data/${size.id}`);
    const teks = teksDari(ctx);
    assert.ok(teks.includes('6,9%'), 'angka raksasa data pertama harus tampil dengan persennya');
    for (const label of ['Carousel', 'Reels', 'Foto']) assert.ok(teks.includes(label), `label ${label} hilang`);
    assert.ok(teks.some((x) => x.startsWith('Sumber: Buffer')), 'sumber dari eyebrow harus disebut');
  }
});

test('data kosong: kerangka jujur, tidak ada satu pun angka karangan', () => {
  const slide = slideContoh({
    eyebrow: 'Data penjualan', judul: 'Angkanya belum diisi',
    isi: 'Begitu datanya masuk, grafiknya muncul di sini.', data: '', ikon: '',
  });
  for (const size of SIZES) {
    const { ctx } = gambar('data-bukti', size, slide, { index: 1, total: 5, brand: { handle: '@hamsan' } });
    assertDalamKanvas(ctx, size, `data-kosong/${size.id}`);
    const teks = teksDari(ctx);
    assert.ok(teks.includes('Belum ada data'));
    assert.ok(teks.some((x) => x.includes('Isi data di editor')));
    assert.ok(!teks.some((x) => x.includes('%')), 'data kosong tidak boleh menampilkan persen');
    // Satu-satunya angka di slide adalah nomor halaman.
    assert.deepEqual(teks.filter((x) => /\d/.test(x)), ['2 / 5']);
  }
});

test('belah: format SEBELUM/SESUDAH dibaca, tanpa format tetap masuk akal', () => {
  const berformat = slideContoh({
    judul: 'Toko yang sama, hasil beda',
    isi: 'SEBELUM: foto gelap, judul asal, chat dibalas besok.\nSESUDAH: foto terang, judul dicari orang, chat dibalas lima menit.',
  });
  for (const size of SIZES) {
    const { ctx } = gambar('sebelum-sesudah', size, berformat);
    assertDalamKanvas(ctx, size, `belah/${size.id}`);
    const semua = teksDari(ctx).join(' ');
    assert.ok(semua.includes('foto gelap'), 'isi SEBELUM hilang');
    assert.ok(semua.includes('foto terang'), 'isi SESUDAH hilang');
    assert.ok(!semua.includes('SEBELUM:'), 'label format mentah tidak boleh ikut tergambar');
  }
  const bebas = slideContoh({ judul: 'Cara lama vs cara baru', isi: 'Dulu semua manual dan capek.\n• Sekarang terjadwal\n• Tinggal cek hasilnya' });
  const { ctx } = gambar('sebelum-sesudah', SIZES[0], bebas);
  assert.ok(teksDari(ctx).join(' ').includes('Dulu semua manual'));
  assert.ok(teksDari(ctx).join(' ').includes('terjadwal'));
});

test('meme: teks ber-outline, foto memenuhi slide; polaroid & berita memakai foto', () => {
  const slide = slideContoh({ judul: 'Ketika harga sudah diturunkan', isi: 'tapi yang beli tetap tidak ada' });
  const meme = gambar('meme', SIZES[0], slide, { image: { width: 1200, height: 900 } });
  assert.ok(meme.ctx.calls.some((c) => c.m === 'strokeText'), 'teks meme harus ber-outline');
  const img = meme.ctx.calls.find((c) => c.m === 'drawImage');
  const [, x, y, w, h] = img.args;
  assert.ok(x <= 0 && y <= 0 && x + w >= 1080 && y + h >= 1350, 'foto meme harus menutup penuh');
  assert.ok(teksDari(meme.ctx).some((t) => t.includes('KETIKA')), 'teks atas meme huruf besar');

  for (const id of ['polaroid', 'breaking-news', 'chat', 'scrapbook', 'sticky-note', 'majalah', 'teks-raksasa']) {
    const { ctx } = gambar(id, SIZES[0], slide, { image: { width: 1200, height: 900 } });
    assert.ok(ctx.calls.some((c) => c.m === 'drawImage'), `${id} harus menggambar foto`);
    assertDalamKanvas(ctx, SIZES[0], `foto-${id}`);
  }
  // Tanpa foto polaroid tetap punya subjek (gradasi + ikon), bukan kotak kosong.
  const polos = gambar('polaroid', SIZES[0], slide);
  assert.ok(!polos.ctx.calls.some((c) => c.m === 'drawImage'));
  assert.ok(teksDari(polos.ctx).includes('🔥'));
});

test('viral: brand kit dan seamless tidak merusak gaya apa pun', () => {
  for (const t of VIRAL) {
    const { ctx } = gambar(t.id, SIZES[0], slideContoh({
      judul: 'Judul dengan warna brand', isi: 'Isi singkat.\n• Satu poin', data: 'A: 10\nB: 6',
    }), { brand: { handle: '@brandkamu', nama: 'Brand Kamu', warnaLatar: '#101820', warnaUtama: '#7c3aed', warnaAksen: '#f59e0b' } });
    assertDalamKanvas(ctx, SIZES[0], `viral-brand ${t.id}`);
    assert.ok(teksDari(ctx).some((x) => x.includes('@brandkamu')), `${t.id} handle brand hilang`);
  }
});
