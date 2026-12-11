// Prompt Bubble — jendela melayang pembawa antrean prompt gambar ke Gemini / Flow / ChatGPT.
//
// Jujur soal batas browser: website tidak boleh mengisi kolom website lain.
// Jadi bubble ini menyalin prompt untuk pengguna; pengguna menekan Ctrl+V
// (atau Cmd+V) satu kali per prompt di Flow. Tombol "Selesai, Lanjut"
// memajukan antrean DAN langsung menyalin prompt berikutnya.
//
// Jalur utama: Document Picture-in-Picture (Chrome/Edge desktop) — jendela
// kecil yang tetap di atas tab Gemini/Flow. Cadangan: panel melayang di halaman ini
// (HP, Safari, Firefox, atau bila PiP ditolak).

import { FLOW_URL, GEMINI_URL, CHATGPT_URL } from './core.js';

export async function copyText(text, doc = document) {
  const value = String(text || '');
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const ta = doc.createElement('textarea');
      ta.value = value;
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      doc.body.appendChild(ta);
      ta.select();
      const ok = doc.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

const KIND_LABEL = { gambar: 'Prompt Gambar' };

export function createBubble({ queue, onToast, onClose }) {
  let index = 0;
  let pipWindow = null;
  let fallbackEl = null;

  const item = () => queue[Math.min(index, queue.length - 1)];
  const done = () => index >= queue.length;

  async function copyCurrent(doc) {
    if (done()) return false;
    const ok = await copyText(item().prompt, doc);
    onToast(ok
      ? `Prompt tersalin: ${item().title}. Tinggal Ctrl+V di Gemini/Flow/ChatGPT.`
      : 'Browser menolak salin otomatis. Klik kotak prompt di bubble, lalu Ctrl+A dan Ctrl+C.', !ok);
    return ok;
  }

  function renderInto(root, doc) {
    root.innerHTML = '';
    const wrap = doc.createElement('div');

    if (done()) {
      wrap.innerHTML = `
        <div style="font-size:34px">🖼️</div>
        <h3 style="margin:8px 0 4px;font-size:17px">Semua prompt selesai!</h3>
        <p style="color:#b9aede;font-size:13px;line-height:1.7;margin:0">
          ${queue.length} prompt gambar sudah kamu lewati. Upload gambar hasilnya balik ke
          slide masing-masing di studio, cek sekali urut, lalu export PNG-nya.</p>`;
      const again = btn(doc, '↺ Ulangi antrean', 'ghost');
      again.onclick = async () => { index = 0; renderInto(root, doc); await copyCurrent(doc); };
      const close = btn(doc, 'Tutup bubble', 'primary');
      close.onclick = () => closeAll();
      wrap.append(row(doc, [again, close]));
      root.append(wrap);
      return;
    }

    const it = item();
    const pct = Math.round(((index) / queue.length) * 100);
    wrap.innerHTML = `
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span style="font-size:11px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;padding:4px 10px;border-radius:999px;background:#2e1a63;color:#f0abfc;border:1px solid #5b439e">${KIND_LABEL[it.kind] || it.kind}</span>
        <span style="font-size:12.5px;color:#b9aede">Gambar ${index + 1} dari ${queue.length} • Slide ${it.scene} dari ${it.totalScenes}</span>
        <span style="flex:1"></span>
      </div>
      <h3 style="margin:9px 0 2px;font-size:16px;line-height:1.45"></h3>
      <div style="color:#b9aede;font-size:12.5px"></div>
      <div style="height:7px;background:#130d2b;border-radius:99px;overflow:hidden;margin:12px 0 2px">
        <i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#a855f7,#ec4899,#fb923c)"></i>
      </div>`;
    wrap.querySelector('h3').textContent = it.title;
    wrap.querySelectorAll('div')[1].textContent = it.meta || '';

    const ta = doc.createElement('textarea');
    ta.value = it.prompt;
    ta.readOnly = true;
    ta.setAttribute('aria-label', 'Prompt siap salin');
    ta.style.cssText = 'width:100%;min-height:128px;margin-top:10px;font-family:inherit;font-size:12.5px;line-height:1.65;color:#f4f1ff;background:#0d0821;border:1px solid #352a66;border-radius:12px;padding:11px 13px;resize:vertical;box-sizing:border-box';
    ta.onclick = () => ta.select();
    wrap.append(ta);

    const hint = doc.createElement('p');
    hint.style.cssText = 'font-size:12.5px;color:#fcd34d;margin:9px 0 0;line-height:1.65';
    hint.textContent = `${it.hint || ''} Di Gemini/Flow: klik kolom prompt, tekan Ctrl+V, generate, unduh gambarnya. Tab studio jangan ditutup selama bubble dipakai.`;
    wrap.append(hint);

    const copy = btn(doc, '📋 Salin Prompt', 'ghost');
    copy.onclick = () => copyCurrent(doc);
    const gemini = btn(doc, '↗ Gemini', 'ghost');
    gemini.onclick = async () => { await copyCurrent(doc); window.open(GEMINI_URL, '_blank', 'noopener'); };
    const flow = btn(doc, '↗ Flow', 'ghost');
    flow.onclick = async () => { await copyCurrent(doc); window.open(FLOW_URL, '_blank', 'noopener'); };
    const gpt = btn(doc, '↗ ChatGPT', 'ghost');
    gpt.onclick = async () => { await copyCurrent(doc); window.open(CHATGPT_URL, '_blank', 'noopener'); };
    const next = btn(doc, index === queue.length - 1 ? '✓ Selesai' : '✓ Selesai, Lanjut →', 'primary');
    next.onclick = async () => {
      index += 1;
      renderInto(root, doc);
      if (!done()) await copyCurrent(doc);
      else onToast('Semua prompt selesai. Selamat merakit filmnya! 🖼️');
    };
    wrap.append(row(doc, [copy]));
    wrap.append(row(doc, [gemini, flow, gpt]));
    wrap.append(row(doc, [next]));

    const prev = btn(doc, '← Sebelumnya', 'small');
    prev.disabled = index === 0;
    prev.onclick = async () => { index = Math.max(0, index - 1); renderInto(root, doc); await copyCurrent(doc); };
    const skip = btn(doc, 'Berikutnya →', 'small');
    skip.onclick = async () => { index = Math.min(queue.length, index + 1); renderInto(root, doc); if (!done()) await copyCurrent(doc); };
    const close = btn(doc, 'Tutup', 'small');
    close.onclick = () => closeAll();
    wrap.append(row(doc, [prev, skip, close]));
    root.append(wrap);
  }

  function btn(doc, label, kind) {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    const base = 'font-family:inherit;cursor:pointer;border-radius:999px;font-weight:600;flex:1;transition:.15s;';
    b.style.cssText = base + (kind === 'primary'
      ? 'border:0;color:#fff;padding:12px 16px;font-size:14px;background:linear-gradient(135deg,#7c3aed,#db2777 60%,#f97316)'
      : kind === 'small'
        ? 'border:1px solid #352a66;background:transparent;color:#b9aede;padding:7px 10px;font-size:12.5px'
        : 'border:1px solid #5b439e;background:#251c4d;color:#f4f1ff;padding:11px 14px;font-size:13.5px');
    return b;
  }

  function row(doc, children) {
    const d = doc.createElement('div');
    d.style.cssText = 'display:flex;gap:9px;margin-top:10px';
    children.forEach((c) => d.append(c));
    return d;
  }

  function showFallback() {
    closeFallback();
    fallbackEl = document.createElement('aside');
    fallbackEl.className = 'bubble';
    fallbackEl.setAttribute('aria-label', 'Prompt Bubble');
    const head = document.createElement('div');
    head.className = 'bubble-top';
    head.innerHTML = '<strong style="font-size:14px">🫧 Prompt Bubble</strong><span style="flex:1"></span>';
    const body = document.createElement('div');
    fallbackEl.append(head, body);
    document.body.append(fallbackEl);
    renderInto(body, document);
  }

  function closeFallback() {
    fallbackEl?.remove();
    fallbackEl = null;
  }

  function closeAll() {
    closeFallback();
    try { pipWindow?.close(); } catch { /* sudah tertutup */ }
    pipWindow = null;
    onClose?.();
  }

  /**
   * Buka bubble. Mengembalikan 'pip' | 'fallback' supaya UI bisa jujur
   * menjelaskan apa yang barusan terjadi.
   */
  async function open() {
    if ('documentPictureInPicture' in window) {
      try {
        pipWindow = await window.documentPictureInPicture.requestWindow({ width: 420, height: 560 });
        const doc = pipWindow.document;
        doc.title = 'Prompt Bubble — CarouselAI Studio';
        doc.body.style.cssText = 'margin:0;padding:18px;font-family:Poppins,system-ui,sans-serif;color:#f4f1ff;background:linear-gradient(180deg,#2a1d5c,#171130);min-height:100vh;box-sizing:border-box';
        const head = doc.createElement('div');
        head.innerHTML = '<strong style="font-size:14px">🫧 Prompt Bubble — CarouselAI Studio</strong>';
        head.style.marginBottom = '12px';
        const body = doc.createElement('div');
        doc.body.append(head, body);
        renderInto(body, doc);
        pipWindow.addEventListener('pagehide', () => { pipWindow = null; onClose?.(); });
        return 'pip';
      } catch {
        pipWindow = null;
      }
    }
    showFallback();
    return 'fallback';
  }

  return { open, close: closeAll, copyCurrent: () => copyCurrent(document) };
}
