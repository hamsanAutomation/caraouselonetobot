import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const baca = (f) => fs.readFileSync(path.join(root, f), 'utf8');

test('vercel.json tanpa blok functions (pemicu error unused_function)', () => {
  const cfg = JSON.parse(baca('vercel.json'));
  assert.equal(cfg.framework, 'vite');
  assert.equal(cfg.buildCommand, 'npm run build');
  assert.equal(cfg.outputDirectory, 'dist');
  // Blok "functions" dengan pola "api/ai.js" membuat deploy gagal di
  // Vercel (unused_function / unmatched-function-pattern), terutama
  // saat Root Directory project adalah subfolder repo. Durasi
  // function diatur lewat export const config di file api/ saja.
  assert.equal(cfg.functions, undefined);
  assert.equal(cfg.builds, undefined);
  assert.equal(cfg.routes, undefined);
});

test('function api ada di akar project dan membawa maxDuration sendiri', async () => {
  for (const [file, durasi] of [['api/ai.js', 60], ['api/access.js', 10]]) {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} hilang dari akar project`);
    const mod = await import(path.join(root, file));
    assert.equal(typeof mod.default, 'function', `${file} tidak mengekspor handler default`);
    assert.deepEqual(mod.config, { maxDuration: durasi }, `${file} config maxDuration`);
  }
});

test('struktur FLAT siap deploy: semua file aplikasi di akar, tanpa folder src', () => {
  for (const f of ['package.json', 'index.html', 'vercel.json', 'vite.config.js', 'app.js', 'core.js', 'konsep.js', 'render.js', 'render-viral.js', 'bubble.js', 'style.css', 'favicon.svg', 'api/ai.js', 'api/access.js']) {
    assert.ok(fs.existsSync(path.join(root, f)), `${f} tidak ada di akar`);
  }
  const pkg = JSON.parse(baca('package.json'));
  assert.equal(pkg.scripts.build, 'vite build');
  assert.equal(pkg.version, '1.3.1');
});

test('vite.config tidak import statis folder api (build tahan api hilang)', () => {
  const cfg = baca('vite.config.js');
  assert.doesNotMatch(cfg, /from\s+['"]\.\/api\//);
  assert.match(cfg, /loadHandler/);
});

test('index.html menunjuk file akar, bukan folder src/public', () => {
  const html = baca('index.html');
  assert.match(html, /src="\/app\.js"/);
  assert.doesNotMatch(html, /\/src\//);
  assert.equal(fs.existsSync(path.join(root, 'src')), false);
});
