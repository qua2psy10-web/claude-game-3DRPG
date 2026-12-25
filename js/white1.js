// 第三部「白い所」第一章の進行。main.js から道具一式 G を受け取って動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M8 from './models8.js';
import { SATO, outer, sasa } from './sato.js';
import { Z, POOL, SPOT8, SAY8, WATCH } from './story8.js';
import { NAMES } from './story.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CAST = ['tsugumi', 'muro', 'kinu', 'hagi', 'tobi'], STEPS = ['gate', 'sound', 'lean', 'village', 'own', 'grove', 'crack', 'done'], { arena: A, pools: POOLS, fakes: FAKES, rows: ROWS } = SATO, OLD = { x: 31.4, z: -53.2 };
const PLACE = { hagi: SATO.field, kinu: SATO.brook, tobi: SATO.rock }, WIDE = { hagi: 9.5, kinu: 7, tobi: 6.5 };
export const SPAWN8 = [['e', 8, 45.5], ['e', -4.5, 36.5], ['e', 16, 28.5], ['e', 2.5, 28], ['l', 5, 9.4], ['l', -6, -.6], ['l', 5, -.8]];

export function white1(G) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'sato', solids = [], set = new THREE.Group(); set.visible = false; scene.add(set);
  for (const id of CAST) { const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const fresh = () => ({ step: 'gate', hear: 0, fooled: [], heard: [], slip: 0, miss: 0, found: 0, boss: false, watch: null }), st = () => G.S.sato || fresh(), step = () => st().step, past = k => STEPS.indexOf(step()) >= STEPS.indexOf(k), calm = () => past('village');
  const at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; }, face = (n, x, z) => { const c = npc[n]; c.yaw = c.vy = c.base = Math.atan2(x - c.x, z - c.z); };
  let made = false, yabu = null, crack = null, watch = null, sora = null, ear = 0, slide = 0, said = 0; const echoes = {}, twigs = [];

  // ---- 沢の音。輪が外へ広がるのが本物、内へ縮むのがこだま ----
  const round = () => { const i = st().hear; return i > 2 ? [] : [{ ...POOLS[i], real: true }, ...FAKES[i].map((p, k) => ({ ...p, id: `${i}${k}` })).filter(p => !st().fooled.includes(p.id))]; };
  const sources = () => G.boss?.st === 'split' ? [{ x: G.boss.x, z: G.boss.z, real: true }, ...G.foes.filter(f => f.kind === 'v' && f.st !== 'dead')] : step() === 'sound' ? round() : [];
  const ringG = new THREE.RingGeometry(.9, 1, 44).rotateX(-Math.PI / 2), arrowG = new THREE.ShapeGeometry(new THREE.Shape([[-.34, 0], [0, .62], [.34, 0], [0, .16]].map(p => new THREE.Vector2(...p)))).rotateX(-Math.PI / 2);
  const flat = (g, c) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, depthTest: false, fog: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 6; m.frustumCulled = false; scene.add(m); return m; };
  const waves = [...Array(5)].map(() => ({ rings: [0, 1, 2].map(() => flat(ringG, '#1c6f8c')), hand: flat(arrowG, '#1c6f8c') }));
  function listen() { if (ear > 1) return; ear = 5.2; sfx('listen'); if (!G.S.tips.ear) { G.S.tips.ear = 1; toast('外へ広がる輪をさがそう。内へ縮むのは、こだま'); } }
  function stepEar(dt) {
    ear = Math.max(0, ear - dt); const L = ear > 0 && here() ? sources() : [], time = W.uniforms.uTime.value, k = Math.min(1, ear * 2, (5.2 - ear) * 3), split = !!G.boss, big = split ? 2.7 : 3.8;
    waves.forEach((w, i) => {
      const s = L[i]; w.rings.forEach((m, j) => { m.visible = !!s; if (!s) return; const u = (time * .55 + j / 3) % 1, r = s.real ? u : 1 - u; m.position.set(s.x, G.floorY(s.x, s.z) + .5, s.z); m.scale.setScalar(.35 + r * big); m.material.opacity = k * .95 * Math.sin(Math.PI * clamp(u * .92 + .06, 0, 1)); });
      w.hand.visible = !!s && !split; if (s && !split) { const a = Math.atan2(s.x - P.x, s.z - P.z); w.hand.position.set(P.x + Math.sin(a) * 1.9, P.y + .3, P.z + Math.cos(a) * 1.9); w.hand.rotation.y = a + Math.PI; w.hand.material.opacity = k * .85; }
    });
  }
  function stepSound(dt) {   // 沢の音の大きさと向き
    let to = 0, pan = 0; if (here()) { const s = step() === 'sound' ? POOLS[st().hear] : past('village') ? SATO.brook : null; if (s) { const d = hyp(s.x - P.x, s.z - P.z), a = Math.atan2(s.x - P.x, s.z - P.z), base = step() === 'sound' ? clamp(1.1 - d / 24, .14, 1) : clamp(.75 - d / 34, 0, .6); to = base * (ear > 0 ? 1.4 : 1); pan = clamp(Math.cos(G.view.yaw) * Math.sin(a) - Math.sin(G.view.yaw) * Math.cos(a), -1, 1) * Math.min(1, d / 4); if (G.boss) to = 0; if (step() === 'done') to *= .7; } } audio.brook = to; audio.pan = pan;
  }

  // ---- 声の輪。広がる線に触れると痛い。かわすで、くぐり抜ける ----
  const shouts = [...Array(8)].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.93, 1.02, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d5301f', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 4; scene.add(m); return { on: false, m }; });
  function shout(x, z, max = 5.4, dmg = 14, v = 6.4) { const o = shouts.find(o => !o.on); if (!o) return; Object.assign(o, { on: true, x, z, r: .6, max, dmg, v, hit: false }); o.m.position.set(x, G.floorY(x, z) + .35, z); o.m.visible = true; }
  function stepFx(dt) { for (const o of shouts) if (o.on) { if (G.mode === 'play') o.r += o.v * dt; o.m.scale.setScalar(o.r); o.m.material.opacity = .85 * Math.min(1, (o.max - o.r) * 1.2 + .15); const d = hyp(P.x - o.x, P.z - o.z); if (!o.hit && Math.abs(d - o.r) < .42) { if (P.inv > 0) o.hit = P.dodge > 0; else { o.hit = true; G.hurtHero(o.dmg, o.x, o.z); } } if (o.r >= o.max) { o.on = false; o.m.visible = false; } } }
  function clearFx() { for (const o of shouts) { o.on = false; o.m.visible = false; } ear = 0; for (const w of waves) { w.hand.visible = false; w.rings.forEach(m => m.visible = false); } }

  // ---- 里の敵 ----
  const POWER = { e: { hp: 92, exp: 38 }, l: { hp: 108, exp: 42 }, v: { hp: 9999, exp: 0 } }, makeFoe = k => k === 'e' ? M8.makeKodama() : k === 'l' ? M8.makeNeko() : M8.makeSora();
  function stepFoe(f, dt, d, active, safe) {
    let nx = f.x, nz = f.z, sx = 1, sy = 1; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), turn = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; };
    if (f.kind === 'v') { turn(4); pose(f.m, f, time, 0); f.st = f.st === 'dead' ? 'dead' : 'copy'; return [f.x, f.z, 1, 1]; }
    if (f.minion && f.st === 'idle' && active && d < 14) { f.st = 'chase'; f.t = .5; }
    switch (f.st) {
      case 'idle': f.yaw += dt * .5 * Math.sin(time * .4 + f.hx); if (hyp(f.x - f.hx, f.z - f.hz) > 2.5) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.5); if (active && d < 10 && !safe) { f.st = 'chase'; f.t = .8; } break;
      case 'chase': turn(6); if (!active || d > 18 || safe) { f.st = 'idle'; break; }
        if (f.kind === 'e') { go(f.yaw, d > 3.4 ? 2.6 : d < 2 ? -1.4 : 0); f.lift = Math.abs(Math.sin(time * 7 + f.hx)) * .22; if (f.t <= 0 && d < 4.6 && G.foes.filter(o => o.st === 'wind').length < 2) { f.st = 'wind'; f.t = .75; f.n = 2; sfx('echo'); } }
        else { go(f.yaw, d > 7 ? 2.8 : d < 4 ? -2 : 0); f.m.body.rotation.x += dt * (d > 7 ? 4 : d < 4 ? -3 : 0); if (f.t <= 0 && d < 10) { f.st = 'wind'; f.t = .85; sfx('warn'); } } break;
      case 'wind': turn(f.t > .25 ? 6 : 0); if (f.kind === 'e') { sy = 1 + (.75 - f.t) * .35; sx = 1.12; if (f.t <= 0) { shout(f.x, f.z, 5.2); if (--f.n > 0) f.t = .6; else { f.st = 'tired'; f.t = 2.3; } } } else { G.showLane(f, 1.7, 12); f.m.body.rotation.x = Math.sin(time * 30) * .12; if (f.t <= 0) { f.st = 'rush'; f.t = .95; f.hit = false; G.clearTele(f); sfx('dodge'); } } break;
      case 'rush': go(f.yaw, 13); f.m.body.rotation.x += dt * 20; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(16, f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = 2.2; f.m.body.rotation.x = 0; } break;
      case 'tired': sy = .84 + Math.sin(time * 14) * .03; sx = 1.08; f.m.body.rotation.x = 0; if (f.t <= 0) { f.st = 'chase'; f.t = .9; } break;
      case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break;
      default: f.st = 'chase'; f.t = .6;
    }
    return [nx, nz, sx, sy];
  }

  // ---- 杉林の主 ソラミミ ----
  const BHP = 3200;
  const pose = (m, b, time, open) => { m.body.position.y = open ? -.1 : .12 + Math.sin(time * 2.2) * .1; m.body.rotation.x = open * .35; m.ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = s * (-.72 - open * .75 + Math.sin(time * 2.6 + i) * .05); e.rotation.x = .55 + (b.call || 0) * .5; }); };
  function startBoss() { if (!sora) { sora = M8.makeSora(); scene.add(sora.group); } sora.group.visible = true; P.chan = null; G.boss = { kind: 'sora', name: 'ソラミミ', armored: '声だけが返ってきた', ax: A.x, az: A.z, R: A.r, x: A.x, z: A.z - 4, y: 0, yaw: 0, st: 'stalk', t: 1.6, n: 0, max: BHP, hp: BHP, r: 1.5, hitT: 0, open: 0, calls: 0, onHit: () => { const b = G.boss; if (b?.st !== 'split') return false; found(b); return true; } }; }
  const drop = () => { for (const f of G.foes) if (f.kind === 'v' && f.st !== 'dead') G.settle(f, true); };
  function found(b) { drop(); clearFx(); st().found++; b.st = 'open'; b.t = 7.5; sfx('crit'); G.shake(.3); G.burst(b.x, b.y + 2, b.z, '#ffd45e', 26, 6, 6); toast('ほんものだ。いまのうちに打て'); }
  function split(b, hard) {
    b.st = 'split'; b.calls++; b.t = b.calls === 1 ? 16 : hard ? 9 : 11; sfx('echo'); G.burst(b.x, b.y + 1.5, b.z, '#fbf6e8', 40, 7, 6); const n = hard ? 5 : 4, a0 = Math.random() * 6.28, me = Math.floor(Math.random() * n);
    for (let i = 0; i < n; i++) { const a = a0 + i * 6.283 / n, x = A.x + Math.sin(a) * 6.3, z = A.z + Math.cos(a) * 6.3; if (i === me) { b.x = x; b.z = z; } else { const f = G.addFoe('v', x, z); f.st = 'copy'; f.minion = f.noPin = true; f.r = 1.5; f.onHit = () => { st().miss++; G.settle(f, true); sfx('echo'); shout(f.x, f.z, 7.5, 16, 7); toast('こだまだった。輪が縮むほうは、にせもの'); return true; }; } }
    if (b.calls === 1) { ear = 0; listen(); toast('下の「耳をすます」。外へ輪が広がるのが、ほんもの'); }
  }
  function stepBoss(b, dt) {
    const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = b.hp < b.max * .55, d = hyp(P.x - b.x, P.z - b.z), turn = r => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * r); }, go = (a, v) => { b.x += Math.sin(a) * v * dt; b.z += Math.cos(a) * v * dt; }; b.hitT = Math.max(0, b.hitT - dt); let call = 0, lift = 0, sy = 1;
    if (live) {
      b.t -= dt;
      switch (b.st) {
        case 'stalk': turn(4); go(b.yaw + 1.57 * (b.n % 2 ? 1 : -1), 2.3); if (d > 6) go(b.yaw, 2); if (b.t <= 0) { const k = b.n++ % 3; if (k === 0) { b.st = 'shout'; b.t = .8; b.k = hard ? 3 : 2; sfx('echo'); } else if (k === 1) { b.st = 'aim'; b.t = .9; b.k = hard ? 2 : 1; sfx('warn'); } else split(b, hard); } break;
        case 'shout': turn(3); call = 1; sy = 1.06; if (b.t <= 0) { shout(b.x, b.z, 9.5, 16, 7); G.shake(.15); if (--b.k > 0) b.t = .75; else { b.st = 'rest'; b.t = hard ? 1 : 1.4; } } break;
        case 'aim': if (b.t > .3) turn(8); G.showLane(b, 2.9, 12); sy = .9; if (b.t <= 0) { b.st = 'glide'; b.t = .6; b.hit = false; G.clearTele(b); sfx('dodge'); } break;
        case 'glide': go(b.yaw, 16); lift = .5; if (!b.hit && d < 2.1) { b.hit = true; G.hurtHero(18, b.x, b.z); } if (b.t <= 0) { if (--b.k > 0) { b.st = 'aim'; b.t = .65; } else { b.st = 'rest'; b.t = 1.1; } } break;
        case 'rest': turn(2); if (b.t <= 0) { b.st = 'stalk'; b.t = hard ? .6 : 1; } break;
        case 'split': turn(4); if (b.t <= 0) { toast('ほんものを見つけそこねた。声の輪が来る'); for (const f of G.foes) if (f.kind === 'v' && f.st !== 'dead') shout(f.x, f.z, 6, 14); shout(b.x, b.z, 6, 14); drop(); sfx('echo'); b.st = 'rest'; b.t = 1.6; b.n--; } break;
        case 'open': if (b.t <= 0) { b.st = 'stalk'; b.t = 1; sfx('down'); if (hard && !b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('e', A.x + s * 7, A.z + 3); f.st = 'chase'; f.t = 1.4; f.minion = true; } } } break;
      }
      const l = hyp(b.x - A.x, b.z - A.z); if (l > 8.2) { b.x = A.x + (b.x - A.x) / l * 8.2; b.z = A.z + (b.z - A.z) / l * 8.2; }
      if (b.st !== 'glide') for (const o of [b, ...G.foes.filter(f => f.kind === 'v' && f.st !== 'dead')]) { const dx = P.x - o.x, dz = P.z - o.z, m = hyp(dx, dz) || .01; if (m < 1.75) { P.x = o.x + dx / m * 1.75; P.z = o.z + dz / m * 1.75; } }
    }
    b.open += ((b.st === 'open' ? 1 : 0) - b.open) * Math.min(1, dt * 7); b.call = (b.call || 0) + (call - (b.call || 0)) * Math.min(1, dt * 9); b.lift = (b.lift || 0) + (lift - (b.lift || 0)) * Math.min(1, dt * 8); b.y = G.floorY(b.x, b.z); const k = b.hitT > 0 ? 1.05 : 1; sora.group.position.set(b.x, b.y + b.lift, b.z); sora.group.rotation.y = b.yaw; sora.group.scale.set(k, sy * k, k); pose(sora, b, time, b.open); sora.core.visible = b.st === 'open'; sora.core.rotation.y = time * 4;
  }
  function endBoss() { clearFx(); G.clearTele(null); drop(); if (sora) sora.group.visible = false; }
  function meet() {
    return G.act(async () => {
      const S = G.S; P.x = A.x; P.z = A.z + 6.6; P.y = G.floorY(P.x, P.z); P.yaw = Math.PI; G.view.yaw = 0; at('tsugumi', A.x - 3.4, A.z + 9.6, 2.7); G.setCut(A.x + 3.2, P.y + 2.6, A.z + 12.4, A.x - .8, P.y + 1.3, A.z + 5, true);
      if (!S.tips.sora) { await say(Z.meet.slice(0, 2)); face('tsugumi', P.x, P.z); await say(Z.meet.slice(2, 4)); } startBoss(); G.setCut(A.x + (G.tall ? 2 : 5), P.y + 4.2, A.z + (G.tall ? 9 : 7), A.x, P.y + 2.4, A.z - 4, true); sfx('echo'); G.shake(.4); G.burst(A.x, P.y + 2, A.z - 4, '#fbf6e8', 40, 7, 7); await say(Z.meet.slice(4)); S.tips.sora = 1; npc.tsugumi.hide = true;
      S.hp = G.maxHp(); S.food = Math.max(S.food, 3); G.bossBar(true); audio.battle = true; G.boss.t = 1.6; await banner('杉林の主 ソラミミ', '耳をすまして、散らばった中からほんものを打つ', 1900);
    });
  }
  function winBoss() {
    const b = G.boss; G.burst(b.x, b.y + 2, b.z, '#fbf6e8', 60, 9, 8); G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); const S = G.S.sato; S.boss = true; S.step = 'crack'; sfx('settle');
    return G.act(async () => { await fast(500); place(); P.y = G.floorY(P.x, P.z); at('tsugumi', P.x + 1.6, P.z + .8, -1.5); G.lookAtNpc(npc.tsugumi); await say(Z.won); G.gain(200); await fade(true); place(); await fade(false); toast('奥の、三本目の杉へ'); });
  }

  // ---- 動ける範囲と、すべる斜面 ----
  function floor(x, z) { return W.groundY(x, z); }
  function wall() { const s = step(); return s === 'gate' ? [52.2, null] : s === 'sound' ? [SATO.yabu + 1.1, '笹やぶで先が見えない。沢の音をたどろう'] : ['lean', 'village', 'own'].includes(s) ? [-36.2, '杉林には入るなと、ムロに言われている'] : [-99, null]; }
  function move(e, nx, nz, r, hero) {
    const bad = (x, z) => outer(x, z) > -.3 || (z < -38.3 && x < -4 && !SATO.open()); if (bad(nx, nz) && !bad(e.x, e.z)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
    const [lim, why] = wall(); if (hero && e.z >= lim && nz < lim) { nz = lim; if (why && said <= 0) { said = 5; toast(why); } } if (!hero && !G.boss && !e.bold) { if (e.hz > 21) nz = Math.max(nz, 22.2); else nz = clamp(nz, -9, 18.5); }
    for (const l of [W.colliders, solids]) for (const c of l) { const dx = nx - c.x, dz = nz - c.z, R = c.r + r; if (dx * dx + dz * dz < R * R) { const d = hyp(dx, dz) || .01; nx = c.x + dx / d * R; nz = c.z + dz / d * R; } }
    if (hero) for (const k of [...CAST, 'crow']) { const c = npc[k]; if (c.hide || (k === 'tsugumi' && ally.on)) continue; const dx = nx - c.x, dz = nz - c.z, d = hyp(dx, dz) || .01; if (d < .75) { nx = c.x + dx / d * .75; nz = c.z + dz / d * .75; } }
    e.x = nx; e.z = nz;
  }
  const slippery = (x, z) => ROWS.some(w => Math.abs(z - w.z) < 2.1 && Math.abs(x) < 13 && clamp(Math.round(x / SATO.lane), -1, 1) !== w.safe && Math.abs(x - clamp(Math.round(x / SATO.lane), -1, 1) * SATO.lane) < 2.9);
  function stepSlope(dt) {
    if (slide > 0) { slide -= dt; const x = P.x + Math.sin(slide * 9) * dt * 1.5; move(P, x, P.z + 8.8 * dt, .38, true); if (Math.random() < dt * 22) G.burst(P.x, P.y + .1, P.z - .4, '#a9825a', 3, 3, 2); return; }
    if (P.dodge > 0 || !slippery(P.x, P.z)) return; const up = P.mz <= 0; slide = .85; sfx('slide'); G.shake(.3); G.burst(P.x, P.y + .2, P.z, '#a9825a', 16, 4, 3); if (!up) return; st().slip++; G.S.hp = Math.max(1, G.S.hp - 7); G.num(P.x, P.y + 1.8, P.z, 7, 'h'); toast(st().slip < 3 ? '土がずるりと動いた。根もとの曲がった木の間は、すべる' : 'すべった。まっすぐな木の道をさがそう');
  }

  // ---- ツグミがついてくる ----
  const ally = { extra: () => false, get on() { return here() && !G.boss && (['sound', 'lean'].includes(step()) || ally.extra()); } };
  function stepAlly(dt) {
    const c = npc.tsugumi, h = c.h, live = G.mode === 'play', tx = P.x - Math.sin(P.yaw) * .5 - Math.cos(P.yaw) * 1.9, tz = P.z - Math.cos(P.yaw) * .5 + Math.sin(P.yaw) * 1.9; if (live && hyp(P.x - c.x, P.z - c.z) > 13) { c.x = tx; c.z = tz; }
    const close = hyp(P.x - c.x, P.z - c.z) < 2.7, dx = tx - c.x, dz = tz - c.z, d = hyp(dx, dz); let v = 0; if (live && !close && d > .6) { v = Math.min(9, 3 + d * 1.6); const k = Math.min(d, v * dt); let nx = c.x + dx / d * k, nz = c.z + dz / d * k; for (const l of [W.colliders, solids]) for (const o of l) { const ex = nx - o.x, ez = nz - o.z, R = o.r + .3, q = hyp(ex, ez) || .01; if (q < R) { nx = o.x + ex / q * R; nz = o.z + ez / q * R; } } c.x = nx; c.z = nz; c.yaw = Math.atan2(dx, dz); } else if (!live) c.yaw += wrap(Math.atan2(P.x - c.x, P.z - c.z) - c.yaw) * Math.min(1, dt * 5);
    c.vy = c.yaw; h.group.position.set(c.x, floor(c.x, c.z), c.z); h.group.rotation.y = c.yaw; h.walk(dt, clamp(v / 6, 0, 1));
  }

  // ---- 森: 淵を見つける、こだまに会う ----
  const pool = i => G.act(async () => {
    const S = st(), p = POOLS[i], y = W.height(p.x, p.z); clearFx(); S.hear = i + 1; G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - p.x, f.z - p.z) < 9) G.settle(f, true); }); P.x = p.x + 1.9; P.z = p.z + 1.6; P.y = floor(P.x, P.z); P.yaw = Math.atan2(-1.9, -1.6); Object.assign(npc.tsugumi, { x: p.x - 1.9, z: p.z + 1.5 }); G.setCut(p.x + (G.tall ? 1.4 : 3.2), y + 3.6, p.z + (G.tall ? 7.4 : 6), p.x, y + .9, p.z); W.setSurvey(i, p.x, p.z, 6.5, 0); sfx('settle'); await fast(700); await say([['tsugumi', POOL[i][1]]]); G.gain(35);
    if (i < 2) { toast(`${POOL[i][0]}　次の音をさがそう`); return; } await say(Z.forest); S.step = 'lean'; sync(); G.setCut(3, 9, 30, 0, 4.5, 14); sfx('settle'); await fast(1500); toast('笹やぶの先に、斜面への道が開けた');
  });
  function fooled(p) { const S = st(); S.fooled.push(p.id); clearFx(); sync(); sfx('echo'); G.shake(.25); G.burst(p.x, floor(p.x, p.z) + .8, p.z, '#a8a398', 18, 4, 4); toast(Z.fake[(S.fooled.length - 1) % 3]); for (const s of S.fooled.length > 1 ? [-1, 1] : [1]) { const f = G.addFoe('e', p.x + s * 1.8, p.z + 1.2); f.st = 'chase'; f.t = 1.1; f.minion = true; } }

  // ---- 門 ----
  const gate = () => G.act(async () => {
    P.x = .3; P.z = 53.2; P.y = floor(P.x, P.z); P.yaw = Math.PI; at('muro', -.5, 50.7, .2); at('tsugumi', 1.35, 49.5, -.2); G.setCut(G.tall ? 2.5 : 3.6, 3.4, G.tall ? 57.6 : 55.6, G.tall ? .35 : 0, 1.55, 51.2); await say(Z.gate); const i = await ask(Z.gateQ.map((q, j) => [j, q])); await say(Z.gateA[i]); await say(Z.wrap.slice(0, 2)); await fade(true); G.gear(true); P.yaw = Math.PI - .5; sfx('build'); await fade(false); await say(Z.wrap.slice(2)); npc.muro.hide = true; at('tsugumi', .9, 51.1, .3); G.lookAtNpc(npc.tsugumi); await say(Z.teach); G.S.sato.step = 'sound'; G.S.tips.ear = 0; toast('「耳をすます」で、沢の音をさがそう');
  });
  const arrive = () => G.act(async () => { const S = st(); P.x = .4; P.z = -12.4; P.y = floor(P.x, P.z); P.yaw = Math.PI; Object.assign(npc.tsugumi, { x: -1, z: -13.6 }); G.setCut(G.tall ? 1 : 3, 19, -8.6, G.tall ? 0 : -1, 9.5, -25, true); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); await banner('名なしの里', '名前はあるのに、地図がない', 2600); face('tsugumi', P.x, P.z); npc.tsugumi.yaw = .9; G.lookAtNpc(npc.tsugumi); await say(Z.slope); S.step = 'village'; await fade(true); place(); await fade(false); toast('里の三人に、場所の名前を聞こう'); });

  // ---- 割れ目 ----
  const look = () => G.act(async () => {
    const S = G.S.sato, y = floor(31, -54); P.x = 31.9; P.z = -52.6; P.y = floor(P.x, P.z); P.yaw = Math.PI - .15; at('tsugumi', 29.7, -52.9, 2.2); G.setCut(G.tall ? 31 : 33.6, y + 2.6, G.tall ? -47.6 : -49.6, 31, y + (G.tall ? 1.2 : .7), -54, true); await say(Z.crack.slice(0, 1)); G.setCut(30.8, y + 2.1, -52.2, 30.9, y - .1, -54.7, true); await say(Z.crack.slice(1, 3)); G.setCut(G.tall ? 34 : 34.6, y + 2, G.tall ? -49 : -50.4, 31.6, y + 1.1, -52.9, true); await say(Z.crack.slice(3));
    W.setSurvey(6, 31.5, -54.5, 9, 0); G.setCut(G.tall ? 6 : 10, G.tall ? 48 : 40, G.tall ? 4 : -4, G.tall ? 5 : 4, 9, G.tall ? -40 : -42, true); await fast(1200); await say(Z.crack2.slice(0, 2)); G.lookAtNpc(npc.tsugumi); await say(Z.crack2.slice(2)); const k = await ask(Object.entries(WATCH).map(([v, w]) => [v, w.name, w.note]), '割れ目を、どう見守る');
    await fade(true); S.watch = k; putWatch(); W.setSurvey(6, 31.5, -54.5, 9, 0, true); G.setCut(G.tall ? 32 : 35, y + 3.4, G.tall ? -46 : -47.6, 30, y + .6, -53.6, true); await fade(false); sfx('build'); await say(Z.after[k].slice(0, 2)); at('muro', 28.4, -50, 2.3); npc.muro.base = 2.3; G.setCut(G.tall ? 34.6 : 33, y + 2.7, G.tall ? -45.8 : -47.5, G.tall ? 29.2 : 29.6, y + .8, -51.1, true); face('muro', P.x, P.z); await say(Z.after[k].slice(2)); G.S.hp = G.maxHp(); sfx('level'); await banner(WATCH[k].name, WATCH[k].gift, 3000);
    at('muro', 30.6, -53, 2.9); at('tsugumi', 33.4, -51.4, -2.4); P.x = 32.2; P.z = -50.9; P.yaw = -2.5; G.setCut(G.tall ? 30 : 29.4, y + 2.5, G.tall ? -46.6 : -48.2, 31.1, y + .8, -53, true); await say(Z.last.slice(0, 2)); npc.muro.base = npc.muro.vy = .2; G.setCut(28.6, y + 2.8, -58.4, 27, y + .8, -49, false); npc.muro.walk = [22, -41]; await say(Z.last.slice(2, 3)); G.lookAtNpc(npc.tsugumi); await say(Z.last.slice(3, 4)); npc.muro.walk = null;
    const b = SATO.brook; G.setCut(b.x + (G.tall ? 5 : 8), 16.5, b.z + (G.tall ? 12 : 9), b.x, 11, b.z, true); await say(Z.last.slice(4)); S.step = 'done';
    await G.finish(Z.epilogue[k], `${{ eda: '割れ目は、枝を立てて見守ることにした。', naru: '割れ目には、鳴子を張ることにした。', muro: '割れ目は、里のみんなで見張ることになった。' }[k]}ポルの布は、まだ巻かれたまま。`, '第三部 第一章 おわり', [['沢を聞きちがえた', `${S.fooled.length}回`], ['斜面ですべった', `${S.slip}回`], ['ソラミミの声にだまされた', `${S.miss}回`], ['聞いた名前', `${S.heard.length}/3`], ['見守り方', { eda: '枝', naru: '鳴子', muro: '見張り番' }[k]], ['測量士レベル', G.S.lv]]); P.x = 2; P.z = -20; P.yaw = Math.PI; G.view.yaw = 0; W.dark.haze = .1; G.placeAll();
  });
  function putWatch() {
    if (watch) { set.remove(watch); watch = null; } const k = G.S.sato?.watch; if (!k) return; watch = new THREE.Group(); const L = crack.line, put = (o, x, z, r) => { o.position.set(x, W.height(x, z), z); o.rotation.y = r; watch.add(o); }, side = (i, d) => { const p = L[i], q = L[i + 1], a = Math.atan2(q.x - p.x, q.z - p.z); return [p.x + Math.cos(a) * d, p.z - Math.sin(a) * d, a]; };
    if (k === 'eda') for (let i = 12; i < 180; i += 8) for (const d of [-.62, .62]) { const [x, z, a] = side(i, d); if (hyp(x - SATO.cedars[2][0], z - SATO.cedars[2][1]) > 1.7) put(M8.makeTwig(d < 0 ? '#d5472a' : '#f3c64f'), x, z, a); }
    if (k === 'naru') for (const i of [28, 48, 66, 104, 128, 152]) { const [x, z, a] = side(i, 0); put(M8.makeNaru(), x, z, a); } if (k === 'muro') { put(M8.makeTag(), 28.2, -51.8, .5); put(M8.makeTag(), 3.4, -25.4, .2); }
    set.add(watch);
  }

  // ---- 土地の出入り、人の置き場所 ----
  function init() {
    if (made) return; made = true; const g = M8.makeCrack(SATO.crack, W.height); crack = g; set.add(g); const S = new THREE.InstancedMesh(sasa(), W.paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), 34), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    yabu = new THREE.Group(); set.add(yabu); for (let i = 0; i < 34; i++) { const x = -15.5 + i * .95, z = SATO.yabu + (i % 2) * .7 - .2; S.setMatrixAt(i, m.compose(new THREE.Vector3(x, W.height(x, z) - .05, z), q.setFromAxisAngle(up, i * 1.7), new THREE.Vector3(1.55, 1.75 + (i % 3) * .2, 1.55))); } S.frustumCulled = false; yabu.add(S);
    FAKES.forEach((l, i) => l.forEach((p, k) => { const r = M8.makeEchoRock(); r.position.set(p.x, W.height(p.x, p.z) - .1, p.z); r.rotation.y = Math.atan2(-p.x, 30 - p.z); r.visible = false; set.add(r); echoes[`${i}${k}`] = { r, ...p }; }));
    for (const [x, z] of [[30.4, -53.6], [30.7, -55.2]]) { const t = M8.makeTwig(); t.position.set(x, W.height(x, z), z); twigs.push(t); set.add(t); }
  }
  function sync() {
    const S = st(); yabu.visible = !past('lean'); crack.visible = past('crack'); solids.length = 0; for (const k in echoes) { const o = echoes[k]; o.r.visible = S.fooled.includes(k); if (o.r.visible) solids.push({ x: o.x, z: o.z, r: 1.1 }); }
  }
  const tint = quick => { const S = st(); POOLS.forEach((p, i) => { if (S.hear > i) W.setSurvey(i, p.x, p.z, 6.5, 0, quick); }); Object.keys(SPOT8).forEach((k, i) => { if (S.heard.includes(k)) W.setSurvey(3 + i, PLACE[k].x, PLACE[k].z, WIDE[k], 0, quick); }); if (S.watch) W.setSurvey(6, 31.5, -54.5, 9, 0, quick); };
  function enter() { init(); sync(); tint(true); putWatch(); slide = 0; W.dark.haze = past('village') ? .1 : .5; }
  function place() {
    const on = here(); set.visible = on; G.gear(on && past('sound')); for (const k of CAST) npc[k].hide = true; if (!on) { if (W.area === 'valley' && G.S.stage >= 18 && G.S.ending !== 'cut') at('crow', 5.8, 7.6, -1.1); W.dark.haze = 0; audio.brook = 0; if (sora) sora.group.visible = false; return; } for (const k in npc) npc[k].hide = true; const s = step(); sync();
    at('crow', SATO.crow.x, SATO.crow.z, 1.9); at('hagi', -7, -15.4, -.9); at('kinu', -14.6, -29.6, -2.3); at('tobi', 10.8, -15.3, 1.8);
    if (s === 'gate') { at('muro', -.5, 50.7, .1); at('tsugumi', 1.35, 49.5, -.1); return; } if (s === 'sound' || s === 'lean') { at('tsugumi', P.x + 1.3, P.z + 1.2, 0); at('muro', 2.2, -28, .1); return; }
    at('muro', 2.2, -28, .1); at('tsugumi', 2.8, -18.6, -.4); if (s === 'own') at('tsugumi', 17.6, -33.6, -1.2); if (s === 'grove') { at('tsugumi', 18.2, -35, 2.4); npc.muro.hide = true; } if (s === 'crack') { at('tsugumi', 28.4, -51.2, -.6); npc.muro.hide = true; } if (s === 'done') { at('tsugumi', 4.6, -20.4, -.8); if (st().watch === 'muro') at('muro', 28.8, -50.2, 2.6); }
  }
  async function start(recap = false) {   // act の中から呼ぶ
    await fade(true); if (W.area !== 'valley') { P.x = 0; P.z = 12; await wait(30); G.enterArea('valley'); } const c = npc.crow; c.hide = false; P.x = c.x - 1.6; P.z = c.z + 1.5; P.y = G.floorY(P.x, P.z); P.yaw = .5; G.setCut(P.x + 2.2, P.y + 2.2, P.z + 3.4, P.x, P.y + 1, P.z, true); await fade(false); if (recap) await say(Z.recap); await say(Z.letter); G.lookAtNpc(c); await say(Z.crow); G.S.sato = fresh();
    await G.travel('sato', .6, 59.4, Math.PI); G.setCut(G.tall ? .6 : 2.6, 4.6, 66.5, 0, 2, 46, true); await banner('第三部　白い所', '第一章　測らないでください', 3200); P.x = SATO.crow.x + 1.9; P.z = SATO.crow.z + 1.3; P.y = floor(P.x, P.z); G.lookAtNpc(npc.crow); await say(Z.arrive); G.cutTo(null); toast('霧の中の、人影のほうへ');
  }
  const goto = () => { const back = past('sound'); return G.travel('sato', .6, 58.6, Math.PI).then(() => { if (back) toast(Z.back); }); };
  const rest = () => { if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('湯気の立つ汁で体力が戻り、むすびをもらった'); sfx('ok'); } };

  return {
    POWER, makeFoe, stepFoe, stepBoss, winBoss, endBoss, clearFx, floor, move, calm, here, place, enter, ally, stepAlly, listen, sources, meet, slippery, shout, at, face, set, solids, rest, get crack() { return crack; }, SATO, OLD, get ear() { return ear; }, start: r => G.act(() => start(r)), spawns: () => calm() ? [] : SPAWN8, bonus: k => G.S.sato?.watch === k,
    respawn: boss => boss ? [19.6, -34.6] : past('village') ? [.4, -15] : step() === 'lean' ? [0, 22.6] : st().hear ? [POOLS[st().hear - 1].x + 1.9, POOLS[st().hear - 1].z + 1.8] : [0, 49.5],
    zones: () => shouts.filter(o => o.on && !o.hit).map(o => { const d = hyp(P.x - o.x, P.z - o.z); return { o, t: (d - o.r) / o.v, d }; }),
    update(dt) {
      stepFx(dt); stepEar(dt); stepSound(dt); said = Math.max(0, said - dt); if (!here()) return; const live = G.mode === 'play', S = st(), s = S.step, dk = W.dark; dk.haze += ((G.boss ? .3 : P.z > 20 ? s === 'done' ? .5 : .92 : P.z > -10 ? .4 : .08) - dk.haze) * Math.min(1, dt * .9); if (document.body.classList.contains('cut')) dk.haze = Math.min(dk.haze, P.z > 48 ? .55 : P.z > 20 ? .7 : .05);
      const m = npc.muro; if (m.walk) { const a = Math.atan2(m.walk[0] - m.x, m.walk[1] - m.z); m.x += Math.sin(a) * dt * 1.7; m.z += Math.cos(a) * dt * 1.7; m.vy = m.base = a; }
      if (!live || G.boss) return; if (s === 'gate' && P.z < 54.2) return void gate();
      if (s === 'sound') { const p = POOLS[S.hear]; if (hyp(P.x - p.x, P.z - p.z) < 2.7) return void pool(S.hear); for (const q of round()) if (!q.real && hyp(P.x - q.x, P.z - q.z) < 2.6) { fooled(q); break; } }
      stepSlope(dt); if (s === 'lean' && P.z < SATO.up - .4) return void arrive(); if (s === 'grove' && hyp(P.x - A.x, P.z - A.z) < 8.6) meet();
    },
    near(add, D) {
      if (!here()) return; if (G.boss) { if (G.boss.st === 'split') add(40, 41, '耳をすます', listen); return; } const s = step();
      for (const k of [...CAST, 'crow']) if (!npc[k].hide && !(k === 'tsugumi' && ally.on)) add(D(npc[k].x, npc[k].z), 2.3, '話す', () => G.talkTo(k)); if (s === 'sound') add(40, 41, '耳をすます', listen); if (s === 'crack') add(D(OLD.x, OLD.z) * .3, 1.1, '根もとを見る', look);
    },
    async talk(k) {
      if (k === 'crow' && G.S.stage >= 18) {
        const S = G.S.sato; if (here()) { await say(past('done') ? Z.crow9 : [...Z.crow1, ...Z.crow2]); if (await ask([['stay', 'もう少し、里にいる'], ['back', '谷へ戻る']]) === 'back') { await G.travel('valley', 0, 12, Math.PI); toast(past('sound') ? Z.bye : '谷へ戻った'); } return true; }
        if (!S) { if (await ask(Z.crowQ.map((q, j) => [j, q])) === 0) { await start(); return true; } return false; } if (await ask([['go', '名なしの里へ行く'], ['no', 'またにする']]) === 'go') await goto(); return true;
      }
      if (!here() || !CAST.includes(k)) return false; const S = st(), s = S.step, done = s === 'done';
      if (SPOT8[k]) { const first = !S.heard.includes(k); await say(Z[k + (first ? '' : '2')]); if (first && s === 'village') { S.heard.push(k); const p = PLACE[k], y = W.height(p.x, p.z), i = Object.keys(SPOT8).indexOf(k); { const q = k === 'tobi' ? [-6, 6, 6.5] : k === 'kinu' ? [6, 9, 9] : [7, 8, 10], w = G.tall ? 1.35 : 1; G.setCut(p.x + q[0] * w, y + q[1] * w, p.z + q[2] * w, p.x, y + (k === 'tobi' ? 1 : 0), p.z); } W.setSurvey(3 + i, p.x, p.z, WIDE[k], 0); sfx('settle'); await fast(1500); await banner(SPOT8[k], `言い伝え「${SAY8[k]}」`, 3200); G.gain(40); if (S.heard.length === 3) { S.step = 'own'; await fade(true); place(); await fade(false); toast(Z.heard[0]); } } if (k === 'hagi') rest(); }
      else if (k === 'muro') { await say(done ? Z.muro9[S.watch] : G.S.tips.muro ? Z.muro2 : Z.muro1); G.S.tips.muro = 1; if (!done) rest(); }
      else if (k === 'tsugumi') { if (s === 'own') { await say(Z.own); S.step = 'grove'; sync(); at('tsugumi', 18.2, -35, 2.4); toast('杉林の奥、三本目の杉へ'); } else await say(done ? Z.tsugumi9[S.watch] : s === 'sound' ? Z.tsugumiG : s === 'lean' ? Z.tsugumiL : s === 'crack' ? [['tsugumi', 'その太い杉の、根もと。……見て。']] : s === 'grove' ? [['tsugumi', 'この先。離れないでね。']] : Z.tsugumi1); }
      return true;
    },
    goal() {   // 第三部の目的。関わらないときは null
      const S = G.S.sato; if (!here()) { if (!S) return G.S.sea3?.step === 'done' && W.area !== 'ebb' && W.area !== 'port' ? W.area === 'valley' ? ['第三部　クロウと話す', npc.crow.x, npc.crow.z] : ['第三部　谷でクロウと話す', null] : null; if (S.step === 'done' || (G.S.sea && G.S.sea3?.step !== 'done')) return null; return W.area === 'valley' ? ['クロウと、名なしの里へ', npc.crow.x, npc.crow.z] : ['谷でクロウと話し、名なしの里へ', null]; }
      const s = step(), b = G.boss; if (b) return b.st === 'split' ? ['耳をすまして、ほんものを打つ', null] : [b.st === 'open' ? 'ソラミミを打つ' : '声の輪をかわす', b.x, b.z];
      if (s === 'gate') return ['霧の中の人影と話す', -.5, 50.7]; if (s === 'sound') return [`沢の音をたどる(${S.hear}/3)`, null]; if (s === 'lean') return ['まっすぐな木の道を選んで登る', 0, SATO.up - 2];
      if (s === 'village') { const l = Object.keys(SPOT8).filter(k => !S.heard.includes(k)).map(k => npc[k]).sort((p, q) => hyp(P.x - p.x, P.z - p.z) - hyp(P.x - q.x, P.z - q.z))[0]; return [`場所の名前を聞く(残り${3 - S.heard.length})`, l.x, l.z]; }
      if (s === 'own') return ['ツグミと話す', npc.tsugumi.x, npc.tsugumi.z]; if (s === 'grove') return ['杉林の奥へ', A.x, A.z]; if (s === 'crack') return ['三本目の杉を見る', OLD.x, OLD.z]; return ['第三部 第一章 おわり。自由に歩ける', null];
    },
    pins: () => { if (!here()) return []; const S = st(); return [...POOLS.filter((_, i) => S.hear > i).map((p, i) => ({ ...p, name: POOL[i][0], done: true })), ...Object.keys(SPOT8).filter(k => S.heard.includes(k)).map(k => ({ ...PLACE[k], name: SPOT8[k], done: true })), ...(past('crack') ? [{ x: SATO.cedars[2][0], z: SATO.cedars[2][1], name: '三本目の杉', done: true }] : [])]; },
    notes: () => { const S = G.S.sato; if (!S) return []; return [['名なしの里', [['沢の淵', `${S.hear}/3`], ...Object.keys(SPOT8).map(k => S.heard.includes(k) ? [SPOT8[k], `${NAMES[k]}に聞いた`] : ['？', '里の人に聞く']), ['割れ目', S.watch ? WATCH[S.watch].name : past('crack') ? '三本目の杉の根もと' : '？']]], ...(S.heard.length ? [['言い伝え', S.heard.map(k => [SPOT8[k], SAY8[k]])]] : [])]; },
  };
}

