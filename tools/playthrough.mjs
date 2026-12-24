// 自動の通しプレイ検査: node tools/playthrough.mjs [橋] [結末] [画像の出力先]
// 実際の入力(移動・打つ・かわす)で最初から結末まで進み、詰まらないか確かめる。
import { open } from './shot.mjs';
const [, , bridge = 'arch', ending = 'gate', out] = process.argv;
const { p, errors, close } = await open(); let shots = 0;
await p.exposeFunction('snap', async n => { if (out) await p.screenshot({ path: `${out}/${String(++shots).padStart(2, '0')}-${n}.png` }); });
const r = await p.evaluate(async ([bridge, ending, pics]) => {
  const g = window.__g, log = [], DT = 1 / 30; window.__pause = 1; g.ui.fast = true; const tick = () => new Promise(r => setTimeout(r, 0));
  const pic = async n => { if (pics) { g.hud(); g.render(); await window.snap(n); } }; const $ = i => document.getElementById(i);
  let deaths = 0, hits = 0, steps = 0, lastHp = 99, sim = 0;
  const step = async () => { g.update(DT); sim += DT; if (++steps % 25 === 0) await tick(); if (g.S.hp < lastHp) hits++; if (g.S.hp <= 0 && lastHp > 0) deaths++; lastHp = g.S.hp; };
  const steer = (x, z) => { const dx = x - g.P.x, dz = z - g.P.z, l = Math.hypot(dx, dz) || 1, c = Math.cos(g.view.yaw), s = Math.sin(g.view.yaw); g.bot.x = (dx * c - dz * s) / l; g.bot.y = (dx * s + dz * c) / l; };
  const fight = () => {   // 近い敵には、縮んだら避け、隙に打つ
    const L = [...g.foes.filter(f => f.st !== 'dead' && f.st !== 'idle'), ...(g.boss ? [g.boss] : [])].map(f => [Math.hypot(f.x - g.P.x, f.z - g.P.z), f]).sort((a, b) => a[0] - b[0]); if (!L.length || L[0][0] > 10) return false;
    const [d, f] = L[0], danger = L.some(([e, o]) => e < 7 && ((o.st === 'rush' || o.st === 'dash') || (o.st === 'crouch' && o.t < .3)));
    if (danger) { g.bot.x = 1; g.bot.y = .2; g.dodge(); return true; }
    if (d > 1.9 + f.r) steer(f.x, f.z); else { g.bot.x = g.bot.y = 0; g.strike(); } if (g.S.hp < 18) g.eat(); return true;
  };
  const go = async (x, z, near, name) => { let t = 0, stuck = 0, px = g.P.x, pz = g.P.z, side = 1; while (Math.hypot(x - g.P.x, z - g.P.z) > near) {
    if (g.mode === 'play') { if (!fight()) { steer(x, z); if (stuck > 0) { const a = g.bot.x; g.bot.x = -g.bot.y * side; g.bot.y = a * side; stuck -= DT; } } } else { g.bot.x = g.bot.y = 0; if (g.boss) return; } await step(); t += DT;
    if (steps % 30 === 0) { if (g.mode === 'play' && Math.hypot(g.P.x - px, g.P.z - pz) < .4) { stuck = .7; side = -side; } px = g.P.x; pz = g.P.z; } if (t > 240) throw Error('たどり着けない: ' + name + ' ' + [g.P.x, g.P.z, g.mode]); if (g.S.stage === 4 && g.mode !== 'play') break; } g.bot.x = g.bot.y = 0; };
  const settleTalk = async (pred, name) => { let t = 0; while (!pred()) { await step(); await tick(); if (g.level.on && Math.abs(g.level.x) < .1) document.getElementById('lvbtn').dispatchEvent(new PointerEvent('pointerdown', { cancelable: true })); const a = $('ask'); if (!a.hidden) (a.querySelector(`[data-v="${ending}"]`) || a.querySelector('button')).click(); const d = $('design').hidden ? null : $('design').querySelector(`[data-v="${bridge}"]`); if (d) { if (d.disabled) throw Error('材料不足'); await pic('design'); d.click(); } if ((t += DT) > 200) throw Error('会話が終わらない: ' + name + ' ' + g.mode); } };
  const act = async name => { for (let i = 0; i < 4 && !g.current; i++) { g.hud(); await step(); } g.hud(); if (!g.current) throw Error('調べられない: ' + name + [g.P.x, g.P.z]); g.doAct(); await settleTalk(() => g.mode === 'play', name); };
  const mark = n => log.push(`${n}: ${Math.round(sim)}秒 Lv${g.S.lv} 体力${g.S.hp} 木${g.S.wood} 石${g.S.stone} つる${g.S.vine}`);
  try {
    await g.begin(g.fresh(), true); await go(g.npc.tome.x, g.npc.tome.z, 2, 'トメ'); await act('トメ'); mark('トメと話した');
    for (const k of 'bca') { const q = g.W.POINTS[k]; await go(q.x, q.z, 2, q.name); await act(q.name); for (let i = 0; i < 60; i++) await step(); mark(q.name); await pic('survey-' + k); }
    if (g.S.stage !== 2) throw Error('三角形が閉じない'); await go(g.npc.tome.x, g.npc.tome.z, 2, 'トメ2'); await act('トメ2');
    const need = { girder: { wood: 10, stone: 3 }, arch: { stone: 10, wood: 4 }, rope: { vine: 8, wood: 5 } }[bridge];
    for (const k in need) while (g.S[k] < need[k]) { const i = g.items.filter(o => !o.gone && o.kind === k).sort((a, b) => Math.hypot(a.x - g.P.x, a.z - g.P.z) - Math.hypot(b.x - g.P.x, b.z - g.P.z))[0]; if (!i) throw Error(k + 'が足りない'); await go(i.x, i.z, 1, k); await step(); }
    mark('材料'); await go(0, 4.6, 1.2, 'たもと'); await act('橋'); mark('橋'); for (let i = 0; i < 20; i++) await step(); await pic('bridge');
    g.setCut(21, 1.5, -3.5, 0, -2.6, -10, true); await step(); g.render(); await pic('bridge-side'); g.cut = null; document.body.classList.remove('cut'); 
    await go(0, -10, 1, '橋の中央'); await pic('on-bridge'); g.bot.y = 0; await go(0, -31.5, .4, 'クロウ'); await settleTalk(() => g.boss && g.mode === 'play', 'クロウ'); mark('対決開始'); const d0 = deaths;
    let t = 0, shot = 0; while (g.S.stage === 4) { if (g.mode === 'play') { if (g.boss) { if (!fight()) steer(g.boss.x, g.boss.z); if (!shot && g.boss.st === 'aim' && g.boss.t < .3) { shot = 1; await pic('boss'); } } else await go(0, -32, 1, '再戦'); } await step(); if (g.mode !== 'play') { await tick(); const a = $('ask'); if (!a.hidden) a.querySelector('button').click(); } if ((t += DT) > 500) throw Error('クロウに勝てない 残り' + g.boss?.hp); }
    log.push(`対決 ${Math.round(t)}秒 負け${deaths - d0}回`); await settleTalk(() => g.mode === 'play', '勝利後'); mark('勝利'); await go(g.npc.sou.x, g.npc.sou.z, 2, 'ソウ'); await pic('sou'); for (let i = 0; i < 4 && !g.current; i++) { g.hud(); await step(); } g.hud(); g.doAct(); await settleTalk(() => g.mode === 'end', 'ソウ'); await pic('end'); $('goon').click(); await tick(); await tick(); for (let i = 0; i < 90; i++) await step(); await pic('after'); mark('結末 ' + g.S.ending);
    log.push(`歩行 ${Math.round(g.S.dist)}m 被弾${hits}回`); return { ok: true, log };
  } catch (e) { await pic('fail'); return { ok: false, log, err: e.message + '\n' + e.stack }; }
}, [bridge, ending, !!out]);
console.log(r.log.join('\n')); if (r.err) console.log(r.err); if (errors.length) console.log(errors.join('\n')); console.log(r.ok && !errors.length ? '合格' : '不合格'); await close(); process.exit(r.ok && !errors.length ? 0 : 1);
