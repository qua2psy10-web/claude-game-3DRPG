// 第五部 第二章「動かない石」の進行。第一章の進行 one を包み、川すじを足す
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M2 from './models2.js';
import * as M3 from './models3.js';
import * as M13 from './models13.js';
import * as M14 from './models14.js';
import * as M15 from './models15.js';
import { STONES as Q, xk, pathX, wide, bed, waterY, outer, inRiver, TAKIBI, WELL_K, YASUMI, BRIDGE_Z, ARENA6 as A } from './kawasuji.js';
import { T15 as T, LINE, RESULT } from './story15.js';
import { audio, sfx } from './audio.js';
import { $, ui, say, ask, toast, banner, fade, wait, startLevel, startKage } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k);
const OWN = ['koma2', 'tobi2', 'mio2'], USE = ['saza2', 'nami2', 'hama2', 'yodo2', ...OWN], STEPS = ['l1', 'l2', 'l3', 'l4', 'k4', 'k3', 'yoru', 'k2', 'k1', 'done'], PACE = .7, OK = 1.4;   // PACE: 一歩の長さ(m)  OK: 前と後ろの差が、ここまでなら測れる(m)
// 測る区間。kind: see はハルがのぞく、hold はサザがのぞき、ハルがポルを立てる。bs/fs は後ろと前の読み
export const LEGS = {
  l1: { a: 'kuchi', b: 'sen', kind: 'see', bs: 3.12, fs: .75 }, l2: { a: 'sen', b: 'tani', kind: 'see', bs: 4.06, fs: .53 }, l3: { a: 'tani', b: 'iwa', kind: 'hold' }, l4: { a: 'iwa', b: 'seki', kind: 'see', bs: 3.71, fs: .37 },
  k4: { a: 'seki', b: 'iwa', kind: 'see', bs: .28, fs: 3.62 }, k3: { a: 'iwa', b: 'tani', kind: 'see', bs: .44, fs: 2.72 }, k2: { a: 'tani', b: 'sen', kind: 'hold' }, k1: { a: 'sen', b: 'kuchi', kind: 'hold' },
};
const on = (z, d) => [xk(z) + d, z], SPAWN15 = [['f', ...on(52, 11)], ['f', ...on(40, 6.4)], ['o', ...on(15, 9)], ['f', ...on(9, 6)], ['o', ...on(-20, 5.4)], ['f', ...on(-33, 8)], ['o', ...on(-47, 5.2)], ['f', ...on(-54, 11.4)]];

export function zero2(G, one) {
  const { P, npc, scene } = G, ally = one.ally, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'kawasuji', set = new THREE.Group(), solids = [], anims = []; set.visible = false; scene.add(set);
  for (const id of OWN) { const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const fresh = () => ({ step: 'l1', half: 0, met: [], err: [], gap: [], miss: 0, fail: 0, boss: false, line: null }), st = () => G.S.zero2 || fresh(), step = () => st().step, past = k => STEPS.indexOf(step()) >= STEPS.indexOf(k), calm = () => here() ? past('yoru') : one.calm(), leg = () => LEGS[step()];
  const H = (x, z) => W.height(x, z), at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; c.y = null; c.deck = false; }, mid = l => ({ x: (Q[l.a].x + Q[l.b].x) / 2, z: (Q[l.a].z + Q[l.b].z) / 2 });
  let made = false, was = false, haze, tool, pole2, pole3, fire, beams, kago, line, naka, lastNear = 0; let old = new THREE.Group(), markKey = null; const marks = [], kaze = [], netsu = [], trail = [];
  const run = (dur, fn, end) => anims.push({ t: 0, dur: ui.fast ? .05 : dur, fn, end }), anim = (dur, fn) => new Promise(r => run(dur, fn, r));

  // ---- 床と当たり判定 ----
  const floor = (x, z, e) => here() ? H(x, z) : one.floor(x, z, e);
  const surf = (x, z) => Math.max(H(x, z), inRiver(x, z) ? waterY(z) + .02 : -9);
  function move(e, nx, nz, r, hero) {
    if (!here()) return one.move(e, nx, nz, r, hero); const bad = (x, z) => outer(x, z) || H(x, z) - H(e.x, e.z) > 1.3 * hyp(x - e.x, z - e.z) + .03;
    if (bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
    for (const l of [W.colliders, solids, marks]) for (const c of l) { const dx = nx - c.x, d2 = nz - c.z, R = c.r + r; if (dx * dx + d2 * d2 < R * R) { const d = hyp(dx, d2) || .01; nx = c.x + dx / d * R; nz = c.z + d2 / d * R; } }
    if (hero) for (const k of USE) { const c = npc[k]; if (c.hide || (k === 'saza2' && ally.on)) continue; const dx = nx - c.x, d2 = nz - c.z, d = hyp(dx, d2) || .01; if (d < .75) { nx = c.x + dx / d * .75; nz = c.z + d2 / d * .75; } }
    if (outer(nx, nz) && !outer(e.x, e.z)) { nx = e.x; nz = e.z; } e.x = nx; e.z = nz;
  }
  const wade = () => here() ? inRiver(P.x, P.z) ? .72 : 1 : one.wade();

  // ---- 作るのは一度だけ ----
  function init() {
    if (made) return; made = true; const put = (g, x, z, ry = 0, y) => { g.position.set(x, y ?? H(x, z), z); g.rotation.y = ry; set.add(g); return g; };
    for (const k in Q) put(M15.makeKoku(k === 'iwa' || k === 'seki'), Q[k].x, Q[k].z, .4);
    fire = put(M15.makeTakibi(), TAKIBI.x, TAKIBI.z); solids.push({ x: TAKIBI.x, z: TAKIBI.z, r: .7 }); { const s = M15.makeNagare(); put(s, TAKIBI.x + 1.5, TAKIBI.z - .5, 1.2); solids.push({ x: TAKIBI.x + 1.5, z: TAKIBI.z - .5, r: .6 }); }
    const R = W.rng(404), L = []; for (let i = 0; i < 26; i++) { const z = i < 19 ? -19 - R() * 31 : 50 - R() * 40, d = (R() < .35 ? -1 : 1) * (4 + R() * 7), [x] = on(z, d); L.push([x, H(x, z) + .05, z, 2.6 + R() * 2.4, 2.2 + R() * 1.6]); } haze = M15.makeYuragi5(L); set.add(haze);
    tool = M2.makeLevelTool(); tool.visible = false; set.add(tool); pole2 = M14.makeOldPole(); pole2.visible = false; set.add(pole2); pole3 = pole2;
    beams = ['#2f74e0', '#d5301f'].map(c => { const m = M.makeMarker().beam; m.material = m.material.clone(); m.material.color.set(c); m.visible = false; set.add(m); return m; });
    kago = M15.makeKagerou(); kago.group.visible = false; set.add(kago.group); line = M13.makeLine(2, '#e0341f', .16); line.visible = false; set.add(line); naka = M15.makeNaka(); set.add(naka);
    for (let i = 0; i < 3; i++) { const m = M15.makeKaze(); set.add(m); kaze.push({ on: false, m }); } for (let i = 0; i < 9; i++) { const m = M15.makeNetsu(); set.add(m); netsu.push({ on: false, m }); }
  }
  // 前の部で選んだものは、続きから始めるたびに作り直す
  function landmark() {
    const S = G.S, key = [S.ending, S.bridge, S.promise, S.share].join(); if (key === markKey) return; markKey = key; set.remove(old); old = new THREE.Group(); set.add(old); marks.length = 0; const add = (g, x, z, ry = 0, y) => { g.position.set(x, y ?? H(x, z), z); g.rotation.y = ry; old.add(g); };
    // 谷の橋。第一部で選んだ形のまま、頭の上にかかっている
    const bx = xk(BRIDGE_Z), dy = .97 * 16 + bed(BRIDGE_Z) - .6; if (S.ending === 'cut') { for (const s of [-1, 1]) { const l = M.makeLamp(); add(l, bx + s * 12.6, BRIDGE_Z); } }
    else { const k = S.bridge || 'arch', o = new THREE.Group(), b = M.makeBridge(k, () => -14.3); b.group.position.z = 10; o.add(b.group); o.scale.setScalar(.97); add(o, bx, BRIDGE_Z, Math.PI / 2, dy); if (k === 'girder') for (const s of [-1, 1]) for (const q of [-1.6, 0, 1.6]) marks.push({ x: bx + s * 4.05, z: BRIDGE_Z + q, r: 1.05 }); }
    { const [x, z] = on(33, 15.4), p = M3.makePromise(S.promise || 'haba'); add(p, x, z, -1.2); marks.push({ x, z, r: 1.5 }); const [u, v] = on(-68.5, -14.5), h = M2.makeShare(S.share || 'ento'); h.scale.setScalar(.8); add(h, u, v, .6); }
  }
  function light() { if (!here()) return; const D = W.dark; D.dusk = step() === 'done' ? .8 : 0; D.night = D.dawn = D.moon = D.far = 0; }
  function sync() { const l = leg(), S = st(); tool.visible = pole2.visible = false; if (l?.kind === 'hold' && S.half) { const p = mid(l); tool.visible = true; tool.position.set(p.x, H(p.x, p.z), p.z); } const a = l && (l.kind === 'see' || !S.half) ? Q[l.a] : null, b = l && (l.kind === 'see' || S.half) ? Q[l.b] : null; [a, b].forEach((p, i) => { beams[i].visible = !!p; if (p) beams[i].position.set(p.x, H(p.x, p.z), p.z); }); if (!G.boss) kago.group.visible = false; G.pole.visible = true; }
  function enter() { if (!here()) return one.enter(); init(); landmark(); anims.length = 0; clearFx(); W.setSurvey(0, 0, 0, 300, 0, true); audio.theme = 13; light(); sync(); }
  function place() {
    one.place(); const h = here(); set.visible = h; for (const k of OWN) npc[k].hide = true; ally.goal = null; if (!h) { if (was) { was = false; const D = W.dark; if (W.area !== 'shiome') D.dusk = D.night = D.dawn = D.far = 0; } hosu(); return; } was = true; one.dress(true); for (const k in npc) npc[k].hide = true; light(); sync(); const s = step(), S = st(), l = leg();
    const by = (n, k, dx, dz, y) => at(n, Q[k].x + dx, Q[k].z + dz, y); by('koma2', 'sen', 2.2, -1.4, -1.2); at('tobi2', TAKIBI.x - .9, TAKIBI.z - 1.7, .6); by('mio2', 'seki', -1.9, 2.2, -.6);
    if (s === 'done') { by('saza2', 'kuchi', 1.7, 1.5, -2.2); by('nami2', 'kuchi', 3.2, -.4, -1.8); by('hama2', 'kuchi', 4.6, 2.6, -2.2); by('yodo2', 'kuchi', 3.9, -2.4, -1.2); return; }
    if (l?.kind === 'hold' && S.half) { ally.on = false; const p = mid(l), t = Q[S.half === 1 ? l.b : l.a]; at('saza2', p.x, p.z + (t.z > p.z ? -.8 : .8), Math.atan2(t.x - p.x, t.z - p.z)); } else join();
  }
  function join() { ally.on = true; trail.length = 0; at('saza2', P.x - Math.sin(P.yaw) * 1.5, P.z - Math.cos(P.yaw) * 1.5, P.yaw); }
  // サザがついて来る。主との戦いでは、言われた所へ走る
  function stepAlly(dt) {
    if (!here()) return one.stepAlly(dt); const n = npc.saza2, d = hyp(P.x - n.x, P.z - n.z); let v = 0, goal = ally.goal;
    if (goal) { const q = hyp(goal[0] - n.x, goal[1] - n.z); if (q > .25) { const a = Math.atan2(goal[0] - n.x, goal[1] - n.z); v = Math.min(9, 2 + q * 3); n.x += Math.sin(a) * Math.min(v * dt, q); n.z += Math.cos(a) * Math.min(v * dt, q); n.yaw += wrap(a - n.yaw) * Math.min(1, dt * 10); } else { const b = G.boss; if (b) n.yaw += wrap(Math.atan2(b.x - n.x, b.z - n.z) - n.yaw) * Math.min(1, dt * 6); } }
    else { const l = trail.at(-1); if (!l || hyp(P.x - l[0], P.z - l[1]) > .5) trail.push([P.x, P.z]); if (d > 14) { n.x = P.x - Math.sin(P.yaw) * 1.4; n.z = P.z - Math.cos(P.yaw) * 1.4; trail.length = 0; } while (trail.length > 1 && hyp(trail[0][0] - n.x, trail[0][1] - n.z) < .45) trail.shift();
      if (d > 2.3 && trail.length) { const [x, z] = trail[0], a = Math.atan2(x - n.x, z - n.z); v = Math.min(8, 3 + (d - 2.3) * 2.6); n.x += Math.sin(a) * v * dt; n.z += Math.cos(a) * v * dt; n.yaw += wrap(a - n.yaw) * Math.min(1, dt * 9); } else if (d < 3) n.yaw += wrap(Math.atan2(P.x - n.x, P.z - n.z) - n.yaw) * Math.min(1, dt * 4); }
    n.vy = n.yaw; n.h.group.position.set(n.x, H(n.x, n.z), n.z); n.h.group.rotation.y = n.yaw; n.h.walk(dt, clamp(v / 6, 0, 1));
  }
  // 後ろと前の石までの歩数
  const bal = () => { const l = leg(); if (!l || l.kind !== 'see') return null; const a = hyp(P.x - Q[l.a].x, P.z - Q[l.a].z), b = hyp(P.x - Q[l.b].x, P.z - Q[l.b].z); return { a, b, d: a - b, near: a > 6 && b > 6 && a < 27 && b < 27 }; };
  function hosu() { const e = $('hosu'), q = here() && !G.boss && G.S.zero2 ? bal() : null; e.hidden = !q; if (!q) return; const [x, y] = e.querySelectorAll('.n b'); x.textContent = Math.round(q.a / PACE); y.textContent = Math.round(q.b / PACE); e.querySelector('i').style.left = 50 + clamp(q.d / OK * 10, -47, 47) + '%'; e.classList.toggle('ok', Math.abs(q.d) <= OK); }

  // ---- 敵 ニゲミズ、ヤケイシ ----
  const POWER = { ...one.POWER, f: { hp: 200, exp: 60 }, o: { hp: 230, exp: 66 } }, makeFoe = k => k === 'f' ? M15.makeNige() : k === 'o' ? M15.makeYake() : one.makeFoe(k);
  const tip = (k, t) => { if (!G.S.tips[k]) { G.S.tips[k] = 1; toast(t); } }, hotHit = f => { if (f.st === 'tired' || f.st === 'cold') return false; sfx('poke'); G.num(f.x, f.y + 1.5, f.z, '熱くて打てない', 'i'); tip('yake', 'ヤケイシは熱い。川へさそって、冷やそう'); return 1; };
  function stepFoe(f, dt, d, active, safe) {
    if (f.kind !== 'f' && f.kind !== 'o') return one.stepFoe(f, dt, d, active, safe); let nx = f.x, nz = f.z, sx = 1, sy = 1; f.bold = true; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), turn = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }, busy = () => G.foes.filter(o => ['wind', 'rush'].includes(o.st)).length >= 2, back = v => { if (hyp(f.x - f.hx, f.z - f.hz) > 2.4) go(Math.atan2(f.hx - f.x, f.hz - f.z), v); };
    if (f.kind === 'f') {   // 追うと逃げ、止まると寄ってくる
      const v = hyp(P.mx, P.mz), chase = v > 1.6 && Math.cos(Math.atan2(P.mx, P.mz) - Math.atan2(f.x - P.x, f.z - P.z)) > .3; f.still = chase ? 0 : (f.still || 0) + dt; let up = 0;
      switch (f.st) {
        case 'idle': f.yaw += dt * .5 * Math.sin(time * .4 + f.hx); back(1.5); if (active && d < 10) { f.st = 'chase'; f.t = .6; } break;
        case 'chase': turn(6); if (!active || d > 18) { f.st = 'idle'; break; } if (chase && d < 7) { if (hyp(f.x - f.hx, f.z - f.hz) < 9) go(a + Math.PI, 6.4); tip('nige', 'ニゲミズは、追うと逃げる。立ちどまって、寄せてから打とう'); } else if (f.still > .35) go(a, d > 2.4 ? 3.8 : 0); if (f.t <= 0 && d < 3 && f.still > .2 && !busy()) { f.st = 'wind'; f.t = .72; sfx('gulp'); } break;
        case 'wind': up = .3; sy = .7; sx = 1.25; G.showRing(f, f.x, f.z, 2.2); if (f.t <= 0) { f.st = 'rush'; f.t = .4; G.clearTele(f); sfx('slam'); G.burst(f.x, f.y + .2, f.z, '#9fdcf0', 18, 6, 6); if (hyp(P.x - f.x, P.z - f.z) < 2.25) G.hurtHero(18, f.x, f.z); } break;
        case 'rush': up = 1; f.lift = Math.sin(clamp(f.t / .4, 0, 1) * Math.PI) * .9; sy = 1.25; if (f.t <= 0) { f.st = 'tired'; f.t = 2.4; } break;
        case 'tired': up = 1; sy = .9 + Math.sin(time * 14) * .03; if (f.t <= 0) { f.st = 'chase'; f.t = 1; } break;
        case 'stun': up = 1; if (f.t <= 0) { f.st = 'chase'; f.t = .4; } break; default: f.st = 'chase'; f.t = .6;
      }
      f.up = (f.up ?? 0) + (Math.max(up, d < 3.4 ? .55 : 0) - (f.up ?? 0)) * Math.min(1, dt * 9); f.m.body.scale.setScalar(.55 + .45 * f.up); f.m.body.position.y = -.42 * (1 - f.up); f.m.pud.scale.setScalar(1 + Math.sin(time * 3 + f.hx) * .06); return [nx, nz, sx, sy];
    }
    if (!f.onHit) f.onHit = () => hotHit(f); const wet = inRiver(f.x, f.z) && waterY(f.z) > H(f.x, f.z); let spin = 0;
    switch (f.st) {
      case 'idle': f.yaw += dt * .4 * Math.sin(time * .4 + f.hx); back(1.4); if (active && d < 10) { f.st = 'chase'; f.t = .9; } break;
      case 'chase': turn(6); if (!active || d > 18) { f.st = 'idle'; break; } go(f.yaw, d > 6 ? 3 : d < 3 ? -1.5 : 0); if (f.t <= 0 && d < 7.5 && !busy()) { f.st = 'wind'; f.t = .8; sfx('warn'); } break;
      case 'wind': turn(f.t > .28 ? 8 : 0); sy = .8; sx = 1.12; G.showLane(f, 1.5, 8.6); if (f.t <= 0) { f.st = 'rush'; f.t = .72; f.hit = false; G.clearTele(f); sfx('dodge'); } break;
      case 'rush': go(f.yaw, 12); spin = 1; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(18, f.x, f.z); } if (wet) { f.st = 'cold'; f.t = 5; sfx('steam'); G.burst(f.x, f.y + .8, f.z, '#ffffff', 26, 5, 6); G.num(f.x, f.y + 1.6, f.z, 'ジュッ', 'i'); } else if (f.t <= 0) { f.st = 'tired'; f.t = 1.35; } break;
      case 'cold': sy = .94 + Math.sin(time * 9) * .02; if (f.t <= 0) { f.st = 'chase'; f.t = 1; } break;
      case 'tired': sy = .88 + Math.sin(time * 14) * .03; if (f.t <= 0) { f.st = 'chase'; f.t = 1; } break;
      case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break; default: f.st = 'chase'; f.t = .6;
    }
    const heat = f.st === 'cold' ? 0 : f.st === 'tired' ? .35 : 1; f.heat = (f.heat ?? 1) + (heat - (f.heat ?? 1)) * Math.min(1, dt * 6); f.m.hot.opacity = f.heat * (.7 + Math.sin(time * 6 + f.hx) * .2); f.m.body.rotation.x = spin ? f.m.body.rotation.x + dt * 16 : f.m.body.rotation.x * (1 - Math.min(1, dt * 14)); f.m.body.position.y = 0; return [nx, nz, sx, sy];
  }

  // ---- 主 カゲロウ ----
  const BHP = 6600, floorOf = b => b.max * (2 - b.seg) / 3, PAT = [['gust', 'dive'], ['dive', 'heat', 'gust'], ['heat', 'dive', 'gust']], HT = [16, 15, 15], EV = [4.4, 3.3, 2.9], POST = [-.4, 2.2];
  function clearFx() { one.clearFx(); if (!made) return; for (const l of [kaze, netsu]) for (const o of l) { o.on = false; o.m.visible = false; } line.visible = naka.visible = false; }
  const blow = (x, z, yaw) => { const o = kaze.find(o => !o.on); if (o) Object.assign(o, { on: true, x, z, yaw, s: .8, hit: false }); }, spout = (x, z, t = 1, r = 1.7) => { const o = netsu.find(o => !o.on); if (o) Object.assign(o, { on: true, x, z, t, t0: t, r, hit: false }); };
  function stepFx(dt) {
    const live = G.mode === 'play';
    for (const o of kaze) { o.m.visible = o.on; if (!o.on) continue; if (live) o.s += dt * 13.5; const x = o.x + Math.sin(o.yaw) * o.s, z = o.z + Math.cos(o.yaw) * o.s; o.m.position.set(x, surf(x, z) + .1, z); o.m.rotation.y = o.yaw; const dx = P.x - x, dz = P.z - z, f = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw), s = dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw); if (live && !o.hit && Math.abs(f) < .8 && Math.abs(s) < 1.7) { o.hit = true; G.hurtHero(17, x, z); } if (o.s > 15) { o.on = false; o.m.visible = false; } }
    for (const o of netsu) { o.m.visible = o.on; if (!o.on) continue; if (live) { const p = o.t; o.t -= dt; if (p > 0 && o.t <= 0) { sfx('fire'); G.burst(o.x, H(o.x, o.z) + .4, o.z, '#ffb35a', 14, 4, 7); } } const hot = o.t <= 0; o.m.position.set(o.x, surf(o.x, o.z) + .05, o.z); o.m.scale.set(o.r, 1, o.r); o.m.ring.material.opacity = .5 + .45 * (1 - Math.max(0, o.t) / o.t0); o.m.col.visible = hot; o.m.col.scale.y = 3.4 * Math.min(1, -o.t * 8); if (hot && live && !o.hit && hyp(P.x - o.x, P.z - o.z) < o.r) { o.hit = true; G.hurtHero(16, o.x, o.z); } if (o.t < -.5) { o.on = false; o.m.visible = false; } }
  }
  const guard = b => { if (b.st === 'open') return false; if (b.warn <= 0) { b.warn = 1.2; G.num(b.x, b.y + 2.6, b.z, T.slip, 'i'); } return 1; };
  function startBoss() { P.chan = null; G.boss = { kind: 'kagero', name: 'カゲロウ', ax: A.x, az: A.z, R: A.r - .5, x: A.x, z: A.z - 3, y: H(A.x, A.z), yaw: 0, st: 'stalk', t: 1.6, n: 0, max: BHP, hp: BHP, r: 1.3, hitT: 0, seg: 0, lift: 1, warn: 0, hold: 0, wob: 0, sh: 0, cx: A.x, cz: A.z }; const b = G.boss; b.onHit = () => guard(b); post(POST[0]); }
  const post = a => { ally.on = true; ally.goal = [A.x + Math.cos(a) * 8.9, A.z + Math.sin(a) * 8.9]; };
  function shimmer(b) { const a = Math.random() * 6.28; b.n = 0; b.st = 'haze'; b.t = HT[b.seg]; b.free = true; b.hold = 0; b.ev = 2.6; b.cx = b.c0 = A.x + Math.cos(a) * 1.6; b.cz = b.c1 = A.z + Math.sin(a) * 1.6; b.sa = Math.atan2(P.z - b.cz, P.x - b.cx) + (Math.random() < .5 ? 1 : -1) * (1.2 + Math.random() * .7) + Math.PI; ally.goal = [b.cx + Math.cos(b.sa) * 6.8, b.cz + Math.sin(b.sa) * 6.8]; G.clearTele(b); sfx('echo'); G.burst(b.x, b.y + 2.4, b.z, '#ffe6b0', 40, 8, 6); toast(T.haze[b.seg]); }
  function stepBoss(b, dt) {
    if (b.kind !== 'kagero') return one.stepBoss(b, dt); const live = G.mode === 'play', time = W.uniforms.uTime.value, d = hyp(P.x - b.x, P.z - b.z), turn = r => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * r); }, go = (a, v) => { b.x += Math.sin(a) * v * dt; b.z += Math.cos(a) * v * dt; }; b.hitT = Math.max(0, b.hitT - dt); b.warn -= dt; let lift = 1.1, wob = .25, flap = 1, bow = 0; const hz = b.st === 'haze';
    if (live) {
      b.t -= dt; const q = b.seg ? .84 : 1, rest = t => { b.st = 'rest'; b.t = t * q; };
      switch (b.st) {
        case 'stalk': turn(4); go(b.yaw + 1.57 * (b.n % 2 ? 1 : -1), 2); if (d > 6) go(b.yaw, 2.6); if (b.t <= 0) { const p = PAT[b.seg]; if (b.n >= p.length) { shimmer(b); break; } const k = p[b.n++]; sfx('warn'); if (k === 'gust') { b.st = 'aim'; b.t = 1.05 * q; } else if (k === 'dive') { b.st = 'dive'; b.t = b.t0 = 1.3 * q; b.fx = b.x; b.fz = b.z; } else { b.st = 'heat'; b.t = .2; b.k = 0; } } break;
        case 'aim': if (b.t > .36) turn(7); G.showLane(b, 3.3, 14); flap = 3; bow = -.3; if (b.t <= 0) { G.clearTele(b); sfx('dodge'); blow(b.x, b.z, b.yaw); rest(1.5); if (b.seg > 1) { blow(b.x, b.z, b.yaw + .55); blow(b.x, b.z, b.yaw - .55); } } break;
        case 'dive': { const k = 1 - Math.max(0, b.t) / b.t0; if (k < .64) { b.tx = P.x + P.mx * .12; b.tz = P.z + P.mz * .12; const l = hyp(b.tx - A.x, b.tz - A.z), R = A.r - 1.6; if (l > R) { b.tx = A.x + (b.tx - A.x) / l * R; b.tz = A.z + (b.tz - A.z) / l * R; } turn(6); } G.showRing(b, b.tx, b.tz, 2.8); const e = ease(clamp((k - .2) / .8, 0, 1)); lift = 1.1 + Math.sin(e * Math.PI) * 3.6 - e * 1.0; b.lift = lift; b.x = b.fx + (b.tx - b.fx) * e; b.z = b.fz + (b.tz - b.fz) * e; flap = 2; if (b.t <= 0) { G.clearTele(b); sfx('slam'); G.shake(.4); G.burst(b.x, b.y + .3, b.z, '#e2cf9e', 26, 7, 5); if (hyp(P.x - b.x, P.z - b.z) < 2.85) G.hurtHero(19, b.x, b.z); rest(1.6); } break; }
        case 'heat': turn(3); lift = 1.9; flap = 2.4; if (b.t <= 0) { if (b.k++ < 3 + (b.seg > 1 ? 1 : 0)) { spout(P.x + P.mx * .25, P.z + P.mz * .25, 1.0); b.t = .62; } else rest(1.2); } break;
        case 'rest': lift = .7; if (b.t <= 0) { b.st = 'stalk'; b.t = .8 * q; } break;
        case 'haze': { wob = 1; flap = .6; if (b.seg > 1) { const u = time * .5; b.cx = b.c0 + Math.cos(u) * 1.1; b.cz = b.c1 + Math.sin(u) * 1.1; } b.x = b.cx + Math.sin(time * 2.1) * 1.5; b.z = b.cz + Math.cos(time * 1.63) * 1.2; b.yaw += dt * .3; const n = npc.saza2, mx = (n.x + P.x) / 2, mz = (n.z + P.z) / 2, there = hyp(n.x - ally.goal[0], n.z - ally.goal[1]) < .6, good = there && hyp(mx - b.cx, mz - b.cz) < 1.35 && hyp(P.x - n.x, P.z - n.z) > 7.5; b.good = good; b.hold = clamp(b.hold + (good ? dt : -dt * 1.3), 0, 1); b.ev -= dt; if (b.ev <= 0) { b.ev = EV[b.seg]; spout(P.x + P.mx * .15, P.z + P.mz * .15, 1.15); }
          if (b.hold >= .95) { b.x = b.cx; b.z = b.cz; b.st = 'open'; b.t = 7; b.free = false; b.hold = 0; netsu.forEach(o => { if (o.t > 0) o.on = false; }); sfx('good'); sfx('settle'); G.shake(.3); G.burst(b.x, b.y + 2, b.z, '#ffd45e', 36, 7, 6); toast(T.caught); post(POST[b.seg % 2]); break; }
          if (b.t <= 0) { b.free = false; b.x = b.cx; b.z = b.cz; G.S.zero2.fail++; toast(T.late); sfx('fire'); for (let i = 0; i < 6; i++) spout(A.x + Math.cos(i * 1.047) * 5.4, A.z + Math.sin(i * 1.047) * 5.4, 1.1, 2); rest(2.4); post(POST[b.seg % 2]); } break; }
        case 'open': lift = .1; wob = 0; flap = .3; bow = .25 + Math.sin(time * 10) * .02; if (b.hp <= floorOf(b) && b.seg < 2) { b.hp = floorOf(b); b.seg++; rest(1.2); b.n = 0; sfx('build'); G.shake(.4); G.burst(b.x, b.y + 3, b.z, '#fff1cd', 30, 8, 6); } else if (b.t <= 0) { rest(1); b.n = 0; } break;
      }
      const l = hyp(b.x - A.x, b.z - A.z), R = A.r - 1.4; if (l > R) { b.x = A.x + (b.x - A.x) / l * R; b.z = A.z + (b.z - A.z) / l * R; } if (!['haze', 'dive'].includes(b.st)) { const u = hyp(P.x - b.x, P.z - b.z), r = 1.7; if (u < r && u > .01) { P.x = b.x + (P.x - b.x) / u * r; P.z = b.z + (P.z - b.z) / u * r; } }
    }
    b.y = H(A.x, A.z); draw(b, dt, lift, wob, flap, bow);
    line.visible = naka.visible = hz; if (hz) { const n = npc.saza2, ny = H(n.x, n.z) + .35, py = P.y + .35; line.put(0, n.x, ny, n.z, P.x, py, P.z); const x = (n.x + P.x) / 2, z = (n.z + P.z) / 2; naka.position.set(x, H(x, z) + .3, z); naka.scale.setScalar(1.35); naka.ring.material.color.set(b.good ? '#1f9a5a' : '#d5301f'); naka.fill.scale.setScalar(Math.max(.01, b.hold / .95)); }
  }
  function draw(b, dt, lift, wob, flap, bow) {   // ゆらぐほど、体の節がばらばらにずれて見える
    const time = W.uniforms.uTime.value, g = kago.group; g.visible = true; b.lift += (lift - b.lift) * Math.min(1, dt * (b.st === 'dive' ? 30 : 5)); b.wob += (wob - b.wob) * Math.min(1, dt * 5); b.bow = (b.bow || 0) + (bow - (b.bow || 0)) * Math.min(1, dt * 8); b.fl = (b.fl || 0) + dt * (4 + flap * 9); g.position.set(b.x, b.y + b.lift - .9 + Math.sin(time * 2) * .08, b.z); g.rotation.y = b.yaw; g.scale.setScalar(b.hitT > 0 ? 1.04 : 1); kago.body.rotation.x = b.bow;
    kago.seg.forEach((p, i) => { p.position.x = p.base.x + Math.sin(time * 7 + i * 1.3) * .42 * b.wob; p.position.y = p.base.y + Math.sin(time * 5 + i * .9) * .16 * b.wob; p.scale.x = 1 + Math.sin(time * 9 + i * 2) * .22 * b.wob; }); kago.wings.forEach((w, i) => { w.rotation.z = w.side * (-.12 - Math.abs(Math.sin(b.fl + w.k * .5)) * (.2 + flap * .16)); w.rotation.y = w.side * (w.k ? .5 : .25); w.children[0].material.opacity = .62 - b.wob * .3; w.position.x = w.side * .3 + Math.sin(time * 8 + i) * .3 * b.wob; }); kago.core.visible = b.st === 'open'; kago.core.rotation.y = time * 4;
  }
  function endBoss() { one.endBoss(); if (!made) return; clearFx(); G.clearTele(null); ally.goal = null; kago.group.visible = false; }

  // ---- 場面 ----
  const stand = (x, z, y) => { P.x = x; P.z = z; P.yaw = y; P.y = H(x, z); }, cam = (a, b, snap = true) => G.setCut(...a, ...b, snap);
  function shot(c) {   // 顔の正面を、人や岩にさえぎられない向きから写す
    const L = G.tall ? 4.3 : 3.4, y = H(c.x, c.z), all = [...USE.map(k => npc[k]).filter(n => !n.hide && n !== c), ...(c === P ? [] : [P])].map(n => [n.x, n.z, .62]), near = W.colliders.filter(o => hyp(o.x - c.x, o.z - c.z) < 7).map(o => [o.x, o.z, o.r]); let best = 1e9, Z = 0;
    for (let i = -9; i <= 9; i++) { const o = i * .13, a = c.yaw + o, X = Math.sin(a), Y = Math.cos(a); let s = Math.abs(Math.abs(o) - .4); for (const [x, z, r] of [...all, ...near]) { const t = clamp((x - c.x) * X + (z - c.z) * Y, 0, L + .4), d = hyp(x - c.x - X * t, z - c.z - Y * t); if (t > .3 && d < r) s += (r - d) * 9 * (t / L + .3); } s += Math.max(0, H(c.x + X * L, c.z + Y * L) - y - .9) * 3; if (s < best) { best = s; Z = a; } }
    cam([c.x + Math.sin(Z) * L, y + 1.95, c.z + Math.cos(Z) * L], [c.x, y + (G.tall ? 1 : 1.2), c.z]);
  }
  const face = k => shot(npc[k]), self = () => shot(P), look = (n, x, z) => { const c = npc[n]; c.yaw = c.vy = c.base = Math.atan2(x - c.x, z - c.z); };
  async function talk(lines) { let last = ''; for (const [who, t] of lines) { const k = who === 'me' ? last : who === 'pol2' ? pole2.visible ? 'pole' : 'hero' : who; if (k !== last) { last = k; if (k === 'hero') self(); else if (k === 'pole') faceP(); else if (npc[k] && !npc[k].hide) face(k); } await say([[who, t]]); } }   // 話す人の顔へ、順にカメラを向ける
  const faceP = () => { const q = pole2.position, L = G.tall ? 4.6 : 3.7, a = Math.atan2(P.x - q.x, P.z - q.z) + .9; cam([q.x + Math.sin(a) * L, q.y + 2, q.z + Math.cos(a) * L], [q.x, q.y + 1.5, q.z]); };
  const group = (k, l) => { const p = Q[k]; for (const [n, x, z] of l) { if (n === 'me') stand(p.x + x, p.z + z, Math.atan2(-x, -z)); else at(n, p.x + x, p.z + z, Math.atan2(-x, -z)); } }, around = (k, a, r = 6, h = 2.9) => { const p = Q[k], y = H(p.x, p.z), R = G.tall ? r * 1.35 : r; cam([p.x + Math.sin(a) * R, y + h * (G.tall ? 1.25 : 1), p.z + Math.cos(a) * R], [p.x, y + .9, p.z]); };
  const poleAt = (x, z, y = 0) => { G.pole.visible = false; pole2.visible = true; pole2.rotation.set(0, y, 0); pole2.scale.setScalar(.92); pole2.position.set(x, H(x, z) + .5, z); }, poleBack = () => { pole2.visible = false; G.pole.visible = true; };
  async function start(recap = false) { const S = G.S; await fade(true); S.zero2 = fresh(); await say(T.start); stand(Q.kuchi.x - 1.2, Q.kuchi.z + 1.2, 2.4); await wait(30); G.view.yaw = 0; G.enterArea('kawasuji'); await open(); }
  async function open() {
    ally.on = false; group('kuchi', [['me', -1.1, 1.3], ['saza2', 1.2, 1.2]]); const p = Q.kuchi, y = H(p.x, p.z); cam([p.x + 5, y + 7, p.z + 13], [p.x + 2, y + 1.5, p.z - 16]); await fade(false); await banner('第五部　動くゼロ', '第二章　動かない石', 3200); await talk(T.l1); around('kuchi', .3, 5.4); await say(T.rule); G.S.zero2.met.push('open'); await fade(true); stand(p.x - .4, p.z - 1.6, Math.PI); G.view.yaw = 0; place(); G.cutTo(null); await fade(false); toast('千杭へ歩き、二つの石のまん中をさがそう');
  }
  // 三脚をすえて、後ろと前を読む
  const see = () => G.act(async () => {
    const S = G.S.zero2, l = leg(), q = bal(), a = Q[l.a], b = Q[l.b]; if (!q.near) return void await say([['pol2', T.far2]]); if (Math.abs(q.d) > OK) { S.miss++; self(); await say([['pol2', T.far[q.d < 0 ? 0 : 1]]]); return; }
    G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - P.x, f.z - P.z) < 15) G.settle(f, true); }); if (step() === 'k3' && !S.boss) return void await meet(); S.gap.push(Math.round(Math.abs(q.d) / PACE)); await read(l, a, b); await after[S.step]();
  });
  async function read(l, a, b, quick) {
    const S = G.S.zero2, yaw = Math.atan2(a.x - P.x, a.z - P.z); await fade(true); ally.on = false; tool.visible = true; tool.position.set(P.x + Math.sin(yaw) * .7, H(P.x + Math.sin(yaw) * .7, P.z + Math.cos(yaw) * .7), P.z + Math.cos(yaw) * .7); tool.rotation.y = yaw; P.yaw = yaw; beams.forEach(m => m.visible = false);
    const aim = async (p, words, v, tag) => { const w = Math.atan2(P.x - p.x, P.z - p.z); poleAt(p.x + Math.sin(w) * .32, p.z + Math.cos(w) * .32, w); at('saza2', p.x + Math.cos(w) * .75, p.z - Math.sin(w) * .75, w); const y = H(p.x, p.z), L = G.tall ? 6.4 : 5.2, h = w + .55; cam([p.x + Math.sin(h) * L, y + 2.3, p.z + Math.cos(h) * L], [p.x, y + (G.tall ? .9 : 1.25), p.z]); await fade(false); const m = npc.saza2.h; m.armBusy = true; run(2.4, k => { m.armR.rotation.x = -2.8; m.armR.rotation.z = Math.sin(k * 22) * .35; }, () => { m.armBusy = false; }); await say(words); const L2 = G.tall ? 3.6 : 2.7; cam([P.x - Math.sin(w + Math.PI) * L2 + Math.cos(w) * 1.1, P.y + 2.1, P.z - Math.cos(w + Math.PI) * L2 - Math.sin(w) * 1.1], [P.x + (p.x - P.x) * .4, P.y + (G.tall ? .3 : .9), P.z + (p.z - P.z) * .4]); P.yaw = w + Math.PI; tool.rotation.y = P.yaw; G.mode = 'survey'; const mm = await startKage(p.name, [v], [tag]); G.mode = 'talk'; S.err.push(mm); };
    await aim(a, quick || S.step !== 'l1' ? T.set2 : T.set, l.bs, '後ろの石'); await fade(true); await aim(b, T.fore, l.fs, '前の石'); sfx('settle'); G.gain(90); tool.visible = false;
  }
  const cm = (name, v) => banner(name, `十二年前より　＋${v}cm`, 3000), both = (name, u, d) => banner(name, `往き ${u}　還り ${d}`, 3000);
  const arrive = async (k, l, a) => { await fade(true); poleBack(); group(k, l); around(k, a); await fade(false); };
  const depart = async (k, msg) => { await fade(true); poleBack(); G.cutTo(null); const p = Q[k], n = leg(), f = n ? Q[n.kind === 'hold' && !G.S.zero2.half ? n.a : n.b] : TAKIBI, w = Math.atan2(f.x - p.x, f.z - p.z); stand(p.x + Math.sin(w) * 1.7, p.z + Math.cos(w) * 1.7, w); G.view.yaw = w + Math.PI; place(); await fade(false); if (msg) toast(msg); };
  const heal = () => { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); };
  const after = {
    async l1() { await arrive('sen', [['me', -1.3, 1.2], ['saza2', 1, 1.5], ['koma2', .5, -1.7]], -.9); await cm('千杭の標', 6); await talk(T.sen); await talk(T.promise[G.S.promise] || T.promise.haba); G.S.zero2.step = 'l2'; heal(); await depart('sen', '次は谷の石。橋の下の、谷の底へ'); },
    async l2() { await arrive('tani', [['me', -.6, 1.7], ['saza2', -1.8, .2], ['tobi2', .5, -1.6]], -.6); await cm('谷の石', 6); await talk(T.tani); { const p = Q.tani, y = H(p.x, p.z); cam([p.x - 3.5, y + 1.4, p.z + 9], [xk(BRIDGE_Z), y + 9, BRIDGE_Z]); } await say(T.bridge[G.S.ending === 'cut' ? 'cut' : G.S.bridge] || T.bridge.arch); G.S.zero2.step = 'l3'; await talk(T.l3); heal(); await depart('tani', '谷の石に、ポルを立てよう'); },
    async l3() { await talk(T.l3c); G.S.zero2.step = 'l4'; G.S.zero2.half = 0; await depart('iwa', '大岩から、堰の岩へ'); },
    async l4() {
      const D = W.dark; await fade(true); poleBack(); D.dusk = .8; group('seki', [['me', -1.5, 1.1], ['saza2', -.2, 1.9], ['mio2', -1.7, -.9]]); around('seki', -.7, 6.4); await fade(false); await cm('堰の岩', 11); await talk(T.seki.slice(0, 3)); await talk(T.share[G.S.share] || T.share.ento); await talk(T.seki.slice(3)); { const p = Q.seki, y = H(p.x, p.z); cam([p.x - 7.5, y + 3.4, p.z + 9], [p.x - 9, y - .6, p.z + 2]); } await say(T.seki2.slice(0, 1)); await talk(T.seki2.slice(1)); await fade(true); D.dusk = .35; around('seki', -.4, 5.8); await wait(ui.fast ? 1 : 500); await fade(false); await talk(T.asa); G.S.zero2.step = 'k4'; heal(); await depart('seki', '帰りも、同じ道を測る。まず大岩へ');
    },
    async k4() { await arrive('iwa', [['me', -1.3, 1.1], ['saza2', -.9, -1.3]], -1.2); await both('堰から大岩', '3.340m', '3.340m'); await talk(T.k4); G.S.zero2.step = 'k3'; heal(); await depart('iwa', '大岩と谷の石の、まん中へ'); },
    async k3() { await arrive('tani', [['me', -.7, 1.7], ['saza2', -1.9, .1]], -.7); const p = Q.tani; poleAt(p.x + .1, p.z + .1, -.7); await both('大岩から谷の石', '2.330m', '2.280m'); await talk(T.k3); G.S.zero2.step = 'yoru'; await depart('tani', '谷のたき火へ行こう'); },
  };
  // ハルがポルを立て、サザがのぞく
  const hold = () => G.act(async () => {
    const S = G.S.zero2, l = leg(), i = S.half, p = Q[i ? l.b : l.a], m = mid(l), w = Math.atan2(m.x - p.x, m.z - p.z); G.foes.forEach(f => { if (f.st !== 'dead' && (hyp(f.x - p.x, f.z - p.z) < 12 || hyp(f.x - m.x, f.z - m.z) < 10)) G.settle(f, true); }); if (S.step === 'k2' && !i) await talk(T.k2); await fade(true); ally.on = false; beams.forEach(b => b.visible = false); tool.visible = true; tool.position.set(m.x, H(m.x, m.z), m.z); tool.rotation.y = w + Math.PI; at('saza2', m.x + Math.sin(w) * .85, m.z + Math.cos(w) * .85, w + Math.PI); poleAt(p.x, p.z, w); stand(p.x - Math.cos(w) * .75, p.z + Math.sin(w) * .75, w); const y = H(p.x, p.z), L = G.tall ? 5.6 : 4.4, h = w + .7; const me = () => cam([p.x + Math.sin(h) * L, y + 2.2, p.z + Math.cos(h) * L], [p.x, y + (G.tall ? .8 : 1.2), p.z]); me(); await fade(false);
    if (S.step === 'l3' && !i) await say(T.hold1); G.mode = 'survey'; const mm = await startLevel('ポルをまっすぐに'); G.mode = 'talk'; S.err.push(mm);
    const saza = close => { const n = npc.saza2, u = H(n.x, n.z), a = w + Math.PI + (close ? .75 : 1.0), R = (G.tall ? 1.3 : 1) * (close ? 3.2 : 5); cam([n.x + Math.sin(a) * R, u + 1.9, n.z + Math.cos(a) * R], [n.x + Math.sin(w + Math.PI) * .3, u + (G.tall ? 1 : 1.2), n.z + Math.cos(w + Math.PI) * .3]); }; const key = S.step + 'ab'[i];
    saza(false); const t = T[key]; if (key === 'l3a') { const h5 = npc.saza2.h; await say(t.slice(0, 2)); saza(true); h5.armBusy = true; run(3.2, k => { h5.armR.rotation.x = k < .3 ? -2.2 * k / .3 : k < .5 ? -2.2 + 2.2 * (k - .3) / .2 : k < .75 ? -2.4 : -2.4 * (1 - k) * 4; }, () => { h5.armBusy = false; }); await say(t.slice(2, 4)); me(); await say(t.slice(4)); } else if (key === 'k2a' || key === 'k1b') { saza(true); await say(t.slice(0, 2)); if (key === 'k2a') me(); await say(t.slice(2, 4)); saza(true); await fast(1100); await say(t.slice(4)); } else { await say(t.slice(0, 1)); if (key === 'l3b') { saza(true); await say(t.slice(1, 2)); me(); await say(t.slice(2, 3)); saza(true); await say(t.slice(3)); } else { saza(true); await say(t.slice(1)); } }
    sfx('settle'); G.gain(60);
    if (!i) { S.half = 1; await fade(true); poleBack(); G.cutTo(null); stand(p.x + Math.sin(w) * 1.6, p.z + Math.cos(w) * 1.6, w); G.view.yaw = w + Math.PI; place(); await fade(false); toast(`${Q[l.b].name}へ行き、ポルを立てよう`); return; }
    S.half = 0; if (S.step === 'l3') return void await after.l3(); await arrive(l.b, [['me', -1.2, 1.3], ['saza2', 1.1, 1.3]], -.4); if (S.step === 'k2') { await both('谷の石から千杭', '3.530m', '3.530m'); await talk(T.k2c); S.step = 'k1'; await depart('sen', '千杭の標に、もう一度ポルを立てよう'); return; }
    await both('千杭から川口', '2.370m', '2.370m'); await talk(T.k1c); await cm('千杭、谷、堰', 6); await talk(T.mieru.slice(0, 4)); { const q = Q.kuchi, u = H(q.x, q.z); cam([q.x + 1.4, u + 2.7, q.z - 6.5], [q.x - 1, u + 1.4, q.z + 8]); } await say(T.mieru.slice(4, 5)); await talk(T.mieru.slice(5)); await last();
  });
  const meet = async () => {   // 川原のゆらぎが、主になる
    const S = G.S; tool.visible = false; self(); await say(T.kage.slice(0, 1)); await fade(true); G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - A.x, f.z - A.z) < 22) G.settle(f, true); }); stand(A.x + 3.4, A.z + 7.6, Math.PI + .35); startBoss(); const b = G.boss; b.z = A.z - 1.5; b.wob = 1; stepBoss(b, .01); npc.saza2.x = ally.goal[0]; npc.saza2.z = ally.goal[1]; npc.saza2.yaw = Math.atan2(b.x - npc.saza2.x, b.z - npc.saza2.z); G.view.yaw = .4; cam(G.tall ? [A.x + 5, b.y + 3.6, A.z + 10] : [A.x + 5.2, b.y + 2.8, A.z + 7.4], [A.x, b.y + (G.tall ? 2.2 : 2.6), A.z - 1.4]); await fade(false); sfx('slam'); G.shake(.5); G.burst(A.x, b.y + .3, A.z - 1.5, '#ffe6b0', 44, 8, 7); await say(S.tips.kagero ? T.kage.slice(-1) : T.kage.slice(1)); S.tips.kagero = 1; heal(); b.t = 1.4; G.bossBar(true); audio.battle = true; await banner('ゆらぎの主 カゲロウ', '二人で同じ遠さからはさみ、本当の場所を決める', 2000); G.cutTo(null);
  };
  function winBoss() {
    const b = G.boss; if (b.kind !== 'kagero') return one.winBoss(); const x = b.x, z = b.z, y = b.y; G.burst(x, y + 2.6, z, '#fff1cd', 60, 9, 8); const yaw = b.yaw; G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); const S = G.S.zero2; S.boss = true; sfx('settle'); G.gain(340);
    return G.act(async () => {
      kago.group.visible = true; kago.core.visible = false; const w = Math.atan2(P.x - x, P.z - z), R = G.tall ? 9 : 7; cam([x + Math.sin(w + .5) * R, y + 3.2, z + Math.cos(w + .5) * R], [x, y + 2.4, z]); await anim(2, k => { const e = ease(k); kago.group.position.set(x, y + e * 5.5, z); kago.group.rotation.y = yaw + e * 1.2; kago.group.scale.setScalar(Math.max(.01, 1 - e * .96)); kago.wings.forEach(m => { m.rotation.z = m.side * -.3 * Math.abs(Math.sin(k * 40)); }); }); G.burst(x, y + 6, z, '#fff1cd', 40, 5, 4); kago.group.visible = false; kago.group.scale.setScalar(1);
      const m = mid(LEGS.k3); stand(m.x, m.z, 0); at('saza2', m.x + 1.2, m.z + .4, -1.2); await talk(T.won); S.gap.push(0); await read(LEGS.k3, Q.iwa, Q.tani, true); await after.k3();
    });
  }
  const yoru = () => G.act(async () => {   // 谷のたき火。サザの打ち明け話
    const S = G.S.zero2, D = W.dark, F = TAKIBI, y = H(F.x, F.z), seat = G.tall ? 1.25 : 1; await fade(true); D.night = 1; D.moon = 1; for (const k of USE) npc[k].hide = true; ally.on = false; beams.forEach(b => b.visible = false); stand(F.x - 1.5, F.z + .5, 1.9); at('saza2', F.x + .75, F.z + 1.35, -2.6); at('tobi2', F.x - .6, F.z - 1.7, .4); poleAt(F.x + .5, F.z - 1.35, -.5); pole2.rotation.set(-.1, -.5, .12);
    const all = () => cam([F.x - 3.6 * seat, y + 2.6 * seat, F.z + 5.4 * seat], [F.x, y + .9, F.z]), low = () => cam([F.x - 2.9 * seat, y + 1.5, F.z + 2.9 * seat], [F.x + .5, y + .95, F.z]), sz = () => cam([F.x - 1.25 * seat, y + 1.75, F.z - .75 * seat], [F.x + .75, y + (G.tall ? 1 : 1.15), F.z + 1.35]), po = () => cam([F.x - .25, y + 1.95, F.z + 1.35 * seat], [F.x + .5, y + (G.tall ? 1.6 : 1.85), F.z - 1.3]);
    all(); await fade(false); await say(T.yoru.slice(0, 2)); await fade(true); npc.tobi2.hide = true; low(); await fade(false); await say(T.yoru.slice(2, 3)); po(); await say(T.yoru.slice(3, 4)); sz(); await say(T.yoru.slice(4)); const a = await ask(T.yoruA, T.yoruQ); if (a === 'miru') { stand(F.x - .55, F.z - 1.5, 1.4); po(); } else if (a === 'atsui') self(); else low(); const r = T.yoruR[a]; await say(r.slice(0, 1)); if (a !== 'miru') sz(); await say(r.slice(1)); stand(F.x - 1.5, F.z + .5, 1.9);
    sz(); await say(T.kokuhaku.slice(0, 5)); low(); await say(T.kokuhaku.slice(5, 6)); po(); await say(T.kokuhaku.slice(6, 7)); sz(); await say(T.kokuhaku.slice(7, 8)); po(); await say(T.kokuhaku.slice(8)); sz(); await say(T.kokuhaku2.slice(0, 5)); po(); await say(T.kokuhaku2.slice(5, 6)); sz(); await say(T.kokuhaku2.slice(6, 7)); po(); await say(T.kokuhaku2.slice(7)); low(); await say(T.yomezu.slice(0, 2)); sz(); await say(T.yomezu.slice(2, 3)); po(); await say(T.yomezu.slice(3, 4)); sz(); await say(T.yomezu.slice(4, 6)); sfx('good'); all(); await say(T.yomezu.slice(6)); await fade(true); D.night = D.moon = 0; S.step = 'k2'; S.half = 0; heal(); poleBack(); stand(Q.tani.x - .8, Q.tani.z + 1.8, 2.6); G.view.yaw = 0; place(); G.cutTo(null); await fade(false); toast('谷の石に、ポルを立てよう');
  });
  async function last() {   // 夕方の川口。八年前の一行
    const S = G.S.zero2, p = Q.kuchi, y = H(p.x, p.z); await fade(true); poleBack(); W.dark.dusk = .8; tool.visible = false; group('kuchi', [['me', -1.5, .7], ['saza2', -.3, 1.7], ['nami2', 1.6, 1.1], ['yodo2', 1.9, -.6], ['hama2', .5, -1.9]]); const wide_ = () => cam([p.x - 4.6 * (G.tall ? 1.35 : 1), y + 3.2, p.z - 3.6 * (G.tall ? 1.35 : 1)], [p.x + .3, y + 1, p.z + .2]); wide_(); await fade(false); await say(T.last.slice(0, 1)); await talk(T.last.slice(1, 7)); wide_(); await say(T.last.slice(7, 8)); await talk(T.last.slice(8)); await talk(T.cho);
    self(); const r = await ask(Object.entries(LINE).map(([k, v]) => [k, v.name, v.note]), T.choQ); S.line = r; S.step = 'done'; sfx('settle'); await talk(T.choR[r]); await banner(LINE[r].name, LINE[r].gift, 3000); G.S.hp = G.maxHp(); await talk(T.last2.slice(0, 3)); face('saza2'); await say(T.last2.slice(3, 4)); sfx('good'); await say(T.last2.slice(4, 6)); audio.roar = .3; cam([p.x + 2.5, y + 3, p.z - 7.5], [p.x - 1, y + 2.6, p.z + 10]); await say(T.last2.slice(6, 7)); await talk(T.last2.slice(7)); audio.roar = 0;
    const avg = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0; await G.finish(T.epilogue.map(t => t.replaceAll('{n}', G.S.name)), T.extra, '第五部 第二章 おわり', RESULT({ mm: Math.max(1, Math.round(avg(S.err))), gap: avg(S.gap).toFixed(1), miss: S.miss, fail: S.fail, line: S.line, lv: G.S.lv })); stand(p.x - .8, p.z + 3, 0); G.placeAll(); G.cutTo(null);
  }

  const home = () => { const s = step(), k = { l1: 'kuchi', l2: 'sen', l3: 'tani', l4: 'iwa', k4: 'seki', k3: 'iwa', yoru: 'tani', k2: 'tani', k1: 'sen', done: 'kuchi' }[s], p = Q[k]; return [p.x - .8, p.z + 1.9]; }, goto = async () => { const [x, z] = home(); await G.travel('kawasuji', x, z, Math.PI); };
  const open1 = () => G.S.stage >= 18 && G.S.zero1?.step === 'done', rest = () => { if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { heal(); toast('ひと休みした。体力が戻り、むすびをもらった'); sfx('ok'); } };
  const enterRiver = async () => { if (G.S.zero2) await goto(); else await start(); };

  return { ...one,
    CAST: [...one.CAST, ...OWN], surf, pathX, FIRE5: TAKIBI, POWER, makeFoe, stepFoe, stepBoss, winBoss, endBoss, clearFx, floor, move, calm, enter, place, stepAlly, wade, get lights() { return one.lights; }, get stones() { return Q; }, LEGS, bal, step2: step, start2: r => G.act(() => start(r)), mid, kage: { get list() { return netsu; }, get waves() { return kaze; } }, A6: A,
    here: () => here() || one.here(), spawns: () => here() ? calm() ? [] : SPAWN15 : one.spawns(), respawn: b => here() ? b ? [Q.iwa.x - .5, Q.iwa.z + 2] : home() : one.respawn(b), hud: hosu,
    zones: () => here() ? [] : one.zones(), onStage: (x, z) => !here() && one.onStage(x, z),
    update(dt) {
      one.update(dt); for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { anims.splice(anims.indexOf(a), 1); a.end?.(); } } if (!here()) return; const time = W.uniforms.uTime.value, S = st(), s = S.step, live = G.mode === 'play', D = W.dark; haze.material.uniforms.t.value = time; haze.visible = !D.night && D.dusk < .5; haze.material.uniforms.k.value += ((s === 'k3' || s === 'l3' || G.boss ? 1.25 : past('yoru') ? .55 : .9) - haze.material.uniforms.k.value) * Math.min(1, dt); audio.brook = clamp(.5 - Math.abs(P.x - xk(P.z)) * .025, .08, .5) + (P.z < -52 ? .25 : 0); const lit = D.night ? 1 : .0; fire.flame.visible = s === 'yoru' || lit > 0; fire.halo.visible = lit > 0; fire.flame.scale.set(1, 1 + Math.sin(time * 9) * .12, 1); fire.halo.scale.setScalar(3.4 + Math.sin(time * 7) * .25); beams.forEach((b, i) => { b.material.opacity = G.boss || !live ? 0 : (.26 + Math.sin(time * 2.5 + i) * .1) * clamp((hyp(b.position.x - P.x, b.position.z - P.z) - 1.5) / 4, 0, 1); }); stepFx(dt); if (!G.S.zero2 || !live || G.boss) return;
      if (s === 'l1' && !S.met.includes('open')) return void G.act(open); if (s === 'yoru' && hyp(P.x - TAKIBI.x, P.z - TAKIBI.z) < 3.4) return void yoru();
    },
    near(add, D) {
      if (W.area === 'valley' && open1()) { add(D(W.FIRE.x, W.FIRE.z), 2.4, '野帳の、新しい頁をひらく', () => G.act(async () => { const r = await ask(T.bookQ); if (r === 'kawa') await enterRiver(); else if (r === 'umi') { const S = G.S.zero1; await G.travel('shiome', ...one.respawn(false), 0); } })); return; }
      one.near(add, D); if (!here() || G.boss) return; const S = st(), l = leg(); for (const k of USE) if (!npc[k].hide && !(k === 'saza2' && ally.on)) add(D(npc[k].x, npc[k].z), 2.2, '話す', () => G.talkTo(k));
      if (l?.kind === 'see') { const q = bal(); if (q.near && Math.abs(q.d) < 8) add(2.1, 2.2, 'ここにすえる', see); } else if (l) { const p = Q[S.half ? l.b : l.a]; add(D(p.x, p.z), 2.6, 'ポルを立てる', hold); }
      if (D(Q.kuchi.x, Q.kuchi.z) < 2.6 && !(l?.kind === 'hold' && S.half && l.b === 'kuchi')) add(D(Q.kuchi.x, Q.kuchi.z), 2.6, '野帳をめくる', () => G.act(async () => { const r = await ask(T.back); if (r === 'umi') await G.travel('shiome', ...one.respawn(false), 0); if (r === 'tani') { await G.travel('valley', W.FIRE.x + 1.6, W.FIRE.z + 1.8, Math.PI); toast('昔の頁へ戻った'); } }));
      if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { for (const p of [WELL_K, YASUMI]) add(D(p.x, p.z), 2.2, '井戸で休む', rest); if (S.step !== 'yoru') add(D(TAKIBI.x, TAKIBI.z), 2.2, 'ひと休みする', rest); }
    },
    async talk(k) {
      if (W.area === 'shiome' && k === 'saza2' && open1()) { const Z = G.S.zero2; await one.talk(k); const r = await ask([['go', Z ? T.again : T.go], ['no', T.stay]]); if (r === 'go') await enterRiver(); return true; }
      if (!here()) return one.talk(k); if (!USE.includes(k)) return false; const S = G.S.zero2, s = S.step; G.lookAtNpc(npc[k]); if (k === 'saza2' && s !== 'done') await say(T.saza[s]); else await say(s === 'done' ? T.after[k] : k === 'koma2' ? s === 'l1' ? T.pre[k] : T.mid[k] : k === 'tobi2' ? ['l1', 'l2'].includes(s) ? T.pre[k] : T.mid[k] : past('k4') ? T.mid[k] || T.pre[k] : T.pre[k]); return true;
    },
    goal() {
      if (W.area === 'valley' && open1()) return G.S.zero2?.step === 'done' ? null : [G.S.zero2 ? '川すじの頁へ(たき火)' : '第五部 第二章　川すじの頁へ(たき火)', W.FIRE.x, W.FIRE.z]; if (W.area === 'shiome' && open1() && G.S.zero2?.step !== 'done') return ['サザと話して、川をさかのぼる', npc.saza2.x, npc.saza2.z]; if (!here()) return one.goal();
      const b = G.boss, S = st(), s = S.step, l = leg(); if (b) return [b.st === 'open' ? 'カゲロウを打つ' : b.st === 'haze' ? 'サザの反対がわから、主をはさむ' : '風と熱をかわす', ...(b.st === 'haze' ? [2 * b.cx - npc.saza2.x, 2 * b.cz - npc.saza2.z] : [b.x, b.z])]; if (s === 'yoru') return ['谷のたき火で休む', TAKIBI.x, TAKIBI.z]; if (s === 'done') return ['第五部 第二章 おわり。自由に歩ける', null]; if (l.kind === 'hold') { const p = Q[S.half ? l.b : l.a]; return [`${p.name}に、ポルを立てる`, p.x, p.z]; } const m = mid(l), q = bal(); return [q.near && Math.abs(q.d) <= OK ? 'ここに三脚をすえる' : `${Q[l.a].name}と${Q[l.b].name}の、まん中へ`, m.x, m.z];
    },
    pins: () => !here() ? one.pins() : Object.entries(Q).map(([k, p]) => ({ x: p.x, z: p.z, name: p.name, done: { kuchi: true, sen: past('l2'), tani: past('l3'), iwa: past('l4'), seki: past('k4') }[k], note: { sen: past('l2') && '＋6cm', tani: past('l3') && '＋6cm', seki: past('k1') && step() === 'done' ? '＋6cm' : past('k4') && '＋11cm？' }[k] || '' })),
    notes: () => { const S = G.S.zero2; if (!S) return one.notes(); const u = [['川口から千杭', '2.370m', 'l2', 'done', '2.370m'], ['千杭から谷', '3.530m', 'l3', 'k1', '3.530m'], ['谷から大岩', '2.330m', 'l4', 'yoru', '2.280m'], ['大岩から堰', '3.340m', 'k4', 'k3', '3.340m']]; return [['動かない石(往き / 還り)', [...u.map(([n, a, p, q, b]) => [n, `${past(p) ? a : 'まだ'} / ${past(q) ? b : 'まだ'}`]), ['十二年前とくらべて', step() === 'done' ? '千杭も谷も堰も ＋6cm。町が沈んだ' : past('k4') ? '千杭と谷は ＋6cm、堰は ＋11cm' : past('l3') ? '千杭と谷は ＋6cm' : past('l2') ? '千杭は ＋6cm' : 'まだ'], ...(S.line ? [['八年前の一行', LINE[S.line].name]] : [])]], ...one.notes()]; },
  };
}
