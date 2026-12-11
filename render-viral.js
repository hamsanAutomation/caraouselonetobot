// 12 gaya viral CarouselAI Studio — tata letak yang benar-benar berbeda,
// bukan template lama ganti warna: tipografi raksasa, scrapbook, sticky
// note, aplikasi catatan, gelembung chat, polaroid, majalah, grafik data,
// sebelum/sesudah, breaking news, checklist, dan meme.
//
// Aturan main di sini:
// - Semua zona vertikal dihitung dari H (1080..1920), tidak ada angka 1350
//   yang di-hardcode; teks selalu dikecilkan/dipangkas sampai muat zonanya.
// - Rotasi selalu lewat withRot() yang menggambar di koordinat absolut,
//   jadi benda miring (sticky, polaroid) tetap terukur di dalam kanvas.
// - Warna datang dari palet template (p) supaya brand kit tetap dihormati;
//   yang tetap hanya warna benda fisik (kertas putih, sticky kuning).
// - Tanpa API khusus browser: kanvas Node pun bisa menggambar berkas ini.

import { wrapText, rgba, isDark, roundRect } from './render.js';
import { parseChartData } from './core.js';

export const VIRAL_GAYA = [
  'raksasa', 'scrapbook', 'sticky', 'notes', 'chat', 'polaroid',
  'majalah', 'data', 'belah', 'berita', 'checklist', 'meme',
];

const SANS = 'system-ui, sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';
const HAND = '"Segoe Script", "Comic Sans MS", cursive';
const F = {
  poppins: { family: 'Poppins', fallback: SANS },
  mont: { family: 'Montserrat', fallback: SANS },
  grotesk: { family: 'Space Grotesk', fallback: SANS },
  playfair: { family: 'Playfair Display', fallback: SERIF },
  lora: { family: 'Lora', fallback: SERIF },
  caveat: { family: 'Caveat', fallback: HAND },
  marker: { family: 'Permanent Marker', fallback: HAND },
};

const KERTAS = '#fffdf6';
const TINTA_KERTAS = '#2b2620';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Skala tipografi vertikal: 1:1 lebih rapat, 9:16 boleh sedikit lebih besar. */
const vt = (e) => (e.H < 1200 ? 0.9 : e.H > 1700 ? 1.07 : 1);

function setFont(ctx, f, weight, size, style = '') {
  ctx.font = `${style ? `${style} ` : ''}${weight} ${size}px "${f.family}", ${f.fallback}`;
}

function hexRgb(hex) {
  const m = String(hex || '').trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Campur dua warna hex; t=0 warna a, t=1 warna b. */
function mix(a, b, t) {
  const ca = hexRgb(a);
  const cb = hexRgb(b);
  if (!ca || !cb) return a;
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
const tint = (c, t) => mix(c, '#ffffff', t);
const shade = (c, t) => mix(c, '#000000', t);
const kontras = (bg) => (isDark(bg) ? '#ffffff' : '#191410');

// --- isi slide -----------------------------------------------------------

const judulDari = (e) => String(e.slide.judul || '').trim() || 'Judul slide';
const eyebrowDari = (e) => String(e.slide.eyebrow || '').trim();
const handleDari = (e) => String(e.brand.handle || '').trim();
const namaBrand = (e) => String(e.brand.nama || '').trim() || handleDari(e).replace(/^@/, '') || 'Carousel';

function paragraphs(isi) {
  return String(isi || '').split('\n').map((x) => x.trim()).filter(Boolean).map((para) => ({
    bullet: /^[•\-–✓✔☐☑]\s*/.test(para),
    text: para.replace(/^[•\-–✓✔☐☑]\s*/, '').trim(),
  })).filter((x) => x.text);
}

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
function tanggalProyek(e) {
  const d = new Date(e.project.updatedAt || e.project.createdAt || Date.now());
  return Number.isNaN(d.getTime()) ? new Date() : d;
}
const tanggalPanjang = (e) => {
  const d = tanggalProyek(e);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
};
const jamDari = (e) => {
  const d = tanggalProyek(e);
  return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;
};

// --- teks yang selalu muat ----------------------------------------------

/**
 * Judul yang dikecilkan sampai muat KOTAKNYA (lebar x tinggi), bukan hanya
 * jumlah baris — inilah yang membuat 1:1 dan 9:16 sama-sama rapi.
 */
function fitHead(ctx, e, text, {
  maxWidth, maxHeight = Infinity, maxLines = 6, start, min = 30 * e.s,
  weight = 800, f = F.mont, lineHeight = 1.08, style = '', upper = false, tandai = true,
}) {
  const isi = upper ? String(text || '').toUpperCase() : String(text || '');
  // Judul tidak pernah terpangkas jadi satu baris: lantai font ikut turun
  // bila kotaknya sempit (1:1 berfoto), dua baris selalu mungkin.
  if (Number.isFinite(maxHeight)) min = Math.min(min, maxHeight / (2 * lineHeight));
  let size = start;
  let lines = [];
  while (size > min) {
    setFont(ctx, f, weight, size, style);
    lines = wrapText(ctx, isi, maxWidth);
    if (lines.length <= maxLines && lines.length * size * lineHeight <= maxHeight) break;
    size -= 3 * e.s;
  }
  size = Math.max(min, size);
  setFont(ctx, f, weight, size, style);
  lines = wrapText(ctx, isi, maxWidth);
  const muat = Math.max(1, Math.min(maxLines, Math.floor(maxHeight / (size * lineHeight)) || maxLines));
  const clipped = lines.length > muat;
  if (clipped) {
    lines = lines.slice(0, muat);
    lines[muat - 1] = `${lines[muat - 1].replace(/[.,;:!?]$/, '')}…`;
    if (tandai) e.titleClipped = true;
  }
  return { size, lines, height: lines.length * size * lineHeight, lh: size * lineHeight, f, weight, style, clipped };
}

function drawHead(ctx, fit, x, y, { color, align = 'left' }) {
  ctx.save();
  setFont(ctx, fit.f, fit.weight, fit.size, fit.style);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  fit.lines.forEach((line, i) => ctx.fillText(line, x, y + i * fit.lh));
  ctx.restore();
  return y + fit.height;
}

/** Isi (paragraf + bullet) dikecilkan sampai muat zonanya, dipangkas bila mustahil. */
function fitBody(ctx, e, isi, {
  maxWidth, maxHeight = Infinity, start = 36 * e.s, min = 23 * e.s, weight = 500,
  f = F.poppins, lineHeight = 1.5, gap = 0.55, bulletIndent = 46 * e.s, style = '',
}) {
  const sumber = Array.isArray(isi) ? isi : paragraphs(isi);
  const ukur = (size) => {
    setFont(ctx, f, weight, size, style);
    const items = sumber.map((it) => ({ ...it, lines: wrapText(ctx, it.text, maxWidth - (it.bullet ? bulletIndent : 0)) }))
      .filter((it) => it.lines.length);
    const height = items.reduce((a, it) => a + it.lines.length * size * lineHeight, 0)
      + Math.max(0, items.length - 1) * size * gap;
    return { items, height };
  };
  let size = start;
  let hasil = ukur(size);
  while (hasil.height > maxHeight && size > min) {
    size = Math.max(min, size - 2 * e.s);
    hasil = ukur(size);
  }
  let { items, height } = hasil;
  let clipped = false;
  if (height > maxHeight && items.length) {
    clipped = true;
    const kept = [];
    let pakai = 0;
    for (const it of items) {
      const jeda = kept.length ? size * gap : 0;
      const sisaBaris = Math.floor((maxHeight - pakai - jeda) / (size * lineHeight));
      if (sisaBaris < 1) break;
      const lines = it.lines.slice(0, sisaBaris);
      kept.push({ ...it, lines });
      pakai += jeda + lines.length * size * lineHeight;
      if (lines.length < it.lines.length) break;
    }
    if (kept.length) {
      const akhir = kept[kept.length - 1];
      akhir.lines[akhir.lines.length - 1] = `${akhir.lines[akhir.lines.length - 1].replace(/[.,;:]$/, '')}…`;
    }
    items = kept;
    height = pakai;
  }
  return { size, items, height, lh: size * lineHeight, gapPx: size * gap, indent: bulletIndent, f, weight, style, clipped };
}

function checkMark(ctx, x, y, size, color, lw = 5) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.55);
  ctx.lineTo(x + size * 0.38, y + size * 0.92);
  ctx.lineTo(x + size, y + size * 0.08);
  ctx.stroke();
  ctx.restore();
}

function silang(ctx, x, y, size, color, lw = 5) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + size, y + size);
  ctx.moveTo(x + size, y); ctx.lineTo(x, y + size);
  ctx.stroke();
  ctx.restore();
}

/**
 * Gambar isi hasil fitBody. bullet: dot | dash | check | silang | num |
 * lingkaran (ala aplikasi catatan) | none.
 */
function drawBody(ctx, e, fit, x, y, { color, accent, bullet = 'dot', align = 'left', checked = Infinity }) {
  const { s } = e;
  let cy = y;
  let nomor = 0;
  fit.items.forEach((it, bi) => {
    if (bi > 0) cy += fit.gapPx;
    if (it.bullet) nomor += 1;
    it.lines.forEach((line, li) => {
      if (it.bullet && li === 0 && align !== 'center') {
        const by = cy + fit.size * 0.52;
        if (bullet === 'check') checkMark(ctx, x, cy + fit.size * 0.12, 30 * s, accent, 6 * s);
        else if (bullet === 'silang') silang(ctx, x + 3 * s, cy + fit.size * 0.18, 24 * s, accent, 5.5 * s);
        else if (bullet === 'dash') {
          ctx.save();
          ctx.strokeStyle = accent; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + 28 * s, by); ctx.stroke();
          ctx.restore();
        } else if (bullet === 'num') {
          ctx.save();
          setFont(ctx, F.grotesk, 700, fit.size * 0.92);
          ctx.fillStyle = accent; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.fillText(String(nomor).padStart(2, '0'), x, cy + fit.size * 0.06);
          ctx.restore();
        } else if (bullet === 'lingkaran') {
          ctx.save();
          const r = 19 * s;
          ctx.strokeStyle = accent; ctx.lineWidth = 3 * s;
          ctx.beginPath(); ctx.arc(x + r, by, r, 0, Math.PI * 2); ctx.stroke();
          if (nomor <= checked) {
            ctx.fillStyle = accent;
            ctx.beginPath(); ctx.arc(x + r, by, r, 0, Math.PI * 2); ctx.fill();
            checkMark(ctx, x + r - 11 * s, by - 10 * s, 22 * s, '#ffffff', 4.5 * s);
          }
          ctx.restore();
        } else if (bullet !== 'none') {
          ctx.save();
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.arc(x + 10 * s, by, 9 * s, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      ctx.save();
      setFont(ctx, fit.f, fit.weight, fit.size, fit.style);
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'top';
      const awalan = it.bullet && align === 'center' && li === 0 ? '• ' : '';
      ctx.fillText(awalan + line, align === 'center' ? x : x + (it.bullet ? fit.indent : 0), cy);
      ctx.restore();
      cy += fit.lh;
    });
  });
  return cy;
}

function ellipsize(ctx, text, maxWidth) {
  let t = String(text || '');
  if (ctx.measureText(t).width <= maxWidth) return t;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxWidth) t = t.slice(0, -1);
  return `${t.trim()}…`;
}

/** Teks ber-spasi huruf (kicker majalah/berita) tanpa ctx.letterSpacing. */
function drawTracked(ctx, text, x, y, { tracking = 6, align = 'left', color, maxWidth = Infinity }) {
  let t = String(text || '');
  const lebar = (str) => [...str].reduce((a, c) => a + ctx.measureText(c).width + tracking, 0) - (str ? tracking : 0);
  while (t.length > 1 && lebar(t) > maxWidth) t = t.slice(0, -1);
  const w = lebar(t);
  let cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.save();
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (const c of t) {
    if (c.trim()) ctx.fillText(c, cx, y);
    cx += ctx.measureText(c).width + tracking;
  }
  ctx.restore();
  return w;
}

/** Chip/pill kecil; teksnya dipangkas ke maxWidth, bukan dibiarkan tumpah. */
function chip(ctx, e, text, x, y, {
  bg, ink, f = F.poppins, size = 26 * e.s, weight = 700, align = 'left',
  h = 54 * e.s, padX = 28 * e.s, upper = true, maxWidth = e.W - 140 * e.s, garis = null,
}) {
  const label0 = upper ? String(text || '').toUpperCase() : String(text || '');
  setFont(ctx, f, weight, size);
  const label = ellipsize(ctx, label0, maxWidth - padX * 2);
  const w = ctx.measureText(label).width + padX * 2;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.save();
  if (bg) { ctx.fillStyle = bg; roundRect(ctx, left, y, w, h, h / 2); ctx.fill(); }
  if (garis) { ctx.strokeStyle = garis; ctx.lineWidth = 2.5 * e.s; roundRect(ctx, left, y, w, h, h / 2); ctx.stroke(); }
  setFont(ctx, f, weight, size);
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, left + w / 2, y + h / 2 + 2 * e.s);
  ctx.restore();
  return { x: left, w, h };
}

// --- bentuk, tekstur, benda ----------------------------------------------

function withRot(ctx, cx, cy, deg, fn) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.translate(-cx, -cy);
  const r = fn();
  ctx.restore();
  return r;
}

function fillRR(ctx, x, y, w, h, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function shadowCard(ctx, e, x, y, w, h, r, color, { blur = 46, dy = 16, alpha = 0.24 } = {}) {
  ctx.save();
  ctx.shadowColor = `rgba(20,14,6,${alpha})`;
  ctx.shadowBlur = blur * e.s;
  ctx.shadowOffsetY = dy * e.s;
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.restore();
}

function gradasi(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([t, c]) => g.addColorStop(t, c));
  return g;
}

/** Bintik kertas deterministik — slide yang sama selalu sama teksturnya. */
function grain(ctx, e, x, y, w, h, { alpha = 0.05, n = 320, gelap = true } = {}) {
  let seed = 1234567 + e.index * 7919;
  const acak = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  ctx.save();
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = gelap ? `rgba(60,44,24,${alpha * (0.4 + acak())})` : `rgba(255,255,255,${alpha * (0.4 + acak())})`;
    ctx.fillRect(x + acak() * w, y + acak() * h, 2.4 * e.s, 2.4 * e.s);
  }
  ctx.restore();
}

/** Selotip washi: tembus pandang, ujung bergerigi, ada seratnya. */
function tape(ctx, e, cx, cy, { w = 200 * e.s, h = 56 * e.s, deg = -4, color = 'rgba(246,221,164,.78)' } = {}) {
  withRot(ctx, cx, cy, deg, () => {
    const x = cx - w / 2;
    const y = cy - h / 2;
    const g = 9 * e.s;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + g, y);
    ctx.lineTo(x + w - g, y); ctx.lineTo(x + w, y + h * 0.28); ctx.lineTo(x + w - g, y + h * 0.52);
    ctx.lineTo(x + w, y + h * 0.78); ctx.lineTo(x + w - g, y + h);
    ctx.lineTo(x + g, y + h); ctx.lineTo(x, y + h * 0.72); ctx.lineTo(x + g, y + h * 0.48);
    ctx.lineTo(x, y + h * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 2 * e.s;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x + 14 * e.s, y + (h / 5) * i);
      ctx.lineTo(x + w - 14 * e.s, y + (h / 5) * i);
      ctx.stroke();
    }
    ctx.restore();
  });
}

function pin(ctx, e, cx, cy, color) {
  const { s } = e;
  ctx.save();
  ctx.fillStyle = 'rgba(30,20,8,.28)';
  ctx.beginPath(); ctx.ellipse?.(cx + 8 * s, cy + 14 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = gradasi(ctx, cx - 26 * s, cy - 26 * s, cx + 26 * s, cy + 26 * s, [[0, tint(color, 0.45)], [0.55, color], [1, shade(color, 0.3)]]);
  ctx.beginPath(); ctx.arc(cx, cy, 27 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath(); ctx.arc(cx - 9 * s, cy - 10 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function bintang(ctx, cx, cy, r, color, deg = 0) {
  withRot(ctx, cx, cy, deg, () => {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.46 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
}

function kilau(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
  ctx.fill();
  ctx.restore();
}

/** Coretan stabilo/marker di bawah judul. */
function wavy(ctx, e, x, y, w, color, lw = 7 * e.s) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const langkah = Math.max(4, Math.round(w / (34 * e.s)));
  for (let i = 0; i <= langkah; i++) {
    const px = x + (w / langkah) * i;
    const py = y + Math.sin(i * 1.7) * 5 * e.s;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

function panahCoret(ctx, e, x1, y1, x2, y2, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6 * e.s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo((x1 + x2) / 2, Math.min(y1, y2) - 56 * e.s, x2, y2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2 - 40 * e.s, y2 - 30 * e.s);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2 - 46 * e.s, y2 + 16 * e.s);
  ctx.stroke();
  ctx.restore();
}

function lingkaranCoret(ctx, e, cx, cy, rx, ry, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5 * e.s;
  ctx.lineCap = 'round';
  for (const [skala, geser] of [[1, 0], [1.06, 6 * e.s]]) {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2.06 - 0.4;
      const goyang = 1 + Math.sin(a * 3) * 0.025;
      const px = cx + geser + Math.cos(a) * rx * skala * goyang;
      const py = cy + Math.sin(a) * ry * skala * goyang;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Foto cover-fit di dalam kotak mana pun (bingkai polaroid, gelembung, dst). */
function drawCover(ctx, image, x, y, w, h, r = 0) {
  const iw = image?.naturalWidth || image?.width;
  const ih = image?.naturalHeight || image?.height;
  if (!iw || !ih) return false;
  ctx.save();
  if (r > 0) { roundRect(ctx, x, y, w, h, r); ctx.clip?.(); }
  else { ctx.beginPath(); ctx.rect ? ctx.rect(x, y, w, h) : roundRect(ctx, x, y, w, h, 0.1); ctx.clip?.(); }
  const skala = Math.max(w / iw, h / ih);
  ctx.drawImage(image, x + (w - iw * skala) / 2, y + (h - ih * skala) / 2, iw * skala, ih * skala);
  ctx.restore();
  return true;
}

function ikonTeks(ctx, ikon, cx, cy, size) {
  if (!ikon) return;
  ctx.save();
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ikon, cx, cy);
  ctx.restore();
}

/** Pengganti foto yang tetap terasa didesain: gradasi, matahari, bukit, ikon. */
function scene(ctx, e, x, y, w, h, r = 0, { ikon = e.slide.ikon, ikonSize = 170 * e.s } = {}) {
  const { p, s } = e;
  ctx.save();
  if (r > 0) { roundRect(ctx, x, y, w, h, r); ctx.clip?.(); }
  ctx.fillStyle = gradasi(ctx, x, y, x + w, y + h, [[0, tint(p.accent2, 0.12)], [0.58, p.accent2], [1, shade(p.accent, 0.08)]]);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.9)';
  ctx.beginPath(); ctx.arc(x + w * 0.8, y + h * 0.2, Math.min(w, h) * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ctx.beginPath(); ctx.arc(x + w * 0.8, y + h * 0.2, Math.min(w, h) * 0.19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + w * 0.28, y + h * 0.62, x + w * 0.58, y + h * 0.86);
  ctx.quadraticCurveTo(x + w * 0.82, y + h * 0.68, x + w, y + h * 0.9);
  ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();
  kilau(ctx, x + w * 0.14, y + h * 0.22, 26 * s, 'rgba(255,255,255,.85)');
  kilau(ctx, x + w * 0.9, y + h * 0.58, 18 * s, 'rgba(255,255,255,.7)');
  if (ikon) {
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.shadowColor = 'rgba(0,0,0,.25)';
    ctx.shadowBlur = 36 * s;
    ctx.shadowOffsetY = 12 * s;
    ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, ikonSize * 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.shadowColor = 'transparent';
    ikonTeks(ctx, ikon, x + w / 2, y + h / 2 + ikonSize * 0.04, ikonSize);
  }
  ctx.restore();
}

/**
 * Kaki slide bersama: handle kiri, titik progres tengah, nomor kanan, dan
 * penanda geser. Gaya yang punya bilah sendiri (chat, catatan, berita)
 * menggambar versinya sendiri dengan bahasa gaya itu.
 */
function footer(ctx, e, {
  color, muted = color, accent = e.p.accent, pad = 76 * e.s, y = e.H - 66 * e.s,
  f = F.poppins, size = 28 * e.s, weight = 600, dots = true, swipe = true,
  swipeBg = accent, swipeInk = null, swipeY = null, garis = null,
} = {}) {
  const { W, H, s, index, total } = e;
  if (garis) {
    ctx.save();
    ctx.strokeStyle = garis; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(pad, y - 44 * s); ctx.lineTo(W - pad, y - 44 * s); ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.textBaseline = 'middle';
  setFont(ctx, f, weight, size);
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const handle = handleDari(e);
  if (handle) {
    // Handle panjang dikecilkan, bukan dipotong jadi "@hamsannew…" (ketahuan di PNG asli).
    let hs = size;
    while (hs > 18 * s && ctx.measureText(handle).width > 365 * s) { hs -= 2 * s; setFont(ctx, f, weight, hs); }
    ctx.fillText(ellipsize(ctx, handle, 365 * s), pad, y);
    setFont(ctx, f, weight, size);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = muted;
  ctx.fillText(`${index + 1} / ${total}`, W - pad, y);
  ctx.restore();

  if (dots && total > 1 && total <= 14) {
    const jarak = 26 * s;
    let dx = W / 2 - ((total - 1) * jarak) / 2;
    for (let i = 0; i < total; i++) {
      ctx.save();
      ctx.fillStyle = i === index ? accent : muted;
      ctx.globalAlpha = i === index ? 1 : 0.35;
      if (i === index) { roundRect(ctx, dx - 17 * s, y - 7 * s, 34 * s, 14 * s, 7 * s); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(dx, y, 6 * s, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      dx += jarak;
    }
  }

  if (swipe && index < total - 1) {
    const label = e.role === 'cover' ? 'Geser  →' : '→';
    chip(ctx, e, label, W - pad, swipeY ?? H - 168 * s, {
      bg: swipeBg, ink: swipeInk || kontras(swipeBg), align: 'right', upper: e.role === 'cover',
      size: 27 * s, h: 58 * s, padX: e.role === 'cover' ? 30 * s : 24 * s, f: F.poppins, weight: 700,
    });
  }
}

// --- a. Teks Raksasa -------------------------------------------------------

function gayaRaksasa(ctx, e) {
  const { W, H, s, p, role, slide, index } = e;
  const pad = 74 * s;
  const adaFoto = e.image ? drawCover(ctx, e.image, 0, 0, W, H) : false;
  if (adaFoto) {
    // Foto jadi panggung gelap; tipografinya tetap bintangnya.
    ctx.fillStyle = gradasi(ctx, 0, 0, 0, H, [[0, 'rgba(6,6,12,.86)'], [0.45, 'rgba(6,6,12,.7)'], [1, 'rgba(6,6,12,.93)']]);
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = gradasi(ctx, 0, 0, W * 0.3, H, [[0, p.bg], [1, p.bg2]]);
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.strokeStyle = rgba(p.accent, 0.5);
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(W * 1.04, H * 0.1, 300 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 1.04, H * 0.1, 205 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = p.accent2;
    ctx.beginPath(); ctx.arc(W - 92 * s, H * 0.1 + 300 * s, 17 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const ink = adaFoto ? '#ffffff' : p.ink;
  const sub = adaFoto ? 'rgba(255,255,255,.84)' : p.sub;

  // Nomor hantu raksasa di belakang, jangkar visual tiap slide.
  ctx.save();
  setFont(ctx, F.mont, 800, (H < 1200 ? 300 : 370) * s);
  ctx.fillStyle = adaFoto ? 'rgba(255,255,255,.1)' : rgba(p.accent, p.gelap ? 0.14 : 0.13);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(String(index + 1).padStart(2, '0'), W - 26 * s, H * 0.56);
  ctx.restore();
  ctx.fillStyle = p.accent;
  ctx.fillRect(0, 0, 16 * s, H);

  // Kepala: kicker ber-spasi + garis editorial.
  const kicker = (eyebrowDari(e) || (role === 'cover' ? namaBrand(e) : `Poin ${index + 1}`)).toUpperCase();
  setFont(ctx, F.mont, 700, 27 * s);
  drawTracked(ctx, kicker, pad, 82 * s, { tracking: 7 * s, color: p.accent, maxWidth: W - pad * 2 - 120 * s });
  if (slide.ikon) ikonTeks(ctx, slide.ikon, W - pad - 28 * s, 98 * s, 50 * s);
  ctx.save();
  ctx.fillStyle = adaFoto ? 'rgba(255,255,255,.35)' : rgba(p.ink.startsWith('#') ? p.ink : '#888888', 0.3);
  ctx.fillRect(pad, 142 * s, W - pad * 2, 3 * s);
  ctx.fillStyle = p.accent;
  ctx.fillRect(pad, 140 * s, 190 * s, 7 * s);
  ctx.restore();

  const atas = 196 * s;
  const bawah = H - 196 * s;
  const title = fitHead(ctx, e, judulDari(e), {
    maxWidth: W - pad * 2, maxHeight: (bawah - atas) * (role === 'cover' ? 0.68 : 0.58),
    maxLines: 7, start: (role === 'cover' ? 152 : role === 'cta' ? 140 : 130) * s * vt(e),
    min: 52 * s, weight: 800, f: F.mont, lineHeight: 1.02, upper: true,
  });
  const ctaH = role === 'cta' ? 104 * s : 0;
  const body = fitBody(ctx, e, slide.isi, {
    maxWidth: W - pad * 2 - 44 * s, maxHeight: Math.max(90 * s, bawah - atas - title.height - 58 * s - ctaH),
    start: 37 * s, min: 26 * s, weight: 500, f: F.poppins, lineHeight: 1.5,
  });
  const stackH = title.height + (body.height ? 58 * s + body.height : 0) + ctaH;
  let y = atas + Math.max(0, (bawah - atas - stackH) / 2);

  // Judul memenuhi slide; kata terakhir distabilo miring seperti dicoret tangan.
  setFont(ctx, F.mont, 800, title.size);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  title.lines.forEach((line, i) => {
    const ly = y + i * title.lh;
    if (i < title.lines.length - 1) {
      ctx.fillStyle = ink;
      ctx.fillText(line, pad, ly);
      return;
    }
    const kata = line.split(' ');
    let sorot = kata.pop() || line;
    if (sorot.replace(/[^A-Za-z0-9]/g, '').length < 4 && kata.length) sorot = `${kata.pop()} ${sorot}`;
    const depan = kata.length ? `${kata.join(' ')} ` : '';
    const xSorot = pad + ctx.measureText(depan).width;
    const wSorot = ctx.measureText(sorot).width;
    withRot(ctx, xSorot + wSorot / 2, ly + title.size * 0.52, -1.3, () => {
      ctx.save();
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      const m = 16 * s;
      ctx.moveTo(xSorot - m, ly + title.size * 0.06);
      ctx.lineTo(xSorot + wSorot + m * 1.2, ly + title.size * 0.0);
      ctx.lineTo(xSorot + wSorot + m, ly + title.size * 1.0);
      ctx.lineTo(xSorot - m * 1.2, ly + title.size * 1.05);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    ctx.fillStyle = ink;
    if (depan) ctx.fillText(depan, pad, ly);
    ctx.fillStyle = kontras(p.accent);
    ctx.fillText(sorot, xSorot, ly);
  });
  y += title.height;

  if (body.height) {
    y += 58 * s;
    ctx.fillStyle = p.accent;
    roundRect(ctx, pad, y + 6 * s, 9 * s, Math.max(40 * s, body.height - 12 * s), 5 * s);
    ctx.fill();
    y = drawBody(ctx, e, body, pad + 44 * s, y, { color: sub, accent: p.accent, bullet: 'dot' });
  }
  if (role === 'cta') {
    chip(ctx, e, 'Simpan  •  Bagikan  •  Praktikkan', pad, y + 36 * s, {
      bg: p.accent, ink: kontras(p.accent), h: 68 * s, size: 28 * s, upper: false,
    });
  }
  footer(ctx, e, { color: ink, muted: sub, pad, f: F.mont, weight: 700 });
}

// --- b. Scrapbook ----------------------------------------------------------

function fotoBerbingkai(ctx, e, x, y, w, h, deg = 1.6, tepi = 18 * e.s) {
  withRot(ctx, x + w / 2, y + h / 2, deg, () => {
    shadowCard(ctx, e, x, y, w, h, 8 * e.s, '#ffffff', { blur: 34, dy: 12, alpha: 0.3 });
    drawCover(ctx, e.image, x + tepi, y + tepi, w - tepi * 2, h - tepi * 2, 4 * e.s);
    tape(ctx, e, x + w / 2, y - 4 * e.s, { w: 190 * e.s, deg: -3 });
  });
}

function gayaScrapbook(ctx, e) {
  const { W, H, s, p, role, slide, index } = e;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  // Kertas pola: titik halus + sobekan kertas warna di dua sudut.
  ctx.save();
  ctx.fillStyle = rgba(p.accent2, 0.22);
  for (let x = 40 * s; x < W; x += 54 * s) {
    for (let y = 40 * s; y < H; y += 54 * s) {
      ctx.beginPath(); ctx.arc(x, y, 3.4 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = p.accent2;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W * 0.52, 0); ctx.lineTo(W * 0.4, 66 * s); ctx.lineTo(W * 0.3, 44 * s);
  ctx.lineTo(W * 0.18, 84 * s); ctx.lineTo(W * 0.07, 52 * s); ctx.lineTo(0, 92 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.moveTo(W, H); ctx.lineTo(W * 0.55, H); ctx.lineTo(W * 0.66, H - 58 * s); ctx.lineTo(W * 0.78, H - 38 * s);
  ctx.lineTo(W * 0.88, H - 78 * s); ctx.lineTo(W, H - 48 * s);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  grain(ctx, e, 0, 0, W, H, { alpha: 0.045, n: 260 });

  const card = { x: 68 * s, y: 112 * s, w: W - 136 * s, h: H - 112 * s - 148 * s };
  const tinta = p.gelap ? TINTA_KERTAS : p.ink;
  withRot(ctx, W / 2, card.y + card.h / 2, index % 2 ? 1.0 : -1.1, () => {
    shadowCard(ctx, e, card.x, card.y, card.w, card.h, 14 * s, KERTAS, { blur: 44, dy: 18, alpha: 0.28 });
    grain(ctx, e, card.x, card.y, card.w, card.h, { alpha: 0.035, n: 200 });
    // Garis putus-putus seperti jahitan di tepi kartu.
    ctx.save();
    ctx.strokeStyle = rgba(p.accent2, 0.55);
    ctx.lineWidth = 3 * s;
    ctx.setLineDash?.([12 * s, 10 * s]);
    roundRect(ctx, card.x + 24 * s, card.y + 24 * s, card.w - 48 * s, card.h - 48 * s, 10 * s);
    ctx.stroke();
    ctx.restore();

    const x = card.x + 74 * s;
    const w = card.w - 148 * s;
    let y = card.y + 66 * s;
    const stiker = eyebrowDari(e) || (role === 'cover' ? 'Baca sampai habis' : `Poin ${index + 1}`);
    withRot(ctx, x + 170 * s, y + 29 * s, -3, () => {
      chip(ctx, e, stiker, x, y, {
        bg: p.accent, ink: kontras(p.accent), h: 58 * s, size: 26 * s, maxWidth: w - 150 * s,
      });
    });
    if (slide.ikon) {
      ctx.save();
      ctx.fillStyle = tint(p.accent2, 0.78);
      ctx.beginPath(); ctx.arc(x + w - 52 * s, y + 30 * s, 52 * s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      lingkaranCoret(ctx, e, x + w - 52 * s, y + 30 * s, 62 * s, 58 * s, p.accent2);
      ikonTeks(ctx, slide.ikon, x + w - 52 * s, y + 34 * s, 58 * s);
    }
    bintang(ctx, x + w - 150 * s, y + 6 * s, 24 * s, p.accent, 14);
    y += 96 * s;

    const fotoH = e.image ? clamp(H * 0.21, 195 * s, 400 * s) : 0;
    const ctaH = role === 'cta' ? 96 * s : 0;
    const sisa = card.y + card.h - 62 * s - y - (fotoH ? fotoH + 44 * s : 0) - ctaH - 40 * s;
    const title = fitHead(ctx, e, judulDari(e), {
      maxWidth: w, maxHeight: sisa * (role === 'cover' ? 0.6 : 0.5), maxLines: 5,
      start: (role === 'cover' ? 86 : 79) * s * vt(e), min: 40 * s,
      weight: 400, f: F.marker, lineHeight: 1.14,
    });
    const body = fitBody(ctx, e, slide.isi, {
      maxWidth: w, maxHeight: Math.max(80 * s, sisa - title.height),
      start: 57 * s, min: 34 * s, weight: 600, f: F.caveat, lineHeight: 1.18, gap: 0.34, bulletIndent: 52 * s,
    });
    const napas = Math.max(0, sisa - title.height - body.height);
    y += napas * 0.3;
    y = drawHead(ctx, title, x, y, { color: tinta });
    wavy(ctx, e, x + 4 * s, y + 14 * s, Math.min(w * 0.52, 400 * s), p.accent, 8 * s);
    y += 46 * s + napas * 0.22;
    if (fotoH) {
      fotoBerbingkai(ctx, e, x + 16 * s, y, w - 32 * s, fotoH, 1.6);
      y += fotoH + 44 * s;
    }
    y = drawBody(ctx, e, body, x, y, { color: mix(tinta, '#ffffff', 0.16), accent: p.accent2, bullet: 'check' });
    if (role === 'cta') {
      withRot(ctx, x + 190 * s, y + 58 * s, -2.5, () => {
        chip(ctx, e, 'Simpan dulu ya!', x, y + 26 * s, {
          bg: p.accent2, ink: kontras(p.accent2), h: 64 * s, size: 34 * s, f: F.caveat, weight: 700, upper: false,
        });
      });
    }
    // Coretan panah mengajak geser, di pojok kartu.
    if (index < e.total - 1) {
      panahCoret(ctx, e, card.x + card.w - 240 * s, card.y + card.h - 52 * s, card.x + card.w - 96 * s, card.y + card.h - 78 * s, p.accent2);
    }
    kilau(ctx, card.x + 64 * s, card.y + card.h - 66 * s, 22 * s, rgba(p.accent, 0.9));
  });
  tape(ctx, e, 150 * s, 112 * s, { w: 220 * s, deg: -38 });
  tape(ctx, e, W - 150 * s, 112 * s, { w: 220 * s, deg: 34, color: 'rgba(190,225,215,.8)' });

  footer(ctx, e, {
    color: p.gelap ? '#ffffff' : tinta, muted: p.gelap ? 'rgba(255,255,255,.75)' : mix(tinta, '#ffffff', 0.35),
    f: F.caveat, size: 40 * s, weight: 700, swipe: false,
  });
}

// --- c. Sticky Note --------------------------------------------------------

function gayaSticky(ctx, e) {
  const { W, H, s, p, role, slide, index } = e;
  // Buku tulis: garis biru, margin merah, lubang binder.
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.13)' : 'rgba(86,118,186,.26)';
  ctx.lineWidth = 2.5 * s;
  for (let y = 96 * s; y < H; y += 68 * s) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(224,82,82,.55)';
  ctx.beginPath(); ctx.moveTo(118 * s, 0); ctx.lineTo(118 * s, H); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const cy = H * 0.1 + i * H * 0.16;
    ctx.fillStyle = p.gelap ? 'rgba(0,0,0,.4)' : '#e8e2d4';
    ctx.beginPath(); ctx.arc(56 * s, cy, 24 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,75,55,.35)';
    ctx.lineWidth = 3 * s;
    ctx.stroke();
  }
  ctx.restore();
  grain(ctx, e, 0, 0, W, H, { alpha: 0.04, n: 220, gelap: !p.gelap });

  const note = { x: 152 * s, y: 126 * s, w: W - 152 * s - 84 * s, h: H - 126 * s - 156 * s };
  const tinta = '#2c3560'; // pulpen biru di atas kertas kuning
  const lipat = 118 * s;
  withRot(ctx, note.x + note.w / 2, note.y + note.h / 2, index % 2 ? 0.8 : -0.9, () => {
    ctx.save();
    ctx.shadowColor = 'rgba(40,30,6,.34)';
    ctx.shadowBlur = 52 * s;
    ctx.shadowOffsetY = 22 * s;
    ctx.fillStyle = gradasi(ctx, note.x, note.y, note.x + note.w * 0.25, note.y + note.h,
      [[0, '#fff3a6'], [0.35, '#ffe873'], [1, '#ffd93d']]);
    ctx.beginPath();
    ctx.moveTo(note.x, note.y);
    ctx.lineTo(note.x + note.w, note.y);
    ctx.lineTo(note.x + note.w, note.y + note.h - lipat);
    ctx.lineTo(note.x + note.w - lipat, note.y + note.h);
    ctx.lineTo(note.x, note.y + note.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Pita lem di atas + bayangan lipatan pojok bawah.
    ctx.fillStyle = 'rgba(196,152,16,.16)';
    ctx.fillRect(note.x, note.y, note.w, 96 * s);
    ctx.save();
    ctx.fillStyle = 'rgba(120,92,10,.3)';
    ctx.beginPath();
    ctx.moveTo(note.x + note.w - lipat, note.y + note.h);
    ctx.lineTo(note.x + note.w, note.y + note.h - lipat);
    ctx.lineTo(note.x + note.w - lipat * 0.82, note.y + note.h - lipat * 0.82);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = gradasi(ctx, note.x + note.w - lipat, note.y + note.h - lipat, note.x + note.w, note.y + note.h,
      [[0, '#fff8c9'], [1, '#f4cf35']]);
    ctx.beginPath();
    ctx.moveTo(note.x + note.w - lipat, note.y + note.h);
    ctx.lineTo(note.x + note.w, note.y + note.h - lipat);
    ctx.lineTo(note.x + note.w - lipat, note.y + note.h - lipat);
    ctx.closePath(); ctx.fill();
    ctx.restore();

    const x = note.x + 72 * s;
    const w = note.w - 144 * s;
    let y = note.y + 118 * s;
    const kicker = eyebrowDari(e) || (role === 'cover' ? 'catatan penting!' : `poin ${index + 1}`);
    ctx.save();
    setFont(ctx, F.caveat, 700, 44 * s);
    ctx.fillStyle = '#c92a2a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ellipsize(ctx, kicker, w - 130 * s), x, y);
    ctx.restore();
    if (slide.ikon) ikonTeks(ctx, slide.ikon, x + w - 36 * s, y + 30 * s, 60 * s);
    y += 84 * s;

    const fotoH = e.image ? clamp(H * 0.2, 185 * s, 370 * s) : 0;
    const ctaH = role === 'cta' ? 92 * s : 0;
    const sisa = note.y + note.h - 70 * s - y - (fotoH ? fotoH + 40 * s : 0) - ctaH - 38 * s;
    const title = fitHead(ctx, e, judulDari(e), {
      maxWidth: w, maxHeight: sisa * (role === 'cover' ? 0.62 : 0.52), maxLines: 5,
      start: (role === 'cover' ? 104 : 94) * s * vt(e), min: 52 * s,
      weight: 700, f: F.caveat, lineHeight: 1.0,
    });
    const body = fitBody(ctx, e, slide.isi, {
      maxWidth: w - 30 * s, maxHeight: Math.max(80 * s, sisa - title.height),
      start: 54 * s, min: 36 * s, weight: 600, f: F.caveat, lineHeight: 1.16, gap: 0.28, bulletIndent: 54 * s,
    });
    y += Math.max(0, (sisa - title.height - body.height) * 0.36);
    y = drawHead(ctx, title, x, y, { color: tinta });
    wavy(ctx, e, x + 4 * s, y + 10 * s, Math.min(w * 0.6, 440 * s), 'rgba(201,42,42,.85)', 7 * s);
    y += 42 * s;
    if (fotoH) {
      fotoBerbingkai(ctx, e, x + 10 * s, y, w - 20 * s, fotoH, -1.4);
      y += fotoH + 40 * s;
    }
    y = drawBody(ctx, e, body, x, y, { color: mix(tinta, '#ffffff', 0.12), accent: '#c92a2a', bullet: 'check' });
    if (role === 'cta') {
      ctx.save();
      setFont(ctx, F.caveat, 700, 52 * s);
      ctx.fillStyle = '#c92a2a';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('jangan lupa disimpan ya →', x, y + 22 * s);
      ctx.restore();
    } else if (index < e.total - 1) {
      panahCoret(ctx, e, note.x + note.w - 300 * s, note.y + note.h - 66 * s, note.x + note.w - 170 * s, note.y + note.h - 92 * s, 'rgba(44,53,96,.75)');
    }
  });
  pin(ctx, e, W / 2 + 30 * s, 140 * s, p.accent2.startsWith('#') ? p.accent2 : '#e03131');

  footer(ctx, e, {
    color: p.gelap ? '#ffffff' : mix(TINTA_KERTAS, '#ffffff', 0.1),
    muted: p.gelap ? 'rgba(255,255,255,.7)' : 'rgba(43,38,32,.6)',
    f: F.caveat, size: 40 * s, weight: 700, swipe: false, pad: 152 * s, accent: p.accent2,
  });
}

// --- d. Aplikasi Catatan ---------------------------------------------------

function gayaNotes(ctx, e) {
  const { W, H, s, p, role, slide, index, total } = e;
  const pad = 84 * s;
  const aksen = isDark(p.accent) ? p.accent : shade(p.accent, 0.22);
  const rambut = p.gelap ? 'rgba(255,255,255,.14)' : 'rgba(20,20,30,.12)';
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  // Bilah status generik: jam, sinyal, baterai — tanpa logo merek apa pun.
  ctx.save();
  setFont(ctx, F.poppins, 700, 31 * s);
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(jamDari(e), pad, 62 * s);
  ctx.fillStyle = p.ink;
  for (let i = 0; i < 4; i++) {
    const bh = (10 + i * 6) * s;
    roundRect(ctx, W - 300 * s + i * 17 * s, 78 * s - bh, 10 * s, bh, 3 * s);
    ctx.globalAlpha = i === 3 ? 0.35 : 1;
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 4 * s;
  ctx.lineCap = 'round';
  [26, 17].forEach((r) => {
    ctx.beginPath(); ctx.arc(W - 196 * s, 82 * s, r * s, -Math.PI * 0.78, -Math.PI * 0.22); ctx.stroke();
  });
  ctx.fillStyle = p.ink;
  ctx.beginPath(); ctx.arc(W - 196 * s, 80 * s, 4.5 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.5)' : 'rgba(20,20,30,.4)';
  ctx.lineWidth = 2.5 * s;
  roundRect(ctx, W - 158 * s, 48 * s, 62 * s, 30 * s, 9 * s); ctx.stroke();
  ctx.fillStyle = p.ink;
  roundRect(ctx, W - 154 * s, 52 * s, 40 * s, 22 * s, 6 * s); ctx.fill();
  roundRect(ctx, W - 92 * s, 57 * s, 6 * s, 12 * s, 3 * s); ctx.fill();
  ctx.restore();

  // Navigasi catatan.
  ctx.save();
  ctx.strokeStyle = aksen;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pad + 20 * s, 128 * s); ctx.lineTo(pad + 2 * s, 148 * s); ctx.lineTo(pad + 20 * s, 168 * s);
  ctx.stroke();
  setFont(ctx, F.poppins, 600, 38 * s);
  ctx.fillStyle = aksen;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Catatan', pad + 42 * s, 150 * s);
  [W - 216 * s, W - 122 * s].forEach((cx, i) => {
    ctx.fillStyle = p.gelap ? 'rgba(255,255,255,.12)' : 'rgba(20,20,30,.07)';
    ctx.beginPath(); ctx.arc(cx, 148 * s, 38 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = aksen;
    if (i === 0) {
      ctx.strokeStyle = aksen; ctx.lineWidth = 4.5 * s;
      ctx.beginPath(); ctx.moveTo(cx, 166 * s); ctx.lineTo(cx, 132 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 12 * s, 142 * s); ctx.lineTo(cx, 130 * s); ctx.lineTo(cx + 12 * s, 142 * s); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 16 * s, 150 * s); ctx.lineTo(cx - 16 * s, 170 * s); ctx.lineTo(cx + 16 * s, 170 * s); ctx.lineTo(cx + 16 * s, 150 * s); ctx.stroke();
    } else {
      [-15, 0, 15].forEach((dx) => { ctx.beginPath(); ctx.arc(cx + dx * s, 148 * s, 4.6 * s, 0, Math.PI * 2); ctx.fill(); });
    }
  });
  ctx.strokeStyle = rambut;
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(0, 206 * s); ctx.lineTo(W, 206 * s); ctx.stroke();
  ctx.restore();

  let y = 238 * s;
  ctx.save();
  setFont(ctx, F.poppins, 500, 27 * s);
  ctx.fillStyle = p.sub;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`${tanggalPanjang(e)} pukul ${jamDari(e)}`, W / 2, y);
  ctx.restore();
  y += 66 * s;

  const eyebrow = eyebrowDari(e);
  if (eyebrow) {
    chip(ctx, e, `#${eyebrow.replace(/\s+/g, '').toLowerCase()}`, pad, y, {
      bg: rgba(p.accent, 0.18), ink: aksen, h: 50 * s, size: 26 * s, upper: false, maxWidth: 520 * s,
    });
  }
  ctx.save();
  setFont(ctx, F.poppins, 500, 27 * s);
  ctx.fillStyle = p.sub;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  if (handleDari(e)) ctx.fillText(ellipsize(ctx, handleDari(e), 380 * s), W - pad, y + 26 * s);
  ctx.restore();
  y += 82 * s;

  const fotoH = e.image ? clamp(H * 0.21, 195 * s, 440 * s) : 0;
  const bawah = H - 176 * s;
  const sisa = bawah - y - (fotoH ? fotoH + 42 * s : 0) - 36 * s;
  const title = fitHead(ctx, e, judulDari(e), {
    maxWidth: W - pad * 2, maxHeight: sisa * (role === 'cover' ? 0.58 : 0.48), maxLines: 5,
    start: (role === 'cover' ? 76 : 68) * s * vt(e), min: 42 * s,
    weight: 700, f: F.poppins, lineHeight: 1.18,
  });
  const body = fitBody(ctx, e, slide.isi, {
    maxWidth: W - pad * 2, maxHeight: Math.max(80 * s, sisa - title.height),
    start: 38 * s, min: 27 * s, weight: 400, f: F.poppins, lineHeight: 1.56, gap: 0.62, bulletIndent: 66 * s,
  });
  y = drawHead(ctx, title, pad, y, { color: p.ink });
  y += 36 * s;
  if (fotoH) {
    drawCover(ctx, e.image, pad, y, W - pad * 2, fotoH, 30 * s);
    y += fotoH + 42 * s;
  }
  y = drawBody(ctx, e, body, pad, y, {
    color: p.gelap ? 'rgba(255,255,255,.92)' : mix(p.ink, '#ffffff', 0.12),
    accent: aksen, bullet: 'lingkaran', checked: role === 'cta' ? Infinity : role === 'cover' ? 0 : 1,
  });
  // Kursor berkedip di akhir catatan — terasa baru saja ditulis.
  if (y + 70 * s < bawah) {
    ctx.fillStyle = aksen;
    roundRect(ctx, pad, y + 18 * s, 6 * s, 48 * s, 3 * s);
    ctx.fill();
  }

  // Bilah alat bawah: format, daftar, kamera, nomor halaman, geser.
  const barY = H - 132 * s;
  ctx.save();
  ctx.fillStyle = p.gelap ? 'rgba(255,255,255,.05)' : 'rgba(20,20,30,.035)';
  ctx.fillRect(0, barY, W, H - barY);
  ctx.strokeStyle = rambut;
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(0, barY); ctx.lineTo(W, barY); ctx.stroke();
  const cy = barY + 66 * s;
  setFont(ctx, F.poppins, 700, 36 * s);
  ctx.fillStyle = aksen;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Aa', pad, cy);
  ctx.strokeStyle = aksen;
  ctx.lineWidth = 3.5 * s;
  [-16, 0, 16].forEach((dy) => {
    ctx.beginPath(); ctx.arc(pad + 116 * s, cy + dy * s, 8 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad + 140 * s, cy + dy * s); ctx.lineTo(pad + 182 * s, cy + dy * s); ctx.stroke();
  });
  roundRect(ctx, pad + 228 * s, cy - 19 * s, 56 * s, 40 * s, 10 * s); ctx.stroke();
  ctx.beginPath(); ctx.arc(pad + 256 * s, cy + 1 * s, 12 * s, 0, Math.PI * 2); ctx.stroke();
  setFont(ctx, F.poppins, 500, 27 * s);
  ctx.fillStyle = p.sub;
  ctx.textAlign = 'center';
  ctx.fillText(`${index + 1} dari ${total}`, W / 2 + 30 * s, cy);
  ctx.restore();
  if (index < total - 1) {
    chip(ctx, e, 'Geser  →', W - pad, barY + 36 * s, {
      bg: aksen, ink: kontras(aksen), align: 'right', h: 60 * s, size: 27 * s, upper: false,
    });
  } else {
    ctx.save();
    ctx.fillStyle = aksen;
    ctx.beginPath(); ctx.arc(W - pad - 30 * s, barY + 66 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    checkMark(ctx, W - pad - 46 * s, barY + 52 * s, 32 * s, kontras(aksen), 6 * s);
  }
}

// --- e. Gelembung Chat -----------------------------------------------------

function gayaChat(ctx, e) {
  const { W, H, s, p, role, slide, index, total } = e;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.fillStyle = p.gelap ? 'rgba(255,255,255,.05)' : 'rgba(70,60,40,.07)';
  for (let x = 34 * s; x < W; x += 92 * s) {
    for (let y = 190 * s; y < H; y += 92 * s) {
      ctx.beginPath(); ctx.arc(x + ((y / s) % 184 === 0 ? 40 * s : 0), y, 4 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();

  // Kepala kontak generik.
  const kepalaH = 158 * s;
  const warnaKepala = !p.gelap && isDark(p.accent2) ? p.accent2 : p.bg2;
  ctx.fillStyle = warnaKepala;
  ctx.fillRect(0, 0, W, kepalaH);
  const tintaKepala = kontras(warnaKepala);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.18)';
  ctx.shadowBlur = 18 * s;
  ctx.shadowOffsetY = 6 * s;
  ctx.fillStyle = warnaKepala;
  ctx.fillRect(0, kepalaH - 4 * s, W, 4 * s);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = tintaKepala;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(66 * s, kepalaH / 2 - 22 * s); ctx.lineTo(42 * s, kepalaH / 2); ctx.lineTo(66 * s, kepalaH / 2 + 22 * s);
  ctx.stroke();
  ctx.fillStyle = gradasi(ctx, 92 * s, 30 * s, 196 * s, 134 * s, [[0, tint(p.accent, 0.15)], [1, p.accent2]]);
  ctx.beginPath(); ctx.arc(144 * s, kepalaH / 2, 52 * s, 0, Math.PI * 2); ctx.fill();
  setFont(ctx, F.poppins, 700, 46 * s);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(namaBrand(e).slice(0, 1).toUpperCase(), 144 * s, kepalaH / 2 + 3 * s);
  ctx.textAlign = 'left';
  setFont(ctx, F.poppins, 700, 39 * s);
  ctx.fillStyle = tintaKepala;
  const namaTampil = String(e.brand.nama || '').trim() || handleDari(e) || namaBrand(e);
  ctx.fillText(ellipsize(ctx, namaTampil, 520 * s), 224 * s, kepalaH / 2 - 24 * s);
  setFont(ctx, F.poppins, 500, 27 * s);
  ctx.fillStyle = tintaKepala === '#ffffff' ? 'rgba(255,255,255,.78)' : 'rgba(20,25,22,.62)';
  const subKepala = e.brand.nama && handleDari(e) ? `${handleDari(e)}  •  online` : 'online';
  ctx.fillText(ellipsize(ctx, subKepala, 520 * s), 224 * s, kepalaH / 2 + 28 * s);
  ctx.fillStyle = '#2fbf71';
  ctx.beginPath(); ctx.arc(184 * s, kepalaH / 2 + 38 * s, 13 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = warnaKepala; ctx.lineWidth = 4 * s; ctx.stroke();
  // Ikon video + menu, digambar garis saja.
  ctx.strokeStyle = tintaKepala;
  ctx.lineWidth = 4.5 * s;
  roundRect(ctx, W - 238 * s, kepalaH / 2 - 20 * s, 58 * s, 40 * s, 10 * s); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W - 180 * s, kepalaH / 2 - 6 * s); ctx.lineTo(W - 148 * s, kepalaH / 2 - 22 * s);
  ctx.lineTo(W - 148 * s, kepalaH / 2 + 22 * s); ctx.lineTo(W - 180 * s, kepalaH / 2 + 6 * s);
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = tintaKepala;
  [-22, 0, 22].forEach((dy) => { ctx.beginPath(); ctx.arc(W - 72 * s, kepalaH / 2 + dy * s, 5.5 * s, 0, Math.PI * 2); ctx.fill(); });
  ctx.restore();

  chip(ctx, e, `Hari ini  •  ${index + 1}/${total}`, W / 2, kepalaH + 30 * s, {
    bg: p.gelap ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.94)',
    ink: p.gelap ? '#ffffff' : 'rgba(40,45,42,.75)', align: 'center', h: 50 * s, size: 25 * s, upper: false, weight: 600,
  });

  // Susun gelembung: pertanyaan kiri, jawaban kanan, bullet jadi pesan sendiri.
  const paras = paragraphs(slide.isi);
  const teksJawaban = paras.slice(0, 5).map((x) => x.text);
  if (paras.length > 5) teksJawaban[4] = [teksJawaban[4], ...paras.slice(5).map((x) => x.text)].join('\n');
  const areaAtas = kepalaH + 116 * s;
  const areaBawah = H - 178 * s;
  const eyebrow = eyebrowDari(e);
  let susun = null;
  for (let skala = 1; skala >= 0.64; skala -= 0.04) {
    const tSize = 48 * s * vt(e) * skala;
    const bSize = 38 * s * skala;
    setFont(ctx, F.poppins, 700, tSize);
    let tLines = wrapText(ctx, judulDari(e), 646 * s);
    if (skala <= 0.68 && tLines.length > 6) {
      tLines = tLines.slice(0, 6);
      tLines[5] = `${tLines[5].replace(/[.,;:]$/, '')}…`;
      e.titleClipped = true;
    }
    const qH = 34 * s + (eyebrow ? 44 * s : 0) + tLines.length * tSize * 1.26 + 42 * s;
    setFont(ctx, F.poppins, 400, bSize);
    const jawaban = teksJawaban.map((t) => {
      const lines = wrapText(ctx, t, 606 * s);
      return { lines, h: 30 * s + lines.length * bSize * 1.44 + 40 * s };
    }).filter((x) => x.lines.length);
    const fotoH = e.image ? clamp(H * 0.24, 240 * s, 410 * s) * (skala < 0.9 ? 0.8 : 1) : 0;
    const totalH = qH + (fotoH ? fotoH + 26 * s : 0)
      + jawaban.reduce((a, x) => a + x.h, 0) + jawaban.length * 24 * s;
    susun = { tSize, bSize, tLines, qH, jawaban, fotoH, totalH };
    if (totalH <= areaBawah - areaAtas) break;
  }
  // Masih kepanjangan pada ukuran terkecil: pangkas baris jawaban terakhir.
  while (susun.totalH > areaBawah - areaAtas && susun.jawaban.length) {
    const akhir = susun.jawaban[susun.jawaban.length - 1];
    if (akhir.lines.length > 1) {
      akhir.lines.pop();
      akhir.lines[akhir.lines.length - 1] = `${akhir.lines[akhir.lines.length - 1].replace(/[.,;:]$/, '')}…`;
      susun.totalH -= susun.bSize * 1.44;
      akhir.h -= susun.bSize * 1.44;
    } else {
      susun.totalH -= akhir.h + 24 * s;
      susun.jawaban.pop();
    }
  }

  const warnaKiri = p.gelap ? tint(p.bg, 0.16) : '#ffffff';
  const tintaKiri = p.gelap ? '#f4f6f5' : '#1d2521';
  const warnaKanan = p.gelap ? shade(p.accent, 0.38) : tint(p.accent, 0.76);
  const tintaKanan = isDark(warnaKanan) ? '#f2fbf5' : '#17301f';
  const gelembung = (x, y, w, h, warna, kanan) => {
    shadowCard(ctx, e, x, y, w, h, 32 * s, warna, { blur: 16, dy: 5, alpha: 0.16 });
    ctx.save();
    ctx.fillStyle = warna;
    ctx.beginPath();
    if (kanan) { ctx.moveTo(x + w - 6 * s, y + 4 * s); ctx.lineTo(x + w + 18 * s, y + 2 * s); ctx.lineTo(x + w - 4 * s, y + 34 * s); }
    else { ctx.moveTo(x + 6 * s, y + 4 * s); ctx.lineTo(x - 18 * s, y + 2 * s); ctx.lineTo(x + 4 * s, y + 34 * s); }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  const capWaktu = (xKanan, yBawah, kanan, warna) => {
    ctx.save();
    setFont(ctx, F.poppins, 500, 23 * s);
    ctx.fillStyle = warna;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(jamDari(e), xKanan - (kanan ? 58 * s : 26 * s), yBawah - 24 * s);
    ctx.restore();
    if (kanan) {
      checkMark(ctx, xKanan - 50 * s, yBawah - 34 * s, 24 * s, '#2ea6d8', 4 * s);
      checkMark(ctx, xKanan - 38 * s, yBawah - 34 * s, 24 * s, '#2ea6d8', 4 * s);
    }
  };

  let y = areaAtas + Math.max(0, (areaBawah - areaAtas - susun.totalH) * 0.22);
  setFont(ctx, F.poppins, 700, susun.tSize);
  const qW = clamp(Math.max(...susun.tLines.map((l) => ctx.measureText(l).width), 300 * s) + 68 * s, 420 * s, 742 * s);
  gelembung(64 * s, y, qW, susun.qH, warnaKiri, false);
  let ty = y + 34 * s;
  if (eyebrow) {
    ctx.save();
    setFont(ctx, F.poppins, 700, 25 * s);
    ctx.fillStyle = isDark(p.accent) ? p.accent : shade(p.accent, 0.25);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ellipsize(ctx, eyebrow.toUpperCase(), qW - 68 * s), 98 * s, ty);
    ctx.restore();
    ty += 44 * s;
  }
  ctx.save();
  setFont(ctx, F.poppins, 700, susun.tSize);
  ctx.fillStyle = tintaKiri;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  susun.tLines.forEach((line, i) => ctx.fillText(line, 98 * s, ty + i * susun.tSize * 1.26));
  ctx.restore();
  capWaktu(64 * s + qW, y + susun.qH, false, p.gelap ? 'rgba(255,255,255,.55)' : 'rgba(40,50,45,.5)');
  y += susun.qH;
  if (slide.ikon) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.2)'; ctx.shadowBlur = 12 * s; ctx.shadowOffsetY = 4 * s;
    ctx.fillStyle = warnaKiri;
    roundRect(ctx, 104 * s, y - 24 * s, 76 * s, 52 * s, 26 * s); ctx.fill();
    ctx.restore();
    ikonTeks(ctx, slide.ikon, 142 * s, y + 4 * s, 36 * s);
  }

  if (susun.fotoH) {
    y += 26 * s;
    const fw = 640 * s;
    gelembung(W - 64 * s - fw, y, fw, susun.fotoH, warnaKanan, true);
    drawCover(ctx, e.image, W - 64 * s - fw + 12 * s, y + 12 * s, fw - 24 * s, susun.fotoH - 24 * s, 24 * s);
    y += susun.fotoH;
  }
  for (const j of susun.jawaban) {
    y += 24 * s;
    setFont(ctx, F.poppins, 400, susun.bSize);
    const w = clamp(Math.max(...j.lines.map((l) => ctx.measureText(l).width), 220 * s) + 68 * s, 320 * s, 726 * s);
    const x = W - 64 * s - w;
    gelembung(x, y, w, j.h, warnaKanan, true);
    ctx.save();
    setFont(ctx, F.poppins, 400, susun.bSize);
    ctx.fillStyle = tintaKanan;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    j.lines.forEach((line, i) => ctx.fillText(line, x + 34 * s, y + 30 * s + i * susun.bSize * 1.44));
    ctx.restore();
    capWaktu(x + w, y + j.h, true, isDark(warnaKanan) ? 'rgba(255,255,255,.6)' : 'rgba(23,48,31,.55)');
    y += j.h;
  }
  if (role === 'cta' && !susun.jawaban.length) {
    chip(ctx, e, 'Simpan postingan ini ya', W - 64 * s, y + 30 * s, {
      bg: warnaKanan, ink: tintaKanan, align: 'right', h: 76 * s, size: 34 * s, upper: false, weight: 600,
    });
  }

  // Bilah ketik: penanda gesernya menyamar jadi kolom pesan.
  const inputY = H - 146 * s;
  shadowCard(ctx, e, 56 * s, inputY, W - 56 * s - 176 * s, 92 * s, 46 * s, warnaKiri, { blur: 16, dy: 5, alpha: 0.16 });
  ctx.save();
  ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.55)' : 'rgba(40,50,45,.5)';
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath(); ctx.arc(118 * s, inputY + 46 * s, 26 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(118 * s, inputY + 50 * s, 15 * s, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  [-10, 10].forEach((dx) => { ctx.beginPath(); ctx.arc(118 * s + dx * s, inputY + 38 * s, 3.6 * s, 0, Math.PI * 2); ctx.fill(); });
  setFont(ctx, F.poppins, 400, 33 * s);
  ctx.fillStyle = p.gelap ? 'rgba(255,255,255,.55)' : 'rgba(40,50,45,.55)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(index < total - 1 ? 'Geser untuk lanjut…' : 'Tulis komentar kamu…', 172 * s, inputY + 48 * s);
  ctx.restore();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 16 * s; ctx.shadowOffsetY = 6 * s;
  ctx.fillStyle = p.accent;
  ctx.beginPath(); ctx.arc(W - 104 * s, inputY + 46 * s, 48 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = kontras(p.accent);
  ctx.lineWidth = 6 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(W - 128 * s, inputY + 46 * s); ctx.lineTo(W - 84 * s, inputY + 46 * s);
  ctx.moveTo(W - 102 * s, inputY + 28 * s); ctx.lineTo(W - 82 * s, inputY + 46 * s); ctx.lineTo(W - 102 * s, inputY + 64 * s);
  ctx.stroke();
  ctx.restore();
}

// --- f. Polaroid -----------------------------------------------------------

function gayaPolaroid(ctx, e) {
  const { W, H, s, p, role, slide, index } = e;
  ctx.fillStyle = gradasi(ctx, 0, 0, W * 0.2, H, [[0, p.bg], [1, p.bg2]]);
  ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H * 0.44, H * 0.2, W / 2, H * 0.5, H * 0.78);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,.38)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, e, 0, 0, W, H, { alpha: 0.05, n: 240, gelap: false });

  // Tali jemuran foto + lampu kecil: polaroidnya digantung, bukan ditempel.
  ctx.save();
  ctx.strokeStyle = p.gelap ? 'rgba(255,240,210,.55)' : 'rgba(90,70,45,.5)';
  ctx.lineWidth = 3.5 * s;
  ctx.beginPath();
  ctx.moveTo(-10, 54 * s);
  ctx.quadraticCurveTo(W / 2, 128 * s, W + 10, 38 * s);
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const t = 0.06 + i * 0.11;
    const bx = (1 - t) * (1 - t) * -10 + 2 * (1 - t) * t * (W / 2) + t * t * (W + 10);
    const by = (1 - t) * (1 - t) * 54 * s + 2 * (1 - t) * t * 128 * s + t * t * 38 * s;
    if (Math.abs(bx - W / 2) < 90 * s) continue;
    ctx.fillStyle = 'rgba(255,205,110,.28)';
    ctx.beginPath(); ctx.arc(bx, by + 20 * s, 24 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(bx, by + 20 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = p.gelap ? 'rgba(255,240,210,.55)' : 'rgba(90,70,45,.5)';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + 13 * s); ctx.stroke();
  }
  ctx.restore();

  const pol = { x: 96 * s, y: 118 * s, w: W - 192 * s, h: H - 118 * s - 152 * s };
  // Polaroid kedua mengintip di belakang.
  withRot(ctx, W / 2, pol.y + pol.h / 2, index % 2 ? -3.2 : 3.0, () => {
    shadowCard(ctx, e, pol.x + 30 * s, pol.y + 22 * s, pol.w, pol.h, 10 * s, '#e9e2d2', { blur: 36, dy: 14, alpha: 0.35 });
    ctx.fillStyle = tint(p.accent2, 0.55);
    ctx.fillRect(pol.x + 78 * s, pol.y + 70 * s, pol.w - 96 * s, pol.h * 0.5);
  });

  withRot(ctx, W / 2, pol.y + pol.h / 2, index % 2 ? 1.3 : -1.4, () => {
    shadowCard(ctx, e, pol.x, pol.y, pol.w, pol.h, 10 * s, '#fffef9', { blur: 58, dy: 24, alpha: 0.42 });
    const fx = pol.x + 48 * s;
    const fy = pol.y + 48 * s;
    const fw = pol.w - 96 * s;
    const fh = pol.h * (H > 1700 ? 0.55 : H < 1200 ? 0.38 : 0.47);
    if (!(e.image && drawCover(ctx, e.image, fx, fy, fw, fh, 4 * s))) {
      scene(ctx, e, fx, fy, fw, fh, 4 * s, { ikonSize: 185 * s });
    }
    // Kilap kaca + cap tanggal oranye ala kamera film.
    ctx.save();
    ctx.fillStyle = gradasi(ctx, fx, fy, fx + fw * 0.7, fy + fh, [[0, 'rgba(255,255,255,.2)'], [0.42, 'rgba(255,255,255,.04)'], [0.6, 'rgba(255,255,255,0)']]);
    ctx.fillRect(fx, fy, fw, fh);
    const d = tanggalProyek(e);
    setFont(ctx, F.grotesk, 700, 31 * s);
    ctx.fillStyle = 'rgba(255,150,60,.95)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.shadowColor = 'rgba(120,40,0,.6)';
    ctx.shadowBlur = 8 * s;
    ctx.fillText(`'${String(d.getFullYear()).slice(2)}  ${String(d.getMonth() + 1).padStart(2, '0')}  ${String(d.getDate()).padStart(2, '0')}`,
      fx + fw - 30 * s, fy + fh - 24 * s);
    ctx.restore();

    let y = fy + fh + 40 * s;
    const bawah = pol.y + pol.h - 42 * s;
    const eyebrow = eyebrowDari(e);
    if (eyebrow) {
      setFont(ctx, F.mont, 700, 23 * s);
      drawTracked(ctx, eyebrow.toUpperCase(), W / 2, y, {
        tracking: 6 * s, align: 'center', color: isDark(p.accent) ? p.accent : shade(p.accent, 0.38), maxWidth: fw - 60 * s,
      });
      y += 52 * s;
    }
    const sisa = bawah - y - 24 * s;
    const title = fitHead(ctx, e, judulDari(e), {
      maxWidth: fw - 40 * s, maxHeight: sisa * (role === 'cta' ? 0.58 : 0.5), maxLines: 4,
      start: (role === 'cover' ? 80 : 72) * s * vt(e), min: 42 * s,
      weight: 700, f: F.caveat, lineHeight: 1.0,
    });
    const body = fitBody(ctx, e, slide.isi, {
      maxWidth: fw - 70 * s, maxHeight: Math.max(60 * s, sisa - title.height),
      start: 48 * s, min: 33 * s, weight: 600, f: F.caveat, lineHeight: 1.13, gap: 0.2, bulletIndent: 40 * s,
    });
    y += Math.max(0, (sisa - title.height - body.height) * 0.32);
    y = drawHead(ctx, title, W / 2, y, { color: '#33291d', align: 'center' });
    y += 24 * s;
    drawBody(ctx, e, body, W / 2, y, { color: 'rgba(51,41,29,.82)', accent: p.accent, bullet: 'dot', align: 'center' });
  });

  // Jepitan kayu di tali.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.3)';
  ctx.shadowBlur = 12 * s;
  ctx.shadowOffsetY = 5 * s;
  ctx.fillStyle = gradasi(ctx, W / 2 - 24 * s, 0, W / 2 + 24 * s, 0, [[0, '#c99a63'], [0.5, '#e3bc85'], [1, '#b98850']]);
  roundRect(ctx, W / 2 - 24 * s, 58 * s, 48 * s, 104 * s, 10 * s);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(110,78,40,.65)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(W / 2, 66 * s); ctx.lineTo(W / 2, 154 * s); ctx.stroke();
  ctx.strokeStyle = 'rgba(70,70,80,.8)';
  ctx.lineWidth = 5 * s;
  ctx.beginPath(); ctx.arc(W / 2, 104 * s, 17 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  footer(ctx, e, {
    color: p.gelap ? '#fff6e6' : TINTA_KERTAS,
    muted: p.gelap ? 'rgba(255,246,230,.7)' : 'rgba(43,38,32,.6)',
    f: F.caveat, size: 40 * s, weight: 700, swipeY: H - 186 * s,
  });
}

// --- g. Majalah ------------------------------------------------------------

function garisBerlian(ctx, e, x, y, w, color) {
  const { s } = e;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w / 2 - 34 * s, y);
  ctx.moveTo(x + w / 2 + 34 * s, y); ctx.lineTo(x + w, y);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - 11 * s); ctx.lineTo(x + w / 2 + 11 * s, y);
  ctx.lineTo(x + w / 2, y + 11 * s); ctx.lineTo(x + w / 2 - 11 * s, y);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function gayaMajalah(ctx, e) {
  const { W, H, s, p, role, slide, index } = e;
  const pad = 80 * s;
  const cover = role === 'cover';
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, e, 0, 0, W, H, { alpha: 0.035, n: 200, gelap: !p.gelap });

  // Baris edisi + masthead serif + garis ganda.
  let y = 62 * s;
  setFont(ctx, F.mont, 700, 23 * s);
  drawTracked(ctx, `EDISI ${String(index + 1).padStart(2, '0')}`, pad, y, { tracking: 5 * s, color: p.sub });
  drawTracked(ctx, tanggalPanjang(e).toUpperCase(), W - pad, y, { tracking: 4 * s, align: 'right', color: p.sub, maxWidth: 420 * s });
  y += 44 * s;
  const masthead = namaBrand(e).toUpperCase();
  let mSize = (cover ? 108 : H < 1200 ? 52 : 64) * s;
  setFont(ctx, F.playfair, 800, mSize);
  while (ctx.measureText(masthead).width > W - pad * 2 && mSize > 34 * s) {
    mSize -= 4 * s;
    setFont(ctx, F.playfair, 800, mSize);
  }
  ctx.save();
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(ellipsize(ctx, masthead, W - pad * 2), W / 2, y);
  ctx.restore();
  y += mSize * 1.12 + 18 * s;
  ctx.save();
  ctx.fillStyle = p.ink;
  ctx.fillRect(pad, y, W - pad * 2, 7 * s);
  ctx.fillRect(pad, y + 13 * s, W - pad * 2, 2.5 * s);
  ctx.restore();
  y += 48 * s;

  const eyebrow = eyebrowDari(e) || (cover ? 'Edisi spesial' : `Bab ${index + 1}`);
  const bawah = H - 186 * s;
  const paras = paragraphs(slide.isi);
  const pembuka = paras.length && !paras[0].bullet ? [paras[0]] : [];
  const sisanya = pembuka.length ? paras.slice(1) : paras;

  if (cover || role === 'cta') {
    setFont(ctx, F.mont, 700, 26 * s);
    drawTracked(ctx, eyebrow.toUpperCase(), W / 2, y, {
      tracking: 8 * s, align: 'center', color: p.accent, maxWidth: W - pad * 2,
    });
    y += 62 * s;
    const fotoH = cover ? clamp(H * 0.25, 230 * s, 470 * s) : (e.image ? clamp(H * 0.22, 210 * s, 380 * s) : 0);
    const sisa = bawah - y - (fotoH ? fotoH + 44 * s : 0) - 40 * s;
    const title = fitHead(ctx, e, judulDari(e), {
      maxWidth: W - pad * 2, maxHeight: sisa * 0.6, maxLines: 5,
      start: (cover ? 96 : 88) * s * vt(e), min: 48 * s, weight: 800, f: F.playfair, lineHeight: 1.08,
    });
    const body = fitBody(ctx, e, slide.isi, {
      maxWidth: W - pad * 2 - 60 * s, maxHeight: Math.max(70 * s, sisa - title.height),
      start: cover ? 35 * s : 37 * s, min: 26 * s, weight: cover ? 600 : 500,
      f: cover ? F.poppins : F.lora, lineHeight: 1.45, gap: 0.4,
    });
    y += Math.max(0, (sisa - title.height - body.height) * 0.3);
    y = drawHead(ctx, title, W / 2, y, { color: p.ink, align: 'center' });
    y += 40 * s;
    if (fotoH) {
      if (!(e.image && drawCover(ctx, e.image, pad, y, W - pad * 2, fotoH, 6 * s))) {
        scene(ctx, e, pad, y, W - pad * 2, fotoH, 6 * s, { ikonSize: 150 * s });
      }
      ctx.save();
      ctx.fillStyle = p.accent;
      ctx.fillRect(pad, y + fotoH - 8 * s, 220 * s, 8 * s);
      ctx.restore();
      y += fotoH + 44 * s;
    } else {
      garisBerlian(ctx, e, W / 2 - 220 * s, y - 6 * s, 440 * s, p.accent);
      y += 30 * s;
    }
    // Baris sampul dengan palang aksen, ala coverline majalah.
    if (cover && body.height) {
      ctx.fillStyle = p.accent;
      ctx.fillRect(pad, y + 4 * s, 8 * s, Math.max(36 * s, body.height - 8 * s));
      drawBody(ctx, e, body, pad + 36 * s, y, { color: p.ink, accent: p.accent, bullet: 'dash' });
    } else {
      drawBody(ctx, e, body, W / 2, y, { color: p.sub, accent: p.accent, align: 'center' });
    }
  } else {
    // Halaman artikel: kolom utama + rel nomor halaman di kanan.
    const railX = W - pad - 128 * s;
    const w = railX - pad - 56 * s;
    ctx.save();
    ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.2)' : 'rgba(43,33,24,.18)';
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(railX - 28 * s, y + 6 * s); ctx.lineTo(railX - 28 * s, bawah); ctx.stroke();
    ctx.restore();
    setFont(ctx, F.mont, 700, 22 * s);
    drawTracked(ctx, 'HAL.', railX + 64 * s, y + 10 * s, { tracking: 5 * s, align: 'center', color: p.sub });
    ctx.save();
    setFont(ctx, F.playfair, 800, 104 * s);
    ctx.fillStyle = p.accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(String(index + 1), railX + 64 * s, y + 48 * s);
    ctx.restore();
    if (slide.ikon) {
      ctx.save();
      ctx.fillStyle = tint(p.accent, p.gelap ? 0.1 : 0.86);
      ctx.beginPath(); ctx.arc(railX + 64 * s, y + 240 * s, 56 * s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ikonTeks(ctx, slide.ikon, railX + 64 * s, y + 244 * s, 62 * s);
    }
    kilau(ctx, railX + 64 * s, bawah - 40 * s, 20 * s, rgba(p.accent, 0.8));

    setFont(ctx, F.mont, 700, 26 * s);
    drawTracked(ctx, eyebrow.toUpperCase(), pad, y, { tracking: 7 * s, color: p.accent, maxWidth: w });
    y += 60 * s;
    const fotoH = e.image ? clamp(H * 0.2, 185 * s, 400 * s) : 0;
    const sisa = bawah - y - (fotoH ? fotoH + 58 * s : 0) - 80 * s;
    const title = fitHead(ctx, e, judulDari(e), {
      maxWidth: w, maxHeight: sisa * 0.46, maxLines: 5,
      start: 82 * s * vt(e), min: 44 * s, weight: 800, f: F.playfair, lineHeight: 1.1,
    });
    const stand = fitBody(ctx, e, pembuka.map((x) => ({ ...x, bullet: false, text: x.text.slice(1) })), {
      maxWidth: w - 86 * s, maxHeight: Math.max(60 * s, (sisa - title.height) * 0.44),
      start: 39 * s, min: 28 * s, weight: 500, f: F.lora, lineHeight: 1.5, style: 'italic',
    });
    const body = fitBody(ctx, e, sisanya, {
      maxWidth: w, maxHeight: Math.max(60 * s, sisa - title.height - stand.height - 70 * s),
      start: 35 * s, min: 26 * s, weight: 500, f: F.lora, lineHeight: 1.52, gap: 0.5, bulletIndent: 72 * s,
    });
    y = drawHead(ctx, title, pad, y, { color: p.ink });
    y += 30 * s;
    ctx.save();
    setFont(ctx, F.poppins, 600, 26 * s);
    ctx.fillStyle = p.sub;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ellipsize(ctx, `Oleh ${handleDari(e) || namaBrand(e)}  •  ${tanggalPanjang(e)}`, w), pad, y);
    ctx.restore();
    y += 62 * s;
    if (fotoH) {
      drawCover(ctx, e.image, pad, y, w, fotoH, 6 * s);
      ctx.save();
      setFont(ctx, F.lora, 500, 25 * s, 'italic');
      ctx.fillStyle = p.sub;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(ellipsize(ctx, `Foto: ${eyebrow.toLowerCase()} — dokumentasi ${handleDari(e) || namaBrand(e)}`, w), pad, y + fotoH + 14 * s);
      ctx.restore();
      y += fotoH + 58 * s;
    }
    if (stand.height) {
      // Huruf awal raksasa (drop cap) di pinggir paragraf pembuka.
      const huruf = (pembuka[0]?.text || '').slice(0, 1).toUpperCase();
      ctx.save();
      setFont(ctx, F.playfair, 800, 92 * s);
      ctx.fillStyle = p.accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      if (huruf) ctx.fillText(huruf, pad, y - 8 * s);
      ctx.restore();
      y = drawBody(ctx, e, stand, pad + 86 * s, y, { color: p.ink, accent: p.accent });
      y += 30 * s;
    }
    if (body.height) {
      garisBerlian(ctx, e, pad, y, Math.min(w, 380 * s), rgba(p.accent, 0.75));
      y += 36 * s;
      drawBody(ctx, e, body, pad, y, { color: p.sub, accent: p.accent, bullet: 'num' });
    }
  }
  footer(ctx, e, {
    color: p.ink, muted: p.sub, pad, f: F.mont, weight: 700, size: 26 * s,
    garis: p.gelap ? 'rgba(255,255,255,.2)' : 'rgba(43,33,24,.2)',
  });
}

// --- h. Data & Bukti -------------------------------------------------------

const formatAngka = (v) => {
  const bulat = Math.round(v * 100) / 100;
  const [utuh, desimal] = String(Math.abs(bulat)).split('.');
  const ribuan = utuh.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${bulat < 0 ? '-' : ''}${ribuan}${desimal ? `,${desimal}` : ''}`;
};

/** Bagi ruang vertikal: yang fleksibel menyusut dulu, grafik terakhir. */
function bagiRuang(ingin, lantai, total) {
  const hasil = { ...ingin };
  let lebih = Object.values(hasil).reduce((a, b) => a + b, 0) - total;
  if (lebih <= 0) return hasil;
  const fleksibel = Object.keys(hasil).filter((k) => k !== 'chart');
  const bisaTotal = fleksibel.reduce((a, k) => a + Math.max(0, hasil[k] - lantai[k]), 0);
  const dipotong = Math.min(lebih, bisaTotal);
  for (const k of fleksibel) {
    const bisa = Math.max(0, hasil[k] - lantai[k]);
    hasil[k] -= bisaTotal ? dipotong * (bisa / bisaTotal) : 0;
  }
  lebih -= dipotong;
  if (lebih > 0 && hasil.chart) hasil.chart = Math.max(140, hasil.chart - lebih);
  return hasil;
}

function gayaData(ctx, e) {
  const { W, H, s, p, slide } = e;
  const pad = 76 * s;
  const adaFoto = e.image ? drawCover(ctx, e.image, 0, 0, W, H) : false;
  if (adaFoto) {
    ctx.fillStyle = p.gelap ? 'rgba(4,14,28,.9)' : 'rgba(250,250,252,.92)';
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = gradasi(ctx, 0, 0, W * 0.4, H, [[0, p.bg2], [0.5, p.bg], [1, p.bg]]);
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.92, H * 0.04, 10, W * 0.92, H * 0.04, 520 * s);
    glow.addColorStop(0, rgba(p.accent, 0.28));
    glow.addColorStop(1, rgba(p.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.05)' : 'rgba(10,30,60,.06)';
    ctx.lineWidth = 2 * s;
    for (let x = 108 * s; x < W; x += 108 * s) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 108 * s; y < H; y += 108 * s) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();
  }

  const data = parseChartData(slide.data || '');
  const barisData = String(slide.data || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const akhiran = barisData.length && barisData.every((x) => x.includes('%')) ? '%' : '';
  const eyebrow = eyebrowDari(e);

  let y = 66 * s;
  chip(ctx, e, '●  Data', pad, y, {
    bg: rgba(p.accent, p.gelap ? 0.18 : 0.14), ink: p.gelap ? p.accent : shade(p.accent, 0.25),
    h: 50 * s, size: 25 * s, f: F.grotesk, garis: rgba(p.accent, 0.55),
  });
  if (slide.ikon) ikonTeks(ctx, slide.ikon, W - pad - 30 * s, y + 28 * s, 48 * s);
  y += 84 * s;
  const bawah = H - 188 * s;

  if (!data.length) {
    // Jujur kosong: kerangka grafik tanpa satu pun angka karangan.
    const title = fitHead(ctx, e, judulDari(e), {
      maxWidth: W - pad * 2, maxHeight: (bawah - y) * 0.3, maxLines: 4,
      start: 72 * s * vt(e), min: 42 * s, weight: 700, f: F.grotesk, lineHeight: 1.12,
    });
    y = drawHead(ctx, title, pad, y, { color: p.ink }) + 34 * s;
    const body = fitBody(ctx, e, slide.isi, {
      maxWidth: W - pad * 2, maxHeight: (bawah - y) * 0.34,
      start: 37 * s, min: 27 * s, weight: 400, f: F.poppins, lineHeight: 1.52,
    });
    y = drawBody(ctx, e, body, pad, y, { color: p.sub, accent: p.accent }) + 44 * s;
    const fh = Math.max(200 * s, bawah - y);
    ctx.save();
    ctx.fillStyle = p.gelap ? 'rgba(255,255,255,.05)' : 'rgba(10,30,60,.04)';
    roundRect(ctx, pad, y, W - pad * 2, fh, 36 * s);
    ctx.fill();
    ctx.strokeStyle = rgba(p.accent, 0.6);
    ctx.lineWidth = 3 * s;
    ctx.setLineDash?.([14 * s, 12 * s]);
    roundRect(ctx, pad, y, W - pad * 2, fh, 36 * s);
    ctx.stroke();
    ctx.setLineDash?.([]);
    ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.12)' : 'rgba(10,30,60,.12)';
    ctx.lineWidth = 2 * s;
    for (let i = 1; i < 5; i++) {
      const gx = pad + 70 * s + ((W - pad * 2 - 140 * s) / 4) * i;
      ctx.beginPath(); ctx.moveTo(gx, y + 46 * s); ctx.lineTo(gx, y + fh - 46 * s); ctx.stroke();
    }
    ctx.strokeStyle = rgba(p.accent, 0.7);
    ctx.lineWidth = 3.5 * s;
    ctx.beginPath();
    ctx.moveTo(pad + 70 * s, y + 40 * s);
    ctx.lineTo(pad + 70 * s, y + fh - 46 * s);
    ctx.lineTo(W - pad - 56 * s, y + fh - 46 * s);
    ctx.stroke();
    ctx.restore();
    ikonTeks(ctx, slide.ikon || '📊', W / 2, y + fh / 2 - 66 * s, 76 * s);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    setFont(ctx, F.grotesk, 700, 40 * s);
    ctx.fillStyle = p.ink;
    ctx.fillText('Belum ada data', W / 2, y + fh / 2 - 6 * s);
    setFont(ctx, F.poppins, 400, 29 * s);
    ctx.fillStyle = p.sub;
    ctx.fillText('Isi data di editor, satu baris per batang.', W / 2, y + fh / 2 + 56 * s);
    ctx.restore();
    footer(ctx, e, { color: p.ink, muted: p.sub, pad, f: F.grotesk, weight: 600 });
    return;
  }

  const ruang = bagiRuang(
    { judul: 178 * s, raksasa: 164 * s, chart: (58 + data.length * 86) * s, arti: 230 * s },
    { judul: 98 * s, raksasa: 104 * s, chart: 200 * s, arti: 112 * s },
    bawah - y - 3 * 28 * s,
  );
  const sisaRuang = bawah - y - 3 * 28 * s - Object.values(ruang).reduce((a, b) => a + b, 0);
  if (sisaRuang > 0) {
    ruang.chart += sisaRuang * 0.42;
    ruang.arti += sisaRuang * 0.38;
    ruang.raksasa += sisaRuang * 0.2;
  }
  const title = fitHead(ctx, e, judulDari(e), {
    maxWidth: W - pad * 2, maxHeight: ruang.judul, maxLines: 3,
    start: 64 * s * vt(e), min: 40 * s, weight: 700, f: F.grotesk, lineHeight: 1.12,
  });
  y = drawHead(ctx, title, pad, y, { color: p.ink });
  y += 28 * s + Math.max(0, ruang.judul - title.height) * 0.4;

  // Angka raksasa dari data pertama + labelnya, seperti papan skor.
  const pertama = data[0];
  const teksAngka = `${formatAngka(pertama.value)}${akhiran}`;
  let aSize = Math.min(172 * s, ruang.raksasa * 1.02);
  setFont(ctx, F.grotesk, 700, aSize);
  while (ctx.measureText(teksAngka).width > 570 * s && aSize > 56 * s) {
    aSize -= 6 * s;
    setFont(ctx, F.grotesk, 700, aSize);
  }
  ctx.save();
  ctx.fillStyle = gradasi(ctx, pad, y, pad + 520 * s, y + ruang.raksasa, [[0, tint(p.accent, 0.25)], [1, p.accent]]);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = rgba(p.accent, 0.45);
  ctx.shadowBlur = 34 * s;
  ctx.fillText(teksAngka, pad - 6 * s, y - aSize * 0.08);
  ctx.restore();
  const xLabel = pad + Math.min(600 * s, ctx.measureText(teksAngka).width + 56 * s);
  ctx.save();
  ctx.strokeStyle = rgba(p.accent, 0.5);
  ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(xLabel - 28 * s, y + 12 * s); ctx.lineTo(xLabel - 28 * s, y + ruang.raksasa - 20 * s); ctx.stroke();
  ctx.restore();
  const labelBesar = fitBody(ctx, e, [{ bullet: false, text: pertama.label }], {
    maxWidth: W - pad - xLabel, maxHeight: ruang.raksasa - 30 * s,
    start: 38 * s, min: 26 * s, weight: 600, f: F.poppins, lineHeight: 1.3,
  });
  drawBody(ctx, e, labelBesar, xLabel, y + Math.max(6 * s, (ruang.raksasa - labelBesar.height) / 2 - 10 * s), { color: p.ink, accent: p.accent });
  y += ruang.raksasa + 28 * s;

  // Kartu grafik batang horizontal; batang tertinggi berwarna aksen kedua.
  const card = { x: pad, y, w: W - pad * 2, h: ruang.chart };
  ctx.save();
  ctx.fillStyle = p.gelap ? 'rgba(255,255,255,.065)' : 'rgba(255,255,255,.92)';
  roundRect(ctx, card.x, card.y, card.w, card.h, 36 * s);
  ctx.fill();
  ctx.strokeStyle = rgba(p.accent, 0.32);
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
  ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.08)' : 'rgba(10,30,60,.08)';
  ctx.lineWidth = 2 * s;
  for (let i = 1; i < 4; i++) {
    const gx = card.x + 46 * s + ((card.w - 92 * s) / 4) * i;
    ctx.beginPath(); ctx.moveTo(gx, card.y + 30 * s); ctx.lineTo(gx, card.y + card.h - 30 * s); ctx.stroke();
  }
  ctx.restore();
  const maks = Math.max(...data.map((d) => d.value), 0.0001);
  const rowH = (card.h - 56 * s) / data.length;
  const labelSize = clamp(rowH * 0.34, 24 * s, 32 * s);
  const trackH = clamp(rowH * 0.32, 17 * s, 32 * s);
  data.forEach((d, i) => {
    const ry = card.y + 28 * s + i * rowH;
    const tertinggi = d.value === maks;
    const warna = tertinggi ? p.accent2 : p.accent;
    ctx.save();
    setFont(ctx, F.poppins, 600, labelSize);
    ctx.fillStyle = p.gelap ? 'rgba(238,247,255,.92)' : p.ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ellipsize(ctx, d.label, card.w - 92 * s - 190 * s), card.x + 46 * s, ry);
    setFont(ctx, F.grotesk, 700, labelSize * 1.14);
    ctx.fillStyle = warna;
    ctx.textAlign = 'right';
    ctx.fillText(`${formatAngka(d.value)}${akhiran}`, card.x + card.w - 46 * s, ry - 3 * s);
    ctx.restore();
    const ty = ry + labelSize + 12 * s;
    fillRR(ctx, card.x + 46 * s, ty, card.w - 92 * s, trackH, trackH / 2, p.gelap ? 'rgba(255,255,255,.11)' : 'rgba(10,30,60,.1)');
    const lebar = Math.max(d.value > 0 ? 26 * s : 0, (card.w - 92 * s) * (d.value / maks));
    if (lebar > 0) {
      ctx.save();
      ctx.shadowColor = rgba(warna, 0.5);
      ctx.shadowBlur = 18 * s;
      ctx.fillStyle = gradasi(ctx, card.x + 46 * s, 0, card.x + 46 * s + lebar, 0, [[0, shade(warna, 0.12)], [1, tint(warna, 0.22)]]);
      roundRect(ctx, card.x + 46 * s, ty, lebar, trackH, trackH / 2);
      ctx.fill();
      ctx.restore();
    }
  });
  y += ruang.chart + 28 * s;

  if (slide.isi) {
    setFont(ctx, F.grotesk, 700, 24 * s);
    drawTracked(ctx, 'ARTINYA', pad, y, { tracking: 7 * s, color: p.accent2 });
    const body = fitBody(ctx, e, slide.isi, {
      maxWidth: W - pad * 2, maxHeight: Math.max(50 * s, ruang.arti - 46 * s),
      start: 35 * s, min: 26 * s, weight: 400, f: F.poppins, lineHeight: 1.42, gap: 0.3,
    });
    drawBody(ctx, e, body, pad, y + 46 * s, { color: p.sub, accent: p.accent });
  }
  if (eyebrow) {
    ctx.save();
    setFont(ctx, F.poppins, 500, 24 * s);
    ctx.fillStyle = p.gelap ? 'rgba(159,192,220,.75)' : p.sub;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(ellipsize(ctx, `Sumber: ${eyebrow}`, 520 * s), W - pad, y - 6 * s);
    ctx.restore();
  }
  footer(ctx, e, { color: p.ink, muted: p.sub, pad, f: F.grotesk, weight: 600 });
}

// --- i. Belah Sebelum–Sesudah ----------------------------------------------

function pisahSebelumSesudah(e) {
  const isi = String(e.slide.isi || '');
  const cocok = isi.match(/SEBELUM\s*[:\-–]\s*([\s\S]*?)\s*SESUDAH\s*[:\-–]\s*([\s\S]*)/i);
  if (cocok) return { sebelum: cocok[1].trim(), sesudah: cocok[2].trim() };
  const paras = paragraphs(isi);
  if (paras.length >= 2) {
    const keTeks = (x) => `${x.bullet ? '• ' : ''}${x.text}`;
    return { sebelum: keTeks(paras[0]), sesudah: paras.slice(1).map(keTeks).join('\n') };
  }
  if (paras.length === 1) {
    const kalimat = paras[0].text.split(/(?<=[.!?])\s+/).filter(Boolean);
    if (kalimat.length >= 2) {
      const tengah = Math.ceil(kalimat.length / 2);
      return { sebelum: kalimat.slice(0, tengah).join(' '), sesudah: kalimat.slice(tengah).join(' ') };
    }
    return { sebelum: judulDari(e), sesudah: paras[0].text };
  }
  return { sebelum: judulDari(e), sesudah: eyebrowDari(e) };
}

function gayaBelah(ctx, e) {
  const { W, H, s, p, slide } = e;
  const pad = 76 * s;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, e, 0, 0, W, H, { alpha: 0.035, n: 180, gelap: !p.gelap });

  let y = 72 * s;
  const eyebrow = eyebrowDari(e);
  if (eyebrow) {
    chip(ctx, e, eyebrow, pad, y, { bg: p.ink, ink: kontras(p.ink), h: 52 * s, size: 25 * s, maxWidth: 620 * s });
    y += 80 * s;
  }
  if (slide.ikon) ikonTeks(ctx, slide.ikon, W - pad - 30 * s, 98 * s, 52 * s);
  const title = fitHead(ctx, e, judulDari(e), {
    maxWidth: W - pad * 2, maxHeight: clamp(H * 0.15, 118 * s, 250 * s), maxLines: 3,
    start: 70 * s * vt(e), min: 42 * s, weight: 800, f: F.mont, lineHeight: 1.1,
  });
  y = drawHead(ctx, title, pad, y, { color: p.ink }) + 36 * s;

  const bawah = H - 186 * s;
  const celah = 58 * s;
  const panelH = (bawah - y - celah) / 2;
  const { sebelum, sesudah } = pisahSebelumSesudah(e);
  const panel = (py, { label, teks, warna, warna2, chipBg, chipInk, bullet, redup }) => {
    shadowCard(ctx, e, pad, py, W - pad * 2, panelH, 42 * s, warna, { blur: 38, dy: 14, alpha: 0.26 });
    if (e.image && drawCover(ctx, e.image, pad, py, W - pad * 2, panelH, 42 * s)) {
      // Foto yang sama dua kali: di atas suram, di bawah hidup.
      ctx.save();
      ctx.fillStyle = redup ? 'rgba(28,26,28,.88)' : rgba(warna2, 0.86);
      roundRect(ctx, pad, py, W - pad * 2, panelH, 42 * s);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.save();
      ctx.fillStyle = gradasi(ctx, pad, py, W - pad, py + panelH, [[0, warna], [1, warna2]]);
      roundRect(ctx, pad, py, W - pad * 2, panelH, 42 * s);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.beginPath(); ctx.arc(W - pad - 40 * s, py + panelH * 0.16, 190 * s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(W - pad - 40 * s, py + panelH * 0.16, 125 * s, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    chip(ctx, e, label, pad + 52 * s, py + 36 * s, {
      bg: chipBg, ink: chipInk, h: 58 * s, size: 29 * s, f: F.mont, weight: 800,
    });
    const body = fitBody(ctx, e, teks, {
      maxWidth: W - pad * 2 - 104 * s, maxHeight: panelH - 156 * s,
      start: 43 * s, min: 28 * s, weight: redup ? 500 : 600, f: F.poppins, lineHeight: 1.46, gap: 0.45, bulletIndent: 58 * s,
    });
    drawBody(ctx, e, body, pad + 52 * s, py + 124 * s + Math.max(0, (panelH - 156 * s - body.height) * 0.3), {
      color: redup ? 'rgba(255,255,255,.82)' : '#ffffff',
      accent: redup ? '#ff8a7a' : '#b8ffd2', bullet,
    });
  };

  panel(y, {
    label: '✕  Sebelum', teks: sebelum, warna: '#35302e', warna2: shade(p.accent, 0.45),
    chipBg: p.accent, chipInk: '#ffffff', bullet: 'silang', redup: true,
  });
  panel(y + panelH + celah, {
    label: '✓  Sesudah', teks: sesudah, warna: shade(p.accent2, 0.08), warna2: p.bg2.startsWith('#') && isDark(p.bg2) ? p.bg2 : shade(p.accent2, 0.35),
    chipBg: '#ffffff', chipInk: shade(p.accent2, 0.15), bullet: 'check', redup: false,
  });

  // Lencana panah di jahitan dua panel.
  const cy = y + panelH + celah / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(20,16,8,.32)';
  ctx.shadowBlur = 24 * s;
  ctx.shadowOffsetY = 8 * s;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(W / 2, cy, 56 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = shade(p.accent2, 0.1);
  ctx.lineWidth = 8 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(W / 2, cy - 26 * s); ctx.lineTo(W / 2, cy + 24 * s);
  ctx.moveTo(W / 2 - 20 * s, cy + 4 * s); ctx.lineTo(W / 2, cy + 26 * s); ctx.lineTo(W / 2 + 20 * s, cy + 4 * s);
  ctx.stroke();
  ctx.restore();

  footer(ctx, e, { color: p.ink, muted: p.sub, pad, accent: p.accent2, f: F.mont, weight: 700 });
}

// --- j. Breaking News ------------------------------------------------------

function gayaBerita(ctx, e) {
  const { W, H, s, p, role, slide, index, total } = e;
  const pad = 80 * s;
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, W, H);

  // Nama media + tanggal, lalu spanduk merah selebar layar.
  ctx.save();
  setFont(ctx, F.playfair, 800, 40 * s);
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(ellipsize(ctx, namaBrand(e).toUpperCase(), 520 * s), pad, 76 * s);
  setFont(ctx, F.poppins, 500, 26 * s);
  ctx.fillStyle = p.sub;
  ctx.textAlign = 'right';
  ctx.fillText(tanggalPanjang(e), W - pad, 78 * s);
  ctx.restore();

  const barY = 122 * s;
  const barH = 88 * s;
  ctx.fillStyle = gradasi(ctx, 0, barY, W, barY, [[0, shade(p.accent, 0.14)], [0.55, p.accent], [1, shade(p.accent, 0.05)]]);
  ctx.fillRect(0, barY, W, barH);
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath();
  ctx.moveTo(W - 250 * s, barY); ctx.lineTo(W, barY); ctx.lineTo(W, barY + barH); ctx.lineTo(W - 292 * s, barY + barH);
  ctx.closePath(); ctx.fill();
  setFont(ctx, F.mont, 800, 47 * s);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BREAKING', pad, barY + barH / 2 + 3 * s);
  const wBreaking = ctx.measureText('BREAKING').width;
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  ctx.beginPath();
  const sx = pad + wBreaking + 34 * s;
  ctx.moveTo(sx + 14 * s, barY + 16 * s); ctx.lineTo(sx + 22 * s, barY + 16 * s);
  ctx.lineTo(sx + 8 * s, barY + barH - 16 * s); ctx.lineTo(sx, barY + barH - 16 * s);
  ctx.closePath(); ctx.fill();
  setFont(ctx, F.mont, 700, 28 * s);
  ctx.fillStyle = '#ffffff';
  const kategori = (eyebrowDari(e) || 'Terkini').toUpperCase();
  ctx.fillText(ellipsize(ctx, kategori, W - sx - 330 * s), sx + 48 * s, barY + barH / 2 + 3 * s);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(W - 176 * s, barY + barH / 2, 11 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.arc(W - 176 * s, barY + barH / 2, 20 * s, 0, Math.PI * 2); ctx.fill();
  setFont(ctx, F.mont, 800, 30 * s);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('LIVE', W - 146 * s, barY + barH / 2 + 3 * s);
  ctx.restore();

  let y = barY + barH + 52 * s;
  const bawah = H - 146 * s;
  const paras = paragraphs(slide.isi);
  const pembuka = paras.length && !paras[0].bullet ? [paras[0]] : [];
  const sisanya = pembuka.length ? paras.slice(1) : paras;
  const fotoH = e.image ? clamp(H * 0.2, 185 * s, 420 * s) : 0;
  const kotak = !fotoH && sisanya.length > 0;
  const sisaTeks = bawah - y - (fotoH ? fotoH + 64 * s : 0) - 104 * s - (kotak ? 116 * s : 0) - 60 * s;
  const title = fitHead(ctx, e, judulDari(e), {
    maxWidth: W - pad * 2, maxHeight: sisaTeks * (role === 'cover' ? 0.54 : 0.47), maxLines: 5,
    start: (role === 'cover' ? 94 : 87) * s * vt(e), min: 44 * s,
    weight: 800, f: F.playfair, lineHeight: 1.1,
  });
  const stand = fitBody(ctx, e, pembuka, {
    maxWidth: W - pad * 2, maxHeight: Math.max(56 * s, (sisaTeks - title.height) * 0.42),
    start: 42 * s, min: 28 * s, weight: 500, f: F.lora, lineHeight: 1.52,
  });
  const body = fitBody(ctx, e, sisanya, {
    maxWidth: W - pad * 2 - (kotak ? 88 * s : 0),
    maxHeight: Math.max(56 * s, sisaTeks - title.height - stand.height),
    start: 38 * s, min: 26 * s, weight: 500, f: kotak ? F.poppins : F.lora, lineHeight: 1.54, gap: 0.62, bulletIndent: 58 * s,
  });

  y = drawHead(ctx, title, pad, y, { color: p.ink });
  if (stand.height) y = drawBody(ctx, e, stand, pad, y + 30 * s, { color: p.sub, accent: p.accent }) + 6 * s;
  y += 34 * s;
  // Baris penulis.
  ctx.save();
  ctx.strokeStyle = p.gelap ? 'rgba(255,255,255,.16)' : 'rgba(17,17,17,.14)';
  ctx.lineWidth = 2 * s;
  ctx.beginPath(); ctx.moveTo(pad, y - 16 * s); ctx.lineTo(W - pad, y - 16 * s); ctx.stroke();
  ctx.fillStyle = p.accent;
  ctx.beginPath(); ctx.arc(pad + 30 * s, y + 30 * s, 30 * s, 0, Math.PI * 2); ctx.fill();
  setFont(ctx, F.poppins, 700, 30 * s);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(namaBrand(e).slice(0, 1).toUpperCase(), pad + 30 * s, y + 32 * s);
  ctx.textAlign = 'left';
  setFont(ctx, F.poppins, 700, 29 * s);
  ctx.fillStyle = p.ink;
  ctx.fillText(ellipsize(ctx, handleDari(e) || namaBrand(e), 440 * s), pad + 82 * s, y + 18 * s);
  setFont(ctx, F.poppins, 400, 25 * s);
  ctx.fillStyle = p.sub;
  ctx.fillText(`${tanggalPanjang(e)}  •  pukul ${jamDari(e)}`, pad + 82 * s, y + 52 * s);
  ctx.restore();
  if (slide.ikon) ikonTeks(ctx, slide.ikon, W - pad - 30 * s, y + 32 * s, 50 * s);
  y += 104 * s;

  if (fotoH) {
    drawCover(ctx, e.image, pad, y, W - pad * 2, fotoH, 8 * s);
    chip(ctx, e, 'Dokumentasi', pad + 22 * s, y + 22 * s, {
      bg: 'rgba(10,10,12,.78)', ink: '#ffffff', h: 46 * s, size: 23 * s,
    });
    ctx.save();
    setFont(ctx, F.lora, 500, 25 * s, 'italic');
    ctx.fillStyle = p.sub;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(ellipsize(ctx, `${eyebrowDari(e) || 'Peristiwa terkini'} — foto ${handleDari(e) || namaBrand(e)}`, W - pad * 2), pad, y + fotoH + 14 * s);
    ctx.restore();
    y += fotoH + 64 * s;
  }
  if (body.height && kotak) {
    const bh = body.height + 116 * s;
    fillRR(ctx, pad, y, W - pad * 2, bh, 20 * s, p.gelap ? 'rgba(255,255,255,.07)' : tint(p.accent, 0.93));
    ctx.fillStyle = p.accent;
    ctx.fillRect(pad, y + 18 * s, 9 * s, bh - 36 * s);
    setFont(ctx, F.mont, 800, 25 * s);
    drawTracked(ctx, 'POIN PENTING', pad + 48 * s, y + 34 * s, { tracking: 6 * s, color: p.accent });
    drawBody(ctx, e, body, pad + 48 * s, y + 88 * s, { color: p.ink, accent: p.accent, bullet: 'check' });
  } else if (body.height) {
    drawBody(ctx, e, body, pad, y, { color: p.ink, accent: p.accent, bullet: 'dash' });
  }

  // Ticker bawah ala siaran langsung: penanda geser + nomor halaman.
  const tickH = 92 * s;
  ctx.fillStyle = '#101012';
  ctx.fillRect(0, H - tickH, W, tickH);
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.moveTo(0, H - tickH); ctx.lineTo(252 * s, H - tickH); ctx.lineTo(222 * s, H); ctx.lineTo(0, H);
  ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.textBaseline = 'middle';
  setFont(ctx, F.mont, 800, 31 * s);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText('TERKINI', 118 * s, H - tickH / 2 + 3 * s);
  setFont(ctx, F.poppins, 600, 31 * s);
  ctx.textAlign = 'left';
  ctx.fillText(index < total - 1 ? 'Geser untuk lanjutan berita  →' : 'Simpan dan bagikan berita ini', 292 * s, H - tickH / 2 + 3 * s);
  setFont(ctx, F.mont, 700, 28 * s);
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1} / ${total}`, W - 56 * s, H - tickH / 2 + 3 * s);
  ctx.restore();
}

// --- k. Checklist Kertas ---------------------------------------------------

function gayaChecklist(ctx, e) {
  const { W, H, s, p, role, slide, index } = e;
  // Meja sage lembut supaya kertas putihnya menonjol.
  ctx.fillStyle = mix(p.bg, p.accent, p.gelap ? 0.06 : 0.16);
  ctx.fillRect(0, 0, W, H);
  grain(ctx, e, 0, 0, W, H, { alpha: 0.05, n: 260, gelap: !p.gelap });

  const kertas = { x: 68 * s, y: 96 * s, w: W - 136 * s, h: H - 96 * s - 198 * s };
  withRot(ctx, W / 2, kertas.y + kertas.h / 2, index % 2 ? 0.5 : -0.5, () => {
    shadowCard(ctx, e, kertas.x, kertas.y, kertas.w, kertas.h, 12 * s, KERTAS, { blur: 48, dy: 20, alpha: 0.3 });
    ctx.save();
    roundRect(ctx, kertas.x, kertas.y, kertas.w, kertas.h, 12 * s);
    ctx.clip?.();
    ctx.strokeStyle = 'rgba(86,118,186,.22)';
    ctx.lineWidth = 2.5 * s;
    for (let y = kertas.y + 92 * s; y < kertas.y + kertas.h; y += 66 * s) {
      ctx.beginPath(); ctx.moveTo(kertas.x, y); ctx.lineTo(kertas.x + kertas.w, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(224,82,82,.6)';
    ctx.beginPath(); ctx.moveTo(kertas.x + 112 * s, kertas.y); ctx.lineTo(kertas.x + 112 * s, kertas.y + kertas.h); ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 6; i++) {
      const cy = kertas.y + kertas.h * (0.09 + i * 0.164);
      ctx.save();
      ctx.fillStyle = mix(p.bg, p.accent, 0.16);
      ctx.beginPath(); ctx.arc(kertas.x + 56 * s, cy, 23 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,85,70,.4)';
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.restore();
    }

    const x = kertas.x + 152 * s;
    const w = kertas.w - 152 * s - 66 * s;
    let y = kertas.y + 74 * s;
    const eyebrow = eyebrowDari(e);
    if (eyebrow) {
      chip(ctx, e, eyebrow, x, y, {
        bg: rgba(p.accent, 0.15), ink: shade(p.accent, 0.12), h: 50 * s, size: 25 * s, maxWidth: w - 120 * s,
      });
      y += 78 * s;
    }
    if (slide.ikon) ikonTeks(ctx, slide.ikon, x + w - 34 * s, kertas.y + 104 * s, 58 * s);

    const paras = paragraphs(slide.isi);
    const bullets = paras.filter((t) => t.bullet);
    const intro = bullets.length && paras.length && !paras[0].bullet ? [paras[0]] : [];
    let items = (bullets.length ? bullets : paras).map((t) => t.text);
    if (items.length === 1) {
      const kalimat = items[0].split(/(?<=[.!?])\s+/).filter(Boolean);
      if (kalimat.length >= 2) items = kalimat;
    }
    if (!items.length) items = [judulDari(e)];
    items = items.slice(0, 7);
    const selesai = role === 'cta' ? items.length : role === 'cover' ? Math.min(1, items.length) : Math.ceil(items.length / 2);

    const fotoH = e.image ? clamp(H * 0.14, 128 * s, 290 * s) : 0;
    const bawahIsi = kertas.y + kertas.h - 112 * s; // ruang stempel
    const sisa = bawahIsi - y - (fotoH ? fotoH + 36 * s : 0) - 84 * s;
    const title = fitHead(ctx, e, judulDari(e), {
      maxWidth: w, maxHeight: sisa * 0.37, maxLines: 4,
      start: 68 * s * vt(e), min: 40 * s, weight: 800, f: F.poppins, lineHeight: 1.14,
    });
    const introFit = fitBody(ctx, e, intro, {
      maxWidth: w, maxHeight: Math.max(50 * s, (sisa - title.height) * 0.3),
      start: 34 * s, min: 26 * s, weight: 400, f: F.poppins, lineHeight: 1.45,
    });
    y = drawHead(ctx, title, x, y, { color: TINTA_KERTAS });
    if (introFit.height) y = drawBody(ctx, e, introFit, x, y + 20 * s, { color: 'rgba(43,38,32,.68)', accent: p.accent }) + 8 * s;
    y += 28 * s;

    // Bilah kemajuan kecil: alasan orang menyimpan daftar ini.
    ctx.save();
    setFont(ctx, F.caveat, 700, 38 * s);
    ctx.fillStyle = shade(p.accent, 0.1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const labelBeres = `${selesai} dari ${items.length} beres`;
    ctx.fillText(labelBeres, x, y + 14 * s);
    // Bar mulai setelah label SEBENARNYA terukur (font tangan beda lebarnya; tumpang tindih ketahuan di PNG asli).
    const lebarLabel = ctx.measureText(labelBeres).width;
    ctx.restore();
    const barX = x + lebarLabel + 28 * s;
    const barW = Math.max(80 * s, x + w - barX);
    fillRR(ctx, barX, y + 4 * s, barW, 18 * s, 9 * s, 'rgba(43,38,32,.12)');
    if (selesai > 0) fillRR(ctx, barX, y + 4 * s, barW * (selesai / items.length), 18 * s, 9 * s, p.accent);
    y += 56 * s;
    if (fotoH) {
      fotoBerbingkai(ctx, e, x, y, w, fotoH, -1.2, 14 * s);
      y += fotoH + 36 * s;
    }

    // Baris centang dikecilkan bersama sampai semua muat di kertas.
    let iSize = 42 * s;
    let baris = [];
    const ukurItems = (size) => {
      setFont(ctx, F.poppins, 500, size);
      return items.map((t) => wrapText(ctx, t, w - 92 * s));
    };
    const tinggiItems = (size, rows) => rows.reduce((a, r) => a + Math.max(78 * s, r.length * size * 1.34 + 34 * s), 0);
    baris = ukurItems(iSize);
    while (tinggiItems(iSize, baris) > bawahIsi - y && iSize > 26 * s) {
      iSize -= 2 * s;
      baris = ukurItems(iSize);
    }
    baris.forEach((lines, i) => {
      const rowH = Math.max(78 * s, lines.length * iSize * 1.34 + 34 * s);
      if (y + rowH > bawahIsi + 40 * s) return;
      const dicentang = i < selesai;
      const kotak = 50 * s;
      ctx.save();
      if (dicentang) {
        ctx.fillStyle = p.accent;
        roundRect(ctx, x, y + 2 * s, kotak, kotak, 14 * s);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        roundRect(ctx, x, y + 2 * s, kotak, kotak, 14 * s);
        ctx.fill();
        ctx.strokeStyle = 'rgba(43,38,32,.42)';
        ctx.lineWidth = 3.5 * s;
        ctx.stroke();
      }
      ctx.restore();
      if (dicentang) checkMark(ctx, x + 11 * s, y + 13 * s, 30 * s, '#ffffff', 6.5 * s);
      ctx.save();
      setFont(ctx, F.poppins, dicentang ? 500 : 600, iSize);
      ctx.fillStyle = dicentang ? 'rgba(43,38,32,.55)' : TINTA_KERTAS;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      lines.forEach((line, li) => ctx.fillText(line, x + 92 * s, y + 6 * s + li * iSize * 1.34));
      ctx.restore();
      y += rowH;
    });

    // Stempel miring di pojok kertas.
    const stX = kertas.x + kertas.w - 196 * s;
    const stY = kertas.y + kertas.h - 74 * s;
    withRot(ctx, stX, stY, -9, () => {
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = '#c92a2a';
      ctx.lineWidth = 5 * s;
      roundRect(ctx, stX - 158 * s, stY - 42 * s, 316 * s, 84 * s, 14 * s);
      ctx.stroke();
      ctx.lineWidth = 2.5 * s;
      roundRect(ctx, stX - 146 * s, stY - 32 * s, 292 * s, 64 * s, 10 * s);
      ctx.stroke();
      setFont(ctx, F.mont, 800, 38 * s);
      ctx.fillStyle = '#c92a2a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SIMPAN INI', stX, stY + 3 * s);
      ctx.restore();
    });
  });

  // Klip binder di atas kertas.
  ctx.save();
  ctx.shadowColor = 'rgba(20,18,10,.35)';
  ctx.shadowBlur = 16 * s;
  ctx.shadowOffsetY = 7 * s;
  ctx.fillStyle = '#2b2b30';
  roundRect(ctx, W / 2 - 86 * s, 62 * s, 172 * s, 66 * s, 12 * s);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#b9bcc4';
  ctx.lineWidth = 7 * s;
  ctx.lineCap = 'round';
  [-52, 52].forEach((dx) => {
    ctx.beginPath();
    ctx.moveTo(W / 2 + dx * s, 70 * s);
    ctx.quadraticCurveTo(W / 2 + dx * 1.5 * s, 6 * s, W / 2 + dx * 0.4 * s, 2 * s);
    ctx.stroke();
  });
  ctx.restore();

  footer(ctx, e, {
    color: p.gelap ? '#ffffff' : TINTA_KERTAS,
    muted: p.gelap ? 'rgba(255,255,255,.72)' : 'rgba(43,38,32,.62)',
    f: F.poppins, weight: 600,
  });
}

// --- l. Meme ---------------------------------------------------------------

function teksOutline(ctx, e, fit, x, y, { isi = '#ffffff', garis = '#000000' } = {}) {
  ctx.save();
  setFont(ctx, fit.f, fit.weight, fit.size, fit.style);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 10 * e.s;
  ctx.shadowOffsetY = 5 * e.s;
  fit.lines.forEach((line, i) => {
    const ly = y + i * fit.lh;
    if (ctx.strokeText) {
      ctx.strokeStyle = garis;
      ctx.lineWidth = Math.max(6 * e.s, fit.size * 0.17);
      ctx.strokeText(line, x, ly);
    }
    ctx.fillStyle = isi;
    ctx.fillText(line, x, ly);
  });
  ctx.restore();
}

function gayaMeme(ctx, e) {
  const { W, H, s, p, role, slide } = e;
  const pad = 64 * s;
  const eyebrow = eyebrowDari(e);
  const atasTeks = eyebrow ? 152 * s : 84 * s;
  const judul = fitHead(ctx, e, judulDari(e), {
    maxWidth: W - pad * 2, maxHeight: H * 0.28, maxLines: 5,
    start: (role === 'cover' ? 102 : 94) * s * vt(e), min: 46 * s,
    weight: 800, f: F.mont, lineHeight: 1.06, upper: true,
  });
  const teksBawah = paragraphs(slide.isi).map((t) => t.text).join('  •  ');
  const bawahFit = teksBawah ? fitHead(ctx, e, teksBawah, {
    maxWidth: W - pad * 2, maxHeight: H * 0.22, maxLines: 5,
    start: 62 * s * vt(e), min: 33 * s, weight: 800, f: F.mont, lineHeight: 1.12, upper: true, tandai: false,
  }) : null;
  const bawahY = bawahFit ? H - 196 * s - bawahFit.height : H - 220 * s;

  const adaFoto = e.image ? drawCover(ctx, e.image, 0, 0, W, H) : false;
  if (!adaFoto) {
    ctx.fillStyle = gradasi(ctx, 0, 0, 0, H, [[0, p.bg2], [0.5, p.bg], [1, p.bg]]);
    ctx.fillRect(0, 0, W, H);
    // Sinar panggung di belakang subjek, ala meme reaksi.
    const cx = W / 2;
    const cy = (atasTeks + judul.height + bawahY) / 2;
    ctx.save();
    for (let i = 0; i < 24; i += 2) {
      const a0 = (i / 24) * Math.PI * 2;
      const a1 = ((i + 1) / 24) * Math.PI * 2;
      ctx.fillStyle = rgba(p.accent, 0.09);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * H * 0.72, cy + Math.sin(a0) * H * 0.72);
      ctx.lineTo(cx + Math.cos(a1) * H * 0.72, cy + Math.sin(a1) * H * 0.72);
      ctx.closePath();
      ctx.fill();
    }
    const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, 430 * s);
    glow.addColorStop(0, rgba(p.accent2, 0.5));
    glow.addColorStop(1, rgba(p.accent2, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    const ruang = Math.max(180 * s, bawahY - (atasTeks + judul.height) - 60 * s);
    const r = Math.min(255 * s, ruang / 2);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 44 * s;
    ctx.shadowOffsetY = 16 * s;
    ctx.fillStyle = gradasi(ctx, cx - r, cy - r, cx + r, cy + r, [[0, '#ffffff'], [1, tint(p.accent, 0.72)]]);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = p.accent;
    ctx.lineWidth = 10 * s;
    ctx.setLineDash?.([4 * s, 22 * s]);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r + 26 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ikonTeks(ctx, slide.ikon || '😂', cx, cy + r * 0.05, r * 1.24);
  }
  // Bayangan atas-bawah supaya teks meme selalu menonjol dari foto.
  ctx.fillStyle = gradasi(ctx, 0, 0, 0, H * 0.34, [[0, 'rgba(0,0,0,.72)'], [1, 'rgba(0,0,0,0)']]);
  ctx.fillRect(0, 0, W, H * 0.34);
  ctx.fillStyle = gradasi(ctx, 0, H * 0.66, 0, H, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.82)']]);
  ctx.fillRect(0, H * 0.66, W, H * 0.34);

  if (eyebrow) {
    chip(ctx, e, eyebrow, W / 2, 62 * s, {
      bg: p.accent, ink: kontras(p.accent), align: 'center', h: 56 * s, size: 27 * s,
      f: F.mont, weight: 800, maxWidth: W - pad * 2,
    });
  }
  teksOutline(ctx, e, judul, W / 2, atasTeks, { isi: '#ffffff' });
  if (bawahFit) {
    teksOutline(ctx, e, bawahFit, W / 2, bawahY, { isi: role === 'cta' ? p.accent : '#ffffff' });
  } else if (role === 'cta') {
    chip(ctx, e, 'Simpan sebelum hilang', W / 2, H - 280 * s, {
      bg: p.accent, ink: kontras(p.accent), align: 'center', h: 72 * s, size: 32 * s, f: F.mont, weight: 800, upper: false,
    });
  }
  footer(ctx, e, {
    color: '#ffffff', muted: 'rgba(255,255,255,.78)', pad: 72 * s, f: F.mont, weight: 700,
  });
}

// --- pintu masuk -----------------------------------------------------------

const GAYA = {
  raksasa: gayaRaksasa,
  scrapbook: gayaScrapbook,
  sticky: gayaSticky,
  notes: gayaNotes,
  chat: gayaChat,
  polaroid: gayaPolaroid,
  majalah: gayaMajalah,
  data: gayaData,
  belah: gayaBelah,
  berita: gayaBerita,
  checklist: gayaChecklist,
  meme: gayaMeme,
};

export function drawViralSlide(ctx, e) {
  e.titleClipped = false;
  GAYA[e.p.gaya](ctx, e);
  return { titleClipped: e.titleClipped };
}
