import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Saat `npm run dev` / `npm run preview` lokal, folder api/ (Vercel Functions)
// tidak dijalankan Vite secara bawaan. Middleware kecil ini menjalankan
// handler yang sama persis supaya tes lokal = perilaku di Vercel.
//
// Handler dimuat DINAMIS saat request pertama, bukan import statis di atas:
// import statis membuat `vite build` gagal total ("Could not resolve
// ./api/access.js") bila folder api/ tidak ikut terupload ke GitHub —
// persis error deploy 11 Des 2026. Dengan muat dinamis, build tetap jalan
// dan endpoint lokal menjawab 404 jujur bila folder api/ memang hilang.
// Di Vercel, folder api/ dijalankan sebagai Functions oleh Vercel sendiri;
// middleware ini hanya untuk dev/preview lokal.
const handlerCache = new Map();

async function loadHandler(file) {
  if (!handlerCache.has(file)) {
    const target = path.join(process.cwd(), 'api', file);
    let handler = null;
    if (fs.existsSync(target)) {
      try {
        handler = (await import(pathToFileURL(target).href)).default;
      } catch {
        handler = null;
      }
    }
    handlerCache.set(file, handler);
  }
  return handlerCache.get(file);
}

function adapt(file) {
  return async (req, res, next) => {
    const handler = await loadHandler(file);
    if (!handler) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({
        error: `Folder api/${file} tidak ditemukan. Upload folder api/ sejajar package.json supaya endpoint ini jalan.`,
      }));
      return;
    }
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const raw = Buffer.concat(chunks).toString('utf8');
      req.body = raw ? JSON.parse(raw) : {};
    } catch {
      req.body = {};
    }
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(obj));
      return res;
    };
    try {
      await handler(req, res);
    } catch (err) {
      next(err);
    }
  };
}

function localApi() {
  const mount = (server) => {
    server.middlewares.use('/api/access', adapt('access.js'));
    server.middlewares.use('/api/ai', adapt('ai.js'));
  };
  return {
    name: 'carouselai-local-api',
    configureServer: mount,
    configurePreviewServer: mount,
  };
}

export default defineConfig({
  plugins: [localApi()],
  build: { outDir: 'dist', sourcemap: false },
});
