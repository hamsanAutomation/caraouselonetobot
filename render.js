// Mesin gambar slide (Canvas). Pratinjau dan PNG export digambar fungsi yang
// SAMA persis, jadi yang dilihat pengguna = yang diunduh.
//
// drawSlide(ctx, {slide, index, total, project, image})
// - ctx   : CanvasRenderingContext2D (browser) atau yang setara
// - image : gambar siap gambar (Image/ImageBitmap) atau null

import { sizeById, templateById, ROLE_LABEL } from './core.js';
// 12 gaya viral tinggal di berkas sebelah; ia memakai helper teks/palet di
// sini (impor melingkar, tapi semuanya deklarasi fungsi yang dipanggil saat
// menggambar, bukan saat modul dimuat).
import { drawViralSlide, VIRAL_GAYA } from './render-viral.js';

export function wrapText(ctx, text, maxWidth) {
  const lines = [];
  for (const para of String(text || '').split('\n')) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    let line = '';
    for (let word of words) {
      // Kata tunggal yang lebih lebar dari kolom dipotong per karakter,
      // bukan dibiarkan tumpah keluar slide.
      while (ctx.measureText(word).width > maxWidth && word.length > 1) {
        let cut = word.length - 1;
        while (cut > 1 && ctx.measureText(word.slice(0, cut)).width > maxWidth) cut -= 1;
        if (line) { lines.push(line); line = ''; }
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth || !line) line = test;
      else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Kecilkan font bertahap sampai teks muat dalam jatah barisnya. */
export function fitText(ctx, text, { maxWidth, maxLines, start, min = 24, weight = 700, family = 'Poppins', fallback = 'system-ui, sans-serif', style = '' }) {
  const fontOf = (px) => `${style ? `${style} ` : ''}${weight} ${px}px "${family}", ${fallback}`;
  let size = start;
  let lines = [];
  while (size >= min) {
    ctx.font = fontOf(size);
    lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= maxLines) break;
    size -= 4;
  }
  size = Math.max(min, size);
  ctx.font = fontOf(size);
  lines = wrapText(ctx, text, maxWidth);
  const clipped = lines.length > maxLines;
  if (clipped) {
    lines = lines.slice(0, maxLines);
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/[.,;:]$/, '')}…`;
  }
  return { size, lines, clipped };
}

function hexToRgb(hex) {
  const m = String(hex || '').trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function isDark(hex) {
  const c = hexToRgb(hex);
  if (!c) return true;
  return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) < 145;
}

export function rgba(hex, alpha) {
  const c = hexToRgb(hex) || { r: 255, g: 255, b: 255 };
  return `rgba(${c.r},${c.g},${c.b},${alpha})`;
}

/** Palet akhir: template, ditimpa brand kit bila pengguna mengisinya. */
export function resolvePalette(project) {
  const t = { ...templateById(project.template) };
  const b = project.brand || {};
  if (hexToRgb(b.warnaLatar)) {
    t.bg = b.warnaLatar; t.bg2 = b.warnaLatar; t.gradasi = false;
    // Latar diganti = warna teks ikut menyesuaikan, jangan sampai putih
    // di atas putih.
    t.gelap = isDark(b.warnaLatar);
    t.ink = t.gelap ? '#ffffff' : '#16162a';
    t.sub = t.gelap ? 'rgba(255,255,255,.78)' : 'rgba(22,22,42,.68)';
  }
  if (hexToRgb(b.warnaUtama)) t.accent2 = b.warnaUtama;
  if (hexToRgb(b.warnaAksen)) t.accent = b.warnaAksen;
  return t;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawBackground(ctx, p, W, H, index, total, seamless) {
  if (seamless && total > 1) {
    // Satu gradasi raksasa membentang semua slide: slide ini hanya jendela
    // ke-i, jadi warnanya benar-benar berlanjut saat digeser.
    const g = ctx.createLinearGradient(-index * W, 0, (total - index) * W, H * 0.35);
    g.addColorStop(0, p.bg);
    g.addColorStop(0.45, p.bg2);
    g.addColorStop(0.78, p.bg);
    g.addColorStop(1, p.bg2);
    ctx.fillStyle = g;
  } else if (p.gradasi) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, p.bg);
    g.addColorStop(1, p.bg2);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = p.bg;
  }
  ctx.fillRect(0, 0, W, H);
  drawDecor(ctx, p, W, H, index, total, seamless);
}

function drawDecor(ctx, p, W, H, index, total, seamless) {
  const s = W / 1080;
  ctx.save();
  if (p.dekor === 'blob') {
    const blobs = [[0.92, 0.06, 340, p.accent2, 0.34], [0.02, 0.92, 300, p.accent, 0.22], [1.02, 0.72, 180, p.accent, 0.16]];
    for (const [x, y, r, color, a] of blobs) {
      const g = ctx.createRadialGradient(W * x, H * y, 0, W * x, H * y, r * s);
      g.addColorStop(0, rgba(color, a));
      g.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  } else if (p.dekor === 'titik') {
    ctx.fillStyle = rgba(p.accent, p.gelap ? 0.28 : 0.2);
    for (let x = 0; x < 7; x++) for (let y = 0; y < 5; y++) {
      ctx.beginPath();
      ctx.arc(W - (70 + x * 34) * s, (70 + y * 34) * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = rgba(p.accent2, 0.35);
    ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.arc(W * 0.04, H * 0.98, 240 * s, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W * 0.04, H * 0.98, 165 * s, 0, Math.PI * 2); ctx.stroke();
  } else if (p.dekor === 'lingkaran') {
    ctx.strokeStyle = rgba(p.accent, 0.4);
    ctx.lineWidth = 3 * s;
    [300, 215, 130].forEach((r) => { ctx.beginPath(); ctx.arc(W * 1.02, H * 0.02, r * s, 0, Math.PI * 2); ctx.stroke(); });
    ctx.fillStyle = rgba(p.accent2, 0.2);
    ctx.beginPath(); ctx.arc(0, H, 260 * s, 0, Math.PI * 2); ctx.fill();
  } else if (p.dekor === 'diagonal') {
    ctx.fillStyle = rgba(p.accent2, 0.92);
    ctx.beginPath();
    ctx.moveTo(W * 0.62, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 92 * s); ctx.lineTo(W * 0.78, 92 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = rgba(p.ink.startsWith('#') ? p.ink : '#ffffff', 0.12);
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(W - 40 * s, H - (60 + i * 34) * s);
      ctx.rotate(-0.6);
      ctx.fillRect(-190 * s, 0, 190 * s, 12 * s);
      ctx.restore();
    }
  } else if (p.dekor === 'garis') {
    ctx.strokeStyle = rgba(p.accent, 0.22);
    ctx.lineWidth = 2 * s;
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.55 + i * 62 * s, 0);
      ctx.lineTo(W * 0.35 + i * 62 * s, H);
      ctx.stroke();
    }
  } else if (p.dekor === 'editorial') {
    ctx.strokeStyle = rgba(p.accent, 0.75);
    ctx.lineWidth = 3 * s;
    ctx.strokeRect(46 * s, 46 * s, W - 92 * s, H - 92 * s);
    ctx.lineWidth = 1.2 * s;
    ctx.strokeRect(60 * s, 60 * s, W - 120 * s, H - 120 * s);
  }

  if (seamless && total > 1) {
    // Pita penghubung: gelombang yang sama dihitung dari koordinat global,
    // jadi ujung kanan slide ini persis menyambung ujung kiri slide berikut.
    ctx.strokeStyle = rgba(p.accent, 0.55);
    ctx.lineWidth = 7 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = -10; x <= W + 10; x += 10) {
      const globalX = index * W + x;
      const y = H * 0.905 + Math.sin((globalX / W) * Math.PI * 1.15) * 26 * s;
      if (x === -10) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = rgba(p.accent, 0.9);
    ctx.beginPath();
    ctx.arc(W / 2, H * 0.905 + Math.sin(((index + 0.5)) * Math.PI * 1.15) * 26 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPhoto(ctx, image, W, H) {
  const iw = image.naturalWidth || image.width;
  const ih = image.naturalHeight || image.height;
  if (!iw || !ih) return false;
  const scale = Math.max(W / iw, H / ih); // cover-fit
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(image, (W - dw) / 2, (H - dh) / 2, dw, dh);
  // Overlay gelap bertingkat: teks selalu terbaca, foto tetap terlihat.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(5,5,12,.52)');
  g.addColorStop(0.38, 'rgba(5,5,12,.18)');
  g.addColorStop(0.68, 'rgba(5,5,12,.72)');
  g.addColorStop(1, 'rgba(5,5,12,.94)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return true;
}

export function pill(ctx, text, x, y, { s, family, bg, ink, align = 'left', size = 27 }) {
  ctx.save(); // baseline/align pill tidak boleh bocor ke judul di bawahnya
  ctx.font = `700 ${size * s}px "${family}", system-ui, sans-serif`;
  const label = String(text || '').toUpperCase();
  const w = ctx.measureText(label).width + 52 * s;
  const h = 56 * s;
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  ctx.fillStyle = bg;
  roundRect(ctx, left, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, left + w / 2, y + h / 2 + 2 * s);
  ctx.restore();
  return { w, h };
}

function bodyBlocks(ctx, isi, { maxWidth, size, family, s }) {
  ctx.font = `500 ${size}px "${family}", system-ui, sans-serif`;
  const blocks = [];
  for (const para of String(isi || '').split('\n').map((x) => x.trim()).filter(Boolean)) {
    const bullet = /^[•\-–✓✔]\s*/.test(para);
    const text = para.replace(/^[•\-–✓✔]\s*/, '');
    blocks.push({ bullet, lines: wrapText(ctx, text, maxWidth - (bullet ? 46 * s : 0)) });
  }
  return blocks;
}

export function drawSlide(ctx, { slide, index = 0, total = 1, project, image = null }) {
  const { w: W, h: H } = sizeById(project.size);
  const s = W / 1080;
  const p = resolvePalette(project);
  const brand = project.brand || {};
  const family = brand.font || (p.serif ? 'Playfair Display' : 'Poppins');
  const role = slide.role || 'isi';

  // Gaya viral punya tata letak sendiri sepenuhnya (chat, polaroid, meme,
  // dst) — bukan template lama ganti warna. Pita seamless sengaja tidak
  // ikut: benda fisik seperti sticky note tidak menyambung antar slide.
  if (p.viral && VIRAL_GAYA.includes(p.gaya)) {
    ctx.clearRect(0, 0, W, H);
    const r = drawViralSlide(ctx, { slide, index, total, project, image, p, W, H, s, brand, family, role });
    return { w: W, h: H, titleClipped: Boolean(r?.titleClipped), role: ROLE_LABEL[role] || role };
  }

  const layout = slide.layout || 'standar';
  const center = layout === 'tengah' || role === 'cta';
  const pad = 88 * s;

  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, p, W, H, index, total, project.seamless !== false);
  const hasPhoto = image ? drawPhoto(ctx, image, W, H) : false;
  const ink = hasPhoto ? '#ffffff' : p.ink;
  const sub = hasPhoto ? 'rgba(255,255,255,.86)' : p.sub;

  // Nomor hantu besar untuk slide isi (tanpa foto supaya tidak bertabrakan)
  if (!hasPhoto && role !== 'cover' && role !== 'cta') {
    ctx.save();
    ctx.font = `800 ${330 * s}px "${family}", system-ui, sans-serif`;
    ctx.fillStyle = rgba(p.accent, p.gelap ? 0.13 : 0.1);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(String(index + 1).padStart(2, '0'), W - 40 * s, 30 * s);
    ctx.restore();
  }

  const textW = W - pad * 2 - (layout === 'kartu' && !hasPhoto ? 64 * s : 0);
  const titleStart = (role === 'cover' ? 96 : role === 'cta' ? 82 : 72) * s * (H < 1200 ? 0.92 : 1);
  const title = fitText(ctx, slide.judul || 'Judul slide', {
    maxWidth: textW, maxLines: role === 'cover' ? 5 : 4,
    start: titleStart, min: 38 * s, weight: 800, family,
  });

  let bodySize = 37 * s;
  let blocks = bodyBlocks(ctx, slide.isi, { maxWidth: textW, size: bodySize, family, s });
  const countLines = () => blocks.reduce((a, b) => a + b.lines.length, 0) + Math.max(0, blocks.length - 1) * 0.45;
  while (countLines() > (H < 1200 ? 8 : 10) && bodySize > 27 * s) {
    bodySize -= 2.5 * s;
    blocks = bodyBlocks(ctx, slide.isi, { maxWidth: textW, size: bodySize, family, s });
  }

  const titleH = title.lines.length * title.size * 1.16;
  const bodyH = countLines() * bodySize * 1.52;
  const eyebrowH = slide.eyebrow ? 96 * s : 10 * s;
  const iconH = slide.ikon && role !== 'cover' ? 108 * s : 0;
  const blockH = iconH + eyebrowH + titleH + 34 * s + bodyH;

  let y;
  if (hasPhoto) y = H - 190 * s - blockH;
  else if (role === 'cover') y = Math.max(210 * s, (H - blockH) / 2 - 60 * s);
  else if (role === 'cta') y = (H - blockH) / 2 - 40 * s;
  else y = Math.max(240 * s, (H - blockH) / 2 - 30 * s);
  y = Math.max(130 * s, y);

  if (layout === 'kartu' && !hasPhoto) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.22)';
    ctx.shadowBlur = 50 * s;
    ctx.shadowOffsetY = 18 * s;
    ctx.fillStyle = p.gelap ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.92)';
    roundRect(ctx, pad - 34 * s, y - 56 * s, W - (pad - 34 * s) * 2, blockH + 112 * s, 44 * s);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = rgba(p.accent, 0.5);
    ctx.lineWidth = 2.5 * s;
    roundRect(ctx, pad - 34 * s, y - 56 * s, W - (pad - 34 * s) * 2, blockH + 112 * s, 44 * s);
    ctx.stroke();
  }

  const xText = center ? W / 2 : pad + (layout === 'kartu' && !hasPhoto ? 32 * s : 0);
  ctx.textBaseline = 'top';

  if (iconH) {
    const cx = center ? W / 2 : xText + 46 * s;
    ctx.fillStyle = rgba(p.accent, hasPhoto ? 0.92 : 0.18);
    ctx.beginPath(); ctx.arc(cx, y + 46 * s, 46 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = rgba(p.accent, 0.75);
    ctx.lineWidth = 2.5 * s;
    ctx.stroke();
    ctx.font = `${48 * s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(slide.ikon, cx, y + 50 * s);
    ctx.textBaseline = 'top';
    y += iconH;
  }

  if (slide.eyebrow) {
    pill(ctx, slide.eyebrow, center ? W / 2 : xText, y, {
      s, family, align: center ? 'center' : 'left',
      bg: p.accent, ink: isDark(p.accent) ? '#ffffff' : '#161200',
    });
    y += eyebrowH;
  } else y += eyebrowH;

  ctx.fillStyle = ink;
  ctx.font = `800 ${title.size}px "${family}", system-ui, sans-serif`;
  ctx.textAlign = center ? 'center' : 'left';
  for (const line of title.lines) {
    ctx.fillText(line, xText, y);
    y += title.size * 1.16;
  }

  // Garis aksen
  y += 16 * s;
  ctx.fillStyle = p.accent;
  const barW = 118 * s;
  roundRect(ctx, center ? W / 2 - barW / 2 : xText, y, barW, 10 * s, 5 * s);
  ctx.fill();
  y += 34 * s;

  ctx.font = `500 ${bodySize}px "${family}", system-ui, sans-serif`;
  blocks.forEach((block, bi) => {
    if (bi > 0) y += bodySize * 0.68;
    block.lines.forEach((line, li) => {
      if (block.bullet && li === 0 && !center) {
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.arc(xText + 10 * s, y + bodySize * 0.52, 9 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = sub;
      ctx.textAlign = center ? 'center' : 'left';
      const prefix = block.bullet && center && li === 0 ? '• ' : '';
      ctx.fillText(prefix + line, center ? W / 2 : xText + (block.bullet ? 46 * s : 0), y);
      y += bodySize * 1.52;
    });
  });

  if (role === 'cta') {
    pill(ctx, slide.eyebrow ? 'Sekarang giliran kamu' : 'Simpan • Bagikan • Praktikkan', W / 2, Math.min(H - 280 * s, y + 34 * s), {
      s, family, align: 'center', size: 28,
      bg: p.accent, ink: isDark(p.accent) ? '#ffffff' : '#161200',
    });
  }

  // Header brand + footer handle / halaman / indikator geser
  ctx.textBaseline = 'middle';
  const brandName = brand.nama || brand.handle || '';
  if (brandName && role !== 'cover') {
    ctx.font = `700 ${27 * s}px "${family}", system-ui, sans-serif`;
    ctx.fillStyle = hasPhoto ? 'rgba(255,255,255,.92)' : sub;
    ctx.textAlign = 'left';
    ctx.fillText(brandName, pad, 82 * s);
  }
  const footY = H - 72 * s;
  ctx.font = `600 ${28 * s}px "${family}", system-ui, sans-serif`;
  ctx.fillStyle = hasPhoto ? 'rgba(255,255,255,.92)' : sub;
  ctx.textAlign = 'left';
  if (brand.handle) ctx.fillText(brand.handle, pad, footY);
  ctx.textAlign = 'right';
  ctx.fillText(`${index + 1} / ${total}`, W - pad, footY);

  // Titik progres
  const dotsW = total * 26 * s;
  let dx = W / 2 - dotsW / 2 + 13 * s;
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i === index ? p.accent : rgba(hasPhoto ? '#ffffff' : (p.ink.startsWith('#') ? p.ink : '#ffffff'), 0.3);
    ctx.beginPath();
    ctx.arc(dx, footY, (i === index ? 8 : 5.5) * s, 0, Math.PI * 2);
    ctx.fill();
    dx += 26 * s;
  }

  if (index < total - 1) {
    pill(ctx, role === 'cover' ? 'Geser →' : '→', W - pad, H - 178 * s, {
      s, family, align: 'right', size: 27,
      bg: hasPhoto ? 'rgba(255,255,255,.94)' : p.accent,
      ink: hasPhoto ? '#16162a' : (isDark(p.accent) ? '#ffffff' : '#161200'),
    });
  }
  return { w: W, h: H, titleClipped: title.clipped, role: ROLE_LABEL[role] || role };
}
