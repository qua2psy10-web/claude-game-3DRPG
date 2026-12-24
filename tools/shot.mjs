// 画面確認用: node tools/shot.mjs <出力先フォルダ>
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
export const root = path.resolve(import.meta.dirname, '..');
const mime = { html: 'text/html', js: 'text/javascript', css: 'text/css' };
export const serve = () => new Promise(r => { const s = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': (mime[f.split('.').pop()] || 'text/plain') + ';charset=utf-8' }); a.end(d); }); }).listen(0, () => r(s)); });
export async function open(opt = {}) {
  const s = await serve(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-certificate-errors'] });
  const c = await b.newContext({ viewport: { width: 1100, height: 720 }, ...opt }), p = await c.newPage(), errors = [];
  p.on('pageerror', e => errors.push('ERR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n'))); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|Failed to load resource/.test(m.text())) errors.push(m.type() + ' ' + m.text().slice(0, 900)); });
  await p.goto(`http://localhost:${s.address().port}/#debug`); await p.waitForFunction(() => window.__g, null, { timeout: 90000 }).catch(() => {}); return { p, b, s, errors, close: async () => { await b.close(); s.close(); } };
}
