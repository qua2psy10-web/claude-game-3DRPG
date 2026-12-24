// 第二部「海のゼロ」第一章の進行。main.js から道具一式 G を受け取って動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M5 from './models5.js';
import { makeLevelTool } from './models2.js';
import { PORT, DECK, BX, tide, LOWT, HIGHT, outside } from './port.js';
import { Y, JOINT, SIGNS, ZT, kan } from './story5.js';
import { audio, sfx } from './audio.js';
import { $, ui, say, ask, toast, banner, fade, wait, startRod } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = W.lerp;
const CAST = ['yodo', 'hama', 'saza', 'nami', 'oki'], A = PORT.arena, ORDER = ['p1', 'p2', 'p3', 'bm2'], { bm1, bm2, pts, pier } = PORT;
export const BOAT = { x: -52, z: 9.2 };                 // 千杭の舟着き場
const WEST = { x: -49.5, z: 25.3 }, T = 100, SPOT = { p1: pts.p1, p2: pts.p2, p3: pts.p3, bm2 }, TOP = { bm1: 2, bm2: 2.6 };   // T: 潮のひと回り(秒)
export const SPAWN5 = [['c', -3, 3], ['c', -21, 5], ['j', -9, -10], ['c', -20, -7], ['c', -20, -27], ['j', -18, -20], ['c', 2, -22], ['c', 24, -8], ['j', 30, 0], ['c', 25, -24]];

export function sea1(G) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'port', solids = [], set = new THREE.Group(); set.visible = false; scene.add(set);
  for (const id of CAST) { const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const fresh = () => ({ step: 'yodo', got: {}, boss: false, joint: null, seen: [], swept: 0, err: 0 }), st = () => G.S.sea || fresh(), at = (n, x, z, y, deck = false) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; c.deck = deck; };
  const next = () => ORDER.find(k => st().got[k] == null), calm = () => !!st().boss;
  const ctl = { dry: false }; let made = false, joint = null, phase = 0, hold = null, shio = null, ped = null, first = true; const marks = {}, halos = [];

  // ---- 橋と舟着き場の床 ----
  const dz = DECK.hi - DECK.lo;
  function deckAt(x, z) {
    if (Math.abs(x - BX) > DECK.half + .25 || z > DECK.south || z < DECK.north) return null; const k = st().joint, { a, b, lo, hi } = DECK;
    if (k === 'saka' && z < b + 15 && z > b) return lo + dz * (b + 15 - z) / 15 + .05;
    if (k === 'ita' && z < a + .9 && z > b - .6) return lo + .17 + dz * (a + .9 - z) / (a - b + 1.5);
    if (z >= a) return lo; if (z <= b) return hi; return k === 'dan' ? lo + dz * Math.min(3, Math.floor(a - z) + 1) / 4 : null;
  }
  const high = e => e && (e === P ? P.y > 1.9 : e.deck), onPier = (x, z) => Math.abs(x - pier.x) < 1.25 && z > 8.9 && z < 17.6;
  function floor(x, z, e) { if (high(e)) { const d = deckAt(x, z); if (d != null) return d; } if (e && onPier(x, z) && (e !== P || P.y > .4)) return Math.max(1.02, W.height(x, z)); return W.groundY(x, z); }
  function move(e, nx, nz, r, hero) {
    const up = hero && high(P) && deckAt(e.x, e.z) != null, { a, b, south, north } = DECK;
    if (up) {   // 橋の上。欄干と切れ目で止まる
      if (nz < south - .4 && nz > north + .4) nx = clamp(nx, BX - 1.35, BX + 1.35); if (!st().joint) { if (e.z > a - .1) nz = Math.max(nz, a + .45); else nz = Math.min(nz, b - .45); }
    } else {
      const bad = (x, z) => outside(x, z) || (hero ? W.height(x, z) - e.y > 1.05 : W.height(x, z) > (e.kind === 'u' ? 4.6 : 1.25)) || (hero && P.y > 1.9 && z < south - .6 && z > north + .6 && Math.abs(x - BX) < 2);
      if (!(hero && onPier(nx, nz) && P.y > .4) && bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
      for (const l of [W.colliders, solids]) for (const c of l) { const dx = nx - c.x, d2 = nz - c.z, R = c.r + r; if (dx * dx + d2 * d2 < R * R) { const d = hyp(dx, d2) || .01; nx = c.x + dx / d * R; nz = c.z + d2 / d * R; } }
    }
    if (hero) for (const k of CAST) { const c = npc[k]; if (c.hide || c.ally || !!c.deck !== up) continue; const dx = nx - c.x, d2 = nz - c.z, d = hyp(dx, d2) || .01; if (d < .75) { nx = c.x + dx / d * .75; nz = c.z + d2 / d * .75; } }
    e.x = nx; e.z = nz;
  }

  // ---- 潮 ----
  const levelOf = t => { const u = (1 - Math.cos(t / T * Math.PI * 2)) / 2; return lerp(LOWT, HIGHT, W.smooth(.12, .88, u)); };
  const depth = () => tide.y - P.y, dry = () => P.y >= tide.y - .1;
  const SAFE = () => [{ x: 1, z: 19.5 }, { x: -20, z: 21.5 }, { x: 0, z: -42.5 }, ...Object.values(pts).map(p => ({ x: p.x + 1.4, z: p.z + 1 }))];
  function swept() {   // 満ち潮に流された
    return G.act(async () => { const S = st(); S.swept++; sfx('splash'); G.burst(P.x, tide.y, P.z, '#d9eef2', 26, 5, 5); await fast(250); await fade(true); G.S.hp = Math.max(1, G.S.hp - 8); const p = SAFE().sort((a, b) => hyp(a.x - P.x, a.z - P.z) - hyp(b.x - P.x, b.z - P.z))[0]; P.x = p.x; P.z = p.z; P.y = W.height(p.x, p.z); phase = T * .9; await fade(false); toast(S.swept < 3 ? '満ち潮に流された。次からは、高い州の上で「潮を待つ」' : '流されて、次の引き潮まで待った'); });
  }
  const letEbb = () => G.act(async () => { await fade(true); phase = T * .9; await fast(300); await fade(false); sfx('ok'); toast('潮が引いて、道が現れた'); });

  // ---- 効果: 足もとから上がる水の柱 ----
  const pools = [...Array(5)].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e0341f', transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide })), c = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1, 1, 12, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#bfe3ee', transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false })); m.visible = c.visible = false; m.renderOrder = c.renderOrder = 3; scene.add(m, c); return { on: false, m, c }; });
  function pool(x, z, t = 1.1, dmg = 14, r = 1.75) { const o = pools.find(o => !o.on); if (!o) return; const y = Math.max(G.floorY(x, z), tide.y) + .1; Object.assign(o, { on: true, x, z, t, max: t, dmg, r }); o.m.position.set(x, y, z); o.c.position.set(x, y - .1, z); o.m.scale.setScalar(r); o.m.visible = true; o.c.visible = false; }
  function stepFx(dt) { for (const o of pools) if (o.on) { const b = o.t; o.t -= dt; o.m.material.opacity = .2 + .35 * (1 - clamp(o.t / o.max, 0, 1)); if (b > 0 && o.t <= 0) { sfx('splash'); o.m.visible = false; o.c.visible = true; if (hyp(P.x - o.x, P.z - o.z) < o.r + .1) G.hurtHero(o.dmg, o.x, o.z); } if (o.t <= 0) { const k = -o.t / .45; o.c.scale.set(o.r * (1 - k * .3), 4.2 * Math.sin(Math.min(1, k) * Math.PI) + .01, o.r * (1 - k * .3)); if (k >= 1) { o.on = false; o.c.visible = false; } } } }
  function clearFx() { for (const o of pools) { o.on = false; o.m.visible = o.c.visible = false; } }

  // ---- 干潟の敵 ----
  const POWER = { c: { hp: 74, exp: 30 }, j: { hp: 62, exp: 34 } }, makeFoe = k => k === 'c' ? M5.makeKani() : M5.makeKurage();
  function stepFoe(f, dt, d, active, safe) {
    let nx = f.x, nz = f.z, sx = 1, sy = 1; const a = Math.atan2(P.x - f.x, P.z - f.z), face = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }, time = W.uniforms.uTime.value;
    const wet = tide.y - W.height(f.x, f.z) > .55 && !G.boss; if (P.y > 1.4 || wet) active = false;   // 満ち潮の間と、相手が橋の上のときはおとなしい
    if (f.kind === 'c') { f.m.body.rotation.x = 0; f.m.body.position.y = 0; }
    if (f.kind === 'j') f.lift = Math.max(0, tide.y - W.height(f.x, f.z)) + (f.st === 'tired' ? 0 : .55 + Math.sin(time * 2 + f.hx) * .16);
    switch (f.st) {
      case 'idle': f.yaw += dt * .35 * Math.sin(time * .3 + f.hz); if (hyp(f.x - f.hx, f.z - f.hz) > 3) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.4); if (active && d < 12 && !safe) { f.st = 'chase'; f.t = .7; } break;
      case 'chase': face(7); if (!active || d > 19 || safe) { f.st = 'idle'; break; }
        if (f.kind === 'c') { f.dir = f.dir || (f.hx > f.hz ? 1 : -1); go(f.yaw + 1.57 * f.dir, 2.2); if (d > 3.4) go(f.yaw, 2.6); if (f.t <= 0 && d < 5 && G.foes.filter(o => o.st === 'wind' || o.st === 'rush').length < 2) { f.st = 'wind'; f.t = .62; f.n = 2; sfx('warn'); } }
        else { go(f.yaw, d < 4.2 ? -2.4 : d > 7.5 ? 2.8 : 0); if (f.t <= 0 && d < 11) { f.st = 'wind'; f.t = .45; f.n = 2; sfx('warn'); } } break;
      case 'wind': if (f.kind === 'c') { face(f.t > .2 ? 9 : 0); sy = .7; sx = 1.18; if (f.t <= 0) { f.st = 'rush'; f.t = .4; f.hit = false; f.rd = f.yaw; f.yaw += 1.57; sfx('dodge'); } } else { face(4); sy = .8; sx = 1.15; if (f.t <= 0) { pool(P.x + P.mx * .28, P.z + P.mz * .28); if (--f.n > 0) f.t = .85; else { f.st = 'tired'; f.t = 2.4; } } } break;
      case 'rush': go(f.rd, 12.5); sx = 1.1; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(14, f.x, f.z); } if (f.t <= 0) { if (--f.n > 0) { f.st = 'wind'; f.t = .5; } else { f.st = 'tired'; f.t = 2; } } break;
      case 'tired': if (f.kind === 'c') { f.m.body.rotation.x = Math.PI; f.m.body.position.y = 1.15; sy = 1 + Math.sin(time * 18) * .05; } else { sy = .72; sx = 1.12; } if (f.t <= 0) { f.st = 'chase'; f.t = 1; f.dir = -(f.dir || 1); } break;
      case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .4; } break;
      default: f.st = 'chase'; f.t = .5;
    }
    return [nx, nz, sx, sy];
  }

  // ---- シオマネキ ----
  const BHP = 1900;
  function startBoss() { if (!shio) { shio = M5.makeShio(); scene.add(shio.group); } shio.group.visible = true; P.chan = null; hold = LOWT; G.boss = { kind: 'shio', name: 'シオマネキ', armored: '甲羅がかたい', ax: A.x, az: A.z, R: A.r, x: A.x, z: A.z - 3, y: 0, yaw: 0, st: 'stalk', t: 1.4, n: 0, max: BHP, hp: BHP, r: 2, hitT: 0, flip: 0, arm: 0 }; }
  const topOf = b => b.hp < b.max * .55 ? .62 : .14, refuge = b => PORT.rocks.filter(r => r[2] > topOf(b));
  function stepBoss(b, dt) {
    const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = b.hp < b.max * .55, d = hyp(P.x - b.x, P.z - b.z), face = r => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * r); }, go = (a, v) => { b.x += Math.sin(a) * v * dt; b.z += Math.cos(a) * v * dt; }; b.hitT = Math.max(0, b.hitT - dt); let arm = 0, sy = 1, up = LOWT;
    if (live) {
      b.t -= dt;
      switch (b.st) {
        case 'stalk': face(4); go(b.yaw + 1.57 * (b.n % 2 ? 1 : -1), 2.4); if (d > 6) go(b.yaw, 2.2); if (b.t <= 0) { b.n++; sfx('warn'); if (b.n % 3 === 0) { b.st = 'call'; b.t = 3; toast('潮が来る。光る岩に乗れ'); } else if (b.n % 3 === 1) { b.st = 'slam'; b.t = 1; } else { b.st = 'aim'; b.t = .85; b.k = hard ? 2 : 1; } } break;
        case 'slam': if (b.t > .35) { b.tx = P.x; b.tz = P.z; face(6); } G.showRing(b, b.tx, b.tz, 3); arm = b.t > .2 ? -1.1 : 1.2; if (b.t <= 0) { G.clearTele(b); sfx('slam'); G.shake(.45); G.burst(b.tx, W.height(b.tx, b.tz) + .3, b.tz, '#e2cf9e', 26, 7, 5); if (hyp(P.x - b.tx, P.z - b.tz) < 3.1) G.hurtHero(17, b.tx, b.tz); b.st = 'rest'; b.t = hard ? .6 : 1; } break;
        case 'aim': if (b.t > .28) face(8); G.showLane(b, 3, 11); sy = .88; if (b.t <= 0) { b.st = 'rush'; b.t = .55; b.hit = false; b.rd = b.yaw; b.yaw += 1.57; G.clearTele(b); sfx('dodge'); } break;
        case 'rush': go(b.rd, 17); if (!b.hit && d < 2.5) { b.hit = true; G.hurtHero(16, b.x, b.z); } if (b.t <= 0) { if (--b.k > 0) { b.st = 'aim'; b.t = .6; } else { b.st = 'rest'; b.t = 1; } } break;
        case 'rest': sy = .94; if (b.t <= 0) { b.st = 'stalk'; b.t = hard ? .7 : 1.2; } break;
        case 'call': face(2); arm = -.5 + Math.sin(time * 9) * .75; if (b.t < 1) up = topOf(b); if (b.t <= 0) { b.st = 'high'; b.t = 1.5; G.shake(.35); sfx('splash'); if (P.y < tide.y - .15) { G.hurtHero(24, b.x, b.z); G.burst(P.x, tide.y, P.z, '#d9eef2', 24, 5, 5); } } break;
        case 'high': arm = -.9; up = topOf(b); if (b.t <= 0) { b.st = 'open'; b.t = 7.5; sfx('settle'); toast('潮が引いて、ひっくり返った。いまのうちに打て'); } break;
        case 'open': if (b.t <= 0) { b.st = 'stalk'; b.t = 1; sfx('slam'); G.shake(.3); if (hard && !b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('c', A.x + s * 7, A.z + 2); f.st = 'chase'; f.t = 1.5; f.minion = true; } } } break;
      }
      const l = hyp(b.x - A.x, b.z - A.z); if (l > 8.6) { b.x = A.x + (b.x - A.x) / l * 8.6; b.z = A.z + (b.z - A.z) / l * 8.6; }
      const dx = P.x - b.x, d2 = P.z - b.z, m = hyp(dx, d2) || .01; if (m < 2.3 && b.st !== 'rush') { P.x = b.x + dx / m * 2.3; P.z = b.z + d2 / m * 2.3; }
      hold = hold + clamp(up - hold, -dt * 2.6, dt * 2.4);
    }
    b.flip += ((b.st === 'open' ? 1 : 0) - b.flip) * Math.min(1, dt * 7); b.arm += (arm - b.arm) * Math.min(1, dt * 12); b.y = W.height(b.x, b.z); const g = shio.group, k = b.hitT > 0 ? 1.05 : 1; g.position.set(b.x, b.y + b.flip * 2.9 + (b.flip > .8 ? Math.sin(time * 9) * .08 : 0), b.z); g.rotation.set(0, b.yaw, 0); shio.body.rotation.z = b.flip * Math.PI; g.scale.set(k, sy * k, k); shio.claw.rotation.z = -b.arm * .5; shio.claw.rotation.x = b.arm > .4 ? b.arm * .9 : 0; shio.core.visible = b.st === 'open'; shio.core.position.y = 1.6; shio.core.rotation.y = time * 4;
    halos.forEach((h, i) => { h.visible = ['call', 'high'].includes(b.st) && PORT.rocks[i][2] > topOf(b); h.scale.setScalar(1 + Math.sin(time * 7) * .08); });
  }
  function endBoss() { clearFx(); G.clearTele(null); hold = null; phase = 0; halos.forEach(h => h.visible = false); if (shio) shio.group.visible = false; }
  function meet() { return G.act(async () => { const S = G.S; hold = tide.y; P.x = A.x + 5; P.z = A.z + 8.6; P.y = W.height(P.x, P.z); P.yaw = Math.PI + .5; G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - A.x, f.z - A.z) < 17) G.settle(f, true); }); startBoss(); G.setCut(A.x + 8, 5, A.z + 15, A.x, 2.4, A.z - 2, true); sfx('slam'); G.shake(.5); G.burst(A.x, 0, A.z - 3, '#e2cf9e', 40, 7, 7); await say(S.tips.shio ? Y.boss.slice(0, 1) : Y.boss); S.tips.shio = 1; S.hp = G.maxHp(); S.food = Math.max(S.food, 3); G.boss.t = 1.6; G.bossBar(true); audio.battle = true; await banner('潮を招く者 シオマネキ', '光る岩に乗って潮をやり過ごし、引いたあとに打つ', 1900); }); }
  function winBoss() { const b = G.boss; G.burst(b.x, 2, b.z, '#e9b48a', 60, 9, 8); G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); G.S.sea.boss = true; sfx('settle'); return G.act(async () => { await fast(500); G.setCut(pts.p2.x + 6, 4.4, pts.p2.z + 9, pts.p2.x, .8, pts.p2.z, false); ped.visible = true; footing(); G.burst(pts.p2.x - 1, 1, pts.p2.z, '#e2cf9e', 24, 5, 4); await say(Y.won); G.gain(180); }); }

  // ---- 高さを運ぶ ----
  const topH = k => k === 'bm1' ? TOP.bm1 : k === 'bm2' ? TOP.bm2 : W.height(SPOT[k].x, SPOT[k].z);
  const sum = () => { const g = st().got; let e = 0; ORDER.forEach((k, i) => { if (g[k] != null) e += (i % 2 ? -1 : 1) * g[k]; }); return Math.round(e * .7); };   // 読みの誤差の足しあわせ(mm)
  const carried = k => topH(k) - ZT + (k === next() ? 0 : sum() / 1000);
  function measure(k) {
    const p = SPOT[k], S = st();
    return G.act(async () => {
      const y = W.height(p.x, p.z), tool = makeLevelTool(), prev = ORDER[ORDER.indexOf(k) - 1] || 'bm1', dh = topH(k) - topH(prev), o = k === 'bm2' ? 1.9 : 1.35, frame = () => { P.x = p.x + o + .7; P.z = p.z + 1.7; P.y = W.height(P.x, P.z); P.yaw = Math.atan2(-1.9, -1.5); tool.position.set(p.x + o, W.height(p.x + o, p.z + 1.1), p.z + 1.1); tool.rotation.y = P.yaw; G.setCut(p.x + 3.8, y + 2.7, p.z + 5.4, p.x + .4, y + .9, p.z); }; frame(); set.add(tool); const e = k === 'bm2' ? .95 : .1;
      G.pole.removeFromParent(); scene.add(G.pole); G.pole.position.set(p.x, y + e, p.z); G.pole.rotation.set(0, .7, 0); if (k === 'bm2') at('nami', p.x - 1.9, p.z + 1.1, .9); await say(k === 'bm2' ? Y.isle : Y[k]);
      const bs = clamp(1.35 + Math.abs(dh * 7.7 % 1) * .5 + Math.max(0, dh), .5, 4.4), fs = clamp(bs - dh, .4, 4.7); G.mode = 'survey'; const mm = await startRod(p.name || '島の標石', bs, fs); G.mode = 'talk'; S.got[k] = mm; S.err = sum();
      G.setCut(p.x + 9, y + 11, p.z + 15, p.x, y, p.z); if (marks[k]) marks[k].beam.visible = false; if (k !== 'bm2') { G.survey(2 + ORDER.indexOf(k), p.x, p.z, mm <= 3 ? 14 : mm <= 8 ? 12.5 : 11); G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - p.x, f.z - p.z) < 12) G.settle(f, true); }); } sfx('settle');
      await banner(p.name || '島の標石', `町のゼロから ${kan(topH(k) - ZT + S.err / 1000)}m　読みの誤差 ${mm}mm`, 2900); set.remove(tool); G.holdPole(); G.gain(mm <= 3 ? 40 : mm <= 8 ? 30 : 20);
      if (k !== 'bm2') { if (k === 'p2') G.setCut(p.x - .2, y + 2, p.z + 3.4, p.x - 1.6, y + .7, p.z - .3); else { P.y = W.height(P.x, P.z); G.setCut(P.x + 2.4, P.y + 2, P.z + 3.6, P.x, P.y + 1, P.z); } await say(Y[k + 'b']); return; }
      at('nami', p.x - 1, p.z + 2.3, 1.2); P.x = p.x + .9; P.z = p.z + 2.5; P.y = W.height(P.x, P.z); G.lookAtNpc(npc.nami); await say(Y.isle2(kan(4.6 + S.err / 1000))); await fade(true); S.step = 'join'; phase = T * .06; P.x = bm1.x + 2.1; P.z = bm1.z + 1.6; P.y = W.height(P.x, P.z); P.yaw = -2; at('nami', bm1.x - 1.7, bm1.z + 1.2, 1.2); at('yodo', bm1.x + .3, bm1.z + 2.6, Math.PI); G.setCut(bm1.x + (G.tall ? 1.6 : 3.4), 3.5, bm1.z - (G.tall ? 6.4 : 4.8), bm1.x + .2, G.tall ? 1.7 : 2.1, bm1.z + 1, true); await fast(300); await fade(false); const c = Math.max(1, Math.abs(S.err)); await banner('帰りの水準　ナミ', `行き +${(480 + S.err) / 1000 < 1 ? (.48 + S.err / 1000).toFixed(3) : ''}m　帰り −0.480m　食い違い ${c}mm`, 3200); await say(Y.back(c)); await fade(true); place(); await fade(false); toast('橋の切れ目で、つなぎ方を決めよう');
    });
  }
  const begin = () => G.act(async () => { G.setCut(bm1.x + 3, 3.1, bm1.z + 4.2, bm1.x, 1.5, bm1.z); P.x = bm1.x + 1.7; P.z = bm1.z + 1.3; P.yaw = -2.2; await say(Y.begin); st().step = 'carry'; phase = T * .97; sync(); toast('潮が引いているうちに、貝がらの州へ'); });

  // ---- 橋の切れ目 ----
  const mid = (DECK.a + DECK.b) / 2;
  const seeGap = () => G.act(async () => {
    const S = st(); P.x = BX - .7; P.z = DECK.a + 1.3; P.yaw = Math.PI; at('nami', BX + .5, DECK.b - 1.2, 0, true); npc.nami.hide = true; G.setCut(BX - (G.tall ? 11 : 7.5), G.tall ? 5 : 4.4, mid + (G.tall ? 3.4 : 1.5), BX, 3.2, mid + (G.tall ? .9 : 0)); G.pole.removeFromParent(); scene.add(G.pole); G.pole.position.set(BX - .3, DECK.lo, DECK.a + .3); G.pole.rotation.set(0, -.6, 0); await say(Y.gap); sfx('good'); await banner('橋の食い違い 0.480m', '島の床のほうが高い', 2800); await say(Y.gap2.slice(0, 1));
    npc.nami.hide = false; G.setCut(BX - 2.3, 4.7, DECK.a + 2.6, BX + .6, 4.1, DECK.b - 1.2); await say(Y.gap2.slice(1)); const i = await ask(Y.gapQ.map((q, j) => [j, q])); await say([...Y.gapA[i], ...Y.gap3]); G.holdPole(); S.step = 'begin'; npc.nami.hide = true; place(); toast('町の標石へ向かおう');
  });
  function putJoint(k) { if (joint) set.remove(joint); joint = M5.makeJoint(k); joint.position.x = BX; set.add(joint); }
  const join = () => G.act(async () => {
    const S = st(); P.x = BX + .7; P.z = DECK.a + 2; P.yaw = Math.PI; at('yodo', BX - .8, DECK.a + 1.1, 2.6, true); at('nami', BX + .2, DECK.b - 1.2, 0, true); const eye = () => G.tall ? G.setCut(BX - 1.1, 5.9, DECK.a + 7.4, BX, 3.2, mid) : G.setCut(BX - 2.7, 5, DECK.a + 4.4, BX + .1, 3.7, mid - .4); eye(); await say(Y.join); const k = await ask(Object.entries(JOINT).map(([v, j]) => [v, j.name, j.note]), 'どうつなぐ'); await fade(true); P.z = DECK.a + 5.6; at('yodo', BX - .9, DECK.a + 4.6, Math.PI, true); npc.nami.z = DECK.b - 2; putJoint(k); joint.position.y = 5; G.setCut(BX - (G.tall ? 13 : 9.5), 5.4, mid + 3.5, BX, 3.2, mid, true); await fade(false);
    let t = 0; await new Promise(r => { joint.tick = dt => { t += dt; joint.position.y = 5 * (1 - clamp(t / 1.5, 0, 1)) ** 2; if (t > 1.5) { joint.tick = null; r(); } }; }); joint.position.y = 0; S.joint = k; G.S.hp = G.maxHp(); sfx('level'); G.burst(BX, 3.6, mid, '#e2d6b8', 22, 4, 3); await banner(JOINT[k].name, JOINT[k].done, 3200); toast(JOINT[k].gift); eye(); P.z = DECK.a + 1.6; at('yodo', BX - .9, DECK.a + .7, 2.7, true); at('nami', BX + .3, DECK.b - .9, 0, true); await say(Y.after[k]);
    await fade(true); at('yodo', BX - .9, DECK.b - 4, 0, true); at('oki', BX + .9, DECK.a + 7.5, Math.PI, true); at('saza', BX - .8, DECK.b - 1.4, 0, true); at('hama', BX - .9, DECK.a + 6, Math.PI, true); at('nami', BX + 1, DECK.a + 1, -1.7, true); P.x = BX - .5; P.z = DECK.a + 1.9; P.yaw = 1.9; W.setSurvey(5, 0, 0, 200, 0, true); W.drawMap(); hold = LOWT; G.setCut(BX - (G.tall ? 17 : 14), 6, 7, BX, 2.6, mid - 1, true); await fade(false); sfx('settle'); await fast(1600); await say(Y.last.slice(0, 1)); G.lookAtNpc(npc.nami); await say(Y.last.slice(1, 5)); const q = pts.p2; G.setCut(q.x + 4.4, 3, q.z + 6.4, q.x - 1, .9, q.z, true); goalY = 1.75; await fast(2600); await say(Y.last.slice(5)); S.step = 'done';
    await G.finish(Y.epilogue[k], `橋は「${JOINT[k].name}」でつないだ。だが、二つの石の数字は、まだ合わない。`, '第二部 第一章 おわり', [['行きと帰りの食い違い', `${Math.max(1, Math.abs(S.err))}mm`], ['読みの平均誤差', `${Math.round(ORDER.reduce((s, k) => s + S.got[k], 0) / 4)}mm`], ['潮に流された', `${S.swept}回`], ['水の印', `${S.seen.length}/4つ`], ['つなぎ方', JOINT[k].name], ['測量士レベル', G.S.lv]]); goalY = hold = null; phase = 0; P.x = BX; P.z = DECK.a + 6; P.y = DECK.lo; G.placeAll();
  });
  let goalY = null;

  // ---- 土地の出入り、人の置き場所 ----
  function init() {
    if (made) return; made = true; const span = M5.makeSpan(); span.position.x = BX; set.add(span); for (const [s, c] of [[bm1, '#1f5c78'], [bm2, '#d5301f']]) { const g = M5.makeStone(c); g.position.set(s.x, W.height(s.x, s.z), s.z); set.add(g); }
    ped = M5.makePedestal(); ped.position.set(pts.p2.x - 1.7, W.height(pts.p2.x - 1.7, pts.p2.z - .4) - .12, pts.p2.z - .4); ped.rotation.y = .35; set.add(ped); for (const k in pts) { const m = marks[k] = M.makeMarker(); m.position.set(pts[k].x, W.height(pts[k].x, pts[k].z), pts[k].z); set.add(m); }
    for (const [x, z, y] of PORT.rocks) { const h = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.85, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })); h.position.set(x, y + .14, z); h.visible = false; h.renderOrder = 4; halos.push(h); set.add(h); }
  }
  function footing() { solids.length = 0; for (const s of [bm1, bm2]) solids.push({ ...s, r: 1.25 }); if (ped?.visible) solids.push({ x: ped.position.x, z: ped.position.z, r: 1.05 }); for (const z of [14, 5, -4, -17, -26, -34]) for (const x of [-1.2, 1.2]) solids.push({ x: BX + x, z, r: .32 }); }
  function sync() { const S = st(), n = S.step === 'carry' ? next() : null; for (const k in marks) { marks[k].visible = S.got[k] != null || (n === k && (k !== 'p2' || S.boss)); marks[k].beam.visible = n === k; } ped.visible = !!S.boss; footing(); }
  function enterPort() { init(); const S = st(); phase = T * .02; hold = goalY = null; tide.y = LOWT; if (S.joint && !joint) putJoint(S.joint); W.setSurvey(0, 2, 44, 33, 0, true); W.setSurvey(1, 8, -58, 21, 0, true); W.setSurvey(6, -36, 28, 17, 0, true); ['p1', 'p2', 'p3'].forEach((k, i) => { if (S.got[k] != null) W.setSurvey(2 + i, pts[k].x, pts[k].z, S.got[k] <= 3 ? 14 : 12.5, 0, true); }); if (S.joint) W.setSurvey(5, 0, 0, 200, 0, true); sync(); }
  function place() {
    const on = here(); set.visible = on; document.body.classList.toggle('port', on); for (const k of CAST) npc[k].hide = true; if (!on) { if (shio) shio.group.visible = false; return; } for (const k in npc) npc[k].hide = true; const S = st(), done = S.step === 'done'; sync();
    at('yodo', 9.3, 26.2, .4); at('hama', -20, 32.4, 2.9); at('saza', 1, 19.4, 2.6); at('oki', -1.4, -44.4, .4); at('nami', bm2.x - 2.2, bm2.z + 1.5, .6); if (S.step === 'join') { at('yodo', BX - .9, DECK.a + 1.2, 2.8, true); at('nami', BX + .5, DECK.b - 1.2, 0, true); } if (done) { at('saza', BX - 1, -30, .4, true); at('oki', -19.2, 29.6, -.5); }
  }
  const gate = () => G.act(async () => { const go = G.S.sea; if (!go) return start(); await G.travel('port', pier.x + .6, pier.z + .5, Math.PI - .7); });
  async function start(recap = false) {   // act の中から呼ぶ
    G.S.sea = G.S.sea || fresh(); await fade(true); G.setCut(P.x + 3, P.y + 3, P.z + 5, P.x, P.y + 1, P.z, true); if (recap) await say(Y.recap); await say(Y.letter); P.x = pier.x + .6; P.z = pier.z + .5; P.yaw = Math.PI - .7; G.view.yaw = -.7; await wait(30); G.enterArea('port'); P.y = W.height(P.x, P.z); G.setCut(-26, 8.5, 25, 6, 1.5, -12, true); await fade(false); await banner('第二部　海のゼロ', '第一章　合わない橋', 3200); await say(Y.arrive.slice(0, 1)); G.setCut(BX - 15, 5.5, 3, BX, 2.8, mid, true); await say(Y.arrive.slice(1)); G.cutTo(null); toast('橋役のヨドと話そう');
  }

  return {
    ctl, set, at, high, letEbb, pool, depth, dry, stones: { bm1, bm2 }, get hold() { return hold; }, set hold(v) { hold = v; }, spawns: () => calm() ? [] : SPAWN5,
    solids, POWER, makeFoe, stepNawa: stepFoe, stepFoe, stepBoss, winBoss, endBoss, clearFx, place, enterPort, floor, move, calm, here, meet, marks, deckAt, T, outside,
    start: r => G.act(() => start(r)), wade: () => here() && !(high(P) && deckAt(P.x, P.z) != null) && depth() > .3 ? .6 : 1,
    bonus: k => G.S.sea?.joint === k, get phase() { return phase; }, set phase(v) { phase = v; }, topOf, refuge,
    respawn: boss => boss ? [pts.p1.x + 1.5, pts.p1.z + 1] : [-18.6, 30.6],
    update(dt) {
      stepFx(dt); joint?.tick?.(dt); if (!here()) return; const live = G.mode === 'play', S = st(), time = W.uniforms.uTime.value;
      if (live && hold == null) { const b = phase; phase = (phase + dt) % T; if (b < T * .2 && phase >= T * .2 && P.z < 14 && P.y < 1.4) { toast('潮が満ちはじめた'); sfx('tick'); } }
      if (goalY != null) hold += clamp(goalY - hold, -dt * 1.5, dt * 1.5); tide.y = hold ?? levelOf(phase); audio.roar = .1 + .07 * Math.sin(time * .55);
      for (const k in marks) if (marks[k].beam.visible) marks[k].beam.material.opacity = .26 + Math.sin(time * 2.5) * .1;
      if (!live || G.boss) return; if (S.step === 'carry' && S.got.p1 != null && !S.boss && hyp(P.x - A.x, P.z - A.z) < 9.5 && P.y < 1.4) return void meet(); if (!ctl.dry && depth() > .95 && P.y < 1.9) swept();
    },
    near(add, D) {
      if (W.area === 'town') { if (G.S.stage >= 18) add(D(BOAT.x, BOAT.z), 3, '舟で海へ下る', gate); return; } if (!here() || G.boss) return; const S = st(), up = high(P), n = next();
      add(D(pier.x, pier.z), 2, '舟で千杭へ戻る', () => G.act(() => G.travel('town', BOAT.x + 1.4, BOAT.z + .8, 1.6)));
      for (const k of CAST) if (!npc[k].hide && !!npc[k].deck === !!(up && npc[k].deck) && !(S.step === 'join' && npc[k].deck)) add(D(npc[k].x, npc[k].z), 2.3, '話す', () => G.talkTo(k));
      if (up && S.step === 'gap') add(D(BX, DECK.a + 1), 2.6, '高さを比べる', seeGap); if (up && S.step === 'join') add(D(BX, DECK.a + 1.4), 3.2, 'つなぎ方を決める', join);
      if (S.step === 'begin') add(D(bm1.x, bm1.z), 3.4, 'ここから高さを運ぶ', begin); if (S.step === 'carry' && n && (n !== 'p2' || S.boss)) add(D(SPOT[n].x, SPOT[n].z), n === 'bm2' ? 3.4 : 3.2, '高さを測る', () => measure(n));
      for (const k in SIGNS) if (!S.seen.includes(k)) { const p = PORT.signs[k]; add(D(p.x, p.z), 2.8, '調べる', () => G.act(async () => { G.S.sea = st(); G.S.sea.seen.push(k); await say([['me', SIGNS[k][1]]]); G.gain(30); toast(`水の印 ${G.S.sea.seen.length}/4　${SIGNS[k][0]}`); })); }
      if (tide.y > -.55 && dry() && !up && P.z < 21 && P.z > -44) add(2.35, 3, '潮を待つ', letEbb);
    },
    async talk(k) {
      if (!CAST.includes(k)) return false; const S = G.S.sea = st(), done = S.step === 'done';
      if (k === 'yodo') { if (S.step === 'yodo') { await say(Y.yodo0); S.step = 'gap'; toast('橋の先まで歩いてみよう'); } else await say(done ? Y.yodo9 : S.step === 'gap' ? Y.yodo1 : Y.yodo2); }
      else if (k === 'nami') await say(done ? Y.nami9 : S.step === 'join' ? Y.nami2 : Y.nami1);
      else if (k === 'hama') { await say(done ? Y.hama2 : Y.hama); if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('汁で体力が戻り、むすびをもらった'); sfx('ok'); } }
      else if (k === 'saza') await say(done ? Y.saza2 : Y.saza); else await say(done ? Y.oki2 : Y.oki); return true;
    },
    goal() {
      const S = G.S.sea; if (!here()) { const w = W.area === 'town' ? [BOAT.x, BOAT.z] : W.area === 'valley' ? [WEST.x, WEST.z] : [null]; return [S?.step === 'done' ? '第二部 第一章 おわり。自由に歩ける' : '第二部　千杭の水路から舟で海へ', ...(S?.step === 'done' ? [null] : w)]; }
      const q = st(), n = next(); if (q.step === 'yodo') return ['橋役のヨドと話す', npc.yodo.x, npc.yodo.z]; const up = high(P);
      if (q.step === 'gap' || q.step === 'join') return [q.step === 'gap' ? '橋の先で高さを比べる' : '橋の切れ目でつなぎ方を決める', BX, up || P.z > 21 ? P.z > 21.5 && Math.abs(P.x - BX) > 1.5 ? 25 : DECK.a + 1.4 : 25];
      if (q.step === 'begin') return ['町の標石から始める', bm1.x, bm1.z]; if (q.step === 'done') return ['第二部 第一章 おわり。自由に歩ける', null];
      if (G.boss) { const b = G.boss; if (['call', 'high'].includes(b.st)) { const r = refuge(b).sort((a, c) => hyp(a[0] - P.x, a[1] - P.z) - hyp(c[0] - P.x, c[1] - P.z))[0]; return ['光る岩に乗る', r[0], r[1]]; } return [b.st === 'open' ? 'シオマネキを打つ' : 'シオマネキの攻撃をかわす', b.x, b.z]; }
      if (n === 'p2' && !q.boss) return ['沖の広い州へ', A.x, A.z]; return [n === 'bm2' ? '島の標石まで高さを運ぶ' : `${SPOT[n].name}で高さを測る`, SPOT[n].x, SPOT[n].z];
    },
    hud() {
      const c = $('tide'), u = clamp((tide.y - LOWT) / (HIGHT - LOWT), 0, 1), up = phase < T / 2, w = G.boss ? '' : u < .12 ? '引き潮。干潟を歩ける' : up ? u > .7 ? '満ち潮。干潟は沈んでいる' : '潮が満ちてくる' : u > .7 ? '満ち潮。もうすぐ引く' : '潮が引いていく';
      c.querySelector('i').style.width = u * 100 + '%'; if ($('td').textContent !== w) $('td').textContent = w; c.className = u > .45 ? 'hot' : '';
    },
    pins: () => here() ? [{ ...bm1, name: '町の標石', done: st().step !== 'yodo' && st().step !== 'gap' && st().step !== 'begin', note: '4.000' }, ...ORDER.map(k => ({ x: SPOT[k].x, z: SPOT[k].z, name: SPOT[k].name || '島の標石', done: st().got[k] != null, note: st().got[k] != null ? kan(topH(k) - ZT) : '' }))] : [],
    notes: () => { const S = G.S.sea; if (!S) return []; const r = ORDER.map(k => [SPOT[k].name || '島の標石', S.got[k] != null ? `${kan(topH(k) - ZT)}m　誤差${S.got[k]}mm` : '未測量']); return [['町のゼロからの高さ', [['町の標石', '4.000m'], ...(here() || S.got.p1 != null ? here() ? r : [] : []), ['つなぎ方', JOINT[S.joint]?.name || '未定']]], ['水の印', Object.keys(SIGNS).map(k => S.seen.includes(k) ? [SIGNS[k][0], '見た'] : ['？', '未発見'])]]; },
    zones: () => pools.filter(o => o.on && o.t > 0).map(o => { const dx = P.x - o.x, d2 = P.z - o.z, l = hyp(dx, d2) || 1; return { o, t: o.t, in: l < o.r + .5, dir: [l < .05 ? 1 : dx / l, d2 / l] }; }),
  };
}
