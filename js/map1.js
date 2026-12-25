// 第四部「歩かない地図」第一章の進行。main.js から道具一式 G を受け取って動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M11 from './models11.js';
import { TOGE, togeOuter } from './toge.js';
import { drawZu } from './zu.js';
import { T11 as T, SPOT11, NOTE, SIGN } from './story11.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait, redAsk, redLine } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CAST = ['hayate'], STEPS = ['foot', 'walk', 'rim', 'bridge', 'done'], { arena: A, bridge: B, places: PL, walls: WALLS } = TOGE, FOUR = PL.slice(0, 4), WIDE = 9.5, SIDE = 1;   // SIDE: 正面からこの角度より外なら、横(ラジアン)
export const SPAWN11 = [['p', -10, 34.5], ['p', 5, 26.5], ['z', 12, 24.5], ['z', 12, 7], ['p', 1, 6], ['z', -12.5, -5], ['p', 5, -10.5], ['p', 20, -20.5]];

export function map1(G) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'toge', solids = [], set = new THREE.Group(); set.visible = false; scene.add(set);
  for (const id of CAST) { const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const fresh = () => ({ step: 'foot', ok: [], seen: [], read: [], bump: [], odd: [1, 2, 4, 5][Math.floor(Math.random() * 4)], count: 0, miss: 0, boss: false, front: 0, look: 0, sign: null });
  const st = () => G.S.map1 || fresh(), step = () => st().step, past = k => STEPS.indexOf(step()) >= STEPS.indexOf(k), calm = () => past('bridge'), has = id => st().ok.includes(id);
  const at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; }, face = (n, x, z) => { const c = npc[n]; c.yaw = c.vy = c.base = Math.atan2(x - c.x, z - c.z); };
  const front = p => [Math.sin(p.dir), Math.cos(p.dir)], angle = p => Math.abs(wrap(Math.atan2(P.x - p.x, P.z - p.z) - p.dir));   // 正面から、どれだけ回りこんだか
  let made = false, said = 0, sign = null, kaki = null, bridgeKind = ''; const obj = {}, walls = [], anims = [];
  const run = (dur, fn, end) => anims.push({ t: 0, dur: ui.fast ? .05 : dur, fn, end });

  // ---- 地図を描く ----
  const marks = () => Object.fromEntries(st().ok.map(id => [id, PL.find(p => p.id === id).fake ? 'aka' : 'maru'])), notes = () => Object.fromEntries(st().ok.filter(id => NOTE[id]).map(id => [id, NOTE[id].red]));
  const whole = (g, w, h) => drawZu(g, w, h, { type: G.S.bridge, marks: marks(), names: SPOT11 }), part = (p, note) => (g, w, h, k) => drawZu(g, w, h, { type: G.S.bridge, view: { x: p.x + (p.id === 'hashi' ? 1 : 0), z: p.z - (p.id === 'hashi' ? 9 : 5), k: p.id === 'hashi' ? 1.65 : 2.1 }, marks: marks(), notes: { ...notes(), ...(note ? { [p.id]: note } : {}) }, names: SPOT11, at: p.id, line: k });

  // ---- 墨の玉と、墨だまり ----
  const drops = [...Array(8)].map(() => { const m = M11.makeDrop(); m.visible = false; scene.add(m); return { on: false, m }; }), inks = [...Array(8)].map(() => { const m = M11.makeInk(); scene.add(m); return { on: false, m }; });
  function lob(f, tx, tz, dur = .8, dmg = 14) { const o = drops.find(o => !o.on); if (!o) return; Object.assign(o, { on: true, t: 0, dur, x0: f.x, z0: f.z, y0: G.floorY(f.x, f.z) + 1.2, tx, tz, dmg }); o.m.visible = true; }
  function stepFx(dt) {
    const live = G.mode === 'play'; for (const o of drops) if (o.on && live) { o.t += dt; const k = Math.min(1, o.t / o.dur), y = G.floorY(o.tx, o.tz); o.m.position.set(o.x0 + (o.tx - o.x0) * k, o.y0 + (y - o.y0) * k + Math.sin(k * Math.PI) * 3.2, o.z0 + (o.tz - o.z0) * k); o.m.rotation.x += dt * 6; if (k >= 1) { o.on = false; o.m.visible = false; sfx('splash'); G.burst(o.tx, y + .3, o.tz, '#2c3140', 14, 4, 4); if (hyp(P.x - o.tx, P.z - o.tz) < 1.6) G.hurtHero(o.dmg, o.tx, o.tz); const i = inks.find(i => !i.on) || inks[0]; Object.assign(i, { on: true, x: o.tx, z: o.tz, t: 5.5 }); i.m.visible = true; } }
    for (const i of inks) if (i.on) { if (live) i.t -= dt; const r = 1.5 * Math.min(1, (5.5 - i.t) * 6 + .2); i.m.position.set(i.x, G.floorY(i.x, i.z) + .09, i.z); i.m.scale.setScalar(r); i.m.material.opacity = Math.min(.85, i.t * .8); if (i.t <= 0) { i.on = false; i.m.visible = false; } }
    for (const w of wavesFx) if (w.on) { if (live) { w.t -= dt; w.x += Math.sin(w.yaw) * w.v * dt; w.z += Math.cos(w.yaw) * w.v * dt; const dx = P.x - w.x, dz = P.z - w.z, lz = dx * Math.sin(w.yaw) + dz * Math.cos(w.yaw), lx = dx * Math.cos(w.yaw) - dz * Math.sin(w.yaw); if (!w.hit && Math.abs(lz) < .5 && Math.abs(lx) < 2.6) { if (P.inv > 0) w.hit = P.dodge > 0; else { w.hit = true; G.hurtHero(15, w.x - Math.sin(w.yaw), w.z - Math.cos(w.yaw)); } } } w.m.position.set(w.x, G.floorY(w.x, w.z) - .1 + Math.sin(w.t * 14) * .12, w.z); w.m.rotation.set(0, w.yaw, Math.sin(w.t * 9) * .06); if (w.t <= 0 || hyp(w.x - A.x, w.z - A.z) > 11.5) { w.on = false; w.m.visible = false; G.burst(w.x, G.floorY(w.x, w.z) + .6, w.z, '#9ccbdc', 10, 4, 3); } }
  }
  const wavesFx = [...Array(4)].map(() => { const m = M11.makeWave(); m.visible = false; scene.add(m); return { on: false, m }; });
  function clearFx() { for (const l of [drops, inks, wavesFx]) for (const o of l) { o.on = false; o.m.visible = false; } }
  const wade = () => here() && inks.some(i => i.on && hyp(P.x - i.x, P.z - i.z) < 1.5) ? .6 : 1;

  // ---- 峠の敵 ----
  const POWER = { p: { hp: 150, exp: 46 }, z: { hp: 128, exp: 44 } }, makeFoe = k => k === 'p' ? M11.makeHirari() : M11.makeSumi();
  const bump = f => {   // 正面から打つと、紙が風を受けて、するりと逃げる
    if (['tired', 'stun'].includes(f.st) || Math.abs(wrap(Math.atan2(P.x - f.x, P.z - f.z) - f.yaw)) > SIDE) return false; G.num(f.x, f.y + 1.9, f.z, 'ひらり', 'i'); sfx('paper'); f.kx = Math.sin(P.yaw) * 9; f.kz = Math.cos(P.yaw) * 9; f.flap = .5; if (!G.S.tips.hirari) { G.S.tips.hirari = 1; toast('正面からは、紙がするりと逃げる。横へ回って打とう'); } return 1;
  };
  function stepFoe(f, dt, d, active, safe) {
    let nx = f.x, nz = f.z, sx = 1, sy = 1; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), turn = r => { f.yaw += clamp(wrap(a - f.yaw), -r * dt, r * dt); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }, paper = f.kind === 'p', b = f.m.body;
    if (paper && !f.onHit) f.onHit = () => bump(f); f.flap = Math.max(0, (f.flap || 0) - dt); let tw = 0;
    if (f.minion && f.st === 'idle' && active && d < 16) { f.st = 'chase'; f.t = .6; }
    switch (f.st) {
      case 'idle': f.yaw += dt * .5 * Math.sin(time * .5 + f.hx); if (hyp(f.x - f.hx, f.z - f.hz) > 2.5) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.5); if (active && d < 10 && !safe) { f.st = 'chase'; f.t = .8; } break;
      case 'chase': turn(paper ? 2.1 : 6); if (!active || d > 18 || safe) { f.st = 'idle'; break; }
        if (paper) { go(f.yaw, d > 3.6 ? 2.7 : d < 2 ? -1 : 0); f.lift = Math.abs(Math.sin(time * 6 + f.hx)) * .25; if (f.t <= 0 && d < 6.5 && G.foes.filter(o => o.st === 'wind').length < 2) { f.st = 'wind'; f.t = .7; sfx('paper'); } }
        else { go(f.yaw, d > 7.5 ? 2.5 : d < 4.5 ? -2.2 : 0); f.lift = Math.abs(Math.sin(time * 5 + f.hx)) * .3; if (f.t <= 0 && d < 10) { f.st = 'wind'; f.t = .55; f.n = 2; sfx('warn'); } } break;
      case 'wind': if (paper) { if (f.t > .3) turn(5); G.showLane(f, 1.5, 6.4); sx = 1.1; tw = Math.sin(time * 40) * .12; if (f.t <= 0) { f.st = 'rush'; f.t = .52; f.hit = false; G.clearTele(f); sfx('dodge'); } } else { turn(8); sy = 1 - (.55 - f.t) * .5; sx = 1.15; if (f.t <= 0) { lob(f, P.x + P.mx * .35, P.z + P.mz * .35); sfx('swing'); sy = 1.3; if (--f.n > 0) f.t = .5; else { f.st = 'tired'; f.t = 2.3; } } } break;
      case 'rush': go(f.yaw, 11.5); tw = .5; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(15, f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = 2; } break;
      case 'tired': if (paper) { tw = 1.35 + Math.sin(time * 9) * .06; sy = .92; } else { sy = .78 + Math.sin(time * 14) * .03; sx = 1.12; } if (f.t <= 0) { f.st = 'chase'; f.t = .8; } break;
      case 'stun': tw = .6; if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break;
      default: f.st = 'chase'; f.t = .6;
    }
    if (paper) { f.tw = (f.tw || 0) + (tw - (f.tw || 0)) * Math.min(1, dt * 14); b.rotation.y = f.tw; b.rotation.x = Math.sin(time * 5 + f.hx) * .06 - (f.flap > 0 ? Math.sin(f.flap * 26) * .5 : 0); } return [nx, nz, sx, sy];
  }

  // ---- 書き割りの主 カキワリ ----
  const BHP = 4400, BOX = [2.8, .42];
  const stand = () => { if (!kaki) { kaki = M11.makeKakiwari(); scene.add(kaki.group); } const g = kaki.group; g.visible = true; g.position.set(A.x - 2, G.floorY(A.x - 2, A.z - 3.4), A.z - 3.4); g.rotation.y = 1.75; g.scale.setScalar(1); kaki.tilt.rotation.x = kaki.tilt.position.y = 0; kaki.core.visible = false; kaki.look(false); };   // 出会う前から、絵の山として立っている
  function startBoss() { stand(); if (G.S.tips.kaki) kaki.look(true); P.chan = null; G.boss = { kind: 'kaki', name: 'カキワリ', ax: A.x, az: A.z, R: A.r, x: A.x - 2, z: A.z - 3.4, y: 0, yaw: .3, st: 'stalk', t: 1.6, n: 0, max: BHP, hp: BHP, r: 1.5, hitT: 0, lie: 0, spin: 0, roll: 0, onHit: () => guard(G.boss) }; }
  const local = (b, x = P.x, z = P.z) => { const dx = x - b.x, dz = z - b.z; return [dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw), dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw)]; }, bend = b => Math.abs(wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw));
  function guard(b) { if (!b || b.st === 'open' || bend(b) > SIDE) return false; st().front++; sfx('paper'); if (!b.told || b.told < 2) { b.told = (b.told || 0) + 1; toast('正面は、びくともしない。横へ回りこんで打とう'); } G.num(b.x + Math.sin(b.yaw) * .6, b.y + 2.6, b.z + Math.cos(b.yaw) * .6, '紙の正面', 'i'); return 1; }
  function wave(b, side = 0) { const o = wavesFx.find(o => !o.on); if (!o) return; const yaw = b.yaw + side * .5; Object.assign(o, { on: true, x: b.x + Math.sin(yaw) * .8, z: b.z + Math.cos(yaw) * .8, yaw, v: 8.4, t: 2, hit: false }); o.m.visible = true; }
  function stepBoss(b, dt) {
    const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = b.hp < b.max * .55, d = hyp(P.x - b.x, P.z - b.z), slow = hard ? 1.5 : 1.18, turn = r => { b.yaw += clamp(wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw), -r * dt, r * dt); }, go = (a, v) => { b.x += Math.sin(a) * v * dt; b.z += Math.cos(a) * v * dt; }; b.hitT = Math.max(0, b.hitT - dt); let waddle = 0, lean = 0;
    if (live) {
      b.t -= dt;
      switch (b.st) {
        case 'stalk': { turn(slow); waddle = 1; if (d > 5) go(b.yaw, 2.2); if (bend(b) > SIDE && d < 4.4) b.back = (b.back || 0) + dt; else b.back = Math.max(0, (b.back || 0) - dt * .5); if (b.back > (hard ? 1.7 : 2.3)) { b.back = 0; b.st = 'twist'; b.t = .85; sfx('warn'); break; } if (b.t <= 0) { const k = b.n++ % 2; if (k === 0 && bend(b) < 1.3) { b.st = 'aim'; b.t = 1.05; b.k = hard ? 2 : 1; sfx('warn'); } else { b.st = 'breathe'; b.t = .8; b.k = hard ? 3 : 2; sfx('paper'); } } break; }
        case 'aim': if (b.t > .45) turn(slow * 1.8); G.showLane(b, 5.4, 5.7); lean = -.16; if (b.t <= 0) { b.st = 'fall'; b.t = .2; G.clearTele(b); sfx('swing'); } break;
        case 'fall': b.lie = 1 - Math.max(0, b.t / .2); if (b.t <= 0) { b.lie = 1; const [lx, lz] = local(b); sfx('slam'); G.shake(.5); for (const k of [1.5, 3.5, 5]) G.burst(b.x + Math.sin(b.yaw) * k, b.y + .2, b.z + Math.cos(b.yaw) * k, '#f3ecd9', 16, 7, 4); if (Math.abs(lx) < 2.8 && lz > -.3 && lz < 5.5) G.hurtHero(22, b.x, b.z); b.st = 'open'; b.t = hard ? 2.7 : 3.2; b.r = 2.9; } break;
        case 'open': if (b.t <= 0) { b.st = 'rise'; b.t = .5; b.r = 1.5; } break;
        case 'rise': b.lie = Math.max(0, b.t / .5); if (b.t <= 0) { b.lie = 0; if (--b.k > 0) { b.st = 'aim'; b.t = .95; sfx('warn'); } else { b.st = 'stalk'; b.t = hard ? 1.7 : 2.2; } if (hard && !b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('p', A.x + s * 7, A.z + 4); f.st = 'chase'; f.t = 1.2; f.minion = true; } toast('絵の中から、ヒラリが抜け出してきた'); } } break;
        case 'breathe': turn(slow); lean = -.12; if (b.t <= 0) { wave(b); sfx('splash'); if (--b.k > 0) b.t = .62; else { b.st = 'rest'; b.t = hard ? 1.2 : 1.6; } } break;
        case 'twist': G.showRing(b, b.x, b.z, 3.7); waddle = 2.5; if (b.t <= 0) { b.st = 'spin'; b.t = .55; b.hit = false; G.clearTele(b); sfx('dodge'); } break;
        case 'spin': b.spin += dt * 23; if (!b.hit && d < 3.7 && P.inv <= 0) { b.hit = true; G.hurtHero(17, b.x, b.z); } if (b.t <= 0) { b.spin = 0; b.st = 'rest'; b.t = hard ? 1.5 : 1.9; } break;
        case 'rest': if (b.t <= 0) { b.st = 'stalk'; b.t = hard ? 1.1 : 1.6; } break;
      }
      const l = hyp(b.x - A.x, b.z - A.z); if (l > 5.6) { b.x = A.x + (b.x - A.x) / l * 5.6; b.z = A.z + (b.z - A.z) / l * 5.6; }
      if (b.lie < .1 && b.st !== 'spin') { const [lx, lz] = local(b), px = BOX[0] + .38 - Math.abs(lx), pz = BOX[1] + .38 - Math.abs(lz); if (px > 0 && pz > 0) { let ax = lx, az = lz; if (px < pz) ax += Math.sign(lx || 1) * px; else az += Math.sign(lz || 1) * pz; P.x = b.x + ax * Math.cos(b.yaw) + az * Math.sin(b.yaw); P.z = b.z - ax * Math.sin(b.yaw) + az * Math.cos(b.yaw); } }
    }
    b.roll += (waddle - b.roll) * Math.min(1, dt * 6); b.lean = (b.lean || 0) + (lean - (b.lean || 0)) * Math.min(1, dt * 7); b.y = G.floorY(b.x, b.z); const k = kaki, q = b.hitT > 0 ? 1.04 : 1; k.group.position.set(b.x, b.y, b.z); k.group.rotation.y = b.yaw + b.spin; k.group.scale.setScalar(q); k.roll.rotation.z = Math.sin(time * 7) * .035 * b.roll; k.tilt.rotation.x = b.lie * 1.5 + b.lean; k.tilt.position.y = b.lie * .16;
    k.core.visible = b.st === 'open'; k.core.position.set(0, 1.1, 2.3); k.core.rotation.y = time * 4;
  }
  function endBoss() { clearFx(); G.clearTele(null); if (kaki) kaki.group.visible = false; if (step() === 'rim') stand(); }
  function meet() {
    return G.act(async () => {
      const S = G.S; P.x = A.x + 5.4; P.z = A.z + 3; P.y = G.floorY(P.x, P.z); P.yaw = Math.atan2(-7.4, -6.4); G.view.yaw = P.yaw - Math.PI; startBoss(); const b = G.boss; b.yaw = 1.75; stepBoss(b, 0); at('lira', A.x + 8, A.z + 5.6, -2.2); G.setCut(A.x + (G.tall ? 7.5 : 5.6), P.y + 2.4, A.z + (G.tall ? 7.4 : 9.4), A.x - 1.6, P.y + 2.4, A.z - 3, true);
      if (!S.tips.kaki) { await say(T.meet.slice(0, 1)); sfx('build'); kaki.look(true); const y0 = b.yaw, y1 = Math.atan2(P.x - b.x, P.z - b.z); await new Promise(r => run(.9, k => { b.yaw = y0 + wrap(y1 - y0) * k; }, r)); G.shake(.3); sfx('slam'); await say(T.meet.slice(1)); } else b.yaw = Math.atan2(P.x - b.x, P.z - b.z);
      S.tips.kaki = 1; npc.lira.hide = true; S.hp = G.maxHp(); S.food = Math.max(S.food, 3); G.bossBar(true); audio.battle = true; b.t = 1.6; await banner('書き割りの主 カキワリ', '正面は紙の山。横へ回りこんで打つ', 1900);
    });
  }
  function winBoss() {
    const b = G.boss; G.burst(b.x, b.y + 2, b.z, '#fbf6e8', 60, 9, 8); G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); const S = G.S.map1; S.boss = true; S.step = 'bridge'; sfx('settle');
    return G.act(async () => { kaki.group.visible = true; kaki.group.scale.setScalar(1); kaki.group.position.set(b.x, b.y, b.z); kaki.core.visible = false; const x0 = kaki.tilt.rotation.x; G.setCut(b.x + (G.tall ? 5 : 6.4), b.y + 3.4, b.z + (G.tall ? 9 : 7), b.x, b.y + 1.3, b.z, true); await new Promise(r => run(.9, k => { kaki.tilt.rotation.x = x0 + (-1.5 - x0) * k * k; }, r)); sfx('slam'); G.shake(.4); await say(T.won.slice(0, 3)); await fade(true); kaki.group.visible = false; kaki.tilt.rotation.x = 0; place(); at('lira', P.x + 1.6, P.z + .8, -1.5); G.lookAtNpc(npc.lira); await fade(false); await say(T.won.slice(3)); G.gain(220); toast('谷のふちへ。橋を、いろいろな向きから見よう'); });
  }

  // ---- 動ける範囲 ----
  const floor = (x, z) => W.groundY(x, z);
  function move(e, nx, nz, r, hero) {
    const now = Math.max(-.3, togeOuter(e.x, e.z)), bad = (x, z) => togeOuter(x, z) > now + 1e-4; if (bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
    if (hero && step() === 'walk' && nz < -20.4 && nx > 9) { nz = Math.max(nz, Math.min(-20.4, e.z)); if (said <= 0) { said = 5; toast(`先に、地図の印をたしかめよう(残り${FOUR.filter(p => !has(p.id)).length})`); } } if (!hero && !G.boss && nz < -21) nz = -21;
    for (const l of [W.colliders, solids]) for (const c of l) { if (c.flat && W.surveyed(c.x, c.z) > .5) continue; const dx = nx - c.x, dz = nz - c.z, R = c.r + r; if (dx * dx + dz * dz < R * R) { const d = hyp(dx, dz) || .01; nx = c.x + dx / d * R; nz = c.z + dz / d * R; } }
    if (bad(nx, nz)) { nx = e.x; nz = e.z; }   // 物に押されて、外へ出ないように
    if (hero) for (const k of [...CAST, 'lira']) { const c = npc[k]; if (c.hide || (k === 'lira' && ally.on)) continue; const dx = nx - c.x, dz = nz - c.z, d = hyp(dx, dz) || .01; if (d < .75) { nx = c.x + dx / d * .75; nz = c.z + dz / d * .75; } }
    e.x = nx; e.z = nz;
  }

  // ---- リラがついてくる ----
  const ally = { get on() { return here() && !G.boss && !npc.lira.hide && ['walk', 'rim', 'bridge'].includes(step()); } };
  function stepAlly(dt) {
    const c = npc.lira, h = c.h, live = G.mode === 'play', a = P.yaw + 1.05, tx = P.x - Math.sin(a) * 2, tz = P.z - Math.cos(a) * 2; if (live && hyp(P.x - c.x, P.z - c.z) > 13) { c.x = tx; c.z = tz; }
    const close = hyp(P.x - c.x, P.z - c.z) < 2.8, dx = tx - c.x, dz = tz - c.z, d = hyp(dx, dz); let v = 0; if (live && !close && d > .6) { v = Math.min(9, 3 + d * 1.6); const k = Math.min(d, v * dt); let nx = c.x + dx / d * k, nz = c.z + dz / d * k; for (const l of [W.colliders, solids]) for (const o of l) { const ex = nx - o.x, ez = nz - o.z, R = o.r + .3, q = hyp(ex, ez) || .01; if (q < R) { nx = o.x + ex / q * R; nz = o.z + ez / q * R; } } c.x = nx; c.z = nz; c.yaw = Math.atan2(dx, dz); } else if (!live) c.yaw += wrap(Math.atan2(P.x - c.x, P.z - c.z) - c.yaw) * Math.min(1, dt * 5);
    c.vy = c.yaw; h.group.position.set(c.x, floor(c.x, c.z), c.z); h.group.rotation.y = c.yaw; h.walk(dt, clamp(v / 6, 0, 1));
  }

  // ---- 見分ける ----
  const view = (p, k = 1, up = 4.4) => { const [nx, nz] = front(p), y = W.height(p.x, p.z), w = (G.tall ? 1.35 : 1) * 8.4 * k; G.setCut(p.x + nx * w + nz * 2.6 * k, y + up, p.z + nz * w - nx * 2.6 * k, p.x, y + 1.5, p.z, true); };
  const burst = (p, n = 3) => { for (let i = 0; i < n; i++) G.burst(p.x + (i - 1) * 1.2, W.height(p.x, p.z) + 1 + i * .7, p.z, ['#fdfaf0', '#f0a9ba', '#dcb26c'][i % 3], 18, 6, 5); };
  // 話す相手と主人公のあいだに、リラが入らないようにする
  const talkAt = n => { G.lookAtNpc(n); if (!ally.on || n === npc.lira) return; if (G.tall) return void Object.assign(npc.lira, { x: P.x * 2.1 - n.x * 1.1, z: P.z * 2.1 - n.z * 1.1 }); const s = Math.atan2(P.x - n.x, P.z - n.z) + Math.PI / 2 - .55; Object.assign(npc.lira, { x: (P.x + n.x) / 2 - Math.sin(s) * 1.7, z: (P.z + n.z) / 2 - Math.cos(s) * 1.7 }); };
  function pop(x, z, n = 2) { for (let i = 0; i < n; i++) { const f = G.addFoe('p', x + (i - (n - 1) / 2) * 2.2, z); f.st = 'chase'; f.t = 1; f.minion = true; } }
  const judge = p => G.act(async () => {
    const S = st(), name = SPOT11[p.id], i = PL.indexOf(p);
    if (p.id === 'koya' && !G.S.tips.hayate) { G.S.tips.hayate = 1; talkAt(npc.hayate); await say(T.hayate1); toast('小屋を、横からも裏からも見てみよう'); return; }
    if (p.id === 'jizo' && S.count < 2) { S.count = 1; await say(T.seven); toast('一つずつ、横から調べよう。紙は一つだけ'); return; }
    const r = await redAsk(name, S.seen.includes(p.id) ? T.judge.side : T.judge.front, part(p), [['maru', '絵のとおり。丸をつける'], ['aka', '絵だけだ。赤で直す', 'r'], ['wait', 'もう少し、見てまわる', 'q']]); if (r === 'wait') return;
    if (r === 'maru' && p.fake) { S.miss++; sfx('paper'); await say(T.wrongMaru); const [nx, nz] = front(p); if (p.id === 'hashi') pop(P.x + 2.5, P.z + 1.2); else pop(p.x + nx * 3.4, p.z + nz * 3.4); return; }
    if (r === 'aka' && !p.fake) { S.miss++; await redLine(name, '絵の上を、左から右へなぞる。', part(p)); sfx('echo'); await say(T.wrongAka); return; }
    if (!p.fake) { sfx('pencil'); return settle(p, i, async () => { await say(T.ok[p.id]); if (p.id === 'shimizu') rest(); }); }
    const N = NOTE[p.id], n = await redAsk(name, N.q, part(p), N.opts.map((o, k) => [k, o]).sort((a, b) => (a[0] * 7 + 2) % 3 - (b[0] * 7 + 2) % 3)); if (n !== 0) { S.miss++; sfx('echo'); await say(T.wrongNote); toast(N.hint); return; }
    if (p.id === 'hashi') return finale(p);
    await redLine(name, '絵の上を、左から右へなぞる。', part(p, N.red)); sfx('paper');
    return settle(p, i, async () => { await say(T.koya.slice(0, 2)); talkAt(npc.hayate); await say(T.koya.slice(2)); await fade(true); place(); await fade(false); }, () => { const t = obj.koya.tilt; run(.8, k => { t.rotation.x = -1.5 * k * k; }, () => { t.visible = false; burst(p); G.shake(.25); sfx('slam'); }); });
  });
  async function settle(p, i, after, first) {
    const S = st(); clearFx(); G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - p.x, f.z - p.z) < WIDE + 1.5) G.settle(f, true); }); if (p.id === 'koya') { const [nx, nz] = front(p); P.x = p.x + nx * 3.6 + nz * 2.4; P.z = p.z + nz * 3.6 - nx * 2.4; P.yaw = Math.atan2(p.x - P.x, p.z - P.z); } if (p.id === 'koya') Object.assign(npc.lira, { x: P.x - 2, z: P.z + 1.4 }); view(p, p.id === 'matsu' ? 1.25 : 1, p.id === 'matsu' ? 5.6 : 4.4); await fast(350); if (first) { first(); await fast(1000); } S.ok.push(p.id); sync(); W.setSurvey(i, p.x, p.z, WIDE, 0); sfx('settle'); await fast(1300); await banner(SPOT11[p.id], p.fake ? `赤で直した　${NOTE[p.id].red}` : '地図のとおり。丸をつけた', 2300); G.gain(55); await after();
    const left = FOUR.filter(q => !has(q.id)).length; if (!left && S.step === 'walk') { S.step = 'rim'; toast('四つとも確かめた。残るは、谷の大橋'); } else if (left) toast(`地図の印　残り${left + 1}`);
  }
  const touch = k => { const p = PL[2], S = st(), y = p.dir, x = M11.JIZO[k], X = p.x + Math.cos(y) * x, Z = p.z - Math.sin(y) * x; if (k !== S.odd) { sfx('knock'); toast(['ひんやりした石だ', '石の重さがある', 'こけが生えている。ほんものだ'][k % 3]); return; } S.count = 2; sync(); sfx('paper'); G.burst(X, W.height(X, Z) + 1, Z, '#fdfaf0', 26, 5, 5); G.shake(.2); toast(T.found); pop(X + (P.x - X) * -.6, Z + (P.z - Z) * -.6, 1); };
  const words = p => G.act(async () => { const S = st(); S.read.push(p.id); if (!S.seen.includes(p.id)) S.seen.push(p.id); await say(p.id === 'koya' ? T.wordKoya : T.wordHashi); });

  // ---- 大橋。{n} の橋と、同じ形 ----
  async function finale(p) {
    const S = G.S.map1, kind = G.S.bridge || 'girder'; clearFx(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); P.x = -10.6; P.z = -33.4; P.y = floor(P.x, P.z); P.yaw = Math.PI - .5; Object.assign(npc.lira, { x: -8.8, z: -32.6, yaw: 2.6, vy: 2.6 });
    G.setCut(G.tall ? 14 : 9, 13.5, G.tall ? -33 : -34.5, G.tall ? -15 : -13, G.tall ? 5.5 : 6.6, G.tall ? -49 : -48, true); await say(T.hashi); await say(T.same[kind]); await say(T.same2); if (G.S.ending === 'cut') await say(T.gone);
    G.setCut(-12.4, 11.3, -28.4, -9.9, 9.9, -33.2, true); await say(T.song); await redLine(SPOT11.hashi, '{n}の橋の絵を、赤い線で消す。', part(p, NOTE.hashi.red)); sfx('paper');
    G.setCut(G.tall ? 14 : 9, 13.5, G.tall ? -33 : -34.5, G.tall ? -15 : -13, G.tall ? 5.5 : 6.6, G.tall ? -49 : -48, true); const o = obj.hashi; let n = 0; await new Promise(r => run(2.2, k => { o.rotation.z = Math.sin(k * 9) * .1 * k; o.position.y = B.y + k * k * 5; o.scale.set(1, 1 - k * .75, 1); while (n < k * 12) { n++; G.burst(B.x, B.y + k * 5 + Math.random() * 2, B.z + 11 - Math.random() * 22, n % 2 ? '#fdfaf0' : '#d9b27a', 12, 7, 5); } }, r)); o.visible = false; await say(T.erase.slice(0, 2));
    S.ok.push('hashi'); W.dark.far = .5; G.setCut(G.tall ? 12 : 26, G.tall ? 44 : 34, G.tall ? 46 : 30, G.tall ? 0 : -2, 4, G.tall ? -14 : -16, true); W.setSurvey(7, 0, -20, 130, 0); sfx('settle'); sync(); await fast(3600); await say(T.erase.slice(2, 3)); W.dark.far = 0; const q = TOGE.steps; G.setCut(q.x + (G.tall ? 4 : 7), 9.5, q.z - 16, q.x - 7, 4, q.z - 4, true); await say(T.erase.slice(3));
    G.lookAtNpc(npc.lira); await say(T.ask); const k = await ask(Object.entries(SIGN).map(([v, w]) => [v, w.name, w.note]), 'どうやって知らせる'); await fade(true); S.sign = k; putSign(); npc.lira.hide = true; P.x = -10.9; P.z = -34; P.yaw = -1.75; G.setCut(G.tall ? -9.4 : -8.6, 11.8, G.tall ? -26.6 : -28.4, -14.6, 9.8, -34.6, true); await fade(false); sfx('build'); await say(T.after[k]); G.S.hp = G.maxHp(); sfx('level'); await banner(SIGN[k].name, SIGN[k].gift, 3000);
    await fade(true); at('hayate', -9.2, -29.8, 3); at('lira', -10.7, -32.2, .6); P.x = -8.5; P.z = -32.6; P.yaw = -.3; G.setCut(G.tall ? -9.2 : -5.8, 12.4, G.tall ? -39.6 : -37, -9.5, 9.9, -31.2, true); face('hayate', P.x, P.z); await fade(false); await say(T.last.slice(0, 3)); G.setCut(G.tall ? -6 : -4, 14, G.tall ? -34 : -35, G.tall ? -8 : -7, 10.6, -68, true); W.dark.far = .3; await say(T.last.slice(3, 5)); W.dark.far = 0; G.lookAtNpc(npc.lira); await say(T.last.slice(5)); S.step = 'done';
    await G.finish(T.epilogue[k], `${{ fuda: '谷の手前に、立て札を立てた。', nawa: '谷の手前に、赤い縄を張った。', michi: '谷底まで、石の印を積んだ。' }[k]}同じ地図は、もう千枚、町を出ている。`, '第四部 第一章 おわり', [['地図の印', '丸 3　赤 2'], ['見分けそこねた', `${S.miss}回`], ['道の絵にぶつかった', `${S.bump.length}回`], ['紙の正面を打った', `${S.front}回`], ['谷の知らせ', { fuda: '立て札', nawa: '赤い縄', michi: '石の印' }[k]], ['測量士レベル', G.S.lv]]); P.x = -6; P.z = -29; P.yaw = 0; G.view.yaw = Math.PI; G.placeAll();
  }
  function putSign() {
    if (sign) { set.remove(sign); sign = null; } const k = G.S.map1?.sign; if (!k) return; sign = new THREE.Group(); const put = (o, x, z, r) => { o.position.set(x, W.height(x, z), z); o.rotation.y = r; sign.add(o); };
    if (k === 'fuda') put(M11.makeFuda(), -13.6, -34.4, .35); if (k === 'nawa') put(M11.makeRope(), -14, -35.2, 0); if (k === 'michi') for (const [x, z] of [[-14.4, -34], [-17, -34.6], [-19.6, -35.4], [-22.6, -38.2], [-26, -39.4], [-30, -40.4]]) put(M11.makeCairn(), x, z, x); set.add(sign);
  }

  // ---- 土地の出入り、人の置き場所 ----
  function init() {
    if (made) return; made = true; const h = W.height; set.add(M11.makeFlats(h), M11.makeRoad([TOGE.path, [[-.2, 55.6], [.5, 53.6], [1.4, 50.9]], [[20.2, 18], [20.4, 11], [20.6, 4.9]], [[-13.6, -1], [-15.2, -4], [-16.4, -6.9]]], h));
    WALLS.forEach(w => { const o = M11.makeWall(); o.position.set(w.x, h(w.x, w.z) - .1, w.z); o.rotation.y = w.dir; set.add(o); walls.push(o); });
    const put = (k, o) => { const p = PL.find(q => q.id === k); o.position.set(p.x, h(p.x, p.z) - .05, p.z); o.rotation.y = p.dir; set.add(o); obj[k] = o; }; put('shimizu', M11.makeShimizu()); put('koya', M11.makeKoya()); put('matsu', M11.makeMatsu());
  }
  function fit() {   // 記録によって変わる物: 紙の橋の形と、紙の地蔵の場所
    const t = G.S.bridge || 'girder', odd = st().odd ?? 2; if (bridgeKind !== t) { if (obj.hashi) set.remove(obj.hashi); bridgeKind = t; const o = obj.hashi = M11.makePaperBridge(t); o.position.set(B.x, B.y, B.z); set.add(o); }
    if (obj.odd !== odd) { if (obj.jizo) set.remove(obj.jizo); obj.odd = odd; const p = PL[2], o = obj.jizo = M11.makeJizo(odd); o.position.set(p.x, W.height(p.x, p.z) - .05, p.z); o.rotation.y = p.dir; o.list.forEach((m, i) => { const x = M11.JIZO[i]; m.position.y = W.height(p.x + Math.cos(p.dir) * x, p.z - Math.sin(p.dir) * x) - W.height(p.x, p.z); }); set.add(o); }
  }
  function sync() {
    const S = st(), done = S.step === 'done' || has('hashi'); obj.koya.tilt.visible = !has('koya'); obj.koya.tilt.rotation.x = 0; obj.hashi.visible = !has('hashi'); obj.jizo.list[S.odd ?? 2].visible = S.count < 2; walls.forEach((w, i) => { w.visible = !done; w.tilt.rotation.x = S.bump.includes(i) ? -1.52 : 0; }); solids.length = 0;
    const line = (p, a, b, n, r, z = 0) => { for (let i = 0; i < n; i++) { const x = a + (b - a) * i / (n - 1); solids.push({ x: p.x + Math.cos(p.dir) * x + Math.sin(p.dir) * z, z: p.z - Math.sin(p.dir) * x + Math.cos(p.dir) * z, r }); } }, [s, k, j, m] = PL;
    line(s, -.8, .8, 3, .9, -.2); if (!has('koya')) line(k, -2.7, 2.7, 10, .28); else { line(k, -2.6, 1.4, 6, .45, -2.7); line(k, 1.2, 1.3, 2, .7, -2.4); } M11.JIZO.forEach((x, i) => { if (i !== (S.odd ?? 2) || S.count < 2) line(j, x, x + .01, 2, .3); }); line(m, 0, .1, 2, .55); if (S.sign === 'fuda') solids.push({ x: -14.4, z: -34.1, r: .3 }, { x: -12.8, z: -34.7, r: .3 }); if (S.sign === 'nawa') for (let i = -5; i <= 5; i++) solids.push({ x: -14 + i * .5, z: -35.2, r: .3 }); if (S.sign === 'michi') solids.push({ x: -14.4, z: -34, r: .4 }, { x: -17, z: -34.6, r: .4 });
  }
  const tint = () => { const S = st(); PL.forEach((p, i) => { if (has(p.id) && i < 4) W.setSurvey(i, p.x, p.z, WIDE, 0, true); }); if (S.step === 'done' || has('hashi')) W.setSurvey(7, 0, -20, 130, 0, true); };
  function enter() { init(); fit(); sync(); tint(); putSign(); anims.length = 0; }
  function place() {
    const on = here(); set.visible = on; for (const k of CAST) npc[k].hide = true; if (!on) { if (kaki) kaki.group.visible = false; return; } for (const k in npc) npc[k].hide = true; const s = step(), [nx, nz] = front(PL[1]); sync();
    if (!has('koya')) at('hayate', PL[1].x + nx * 1.05 + nz * -.6, PL[1].z + nz * 1.05 + nx * .6, PL[1].dir + Math.PI); else if (s !== 'done') at('hayate', PL[0].x + 2.6, PL[0].z - 1.6, .6); else at('hayate', -3.4, -30.6, .3);
    if (s === 'rim' && st().look && !G.boss) stand(); else if (kaki && !G.boss) kaki.group.visible = false;
    if (s === 'done') at('lira', -10.2, -31, .9); else at('lira', P.x + 1.5, P.z + 1, P.yaw);
  }
  // 峠の入口。絵の木の、わきへ回る
  async function arrival() {
    const S = G.S.map1; at('lira', 1.7, 59.8, Math.PI); P.x = .2; P.z = 59.4; P.y = floor(P.x, P.z); P.yaw = Math.PI; G.setCut(G.tall ? 0 : 1.6, 4.4, G.tall ? 67 : 65, G.tall ? 0 : -.6, 2.6, 46, true); await banner('第四部　歩かない地図', '第一章　白い所のない地図', 3200); await say(T.arrive);
    const l = TOGE.flats.sakura.filter(p => p.z > 46 && p.z < 60).sort((a, b) => b.z - a.z)[0] || TOGE.flats.maple[0], y = W.height(l.x, l.z), s = l.x > 0 ? -1 : 1; G.setCut(l.x + s * 6.4, y + 3, l.z + 7, l.x, y + 2, l.z, true); await say(T.side.slice(0, 1)); G.setCut(l.x + s * 9.3, y + 2.6, l.z + .1, l.x, y + (G.tall ? 1.2 : 1.9), l.z); await fast(1100); sfx('paper'); await say(T.side.slice(1)); G.lookAtNpc(npc.lira); await say(T.rule); S.step = 'walk'; G.cutTo(null); toast('景色を回して、横から見てみよう。厚みがあれば、ほんものだ');
  }
  async function start(recap = false) {   // act の中から呼ぶ
    await fade(true); if (W.area !== 'valley') { P.x = 0; P.z = 12; await wait(30); G.enterArea('valley'); } at('lira', -6.8, 26.4, 1); P.x = -5.3; P.z = 27.9; P.y = G.floorY(P.x, P.z); P.yaw = Math.atan2(-1.5, -1.5); G.lookAtNpc(npc.lira); G.snap(); await fade(false); if (recap) await say(T.recap); await say(T.home); G.S.map1 = fresh(); await redAsk('ひとえ峠道中絵図', T.map, whole, [['ok', 'じっくり見る']]); await say(T.home2);
    await G.travel('toge', .2, 59.4, Math.PI); await arrival();
  }
  const goto = () => { const [x, z] = home(); return G.travel('toge', x, z, Math.PI); }, home = () => step() === 'done' ? [-4, -27] : st().ok.length ? [-10.6, 40.4] : [.2, 59.4];
  const rest = () => { if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('冷たい水で体力が戻り、むすびを食べ足した'); sfx('ok'); } };
  const sight = () => G.act(async () => { const S = st(); S.look = 1; G.setCut(G.tall ? 17 : 19, 13.6, G.tall ? -28.4 : -28, G.tall ? -8 : -11, 7, G.tall ? -44 : -46, true); stand(); await say(T.sight.slice(0, -1)); G.setCut(G.tall ? 15 : 13, 12.4, G.tall ? -24.6 : -24, G.tall ? -1.6 : -2.4, G.tall ? 9.8 : 10.2, -30.4, true); await say(T.sight.slice(-1)); G.cutTo(null); toast('谷のふちを、橋のほうへ'); });

  return {
    POWER, makeFoe, stepFoe, stepBoss, winBoss, endBoss, clearFx, floor, move, calm, here, place, enter, ally, stepAlly, wade, meet, at, face, set, solids, rest, front, PL, NOTE, TOGE, obj, step, has, start: r => G.act(() => start(r)), spawns: () => calm() ? [] : SPAWN11,
    respawn: boss => boss ? [17.6, -25] : step() === 'bridge' ? [-4, -28] : step() === 'rim' ? [20, -17] : home(),
    zones: () => [...drops.filter(o => o.on).map(o => ({ x: o.tx, z: o.tz, r: 1.6, t: o.dur - o.t })), ...wavesFx.filter(o => o.on && !o.hit).map(o => { const dx = P.x - o.x, dz = P.z - o.z, lz = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw), lx = dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw); return { wave: true, t: Math.abs(lx) < 2.8 && lz > -.4 ? lz / o.v : 9 }; })],
    update(dt) {
      stepFx(dt); said = Math.max(0, said - dt); for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { anims.splice(anims.indexOf(a), 1); a.end?.(); } } if (!here()) return; const live = G.mode === 'play', S = st(), s = S.step, h = npc.hayate;
      if (!h.hide && !has('koya')) { const q = W.uniforms.uTime.value % 2.6; h.h.armBusy = true; h.h.armR.rotation.x = q < 1.1 && hyp(P.x - h.x, P.z - h.z) > 5 ? -1.75 + Math.sin(q * 17) * .22 : -.2; if (live && q < dt * 1.5 && hyp(P.x - h.x, P.z - h.z) < 16 && hyp(P.x - h.x, P.z - h.z) > 5) sfx('knock'); } else h.h.armBusy = false;
      if (!live || G.boss || !G.S.map1) return; if (s === 'foot') return void G.act(arrival);
      for (const p of PL) if (!S.seen.includes(p.id) && !has(p.id) && hyp(P.x - p.x, P.z - p.z) < p.r + 1 && angle(p) > 1.15) S.seen.push(p.id);
      WALLS.forEach((w, i) => { if (S.bump.includes(i) || !walls[i].visible) return; const dx = P.x - w.x, dz = P.z - w.z, lz = dx * Math.sin(w.dir) + dz * Math.cos(w.dir), lx = dx * Math.cos(w.dir) - dz * Math.sin(w.dir); if (Math.abs(lx) > 3.3 || Math.abs(lz) > .75) return; toast(T.wall[S.bump.length % 3]); S.bump.push(i); sfx('knock'); G.shake(.25); G.burst(P.x, P.y + 1.3, P.z, '#fdfaf0', 14, 4, 3); const d = lz > 0 ? -1 : 1, t = walls[i].tilt; run(.6, k => { t.rotation.x = 1.52 * d * k * k; }, () => { sfx('slam'); }); });
      if (s === 'rim' && !S.look && P.z < -21.6 && P.x > 10) return void sight(); if (s === 'rim' && hyp(P.x - A.x, P.z - A.z) < 8.8) meet();
    },
    near(add, D) {
      if (!here() || G.boss) return; const S = st(), s = S.step; for (const k of [...CAST, 'lira']) if (!npc[k].hide && !(k === 'lira' && ally.on)) add(D(npc[k].x, npc[k].z), 2.2, '話す', () => G.talkTo(k));
      if (s !== 'walk' && s !== 'bridge') return; for (const p of s === 'walk' ? FOUR : PL.slice(4)) {
        if (has(p.id)) continue; const d = D(p.x, p.z), y = p.dir; if (p.id === 'jizo' && S.count === 1) { M11.JIZO.forEach((x, k) => add(D(p.x + Math.cos(y) * x, p.z - Math.sin(y) * x), 1.7, 'この地蔵を調べる', () => touch(k))); continue; }
        if (p.fake && !S.read.includes(p.id) && angle(p) > 1.9 && d < (p.id === 'hashi' ? 9 : 5)) { add(d * .3, 9, '裏の字を読む', () => words(p)); continue; } add(d, p.id === 'hashi' ? 8 : 5.2, '地図と見くらべる', () => judge(p));
      }
    },
    async talk(k) {
      if (k === 'lira' && G.S.stage >= 18 && !here()) { const S = G.S.map1; if (W.area !== 'valley' || (!S && G.S.sato3?.step !== 'done')) return false; if (!S) { if (await ask(T.liraQ.map((q, j) => [j, q])) === 0) { await start(); return true; } return false; } const r = await ask([['go', 'ひとえ峠へ行く'], ['song', '曲の話をする'], ['no', 'またにする']]); if (r === 'go') await goto(); return r !== 'song'; }
      if (!here() || (k !== 'lira' && !CAST.includes(k))) return false; const S = st();
      if (k === 'hayate') { talkAt(npc.hayate); await say(S.step === 'done' ? T.hayate9 : has('koya') ? T.hayate3 : G.S.tips.hayate ? T.hayate2 : T.hayate1); G.S.tips.hayate = 1; if (has('koya')) rest(); }
      else { await say(T.lira9[S.sign] || T.rule); rest(); if (await ask(T.stay.map((t, i) => [i ? 'back' : 'stay', t])) === 'back') { await G.travel('valley', -4.6, 28.4, Math.PI); toast('谷へ戻った'); } } return true;
    },
    goal() {   // 第四部の目的。関わらないときは null
      const S = G.S.map1; if (!here()) { if (!S) return G.S.sato3?.step === 'done' && W.area === 'valley' ? ['第四部　リラと話す', npc.lira.x, npc.lira.z] : null; if (S.step === 'done') return null; return W.area === 'valley' ? ['リラと、ひとえ峠へ', npc.lira.x, npc.lira.z] : ['谷でリラと話し、ひとえ峠へ', null]; }
      const s = step(), b = G.boss; if (b) return [b.st === 'open' ? 'カキワリを打つ' : 'カキワリの横へ回りこむ', b.x, b.z]; if (s === 'foot') return ['ひとえ峠', null];
      if (s === 'walk') { const p = FOUR.find(p => !has(p.id)); if (p.id === 'jizo' && S.count === 1) return ['紙の地蔵を見つける', p.x, p.z]; return [`${SPOT11[p.id]}を確かめる`, p.x, p.z]; } if (s === 'rim') return ['谷のふちへ', P.x > 14 && P.z > -24 ? 17 : A.x, -27]; if (s === 'bridge') return ['大橋を確かめる', B.x, -34]; return ['第四部 第一章 おわり。自由に歩ける', null];
    },
    pins: () => !here() ? [] : PL.map(p => ({ x: p.x, z: p.z, name: SPOT11[p.id], done: has(p.id), note: has(p.id) && NOTE[p.id] ? NOTE[p.id].red : '' })),
    notes: () => { const S = G.S.map1; if (!S) return []; return [['ひとえ峠道中絵図', [...PL.map(p => [SPOT11[p.id], has(p.id) ? p.fake ? `赤　${NOTE[p.id].red}` : '丸　地図のとおり' : 'まだ見ていない']), ['裏の小さな字', S.read.length ? 'たぶん' : '？'], ['谷の知らせ', S.sign ? SIGN[S.sign].name : '？']]]]; },
  };
}
