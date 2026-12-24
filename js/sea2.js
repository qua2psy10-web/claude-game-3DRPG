// 第二部「海のゼロ」第二章の進行。第一章(one)の上に重ね、第二章の間だけ振る舞いを差し替える。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M6 from './models6.js';
import { makeRain } from './models4.js';
import { PORT, DECK, BX, tide, LOWT, HIGHT, LEVEE, FOGC as B, line, inner } from './port.js';
import { ZT, ZI } from './story5.js';
import { Z, TELL, SPOTS } from './story6.js';
import { audio, sfx } from './audio.js';
import { $, ui, say, ask, toast, banner, fade, wait, startMark } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = W.lerp;
const TOP0 = ZT + 4, TOP1 = ZT + 4.5, PEAK = ZT + 4.46;             // 堤の高さ(町の4.000 → 4.500)と、嵐の夜の水の高さ
const MK = { m1: { x: -29.4, z: 22.4, q: { zero: 'isle', v: 4, show: ['town', 'isle'] } }, m2: { x: -9, z: 19.3, q: { zero: 'town', v: 4.48, show: ['town', 'isle'] } }, m3: { x: 8, z: 21.4, q: { zero: 'isle', v: 4, show: ['town'] } }, m4: { x: 24.4, z: 23.2, q: { zero: 'town', v: 4.48, show: ['isle'] } } }, KEYS = Object.keys(MK);
const LEAK = [{ x: -19, z: 19.7 }, { x: 2.6, z: 20.3 }, { x: 25.6, z: 23.6 }], GAUGE = { x: 35, z: 33.4 }, TIDE = { x: 23.4, z: -43.2 }, YODO = { x: -2, z: 21.6 };
const GROOVE = [[-34.4, -25.2], [-37.5, -23.6], [-40.4, -22.2], [-43.5, -19.4], [-46.4, -16.6]], TRACE = [{ x: -32.6, z: -24.6 }, { x: -40.4, z: -22.2 }, { x: -46.2, z: -16.8 }];
const STONES = [[-6, -19, 1.5], [6, -9, 1.98], [6, -19, 2.5], [-6, -9, 2.98]], SPAWN6 = [['u', -24, 28], ['u', -8, 29], ['u', 19, 31], ['u', 26, 35], ['u', 12, -46], ['u', 17, -49.5], ['u', -1, -47.5]];
const EXTRA = [['vill', -26, 23.4, 2.6], ['vill2', -13, 20.2, 3], ['vill', 4.8, 25.6, 2.6], ['vill2', 21.4, 23.6, 3.4]];

export function sea2(G, one) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'port', { at, set } = one, st = () => G.S.sea2, ready = () => G.S.sea?.step === 'done', on = () => ready() && !!st(), step = () => on() ? st().step : null;
  const ally = { get on() { return here() && on() && !['done'].includes(step()); }, x: 0, z: 0, cd: 4, v: 0, swing: 0 };
  const g2 = new THREE.Group(); set.add(g2); let made = false, sacks = null, futa = null, rain = null, groove = null, water = null, sheets = null, talkT = 0; const stones = [], boards = {}, beams = {}, folk = [], torches = [], finds = [], jets = [];

  // ---- 堤 ----
  const section = (x, side) => side ? 'm4' : x < -25 ? 'm1' : x < -4.5 ? 'm2' : 'm3', raised = k => on() && (st().marks[k] != null);
  function crest(x, z) { const l = line(x, z); if (!l || l.d > 2.2) return null; const top = raised(section(l.x, l.side)) ? TOP1 : TOP0; return top + .02 - Math.max(0, l.d - .62) * 1.25; }
  const stoneOn = () => step() === 'fog';
  function lift(x, z, y) { if (!on()) return y; if (z > 14 && z < 36) { const c = crest(x, z); if (c != null) y = Math.max(y, c); } else if (stoneOn()) for (const [sx, sz, v] of STONES) { const d = hyp(x - sx, z - sz); if (d < 2.9) y = Math.max(y, lerp(ZT + v + .02, y, W.smooth(1.35, 2.9, d))); } return y; }
  function floor(x, z, e) { const y = one.floor(x, z, e); if (e && (e === P ? P.y > 2.9 : e.deck) && one.deckAt(x, z) != null) return y; return lift(x, z, y); }
  const nightOk = (x, z) => inner(x, z) || line(x, z).d < .7 || (W.height(x, z) > 2.55 && z > 18);
  function move(e, nx, nz, r, hero) { const ox = e.x, oz = e.z; one.move(e, nx, nz, r, hero); if (hero && step() === 'storm' && !nightOk(e.x, e.z)) { if (nightOk(e.x, oz)) e.z = oz; else if (nightOk(ox, e.z)) e.x = ox; else { e.x = ox; e.z = oz; } } }

  // ---- 作るのは一度だけ ----
  function init() {
    if (made) return; made = true; const list = [];
    LEVEE.forEach((p, side) => { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], L = hyp(bx - ax, bz - az), n = Math.round(L / .92); for (let j = 0; j < n; j++) { const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n; list.push({ x, z, a: Math.atan2(bx - ax, bz - az) + Math.PI / 2, y0: Math.min(W.height(x, z), W.height(x, z - .9)), sec: section(x, side) }); } } });
    sacks = M6.makeSacks(list, TOP0, 2); g2.add(sacks.group);
    for (const [x, z, v] of STONES) { const s = M6.makeStep(ZT + v - W.height(x, z) + .1, v.toFixed(2)); s.group.position.set(x, W.height(x, z) - .1, z); g2.add(s.group); stones.push(s); }
    for (const k of KEYS) { const m = beams[k] = M.makeMarker(), p = MK[k]; m.position.set(p.x, W.height(p.x, p.z), p.z); g2.add(m); }
    for (const [who, x, z, a] of EXTRA) { const h = M.makeHuman(M.PEOPLE[who]); h.group.position.set(x, W.height(x, z), z); h.group.rotation.y = a; g2.add(h.group); folk.push(h); }
    for (const [x, z] of [[-32, 24.6], [-21, 20.4], [-12, 19.9], [-1.5, 20.6], [9.8, 23.4], [20, 23.4], [28, 27]]) { const t = M6.makeTorch(); t.position.set(x, W.height(x, z), z); g2.add(t); torches.push(t); }
    groove = M6.makeGroove(GROOVE, W.height); g2.add(groove); const rope = M6.makeRope(), pl = M6.makePlumb(); rope.position.set(TRACE[1].x + .3, W.height(TRACE[1].x, TRACE[1].z) + .02, TRACE[1].z); rope.rotation.y = .9; pl.position.set(TRACE[2].x - .7, W.height(TRACE[2].x - .7, TRACE[2].z + .4) - .22, TRACE[2].z + .4); pl.scale.setScalar(1.25); g2.add(rope, pl); finds.push(null, rope, pl);
    rain = makeRain(); rain.visible = false; scene.add(rain);
    sheets = ['blue', 'red'].map(c => { const m = new THREE.Mesh(new THREE.CircleGeometry(B.r + 1.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c === 'blue' ? '#4fa3cf' : '#e0604a', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); m.position.set(B.x, 0, B.z); m.renderOrder = 3; m.visible = false; g2.add(m); return m; });
    for (const l of LEAK) { const j = new THREE.Mesh(new THREE.ConeGeometry(.75, 2, 10, 1, true).translate(0, -1, 0), new THREE.MeshBasicMaterial({ color: '#e8f5f8', transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })), q = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#9fc4d4', transparent: true, opacity: .7, depthWrite: false })), y = W.height(l.x, l.z); j.position.set(l.x, y + 1.05, l.z - .7); j.rotation.x = -.95; q.position.set(l.x, y + .07, l.z + .5); g2.add(j, q); jets.push({ j, q }); }
  }
  function putBoards() { const S = st(); for (const k of KEYS) { const has = S?.marks[k] != null && S.tell; if (has && !boards[k]) { const p = MK[k], b = boards[k] = M6.makeBoard(S.tell, TELL[S.tell].board); b.position.set(p.x, W.height(p.x, p.z), p.z - .35); b.rotation.y = 0; g2.add(b); } if (boards[k] && !has) { g2.remove(boards[k]); delete boards[k]; } } }
  function sync() {
    const S = st(), s = step(); g2.visible = on(); if (!on()) return; putBoards(); for (const k of KEYS) { const go = s === 'mark' && S.marks[k] == null; beams[k].visible = go || S.marks[k] != null; beams[k].beam.visible = go; sacks.up[k].visible = S.marks[k] != null; }
    stones.forEach(o => { o.group.visible = s === 'fog'; o.halo.visible = false; }); folk.forEach(h => h.group.visible = ['tell', 'why', 'choose', 'mark', 'storm'].includes(s)); torches.forEach(t => t.visible = s === 'storm'); groove.visible = s === 'trace' || s === 'done'; finds[1].visible = groove.visible && S.trace < 2; finds[2].visible = groove.visible && S.trace < 3; jets.forEach((o, i) => { o.j.visible = o.q.visible = s === 'storm' && i === S.leaks; });
    one.ctl.dry = s === 'storm'; W.place().guard(s === 'storm');
  }
  function mood() { const s = step(), S = st(), late = s === 'fog' || (s === 'mark' && Object.keys(S.marks).length >= 2); W.dark.night = here() && (s === 'storm' || late) ? 1 : 0; W.dark.dawn = late ? 1 : 0; W.dark.far = s === 'storm' ? 1 : 0; W.dark.mist = s === 'fog' && here() ? 1 : 0; audio.rain = !here() ? audio.rain : s === 'storm' ? 1 : late ? .12 : 0; if (rain) rain.visible = here() && s === 'storm'; if (here()) audio.theme = s === 'storm' ? 3 : 4; }
  const spill = () => { if (!G.foes.some(f => f.kind === 'u')) for (const [k, x, z] of SPAWN6) G.addFoe(k, x, z); };
  const calmAll = () => G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); });

  // ---- 仲間のナミ ----
  function stepAlly(dt) {
    const c = npc.nami, h = c.h, b = G.boss, live = G.mode === 'play', s = step(); let tx = P.x - Math.sin(P.yaw) * 1.7 + Math.cos(P.yaw) * 1.1, tz = P.z - Math.cos(P.yaw) * 1.7 - Math.sin(P.yaw) * 1.1, stop = .7; ally.cd -= dt; ally.swing = Math.max(0, ally.swing - dt); const up = one.high(P) && one.deckAt(P.x, P.z) != null;
    if (b?.st === 'voice' && b.lead && b.age > b.lead) { const q = right(b); tx = q[0] + .75; tz = q[1] + .5; stop = .25; } else if (hyp(P.x - c.x, P.z - c.z) < 2.6) { tx = c.x; tz = c.z; }
    if (hyp(P.x - c.x, P.z - c.z) > 13 && !b) { c.x = P.x - Math.sin(P.yaw) * 1.4; c.z = P.z - Math.cos(P.yaw) * 1.4; c.deck = up; if (up) c.x = clamp(c.x, BX - 1.2, BX + 1.2); }
    const dx = tx - c.x, dz = tz - c.z, d = hyp(dx, dz); let v = 0; if (d > stop && live) { v = Math.min(9, 3.2 + d * 1.6); const k = Math.min(d, v * dt); let nx = c.x + dx / d * k, nz = c.z + dz / d * k; if (up || c.deck) { nx = clamp(nx, BX - 1.3, BX + 1.3); } else for (const l of [W.colliders, one.solids]) for (const o of l) { const ex = nx - o.x, ez = nz - o.z, R = o.r + .32, q = hyp(ex, ez) || .01; if (q < R) { nx = o.x + ex / q * R; nz = o.z + ez / q * R; } } c.x = nx; c.z = nz; c.yaw = Math.atan2(dx, dz); }
    c.deck = one.deckAt(c.x, c.z) != null && (up || (c.y ?? 0) > 2.4) ; const y = c.y = floor(c.x, c.z, c);
    if (live && ally.cd <= 0) { const f = G.foes.filter(f => !['dead', 'idle'].includes(f.st)).map(f => [hyp(f.x - c.x, f.z - c.z), f]).sort((a, b) => a[0] - b[0])[0]; if (f && f[0] < 9) { const t = f[1], n = 12 + G.S.lv * 2; ally.cd = 5; ally.swing = .4; c.yaw = Math.atan2(t.x - c.x, t.z - c.z); t.hp -= n; t.hitT = .15; t.st = 'stun'; t.t = 1.1; G.clearTele(t); G.num(t.x, t.y + 1.7, t.z, n); G.burst(t.x, t.y + 1, t.z, '#d5301f', 12); sfx('hit'); if (t.hp <= 0) G.defeat(t); } }
    if (!live && v === 0) { const a = Math.atan2(P.x - c.x, P.z - c.z); c.yaw += wrap((c.face ?? a) - c.yaw) * Math.min(1, dt * 5); }
    c.vy = c.yaw; h.group.position.set(c.x, y, c.z); h.group.rotation.y = c.yaw; h.walk(dt, clamp(v / 6, 0, 1)); h.armBusy = ally.swing > 0; if (ally.swing > 0) h.armR.rotation.x = -2.6 + (1 - ally.swing / .4) * 2.4;
  }
  const join = (x = P.x + 1.2, z = P.z + 1.1, y) => { const c = npc.nami; c.hide = false; c.ally = true; c.x = x; c.z = z; c.deck = one.high(P) && one.deckAt(x, z) != null; c.y = c.deck ? 3 : 0; if (y != null) c.yaw = c.vy = y; };
  const stand = (x, z, y) => { const c = npc.nami; c.x = x; c.z = z; c.deck = false; c.y = 0; c.yaw = c.vy = c.face = y; };

  // 話す二人の、カメラと反対の側に立つ
  const beside = n => { const a = Math.atan2(P.x - n.x, P.z - n.z), s = a - Math.PI / 2, mx = (P.x + n.x) / 2, mz = (P.z + n.z) / 2; stand(mx + Math.sin(s) * 1.25, mz + Math.cos(s) * 1.25, s + Math.PI); };
  // 島から橋を渡ってくる人の列
  const crowd = on => { if (train) { set.remove(train); train = null; } if (!on) return; train = new THREE.Group(); train.men = []; for (let i = 0; i < 9; i++) { const h = M.makeHuman(M.PEOPLE[i % 2 ? 'vill2' : 'vill']), t = M6.makeTorch(), x = BX + (i % 2 ? .75 : -.75), z = 4 - i * 1.9; h.group.position.set(x, 3, z); t.position.set(x + (i % 2 ? .5 : -.5), 3.1, z + .2); train.add(h.group, t); train.men.push([h, t]); } set.add(train); };

  // ---- 敵: ウツシ ----
  const POWER = { ...one.POWER, u: { hp: 96, exp: 38 } }, makeFoe = k => k === 'u' ? M6.makeUtsu() : one.makeFoe(k);
  function stepFoe(f, dt, d, active, safe) {
    if (f.kind !== 'u') return one.stepFoe(f, dt, d, active, safe); let nx = f.x, nz = f.z, sx = 1, sy = 1; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), face = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }; if (P.y > 2.9 && one.deckAt(P.x, P.z) != null) active = false; f.sw = f.sw ?? 1; let gap = 1;
    switch (f.st) {
      case 'idle': f.yaw += dt * .5 * Math.sin(time * .4 + f.hx); if (hyp(f.x - f.hx, f.z - f.hz) > 2.5) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.5); if (active && d < 10) { f.st = 'chase'; f.t = .9; } break;
      case 'chase': face(6); if (!active || d > 17) { f.st = 'idle'; break; } go(f.yaw, d > 4.6 ? 2.9 : d < 3 ? -1.8 : 0); go(f.yaw + 1.57 * f.sw, 1.1); if (f.t <= 0 && d < 6.5 && G.foes.filter(o => o.st === 'wind' || o.st === 'rush').length < 2) { f.st = 'wind'; f.t = .7; sfx('warn'); } break;
      case 'wind': face(f.t > .2 ? 8 : 0); G.showLane(f, 1.5, 7.5); sy = .82; sx = 1.12; if (f.t <= 0) { f.st = 'rush'; f.t = .5; f.hit = false; G.clearTele(f); sfx('dodge'); } break;
      case 'rush': go(f.yaw, 13); sy = .9; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(15, f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = 2.1; f.sw = -f.sw; } break;
      case 'tired': gap = 0; sy = .9 + Math.sin(time * 14) * .03; if (f.t <= 0) { f.st = 'chase'; f.t = .9; } break;
      case 'stun': gap = .3; if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break;
      default: f.st = 'chase'; f.t = .6;
    }
    f.gap = (f.gap ?? 1) + (gap - (f.gap ?? 1)) * Math.min(1, dt * 7); f.lift = .12 + Math.sin(time * 2.4 + f.hx) * .08; f.m.twin.position.set(f.sw * 1.55 * f.gap, .48 * f.gap, 0); f.m.twin.visible = f.gap > .08; f.m.shade.position.y = .07 - f.lift; return [nx, nz, sx, sy];
  }

  // ---- 主: フタエ ----
  const BHP = 2300, need = b => b.call.v + (b.call.c === 'red' ? .48 : 0), right = b => STONES.find(s => Math.abs(s[2] - need(b)) < .01), CALLS = [['blue', 1.5], ['red', 1.5], ['blue', 2.5], ['red', 2.5]];
  const voice = c => { const v = $('voice'); v.hidden = !c; if (c) { v.className = c.c === 'red' ? 'r' : ''; v.children[0].textContent = c.c === 'red' ? '赤い声(島の高さ)' : '青い声(町の高さ)'; v.children[1].textContent = c.v.toFixed(2); } };
  function startBoss() { if (!futa) { futa = M6.makeFutae(); scene.add(futa.group); } futa.group.visible = true; P.chan = null; G.boss = { kind: 'futa', name: 'フタエ', armored: '霧をすり抜けた', ax: B.x, az: B.z, R: B.r, x: B.x, z: B.z - 3, y: 0, yaw: 0, st: 'stalk', t: 1.4, n: 0, calls: 0, miss: 0, max: BHP, hp: BHP, r: 1.8, hitT: 0, gap: 1, dim: 0 }; }
  function stepBoss(b, dt) {
    if (b.kind !== 'futa') return one.stepBoss(b, dt); const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = b.hp < b.max * .5, d = hyp(P.x - b.x, P.z - b.z), face = r => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * r); }, go = (a, v) => { b.x += Math.sin(a) * v * dt; b.z += Math.cos(a) * v * dt; }; b.hitT = Math.max(0, b.hitT - dt); let gap = 1, y = .7 + Math.sin(time * 1.8) * .2, sy = 1, lim = 4.6, sheet = 0;
    if (live) {
      b.t -= dt; b.age = (b.age || 0) + dt;
      switch (b.st) {
        case 'stalk': face(4); go(b.yaw + 1.57 * (b.n % 2 ? 1 : -1), 2.2); if (d > 6) go(b.yaw, 1.8); if (b.t <= 0) { const k = b.n++ % 3; sfx('warn'); if (k === 0) { b.st = 'drop'; b.t = .8; b.k = hard ? 3 : 2; } else if (k === 1) { b.st = 'aim'; b.t = .9; b.k = hard ? 2 : 1; } else { const c = b.calls < 4 ? CALLS[b.calls] : CALLS[Math.floor(Math.random() * 4)]; b.call = { c: c[0], v: c[1] }; b.calls++; b.st = 'voice'; b.age = 0; b.t = hard ? 4.4 : 5.4; b.lead = b.calls <= 2 ? .5 : hard ? 0 : 2.4; voice(b.call); sfx(c[0] === 'red' ? 'good' : 'ok'); if (b.calls === 2) toast('赤は島の高さ。48cm足した石に乗れ'); else if (b.calls === 1) toast('青は町の高さ。同じ数字の石に乗れ'); } } break;
        case 'drop': face(3); sy = .9; if (b.t <= 0) { const a = Math.random() * 6; one.pool(P.x + P.mx * .3, P.z + P.mz * .3, 1, 15, 1.9); one.pool(P.x + Math.sin(a) * 3.4, P.z + Math.cos(a) * 3.4, 1.15, 15, 1.7); if (--b.k > 0) b.t = .8; else { b.st = 'rest'; b.t = hard ? .9 : 1.3; } } break;
        case 'aim': if (b.t > .3) face(8); G.showLane(b, 3.4, 12); lim = 8.4; if (b.t <= 0) { b.st = 'rush'; b.t = .55; b.hit = false; G.clearTele(b); sfx('dodge'); } break;
        case 'rush': lim = 8.4; go(b.yaw, 17); if (!b.hit && d < 2.3) { b.hit = true; G.hurtHero(17, b.x, b.z); } if (b.t <= 0) { if (--b.k > 0) { b.st = 'aim'; b.t = .65; } else { b.st = 'rest'; b.t = 1; } } break;
        case 'rest': face(2); if (b.t <= 0) { b.st = 'stalk'; b.t = hard ? .6 : 1; } break;
        case 'voice': face(2); gap = 1.7; y += .9; sheet = clamp(b.age / 1.2, 0, 1) * .34; if (b.t <= 0) { const q = right(b), ok = hyp(P.x - q[0], P.z - q[1]) < 2; voice(null); G.shake(.35); sfx('splash'); G.burst(P.x, P.y + .6, P.z, b.call.c === 'red' ? '#e98a78' : '#8cc6e2', 26, 6, 5); if (!ok) { b.miss++; G.hurtHero(24, b.x, b.z); toast(b.call.c === 'red' ? `島の${b.call.v.toFixed(2)}は、町の${need(b).toFixed(2)}だった` : `町の${b.call.v.toFixed(2)}の石は、別の石だった`); } else toast('二つの面が重なった。いまのうちに打て'); b.st = 'open'; b.t = ok ? 7.5 : 2.6; sfx(ok ? 'settle' : 'slam'); } break;
        case 'open': gap = 0; y = -.1; if (b.t <= 0) { b.st = 'stalk'; b.t = 1; sfx('down'); if (hard && !b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('u', B.x + s * 7, B.z + 3); f.st = 'chase'; f.t = 1.4; f.minion = true; } } } break;
      }
      const l = hyp(b.x - B.x, b.z - B.z); if (l > lim) { const k = Math.max(lim, l - dt * 9); b.x = B.x + (b.x - B.x) / l * k; b.z = B.z + (b.z - B.z) / l * k; }
      const dx = P.x - b.x, dz = P.z - b.z, m = hyp(dx, dz) || .01; if (m < 1.7 && b.st !== 'rush' && b.st !== 'voice') { P.x = b.x + dx / m * 1.7; P.z = b.z + dz / m * 1.7; }
    }
    b.gap += (gap - b.gap) * Math.min(1, dt * 6); b.lift = (b.lift ?? y) + (y - (b.lift ?? y)) * Math.min(1, dt * 5); b.y = W.height(b.x, b.z); const k = b.hitT > 0 ? 1.05 : 1; futa.group.position.set(b.x, b.y + b.lift, b.z); futa.group.rotation.y = b.yaw; futa.group.scale.set(k, sy * k, k); futa.blue.position.set(-1.15 * b.gap, 0, 0); futa.red.position.set(1.15 * b.gap, .48 * 1.6 * b.gap, -.35 * b.gap); futa.core.visible = b.st === 'open'; futa.core.rotation.y = time * 4;
    b.dim += (sheet - b.dim) * Math.min(1, dt * 5); sheets.forEach((s, i) => { const mine = b.call && (b.call.c === 'red') === !!i; s.visible = b.dim > .01 && !!mine; if (s.visible) { s.position.y = (i ? ZI : ZT) + b.call.v + .05; s.material.opacity = b.dim; } }); stones.forEach((s, i) => { s.halo.visible = b.st === 'voice' && b.miss > 0 && STONES[i] === right(b); s.halo.scale.setScalar(1 + Math.sin(time * 7) * .07); });
  }
  function endBoss() { voice(null); sheets?.forEach(s => s.visible = false); stones.forEach(s => s.halo.visible = false); if (futa) futa.group.visible = false; one.endBoss(); if (step() === 'fog') one.hold = LOWT; }
  const meet = () => G.act(async () => { const S = G.S; calmAll(); P.x = B.x + 3.6; P.z = B.z + 8.4; P.y = W.height(P.x, P.z); P.yaw = Math.PI + .4; startBoss(); stand(P.x - 1.6, P.z + .4, Math.PI + .2); G.setCut(B.x + 7, 3.4, B.z + 14.5, B.x, 2, B.z - 3, true); sfx('slam'); G.shake(.4); G.burst(B.x, 1, B.z - 3, '#eef3f2', 50, 7, 6); await say(S.tips.futa ? Z.boss.slice(0, 1) : Z.boss); S.tips.futa = 1; S.hp = G.maxHp(); S.food = Math.max(S.food, 3); npc.nami.face = null; G.boss.t = 1.6; G.bossBar(true); audio.battle = true; await banner('二重の霧 フタエ', '青い声は町の高さ、赤い声は島の高さ', 1900); });
  function winBoss() {
    if (G.boss.kind !== 'futa') return one.winBoss(); const b = G.boss; G.burst(b.x, 2, b.z, '#eef3f2', 60, 9, 8); G.S.sea2.miss = b.miss; G.endBoss(); calmAll(); sfx('settle');
    return G.act(async () => { await fast(500); P.x = B.x + 2; P.z = B.z + 4; P.y = W.height(P.x, P.z); stand(P.x - 1.6, P.z + .3, .4); G.setCut(P.x + 2.2, P.y + 2.2, P.z + 4.4, P.x - .8, P.y + 1, P.z); await say(Z.won); npc.nami.face = null; G.gain(220); await storm(); });
  }

  // ---- 話の流れ。どれも act の中から呼ぶ ----
  async function start() {
    await say(Z.start); await fade(true); G.S.sea2 = { step: 'tell', why: [], tell: null, marks: {}, miss: 0, leaks: 0, leakT: 0, trace: 0 }; init(); one.hold = null; one.phase = 4; P.x = .4; P.z = 23.6; P.yaw = Math.PI; P.y = W.height(P.x, P.z); G.view.yaw = 0; G.placeAll(); join(-.9, 24.2, Math.PI); G.setCut(4, G.tall ? 5.4 : 4, G.tall ? 3 : 6, -4, G.tall ? 1 : 1.4, 18, true); await fast(200); await fade(false); await banner('第二章　二つのゼロ', '第二部　海のゼロ', 3200); await say(Z.levee); toast('ヨドと話そう');
  }
  async function tell() { beside(npc.yodo); await say(Z.tell); st().step = 'why'; npc.nami.face = null; spill(); G.placeAll(); toast('川の量水標と、島の潮見柱へ行こう'); }
  async function why(k) {
    const S = st(), q = k === 'town' ? { x: 40.7, z: 32 } : { x: 25.6, z: -40.4 }, sy = W.height(q.x, q.z); beside(npc[k === 'town' ? 'hama' : 'oki']); await say(Z[k].slice(0, 1)); G.setCut(...(k === 'town' ? [q.x - 2.3, 2.7, q.z + 1.7] : [q.x + 1.6, sy + 1.9, q.z + 2.7]), q.x, k === 'town' ? 1.9 : sy + 1.3, q.z); await fast(500); await say(Z[k].slice(1, 2)); G.lookAtNpc(npc[k === 'town' ? 'hama' : 'oki']); await say(Z[k].slice(2)); if (!S.why.includes(k)) S.why.push(k); npc.nami.face = null; G.gain(60); sfx('good');
    if (S.why.length > 1) { S.step = 'choose'; toast('ヨドに知らせに戻ろう'); } else toast(Z.half[k]); G.placeAll();
  }
  async function choose() {
    const S = st(); beside(npc.yodo); await say(Z.choose); const k = await ask(Object.entries(TELL).map(([v, t]) => [v, t.name, t.note]), 'どう伝える'); S.tell = k; G.S.hp = G.maxHp(); sfx('level'); toast(TELL[k].gift); await say([...Z.told[k], ...Z.go]); S.step = 'mark'; npc.nami.face = null; G.placeAll(); toast('堤の四か所に印をつけよう');
  }
  const doMark = k => G.act(async () => {
    const S = st(), p = MK[k], y = W.height(p.x, p.z), n = Object.keys(S.marks).length; P.x = p.x + .8; P.z = p.z + .5; P.y = floor(P.x, P.z, P); P.yaw = Math.PI + .7; stand(p.x - 2.2, p.z + 2.2, Math.atan2(2.2, -2.2)); G.setCut(p.x + 3.4, y + 2.7, p.z + 5.6, p.x - .3, y + 1, p.z - .4); G.pole.removeFromParent(); scene.add(G.pole); G.pole.position.set(p.x, y, p.z); G.pole.rotation.set(0, .4, 0); await say(Z.mark[k]);
    G.mode = 'survey'; const r = await startMark(SPOTS[k], p.q); G.mode = 'talk'; S.marks[k] = r.mm; S.wrong = (S.wrong || 0) + r.miss; G.holdPole(); putBoards(); beams[k].beam.visible = false; const u = sacks.up[k]; u.visible = true; u.count = 0; G.setCut(p.x + (k === 'm4' ? -6 : 6), y + 4.6, p.z + 8, p.x, y + 1, p.z - 2); let c = 0; await new Promise(res => { u.tick = dt => { c += dt / (ui.fast ? .1 : 1.7); u.count = Math.floor(u.full * clamp(c, 0, 1)); if (Math.floor(c * 9) !== Math.floor((c - dt) * 9)) sfx('build'); if (c >= 1) { u.tick = null; res(); } }; }); u.count = u.full;
    sfx('settle'); await banner(SPOTS[k], `土のうを二段積んだ　印の誤差 ${r.mm}mm`, 2200); G.gain(r.mm <= 15 ? 50 : r.mm <= 40 ? 38 : 26); npc.nami.face = null; if (n === 1) { mood(); await say(Z.dusk); }
    if (n < 3) return toast(`あと${3 - n}か所`); calmAll(); W.dark.mist = 1; stand(P.x - 1.5, P.z + .7, 2.6); G.setCut(B.x - 11, 4.2, 14, B.x, 0, B.z, false); await say(Z.fog.slice(0, 1)); G.setCut(P.x + 1.6, P.y + 1.7, P.z + 3.5, P.x - .8, P.y + 1, P.z); await say(Z.fog.slice(1)); S.step = 'fog'; npc.nami.face = null; one.hold = tide.y; G.placeAll(); toast('堤を越えて、霧の中へ');
  });
  async function storm() {
    await fade(true); const S = st(); S.step = 'storm'; S.leaks = 0; S.leakT = 0; P.x = -4; P.z = 23.6; P.yaw = Math.PI; P.y = W.height(P.x, P.z); G.view.yaw = 0; one.hold = tide.y = 1.35; mood(); G.placeAll(); join(-5.4, 24, Math.PI); G.setCut(5, 5.6, 4, -5, 1.9, 19, true); rain.tick(W.uniforms.uTime.value, P); await fast(500); await fade(false); sfx('slam'); G.shake(.4); await say(Z.storm); G.cutTo(null); toast('水の噴いている所へ走れ');
  }
  const plug = () => { if (P.chan) return; P.chan = { t: 0, stop: '' }; sfx('build'); };
  async function plugged() {
    const S = st(), l = LEAK[S.leaks]; P.chan = null; S.leaks++; sfx('settle'); G.burst(l.x, W.height(l.x, l.z) + .8, l.z, '#d8c8a2', 16, 4, 4); sync(); G.gain(40); if (S.leaks < 3) return toast(`漏れが止まった。あと${3 - S.leaks}か所`);
    return G.act(peak);
  }
  async function peak() {
    const S = st(); await fast(400); await fade(true); P.x = -1.5; P.z = 21.2; P.y = floor(P.x, P.z, P); P.yaw = Math.PI; stand(-3.2, 21.4, Math.PI); at('yodo', .4, 21, Math.PI); crowd(true); G.setCut(BX - (G.tall ? 11 : 7.5), 5.6, 17, BX, 3.4, 5, true); await fade(false); await say(Z.help.slice(0, 1)); await fade(true); crowd(false); at('oki', 2.4, 21.4, Math.PI); at('saza', -5, 21.6, Math.PI); at('hama', 4.2, 22.4, -2.4); G.setCut(6.6, 4.8, 13.2, -1.5, 2.1, 20.6, true); await fade(false); await say([...Z.help.slice(1), ...Z.helped[S.tell]]); goal2 = PEAK; G.setCut(3.4, 4, 11.4, -3, 2.3, 17.6, true); await fast(2600); sfx('slam'); G.shake(.5); await banner('夜半の水の高さ', '町のゼロから 4.46m　島のゼロから 3.98m', 3600); await say(Z.peak.slice(0, 1)); goal2 = PEAK - .5; await fast(900); await say(Z.peak.slice(1));
    await fade(true); goal2 = null; S.step = 'trace'; S.trace = 0; one.hold = null; one.phase = 95; mood(); P.x = -1.2; P.z = 22.8; P.yaw = Math.PI; P.y = W.height(P.x, P.z); G.view.yaw = .5; G.S.hp = G.maxHp(); G.placeAll(); join(.3, 23.4, Math.PI); npc.nami.face = null; G.setCut(3.6, 3.6, 27.4, -2.6, 1.7, 21, true); await fast(700); await fade(false); sfx('settle'); await say(Z.dawn.slice(0, 3)); G.setCut(-30, 7, -14, -39, -.8, -22.6, true); await say(Z.dawn.slice(3)); G.cutTo(null); toast('沖の州の、石の台を調べよう');
  }
  let goal2 = null, train = null;
  const seek = () => G.act(async () => {
    const S = st(), i = S.trace, q = TRACE[i], y = W.height(q.x, q.z); const t = i === 0 ? { x: -33.7, z: -26.4 } : i === 1 ? q : { x: q.x - .7, z: q.z + .4 }; P.x = t.x - 1.5; P.z = t.z + 1.9; P.y = W.height(P.x, P.z); P.yaw = Math.atan2(1.5, -1.9); stand(t.x - 2.7, t.z + .5, Math.atan2(2.7, -.5)); G.setCut(t.x + 3.1, W.height(t.x, t.z) + 2.1, t.z + 2.9, t.x - .5, W.height(t.x, t.z) + (i ? .3 : .6), t.z + .2); await say(Z.trace[i].slice(0, 1));
    if (i === 2) { finds[2].visible = false; sfx('pick'); G.lookAtNpc(npc.nami); } await say(Z.trace[i].slice(1)); S.trace++; npc.nami.face = null; sync(); G.gain(50); if (i < 2) return toast('溝をたどろう'); S.step = 'done'; const v = Object.values(S.marks);
    await G.finish(Z.epilogue[S.tell], 'そして、標石を沈めたのは先生だった。石はまだ、深い海の底にある。', '第二部 第二章 おわり', [['印の平均誤差', `${Math.round(v.reduce((a, b) => a + b, 0) / v.length)}mm`], ['ゼロの取り違え', `${S.wrong || 0}回`], ['声の聞き違い', `${S.miss}回`], ['漏れを止めた時間', `${Math.round(S.leakT)}秒`], ['伝え方', TELL[S.tell].name], ['測量士レベル', G.S.lv]]); one.phase = 98; P.x = -13; P.z = 2; P.y = W.height(P.x, P.z); P.yaw = .3; G.placeAll();
  });

  // ---- 人と物の置き場所 ----
  function place() {
    one.place(); npc.nami.ally = false; if (!here()) { if (rain) rain.visible = false; if (futa) futa.group.visible = false; g2.visible = false; voice(null); return; } if (!ready()) { g2.visible = false; return; }
    if (!on()) { g2.visible = false; at('nami', BX - .9, DECK.a + 1.6, .2, true); return; } init(); sync(); const s = step();
    at('yodo', YODO.x, YODO.z, .3); at('hama', GAUGE.x, GAUGE.z, -2.2); at('saza', -15.4, 23, 2.6); at('oki', TIDE.x, TIDE.z, -.6); if (s === 'storm') { at('hama', 6.4, 27.6, 3); at('saza', -7, 30, 3); npc.oki.hide = true; } if (s === 'trace' || s === 'done') { at('hama', -20, 32.4, 2.9); at('saza', 1.2, 21, 2.8); at('oki', -4.8, 22.6, .4); at('yodo', 2.4, 24.4, .4); }
    if (s === 'done') at('nami', -7.4, 20.4, 2.9); else join();
  }
  function enterPort() { one.enterPort(); if (!ready()) return; if (on()) { init(); const s = step(); if (s === 'fog') one.hold = LOWT; if (s === 'storm') { one.hold = 1.35 + st().leaks * .3; if (!nightOk(P.x, P.z)) { P.x = -4; P.z = 23.6; } } if (s === 'trace') one.phase = 96; } W.place().guard(step() === 'storm'); mood(); }

  const over = {
    ally, stepAlly, join, stand, beside, POWER, makeFoe, stepFoe, stepBoss, winBoss, endBoss, floor, move, place, enterPort, right, STONES, MK, LEAK, TRACE, B,
    spawns: () => on() ? ['why', 'choose', 'mark'].includes(step()) ? SPAWN6 : [] : one.spawns(), calm: () => on() ? !['why', 'choose', 'mark'].includes(step()) : one.calm(),
    clearFx() { one.clearFx(); voice(null); }, refuge: b => b.kind === 'futa' ? [right(b)] : one.refuge(b), wade: () => step() === 'storm' ? 1 : lift(P.x, P.z, -9) > tide.y - .3 && on() ? 1 : one.wade(),
    respawn: boss => on() ? boss ? [-1.4, 9] : [-18.6, 30.6] : one.respawn(boss),
    update(dt) {
      if (here() && on()) {
        const s = step(), time = W.uniforms.uTime.value, live = G.mode === 'play', S = st(); if (s === 'fog') one.hold = Math.max(LOWT, (one.hold ?? tide.y) - dt * .8); if (s === 'storm') { const want = (goal2 ?? 1.35 + S.leaks * .3) + Math.sin(time * 1.1) * .05; one.hold += clamp(want - one.hold, -dt * .7, dt * .7); if (live) S.leakT += dt; }
        for (const k of KEYS) { sacks?.up[k].tick?.(dt); if (beams[k]?.beam.visible) beams[k].beam.material.opacity = .26 + Math.sin(time * 2.5) * .1; }
        folk.forEach((h, i) => { if (h.group.visible) { h.walk(dt, 0); h.armBusy = true; h.armL.rotation.x = h.armR.rotation.x = -1.1 + Math.sin(time * 3 + i * 1.7) * .5; } });
        if (s === 'storm') { rain.tick(time, G.mode === 'play' ? P : W.uniforms.uHero.value); jets.forEach((o, i) => { if (i !== S.leaks) return; o.j.scale.set(1 + Math.sin(time * 19) * .1, 1 + Math.sin(time * 23) * .14, 1); if (Math.random() < dt * 14) G.burst(LEAK[i].x, W.height(LEAK[i].x, LEAK[i].z) + .8, LEAK[i].z, '#e8f5f8', 2, 3, 3); }); if (Math.random() < dt * 5) { const p = LEVEE[0], q = p[1 + Math.floor(Math.random() * 6)]; G.burst(q[0] + Math.random() * 6 - 3, 2.6, q[1] - .8, '#dfeef2', 7, 3, 5); } }
        if (train) for (const [h, t] of train.men) if (train.men[0][0].group.position.z < 11) { h.walk(dt, .55); for (const o of [h.group, t]) { o.position.z += dt * 1.5; o.position.y = Math.max(3, floor(BX, o.position.z, { ...P, y: 3 })); } } else h.walk(dt, 0);
        if (P.chan && s === 'storm' && live) { const l = LEAK[S.leaks]; P.chan.t += dt / 1.3; if (!l || hyp(P.x - l.x, P.z - l.z) > 2.9) P.chan = null; else if (P.chan.t >= 1) plugged(); }
        if (live && !G.boss && s === 'fog' && hyp(P.x - B.x, P.z - B.z) < B.r - 1.2 && P.y < 1.6) meet();
      }
      one.update(dt); if (here() && step() === 'storm') audio.roar = .75;
    },
    near(add, D) {
      if (!here() || !on()) return one.near(add, D); if (G.boss) return; const S = st(), s = step(), up = one.high(P) && one.deckAt(P.x, P.z) != null;
      if (s !== 'storm') add(D(PORT.pier.x, PORT.pier.z), 2, '舟で千杭へ戻る', () => G.act(() => G.travel('town', -50.6, 10, 1.6))); for (const k of ['yodo', 'hama', 'saza', 'oki', 'nami']) { const c = npc[k]; if (!c.hide && !c.ally && !!c.deck === up) add(D(c.x, c.z), 2.3, '話す', () => G.talkTo(k)); }
      if (s === 'mark') for (const k of KEYS) if (S.marks[k] == null) add(D(MK[k].x, MK[k].z), 2.6, '高さの印をつける', () => doMark(k)); if (s === 'storm' && S.leaks < 3) add(D(LEAK[S.leaks].x, LEAK[S.leaks].z), 2.7, P.chan ? '積んでいる…' : '土のうを積む', plug);
      if (s === 'trace') add(D(TRACE[S.trace].x, TRACE[S.trace].z), 2.7, '調べる', seek); if (s !== 'storm' && tide.y > -.55 && one.dry() && !up && P.z < 15 && P.z > -44) add(2.35, 3, '潮を待つ', one.letEbb);
    },
    async talk(k) {
      if (!['yodo', 'hama', 'saza', 'nami', 'oki'].includes(k) || !ready()) return one.talk(k); if (!on()) { if (k !== 'nami') return one.talk(k); await start(); return true; } const S = st(), s = step(), late = s === 'trace' || s === 'done';
      if (k === 'yodo') { if (s === 'tell') await tell(); else if (s === 'choose') await choose(); else await say(Z.yodo[s]); }
      else if (k === 'nami') await say(Z.nami); else if (k === 'saza') await say(late ? Z.saza2 : Z.saza);
      else if (k === 'oki') { if (s === 'why' && !S.why.includes('isle')) await why('isle'); else await say(late ? Z.oki2 : Z.oki); }
      else { if (s === 'why' && !S.why.includes('town')) await why('town'); else await say(late ? Z.hama2 : Z.hama); if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('体力が戻り、むすびをもらった'); sfx('ok'); } } return true;
    },
    goal() {
      if (!ready()) return one.goal(); const S = st(), s = step(), D = p => hyp(P.x - p.x, P.z - p.z); if (!here()) { const g = one.goal(), w = W.area === 'town' ? [-52, 9.2] : W.area === 'valley' ? [-49.5, 25.3] : [null]; return s === 'done' ? ['第二部 第二章 おわり。自由に歩ける', null] : s ? ['千杭の水路から舟で海へ', ...w] : ['第二部 第二章　千杭の水路から舟で海へ', ...w]; }
      const up = one.high(P) && one.deckAt(P.x, P.z) != null, cross = p => { const isle = p.z < -30; if (isle && !up && P.z > 0) return P.z > 21.4 && Math.abs(P.x - BX) < 2.4 ? [BX, 10] : [BX, 25.5]; if (!isle && !up && P.z < -36) return Math.abs(P.x - BX) < 2.4 ? [BX, -30] : [BX, -42]; if (up) return isle ? [BX, -42] : [BX, 25.5]; return [p.x, p.z]; };
      if (!s) return ['ナミと話す(第二章へ)', npc.nami.x, npc.nami.z]; if (s === 'tell') return ['堤のヨドと話す', npc.yodo.x, npc.yodo.z]; if (s === 'choose') return ['ヨドに二つのゼロのわけを話す', ...cross(npc.yodo)];
      if (s === 'why') { const p = ['town', 'isle'].filter(k => !S.why.includes(k)).map(k => [k, npc[k === 'town' ? 'hama' : 'oki']]).sort((a, b) => D(a[1]) - D(b[1]))[0]; return [p[0] === 'town' ? '量水標のハマに、町のゼロを聞く' : '潮見柱のオキに、島のゼロを聞く', ...cross(p[1])]; }
      if (s === 'mark') { const l = KEYS.filter(k => S.marks[k] == null).sort((a, b) => D(MK[a]) - D(MK[b])), p = MK[l[0]]; return [`${SPOTS[l[0]]}に印をつける(残り${l.length})`, p.x, p.z]; }
      if (s === 'fog') { const b = G.boss; if (!b) return ['干潟の霧の中へ', B.x, B.z]; if (b.st === 'voice') return [b.call.c === 'red' ? `島の${b.call.v.toFixed(2)}と同じ高さの石へ` : `町の${b.call.v.toFixed(2)}の石へ`, null]; return [b.st === 'open' ? 'フタエを打つ' : 'フタエの攻撃をかわす', b.x, b.z]; }
      if (s === 'storm') return S.leaks < 3 ? [`水の漏れる所をふさぐ(残り${3 - S.leaks})`, LEAK[S.leaks].x, LEAK[S.leaks].z] : ['堤を守る', null]; if (s === 'trace') return [['沖の州の石の台を調べる', '溝をたどって沖へ', '溝の終わりを調べる'][S.trace], TRACE[S.trace].x, TRACE[S.trace].z]; return ['第二部 第二章 おわり。自由に歩ける', null];
    },
    hud() { if (step() === 'fog') { const c = $('tide'); c.querySelector('i').style.width = '0%'; if ($('td').textContent !== '霧の中。潮は引いている') $('td').textContent = '霧の中。潮は引いている'; c.className = ''; return; } if (step() !== 'storm') return one.hud(); const c = $('tide'); c.querySelector('i').style.width = clamp((tide.y - 1) / (TOP1 - 1), 0, 1) * 100 + '%'; const w = `水の高さ 町の${(tide.y - ZT).toFixed(1)}m`; if ($('td').textContent !== w) $('td').textContent = w; c.className = 'hot'; },
    pins: () => !here() || !on() ? one.pins() : step() === 'trace' ? TRACE.slice(0, st().trace + 1).map((p, i) => ({ ...p, name: ['石の台', '縄', '溝の終わり'][i], done: i < st().trace })) : [{ ...one.stones.bm1, name: '町の標石', done: true, note: '4.000' }, { ...one.stones.bm2, name: '島の標石', done: true, note: '4.120' }, ...(['mark', 'fog', 'done'].includes(step()) ? KEYS.map(k => ({ x: MK[k].x, z: MK[k].z + 1, name: SPOTS[k], done: st().marks[k] != null })) : [])],
    notes: () => { const S = on() && st(); if (!S) return one.notes(); return [['二つのゼロ', [['町のゼロ', S.why.includes('town') || S.step === 'done' ? '川のいちばん低い水面' : '？'], ['島のゼロ', S.why.includes('isle') || S.step === 'done' ? '十九年分の潮の平均' : '？'], ['二つの差', '島が0.480m高い'], ['伝え方', TELL[S.tell]?.name || '未定']]], ['堤の印', KEYS.map(k => [SPOTS[k], S.marks[k] != null ? `誤差${S.marks[k]}mm` : '未設置'])], ...one.notes().slice(1)]; },
  };
  // 第一章の道具に重ねる。get/set もそのまま通す
  return new Proxy(one, { get: (t, k) => k in over ? over[k] : t[k], set: (t, k, v) => { t[k] = v; return true; } });
}
