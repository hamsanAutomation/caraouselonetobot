import test from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultBrief, jumlahSlide, planStructure, localFramework, buildCarouselPrompt,
  buildHooksPrompt, buildRewritePrompt, parseAiCarousel, parseHooks, parseSlideRewrite,
  textWarning, buildImageQueue, exportFileName, makeZip, crc32, newProject,
  projectToMarkdown, TEMPLATES, SIZES, callAiDirect,
} from '../core.js';
import { verifyAccessCode, parseAccessCodes } from '../api/access.js';
import { callGroq, callGemini, friendlyAiError } from '../api/ai.js';

const brief = { ...defaultBrief(), topik: '5 kesalahan pemula jualan di Shopee', niche: 'bisnis online', penonton: 'pemula', fakta: 'Harga kelas Rp49.000', hindari: 'janji pasti laku' };

test('struktur slide 5-12: cover di depan, CTA di belakang', () => {
  for (let n = 5; n <= 12; n++) {
    const r = planStructure(n);
    assert.equal(r.length, n);
    assert.equal(r[0], 'cover');
    assert.equal(r.at(-1), 'cta');
    assert.equal(r.at(-2), 'ringkasan');
    assert.ok(r.filter((x) => x === 'isi').length >= 2);
  }
  assert.equal(planStructure(99).length, 12);
  assert.equal(planStructure(1).length, 5);
});

test('jumlah otomatis mengikuti tujuan, manual dihormati', () => {
  assert.equal(jumlahSlide({ ...brief, jumlah: 'otomatis', tujuan: 'Edukasi' }), 9);
  assert.equal(jumlahSlide({ ...brief, jumlah: 'otomatis', tujuan: 'Jualan' }), 7);
  assert.equal(jumlahSlide({ ...brief, jumlah: '11' }), 11);
  assert.equal(jumlahSlide({ ...brief, jumlah: '30', tujuan: 'Edukasi' }), 9);
});

test('kerangka lokal lengkap tanpa AI', () => {
  const r = localFramework(brief);
  assert.equal(r.slides.length, 9);
  assert.equal(r.hooks.length, 5);
  assert.ok(r.caption.length > 40 && r.hashtag.includes('#'));
  assert.ok(r.slides.every((s) => s.judul && s.isi && s.promptGambar.includes('tanpa tulisan')));
  assert.equal(r.slides.at(-1).role, 'cta');
});

test('20 template dan 4 ukuran, default 1080x1350', () => {
  assert.equal(TEMPLATES.length, 20);
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, 20);
  assert.deepEqual([SIZES[0].w, SIZES[0].h], [1080, 1350]);
  assert.ok(SIZES.some((s) => s.h === 1920));
});

test('prompt tanpa key memuat brief, fakta, larangan mengarang, dan skema', () => {
  const p = buildCarouselPrompt(brief, 'Hook pilihan saya');
  for (const s of [brief.topik, 'Rp49.000', 'janji pasti laku', 'JANGAN mengarang', '"slides"', 'Hook pilihan saya', '9 persis']) {
    assert.ok(p.includes(s), `prompt kehilangan: ${s}`);
  }
  const tanpaFakta = buildCarouselPrompt({ ...brief, fakta: '' });
  assert.ok(tanpaFakta.includes('JANGAN mengarang harga'));
  assert.ok(buildHooksPrompt(brief).includes('"hooks"'));
  assert.ok(buildRewritePrompt(brief, localFramework(brief).slides[2], 'singkat').includes('maks 25 kata'));
});

const aiJson = {
  hooks: [{ text: '5 kesalahan Shopee yang bikin sepi', skor: 9, alasan: 'Spesifik.' }],
  slides: [
    { role: 'cover', eyebrow: 'Shopee', judul: '5 kesalahan Shopee yang bikin sepi', isi: 'Yang ke-4 paling sering.', ikon: '🔥', visual: 'HP dengan toko sepi', promptGambar: 'foto HP, tanpa teks' },
    { role: 'isi', eyebrow: 'Poin 1', judul: 'Foto produk gelap', isi: '• Cahaya jendela\n• Latar polos', ikon: '📸' },
    { role: 'isi', judul: 'Judul tanpa kata kunci', isi: 'Pembeli mencari kata, bukan nama tokomu.' },
    { role: 'ringkasan', judul: 'Ingat 3 hal ini', isi: '• Foto\n• Judul\n• Konsisten' },
    { role: 'cta', judul: 'Simpan postingan ini', isi: 'Praktikkan satu poin hari ini.' },
  ],
  caption: 'Caption nendang.', hashtag: '#shopee #jualanonline',
};

test('parser AI: JSON bersih', () => {
  const r = parseAiCarousel(JSON.stringify(aiJson), brief);
  assert.equal(r.ok, true);
  assert.equal(r.slides.length, 5);
  assert.equal(r.slides[0].role, 'cover');
  assert.equal(r.slides.at(-1).role, 'cta');
  assert.ok(r.slides[1].promptGambar.includes('tanpa tulisan'), 'prompt gambar kosong harus dibikinkan');
  assert.equal(r.hooks[0].skor, 9);
});

test('parser AI: pagar markdown, basa-basi, dan koma nyasar', () => {
  const kotor = 'Siap! Ini carouselnya:\n```json\n' + JSON.stringify(aiJson).replace('"#shopee #jualanonline"', '"#shopee #jualanonline",') + '\n```\nSemoga membantu!';
  const r = parseAiCarousel(kotor, brief);
  assert.equal(r.ok, true, r.error);
  assert.equal(r.slides.length, 5);
});

test('parser AI: ngawur dan slide kurang ditolak dengan cara memperbaiki', () => {
  const a = parseAiCarousel('maaf saya tidak bisa', brief);
  assert.equal(a.ok, false);
  assert.ok(a.error.includes('tidak berubah'));
  const b = parseAiCarousel('{"slides":[{"judul":"satu"}]}', brief);
  assert.equal(b.ok, false);
  assert.ok(b.error.includes('slides'));
  assert.equal(parseAiCarousel('', brief).ok, false);
});

test('parser hook dan tulis ulang', () => {
  assert.equal(parseHooks('{"hooks":[{"text":"Hook A","skor":99}]}').hooks[0].skor, 10);
  assert.equal(parseHooks('tidak ada').ok, false);
  const r = parseSlideRewrite('```json {"eyebrow":"Poin 1","judul":"Judul baru","isi":"Isi baru","ikon":"✅"} ```');
  assert.equal(r.ok, true);
  assert.equal(r.patch.judul, 'Judul baru');
  assert.equal(parseSlideRewrite('{"isi":"tanpa judul"}').ok, false);
});

test('peringatan teks kepanjangan', () => {
  assert.equal(textWarning({ judul: 'Judul pas', isi: 'Isi singkat saja.' }).ok, true);
  const panjang = textWarning({ judul: 'kata '.repeat(14), isi: 'kata '.repeat(80) });
  assert.equal(panjang.ok, false);
  assert.ok(panjang.pesan.includes('2 detik'));
});

test('antrean bubble: satu prompt gambar per slide, urut', () => {
  const p = { ...newProject(), brief, slides: localFramework(brief).slides };
  const q = buildImageQueue(p);
  assert.equal(q.length, p.slides.length);
  assert.deepEqual(q.map((x) => x.scene), p.slides.map((_, i) => i + 1));
  assert.ok(q.every((x) => x.prompt && x.hint.includes('upload')));
});

test('nama export urut dan aman', () => {
  const p = { ...newProject(), brief };
  assert.equal(exportFileName(p, 0), '01-5-kesalahan-pemula-jualan-di-shopee.png');
  assert.ok(exportFileName(p, 9).startsWith('10-'));
  assert.equal(exportFileName({ brief: { topik: '!!!' }, name: '' }, 0), '01-carousel.png');
});

test('ZIP store valid: tanda tangan, CRC, dan isi bisa ditemukan', () => {
  const enc = new TextEncoder();
  const zip = makeZip([
    { name: '01-slide.png', data: new Uint8Array([137, 80, 78, 71, 1, 2, 3]) },
    { name: 'caption.txt', data: enc.encode('halo caption') },
  ], new Date(2026, 11, 11, 18, 0, 0));
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(zip.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(zip.length - 22 + 10, true), 2);
  assert.equal(crc32(enc.encode('123456789')), 0xcbf43926);
  assert.ok(new TextDecoder().decode(zip).includes('halo caption'));
});

test('export markdown dan JSON bolak-balik', () => {
  const p = { ...newProject(), brief, ...localFramework(brief) };
  const md = projectToMarkdown(p);
  assert.ok(md.includes('## Slide 1') && md.includes('## Caption'));
  const balik = JSON.parse(JSON.stringify({ app: 'carouselai-studio', project: p })).project;
  assert.equal(balik.slides.length, p.slides.length);
  assert.equal(balik.brief.topik, brief.topik);
});

test('gerbang akses: kosong terbuka, diisi menagih kode benar', async () => {
  assert.deepEqual(parseAccessCodes(' a, b ,,c '), ['a', 'b', 'c']);
  assert.deepEqual(await verifyAccessCode('', {}), { required: false, ok: true });
  assert.equal((await verifyAccessCode('salah', { ACCESS_CODES: 'CUAN-1,CUAN-2' })).ok, false);
  assert.equal((await verifyAccessCode('CUAN-2', { ACCESS_CODES: 'CUAN-1,CUAN-2' })).ok, true);
});

test('error AI diterjemahkan ramah', () => {
  for (const s of [401, 404, 429, 500]) assert.ok(friendlyAiError(s, 'Groq').length > 40);
  assert.ok(friendlyAiError(429, 'Groq').includes('prompt cadangan'));
});

test('Groq mock: key di header, bukan di URL, hasil terbaca', async () => {
  let seen;
  const fetchFn = async (url, init) => {
    seen = { url, init };
    return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '{"hooks":[]}' } }] }) };
  };
  const r = await callGroq({ apiKey: 'kunci-rahasia-tes', model: 'model-tes', prompt: 'halo' }, fetchFn);
  assert.equal(r.ok, true);
  assert.ok(!seen.url.includes('kunci-rahasia-tes'));
  assert.ok(seen.init.headers.Authorization.includes('kunci-rahasia-tes'));
});

test('Gemini mock: key di header dan 429 jadi pesan ramah', async () => {
  let seen;
  const ok = await callGemini({ apiKey: 'kunci-gemini-tes', model: 'gemini-tes', prompt: 'halo' }, async (url, init) => {
    seen = { url, init };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }) };
  });
  assert.equal(ok.text, 'OK');
  assert.ok(!seen.url.includes('kunci-gemini-tes'));
  assert.equal(seen.init.headers['x-goog-api-key'], 'kunci-gemini-tes');
  const gagal = await callGemini({ apiKey: 'x', model: 'm', prompt: 'p' }, async () => ({ ok: false, status: 429, json: async () => ({}) }));
  assert.equal(gagal.ok, false);
  assert.ok(gagal.error.includes('429'));
});

test('fallback browser: Gemini langsung bila /api/ai tidak ada', async () => {
  let url = ''; let headers = null;
  const fetchPalsu = async (u, opt) => {
    url = u; headers = opt.headers;
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'OK' }] } }] }) };
  };
  const teks = await callAiDirect({ provider: 'gemini', apiKey: 'kunci-tes', model: 'gemini-2.5-flash', prompt: '', action: 'test' }, fetchPalsu);
  assert.equal(teks, 'OK');
  assert.match(url, /generativelanguage\.googleapis\.com\/v1beta\/models\/gemini-2\.5-flash:generateContent/);
  assert.equal(headers['x-goog-api-key'], 'kunci-tes');
});

test('fallback browser: Groq langsung + error key jelas, bukan 404 server', async () => {
  const fetchPalsu = async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'hasil' } }] }) });
  assert.equal(await callAiDirect({ provider: 'groq', apiKey: 'k', model: 'm', prompt: 'p' }, fetchPalsu), 'hasil');
  const fetchDitolak = async () => ({ ok: false, status: 401, json: async () => ({}) });
  await assert.rejects(
    () => callAiDirect({ provider: 'groq', apiKey: 'salah', model: 'm', prompt: 'p' }, fetchDitolak),
    /API key Groq ditolak/,
  );
  const fetchMati = async () => { throw new Error('CORS'); };
  await assert.rejects(
    () => callAiDirect({ provider: 'gemini', apiKey: 'k', model: 'm', prompt: 'p' }, fetchMati),
    /folder api\//,
  );
});
