// 主の強さの検査: node tools/tekicheck.mjs [画像の出力先]
//   海の主シオマネキで、強さごとの痛さ、負けたあとの案内、慣れ、野帳からの切りかえ、前の記録の読みこみを確かめる
import { open } from './shot.mjs';
const out = process.argv[2], bad = [], ok = (c, m) => { if (!c) bad.push(m); };
await Promise.all(Object.entries({ mac: { viewport: { width: 1440, height: 860 } }, tate: { viewport: { width: 402, height: 780 }, hasTouch: true, isMobile: true }, yoko: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } }).map(async ([dev, vp]) => {
  const { p, errors, close } = await open(vp); p.setDefaultTimeout(8000); const pic = n => out && p.screenshot({ path: `${out}/${dev}-${n}.png` });
  await p.evaluate(async () => {
    const g = window.__g, $ = i => document.getElementById(i), T = window.__t = {}; window.__pause = 1; g.ui.fast = true; const tick = () => new Promise(r => setTimeout(r, 0));
    T.run = async (pred, n = 900) => { for (let i = 0; i < n && !pred(); i++) { g.update(1 / 30); await tick(); } return pred(); };
    T.start = async o => { if (g.boss) g.endBoss(); const s = Object.assign(g.fresh(), { stage: 18, ending: 'gate', bridge: 'girder', share: 'ento', promise: 'haba', lv: 11, exp: 1200, hp: 120, food: 0, pts: { a: 2, b: 3, c: 4 }, marks: { b: 2, t: 3, s: 2 }, area: 'port', x: g.PORT.arena.x, z: g.PORT.arena.z, sea: { step: 'carry', got: { p1: 3 }, boss: false, joint: null, seen: [], swept: 0, err: 2 } }, o); if (o?.teki === null) { delete s.teki; delete s.make; localStorage.setItem('hakuchizu-save-1', JSON.stringify(s)); location.hash = '#debug'; } await g.begin(s, false); };
    T.boss = async () => { await T.run(() => g.mode === 'play'); if (!g.boss) { g.P.x = g.PORT.arena.x; g.P.z = g.PORT.arena.z; } await T.run(() => g.boss && g.mode === 'play'); return !!g.boss; };
    T.hit = d => { g.P.inv = 0; const h = g.S.hp; g.hurtHero(d, g.P.x + 1, g.P.z); return h - g.S.hp; };
  });
  const ev = f => p.evaluate(f);
  const r = await ev(async () => { const g = window.__g, T = window.__t, o = {}; for (const k of ['yasashi', 'futsu', 'tegowai']) { await T.start({ teki: k }); if (!await T.boss()) return { err: '主に会えない ' + k }; o[k] = [T.hit(20), g.S.food, +g.P.inv.toFixed(2)]; } return o; });
  ok(!r.err, dev + ' ' + r.err); if (!r.err) { ok(r.yasashi[0] === 7 && r.futsu[0] === 13 && r.tegowai[0] === 20, dev + ' 痛さ ' + JSON.stringify(r)); ok(r.futsu[2] === 1.3 && r.tegowai[2] === .9, dev + ' 間 ' + JSON.stringify(r)); ok(r.futsu[1] >= 3, dev + ' むすび ' + JSON.stringify(r)); }
  const q = await ev(async () => { const g = window.__g, T = window.__t; await T.start({ teki: 'futsu' }); await T.boss(); T.hit(9999); await T.run(() => !document.getElementById('ask').hidden); return [document.getElementById('ask').innerText, g.S.make.shio]; });
  ok(/倒し方：/.test(q[0]) && /やさしい/.test(q[0]) && q[1] === 1, dev + ' 負けたあと ' + JSON.stringify(q)); await p.waitForTimeout(700); await pic('make');
  await p.click('#ask [data-v="mama"]'); const n = await ev(async () => { const g = window.__g, T = window.__t; await T.run(() => g.mode === 'play'); await T.boss(); const a = T.hit(100); T.hit(9999); await T.run(() => !document.getElementById('ask').hidden); return a; }); ok(n === 58, dev + ' 慣れ ' + n);
  await p.click('#ask [data-v="yasashi"]'); const y = await ev(async () => { const g = window.__g, T = window.__t; await T.run(() => g.mode === 'play'); const t = g.S.teki; await T.boss(); T.hit(9999); await T.run(() => g.mode === 'play' && !g.boss && !document.getElementById('toast').textContent.startsWith('流')); return [t, document.getElementById('ask').hidden, g.S.make.shio]; }); ok(y[0] === 'yasashi' && y[1] && y[2] === 3, dev + ' やさしい ' + y);
  const w = await ev(async () => { const g = window.__g, T = window.__t; await T.boss(); g.boss.hp = 0; g.endBoss(); return [g.S.make.shio === undefined, g.boss === null]; }); ok(w[0] && w[1], dev + ' 勝ったあと ' + w);
  await ev(async () => { const g = window.__g, T = window.__t; await g.begin(Object.assign(g.fresh(), { stage: 1, food: 3 }), false); for (let i = 0; i < 9; i++) { g.update(1 / 30); await new Promise(r => setTimeout(r, 0)); } g.hud(); }); await p.click('#mini'); await p.locator('.teki button').nth(2).scrollIntoViewIfNeeded(); await p.locator('.teki button').nth(2).click(); await pic('nocho');
  const b = await ev(() => [window.__g.S.teki, document.querySelector('.teki [aria-pressed=true]').textContent, [...document.querySelectorAll('.teki button')].every(e => e.getBoundingClientRect().height >= 43.5 && e.scrollWidth <= e.clientWidth)]); ok(b[0] === 'tegowai' && b[1] === '手ごわい' && b[2], dev + ' 野帳 ' + b);
  await ev(async () => { const g = window.__g; document.getElementById('bkclose').click(); window.__t.start({ teki: null }); }); await p.waitForTimeout(500); const old = await ev(async () => { const d = JSON.parse(localStorage.getItem('hakuchizu-save-1')); delete d.teki; delete d.make; localStorage.setItem('hakuchizu-save-1', JSON.stringify(d)); return 1; });
  await p.reload(); await p.waitForFunction(() => window.__g); await p.waitForTimeout(600); await p.click('#cont'); await p.waitForTimeout(1500); const s = await ev(() => [window.__g.S.teki, JSON.stringify(window.__g.S.make), window.__g.S.lv]); ok(s[0] === 'futsu' && s[1] === '{}', dev + ' 前の記録 ' + s);
  errors.forEach(e => bad.push(dev + ' ' + e)); await close();
}));
console.log(bad.length ? '× ' + bad.join('\n× ') : '○ 主の強さは正しい'); process.exitCode = bad.length ? 1 : 0;
