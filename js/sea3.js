// 第二部「海のゼロ」第三章の進行。第二章(two)の上に重ね、第三章の間と、海の底(ebb)でだけ振る舞いを差し替える。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M7 from './models7.js';
import { makeLevelTool } from './models2.js';
import { makeTorch } from './models6.js';
import { PORT, DECK, BX, tide, LOWT } from './port.js';
import { EBB, deepAt } from './ebb.js';
import { ZT, JOINT } from './story5.js';
import { TELL } from './story6.js';
import { X, ZERO, SPOT7, KUI } from './story7.js';
import { audio, sfx } from './audio.js';
import { $, ui, say, ask, toast, banner, fade, wait, startRod } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = W.lerp, num = v => (v < 0 ? '−' : '') + Math.abs(v).toFixed(3), yomi = v => (v < 0 ? 'マイナス' : '') + Math.abs(v).toFixed(3);
const { arena: A, rock: R, gate, plates: PL, plateR } = EBB, ORDER = ['q1', 'q2', 'q3', 'q4'], REST = [.55, .95, .4, .8, .5, .9], TIME = 200, RUN = 45, STONE = 1.3, PED = { x: -33.7, z: -26.4 };
const SPAWN7 = [['i', -9, 50], ['i', -9, 29.5], ['j', 3, 30.5], ['i', 9, 17], ['j', 12.5, 12], ['i', -5, 11], ['j', -14, -2.5], ['i', -3, -5.5]], DROP = { x: -46.2, z: -16.8 };
const RING = [['vill', 2.9, .5], ['vill2', 3.3, 1.35], ['vill', 3.1, 2.2], ['vill2', 4.7, .9], ['vill', 4.8, 1.8], ['vill2', 4.6, 2.65], ['vill', 4.9, .15]];

export function sea3(G, two) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), port = () => W.area === 'port', here = () => W.area === 'ebb', { at } = two, st = () => G.S.sea3, ready = () => G.S.sea2?.step === 'done', on = () => ready() && !!st(), step = () => on() ? st().step : null, done = () => step() === 'done', eve = () => port() && ['night', 'carry'].includes(step());   // eve: 大潮の夜の干潟
  const ally = { get on() { return here() ? !done() : port() && on() ? step() === 'two' || eve() : two.ally.on; }, cd: 4, swing: 0 };
  for (const id of ['isana', 'daiku']) { const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const sea = new THREE.Group(), land = new THREE.Group(), sky = M7.makeMoon(); sea.visible = land.visible = sky.visible = false; scene.add(sea, land, sky);
  let made = false, madeP = false, moto = null, stone = null, stoneP = null, beacon = null, flag = null, board = null, staff = null, goalY = null, heroY = null, boats = []; const plates = [], marks = {}, kui = [], folk = [];
  const next = () => ORDER.find(k => st().got[k] == null), spot = k => k === 'q0' ? gate : EBB[k], topH = k => k === 'q4' ? A.y + 1.27 * STONE : W.height(spot(k).x, spot(k).z);
  const sum = () => { let e = 0; ORDER.forEach((k, i) => { const v = st().got[k]; if (v != null) e += (i % 2 ? -1 : 1) * v; }); return Math.round(e * .7); };

  // ---- 作るのは一度だけ ----
  function init() {
    if (made) return; made = true; PL.forEach((p, i) => { const m = M7.makePlate(plateR); m.group.position.set(p.x, A.y + REST[i], p.z); m.off = REST[i]; m.hop = 0; sea.add(m.group); plates.push(m); });
    for (const k of ORDER) { const m = marks[k] = M.makeMarker(), p = spot(k); m.position.set(p.x, W.height(p.x, p.z), p.z); sea.add(m); } marks.q4.children[0].visible = false;
    stone = M7.makeHyoseki(STONE); stone.position.set(A.x, A.y, A.z); stone.rotation.y = .3; sea.add(stone); moto = M7.makeMotoi(); moto.group.position.set(A.x, A.y, A.z); sea.add(moto.group);
    beacon = M7.makeBeacon(); beacon.position.set(EBB.lamp.x, W.height(EBB.lamp.x, EBB.lamp.z), EBB.lamp.z); const hut = M7.makeHut(); hut.position.set(EBB.hut.x, W.height(EBB.hut.x, EBB.hut.z) - .1, EBB.hut.z); hut.rotation.y = .35; const camp = M7.makeCamp(); camp.position.set(3.4, W.height(3.4, -59.6), -59.6); camp.rotation.y = -.5; sea.add(beacon, hut, camp);
    EBB.kui.forEach(([x, z], i) => { const m = M7.makeKui(i + 1); m.position.set(x, W.height(x, z) - .1, z); m.rotation.y = [.2, .6, -.4, -.7, .5, -.2, .4][i]; sea.add(m); kui.push(m); }); flag = M7.makeFlag(); flag.visible = false; sea.add(flag);
    boats = ['#1f6f9a', '#c8402c'].map(c => { const b = M7.makeSkiff(c); b.visible = false; sea.add(b); return b; });
  }
  function initPort() {   // 干潟の台に戻った標石と、集まった人
    if (madeP) return; madeP = true; const y = W.height(PED.x, PED.z) - .12 + 1.47; stoneP = M7.makeHyoseki(1.1); stoneP.position.set(PED.x, y, PED.z); stoneP.rotation.y = .35; land.add(stoneP);
    for (const [k, r, a] of RING) { const h = M.makeHuman(M.PEOPLE[k]), x = PED.x + Math.cos(a) * -r - .4, z = PED.z - Math.sin(a) * r + .4; h.group.position.set(x, W.height(x, z), z); h.group.rotation.y = Math.atan2(PED.x - x, PED.z - z); land.add(h.group); folk.push({ h, x, z }); }
    staff = M7.makeKui(8); staff.sign.visible = false; staff.position.set(PED.x + 1.7, W.height(PED.x + 1.7, PED.z + .6) - .1, PED.z + .6); land.add(staff);
  }
  function putBoard() { const z = on() ? st().zero : null; if (board && board.kind !== z) { land.remove(board.g); board = null; } if (z && !board) { const g = M7.makeZeroBoard(ZERO[z].board); g.position.set(PED.x - .3, W.height(PED.x - .3, PED.z + 2) - .06, PED.z + 2.1); g.rotation.y = .5; land.add(g); board = { g, kind: z }; } }
  function sync() {
    const S = st(), s = step(); sea.visible = here(); land.visible = port() && ['gather', 'done'].includes(s); if (land.visible) { initPort(); putBoard(); staff.visible = S.zero === 'atara'; folk.forEach(f => f.h.group.visible = s === 'gather'); } if (!here()) return; init();
    const n = s === 'carry' || s === 'stone' ? next() : null; for (const k of ORDER) { marks[k].visible = S.got[k] != null || (n === k && (k !== 'q4' || S.boss)); marks[k].beam.visible = n === k; } moto.group.visible = !S.boss; stone.visible = !!S.boss && !done(); kui.forEach((m, i) => { m.sign.material.opacity = S.kui.includes(i) ? .45 : 1; m.sign.material.transparent = true; });
    if (!G.boss) { flag.visible = false; plates.forEach((p, i) => { p.halo.visible = false; p.hop = 0; if (S.boss) p.off = REST[i] * .35; p.group.position.y = A.y + p.off; }); }
  }
  function mood() { const night = here() || eve(), dawn = here() && !!st()?.dawn; if (port() || here()) { if (night) { W.dark.night = 1; W.dark.far = dawn ? 0 : 1; W.dark.dawn = dawn ? 1 : 0; W.dark.mist = 0; } W.dark.moon = night && !dawn ? 1 : 0; sky.visible = night && !dawn; if (on()) audio.theme = night || step() === 'gather' ? 5 : 4; if (here()) audio.rain = 0; } else { sky.visible = false; W.dark.moon = 0; } }

  // ---- 床と動き ----
  const plateAt = (x, z) => PL.findIndex(p => hyp(x - p.x, z - p.z) < plateR + .1);
  function ground(x, z) { let y = W.groundY(x, z); if (made && hyp(x - A.x, z - A.z) < A.r) PL.forEach((p, i) => { const d = hyp(x - p.x, z - p.z); if (d < plateR + .55) y = Math.max(y, lerp(A.y + plates[i].off + plates[i].hop, y, W.smooth(plateR + .1, plateR + .55, d))); }); return y; }
  function floor(x, z, e) { if (e?.fix != null) return e.fix; if (!here()) return two.floor(x, z, e); if (e === P && heroY != null && hyp(x - A.x, z - A.z) < A.r + 1) return heroY; return ground(x, z); }
  const timed = () => here() && ['carry', 'rock'].includes(step());
  function move(e, nx, nz, r, hero) {
    const bump = c => { const dx = nx - c.x, dz = nz - c.z, q = c.r + r, d = hyp(dx, dz) || .01; if (d < q) { nx = c.x + dx / d * q; nz = c.z + dz / d * q; } };
    if (!here()) { two.move(e, nx, nz, r, hero); if (hero && port()) { nx = e.x; nz = e.z; if (!npc.isana.hide) bump({ ...npc.isana, r: .4 }); if (step() === 'gather') { for (const f of folk) bump({ x: f.x, z: f.z, r: .42 }); } e.x = nx; e.z = nz; } return; }
    const bad = (x, z) => deepAt(x, z) || (hero ? !timed() && !G.boss && tide.y - W.height(x, z) > .8 : W.height(x, z) > 1), s = step(); if (bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
    for (const c of W.colliders) bump(c); bump({ x: EBB.hut.x, z: EBB.hut.z, r: 2.1 }); bump({ x: EBB.lamp.x, z: EBB.lamp.z, r: .3 }); bump({ x: 3.4, z: -59.6, r: .8 }); if (s === 'stone' || s === 'rock' || s === 'sensei') bump({ x: A.x, z: A.z, r: .75 }); for (const [x, z] of EBB.kui) bump({ x, z, r: .35 }); if (hero && !npc.isana.hide) bump({ ...npc.isana, r: .4 }); if (deepAt(nx, nz)) { nx = e.x; nz = e.z; } e.x = nx; e.z = nz;
  }

  // ---- 仲間のナミ ----
  function stepAlly(dt) {
    if (!here()) return two.stepAlly(dt); const c = npc.nami, h = c.h, b = G.boss, live = G.mode === 'play'; let tx = P.x - Math.sin(P.yaw) * 1.7 + Math.cos(P.yaw) * 1.1, tz = P.z - Math.cos(P.yaw) * 1.7 - Math.sin(P.yaw) * 1.1; ally.cd -= dt; ally.swing = Math.max(0, ally.swing - dt); if (hyp(P.x - c.x, P.z - c.z) < 2.6) { tx = c.x; tz = c.z; }
    if (hyp(P.x - c.x, P.z - c.z) > 13 && live) { c.x = P.x - Math.sin(P.yaw) * 1.4; c.z = P.z - Math.cos(P.yaw) * 1.4; } const dx = tx - c.x, dz = tz - c.z, d = hyp(dx, dz); let v = 0;
    if (d > .7 && live) { v = Math.min(9, 3.2 + d * 1.6); const k = Math.min(d, v * dt), o = { x: c.x, z: c.z }; let nx = c.x + dx / d * k, nz = c.z + dz / d * k; for (const q of W.colliders) { const ex = nx - q.x, ez = nz - q.z, l = hyp(ex, ez) || .01, R2 = q.r + .32; if (l < R2) { nx = q.x + ex / l * R2; nz = q.z + ez / l * R2; } } if (!deepAt(nx, nz)) { c.x = nx; c.z = nz; } else { c.x = o.x; c.z = o.z; } if (b) { const q = hyp(c.x - b.x, c.z - b.z) || .01; if (q < 2.6) { c.x = b.x + (c.x - b.x) / q * 2.6; c.z = b.z + (c.z - b.z) / q * 2.6; } } c.yaw = Math.atan2(dx, dz); }
    const gy = ground(c.x, c.z), y = c.y = c.y == null || Math.abs(gy - c.y) > 4 ? gy : c.y + clamp(gy - c.y, -dt * 7, dt * 7);
    if (live && ally.cd <= 0) { const f = G.foes.filter(f => !['dead', 'idle'].includes(f.st)).map(f => [hyp(f.x - c.x, f.z - c.z), f]).sort((a, b) => a[0] - b[0])[0]; if (f && f[0] < 9) { const t = f[1], n = 14 + G.S.lv * 2; ally.cd = 5; ally.swing = .4; c.yaw = Math.atan2(t.x - c.x, t.z - c.z); t.hp -= n; t.hitT = .15; t.st = 'stun'; t.t = 1.1; G.clearTele(t); G.num(t.x, t.y + 1.7, t.z, n); G.burst(t.x, t.y + 1, t.z, '#d5301f', 12); sfx('hit'); if (t.hp <= 0) G.defeat(t); } }
    if (!live && v === 0) { const a = Math.atan2(P.x - c.x, P.z - c.z); c.yaw += wrap((c.face ?? a) - c.yaw) * Math.min(1, dt * 5); }
    c.vy = c.yaw; h.group.position.set(c.x, y, c.z); h.group.rotation.y = c.yaw; h.walk(dt, clamp(v / 6, 0, 1)); h.armBusy = ally.swing > 0; if (ally.swing > 0) h.armR.rotation.x = -2.6 + (1 - ally.swing / .4) * 2.4;
  }
  const free = () => { npc.nami.face = null; };
  // 主人公の隣で、いちばん高さの近い所
  const level = () => [...Array(12)].map((_, i) => [P.x + Math.sin(i * .5236) * 1.4, P.z + Math.cos(i * .5236) * 1.4]).filter(([x, z]) => W.colliders.every(c => hyp(c.x - x, c.z - z) > c.r + .4)).sort((a, b) => Math.abs(W.height(...a) - P.y) - Math.abs(W.height(...b) - P.y))[0] || [P.x + 1.3, P.z];

  // ---- 潮 ----
  const levelOf = () => { const S = st(), s = step(); if (goalY != null) return goalY; if (S?.boss && s === 'rock') return lerp(-2.5, -6.5, clamp(S.left / RUN, 0, 1)); if (s === 'carry') return lerp(-3.6, -7, clamp(S.left / 70, 0, 1)); return s === 'sensei' ? -3.1 : -7; };
  const back = () => { const S = st(); if (S.boss) return [A.x + 2.2, A.z + 3]; const k = [...ORDER].reverse().find(k => S.got[k] != null), p = k ? spot(k) : gate; return [p.x + 1.4, p.z + (k ? 1.2 : -1)]; };
  const swept = () => G.act(async () => { const S = st(); S.swept++; sfx('splash'); G.burst(P.x, Math.max(tide.y, P.y), P.z, '#d9eef2', 26, 5, 5); await fast(250); await fade(true); G.S.hp = Math.max(1, G.S.hp - 8); [P.x, P.z] = back(); P.y = W.height(P.x, P.z); S.left = S.boss ? RUN : TIME * .75; tide.y = levelOf(); join(P.x + 1.2, P.z + .8); await fade(false); toast(S.boss ? '潮に押し戻された。もう一度、沖の岩へ' : '潮に押し戻された。もう一度引くのを待った'); });
  const join = (x = P.x + 1.2, z = P.z + 1.1, y) => { if (!here()) return two.join(x, z, y); const c = npc.nami; c.hide = false; c.ally = true; c.deck = false; c.x = x; c.z = z; c.y = null; if (y != null) c.yaw = c.vy = y; };
  const stand = (x, z, y) => { const c = npc.nami; c.hide = false; c.ally = true; c.deck = false; c.x = x; c.z = z; c.y = null; c.yaw = c.vy = c.face = y; };

  // ---- 敵: ヒキズリ ----
  const POWER = { ...two.POWER, i: { hp: 118, exp: 44 } }, makeFoe = k => k === 'i' ? M7.makeHiki() : two.makeFoe(k);
  function stepFoe(f, dt, d, active, safe) {
    if (f.kind !== 'i') return two.stepFoe(f, dt, d, active, safe); let nx = f.x, nz = f.z, sx = 1, sy = 1; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), face = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }, L = 8.5; let out = 0; f.sw = f.sw ?? 1;
    switch (f.st) {
      case 'idle': f.yaw += dt * .45 * Math.sin(time * .35 + f.hx); if (hyp(f.x - f.hx, f.z - f.hz) > 2.5) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.4); if (active && d < 12 && !safe) { f.st = 'chase'; f.t = .8; } break;
      case 'chase': face(6); if (!active || d > 19 || safe) { f.st = 'idle'; break; } go(f.yaw, d > 7 ? 2.8 : d < 4 ? -2 : 0); go(f.yaw + 1.57 * f.sw, .9); if (f.t <= 0 && d < 8.4 && G.foes.filter(o => ['wind', 'cast', 'rush'].includes(o.st)).length < 2) { f.st = 'wind'; f.t = .75; sfx('warn'); } break;
      case 'wind': face(f.t > .22 ? 8 : 0); G.showLane(f, 1.5, L + .6); sy = .84; sx = 1.1; if (f.t <= 0) { f.st = 'cast'; f.t = .8; f.hit = false; G.clearTele(f); sfx('swing'); } break;
      case 'cast': { out = Math.min(1, (.8 - f.t) / .22); const hx = f.x + Math.sin(f.yaw) * L * out, hz = f.z + Math.cos(f.yaw) * L * out, u = clamp((P.x - f.x) * Math.sin(f.yaw) + (P.z - f.z) * Math.cos(f.yaw), 0, L * out); if (!f.hit && f.t > .5 && hyp(P.x - f.x - Math.sin(f.yaw) * u, P.z - f.z - Math.cos(f.yaw) * u) < .85) { f.hit = true; G.hurtHero(14, f.x, f.z); } if (f.t < .58 && !f.stuck) { f.stuck = 1; sfx('hit'); G.burst(hx, W.height(hx, hz) + .2, hz, '#c9bfa0', 8, 3, 3); } if (f.t <= 0) { f.st = 'rush'; f.t = .4; f.hit = false; f.stuck = 0; f.gx = hx; f.gz = hz; f.sx = f.x; f.sz = f.z; sfx('dodge'); } break; }
      case 'rush': { const k = 1 - f.t / .4; nx = lerp(f.sx, f.gx, k); nz = lerp(f.sz, f.gz, k); out = 1 - k; sy = .9; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(15, f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = 2.2; f.sw = -f.sw; } break; }
      case 'tired': sy = .86 + Math.sin(time * 14) * .03; sx = 1.08; if (f.t <= 0) { f.st = 'chase'; f.t = .9; } break;
      case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break;
      default: f.st = 'chase'; f.t = .5;
    }
    f.m.hook.position.set(lerp(.72, 0, Math.min(1, out * 3)), lerp(.3, .55, out), .1 + out * L); f.m.hook.rotation.x = out > .05 ? 1.2 : 0; f.m.line.visible = out > .05; f.m.line.scale.z = Math.max(.1, out * L - .4); return [nx, nz, sx, sy];
  }

  // ---- 主: モトイ ----
  const BHP = 2600;
  function startBoss() { P.chan = null; heroY = P.y; G.boss = { kind: 'moto', name: 'モトイ', armored: '殻がかたい', ax: A.x, az: A.z, R: A.r - .5, x: A.x, z: A.z, y: A.y, yaw: 0, st: 'stalk', t: 1.4, n: 0, calls: 0, miss: 0, max: BHP, hp: BHP, r: 1.75, hitT: 0, lift: 0, arm: 0, spin: 0 }; }
  function stepBoss(b, dt) {
    if (b.kind !== 'moto') return two.stepBoss(b, dt); const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = b.hp < b.max * .5, d = hyp(P.x - b.x, P.z - b.z), face = r => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * r); }; b.hitT = Math.max(0, b.hitT - dt); let lift = 0, arm = 0, sy = 1, shift = false;
    if (live) {
      b.t -= dt;
      switch (b.st) {
        case 'stalk': face(4); if (hyp(b.x - A.x, b.z - A.z) < 2.4 || d > 7) { const k = Math.min(1, dt * .5); b.x += (A.x + (P.x - A.x) * .3 - b.x) * k; b.z += (A.z + (P.z - A.z) * .3 - b.z) * k; } if (b.t <= 0) { const k = b.n++ % 3; sfx('warn'); if (k === 0) { b.st = 'hop'; b.t = .95; b.k = hard ? 3 : 2; b.i = null; } else if (k === 1) { b.st = 'spin'; b.t = 1.05; b.k = hard ? 2 : 1; } else { b.st = 'shift'; b.calls++; b.age = 0; b.t = b.calls < 3 ? 11 : hard ? 7.5 : 9; const near = plateAt(P.x, P.z); do b.still = Math.floor(Math.random() * 6); while (b.still === near); toast(b.calls === 1 ? '動いていない石を探して、印を立てろ' : '足場が動きだした。動いていない石を探せ'); sfx('slam'); G.shake(.4); } } break;
        case 'hop': { face(3); arm = -.9; if (b.i == null) { b.i = PL.map((p, i) => [hyp(P.x - p.x, P.z - p.z), i]).sort((a, c) => a[0] - c[0])[0]; b.i = b.i[0] < 3.1 ? b.i[1] : -1; b.tx = b.i < 0 ? P.x + P.mx * .25 : PL[b.i].x; b.tz = b.i < 0 ? P.z + P.mz * .25 : PL[b.i].z; } G.showRing(b, b.tx, b.tz, 2.5); if (b.t <= 0) { G.clearTele(b); sfx('slam'); G.shake(.3); if (b.i >= 0) plates[b.i].kick = .5; G.burst(b.tx, ground(b.tx, b.tz) + .3, b.tz, '#c9bfa0', 20, 5, 6); if (hyp(P.x - b.tx, P.z - b.tz) < 2.6) G.hurtHero(16, b.tx, b.tz); if (--b.k > 0) { b.t = .8; b.i = null; } else { b.st = 'rest'; b.t = hard ? .8 : 1.2; } } break; }
        case 'spin': if (b.t > .3) face(3); G.showRing(b, b.x, b.z, 5); arm = b.t > .22 ? -1.2 : .9; sy = .94; if (b.t <= 0) { G.clearTele(b); b.spin = 1; sfx('swing'); sfx('slam'); G.shake(.35); G.burst(b.x, A.y + .6, b.z, '#d98f6d', 26, 9, 3); if (d < 5.1) G.hurtHero(18, b.x, b.z); if (--b.k > 0) b.t = .95; else { b.st = 'rest'; b.t = hard ? .9 : 1.3; } } break;
        case 'rest': face(2); if (b.t <= 0) { b.st = 'stalk'; b.t = hard ? .6 : 1; } break;
        case 'shift': b.age += dt; shift = true; face(2); lift = 1; arm = -.7 + Math.sin(time * 6) * .3; b.x += (A.x - b.x) * Math.min(1, dt * 3); b.z += (A.z - b.z) * Math.min(1, dt * 3); if (hard && b.age % 2.6 < dt && b.age > 1) two.pool(P.x, P.z, 1.1, 14, 1.6);
          if (P.chan) { const i = plateAt(P.x, P.z); if (i !== P.chan.i) P.chan = null; else if ((P.chan.t += dt / 1.1) >= 1) { P.chan = null; if (i === b.still) { flag.visible = true; flag.position.set(PL[i].x, A.y + plates[i].off, PL[i].z); sfx('settle'); G.shake(.3); b.st = 'open'; b.t = 7.5; toast('基準が決まった。いまのうちに打て'); break; } b.miss++; b.t -= 1.2; sfx('down'); G.shake(.2); toast('この石も動いている。別の石だ'); } }
          if (b.t <= 0) { P.chan = null; b.miss++; sfx('slam'); G.shake(.6); G.burst(P.x, P.y + .6, P.z, '#e9dcc4', 26, 6, 5); G.hurtHero(24, b.x, b.z); toast('印を立てられず、足場が大きく揺れた'); b.st = 'open'; b.t = 2.4; } break;
        case 'open': sy = .86; arm = .7; if (b.t <= 0) { b.st = 'stalk'; b.t = 1; flag.visible = false; sfx('down'); if (hard && !b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('i', A.x + s * 9, A.z + 3); f.st = 'chase'; f.t = 1.4; f.minion = true; } } } break;
      }
      const dx = P.x - b.x, dz = P.z - b.z, m = hyp(dx, dz) || .01; if (m < 1.75) { P.x = b.x + dx / m * 1.75; P.z = b.z + dz / m * 1.75; }
    }
    plates.forEach((p, i) => { const move = shift && i !== b.still, want = move ? REST[i] + Math.sin(b.age * (1.7 + i * .23) + i * 1.9) * .75 : b.st === 'open' ? .5 : REST[i]; p.off += clamp(want - p.off, -dt * 2.6, dt * 2.6); if (p.kick > 0) { p.kick = Math.max(0, p.kick - dt); p.hop = Math.sin(p.kick / .5 * Math.PI) * .9; } else p.hop = 0; p.group.position.y = A.y + p.off + p.hop; p.halo.visible = shift && i === b.still && b.age > (b.calls === 1 ? 2.6 : b.miss > 0 ? 4.5 : 99); if (p.halo.visible) p.halo.scale.setScalar(1 + Math.sin(time * 7) * .06); if (move && live && Math.random() < dt * 2) G.burst(PL[i].x + (Math.random() - .5) * 4, A.y + .2, PL[i].z + (Math.random() - .5) * 4, '#c9bfa0', 2, 1.5, 1.5); });
    b.y = A.y; b.lift += (lift * .7 - b.lift) * Math.min(1, dt * 4); b.arm += (arm - b.arm) * Math.min(1, dt * 10); b.spin = Math.max(0, b.spin - dt * 1.8); const g = moto.group, k = b.hitT > 0 ? 1.05 : 1; g.position.set(b.x, b.y + b.lift, b.z); g.rotation.y = b.yaw + (1 - (1 - b.spin) ** 2) * 6.28 * (b.spin > 0 ? 1 : 0); g.scale.setScalar(k); moto.top.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); moto.top.rotation.z = b.st === 'open' ? Math.sin(time * 9) * .06 : Math.sin(time * 1.4) * .03; moto.arms.forEach((a, i) => { a.rotation.z = -b.arm * .55 + Math.sin(time * 2 + i) * .06; a.scale.setScalar(1 + b.spin * .7); }); moto.core.visible = b.st === 'open'; moto.core.rotation.y = time * 4;
  }
  const plant = () => { if (P.chan) return; const i = plateAt(P.x, P.z); if (i < 0) return; P.chan = { t: 0, i, stop: '印が倒された' }; sfx('build'); };
  function endBoss() { two.endBoss(); heroY = null; if (made) { flag.visible = false; plates.forEach((p, i) => { p.halo.visible = false; p.kick = p.hop = 0; p.off = REST[i]; p.group.position.y = A.y + p.off; }); moto.group.position.set(A.x, A.y, A.z); moto.group.scale.setScalar(1); moto.top.scale.setScalar(1); moto.core.visible = false; moto.arms.forEach(a => a.scale.setScalar(1)); } P.chan = null; }
  const calmAll = () => G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); });
  const meet = () => G.act(async () => { const S = G.S; calmAll(); P.x = A.x - 1.5; P.z = A.z + 9.6; P.y = W.height(P.x, P.z); P.yaw = Math.PI - .15; startBoss(); G.boss.yaw = 0; stand(P.x - 1.7, P.z + .3, Math.PI); G.setCut(A.x + (G.tall ? 3 : 5), A.y + 3.4, A.z + (G.tall ? 14 : 12), A.x, A.y + 2, A.z, true); sfx('slam'); G.shake(.4); await say(S.tips.moto ? X.boss.slice(3) : X.boss); S.tips.moto = 1; S.hp = G.maxHp(); S.food = Math.max(S.food, 3); free(); G.boss.t = 1.6; G.bossBar(true); audio.battle = true; await banner('ゼロを名乗る者 モトイ', '動いていない石に、印を立てる', 1900); });
  function winBoss() {
    if (G.boss.kind !== 'moto') return two.winBoss(); const b = G.boss, S = G.S.sea3; S.miss = b.miss; G.burst(b.x, A.y + 2, b.z, '#e9dcc4', 60, 9, 8); G.endBoss(); moto.group.visible = true; calmAll(); sfx('settle'); S.boss = true; S.step = 'stone';
    return G.act(async () => { await fast(400); P.x = A.x + 1.9; P.z = A.z + 3.4; P.y = ground(P.x, P.z); P.yaw = Math.PI + .5; stand(A.x - 1.6, A.z + 3.2, Math.PI - .45); G.setCut(A.x + (G.tall ? 2.6 : 4), A.y + 2.6, A.z + (G.tall ? 9 : 7.4), A.x, A.y + 1.8, A.z); await say(X.won.slice(0, 3)); sfx('down'); G.burst(A.x, A.y + 1, A.z, '#c9bfa0', 40, 5, 4); sync(); await say(X.won.slice(3)); free(); G.gain(260); W.setSurvey(4, A.x, A.z, 15, 0); toast('標石の高さを測ろう'); });
  }

  // ---- 高さを運ぶ ----
  const measure = k => G.act(async () => {
    const p = spot(k), S = st(), y = W.height(p.x, p.z), tool = makeLevelTool(), prev = ORDER[ORDER.indexOf(k) - 1] || 'q0', dh = topH(k) - topH(prev), last = k === 'q4', o = last ? 2 : 1.35; P.x = p.x + o + .7; P.z = p.z + 1.7; P.y = ground(P.x, P.z); P.yaw = Math.atan2(-1.9, -1.5); tool.position.set(p.x + o, ground(p.x + o, p.z + 1.1), p.z + 1.1); tool.rotation.y = P.yaw; sea.add(tool); stand(p.x - 1.7, p.z + 1.3, Math.atan2(1.7, -1.3)); G.setCut(p.x + 3.8, y + 2.7, p.z + 5.4, p.x + .4, y + 1, p.z);
    G.pole.removeFromParent(); scene.add(G.pole); G.pole.position.set(p.x, y + (last ? 1.6 : .1), p.z); G.pole.rotation.set(0, .7, 0); await say(last ? X.stone : X[k]); const bs = clamp(1.35 + Math.abs(dh * 7.7 % 1) * .5 + Math.max(0, dh), .5, 4.4), fs = clamp(bs - dh, .4, 4.7); G.mode = 'survey'; const mm = await startRod(SPOT7[k], bs, fs); G.mode = 'talk'; S.got[k] = mm; S.err = sum(); const v = topH(k) - ZT + S.err / 1000;
    if (!last) { G.setCut(p.x + 9, y + 11, p.z + 15, p.x, y, p.z); G.survey(1 + ORDER.indexOf(k), p.x, p.z, mm <= 3 ? 17 : mm <= 8 ? 15.5 : 14); G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - p.x, f.z - p.z) < 13) G.settle(f, true); }); } marks[k].beam.visible = false; sfx('settle'); await banner(SPOT7[k], `町のゼロから ${num(v)}m　読みの誤差 ${mm}mm`, 2900); sea.remove(tool); G.holdPole(); G.gain(mm <= 3 ? 55 : mm <= 8 ? 42 : 30); G.setCut(P.x + 2.4, P.y + 2, P.z + 3.6, P.x - .3, P.y + 1, P.z);
    if (!last) { await say(X[k + 'b'](yomi(v))); free(); sync(); toast(k === 'q3' ? '声のするくぼみへ' : `次は、${SPOT7[next()]}`); return; }
    W.setSurvey(5, 0, 0, 200, 0); await say(X.stone2(yomi(v)).slice(0, 1)); S.step = 'rock'; S.left = RUN; sync(); G.setCut(A.x + 9, A.y + 9, A.z - 13, A.x - 4, A.y, A.z + 16, true); audio.roar = .8; sfx('splash'); G.shake(.3); await say(X.stone2(yomi(v)).slice(1)); free(); P.yaw = Math.PI; G.view.yaw = 0; G.cutTo(null); toast('灯りの見える、沖の岩まで走れ');
  });
  const readKui = i => G.act(async () => { const S = st(), [x, z] = EBB.kui[i]; G.lookAtNpc({ x, z }); G.setCut(x + (P.x - x) * .4 + 1.6, W.height(x, z) + 2.1, z + (P.z - z) * .4 + 2.6, x, W.height(x, z) + 1.4, z); if (!S.kui.length) await say([['me', '砂に杭が立っている。潮の高さを刻んだ線の上に、小さな字があった。']]); await say([['memo', KUI[i]]]); if (!S.kui.includes(i)) { S.kui.push(i); G.gain(35); sfx('pick'); sync(); toast(`先生の杭 ${S.kui.length}/7`); } });

  // ---- 話の流れ。どれも act の中から呼ぶ ----
  async function start() { await say(X.start); G.S.sea3 = { step: 'two', seen: [], got: {}, kui: [], left: TIME, boss: false, err: 0, miss: 0, swept: 0, zero: null }; await fade(true); G.placeAll(); join(P.x + 1.1, P.z + .8); two.hold = null; two.phase = 96; G.setCut(-30, 8, 12, -8, 1.5, 24, true); await fade(false); await banner('第三章　はじまりの点', '第二部　海のゼロ', 3200); G.cutTo(null); toast('ハマとオキに、下げ振りを見せよう'); }
  async function show(k) { const S = st(); two.beside(npc[k]); await say(X[k]); if (!S.seen.includes(k)) S.seen.push(k); free(); G.gain(60); sfx('good'); if (S.seen.length < 2) { G.placeAll(); return toast(X.half[k]); } await say(X.both); await page(); }
  async function page() {
    const keep = { x: P.x, z: P.z, yaw: P.yaw }, past = v => document.body.classList.toggle('past', v); await fade(true); initPort(); P.x = PED.x - 9; P.z = PED.z + 3; G.setHero('none'); for (const k in npc) npc[k].hide = true; npc.nami.ally = false; land.visible = true; folk.forEach(f => f.h.group.visible = false); staff.visible = false; if (board) board.g.visible = false; two.hold = tide.y = LOWT; past(true);
    at('isana', PED.x + 1.7, PED.z + 1.1, -2.1); const eye = () => G.setCut(PED.x + (G.tall ? 1.4 : 2.6), 3.1, PED.z + (G.tall ? 8.6 : 6), PED.x + (G.tall ? .5 : .1), 1.7, PED.z, true); eye(); await fast(200); await fade(false); await say(X.page); at('daiku', PED.x - 1.9, PED.z + 1.3, 1.9); await say(X.daiku.slice(0, 1)); G.setCut(PED.x + .9, 2.6, PED.z + 4.4, PED.x - 1.5, 1.6, PED.z + 1, false); await say(X.daiku.slice(1, 2)); G.setCut(PED.x + 4.2, 2.5, PED.z + 3.4, PED.x + 1.2, 1.7, PED.z + .9, false); await say(X.daiku.slice(2)); await say(X.sink.slice(0, 2));
    await fade(true); npc.daiku.hide = true; W.dark.night = W.dark.far = W.dark.moon = 1; const y0 = stoneP.position.y; stoneP.position.set(-40.4, W.height(-40.4, -22.2) + .1, -22.2); stoneP.rotation.x = -.35; at('isana', -42.6, -20.4, Math.PI * .72); G.setCut(...(G.tall ? [-36.2, 3.4, -13.4, -41.4, .1, -21] : [-37.4, 2.2, -16.4, -41, .3, -21.4]), true); await fast(200); await fade(false); sfx('build'); await say(X.sink.slice(2)); await fade(true); stoneP.position.set(PED.x, y0, PED.z); stoneP.rotation.x = 0; past(false); W.dark.night = W.dark.far = W.dark.moon = 0; G.setHero('hero'); G.holdPole(); P.x = keep.x; P.z = keep.z; P.yaw = keep.yaw; P.y = floor(P.x, P.z, P); G.placeAll(); { const [x, z] = level(); join(x, z); } G.lookAtNpc(npc.nami); G.snap(); await fade(false); await say(X.after);
    await fade(true); st().step = 'night'; two.hold = tide.y = -3; mood(); P.x = -2; P.z = 22.6; P.yaw = Math.PI; P.y = floor(P.x, P.z, P); G.view.yaw = .5; G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); G.placeAll(); join(-3.3, 23.2, Math.PI); G.setCut(-20, 6, 14, -44, -1.5, -20, true); await fast(300); await fade(false); sfx('settle'); await say(X.night); G.cutTo(null); toast('溝の終わりから、沖へ下りよう');
  }
  const down = () => G.act(async () => { if (done()) { two.hold = null; await G.travel('ebb', gate.x, gate.z - 1, Math.PI); return toast('あの夜の、海の底。杭の文字を読み返せる'); } if (step() === 'carry') { await G.travel('ebb', gate.x, gate.z - 1, Math.PI); return toast('海の底へ戻ってきた'); } G.lookAtNpc(npc.nami); await say(X.down); st().step = 'carry'; st().left = TIME; await G.travel('ebb', gate.x, gate.z - 1, Math.PI); stand(P.x + 1.4, P.z + .4, Math.PI); G.setCut(gate.x + (G.tall ? 4 : 7), 2.6, gate.z + 7, -9, -5.2, 42, true); sfx('settle'); await banner('海の底', '十九年にいちどの大潮', 2800); await say(X.arrive.slice(0, 2)); G.setCut(-3, 5.5, 20, 0, 2.6, -60, true); await fast(700); await say(X.arrive.slice(2, 3)); G.setCut(gate.x + 2.4, W.height(gate.x, gate.z) + 2.2, gate.z + 2.8, gate.x + .4, W.height(gate.x, gate.z) + 1, gate.z - 1, true); await say(X.arrive.slice(3)); free(); G.cutTo(null); toast('海藻の林で、高さを測ろう'); });
  const up = () => G.act(async () => { await G.travel('port', DROP.x + 1.5, DROP.z - .6, .9); });
  const reach = () => G.act(async () => { const S = st(); S.step = 'sensei'; S.reached = 1; G.placeAll(); G.setCut(EBB.sensei.x + 5.5, 5.4, EBB.sensei.z + 6.5, EBB.sensei.x, 3.2, EBB.sensei.z - 1); sfx('settle'); await say(X.reach); W.setSurvey(6, R.x, R.z, 16, 0); toast('先生に話しかけよう'); });
  async function meetIsana() {
    const S = st(), I = npc.isana, y = W.height(I.x, I.z); P.x = I.x + 1.9; P.z = I.z + 1.7; P.y = ground(P.x, P.z); P.yaw = Math.atan2(I.x - P.x, I.z - P.z); stand(I.x - 1.5, I.z + 1.9, Math.PI - .7); const eye = snap => G.setCut(I.x + (G.tall ? .6 : 1.4), y + 2.3, I.z + (G.tall ? 7.6 : 6.2), I.x + .1, y + (G.tall ? .7 : 1), I.z, snap); eye(); I.yaw = I.base = Math.PI - .4; await say(X.meet.slice(0, 4)); I.base = .2; await say(X.meet.slice(4, 8)); G.setCut(I.x - .8, y + 1.9, I.z + 4, I.x + .2, y + 1.15, I.z); await say(X.meet.slice(8, 10)); eye(); await say(X.meet.slice(10));
    const i = await ask(X.showQ.map((q, j) => [j, q]), '先生に'); await say(X.show[i](JOINT[G.S.sea.joint]?.name || '三段の石', { naosu: '町の数字に直す', narabe: '二つの数字を並べる', sen: '赤い線を引く' }[G.S.sea2.tell] || '二つの数字を並べる')); S.shown = i; G.setCut(I.x + 2.3, y + 2, I.z + 5, I.x - .7, y + 1, I.z + .9); await say(X.answer);
    await fade(true); S.dawn = 1; mood(); goalY = tide.y = -1.4; boats.forEach((b, j) => { b.visible = true; b.userData = { x: j ? 13 : -15, z: -32 + j * 3, t: 0, tx: (j ? 6 : -7.2) * (G.tall ? .74 : 1), tz: -45.6 + j * .8 }; }); for (const [k, j] of [['yodo', 0], ['oki', 1]]) { at(k, 0, 0, 0); npc[k].boat = j; } sail(0); G.setCut(-.6, y + (G.tall ? 6.4 : 4.4), G.tall ? -68 : -66, -.6, -.6, -46, true); await fast(300); await fade(false); sfx('splash'); await say(X.dawn.slice(0, 4)); G.setCut(I.x + 1, y + 2.2, I.z + 5.4, I.x, y + 1, I.z); await say(X.dawn.slice(4));
    await fade(true); goalY = null; for (const k of ['yodo', 'oki']) { npc[k].boat = null; npc[k].fix = null; } boats.forEach(b => b.visible = false); S.step = 'gather'; S.dawn = 0; P.x = PED.x + 1.9; P.z = PED.z + 5; P.yaw = Math.PI + .4; await wait(30); G.enterArea('port'); G.S.hp = G.maxHp(); G.setCut(PED.x + (G.tall ? 5 : 8), 4.6, PED.z + (G.tall ? 13 : 11), PED.x, 1.2, PED.z, true); await fast(300); await fade(false); await say(X.lift); G.view.yaw = .4; G.cutTo(null); toast('みんなの考えを聞いて、石の前へ');
  }
  function sail(dt) { boats.forEach((b, j) => { if (!b.visible) return; const u = b.userData; u.t += dt; const k = W.smooth(0, 7, u.t), x = lerp(u.x, u.tx, k), z = lerp(u.z, u.tz, k), y = tide.y - .1 + Math.sin(u.t * 1.5 + j) * .06; b.position.set(x, y, z); b.rotation.set(0, Math.atan2(u.tx - u.x, u.tz - u.z), Math.sin(u.t * 1.2 + j) * .04); const n = npc[j ? 'oki' : 'yodo']; n.x = x; n.z = z; n.fix = y + .4; n.base = Math.atan2(R.x - x, R.z - z); }); }
  const decide = () => G.act(async () => {
    const S = st(); P.x = PED.x + 1.5; P.z = PED.z + 3.7; P.y = floor(P.x, P.z, P); P.yaw = Math.PI + .4; const eye = snap => G.setCut(PED.x + (G.tall ? 3.4 : 5), 3.7, PED.z + (G.tall ? 10.4 : 8.4), PED.x + .1, G.tall ? 1.1 : 1.4, PED.z, snap); eye(); await say(X.choose); const k = await ask(Object.entries(ZERO).map(([v, z]) => [v, z.name, z.note]), 'ゼロを、どこにする'); await fade(true); S.zero = k; sync(); P.x = PED.x - 2.7; P.z = PED.z + 4.5; P.yaw = Math.PI - .7; G.S.hp = G.maxHp(); eye(true); await fade(false); sfx('level'); G.burst(PED.x, 2.6, PED.z, '#e2d6b8', 24, 4, 4); await banner(ZERO[k].name.replace(/にする$|を決める$/, ''), ZERO[k].board.join('　'), 2800); toast(ZERO[k].gift); G.setCut(...(G.tall ? [PED.x + 2.2, 3, PED.z + 8, PED.x - .3, 1.3, PED.z + 1.6] : [PED.x + 1.6, 2.5, PED.z + 5.2, PED.x - .1, 1.4, PED.z + .8])); await say(X.chosen[k].slice(0, 1)); eye(); await say(X.chosen[k].slice(1));
    await fade(true); folk.forEach(f => f.h.group.visible = false); for (const n of ['yodo', 'hama', 'saza', 'oki']) npc[n].hide = true; at('isana', PED.x + 1.5, PED.z + .9, -2.1); at('nami', PED.x + 2.3, PED.z + 2.3, -2.4); P.x = PED.x - .9; P.z = PED.z + 3.6; P.yaw = 2.6; W.dark.night = W.dark.dawn = 1; G.setCut(PED.x + (G.tall ? 1.6 : 3.2), 3.2, PED.z + (G.tall ? 10.6 : 7), PED.x + (G.tall ? .3 : .5), 1.4, PED.z, true); await fast(300); await fade(false); await say(X.last.slice(0, 6)); two.hold = tide.y; goalP = .2; G.setCut(PED.x + (G.tall ? 7 : 11), 6.5, PED.z + (G.tall ? 17 : 15), PED.x, .8, PED.z, false); await fast(1500); await say(X.last.slice(6)); await fast(900); S.step = 'done'; W.dark.night = W.dark.dawn = 0;
    const S1 = G.S.sea, S2 = G.S.sea2; await G.finish(X.epilogue[k], '第二部「海のゼロ」は、これでおわり。', '第二部 第三章 おわり', [['海の底までの誤差', `${Math.max(1, Math.abs(S.err))}mm`], ['先生の杭', `${S.kui.length}/7本`], ['印の立て直し', `${S.miss}回`], ['潮に流された', `${(S1?.swept || 0) + S.swept}回`], ['橋のつなぎ方', JOINT[S1?.joint]?.name || 'なし'], ['嵐の知らせ', TELL[S2?.tell]?.name || 'なし'], ['ゼロの場所', ZERO[k].name.replace(/にする$|を決める$|残して、換算表を立てる$/, '')], ['測量士レベル', G.S.lv]]); goalP = null; two.hold = null; two.phase = 98; P.x = -13; P.z = 2; P.y = W.height(P.x, P.z); P.yaw = .3; mood(); G.placeAll();
  });
  let goalP = null;

  // ---- 人と物の置き場所 ----
  function place() {
    for (const k of ['isana', 'daiku']) npc[k].hide = true; for (const k of ['yodo', 'oki']) npc[k].fix = npc[k].boat = null; two.place(); if (here()) { document.body.classList.add('port'); for (const k in npc) npc[k].hide = true; npc.nami.ally = false; sync(); if (!done()) join(); if (step() === 'sensei') at('isana', EBB.sensei.x, EBB.sensei.z, Math.PI - .4); return; }
    sea.visible = false; if (!on() || !port()) { land.visible = false; if (!port()) { sky.visible = false; W.dark.moon = 0; } return; } sync(); const s = step(), z = st().zero;
    if (s === 'two') { at('oki', 8.2, -46.8, .5); at('yodo', 9.3, 26.2, .4); at('hama', -20, 32.4, 2.9); at('saza', 1.2, 21, 2.8); join(); }
    if (eve()) { at('hama', -6, 24.4, 3); at('saza', .6, 21, 3); at('yodo', 4.4, 24, 3); npc.oki.hide = true; join(); }
    if (s === 'gather') { const Y = (n, x, dz, y) => at(n, PED.x + x, PED.z + dz, y); Y('isana', 2.1, -.6, -1.3); Y('nami', 3.1, .7, -1.8); Y('yodo', -2.4, 2.3, 2.3); Y('hama', -3.4, .8, 1.8); Y('oki', 3.9, 2.4, -2.1); Y('saza', -.6, -2.6, .2); }
    if (s === 'done') { at('isana', 23.2, -43, -.6); at('nami', 21.2, -43.8, .9); at('oki', z === 'atara' ? -1.4 : 8.2, z === 'atara' ? -44.4 : -46.8, .4); at('yodo', ...(z === 'ryo' ? [BX - .9, -4, .3, true] : z === 'atara' ? [PED.x + 3, PED.z + 1.6, -2] : [9.3, 26.2, .4])); at('hama', -20, 32.4, 2.9); at('saza', ...(z === 'ryo' ? [BX + .8, -5.6, -.4, true] : [1.2, 21, 2.8])); }
  }
  function enterPort() {
    if (here()) { init(); heroY = null; const S = st(); if (!S) return; W.setSurvey(0, gate.x, gate.z, 15, 0, true); ORDER.forEach((k, i) => { if (S.got[k] != null) W.setSurvey(1 + i, spot(k).x, spot(k).z, k === 'q4' || S.got[k] <= 3 ? 17 : 15, 0, true); }); if (S.boss) W.setSurvey(4, A.x, A.z, 15, 0, true); if (S.got.q4 != null) { W.setSurvey(5, 0, 0, 200, 0, true); W.setSurvey(6, R.x, R.z, 16, 0, true); } tide.y = levelOf(); if (S.step === 'carry' && S.got.q3 != null && hyp(P.x - A.x, P.z - A.z) < 11) [P.x, P.z] = back(); mood(); return; }
    two.enterPort(); if (!on()) return mood(); if (eve()) two.hold = tide.y = -3; if (step() === 'gather') two.hold = tide.y = LOWT; mood();
  }
  const cross = p => { const isle = p.z < -30, u = two.high(P) && two.deckAt(P.x, P.z) != null; if (isle && !u && P.z > 0) return P.z > 21.4 && Math.abs(P.x - BX) < 2.4 ? [BX, 10] : [BX, 25.5]; if (!isle && !u && P.z < -36 && P.x > -16) return Math.abs(P.x - BX) < 2.4 ? [BX, -30] : [BX, -42]; if (u) return isle ? [BX, -42] : [BX, 25.5]; return [p.x, p.z]; };

  const over = {
    ally, stepAlly, POWER, makeFoe, stepFoe, stepBoss, winBoss, endBoss, floor, move, place, enterPort, EBB, plates, ORDER, DROP, PED,
    spawns: () => here() ? done() || st()?.boss ? [] : SPAWN7 : on() ? [] : two.spawns(), calm: () => here() ? done() || !!st()?.boss : on() || two.calm(), wade: () => here() ? tide.y - P.y > .3 ? .6 : 1 : two.wade(),
    respawn: boss => here() ? boss ? [EBB.q3.x + 1.5, EBB.q3.z + 1] : back() : two.respawn(boss), refuge: b => b.kind === 'moto' ? [[PL[b.still].x, PL[b.still].z]] : two.refuge(b),
    get left() { return st()?.left; }, set left(v) { st().left = v; },
    update(dt) {
      if (sky.visible) { const f = G.mode === 'play' ? P : W.uniforms.uHero.value; sky.position.set(f.x + 58, 37, f.z - 122); sky.lookAt(f.x, 4, f.z); }
      two.update(dt); if (port()) { if (goalP != null) two.hold += clamp(goalP - two.hold, -dt * .5, dt * .5); if (step() === 'gather') folk.forEach(f => f.h.walk(dt, 0)); return; } if (!here()) return;
      const S = st(), s = step(), time = W.uniforms.uTime.value, live = G.mode === 'play'; const want = levelOf(); tide.y += clamp(want - tide.y, -dt * 3, dt * (s === 'rock' ? .5 : .8)); sail(dt); audio.roar = s === 'rock' ? .55 : .12 + .06 * Math.sin(time * .5);
      for (const k of ORDER) if (marks[k].beam.visible) marks[k].beam.material.opacity = .26 + Math.sin(time * 2.5) * .1; kui.forEach((m, i) => { m.sign.visible = hyp(G.cam.position.x - EBB.kui[i][0], G.cam.position.z - EBB.kui[i][1]) > 5; }); beacon.halo.scale.setScalar(6 + Math.sin(time * 2.1) * .5); if (!G.boss && moto.group.visible) { moto.group.rotation.y = Math.sin(time * .5) * .4; moto.arms.forEach((a, i) => { a.rotation.z = Math.sin(time * 2 + i) * .06; }); }
      const gy = ground(P.x, P.z); heroY = heroY == null || Math.abs(gy - heroY) > 3 ? gy : heroY + clamp(gy - heroY, -dt * 9, dt * 9);
      if (!live || G.boss) return; if (timed()) { const b = S.left; S.left = Math.max(0, S.left - dt); if (s === 'carry' && b > 60 && S.left <= 60) { toast('潮が戻りはじめた'); sfx('warn'); } if (S.left <= 0 || tide.y - P.y > .95) return void swept(); }
      if (s === 'carry' && S.got.q3 != null && !S.boss && hyp(P.x - A.x, P.z - A.z) < 9.8) return void meet(); if (s === 'rock' && hyp(P.x - R.x, P.z - R.z) < 9.5 && P.y > .4) return void reach();
    },
    near(add, D) {
      if (!here()) { if (!port() || !ready()) return two.near(add, D); two.near(add, D); if (!on()) return; const s = step(); if (!npc.isana.hide) add(D(npc.isana.x, npc.isana.z), 2.3, '話す', () => G.talkTo('isana')); if (s === 'gather') add(D(PED.x, PED.z + 1.6), 2.9, 'ゼロを決める', decide); if (eve() || s === 'done') add(D(DROP.x, DROP.z), 3, s === 'done' ? 'あの夜の海の底へ' : '海の底へ下りる', down); return; }
      const S = st(), s = step(), b = G.boss; if (b) { if (b.kind === 'moto' && b.st === 'shift' && plateAt(P.x, P.z) >= 0) add(.1, 1, P.chan ? '立てている…' : '印を立てる', plant); return; }
      if (s === 'carry' || s === 'done') add(D(gate.x, gate.z + 1.5), 3, '干潟へ戻る', up); const n = next(); if ((s === 'carry' && n && n !== 'q4') || (s === 'stone' && n)) add(D(spot(n).x, spot(n).z), n === 'q4' ? 3.9 : 3.3, '高さを測る', () => measure(n)); EBB.kui.forEach(([x, z], i) => { if (done() || !S.kui.includes(i)) add(D(x, z), 2.3, '杭を読む', () => readKui(i)); }); if (!npc.isana.hide) add(D(npc.isana.x, npc.isana.z), 2.6, '話す', () => G.talkTo('isana'));
    },
    async talk(k) {
      if (!ready() || !['yodo', 'hama', 'saza', 'nami', 'oki', 'isana'].includes(k)) return two.talk(k); if (!on()) { if (k !== 'nami') return two.talk(k); await start(); return true; } const S = st(), s = step(), e = X.end[k], rest = () => { if (k === 'hama' && (G.S.hp < G.maxHp() || G.S.food < G.maxFood())) { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('体力が戻り、むすびをもらった'); sfx('ok'); } };
      if (s === 'sensei' && k === 'isana') { await meetIsana(); return true; } if (s === 'gather') await say(X.think[k]); else if (s === 'done') await say(Array.isArray(e) ? e : e[S.zero]);
      else if (k === 'hama') { if (s === 'two' && !S.seen.includes('hama')) { rest(); await show('hama'); return true; } await say(s === 'two' ? X.hama1 : X.hama2); } else if (k === 'oki') { if (s === 'two' && !S.seen.includes('oki')) { await show('oki'); return true; } await say(X.oki1); } else await say(k === 'yodo' ? X.yodo[eve() ? 'night' : 'two'] : X[k] || X.nami); rest(); return true;
    },
    goal() {
      if (!ready()) return two.goal(); const S = st(), s = step(), boat = W.area === 'town' ? [-52, 9.2] : W.area === 'valley' ? [-49.5, 25.3] : [null]; if (!here() && !port()) return s === 'done' ? ['第二部 おわり。自由に歩ける', null] : [s ? '千杭の水路から舟で海へ' : '第二部 第三章　千杭の水路から舟で海へ', ...boat];
      if (!s) return ['ナミと話す(第三章へ)', npc.nami.x, npc.nami.z]; if (s === 'done') return ['第二部 おわり。自由に歩ける', null];
      if (port()) { if (s === 'two') { const p = ['hama', 'oki'].filter(k => !S.seen.includes(k)).map(k => [k, npc[k]]).sort((a, b) => hyp(P.x - a[1].x, P.z - a[1].z) - hyp(P.x - b[1].x, P.z - b[1].z))[0]; return p ? [p[0] === 'hama' ? '町のハマに下げ振りを見せる' : '島のオキに下げ振りを見せる', ...cross(p[1])] : ['ナミと頁を読む', null]; } if (s === 'gather') return ['石の前で、ゼロを決める', PED.x, PED.z + 1.6]; return ['溝の終わりから海の底へ', DROP.x, DROP.z]; }
      const n = next(), b = G.boss; if (b) { if (b.st === 'shift') return ['動いていない石に印を立てる', null]; return [b.st === 'open' ? 'モトイを打つ' : 'モトイの攻撃をかわす', b.x, b.z]; } if (s === 'rock') return ['潮が戻る前に、沖の岩へ', R.x, R.z + 2]; if (s === 'sensei') return ['先生と話す', npc.isana.x, npc.isana.z]; if (s === 'stone') return ['標石の高さを測る', A.x, A.z]; if (n === 'q4') return ['声のするくぼみへ', A.x, A.z]; return [`${SPOT7[n]}で高さを測る`, spot(n).x, spot(n).z];
    },
    hud() { if (!here()) return two.hud(); const S = st(), s = step(), c = $('tide'), run = timed() && !G.boss, l = Math.ceil(S?.left || 0), w = run ? `潮が戻るまで ${l >= 60 ? Math.floor(l / 60) + '分' : ''}${l % 60}秒` : G.boss ? '' : s === 'sensei' ? '潮が満ちてくる。岩の上は安全' : '潮は引いている'; c.querySelector('i').style.width = run ? clamp(1 - S.left / (s === 'rock' ? RUN : TIME), 0, 1) * 100 + '%' : '0%'; if ($('td').textContent !== w) $('td').textContent = w; c.className = run && S.left < 60 ? 'hot' : ''; },
    pins: () => here() ? [{ ...gate, name: '溝の終わり', done: true, note: num(topH('q0') - ZT) }, ...ORDER.filter(k => k !== 'q4' || st().boss).map(k => ({ ...spot(k), name: SPOT7[k], done: st().got[k] != null, note: st().got[k] != null ? num(topH(k) - ZT) : '' }))] : port() && on() ? [{ ...two.stones.bm1, name: '町の標石', done: true, note: '4.000' }, { ...two.stones.bm2, name: '島の標石', done: true, note: '4.120' }, ...(['gather', 'done'].includes(step()) ? [{ ...PED, name: '戻った標石', done: true }] : [{ ...DROP, name: '溝の終わり', done: false }])] : two.pins(),
    notes: () => { const S = on() && st(); if (!S) return two.notes(); return [['はじまりの点', [['ハマの頁', S.seen.includes('hama') ? '受けとった' : '？'], ['先生の居場所', S.seen.includes('oki') ? '沖の岩' : '？'], ...ORDER.map(k => [SPOT7[k], S.got[k] != null ? `${num(topHsafe(k))}　誤差${S.got[k]}mm` : '未測量']), ['ゼロの場所', S.zero ? ZERO[S.zero].name.replace(/にする$|を決める$/, '') : '未定']]], [`先生の杭 ${S.kui.length}/7`, KUI.map((t, i) => S.kui.includes(i) ? [`${i + 1}年目`, t.replace(/^.年目。/, '')] : ['？', '未発見'])], ...two.notes().slice(0, 1)]; },
  };
  // 別の土地にいても読めるように、海の底の高さは地形の式から出す
  const topHsafe = k => (k === 'q4' ? A.y + 1.27 * STONE : W.AREAS.ebb.height(spot(k).x, spot(k).z)) - ZT;
  return new Proxy(two, { get: (t, k) => k in over ? over[k] : t[k], set: (t, k, v) => { if (k in over) over[k] = v; else t[k] = v; return true; } });
}
