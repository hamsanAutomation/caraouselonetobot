// Perantara AI CarouselAI Studio (Vercel Function).
//
// Kenapa ada: browser sering ditolak CORS saat memanggil API Groq/Gemini
// langsung. Function ini HANYA meneruskan request pengguna ke provider
// resminya pada request yang sama.
//
// Privasi API key pengguna:
// - Key disimpan hanya di localStorage browser pengguna.
// - Key dikirim per request ke function ini, diteruskan ke Groq/Google,
//   lalu selesai. TIDAK disimpan di server, database, atau log.
// - Jangan pernah menambahkan console.log yang memuat req.body di file ini.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export function friendlyAiError(status, providerName) {
  if (status === 401 || status === 403) {
    return `API key ${providerName} ditolak (401/403). Periksa key-nya di Pengaturan — mungkin salah salin, sudah dihapus, atau belum aktif. Prompt cadangan tetap bisa kamu pakai di bawah.`;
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

export async function callGroq({ apiKey, model, prompt, test }, fetchFn = fetch) {
  const res = await fetchFn(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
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
  if (!res.ok) return { ok: false, status: res.status, error: friendlyAiError(res.status, 'Groq') };
  const data = await res.json().catch(() => null);
  const text = data?.choices?.[0]?.message?.content?.trim();
  if (!text) return { ok: false, status: 502, error: 'Groq membalas tanpa teks. Coba lagi, atau ganti model di Pengaturan.' };
  return { ok: true, text };
}

export async function callGemini({ apiKey, model, prompt, test }, fetchFn = fetch) {
  const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`;
  const res = await fetchFn(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: test ? 'Balas hanya dengan kata: OK' : prompt }] }],
      generationConfig: test ? { temperature: 0, maxOutputTokens: 10 } : { temperature: 0.8, maxOutputTokens: 8192 },
    }),
  });
  if (!res.ok) return { ok: false, status: res.status, error: friendlyAiError(res.status, 'Gemini') };
  const data = await res.json().catch(() => null);
  const text = (data?.candidates?.[0]?.content?.parts || [])
    .map((p) => p.text || '')
    .join('')
    .trim();
  if (!text) return { ok: false, status: 502, error: 'Gemini membalas tanpa teks (mungkin terhalang filter keamanan). Ubah sedikit idenya, atau pakai prompt cadangan.' };
  return { ok: true, text };
}

// Batas durasi function ditulis di file ini, BUKAN di vercel.json:
// blok "functions" di vercel.json memicu error unused_function di
// Vercel saat Root Directory project berupa subfolder.
export const config = { maxDuration: 60 };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Metode tidak didukung.' });
  const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});
  const provider = body.provider === 'gemini' ? 'gemini' : 'groq';
  const apiKey = String(body.apiKey || '').trim();
  const model = String(body.model || '').trim();
  const prompt = String(body.prompt || '');
  const test = body.action === 'test';

  if (!apiKey) return res.status(400).json({ error: 'API key kosong. Isi key gratis kamu di Pengaturan, atau pilih mode Prompt Saja.' });
  if (!model) return res.status(400).json({ error: 'Nama model kosong. Pilih model di Pengaturan.' });
  if (!test && !prompt.trim()) return res.status(400).json({ error: 'Prompt kosong. Isi brief carousel dulu, lalu klik buat lagi.' });
  if (prompt.length > 60000) return res.status(413).json({ error: 'Prompt terlalu panjang untuk satu request. Pendekkan ide/catatan, atau kurangi jumlah slide.' });

  try {
    const result = provider === 'gemini'
      ? await callGemini({ apiKey, model, prompt, test })
      : await callGroq({ apiKey, model, prompt, test });
    if (!result.ok) return res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({ error: result.error });
    return res.status(200).json({ ok: true, text: result.text, provider, model });
  } catch {
    return res.status(502).json({ error: 'Jaringan ke provider AI gagal. Periksa internet kamu, lalu coba lagi — prompt cadangan tetap tersedia.' });
  }
}

function safeParse(text) {
  try { return JSON.parse(text); } catch { return {}; }
}
