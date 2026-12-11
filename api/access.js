// Gerbang akses OPSIONAL CarouselAI Studio.
//
// Cara kerja:
// - Bila env var ACCESS_CODES kosong/tidak diset  -> aplikasi terbuka bebas
//   (mode demo / tes). Ini keadaan bawaan, deploy langsung jalan.
// - Bila ACCESS_CODES diisi (kode dipisah koma)   -> aplikasi meminta kode
//   akses sekali, lalu browser pengguna mengingatnya.
//
// Batas jujur: kode bersama bisa dibagikan/bocor. Untuk jualan serius,
// ganti isi verifyAccessCode() di bawah dengan panggilan ke server lisensi
// kamu (mis. masaaktif.onetobot.com) yang mengecek lisensi per pembeli.
// Titik integrasinya sengaja dibuat satu fungsi ini saja.

export function parseAccessCodes(raw) {
  return String(raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function verifyAccessCode(code, env = process.env) {
  const codes = parseAccessCodes(env.ACCESS_CODES);
  if (codes.length === 0) return { required: false, ok: true };
  const input = String(code || '').trim();
  // TODO lisensi per pembeli: ganti baris berikut dengan fetch ke server
  // lisensi kamu, misalnya POST https://masaaktif.onetobot.com/api/verify
  // { product: 'carouselai-studio', code: input } lalu kembalikan hasilnya.
  return { required: true, ok: input.length > 0 && codes.includes(input) };
}

// Batas durasi function ditulis di file ini, BUKAN di vercel.json:
// blok "functions" di vercel.json memicu error unused_function di
// Vercel saat Root Directory project berupa subfolder.
export const config = { maxDuration: 10 };

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const required = parseAccessCodes(process.env.ACCESS_CODES).length > 0;
      return res.status(200).json({ required });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});
      const result = await verifyAccessCode(body.code);
      if (!result.required) return res.status(200).json({ required: false, ok: true });
      if (result.ok) return res.status(200).json({ required: true, ok: true });
      return res.status(401).json({
        required: true,
        ok: false,
        error: 'Kode akses tidak dikenal. Periksa lagi kode dari email/checkout kamu — huruf besar-kecil berpengaruh.',
      });
    }
    return res.status(405).json({ error: 'Metode tidak didukung.' });
  } catch {
    return res.status(500).json({ error: 'Server gagal mengecek kode akses. Coba lagi sebentar lagi.' });
  }
}

function safeParse(text) {
  try { return JSON.parse(text); } catch { return {}; }
}
