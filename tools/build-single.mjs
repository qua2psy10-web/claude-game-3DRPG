// 全部入りの1ファイル版を作る: node tools/build-single.mjs <出力ファイル>   (npx で esbuild を使う)
import { execFileSync } from 'child_process'; import fs from 'fs'; import path from 'path';
const root = path.resolve(import.meta.dirname, '..'), out = process.argv[2]; if (!out) throw new Error('出力ファイル名を指定してください');
const js = execFileSync('npx', ['--yes', 'esbuild@0.25.10', path.join(root, 'js/main.js'), '--bundle', '--format=esm', '--minify', '--charset=utf8'], { maxBuffer: 5e7 }).toString().replaceAll('</script', '<\\/script');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace('<link rel="stylesheet" href="css/style.css">', () => `<style>\n${css}</style>`).replace('<script type="module" src="js/main.js"></script>', () => `<script type="module">\n${js}</script>`);
fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, html); console.log(out, Math.round(html.length / 1024) + 'KB');
