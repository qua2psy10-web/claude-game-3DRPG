// 野帳の検査: node tools/yachocheck.mjs [画像の出力先]
//   第一部の各場面で野帳をひらき、字の重なり、はみ出し、ひらき方ととじ方を確かめる
import { open } from './shot.mjs';
const out = process.argv[2], bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const PTS = { a: 3, b: 2, c: 4 }, V = { bridge: 'arch', pts: PTS }, SC = { '0 はじめ': { stage: 0 }, '1 測る前': { stage: 1, food: 3 }, '2 測ったあと': { stage: 2, pts: PTS }, '3 材料': { stage: 3, wood: 10, stone: 6, vine: 2, pts: PTS }, '4 橋': { stage: 4, ...V }, '5 里': { stage: 5, ...V }, '7 川上へ': { stage: 7, ...V }, '9 高さ': { stage: 9, area: 'upper', x: 0, z: 20, ...V }, '15 町': { stage: 15, area: 'town', x: 0, z: 40, share: 'ento', ...V } };
const SIZE = { mac: { viewport: { width: 1440, height: 860 } }, tate: { viewport: { width: 402, height: 780 }, hasTouch: true, isMobile: true }, yoko: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, pad: { viewport: { width: 820, height: 1106 }, hasTouch: true, isMobile: true } };
await Promise.all(Object.entries(SIZE).map(async ([dev, vp]) => {
  const { p, errors, close } = await open(vp);
  for (const [name, o] of Object.entries(SC)) {
    await p.evaluate(async o => { const g = window.__g; window.__pause = 1; g.ui.fast = true; await g.begin(Object.assign(g.fresh(), o), false); for (let i = 0; i < 20; i++) { g.update(1 / 30); await new Promise(r => setTimeout(r, 0)); } g.hud(); }, o); await p.click('#mini'); await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const b = document.getElementById('book'), m = document.getElementById('bigmap').getBoundingClientRect(), t = document.querySelector('.tsugi').getBoundingClientRect(), g = window.__g; return { mode: g.mode, open: !b.hidden, yoko: b.scrollWidth - b.clientWidth, goal: document.querySelector('.mokuteki').textContent === g.goal()[0], tsugi: t.top >= 0 && t.bottom <= innerHeight, map: [m.top, m.bottom, innerHeight], small: [...document.querySelectorAll('#book button, #book summary')].filter(e => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).length }; });
    const w = `${dev} ${name}: `; ok(r.open && r.mode === 'panel', w + 'ひらかない'); ok(r.yoko <= 0, w + '横にはみ出す ' + r.yoko); ok(r.goal, w + '目的が合わない'); ok(r.tsugi, w + '「つぎにすること」が見えない'); ok(r.map[1] <= r.map[2] + 2, w + '地図が切れる ' + r.map); ok(!r.small, w + '小さいボタン');
    if (out) await p.screenshot({ path: `${out}/${dev}-${name.split(' ')[0]}.png` });
    await p.click('#notes summary'); ok(await p.evaluate(() => document.querySelector('#notes details').open), w + '記録がひらかない'); if (dev === 'mac') await p.keyboard.press('m'); else await p.click('#bkclose'); ok(await p.evaluate(() => window.__g.mode === 'play' && document.getElementById('book').hidden), w + 'とじない');
  }
  const hint = await p.evaluate(async () => { const g = window.__g; await g.begin(Object.assign(g.fresh(), { stage: 1, food: 3, dist: 30 }), false); for (let i = 0; i < 9; i++) { g.update(1 / 30); await new Promise(r => setTimeout(r, 0)); } return [document.getElementById('toast').textContent, document.getElementById('minit').textContent]; }); ok(/野帳/.test(hint[0]), dev + ' 案内が出ない ' + hint); ok((dev === 'mac') === /M/.test(hint[1]), dev + ' 名前 ' + hint[1]);
  errors.forEach(e => bad.push(dev + ' ' + e)); await close();
}));
console.log(bad.length ? '× ' + bad.join('\n× ') : '○ 野帳はどの場面でも正しい'); process.exitCode = bad.length ? 1 : 0;
