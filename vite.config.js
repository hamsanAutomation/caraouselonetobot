import { defineConfig } from 'vite';
import accessHandler from './api/access.js';
import aiHandler from './api/ai.js';

// Saat `npm run dev` / `npm run preview` lokal, folder api/ (Vercel Functions)
// tidak dijalankan Vite secara bawaan. Middleware kecil ini menjalankan
// handler yang sama persis supaya tes lokal = perilaku di Vercel.
function adapt(handler) {
  return async (req, res, next) => {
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
    server.middlewares.use('/api/access', adapt(accessHandler));
    server.middlewares.use('/api/ai', adapt(aiHandler));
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
