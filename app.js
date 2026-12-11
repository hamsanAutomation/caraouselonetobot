// CarouselAI Studio by Onetobot — web app pembuat carousel.
// Local-first: proyek dan API key tersimpan di browser pengguna sendiri.
// Tidak ada database, tidak ada key tertanam, tidak ada tombol mati:
// setiap kegagalan AI selalu meninggalkan prompt cadangan yang bisa dipakai.

import './style.css';
import {
  SIZES, TEMPLATES, FONTS, TUJUAN, PLATFORM, CTA_PILIHAN, NADA, ROLE_LABEL,
  GEMINI_URL, CHATGPT_URL, CLAUDE_URL, FLOW_URL,
  FORMATS, formatById, KATEGORI_GAYA, templatesByCategory, recommendedTemplates,
  carouselScore, RISET_VIRAL, mixedFormatTip, parseChartData,
  defaultBrief, defaultBrand, jumlahSlide,
  newProject, newSlide, uid, sizeById, templateById, localFramework, localHooks,
  buildCarouselPrompt, buildHooksPrompt, buildRewritePrompt, parseAiCarousel,
  parseHooks, parseSlideRewrite, textWarning, buildImageQueue, exportFileName,
  makeZip, slugify, projectToMarkdown, imagePromptFor, callAiDirect,
} from './core.js';
import {
  KONSEP_VIRAL, KATEGORI_KONSEP, HASIL_KONSEP,
  konsepById, filterKonsep, briefDariKonsep,
} from './konsep.js';

// Tujuan utama format diterjemahkan jadi hasil yang dicari pengguna,
// supaya pilihan format tidak cuma soal nama yang keren.
const TUJUAN_FORMAT = {
  Simpanan: 'orang menyimpannya untuk dibuka dan dipakai lagi',
  Bagikan: 'orang mengirimnya ke teman atau membagikannya ke story',
  Komentar: 'orang ikut berpendapat dan berdebat sehat di komentar',
  Klik: 'orang mengklik link, chat, atau mulai membeli',
};

// Template viral sudah membawa deskripsi dari core; 8 gaya dasar lama
// dilengkapi di sini supaya galeri seragam.
const DESKRIPSI_GAYA = {
  'gelap-elegan': 'Ungu gelap dan emas yang tenang — aman untuk bisnis dan personal branding.',
  'terang-bersih': 'Putih bersih dan rapi seperti dokumen profesional, teks paling gampang dibaca.',
  'gradasi-ungu': 'Gradasi ungu-pink-oranye khas kreator, hangat dan langsung dikenali.',
  'kuning-bold': 'Kuning menyala huruf hitam tebal — berani, khas konten kreator.',
  'hijau-bisnis': 'Hijau gelap serius untuk keuangan, bisnis, dan jualan yang dipercaya.',
  'krem-editorial': 'Krem hangat huruf serif, terasa seperti majalah gaya hidup.',
  'biru-tekno': 'Navy teknologi dengan aksen langit, pas untuk AI, aplikasi, dan tutorial.',
  'hitam-kuning': 'Hitam-kuning peringatan untuk kesalahan dan hal yang jangan dilakukan.',
};
const deskripsiGaya = (t) => t.deskripsi || DESKRIPSI_GAYA[t.id] || '';
const tagTujuan = (tujuan) => `<span class="tag tag-${esc(String(tujuan).toLowerCase())}">${esc(tujuan)}</span>`;
import { drawSlide } from './render.js';
import { createBubble, copyText } from './bubble.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const LS = { projects: 'carouselai.projects.v1', active: 'carouselai.active.v1', settings: 'carouselai.settings.v1', access: 'carouselai.access.v1' };

// Fokus Groq saja (keputusan Gren, 11 Des 2026). Model llama lama
// (llama-3.3-70b-versatile, llama-3.1-8b-instant) DIPENSIUNKAN Groq
// 16 Agu 2026 untuk akun gratis — memakainya menjawab 404 "model tidak
// ditemukan". Pengganti resmi Groq: openai/gpt-oss-120b (utama) dan
// openai/gpt-oss-20b (cepat/ringan).
const GROQ_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b'];
const MODEL_PENSIUN = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3.6-27b', 'qwen/qwen3-32b'];

function load(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; }
}

let settings = {
  mode: 'otomatis', provider: 'groq', groqKey: '',
  groqModel: GROQ_MODELS[0],
  ...load(LS.settings, {}),
};
// Migrasi pengaturan lama: provider selalu Groq, model pensiun diganti
// model utama baru supaya pengguna lama tidak kena 404 lagi.
settings.provider = 'groq';
if (!settings.groqModel || MODEL_PENSIUN.includes(settings.groqModel.trim())) {
  settings.groqModel = GROQ_MODELS[0];
}
delete settings.geminiKey;
delete settings.geminiModel;
// Draft kolom key/model: baru tersimpan saat tombol Simpan ditekan
// (atau saat Tes koneksi, yang menyimpan dulu baru mengecek).
let draftKey = null;
let draftModel = null;
/**
 * Proyek lama (v1.0, sebelum format/loop/data chart ada) dan file import
 * dilengkapi field barunya di sini, bukan dibiarkan undefined yang baru
 * meledak di tengah render. Nilai yang sudah ada tidak pernah ditimpa.
 */
function normalizeProject(p) {
  const base = newProject();
  const out = { ...base, ...(p && typeof p === 'object' ? p : {}) };
  out.brief = { ...defaultBrief(), ...(p?.brief || {}) };
  if (!FORMATS.some((f) => f.id === out.brief.format)) out.brief.format = 'otomatis';
  if (!['ya', 'tidak'].includes(out.brief.loop)) out.brief.loop = 'ya';
  out.brand = { ...defaultBrand(), ...(p?.brand || {}) };
  if (!TEMPLATES.some((t) => t.id === out.template)) out.template = base.template;
  if (!SIZES.some((s) => s.id === out.size)) out.size = '4x5';
  out.slides = (Array.isArray(p?.slides) ? p.slides : [])
    .filter((s) => s && typeof s === 'object')
    .map((s) => ({ ...newSlide(s.role || 'isi'), ...s, data: String(s.data || '') }));
  out.hooks = Array.isArray(p?.hooks) ? p.hooks : [];
  return out;
}

let projects = load(LS.projects, []);
projects = (Array.isArray(projects) ? projects : [])
  .filter((p) => p && typeof p === 'object').map(normalizeProject);
if (!projects.length) projects = [newProject()];
let activeId = load(LS.active, projects[0].id);
if (!projects.some((p) => p.id === activeId)) activeId = projects[0].id;

let slideIndex = 0;
let busy = '';
let promptPanel = null; // {kind, title, prompt, error, slideId}
let notice = null;      // {kind, text}
let bubble = null;
let quotaWarned = false;
// Filter tampilan saja (bukan data proyek): tinggal di modul supaya tidak
// hilang tiap render() membangun ulang halaman.
let formatGoal = 'Semua';
let gayaFilter = 'semua';
// Bank konsep viral: filter + pratinjau struktur adalah keadaan tampilan,
// konsep yang benar-benar dipakai tersimpan di brief.konsepId proyek.
let konsepKategori = 'semua';
let konsepHasil = 'Semua';
let konsepQuery = '';
let konsepPreviewId = '';
let konsepShowAll = false;

const project = () => projects.find((p) => p.id === activeId) || projects[0];
const slide = () => project().slides[Math.min(slideIndex, Math.max(0, project().slides.length - 1))];

function save() {
  project().updatedAt = Date.now();
  try {
    localStorage.setItem(LS.projects, JSON.stringify(projects));
    localStorage.setItem(LS.active, JSON.stringify(activeId));
    localStorage.setItem(LS.settings, JSON.stringify(settings));
  } catch {
    if (!quotaWarned) {
      quotaWarned = true;
      toast('Penyimpanan browser penuh (biasanya karena banyak foto). Export JSON proyek penting, lalu hapus proyek/foto lama. Perubahan terakhir mungkin tidak tersimpan.', true);
    }
  }
}

let toastTimer;
function toast(text, bad = false) {
  let el = $('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.append(el); }
  el.textContent = text;
  el.className = `toast show${bad ? ' bad' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), bad ? 7000 : 3600);
}

// ------------------------------------------------------------------ gambar
const imageCache = new Map();
function loadImage(src) {
  if (!src) return Promise.resolve(null);
  if (!imageCache.has(src)) {
    imageCache.set(src, new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    }));
  }
  return imageCache.get(src);
}

/**
 * Font canvas diminta eksplisit satu per satu. Google Fonts itu malas:
 * font yang tidak dipakai teks HTML (Caveat, Permanent Marker, Lora,
 * Playfair) belum tentu termuat hanya karena document.fonts.ready selesai,
 * dan canvas yang digambar sebelum fontnya datang diam-diam memakai font
 * cadangan — pratinjau dan PNG-nya jadi beda dari yang dijanjikan.
 */
let fontsPromise = null;
function fontsReady() {
  if (!fontsPromise) {
    const daftar = [
      '400 32px Poppins', '500 32px Poppins', '600 32px Poppins', '700 32px Poppins', '800 32px Poppins',
      '600 32px Montserrat', '700 32px Montserrat', '800 32px Montserrat',
      '500 32px "Space Grotesk"', '700 32px "Space Grotesk"',
      '600 32px "Playfair Display"', '700 32px "Playfair Display"', '800 32px "Playfair Display"',
      '600 32px Caveat', '700 32px Caveat', '400 32px "Permanent Marker"',
      '500 32px Lora', 'italic 500 32px Lora',
    ];
    fontsPromise = document.fonts?.load
      ? Promise.allSettled(daftar.map((f) => document.fonts.load(f))).then(() => {}).catch(() => {})
      : Promise.resolve();
  }
  return fontsPromise;
}

/**
 * drawSlide selalu menggambar dalam koordinat ukuran export penuh
 * (sizeById(project.size)) dan tidak pernah membaca ukuran canvas, jadi
 * pratinjau kecil cukup diberi canvas kecil + transform skala: geometri,
 * pemotongan teks, dan clearRect-nya persis sama, pikselnya jauh lebih
 * sedikit. 20 template ukuran penuh itu ±117 MB memori canvas; setengah
 * skala ±29 MB. Batas jujurnya: bayangan canvas (shadowBlur) tidak ikut
 * transform, jadi bayangan di pratinjau kecil terasa sedikit lebih lembut
 * daripada PNG aslinya — tata letak dan teksnya tidak berubah.
 */
async function paint(canvas, sl, index, total, proj = project(), skala = 1) {
  if (!canvas || !sl) return;
  const { w, h } = sizeById(proj.size);
  const cw = Math.max(1, Math.round(w * skala));
  const ch = Math.max(1, Math.round(h * skala));
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  const image = await loadImage(sl.image);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(skala, 0, 0, skala, 0, 0);
  try {
    drawSlide(ctx, { slide: sl, index, total, project: proj, image });
  } finally {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}

// Menggambar itu per cakupan, bukan selalu semuanya: mengetik satu huruf
// hanya menggambar slide utama + thumbnail-nya sendiri. Tanpa ini, tiap
// ketikan menggambar ulang 20 template dan editor terasa lengket di HP.
// Cakupan yang datang selagi menggambar digabung, bukan dibuang.
const paintPending = new Set();
let painting = false;
function paintAll(...cakupan) {
  (cakupan.length ? cakupan : ['utama', 'thumb', 'template']).forEach((c) => paintPending.add(c));
  if (painting) return;
  painting = true;
  requestAnimationFrame(async () => {
    try {
      await fontsReady();
      while (paintPending.size) {
        const jalan = [...paintPending];
        paintPending.clear();
        const p = project();
        if (jalan.includes('utama') || jalan.includes('thumb')) {
          await paint($('#mainCanvas'), slide(), slideIndex, p.slides.length);
        }
        if (jalan.includes('thumb')) {
          for (const c of $$('canvas[data-thumb]')) {
            const i = Number(c.dataset.thumb);
            await paint(c, p.slides[i], i, p.slides.length, p, 0.25);
          }
        } else if (jalan.includes('utama')) {
          await paint($(`canvas[data-thumb="${slideIndex}"]`), slide(), slideIndex, p.slides.length, p, 0.25);
        }
        if (jalan.includes('template')) {
          // Hanya template yang sedang terfilter tampil yang digambar, dan
          // pratinjaunya memakai slide cover asli pengguna bila sudah ada.
          const contoh = p.slides[0] || localFramework({ ...p.brief, topik: p.brief.topik || 'Judul Carousel Kamu di Sini' }).slides[0];
          for (const c of $$('canvas[data-tpl]')) {
            await paint(c, contoh, 0, Math.max(2, p.slides.length || 8), { ...p, template: c.dataset.tpl }, 0.5);
          }
        }
      }
    } finally {
      painting = false;
    }
  });
}

// Pratinjau template mengikuti cover/brand, tapi cukup setelah pengguna
// berhenti mengetik — bukan tiap huruf.
let templateTimer;
function paintTemplatesNanti() {
  clearTimeout(templateTimer);
  templateTimer = setTimeout(() => paintAll('template'), 700);
}

// ------------------------------------------------------------------ AI
const apiKey = () => (settings.groqKey || '').trim();
const apiModel = () => (settings.groqModel || GROQ_MODELS[0]).trim();
const providerName = () => 'Groq';

function useApi() {
  if (settings.mode === 'prompt') return false;
  if (settings.mode === 'api') return true;
  return Boolean(apiKey());
}

async function callAiSekali(prompt, action, model) {
  const payload = { provider: 'groq', apiKey: apiKey(), model, prompt, action };
  let res;
  try {
    res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Perantara tidak terjangkau sama sekali: panggil Groq langsung.
    return callAiDirect(payload);
  }
  const data = await res.json().catch(() => ({}));
  // 404 tanpa pesan error JSON = folder api/ tidak ada di server ini
  // (tidak ikut terupload). Jangan berhenti di "Server menjawab 404":
  // panggil Groq langsung dari browser dengan key pengguna.
  if (res.status === 404 && !data.error) return callAiDirect(payload);
  if (!res.ok) throw new Error(data.error || `Server menjawab ${res.status}. Coba lagi, atau pakai prompt cadangan.`);
  return data.text || '';
}

async function callAi(prompt, action) {
  // Groq memensiunkan model berkala; model tersimpan bisa tiba-tiba 404.
  // Coba model pilihan dulu, lalu model cadangan resmi — yang berhasil
  // jadi model tersimpan baru, pengguna tidak perlu utak-atik apa pun.
  const urutan = [apiModel(), ...GROQ_MODELS.filter((m) => m !== apiModel())];
  let errTerakhir = null;
  for (const model of urutan) {
    try {
      const teks = await callAiSekali(prompt, action, model);
      if (model !== settings.groqModel) {
        settings.groqModel = model;
        draftModel = null;
        save();
        toast(`Model lama sudah pensiun di Groq. Diganti otomatis ke ${model} dan tersimpan.`);
      }
      return teks;
    } catch (err) {
      errTerakhir = err;
      if (!/tidak ditemukan \(404\)/.test(err.message || '')) throw err;
    }
  }
  throw errTerakhir;
}

function showPrompt(kind, title, prompt, error = '', slideId = '') {
  promptPanel = { kind, title, prompt, error, slideId };
  render();
  $('#promptPanel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function runAi({ kind, title, prompt, apply, slideId = '' }) {
  if (!useApi()) { showPrompt(kind, title, prompt, '', slideId); return; }
  if (!apiKey()) {
    showPrompt(kind, title, prompt, `Mode API Key dipilih, tapi key ${providerName()} masih kosong. Isi key gratis di Pengaturan AI di atas — atau pakai prompt lengkap ini sekarang juga, hasilnya sama.`, slideId);
    return;
  }
  busy = kind; render();
  try {
    const text = await callAi(prompt);
    const result = apply(text);
    if (result && result.ok === false) throw new Error(result.error);
  } catch (err) {
    busy = '';
    showPrompt(kind, title, prompt, `${err.message || 'AI gagal menjawab.'} Pekerjaanmu tidak hilang: prompt lengkapnya ada di bawah, tinggal salin ke Gemini/Claude/ChatGPT gratis.`, slideId);
    return;
  }
  busy = ''; save(); render();
}

function applyCarousel(text) {
  const p = project();
  const r = parseAiCarousel(text, p.brief);
  if (!r.ok) return r;
  p.slides = r.slides;
  if (r.hooks.length) p.hooks = r.hooks;
  if (r.caption) p.caption = r.caption;
  if (r.hashtag) p.hashtag = r.hashtag;
  p.sumber = 'ai';
  p.name = p.brief.topik?.slice(0, 60) || p.name;
  slideIndex = 0;
  promptPanel = null;
  notice = { kind: 'ok', text: `Carousel ${r.slides.length} slide jadi. Cek tiap slide di editor, ganti template kalau mau, lalu export PNG. Angka dan klaim dari AI tetap wajib kamu periksa sebelum posting.` };
  return { ok: true };
}

// ------------------------------------------------------------------ unduh
function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function slidePng(index) {
  const p = project();
  const { w, h } = sizeById(p.size);
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  await fontsReady();
  const image = await loadImage(p.slides[index].image);
  drawSlide(canvas.getContext('2d'), { slide: p.slides[index], index, total: p.slides.length, project: p, image });
  return new Promise((resolve, reject) => canvas.toBlob(
    (b) => (b ? resolve(b) : reject(new Error('Browser gagal membuat PNG. Coba Chrome/Edge terbaru, atau kurangi ukuran foto slide ini.'))),
    'image/png',
  ));
}

// ------------------------------------------------------------------ tampilan
function options(list, value) {
  return list.map((o) => {
    const v = typeof o === 'string' ? o : o.id;
    const label = typeof o === 'string' ? o : o.label;
    return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(label)}</option>`;
  }).join('');
}

function field(label, inner, hint = '') {
  return `<div><label>${label}${hint ? ` <span class="hint">${hint}</span>` : ''}</label>${inner}</div>`;
}
const text = (id, value, ph = '') => `<input id="${id}" value="${esc(value)}" placeholder="${esc(ph)}" />`;
const area = (id, value, ph = '', rows = 3) => `<textarea id="${id}" rows="${rows}" placeholder="${esc(ph)}">${esc(value)}</textarea>`;
const select = (id, list, value) => `<select id="${id}">${options(list, value)}</select>`;

function settingsCard() {
  const keyTampil = draftKey ?? settings.groqKey ?? '';
  const modelTampil = draftModel ?? settings.groqModel ?? GROQ_MODELS[0];
  const belumSimpan = (draftKey !== null && draftKey !== settings.groqKey)
    || (draftModel !== null && draftModel !== settings.groqModel);
  return `<section class="card" id="pengaturan">
    <div class="cardhead"><span class="step">⚙</span><div>
      <h2>Pengaturan AI — Groq</h2>
      <div class="muted">Satu provider saja: <b>Groq</b> (groq.com, gratis — bukan Grok xAI yang berbayar). Pakai API key gratis milikmu sendiri, atau tanpa key sama sekali lewat mode Prompt Saja.</div>
    </div></div>
    <div class="seg" role="tablist" aria-label="Mode AI">
      ${[['otomatis', '✨ Otomatis (disarankan)'], ['api', '🔑 Mode API Key'], ['prompt', '📋 Tanpa Key — Prompt Saja']]
        .map(([v, l]) => `<button type="button" data-mode="${v}" class="${settings.mode === v ? 'on' : ''}">${l}</button>`).join('')}
    </div>
    <div class="notice info">${settings.mode === 'prompt'
      ? '<b>Mode Prompt Saja:</b> aplikasi membikinkan prompt lengkap yang sudah jadi. Kamu salin ke Gemini/Claude/ChatGPT gratis, lalu tempel hasilnya balik ke sini dan slide-nya tersusun otomatis. Editor desain dan export PNG tetap jalan penuh tanpa key.'
      : settings.mode === 'api'
        ? '<b>Mode API Key:</b> hasil AI Groq langsung muncul di sini. Kalau key gagal atau kuota habis, prompt cadangannya tetap langsung ditampilkan.'
        : '<b>Otomatis:</b> ada key Groq tersimpan, AI jalan di sini. Tidak ada key, kamu dikasih prompt lengkap. Tidak pernah error hanya karena key kosong.'}</div>
    <div class="grid g2">
      <div>
        <label>API key Groq <span class="hint">— <a href="https://console.groq.com/keys" target="_blank" rel="noopener">ambil gratis di console.groq.com</a></span></label>
        <div class="row" style="flex-wrap:nowrap">
          <input id="groqKey" type="password" autocomplete="off" value="${esc(keyTampil)}" placeholder="Tempel key Groq kamu (gsk_…)" />
          <button class="small" data-show="groqKey" type="button">Lihat</button>
        </div>
        <p class="muted" style="margin:8px 0 0">${settings.groqKey ? '✓ Key tersimpan di browser ini.' : 'Belum ada key tersimpan.'}${belumSimpan ? ' <b>Ada perubahan belum disimpan — klik Simpan API Key.</b>' : ''}</p>
      </div>
      <div>
        <label>Model Groq</label>
        <input id="groqModel" list="groqModels" value="${esc(modelTampil)}" />
        <datalist id="groqModels">${GROQ_MODELS.map((m) => `<option value="${m}"></option>`).join('')}</datalist>
        <p class="muted" style="margin:8px 0 0">Utama: <b>openai/gpt-oss-120b</b>. Model llama lama sudah dipensiunkan Groq; kalau model pilihanmu pensiun, aplikasi pindah model cadangan sendiri.</p>
      </div>
    </div>
    <div class="row" style="margin-top:14px">
      <button class="btn" id="saveKey" type="button">💾 Simpan API Key</button>
      <button class="ghost" id="testKey" type="button" ${busy ? 'disabled' : ''}>${busy === 'test' ? '<span class="spin"></span>Mengecek…' : 'Tes koneksi Groq'}</button>
      <button class="small danger" id="clearKeys" type="button">Hapus key</button>
    </div>
    <p class="muted">Key hanya disimpan di browser kamu setelah kamu klik <b>Simpan API Key</b>. Saat AI dipanggil, key diteruskan sekali jalan ke Groq, lalu selesai — tidak disimpan dan tidak dicatat di server aplikasi ini. Jangan pakai key orang lain.</p>
    <details><summary>Cara ambil key Groq gratis (2 menit)</summary>
      <p class="muted">Buka <b>console.groq.com</b> → daftar/login Google → menu <b>API Keys</b> → <b>Create API Key</b> → salin key-nya (diawali <b>gsk_</b>) → tempel di kolom atas → klik <b>Simpan API Key</b> → klik <b>Tes koneksi Groq</b>.<br>
      Kuota gratis ada batas hariannya. Kalau kena batas (429), tunggu beberapa menit, ganti model, atau pakai mode Prompt Saja.</p>
    </details>
  </section>`;
}

/**
 * Pemilih format: saring dulu berdasarkan hasil yang dicari (simpanan,
 * bagikan, komentar, klik), baru pilih kartunya. 17 format dalam dropdown
 * polos tidak terbaca; 17 kartu besar memenuhi HP — kartu ringkas 2 kolom
 * di HP + panel penjelasan format terpilih di bawahnya jalan di keduanya.
 */
function formatPicker(p) {
  const b = p.brief;
  const terpilih = formatById(b.format);
  const daftar = formatGoal === 'Semua' ? FORMATS : FORMATS.filter((f) => f.tujuanUtama === formatGoal);
  const saran = recommendedTemplates(b).map(templateById);
  const utama = saran[0];
  return `<div style="margin-top:18px">
    <label>🔥 Format konten viral <span class="hint">— format menentukan struktur isi, bukan cuma tampilan. Saring dari hasil yang kamu cari:</span></label>
    <div class="chips" role="group" aria-label="Saring format berdasarkan tujuan">
      ${['Semua', 'Simpanan', 'Bagikan', 'Komentar', 'Klik'].map((g) => `
        <button type="button" class="chip ${formatGoal === g ? 'on' : ''}" data-formatgoal="${g}">${g}${g === 'Semua' ? ` (${FORMATS.length})` : ` (${FORMATS.filter((f) => f.tujuanUtama === g).length})`}</button>`).join('')}
    </div>
    <div class="formats">${daftar.map((f) => `
      <button type="button" class="fmt ${terpilih.id === f.id ? 'on' : ''}" data-format="${f.id}" aria-pressed="${terpilih.id === f.id}">
        <b>${esc(f.name)}</b>
        <span class="fmtmeta">${tagTujuan(f.tujuanUtama)}<small>${f.slideSaran[0]}–${f.slideSaran[1]} slide</small></span>
      </button>`).join('')}</div>
    <div class="formatdetail">
      <div class="row">
        <b style="font-size:16px">${esc(terpilih.name)}</b>${tagTujuan(terpilih.tujuanUtama)}
        <span class="pill">Saran ${terpilih.slideSaran[0]}–${terpilih.slideSaran[1]} slide</span>
      </div>
      <p style="margin:10px 0 6px">${esc(terpilih.deskripsi)}</p>
      <p class="muted" style="margin:0">Tujuan utamanya <b>${esc(terpilih.tujuanUtama.toLowerCase())}</b>: ${esc(TUJUAN_FORMAT[terpilih.tujuanUtama] || '')}. Struktur ini yang dipakai AI dan kerangka lokal saat carousel dibuat — slide yang sudah ada tidak diubah diam-diam.</p>
      <label style="margin-top:14px">Gaya desain yang cocok <span class="hint">— klik untuk memakai, tidak diganti sendiri</span></label>
      <div class="chips" style="margin:6px 0 0">
        ${saran.map((t) => `<button type="button" class="chip ${p.template === t.id ? 'on' : ''}" data-usegaya="${t.id}">${t.viral ? '🔥 ' : ''}${esc(t.name)}${p.template === t.id ? ' ✓ dipakai' : ''}</button>`).join('')}
      </div>
      <div class="row" style="margin-top:12px">
        <button class="ghost" type="button" data-usegaya="${utama.id}" ${p.template === utama.id ? 'disabled' : ''}>${p.template === utama.id ? `✓ Gaya yang dipakai sudah yang disarankan (${esc(utama.name)})` : `🎨 Pakai gaya yang disarankan: ${esc(utama.name)}`}</button>
      </div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div>
        <label>Loop pattern <span class="hint">— penutup menyinggung cover lagi</span></label>
        <div class="seg">${[['ya', '↩️ Ya, pakai loop'], ['tidak', 'Tidak usah']].map(([v, l]) =>
          `<button type="button" data-loop="${v}" class="${b.loop === v ? 'on' : ''}">${l}</button>`).join('')}</div>
        <p class="muted" style="margin:8px 0 0">Slide terakhir menyebut lagi janji persis di cover, jadi carousel terasa melingkar dan pembaca terdorong menggeser balik atau menyimpannya.</p>
      </div>
      <div class="notice info" style="margin:0">
        <b>Slide 2 = cover kedua.</b> Instagram sering menampilkannya duluan ke orang yang melewatkan cover, jadi slide 2 ditulis bisa berdiri sendiri, bukan basa-basi.
        <b>8–10 slide</b> cenderung bekerja lebih kuat daripada 3–5 dalam riset postingan publik — format yang memang pendek (meme, hot take) tetap mengikuti saran formatnya.
      </div>
    </div>
  </div>`;
}

/**
 * Bank konsep carousel viral: daftar konsep siap pilih hasil riset
 * Instagram, bukan sekadar nama format. Satu klik "Pakai konsep ini"
 * mengisi topik, niche, penonton, format, jumlah slide, CTA, gaya
 * desain, dan outline slide ke kolom fakta — pengguna tinggal
 * mengganti bagian [kurung] dan mengisi data aslinya sendiri.
 */
function konsepPicker(p) {
  const daftar = filterKonsep({ kategori: konsepKategori, hasil: konsepHasil, q: konsepQuery });
  const tampil = konsepShowAll ? daftar : daftar.slice(0, 12);
  const preview = konsepById(konsepPreviewId);
  const labelKategori = (id) => (KATEGORI_KONSEP.find((k) => k.id === id)?.label || id).replace(/^\S+\s/, '');
  return `<div class="konsepbox">
    <label>🔥 Bank konsep carousel viral <span class="hint">— ${KONSEP_VIRAL.length} konsep siap pilih hasil riset Instagram Sep–Des 2026. Klik konsepnya, brief langsung terisi; bagian [kurung] tinggal kamu ganti.</span></label>
    <input id="konsepSearch" value="${esc(konsepQuery)}" placeholder="Cari konsep: mis. checklist, AI, diet, jualan, akhir tahun…" autocomplete="off" />
    <div class="chips" role="group" aria-label="Saring konsep berdasarkan kategori" style="margin-bottom:8px">
      ${KATEGORI_KONSEP.map((k) => `
        <button type="button" class="chip ${konsepKategori === k.id ? 'on' : ''}" data-konsepkategori="${k.id}">${esc(k.label)} (${filterKonsep({ kategori: k.id }).length})</button>`).join('')}
    </div>
    <div class="chips" role="group" aria-label="Saring konsep berdasarkan hasil yang dicari" style="margin-top:0">
      ${HASIL_KONSEP.map((h) => `
        <button type="button" class="chip ${konsepHasil === h ? 'on' : ''}" data-konsephasil="${h}">${h === 'Semua' ? 'Semua hasil' : `Target: ${h}`}</button>`).join('')}
    </div>
    ${daftar.length ? `<div class="konseps">${tampil.map((k) => `
      <div class="konsep ${p.brief.konsepId === k.id ? 'on' : ''} ${konsepPreviewId === k.id ? 'preview' : ''}">
        <div class="konsep-head"><span class="konsep-emoji">${k.emoji}</span>${tagTujuan(k.hasil)}<small>${esc(labelKategori(k.kategori))}</small></div>
        <b>${esc(k.judul)}</b>
        <p>${esc(k.kenapa)}</p>
        <div class="konsep-meta">${esc(formatById(k.format).name)} • ${k.slide} slide • gaya ${esc(templateById(k.gaya).name)}</div>
        <div class="row konsep-actions">
          <button type="button" class="small" data-konseppreview="${k.id}">${konsepPreviewId === k.id ? 'Tutup struktur' : 'Lihat struktur'}</button>
          <button type="button" class="small konsep-use" data-konseppakai="${k.id}">${p.brief.konsepId === k.id ? '✓ Konsep dipakai' : 'Pakai konsep ini'}</button>
        </div>
      </div>`).join('')}</div>` : `<p class="muted">Tidak ada konsep yang cocok dengan saringan itu. Coba kata lain, misalnya "checklist" atau "AI".</p>`}
    ${daftar.length > 12 ? `<div class="row" style="margin-top:12px">
      <button type="button" class="ghost" id="konsepShowAll">${konsepShowAll ? 'Tampilkan 12 saja' : `Tampilkan semua ${daftar.length} konsep`}</button>
      <span class="muted">Menampilkan ${tampil.length} dari ${daftar.length} konsep.</span>
    </div>` : ''}
    ${preview ? `<div class="formatdetail konsepdetail">
      <div class="row">
        <b style="font-size:16px">${preview.emoji} ${esc(preview.judul)}</b>${tagTujuan(preview.hasil)}
        <span class="pill">${esc(formatById(preview.format).name)} • ${preview.slide} slide • gaya ${esc(templateById(preview.gaya).name)}</span>
      </div>
      <p style="margin:10px 0 6px"><b>Kenapa konsep ini bekerja:</b> ${esc(preview.kenapa)}</p>
      <p class="muted" style="margin:0">Untuk: ${esc(preview.penonton)}. CTA penutup: ${esc(preview.cta)}${preview.kataKunci ? ` (kata kunci: ${esc(preview.kataKunci)})` : ''}.</p>
      <label style="margin-top:14px">Struktur slide-nya</label>
      <ol class="saran">${preview.outline.map((o) => `<li>${esc(o)}</li>`).join('')}</ol>
      <div class="notice info" style="margin-top:12px"><b>Yang wajib kamu isi sendiri:</b> ${esc(preview.isiDulu)}<br><b>Hindari:</b> ${esc(preview.hindari)}</div>
      <div class="row" style="margin-top:14px">
        <button type="button" class="btn" data-konseppakai="${preview.id}">✅ Pakai konsep ini — isi brief otomatis</button>
        <button type="button" class="ghost" data-konsepkerangka="${preview.id}">🧩 Pakai + buat kerangka slide sekarang</button>
      </div>
      <p class="muted">Memakai konsep mengganti isi brief (topik, format, CTA, fakta, gaya desain) tapi tidak menghapus slide yang sudah ada. Kerangka slide mengganti slide saat ini.</p>
    </div>` : ''}
    <p class="muted" style="margin-top:12px">Jujur soal "viral": Instagram tidak membuka angka simpanan/bagikan postingan publik, jadi konsep ini adalah pola yang terbukti ramai dan masuk akal mekanismenya — bukan jaminan viral. Ganti [kurung] dengan niche/produkmu dan isi data aslimu supaya tidak sama dengan orang lain.</p>
  </div>
  <hr class="sep" />
  <label>Atau isi brief manual di bawah ini</label>`;
}

function briefCard() {
  const p = project();
  const b = p.brief;
  return `<section class="card">
    <div class="cardhead"><span class="step">1</span><div>
      <h2>Brief carousel</h2>
      <div class="muted">Mulai dari bank konsep viral di bawah, atau tulis idemu sendiri. Fakta dan harga tulis di kolom fakta supaya AI tidak mengarang.</div>
    </div></div>
    ${konsepPicker(p)}
    <div class="grid g2" style="margin-top:14px">
      ${field('Topik / ide utama *', text('b-topik', b.topik, 'mis. 5 kesalahan pemula jualan di Shopee'))}
      ${field('Niche', text('b-niche', b.niche, 'mis. bisnis online, parenting, properti'))}
      ${field('Target penonton', text('b-penonton', b.penonton, 'mis. ibu rumah tangga yang baru mulai jualan'))}
      ${field('Produk / jasa (bila ada)', text('b-produk', b.produk, 'mis. kelas Shopee Rp49.000'))}
    </div>
    ${formatPicker(p)}
    <div class="grid g4" style="margin-top:16px">
      ${field('Tujuan', select('b-tujuan', TUJUAN, b.tujuan))}
      ${field('Platform', select('b-platform', PLATFORM, b.platform))}
      ${field('Nada bahasa', select('b-nada', NADA, b.nada))}
      ${field('Jumlah slide', select('b-jumlah', [{ id: 'otomatis', label: `Otomatis — ${jumlahSlide({ ...b, jumlah: 'otomatis' })} slide (saran format)` }, ...[5, 6, 7, 8, 9, 10, 11, 12].map((n) => ({ id: n, label: `${n} slide${n >= 8 && n <= 10 ? ' ✓ rentang kuat' : ''}` }))], b.jumlah))}
      ${field('CTA penutup', select('b-cta', CTA_PILIHAN, b.cta))}
      ${field('Kata kunci komen/DM', text('b-kataKunci', b.kataKunci, 'mis. CUAN'))}
    </div>
    <div class="grid g2" style="margin-top:14px">
      ${field('Fakta / poin wajib', area('b-fakta', b.fakta, 'Harga, angka, langkah, atau poin yang WAJIB masuk. Di luar ini AI dilarang mengarang klaim.', 4), '— sumber kebenaran AI')}
      ${field('Kata / klaim yang dihindari', area('b-hindari', b.hindari, 'mis. jangan janji pasti laku, jangan sebut kompetitor', 4))}
    </div>
    <div class="row" style="margin-top:18px">
      <button class="btn" id="generate" type="button" ${busy ? 'disabled' : ''}>${busy === 'carousel' ? '<span class="spin"></span>AI sedang menyusun carousel…' : '✨ Buat carousel lengkap'}</button>
      <button class="ghost" id="genHooks" type="button" ${busy ? 'disabled' : ''}>${busy === 'hooks' ? '<span class="spin"></span>Mencari hook…' : '🪝 Cari 5 hook dulu'}</button>
      <button class="ghost" id="localFrame" type="button">🧩 Kerangka lokal tanpa AI</button>
    </div>
    <p class="muted">Kerangka lokal langsung jadi tanpa internet — strukturnya benar, teksnya tinggal kamu isi. Cocok buat mulai atau saat kuota AI habis.</p>
  </section>`;
}

function hooksCard() {
  const p = project();
  if (!p.hooks.length) return '';
  return `<section class="card">
    <div class="cardhead"><span class="step">2</span><div>
      <h2>Pilih hook cover</h2>
      <div class="muted">Klik satu. Hook terpilih langsung jadi judul cover${p.slides.length ? '' : ' saat carousel dibuat'}. Skor ini perkiraan, bukan jaminan viral.</div>
    </div></div>
    <div class="hooks">${p.hooks.map((h, i) => `
      <button type="button" class="hook ${p.hookPilihan === h.text ? 'on' : ''}" data-hook="${i}">
        <span class="score">${esc(h.skor)}/10</span><b>${esc(h.text)}</b>
        ${h.alasan ? `<div class="muted">${esc(h.alasan)}</div>` : ''}
      </button>`).join('')}</div>
  </section>`;
}

function designCard() {
  const p = project();
  const b = p.brand;
  const daftar = templatesByCategory(gayaFilter);
  const disarankan = recommendedTemplates(p.brief);
  const ukuran = sizeById(p.size);
  return `<section class="card">
    <div class="cardhead"><span class="step">3</span><div>
      <h2>Desain &amp; brand kit</h2>
      <div class="muted">${TEMPLATES.length} gaya, ${TEMPLATES.filter((t) => t.viral).length} di antaranya gaya viral 2026 — tata letak yang benar-benar berbeda, bukan ganti warna. Satu gaya untuk semua slide, dan pratinjaunya digambar mesin render asli memakai cover kamu sendiri.</div>
    </div></div>
    <div class="chips" role="group" aria-label="Saring gaya desain">
      ${KATEGORI_GAYA.map((k) => `
        <button type="button" class="chip ${gayaFilter === k.id ? 'on' : ''}" data-gayafilter="${k.id}">${esc(k.label)} (${templatesByCategory(k.id).length})</button>`).join('')}
    </div>
    ${daftar.some((t) => t.id === p.template) ? '' : `<p class="muted">Gaya yang sedang dipakai: <b>${esc(templateById(p.template).name)}</b> — ada di luar filter ini, slide kamu tidak berubah.</p>`}
    <div class="templates">${daftar.map((t) => `
      <button type="button" class="tpl ${p.template === t.id ? 'on' : ''}" data-template="${t.id}" aria-pressed="${p.template === t.id}">
        <span class="tpl-badges">${t.viral ? '<span class="badge">🔥 Viral</span>' : ''}${disarankan.includes(t.id) ? '<span class="badge rec">★ Disarankan</span>' : ''}</span>
        <canvas data-tpl="${t.id}" width="${Math.round(ukuran.w / 2)}" height="${Math.round(ukuran.h / 2)}"></canvas>
        <span class="tpl-meta">
          <span class="tpl-name">${esc(t.name)}${p.template === t.id ? ' ✓' : ''}</span>
          <span class="tpl-desc">${esc(deskripsiGaya(t))}</span>
        </span>
      </button>`).join('')}</div>
    <p class="muted">★ Disarankan mengikuti format <b>${esc(formatById(p.brief.format).name)}</b> di brief. Pratinjau digambar setengah ukuran supaya ringan di HP; PNG yang diunduh tetap ${ukuran.w}×${ukuran.h} penuh.</p>
    <div class="grid g4" style="margin-top:16px">
      ${field('Ukuran export', select('d-size', SIZES, p.size))}
      ${field('Font', select('d-font', FONTS, b.font))}
      ${field('Handle / username', text('d-handle', b.handle, '@usernamekamu'))}
      ${field('Nama brand (opsional)', text('d-nama', b.nama, 'mis. Onetobot'))}
    </div>
    <div class="grid g4" style="margin-top:14px">
      ${[['warnaLatar', 'Warna latar'], ['warnaUtama', 'Warna utama'], ['warnaAksen', 'Warna aksen']].map(([k, l]) => `
        <div><label>${l} <span class="hint">— kosong = ikut template</span></label>
          <div class="row" style="flex-wrap:nowrap">
            <input type="color" id="d-${k}" value="${esc(b[k] || templateById(p.template)[k === 'warnaLatar' ? 'bg' : k === 'warnaUtama' ? 'accent2' : 'accent'])}" />
            <button class="small" type="button" data-clearcolor="${k}" ${b[k] ? '' : 'disabled'}>Reset</button>
          </div></div>`).join('')}
      <div><label>Mode nyambung (seamless)</label>
        <div class="seg">${[['1', 'Nyala'], ['', 'Mati']].map(([v, l]) =>
          `<button type="button" data-seamless="${v}" class="${(p.seamless !== false) === Boolean(v) ? 'on' : ''}">${l}</button>`).join('')}</div>
      </div>
    </div>
    <p class="muted">Seamless membuat gradasi dan pita aksen berlanjut antar slide saat digeser. Batasnya jujur: yang menyambung latar dan elemennya — foto per slide tetap berdiri sendiri, dan Instagram tetap menampilkan jarak kecil antar slide.</p>
  </section>`;
}

/** Umpan balik langsung field chart: berapa batang yang benar-benar terbaca. */
function chartInfo(s) {
  if (!String(s.data || '').trim()) return 'Kosong = tidak ada chart di slide ini. Isi hanya dengan angkamu sendiri; aplikasi tidak mengarang data.';
  const data = parseChartData(s.data);
  if (!data.length) return '⚠️ Belum ada baris yang terbaca. Pakai pola "Label: 40" — satu baris per batang, desimal koma boleh ("Carousel: 6,9%").';
  const angka = (v) => String(v).replace('.', ',');
  return `✓ ${data.length} batang terbaca: ${data.map((d) => `${d.label} ${angka(d.value)}`).join(' • ')}${data.length >= 6 ? ' (maks 6 batang, sisanya tidak digambar)' : ''}.`;
}

function editorCard() {
  const p = project();
  if (!p.slides.length) {
    return `<section class="card"><div class="cardhead"><span class="step">4</span><div>
      <h2>Editor slide</h2><div class="muted">Belum ada slide. Isi brief di atas lalu klik <b>Buat carousel lengkap</b>, atau <b>Kerangka lokal tanpa AI</b> kalau mau langsung mulai.</div>
    </div></div></section>`;
  }
  const s = slide();
  const warn = textWarning(s);
  return `<section class="card" id="editor">
    <div class="cardhead"><span class="step">4</span><div>
      <h2>Editor slide <span class="pill">${slideIndex + 1} / ${p.slides.length} • ${esc(ROLE_LABEL[s.role] || s.role)}</span>${slideIndex === 1 ? ' <span class="pill pill-hot">🪝 Cover kedua</span>' : ''}</h2>
      <div class="muted">Yang kamu lihat persis yang diunduh: pratinjau dan PNG digambar mesin yang sama, ukuran ${sizeById(p.size).w}×${sizeById(p.size).h}.</div>
    </div></div>
    ${slideIndex === 1 ? '<div class="notice info"><b>Slide ini cover kedua kamu.</b> Instagram sering menampilkannya duluan ke orang yang melewatkan cover, jadi judulnya harus utuh tanpa slide 1: sebut lagi topiknya, ulangi janjinya dari sudut lain, beri jawaban singkatnya. Tanpa "halo", perkenalan, atau "kali ini kita akan bahas".</div>' : ''}
    <div class="editor">
      <div class="previewbox">
        <canvas class="main" id="mainCanvas" width="${sizeById(p.size).w}" height="${sizeById(p.size).h}"></canvas>
        <div class="strip">${p.slides.map((x, i) => `
          <button type="button" class="thumb ${i === slideIndex ? 'on' : ''}" data-slide="${i}" title="Slide ${i + 1}${i === 1 ? ' (cover kedua)' : ''}: ${esc(x.judul)}">
            <i>${i + 1}${i === 1 ? ' 🪝' : ''}</i><canvas data-thumb="${i}" width="${Math.round(sizeById(p.size).w / 4)}" height="${Math.round(sizeById(p.size).h / 4)}"></canvas>
          </button>`).join('')}</div>
        <div class="row">
          <button class="small" id="prevSlide" type="button" ${slideIndex === 0 ? 'disabled' : ''}>← Sebelumnya</button>
          <button class="small" id="nextSlide" type="button" ${slideIndex >= p.slides.length - 1 ? 'disabled' : ''}>Berikutnya →</button>
          <span class="spacer"></span>
          <button class="small" id="pngOne" type="button">⬇ PNG slide ini</button>
        </div>
      </div>
      <div>
        <div class="grid g2">
          ${field('Label kecil (eyebrow)', text('s-eyebrow', s.eyebrow, 'mis. POIN 1 DARI 5'))}
          ${field('Ikon / emoji', text('s-ikon', s.ikon, '💡'))}
        </div>
        <div style="margin-top:12px">${field('Judul', area('s-judul', s.judul, 'Maks 8 kata, besar dan nendang', 2))}</div>
        <div style="margin-top:12px">${field('Isi', area('s-isi', s.isi, 'Satu ide saja. Baris diawali • jadi poin.', 5), '— baris • = poin')}</div>
        <div class="notice ${warn.ok ? 'ok' : 'warn'}" id="textWarn">${warn.ok ? '✓' : '⚠️'} ${esc(warn.pesan)}</div>
        <div class="grid g2">
          ${field('Tata letak slide', select('s-layout', [
            { id: 'standar', label: 'Standar (rata kiri)' },
            { id: 'tengah', label: 'Tengah (kutipan / penekanan)' },
            { id: 'kartu', label: 'Kartu (panel melayang)' },
          ], s.layout))}
          ${field('Peran slide', select('s-role', Object.entries(ROLE_LABEL).map(([id, label]) => ({ id, label })), s.role))}
        </div>
        <div class="chartbox ${p.template === 'data-bukti' || p.brief.format === 'data' || s.data ? 'on' : ''}">
          <label>📊 Data chart slide ini <span class="hint">— satu baris per batang, maks 6, mis. "Carousel: 6,9%"</span></label>
          <textarea id="s-data" rows="3" placeholder="Contoh pola (ganti dengan angkamu sendiri):&#10;Carousel: 6,9%&#10;Minggu lalu: 12&#10;Minggu ini: 19">${esc(s.data)}</textarea>
          <p class="muted" id="chartInfo" style="margin:8px 0 0">${esc(chartInfo(s))}</p>
          ${p.template === 'data-bukti'
            ? '<p class="muted" style="margin:6px 0 0">Gaya <b>Data &amp; Bukti</b> sedang dipakai, jadi chart ini langsung digambar di pratinjau. Sebut sumber dan periodenya di isi slide supaya bisa dipercaya.</p>'
            : `<p class="muted" style="margin:6px 0 0">Chart hanya digambar gaya <b>Data &amp; Bukti</b>. Di gaya ${esc(templateById(p.template).name)} data ini tetap tersimpan di slide, tapi tidak tampil.</p>
               <div class="row" style="margin-top:10px"><button class="small" type="button" data-usegaya="data-bukti">📊 Pakai gaya Data &amp; Bukti</button></div>`}
        </div>
        <label style="margin-top:14px">Tulis ulang slide ini dengan AI</label>
        <div class="row">
          ${[['singkat', '✂️ Lebih singkat'], ['nendang', '🔥 Lebih nendang'], ['santai', '😊 Lebih santai']]
            .map(([v, l]) => `<button class="ghost" type="button" data-rewrite="${v}" ${busy ? 'disabled' : ''}>${busy === 'rewrite' ? 'Menulis…' : l}</button>`).join('')}
        </div>
        <hr class="sep" />
        <h3>🖼️ Foto slide ini</h3>
        <p class="muted">Upload foto sendiri atau gambar hasil AI. Foto dipotong rapi memenuhi slide dan diberi overlay gelap otomatis supaya teks tetap terbaca. Aplikasi ini tidak men-generate gambar sendiri — prompt-nya dibikinkan, gambarnya dibuat di Gemini/Flow/ChatGPT, lalu diupload balik ke sini.</p>
        <div class="row">
          <label class="ghost" style="display:inline-block;margin:0">⬆ Upload foto slide ini
            <input id="photoInput" type="file" accept="image/*" hidden /></label>
          ${s.image ? '<button class="small danger" id="removePhoto" type="button">Hapus foto</button>' : '<span class="muted">Belum ada foto — slide memakai desain template.</span>'}
        </div>
        <div style="margin-top:12px">${field('Prompt gambar AI slide ini', area('s-promptGambar', s.promptGambar, 'Prompt gambar tanpa teks…', 4))}</div>
        <div class="row" style="margin-top:10px">
          <button class="small" id="copyImgPrompt" type="button">📋 Salin prompt gambar</button>
          <button class="small" id="regenImgPrompt" type="button">↺ Bikinkan ulang dari isi slide</button>
        </div>
        <hr class="sep" />
        <h3>Susun slide</h3>
        <div class="row">
          <button class="small" id="addSlide" type="button">＋ Slide baru</button>
          <button class="small" id="dupSlide" type="button">⧉ Duplikat</button>
          <button class="small" id="moveLeft" type="button" ${slideIndex === 0 ? 'disabled' : ''}>← Geser kiri</button>
          <button class="small" id="moveRight" type="button" ${slideIndex >= p.slides.length - 1 ? 'disabled' : ''}>Geser kanan →</button>
          <button class="small danger" id="delSlide" type="button" ${p.slides.length <= 2 ? 'disabled' : ''}>Hapus slide</button>
        </div>
      </div>
    </div>
  </section>`;
}

/**
 * Isi panel skor dipisah dari kartunya supaya bisa diganti di tempat
 * selagi pengguna mengetik di editor: tidak ada render() penuh, jadi
 * kursor dan fokus tidak pernah hilang, dan <details> riset di bawahnya
 * tidak menutup sendiri.
 */
function scoreInner(p) {
  const sk = carouselScore(p);
  const warna = sk.total >= 70 ? '#34d399' : sk.total >= 55 ? '#fcd34d' : sk.total >= 40 ? '#fb923c' : '#ec4899';
  const bar = (i) => {
    const pct = i.maks ? Math.round((i.skor / i.maks) * 100) : 0;
    return `<div class="bar">
      <div class="row" style="gap:8px"><b>${esc(i.nama)}</b><span class="spacer"></span><span class="barscore">${i.skor}<small>/${i.maks}</small></span></div>
      <div class="track" role="img" aria-label="${esc(i.nama)} ${i.skor} dari ${i.maks}"><div class="fill ${pct >= 75 ? 'ok' : pct >= 50 ? 'mid' : 'low'}" style="width:${pct}%"></div></div>
      <div class="muted">${esc(i.pesan)}</div>
    </div>`;
  };
  return `<div class="scoregrid">
      <div class="scoreleft">
        <div class="scorering" style="--pct:${sk.total};--ring:${warna}">
          <div class="scorecore"><div><b>${sk.total}</b><small>/100</small></div></div>
        </div>
        <div class="scorelabel">${esc(sk.label)}</div>
        <p class="muted" style="margin:6px 0 0">Format ${esc(formatById(p.brief.format).name)}<br>${p.slides.length} slide • gaya ${esc(templateById(p.template).name)}</p>
      </div>
      <div class="bars">${sk.items.map(bar).join('')}</div>
    </div>
    <h3 style="margin-top:20px">🎯 Yang paling menaikkan skor</h3>
    <ul class="saran">${sk.saran.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="notice warn">⚠️ <b>Ini perkiraan, bukan jaminan viral.</b> ${esc(sk.catatan)} Mesin bisa mengecek hook, panjang teks, dan struktur — ia tidak tahu apakah isimu benar-benar dibutuhkan penonton niche kamu. Skor 90 dengan topik yang tidak dicari orang tetap sepi; yang membuktikan hanya angka simpanan dan bagikan setelah kamu posting.</div>`;
}

function scoreCard() {
  const p = project();
  if (!p.slides.length) return '';
  return `<section class="card" id="skor">
    <div class="cardhead"><span class="step">5</span><div>
      <h2>Skor carousel</h2>
      <div class="muted">Dicek dari hal yang bisa diukur mesin: hook, cover kedua, kepadatan teks, jumlah slide, satu CTA, konsistensi dan loop. Angkanya ikut berubah selagi kamu mengedit slide di atas.</div>
    </div></div>
    <div id="scoreBody">${scoreInner(p)}</div>
    <details>
      <summary>📚 Dasar risetnya, apa adanya beserta batasnya</summary>
      <p class="muted">Sumber: ${RISET_VIRAL.sumber.map(esc).join(' • ')}</p>
      <ul class="saran">${RISET_VIRAL.poin.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="muted"><b>Batasnya:</b> ${esc(RISET_VIRAL.batas)} Angka di atas dipakai untuk menentukan struktur dan skor, bukan dijanjikan sebagai hasil akun kamu.</p>
    </details>
  </section>`;
}

/** Skor dan catatan mixed-format diperbarui di tempat, setelah ketikan reda. */
let scoreTimer;
function refreshScoreNanti() {
  clearTimeout(scoreTimer);
  scoreTimer = setTimeout(() => {
    const p = project();
    const el = $('#scoreBody');
    if (el && p.slides.length) el.innerHTML = scoreInner(p);
    const tip = $('#mixedTip');
    if (tip && p.slides.length) tip.textContent = mixedFormatTip(p);
  }, 450);
}

function bubbleCard() {
  const p = project();
  if (!p.slides.length) return '';
  const belum = p.slides.filter((s) => !s.image).length;
  return `<section class="card">
    <div class="cardhead"><span class="step">6</span><div>
      <h2>🫧 Prompt Bubble gambar</h2>
      <div class="muted">Semua prompt gambar (${p.slides.length} slide, ${belum} belum berfoto) dibawa bubble melayang di atas Gemini/Flow. Klik <b>Selesai, Lanjut</b> dan prompt berikutnya langsung tersalin — tidak perlu bolak-balik tab.</div>
    </div></div>
    <div class="row">
      <button class="btn" id="openBubble" type="button">🫧 Buka Prompt Bubble + Gemini</button>
      <button class="ghost" id="openBubbleOnly" type="button">Bubble saja</button>
    </div>
    <p class="muted">Jujur soal batas browser: website tidak boleh mengisi kolom website lain, jadi kamu menekan <b>Ctrl+V</b> sekali per prompt. Bubble melayang asli butuh Chrome/Edge desktop; di HP/Safari/Firefox muncul panel di halaman ini. Tab studio jangan ditutup selama bubble dipakai. Gaya gambar AI bisa berubah antar slide — prompt-nya sudah dikunci satu gaya, tapi tetap periksa hasilnya.</p>
  </section>`;
}

function exportCard() {
  const p = project();
  if (!p.slides.length) return '';
  return `<section class="card">
    <div class="cardhead"><span class="step">7</span><div>
      <h2>Caption &amp; export</h2>
      <div class="muted">Nama file sudah urut 01-, 02-, dst supaya tidak salah urutan saat upload ke ${esc(p.brief.platform)}.</div>
    </div></div>
    <div class="grid g2">
      ${field('Caption', area('e-caption', p.caption, 'Caption siap posting…', 6))}
      <div>${field('Hashtag', area('e-hashtag', p.hashtag, '#hashtag', 3))}
        <div class="row" style="margin-top:10px">
          <button class="ghost" id="copyCaption" type="button">📋 Salin caption + hashtag</button>
        </div>
        <p class="muted">Periksa lagi harga, angka, dan janji di caption sebelum posting — AI bisa salah, akunmu yang menanggung.</p>
      </div>
    </div>
    <div class="notice info">🎬 <b>Campuran gambar + klip video (mixed-format):</b> <span id="mixedTip">${esc(mixedFormatTip(p))}</span></div>
    <div class="row" style="margin-top:16px">
      <button class="btn" id="zipAll" type="button" ${busy ? 'disabled' : ''}>${busy === 'zip' ? '<span class="spin"></span>Menggambar semua slide…' : `⬇ Unduh semua ${p.slides.length} slide (ZIP PNG + caption)`}</button>
      <button class="ghost" id="mdExport" type="button">⬇ Naskah .md</button>
      <button class="ghost" id="jsonExport" type="button">⬇ Proyek .json</button>
    </div>
  </section>`;
}

function promptCard() {
  if (!promptPanel) return '';
  return `<section class="card" id="promptPanel">
    <div class="cardhead"><span class="step">📋</span><div>
      <h2>${esc(promptPanel.title)}</h2>
      <div class="muted"><b>1.</b> Salin prompt ini. <b>2.</b> Tempel ke Gemini, Claude, atau ChatGPT gratis. <b>3.</b> Tempel jawabannya balik ke kotak bawah — slide tersusun otomatis.</div>
    </div></div>
    ${promptPanel.error ? `<div class="notice warn">${esc(promptPanel.error)}</div>` : ''}
    <textarea id="promptText" rows="9" readonly>${esc(promptPanel.prompt)}</textarea>
    <div class="row" style="margin-top:12px">
      <button class="btn" id="copyPrompt" type="button">📋 Salin prompt</button>
      <button class="ghost" data-open="${GEMINI_URL}" type="button">↗ Gemini</button>
      <button class="ghost" data-open="${CLAUDE_URL}" type="button">↗ Claude</button>
      <button class="ghost" data-open="${CHATGPT_URL}" type="button">↗ ChatGPT</button>
      <span class="spacer"></span>
      <button class="small" id="closePrompt" type="button">Tutup</button>
    </div>
    <div style="margin-top:16px">${field('Tempel hasil AI di sini', area('pasteResult', '', 'Tempel jawaban AI apa adanya — pagar ```json dan basa-basi di sekitarnya dibersihkan otomatis.', 6))}</div>
    <div class="row" style="margin-top:10px">
      <button class="btn" id="applyPaste" type="button">✨ Susun jadi slide</button>
    </div>
    <div id="pasteError"></div>
  </section>`;
}

function render() {
  const p = project();
  $('#app').innerHTML = `<div class="wrap">
    <header class="top">
      <div class="logo">🎠</div>
      <h1>CarouselAI Studio <small>by Onetobot — satu ide jadi carousel siap posting</small></h1>
      <span class="spacer"></span>
      <span class="pill">${settings.mode === 'prompt' ? 'Mode prompt saja' : apiKey() ? `${providerName()} terhubung` : 'Tanpa key pun jalan'}</span>
    </header>

    <section class="card" style="margin-top:0">
      <div class="row">
        <div style="flex:1;min-width:210px"><label>Proyek carousel</label>
          <select id="projectSelect">${projects.map((x) => `<option value="${x.id}" ${x.id === activeId ? 'selected' : ''}>${esc(x.brief?.topik || x.name)} (${x.slides.length} slide)</option>`).join('')}</select>
        </div>
        <div class="row" style="align-self:flex-end">
          <button class="small" id="newProject" type="button">＋ Baru</button>
          <button class="small" id="dupProject" type="button">⧉ Duplikat</button>
          <label class="small" style="margin:0;cursor:pointer">⬆ Import JSON<input id="importJson" type="file" accept="application/json,.json" hidden /></label>
          <button class="small danger" id="delProject" type="button" ${projects.length <= 1 ? 'disabled' : ''}>Hapus</button>
        </div>
      </div>
      <p class="muted" style="margin:10px 0 0">Proyek tersimpan otomatis di browser ini. Pindah HP/laptop? Export JSON lalu import di sana. Bersihkan data browser = proyek lokal ikut hilang, jadi export yang penting.</p>
    </section>

    ${notice ? `<div class="notice ${notice.kind}">${esc(notice.text)}</div>` : ''}
    ${settingsCard()}
    ${briefCard()}
    ${promptCard()}
    ${hooksCard()}
    ${designCard()}
    ${editorCard()}
    ${scoreCard()}
    ${bubbleCard()}
    ${exportCard()}
    <footer>CarouselAI Studio by Onetobot v1.4.0<br>
    AI membantu menyusun, kamu yang memutuskan. Periksa harga, angka, dan klaim sebelum posting — dan jangan pakai foto/karya orang tanpa izin.</footer>
  </div>`;
  bind();
  paintAll();
}

// ------------------------------------------------------------------ aksi
function requireTopic() {
  if (project().brief.topik.trim()) return true;
  toast('Isi topik/ide utamanya dulu — satu kalimat jelas sudah cukup.', true);
  $('#b-topik')?.focus();
  $('#b-topik')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return false;
}

function bind() {
  const p = project();

  // proyek
  $('#projectSelect').onchange = (e) => { activeId = e.target.value; slideIndex = 0; promptPanel = null; notice = null; save(); render(); };
  $('#newProject').onclick = () => {
    const fresh = newProject({ brand: { ...p.brand }, template: p.template, size: p.size });
    projects.unshift(fresh); activeId = fresh.id; slideIndex = 0; promptPanel = null; notice = null;
    save(); render(); toast('Proyek baru siap. Brand kit kamu ikut terbawa.');
  };
  $('#dupProject').onclick = () => {
    const copy = JSON.parse(JSON.stringify(p));
    copy.id = uid(); copy.name = `${p.name} (salinan)`;
    copy.brief.topik = p.brief.topik ? `${p.brief.topik} (salinan)` : '';
    copy.slides.forEach((s) => { s.id = uid(); });
    projects.unshift(copy); activeId = copy.id; save(); render(); toast('Proyek diduplikat.');
  };
  $('#delProject').onclick = () => {
    if (!confirm(`Hapus proyek "${p.brief.topik || p.name}" beserta ${p.slides.length} slide-nya? Ini tidak bisa dibatalkan.`)) return;
    projects = projects.filter((x) => x.id !== p.id);
    activeId = projects[0].id; slideIndex = 0; save(); render(); toast('Proyek dihapus.');
  };
  $('#importJson').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const imported = data?.slides ? data : data?.project;
      if (!imported || !Array.isArray(imported.slides) || !imported.brief) throw new Error('bentuk');
      // Export v1.0 juga harus masuk: format/loop/data chart dilengkapi.
      const fresh = normalizeProject(imported);
      fresh.id = uid();
      fresh.slides.forEach((s) => { s.id = uid(); });
      projects.unshift(fresh); activeId = fresh.id; slideIndex = 0; save(); render();
      toast(`Proyek terimport: ${fresh.slides.length} slide.`);
    } catch {
      toast('File itu bukan export proyek CarouselAI yang valid. Pilih file .json hasil tombol "Proyek .json".', true);
    }
  };

  // pengaturan (Groq saja; key/model disimpan lewat tombol Simpan)
  $$('[data-mode]').forEach((b) => { b.onclick = () => { settings.mode = b.dataset.mode; save(); render(); }; });
  const keyEl = $('#groqKey');
  if (keyEl) keyEl.oninput = () => { draftKey = keyEl.value; };
  const modelEl = $('#groqModel');
  if (modelEl) modelEl.oninput = () => { draftModel = modelEl.value; };
  $$('[data-show]').forEach((b) => {
    b.onclick = () => {
      const el = $(`#${b.dataset.show}`);
      el.type = el.type === 'password' ? 'text' : 'password';
      b.textContent = el.type === 'password' ? 'Lihat' : 'Sembunyi';
    };
  });
  const simpanKey = () => {
    settings.groqKey = (draftKey ?? settings.groqKey ?? '').trim();
    const model = (draftModel ?? settings.groqModel ?? '').trim();
    settings.groqModel = !model || MODEL_PENSIUN.includes(model) ? GROQ_MODELS[0] : model;
    draftKey = null;
    draftModel = null;
    save();
  };
  $('#saveKey').onclick = () => {
    simpanKey();
    render();
    toast(settings.groqKey
      ? '✓ API key Groq tersimpan di browser ini.'
      : 'Key kosong — tidak ada yang disimpan. Tempel key Groq dulu, atau pakai mode Prompt Saja.', !settings.groqKey);
  };
  $('#clearKeys').onclick = () => {
    settings.groqKey = '';
    draftKey = null;
    save(); render();
    toast('API key Groq dihapus dari browser ini.');
  };
  $('#testKey').onclick = async () => {
    simpanKey(); // tes selalu memakai key/model yang terlihat di kolom
    if (!apiKey()) { render(); toast('Key Groq masih kosong. Tempel key gratisnya dulu, klik Simpan API Key, atau pakai mode Prompt Saja.', true); return; }
    busy = 'test'; render();
    try {
      await callAi('', 'test');
      notice = { kind: 'ok', text: `✓ Koneksi Groq berhasil dengan model ${apiModel()}. API key tersimpan dan AI siap menyusun carousel.` };
    } catch (err) {
      notice = { kind: 'bad', text: err.message || 'Tes koneksi gagal.' };
    }
    busy = ''; render();
  };

  // brief
  for (const k of Object.keys(p.brief)) {
    const el = $(`#b-${k}`);
    if (!el) continue;
    el.oninput = () => { p.brief[k] = el.value; save(); };
    // Tujuan mengubah saran gaya format Otomatis, jadi panelnya disegarkan.
    el.onchange = () => { p.brief[k] = el.value; save(); if (k === 'tujuan') render(); };
  }
  // Format, loop, dan filter: semuanya tombol, jadi render ulang aman —
  // isi kolom brief sudah tersimpan tiap ketikan di atas.
  $$('[data-formatgoal]').forEach((b) => { b.onclick = () => { formatGoal = b.dataset.formatgoal; render(); }; });
  $$('[data-format]').forEach((b) => {
    b.onclick = () => {
      if (p.brief.format === b.dataset.format) return;
      p.brief.format = b.dataset.format;
      save(); render();
      const f = formatById(p.brief.format);
      toast(`Format ${f.name} dipilih. Slide dan gaya yang ada tidak diganti sendiri — buat ulang carouselnya untuk struktur barunya.`);
    };
  });
  $$('[data-loop]').forEach((b) => { b.onclick = () => { p.brief.loop = b.dataset.loop; save(); render(); }; });
  // Satu jalur untuk semua tombol "pakai gaya ini": panel format dan kotak
  // chart di editor. Gaya hanya berubah karena klik, tidak pernah sendiri.
  $$('[data-usegaya]').forEach((b) => {
    b.onclick = () => {
      p.template = b.dataset.usegaya;
      save(); render();
      toast(`Gaya ${templateById(p.template).name} dipakai untuk semua slide.`);
    };
  });
  $$('[data-gayafilter]').forEach((b) => { b.onclick = () => { gayaFilter = b.dataset.gayafilter; render(); }; });
  // bank konsep viral
  const pakaiKonsep = (id, buatKerangka = false) => {
    const konsep = konsepById(id);
    if (!konsep) return;
    const briefTerisi = p.brief.topik.trim() && p.brief.konsepId !== id;
    if (briefTerisi && !confirm(`Pakai konsep "${konsep.judul}"?\n\nIsi brief saat ini (topik, format, CTA, fakta) akan diganti isi konsep. Slide yang sudah ada ${buatKerangka ? 'akan diganti kerangka baru' : 'tidak dihapus'}.`)) return;
    if (!briefTerisi && buatKerangka && p.slides.length
      && !confirm('Buat kerangka slide dari konsep ini? Slide saat ini akan diganti kerangka baru.')) return;
    p.brief = briefDariKonsep(konsep, p.brief);
    p.template = konsep.gaya;
    p.hookPilihan = konsep.judul;
    p.name = konsep.judul.slice(0, 60);
    konsepPreviewId = id;
    if (buatKerangka) {
      const r = localFramework(p.brief);
      p.slides = r.slides; p.hooks = r.hooks; p.caption = r.caption; p.hashtag = r.hashtag; p.sumber = r.sumber;
      slideIndex = 0; promptPanel = null;
      notice = { kind: 'info', text: `Konsep "${konsep.judul}" dipakai dan kerangka ${r.slides.length} slide jadi tanpa AI. Ganti bagian [kurung] dan isi data aslimu di editor, atau klik "Buat carousel lengkap" bila mau AI yang menuliskan.` };
    } else {
      notice = { kind: 'ok', text: `Konsep "${konsep.judul}" dipakai: brief, format ${formatById(konsep.format).name}, ${konsep.slide} slide, dan gaya ${templateById(konsep.gaya).name} sudah terisi. Ganti bagian [kurung], lengkapi fakta aslimu, lalu klik "Buat carousel lengkap".` };
    }
    save(); render();
    $(buatKerangka ? '#editor' : '#b-topik')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  $$('[data-konsepkategori]').forEach((b) => { b.onclick = () => { konsepKategori = b.dataset.konsepkategori; konsepShowAll = false; render(); }; });
  $$('[data-konsephasil]').forEach((b) => { b.onclick = () => { konsepHasil = b.dataset.konsephasil; konsepShowAll = false; render(); }; });
  $$('[data-konseppreview]').forEach((b) => {
    b.onclick = () => {
      konsepPreviewId = konsepPreviewId === b.dataset.konseppreview ? '' : b.dataset.konseppreview;
      render();
      if (konsepPreviewId) $('.konsepdetail')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  });
  $$('[data-konseppakai]').forEach((b) => { b.onclick = () => pakaiKonsep(b.dataset.konseppakai, false); });
  $$('[data-konsepkerangka]').forEach((b) => { b.onclick = () => pakaiKonsep(b.dataset.konsepkerangka, true); });
  const konsepShowAllBtn = $('#konsepShowAll');
  if (konsepShowAllBtn) konsepShowAllBtn.onclick = () => { konsepShowAll = !konsepShowAll; render(); };
  const konsepSearch = $('#konsepSearch');
  if (konsepSearch) konsepSearch.oninput = () => {
    konsepQuery = konsepSearch.value;
    // Pencarian bersifat global: saringan kategori/hasil direset supaya
    // pengguna tidak mengira konsepnya tidak ada padahal tersaring.
    if (konsepQuery.trim()) { konsepKategori = 'semua'; konsepHasil = 'Semua'; }
    konsepShowAll = false;
    const pos = konsepSearch.selectionStart;
    render();
    const el = $('#konsepSearch');
    el?.focus();
    try { el?.setSelectionRange(pos, pos); } catch { /* input search di sebagian browser */ }
  };
  $('#generate').onclick = () => {
    if (!requireTopic()) return;
    notice = null;
    runAi({
      kind: 'carousel',
      title: 'Prompt carousel lengkap — salin ke AI gratis',
      prompt: buildCarouselPrompt(p.brief, p.hookPilihan),
      apply: applyCarousel,
    });
  };
  $('#genHooks').onclick = () => {
    if (!requireTopic()) return;
    if (!useApi()) {
      p.hooks = localHooks(p.brief); save();
      showPrompt('hooks', 'Prompt 5 hook — atau pakai hook lokal di bawah', buildHooksPrompt(p.brief),
        'Tanpa key, 5 hook kerangka lokal sudah saya tampilkan di bawah panel ini. Mau hook yang lebih tajam? Salin prompt ini ke AI gratis lalu tempel hasilnya.');
      return;
    }
    runAi({
      kind: 'hooks', title: 'Prompt 5 hook — salin ke AI gratis', prompt: buildHooksPrompt(p.brief),
      apply: (t) => { const r = parseHooks(t); if (r.ok) { p.hooks = r.hooks; promptPanel = null; } return r; },
    });
  };
  $('#localFrame').onclick = () => {
    if (!requireTopic()) return;
    const r = localFramework(p.brief);
    p.slides = r.slides; p.hooks = r.hooks; p.caption = r.caption; p.hashtag = r.hashtag; p.sumber = r.sumber;
    p.name = p.brief.topik.slice(0, 60); slideIndex = 0; promptPanel = null;
    notice = { kind: 'info', text: `Kerangka lokal ${r.slides.length} slide jadi tanpa AI. Strukturnya sudah benar — sekarang isi teks tiap slide di editor, atau klik "Buat carousel lengkap" bila mau AI yang menuliskan.` };
    save(); render();
    $('#editor')?.scrollIntoView({ behavior: 'smooth' });
  };

  // panel prompt
  if (promptPanel) {
    $('#copyPrompt').onclick = async () => toast(await copyText(promptPanel.prompt)
      ? 'Prompt tersalin. Tempel ke Gemini/Claude/ChatGPT, lalu bawa jawabannya balik ke sini.'
      : 'Browser menolak salin otomatis. Klik kotak prompt, Ctrl+A lalu Ctrl+C.', false);
    $$('[data-open]').forEach((b) => {
      b.onclick = async () => { await copyText(promptPanel.prompt); window.open(b.dataset.open, '_blank', 'noopener'); toast('Prompt tersalin — tinggal Ctrl+V di sana.'); };
    });
    $('#closePrompt').onclick = () => { promptPanel = null; render(); };
    $('#applyPaste').onclick = () => {
      const text = $('#pasteResult').value;
      if (!text.trim()) { toast('Kotak hasilnya masih kosong. Tempel jawaban AI dulu.', true); return; }
      let r;
      if (promptPanel.kind === 'hooks') {
        r = parseHooks(text);
        if (r.ok) { p.hooks = r.hooks; promptPanel = null; }
      } else if (promptPanel.kind === 'rewrite') {
        r = parseSlideRewrite(text);
        if (r.ok) {
          const target = p.slides.find((s) => s.id === promptPanel.slideId) || slide();
          Object.assign(target, r.patch); promptPanel = null;
        }
      } else r = applyCarousel(text);
      if (!r.ok) {
        // Tempelan pengguna TIDAK dihapus — dia bisa memperbaikinya di tempat.
        $('#pasteError').innerHTML = `<div class="notice bad">${esc(r.error)}</div>`;
        return;
      }
      save(); render(); toast('Berhasil disusun. Cek hasilnya di editor.');
    };
  }

  // hook
  $$('[data-hook]').forEach((b) => {
    b.onclick = () => {
      const hook = p.hooks[Number(b.dataset.hook)];
      p.hookPilihan = hook.text;
      if (p.slides[0]) { p.slides[0].judul = hook.text; slideIndex = 0; }
      save(); render();
      toast(p.slides.length ? 'Hook dipasang jadi judul cover.' : 'Hook dipilih — sekarang klik "Buat carousel lengkap".');
    };
  });

  // desain
  $$('[data-template]').forEach((b) => { b.onclick = () => { p.template = b.dataset.template; save(); render(); }; });
  $$('[data-seamless]').forEach((b) => { b.onclick = () => { p.seamless = Boolean(b.dataset.seamless); save(); render(); }; });
  $('#d-size').onchange = (e) => { p.size = e.target.value; save(); render(); };
  $('#d-font').onchange = (e) => { p.brand.font = e.target.value; save(); render(); };
  for (const k of ['handle', 'nama']) {
    $(`#d-${k}`).oninput = (e) => { p.brand[k] = e.target.value; save(); paintAll('thumb'); paintTemplatesNanti(); };
  }
  for (const k of ['warnaLatar', 'warnaUtama', 'warnaAksen']) {
    $(`#d-${k}`).oninput = (e) => { p.brand[k] = e.target.value; save(); paintAll('thumb'); paintTemplatesNanti(); };
    $(`#d-${k}`).onchange = () => render();
  }
  $$('[data-clearcolor]').forEach((b) => { b.onclick = () => { p.brand[b.dataset.clearcolor] = ''; save(); render(); }; });

  if (!p.slides.length) return;
  const s = slide();

  // editor
  $$('[data-slide]').forEach((b) => { b.onclick = () => { slideIndex = Number(b.dataset.slide); render(); }; });
  $('#prevSlide').onclick = () => { slideIndex = Math.max(0, slideIndex - 1); render(); };
  $('#nextSlide').onclick = () => { slideIndex = Math.min(p.slides.length - 1, slideIndex + 1); render(); };
  for (const k of ['eyebrow', 'ikon', 'judul', 'isi', 'data', 'promptGambar']) {
    const el = $(`#s-${k}`);
    el.oninput = () => {
      s[k] = el.value; save();
      // Hanya slide ini yang digambar ulang; skor diperbarui di tempat
      // setelah ketikan reda, pratinjau template menyusul bila ini cover.
      paintAll('utama');
      if (slideIndex === 0) paintTemplatesNanti();
      refreshScoreNanti();
      if (k === 'data') $('#chartInfo').textContent = chartInfo(s);
      if (k === 'judul' || k === 'isi') {
        const w = textWarning(s);
        const box = $('#textWarn');
        box.className = `notice ${w.ok ? 'ok' : 'warn'}`;
        box.textContent = `${w.ok ? '✓' : '⚠️'} ${w.pesan}`;
      }
    };
  }
  $('#s-layout').onchange = (e) => { s.layout = e.target.value; save(); paintAll('utama'); if (slideIndex === 0) paintTemplatesNanti(); };
  $('#s-role').onchange = (e) => { s.role = e.target.value; save(); render(); };

  $$('[data-rewrite]').forEach((b) => {
    b.onclick = () => runAi({
      kind: 'rewrite',
      title: `Prompt tulis ulang slide ${slideIndex + 1}`,
      prompt: buildRewritePrompt(p.brief, s, b.dataset.rewrite),
      slideId: s.id,
      apply: (t) => { const r = parseSlideRewrite(t); if (r.ok) { Object.assign(s, r.patch); promptPanel = null; } return r; },
    });
  });

  $('#photoInput').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      s.image = await compressPhoto(file);
      imageCache.delete(s.image);
      save(); render(); toast('Foto terpasang dan dikompres supaya penyimpanan browser awet.');
    } catch {
      toast('Foto itu tidak bisa dibaca browser. Pakai JPG/PNG/WebP biasa, lalu coba lagi.', true);
    }
  };
  const removePhoto = $('#removePhoto');
  if (removePhoto) removePhoto.onclick = () => { s.image = ''; save(); render(); };
  $('#copyImgPrompt').onclick = async () => toast(await copyText(s.promptGambar)
    ? 'Prompt gambar tersalin. Tempel ke Gemini/Flow, unduh gambarnya, upload balik ke slide ini.'
    : 'Browser menolak salin otomatis. Salin manual dari kotaknya.', false);
  $('#regenImgPrompt').onclick = () => {
    s.visual = s.visual || s.judul;
    s.promptGambar = imagePromptFor(s, p.brief, slideIndex, p.slides.length, templateById(p.template));
    save(); render(); toast('Prompt gambar dibikinkan ulang dari isi slide.');
  };

  $('#addSlide').onclick = () => {
    if (p.slides.length >= 20) { toast('20 slide sudah lebih dari batas carousel Instagram (20). Hapus yang tidak perlu dulu.', true); return; }
    const fresh = newSlide('isi', { eyebrow: 'Poin baru', judul: 'Judul slide baru', isi: 'Satu ide saja di sini.', ikon: '💡' });
    fresh.promptGambar = imagePromptFor(fresh, p.brief, slideIndex + 1, p.slides.length + 1, templateById(p.template));
    p.slides.splice(slideIndex + 1, 0, fresh); slideIndex += 1; save(); render();
  };
  $('#dupSlide').onclick = () => {
    const copy = { ...JSON.parse(JSON.stringify(s)), id: uid() };
    p.slides.splice(slideIndex + 1, 0, copy); slideIndex += 1; save(); render();
  };
  const move = (dir) => {
    const to = slideIndex + dir;
    if (to < 0 || to >= p.slides.length) return;
    [p.slides[slideIndex], p.slides[to]] = [p.slides[to], p.slides[slideIndex]];
    slideIndex = to; save(); render();
  };
  $('#moveLeft').onclick = () => move(-1);
  $('#moveRight').onclick = () => move(1);
  $('#delSlide').onclick = () => {
    if (!confirm(`Hapus slide ${slideIndex + 1} "${s.judul}"?`)) return;
    p.slides.splice(slideIndex, 1);
    slideIndex = Math.max(0, Math.min(slideIndex, p.slides.length - 1));
    save(); render();
  };

  $('#pngOne').onclick = async () => {
    try {
      download(await slidePng(slideIndex), exportFileName(p, slideIndex));
      toast(`PNG slide ${slideIndex + 1} diunduh (${sizeById(p.size).w}×${sizeById(p.size).h}).`);
    } catch (err) { toast(err.message, true); }
  };

  // bubble
  const openBubble = async (withGemini) => {
    const queue = buildImageQueue(p);
    if (!queue.length) { toast('Belum ada slide untuk dibikinkan gambar.', true); return; }
    bubble?.close();
    bubble = createBubble({ queue, onToast: toast, onClose: () => { bubble = null; } });
    // Bubble dulu, tab tujuan kemudian — urutan ini yang lolos pemblokir popup.
    const kind = await bubble.open();
    await bubble.copyCurrent();
    if (withGemini) window.open(GEMINI_URL, '_blank', 'noopener');
    toast(kind === 'pip'
      ? 'Bubble melayang terbuka dan prompt gambar pertama tersalin. Ctrl+V di Gemini.'
      : 'Browser ini tidak mendukung bubble melayang asli, jadi panelnya dibuka di halaman ini. Prompt pertama sudah tersalin.');
  };
  $('#openBubble').onclick = () => openBubble(true);
  $('#openBubbleOnly').onclick = () => openBubble(false);

  // export
  $('#e-caption').oninput = (e) => { p.caption = e.target.value; save(); };
  $('#e-hashtag').oninput = (e) => { p.hashtag = e.target.value; save(); };
  $('#copyCaption').onclick = async () => toast(await copyText(`${p.caption}\n\n${p.hashtag}`.trim())
    ? 'Caption + hashtag tersalin. Tinggal tempel saat posting.'
    : 'Browser menolak salin otomatis. Salin manual dari kotaknya.', false);
  $('#zipAll').onclick = async () => {
    busy = 'zip'; render();
    try {
      const files = [];
      for (let i = 0; i < p.slides.length; i++) {
        files.push({ name: exportFileName(p, i), data: new Uint8Array(await (await slidePng(i)).arrayBuffer()) });
      }
      files.push({ name: 'caption.txt', data: new TextEncoder().encode(`${p.caption}\n\n${p.hashtag}\n`) });
      files.push({ name: 'naskah.md', data: new TextEncoder().encode(projectToMarkdown(p)) });
      download(new Blob([makeZip(files)], { type: 'application/zip' }), `${slugify(p.brief.topik || p.name)}-carousel.zip`);
      busy = ''; render();
      toast(`ZIP berisi ${p.slides.length} PNG urut + caption diunduh. Upload ke ${p.brief.platform} mulai dari 01-.`);
    } catch (err) {
      busy = ''; render();
      toast(err.message || 'Export ZIP gagal. Coba unduh PNG per slide dulu, atau ganti foto yang sangat besar.', true);
    }
  };
  $('#mdExport').onclick = () => download(new Blob([projectToMarkdown(p)], { type: 'text/markdown' }), `${slugify(p.brief.topik || p.name)}.md`);
  $('#jsonExport').onclick = () => download(
    new Blob([JSON.stringify({ app: 'carouselai-studio', version: '1.4.0', project: p }, null, 2)], { type: 'application/json' }),
    `${slugify(p.brief.topik || p.name)}-proyek.json`,
  );
}

/** Foto dikecilkan sebelum disimpan — localStorage hanya sekitar 5 MB. */
async function compressPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const max = 1440;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.84);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// ------------------------------------------------------------------ gerbang akses
async function boot() {
  let required = false;
  try {
    const res = await fetch('/api/access');
    if (res.ok) required = Boolean((await res.json()).required);
  } catch { /* dibuka tanpa server (mis. file lokal): aplikasi tetap jalan */ }
  if (required && !load(LS.access, '')) {
    $('#app').innerHTML = `<div class="wrap"><section class="card gate">
      <div class="logo" style="margin-bottom:14px">🎠</div>
      <h1>CarouselAI Studio</h1>
      <p class="muted">Masukkan kode akses dari checkout kamu. Sekali saja — browser ini akan mengingatnya.</p>
      <label>Kode akses</label>
      <input id="accessCode" autocomplete="off" placeholder="Kode dari email / halaman checkout" />
      <div id="accessError"></div>
      <div class="row" style="margin-top:14px"><button class="btn" id="accessGo" type="button">Buka studio</button></div>
      <p class="muted">Belum punya kode atau kodenya ditolak? Hubungi penjual dengan bukti checkout kamu.</p>
    </section></div>`;
    const go = async () => {
      const code = $('#accessCode').value.trim();
      if (!code) { $('#accessError').innerHTML = '<div class="notice bad">Kodenya masih kosong.</div>'; return; }
      try {
        const res = await fetch('/api/access', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) throw new Error(data.error || 'Kode akses ditolak.');
        localStorage.setItem(LS.access, JSON.stringify(code));
        render();
      } catch (err) {
        $('#accessError').innerHTML = `<div class="notice bad">${esc(err.message || 'Gagal mengecek kode. Periksa internet, lalu coba lagi.')}</div>`;
      }
    };
    $('#accessGo').onclick = go;
    $('#accessCode').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    return;
  }
  render();
}

boot();
