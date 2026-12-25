// 第三部「白い所」第二章の進行。第一章(white1.js)の上に重ねて動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';

import * as M9 from './models9.js';
import { SATO } from './sato.js';
import { Z2, ORDER, LINE, SHOW } from './story9.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const STEPS = ['sight', 'crow', 'muro', 'quiet', 'dry', 'done'], { spring: B, source: Q } = SATO;
// 見通し。red の竹の手前で、red と blue が重なる所に立つ。from: 目安の立ち位置、wet: オドミが湧く所
export const SIGHT = {
  kinu: { red: [-14.4, -27.4], blue: [-14.9, -13.6], from: [-14.2, -32.6], wet: [-16.4, -26.4], n: 2 },
  hagi: { red: [-9.4, -13.7], blue: [11.4, -14.4], from: [-13.6, -13.6], wet: [-8.6, -18.6], n: 2 },
  tobi: { red: [13.4, -23.6], blue: [13.7, -35], from: [13.3, -20.2], wet: [9.6, -21.6], n: 3 },
};
// 百二十年まえの境。割れ目の両端につながる
const OLD = [[-25, -36], [-19.6, -37.2], [-14.4, -33], [-14.5, -24], [-14.9, -14.6], [-8, -13.7], [2, -14], [11.4, -14.4], [13.2, -18.4], [13.5, -27], [13.9, -36], [16.4, -45], [18, -53.4]];
const NAWA = { x: -3.1, z: -29.2 };

export function white2(G, one) {
  const { P, npc, scene } = G, { at, face, floor } = one, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'sato', set = new THREE.Group(); scene.add(set); set.visible = false;
  const fresh = () => ({ step: 'sight', n: 0, miss: 0, found: 0, show: null }), st = () => G.S.sato2, step = () => st()?.step, past = k => !!st() && STEPS.indexOf(step()) >= STEPS.indexOf(k), first = () => G.S.sato?.step === 'done', cur = () => step() === 'sight' ? SIGHT[ORDER[st().n]] : null;
  let made = false, hata = [], ropes = [], old = null, nawa = null, dama = null, grass = null, spots = [], cd = 0, growT = 1, seen = false, bare = false, held = false;   // seen: 古い線を見せている間
  SATO.open = () => past('quiet'); one.ally.extra = () => here() && ['sight', 'quiet'].includes(step());

  // ---- 見通し。胸の高さから、二本の竹へ線がのびる ----
  const beam = c => { const m = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; scene.add(m); return m; }, beams = [beam('#d5301f'), beam('#1c6f8c')];
  const off = () => { const s = cur(); if (!s) return null; const d = hyp(s.red[0] - P.x, s.red[1] - P.z), a = Math.atan2(s.red[0] - P.x, s.red[1] - P.z), b = Math.atan2(s.blue[0] - P.x, s.blue[1] - P.z); return { d, gap: Math.abs(wrap(a - b)), back: hyp(s.blue[0] - P.x, s.blue[1] - P.z) > hyp(s.blue[0] - s.red[0], s.blue[1] - s.red[1]) }; };
  const aligned = () => { const o = off(); return !!o && o.back && o.d > 1.7 && o.d < 11 && o.gap < .045; };
  function stepBeams() {
    const s = here() && G.mode === 'play' && !G.boss ? cur() : null, o = s && off(), on = !!o && o.d < 13, ok = on && aligned();
    [s?.red, s?.blue].forEach((p, i) => { const m = beams[i]; m.visible = on; if (!on) return; const y0 = P.y + 1.15, y1 = W.height(p[0], p[1]) + (i ? 2.7 : 2.5), dx = p[0] - P.x, dz = p[1] - P.z, l = hyp(dx, dz, y1 - y0), t = .9 / l; m.position.set(P.x + dx * (.5 + t / 2), y0 + (y1 - y0) * (.5 + t / 2), P.z + dz * (.5 + t / 2)); m.scale.set(ok ? 2.1 : 1, ok ? 2.1 : 1, l - .9); m.lookAt(p[0], y1, p[1]); m.material.opacity = ok ? 1 : .75; });
  }
  const tie = () => G.act(async () => {
    const S = st(), k = ORDER[S.n], s = SIGHT[k], c = npc[k], T = G.tall; drop(); S.n++; P.yaw = Math.atan2(s.red[0] - P.x, s.red[1] - P.z); sfx('build'); sync(); const mx = (s.red[0] + P.x) / 2, mz = (s.red[1] + P.z) / 2, bx = s.blue[0] - s.red[0], bz = s.blue[1] - s.red[1], l = hyp(bx, bz), y = floor(mx, mz);
    { const q = k === 'tobi' ? -1 : 1; G.setCut(P.x - bx / l * (T ? 8 : 6) + bz / l * 4 * q, y + 5.6, P.z - bz / l * (T ? 8 : 6) - bx / l * 4 * q, mx + bx / l * 5, y + .6, mz + bz / l * 5, true); } toast(`${LINE[k]}に、縄を張った(${S.n}/3)`); await fast(600); sfx('settle'); await fast(2300);
    { const o = k === 'kinu' ? 1 : -1; P.x += bz / l * 1.15 * o; P.z -= bx / l * 1.15 * o; P.y = floor(P.x, P.z); }
    const a = P.yaw + Math.PI - .7; at(k, P.x + Math.sin(a) * 1.9, P.z + Math.cos(a) * 1.9, 0); face(k, P.x, P.z); { const t = npc.tsugumi, b = a + 1.15; t.x = P.x + Math.sin(b) * 2.4; t.z = P.z + Math.cos(b) * 2.4; face('tsugumi', P.x, P.z); } G.lookAtNpc(c); await say(Z2.tie[k]); G.gain(45);
    if (S.n < 3) { wetUp(s); place(true); toast(Z2.odomi); return; }
    W.dark.far = 1; G.setCut(T ? 0 : 2, T ? 74 : 34, T ? 4 : -4, 0, 9, -25, true); sfx('settle'); await fast(900); await say(Z2.closed); S.step = 'crow'; await fade(true); W.dark.far = 0; place(); wetUp(s); await fade(false); toast('里の入口へ');
  });
  function wetUp(s) { sfx('splash'); for (let i = 0; i < s.n; i++) { const a = i * 2.2 + 1, x = s.wet[0] + Math.cos(a) * 1.5, z = s.wet[1] + Math.sin(a) * 1.5, f = G.addFoe('d', x, z); f.st = 'rise'; f.t = 1.3 + i * .35; f.minion = f.bold = true; G.burst(x, floor(x, z) + .3, z, '#a07a4c', 12, 4, 4); } }
  const drop = () => { for (const f of G.foes) if (f.kind === 'd' && f.st !== 'dead') G.settle(f, true); };

  // ---- オドミ。土にもぐって近づき、足もとから飛びだす ----
  function stepFoe(f, dt, d, active, safe) {
    if (f.kind !== 'd') return one.stepFoe(f, dt, d, active, safe); let nx = f.x, nz = f.z, sx = 1, sy = 1; const time = W.uniforms.uTime.value, live = G.mode === 'play', turn = r => { f.yaw += wrap(Math.atan2(P.x - f.x, P.z - f.z) - f.yaw) * Math.min(1, dt * r); };
    switch (f.st) {
      case 'rise': sy = clamp(1.3 - f.t, .05, 1); turn(6); if (f.t <= 0) { f.st = 'chase'; f.t = 1; } break;
      case 'chase': turn(6); if (live && d > 3.4) { nx += Math.sin(f.yaw) * 2.7 * dt; nz += Math.cos(f.yaw) * 2.7 * dt; } sy = .92 + Math.sin(time * 6 + f.hx) * .08; if (live && f.t <= 0 && d < 7 && G.foes.filter(o => o.st === 'wind' || o.st === 'rush').length < 2) { f.st = 'wind'; f.t = 1.05; sfx('warn'); G.burst(f.x, f.y + .2, f.z, '#a07a4c', 10, 3, 2); } break;
      case 'wind': { sy = Math.max(.08, (f.t - .75) * 3); if (f.t > .38) { f.tx = P.x; f.tz = P.z; } const k = Math.min(1, dt * 7); nx += (f.tx - f.x) * k; nz += (f.tz - f.z) * k; G.showRing(f, f.tx, f.tz, 1.9); if (f.t <= 0) { f.st = 'rush'; f.t = .4; G.clearTele(f); sfx('splash'); G.shake(.12); G.burst(f.x, f.y + .3, f.z, '#a07a4c', 18, 5, 6); if (d < 1.95) G.hurtHero(14, f.x, f.z); } break; }
      case 'rush': f.lift = Math.sin(clamp(f.t / .4, 0, 1) * Math.PI) * 1.2; sy = 1.2; sx = .86; if (f.t <= 0) { f.st = 'tired'; f.t = 2.1; } break;
      case 'tired': sy = .8 + Math.sin(time * 14) * .03; sx = 1.14; if (f.t <= 0) { f.st = 'chase'; f.t = 1.1; } break;
      case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .6; } break;
      default: f.st = 'chase'; f.t = .6;
    }
    return [nx, nz, sx, sy];
  }

  // ---- 沢の主 ダマリ。音を消して土にもぐる。揺れる草を見て、杖でつく ----
  const BHP = 5600, ripples = [...Array(12)].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6b4a24', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 4; scene.add(m); return { m, t: 9 }; });
  const ripple = (x, z, big = 1.6) => { const o = ripples.find(o => o.t > 1.1); if (!o) return; Object.assign(o, { t: 0, big }); o.m.position.set(x, floor(x, z) + .14, z); o.m.visible = true; };
  function stepRipples(dt) { for (const o of ripples) if (o.t <= 1.1) { o.t += dt; o.m.scale.setScalar(.3 + o.t * o.big); o.m.material.opacity = Math.max(0, .75 * (1 - o.t / 1.1)); o.m.visible = o.t < 1.1; } }
  const stub = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  function stepGrass(b) {
    if (!grass?.visible) return; const [m, q, q2, v, s, ax] = stub, time = W.uniforms.uTime.value, up = new THREE.Vector3(0, 1, 0), on = b?.st === 'hide', flat = b && !on && b.sink < .5 && (!b.kind || !b.hidden);
    spots.forEach((p, i) => { let lean = 0, a = p.y; if (on) { const dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz); if (d < 3) { a = Math.atan2(dx, dz); lean = (1 - d / 3) * (.75 + Math.sin(time * 17 + i) * .35); } } else if (flat) { const dx = p.x - b.x, dz = p.z - b.z, s = Math.sin(b.yaw), c = Math.cos(b.yaw), u = dx * c - dz * s, w = dx * s + dz * c; if (Math.abs(u) < 2.3 && w > -5 && w < 3.4) { a = Math.atan2(dx, dz); lean = 1.35; } } const h = hyp(p.x - P.x, p.z - P.z); if (h < .9 && lean < .4) { a = Math.atan2(p.x - P.x, p.z - P.z); lean = .5 * (1 - h / .9); } ax.set(Math.cos(a), 0, -Math.sin(a)); q.setFromAxisAngle(ax, lean); q2.setFromAxisAngle(up, p.y); grass.setMatrixAt(i, m.compose(v.set(p.x, p.h, p.z), q.multiply(q2), s.setScalar(p.s))); }); grass.instanceMatrix.needsUpdate = true;
  }
  function startBoss() { if (!dama) { dama = M9.makeDamari(); scene.add(dama.group); } dama.group.visible = true; P.chan = null; G.boss = { kind: 'dama', name: 'ダマリ', armored: '音もなく、はじかれた', ax: B.x, az: B.z, R: B.r, x: B.x, z: B.z - 4.4, y: 0, yaw: 0, st: 'gulp', t: 1.8, n: 0, max: BHP, hp: BHP, r: 1.6, hitT: 0, open: 0, hides: 0, sink: 0, fakes: [], hidden: false }; }
  const quietOn = v => { audio.hush = v; };
  function dive(b, hard) { b.st = 'dive'; b.t = .7; sfx('gulp'); G.burst(b.x, b.y + .3, b.z, '#8a6539', 26, 6, 4); b.hard = hard; }
  function hide(b) { b.st = 'hide'; b.hidden = true; b.hides++; b.t = b.hides === 1 ? 15 : b.hard ? 9 : 11; b.go = 0; b.rip = 0; b.fakes = b.hard ? [0, 1].map(i => ({ a: i * 3 + 1, x: B.x, z: B.z })) : []; if (b.hides === 1) toast('草の揺れる所へ行き、「杖でつく」'); else if (b.hard && !b.told) { b.told = 1; toast('波紋がふえた。草が揺れるのは、ほんものだけ'); } }
  const poke = () => {
    const b = G.boss; if (!b || b.st !== 'hide' || cd > 0) return; cd = .9; sfx('poke'); P.swing = .3; P.swingMax = .34; P.combo = 2; P.struck = true; ripple(P.x + Math.sin(P.yaw) * .8, P.z + Math.cos(P.yaw) * .8, 2.2); G.burst(P.x + Math.sin(P.yaw) * .8, P.y + .1, P.z + Math.cos(P.yaw) * .8, '#c9b68e', 10, 3, 3);
    if (hyp(P.x - b.x, P.z - b.z) < 2.9) { st().found++; b.hidden = false; b.st = 'open'; b.t = 7.5; b.sink = .4; P.x = b.x + Math.sin(P.yaw + Math.PI) * 2.6; P.z = b.z + Math.cos(P.yaw + Math.PI) * 2.6; b.yaw = Math.atan2(P.x - b.x, P.z - b.z); sfx('crit'); G.shake(.4); G.burst(b.x, b.y + 1, b.z, '#8a6539', 40, 8, 8); toast('とび出した。いまのうちに打て'); }
    else { st().miss++; under(b); toast('ここではなかった。足もとに来る'); }
  };
  function under(b) { b.st = 'under'; b.t = 1.15; b.tx = P.x; b.tz = P.z; sfx('warn'); }
  function stepBoss(b, dt) {
    if (b.kind !== 'dama') return one.stepBoss(b, dt); const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = b.hp < b.max * .55, d = hyp(P.x - b.x, P.z - b.z), turn = r => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * r); }; b.hitT = Math.max(0, b.hitT - dt); let sink = 0, mouth = .12 + Math.sin(time * 2) * .04, lift = 0; cd = Math.max(0, cd - dt);
    if (live) {
      b.t -= dt;
      switch (b.st) {
        case 'gulp': mouth = 1; if (b.t > .35) { turn(3); if (d > 2.4) { const k = 3.3 * dt / d; G.moveTo(P, P.x + (b.x - P.x) * k, P.z + (b.z - P.z) * k, .38, true); } if (Math.random() < dt * 18) G.burst(P.x + (Math.random() - .5) * 3, P.y + .6, P.z + (Math.random() - .5) * 3, '#e9e2cf', 2, 2, 1); } if (b.t <= 0) { sfx('slam'); G.shake(.3); if (d < 3.3) G.hurtHero(20, b.x, b.z); b.st = 'spit'; b.t = .5; b.k = hard ? 3 : 2; } break;
        case 'spit': turn(3); mouth = .8; if (b.t <= 0) { one.shout(b.x, b.z, 9.8, 15, 7); sfx('echo'); if (--b.k > 0) b.t = .75; else { b.st = 'rest'; b.t = 1.1; } } break;
        case 'rest': turn(2); if (b.t <= 0) dive(b, hard); break;
        case 'dive': sink = 1; if (b.t <= 0) hide(b); break;
        case 'hide': {
          sink = 1; b.go -= dt; if (b.go <= 0) { b.go = 2.3; const a = b.hides + b.t * 2.1 + b.n++ * 2.4, r = 3 + (b.n * 1.7) % 4.6; b.gx = B.x + Math.cos(a) * r; b.gz = B.z + Math.sin(a) * r; }
          if (b.go > .9) { const dx = b.gx - b.x, dz = b.gz - b.z, l = hyp(dx, dz); if (l > .2) { b.x += dx / l * dt * Math.min(4.2, l * 3); b.z += dz / l * dt * Math.min(4.2, l * 3); } }
          for (const f of b.fakes) { f.a += dt * .8; const r = 5.4 + Math.sin(f.a * 1.7) * 2; f.x = B.x + Math.cos(f.a) * r; f.z = B.z + Math.sin(f.a) * r; } b.rip -= dt; if (b.rip <= 0) { b.rip = .55; ripple(b.x, b.z); for (const f of b.fakes) ripple(f.x, f.z); }
          if (b.t <= 0) under(b); break; }
        case 'under': sink = 1; if (b.t > .36) { b.tx = P.x; b.tz = P.z; } G.showRing(b, b.tx, b.tz, 2.7); { const k = Math.min(1, dt * 7); b.x += (b.tx - b.x) * k; b.z += (b.tz - b.z) * k; } if (b.t <= 0) { b.hidden = false; G.clearTele(b); b.st = 'leap'; b.t = .55; b.sink = .3; turn(99); sfx('slam'); G.shake(.45); G.burst(b.x, b.y + .4, b.z, '#8a6539', 40, 8, 7); if (d < 2.75) G.hurtHero(20, b.x, b.z); } break;
        case 'leap': lift = Math.sin(clamp(b.t / .55, 0, 1) * Math.PI) * 1.5; mouth = .9; if (b.t <= 0) { b.st = 'open'; b.t = 2.4; b.short = true; } break;
        case 'open': mouth = .5 + Math.sin(time * 9) * .12; if (b.t <= 0) { const s = b.short; b.short = false; sfx('down'); if (s) dive(b, hard); else { b.st = 'gulp'; b.t = hard ? 1.5 : 1.9; sfx('gulp'); if (hard && !b.called) { b.called = true; wetUp({ wet: [B.x, B.z + 5], n: 2 }); } } } break;
      }
      const l = hyp(b.x - B.x, b.z - B.z); if (l > 8) { b.x = B.x + (b.x - B.x) / l * 8; b.z = B.z + (b.z - B.z) / l * 8; } if (!b.hidden && b.st !== 'leap' && d < 1.9) { const m = d || .01; P.x = b.x + (P.x - b.x) / m * 1.9; P.z = b.z + (P.z - b.z) / m * 1.9; }
    }
    quietOn(b.hidden || b.st === 'dive' ? 1 : 0); b.sink += (sink - b.sink) * Math.min(1, dt * 8); b.open += ((b.st === 'open' ? 1 : 0) - b.open) * Math.min(1, dt * 7); b.mouth = (b.mouth || 0) + (mouth - (b.mouth || 0)) * Math.min(1, dt * 9); b.y = floor(b.x, b.z); const g = dama.group, k = b.hitT > 0 ? 1.24 : 1.18; g.visible = b.sink < .93; g.position.set(b.x, b.y - b.sink * 2.2 + lift, b.z); g.rotation.y = b.yaw; g.scale.setScalar(k); dama.jaw.rotation.x = -b.mouth * .75; dama.body.rotation.z = b.open * .22 * Math.sin(time * 5); dama.tail.forEach((t, i) => t.rotation.y = Math.sin(time * 3 - i * .8) * .32); dama.core.visible = b.st === 'open'; dama.core.rotation.y = time * 4;
  }
  function endBoss() { one.endBoss(); quietOn(0); drop(); if (dama) dama.group.visible = false; for (const o of ripples) { o.t = 9; o.m.visible = false; } }
  const inB = () => hyp(P.x - B.x, P.z - B.z);
  function meet() {
    return G.act(async () => {
      const S = G.S; drop(); P.x = B.x + .4; P.z = B.z + 5.4; P.y = floor(P.x, P.z); P.yaw = Math.PI; G.view.yaw = 0; at('tsugumi', B.x - 1.6, B.z + 6.2, 2.8); grass.visible = true; quietOn(1); sfx('gulp'); G.setCut(B.x + (G.tall ? 1.4 : 3), P.y + 3, B.z + (G.tall ? 11.4 : 10.4), B.x - .4, P.y + 1.1, B.z + 3, true);
      if (!S.tips.dama) { await say(Z2.meet.slice(0, 2)); G.setCut(B.x + 1.6, P.y + 3.4, B.z + (G.tall ? 5 : 3.6), B.x, P.y + .4, B.z - 4.4, true); await say(Z2.meet.slice(2)); } startBoss(); const b = G.boss; G.setCut(B.x + (G.tall ? 1.5 : 4.4), P.y + 3.4, B.z + (G.tall ? 5.4 : 3), B.x, P.y + 1, B.z - 4.4, true); sfx('slam'); G.shake(.5); G.burst(b.x, P.y + .6, b.z, '#8a6539', 46, 8, 7); S.tips.dama = 1; npc.tsugumi.hide = true;
      S.hp = G.maxHp(); S.food = Math.max(S.food, 3); G.bossBar(true); audio.battle = true; b.t = 1.9; await banner('沢の主 ダマリ', '揺れる草をさがして、杖でつく', 2100);
    });
  }
  function winBoss() {
    if (G.boss.kind !== 'dama') return one.winBoss(); const b = G.boss; G.burst(b.x, b.y + 1, b.z, '#fbf6e8', 60, 9, 8); G.endBoss(); st().step = 'dry'; sfx('settle'); return G.act(async () => { await fast(500); await last(); });
  }

  // ---- 物語の場面 ----
  async function open() {
    G.S.sato2 = fresh(); G.S.tips.dama = 0; await fade(true); bare = true; place(); tone(); const b = SATO.brook, y = floor(b.x, b.z); P.x = b.x + 3.1; P.z = b.z + 1.8; P.y = floor(P.x, P.z); P.yaw = -2.1; at('kinu', b.x + 1.2, b.z + 3, 0); face('kinu', P.x, P.z); at('tsugumi', b.x + 3.9, b.z - .4, 0); face('tsugumi', b.x, b.z); G.setCut(b.x + (G.tall ? 4.4 : 6.6), y + 5, b.z + (G.tall ? 12.4 : 7), b.x + (G.tall ? 2.4 : 1.2), y + .9, b.z + .6, true); await fade(false); await banner('第二章　言い伝えの線', '白い所', 2900); await say(Z2.open.slice(0, 2)); face('tsugumi', P.x, P.z); G.lookAtNpc(npc.tsugumi); await say(Z2.open.slice(2, 6)); G.lookAtNpc(npc.kinu); await say(Z2.open.slice(6, 7)); sfx('knock'); await say(Z2.open.slice(7));
    const s = SIGHT.kinu; await fade(true); bare = false; place(true); npc.kinu.hide = true; P.x = s.from[0] + 2.6; P.z = s.from[1] + .6; P.y = floor(P.x, P.z); P.yaw = .2; at('tsugumi', P.x - 1.3, P.z + 1.5, 0); face('tsugumi', P.x, P.z); G.setCut(s.from[0] + (G.tall ? 1.8 : 3.4), P.y + 4.2, s.from[1] - (G.tall ? 5.4 : 4), s.red[0], P.y + 1.6, s.red[1] + 4, true); await fade(false); await say(Z2.teach.slice(0, 3)); G.lookAtNpc(npc.tsugumi); await say(Z2.teach.slice(3, 4)); sfx('knock'); await say(Z2.teach.slice(4)); G.view.yaw = Math.PI; npc.kinu.hide = false; toast('赤い布と青い布が重なる所をさがそう');
  }
  async function crowScene() {
    const S = st(), c = npc.crow, T = G.tall; drop(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); npc.muro.hide = true; P.x = c.x - 1.5; P.z = c.z - 1.6; P.y = floor(P.x, P.z); at('tsugumi', c.x + .9, c.z - 2.3, 0); face('tsugumi', c.x, c.z); G.lookAtNpc(c); await say(Z2.crow); await fade(true); S.step = 'muro'; seen = true; sync(); growT = 0; old.grow(0); W.dark.far = 1; G.setCut(T ? -1 : 2, T ? 80 : 41, T ? -2 : -7, T ? -1 : 0, 9, T ? -31 : -30, true); await fade(false); growT = 0; W.setSurvey(7, 0, -25, 22, 0); await fast(2600); sfx('settle'); await say(Z2.over); 
    await fade(true); W.dark.far = 0; seen = false; growT = 1; sync(); at('kinu', c.x - 3.6, c.z - 2.4, 0); at('hagi', c.x - 2.7, c.z - 3.7, 0); for (const k of ['kinu', 'hagi']) face(k, c.x, c.z); G.setCut(c.x + (T ? .4 : 1.6), P.y + 3.1, c.z - (T ? 13 : 8.4), c.x - 1.1, P.y + 1, c.z - 1.6, true); await fade(false); await say(Z2.before.slice(0, 5)); sfx('knock'); await say(Z2.before.slice(5)); G.gain(60); await fade(true); place(); await fade(false); toast('ムロに、わけを聞きに行こう');
  }
  async function muroScene() {
    const S = st(), T = G.tall, y = floor(0, -28), X = i => NAWA.x + M9.KNOTS[i]; P.x = 1; P.z = -25.6; P.y = floor(P.x, P.z); P.yaw = Math.PI; at('muro', 2.4, -27.2, 0); at('crow', -1.1, -25.2, 0); at('tsugumi', 4.5, -25.7, 0); for (const k of ['muro', 'crow', 'tsugumi']) face(k, k === 'muro' ? P.x : 2.4, k === 'muro' ? P.z : -27.2);
    const wide = () => G.setCut(T ? 1.4 : -.6, y + 3, T ? -14.6 : -20.6, T ? 1.6 : 1, y + 1.05, -26.6, true), aside = v => { npc.crow.hide = npc.tsugumi.hide = v; P.x = v ? 7 : 1; P.z = v ? -22 : -25.6; P.y = floor(P.x, P.z); }; wide(); await say(Z2.muro); await fade(true); sfx('build'); S.rope = 1; sync(); at('muro', X(27) + 1.1, NAWA.z + .5, 0); face('muro', P.x, P.z); aside(true); await fade(false);
    G.setCut(NAWA.x + 1.1, y + 1.9, NAWA.z + (T ? 5.2 : 3.4), NAWA.x + (T ? 1.3 : 1.5), y + 1.3, NAWA.z, true); await say(Z2.rope); G.setCut(X(26) + .6, y + 2, NAWA.z + (T ? 7 : 3.6), X(26) + .8, y + 1.35, NAWA.z, false); await fast(1500); await say(Z2.rope2); aside(false); wide(); face('tsugumi', npc.muro.x, npc.muro.z); await say(Z2.rope3); const i = await ask(Z2.ropeQ.map((q, j) => [j, q])); G.setCut(npc.muro.x + (T ? .5 : 1), y + 1.9, npc.muro.z + (T ? 3.9 : 3.1), npc.muro.x - .3, y + (T ? 1.1 : 1.3), npc.muro.z, true); await say(Z2.ropeA[i]); await say(Z2.why.slice(0, 3)); wide(); await say(Z2.why.slice(3, 4)); sfx('knock'); await say(Z2.why.slice(4));
    S.step = 'quiet'; quietOn(.85); tone(); { const b = SATO.brook; G.setCut(b.x + (T ? 4 : 6), 15.4, b.z + (T ? 10 : 8), b.x, 11, b.z, true); } await fast(1400); await say(Z2.hush.slice(0, 1)); at('kinu', -1.4, -27.3, 0); face('kinu', 2, -27); wide(); await say(Z2.hush.slice(1)); await fade(true); place(); await fade(false); toast('かたり沢の上流、割れ目の向こうへ');
  }
  async function last() {
    const S = st(), T = G.tall; quietOn(.85); P.x = B.x + .4; P.z = B.z + 2; P.y = floor(P.x, P.z); at('tsugumi', B.x + 2.1, B.z + 2.6, 0); face('tsugumi', P.x, P.z); dama ||= M9.makeDamari(); if (!dama.group.parent) scene.add(dama.group); dama.group.visible = true; dama.group.position.set(B.x - 1, floor(B.x - 1, B.z - 3.4), B.z - 3.4); dama.group.rotation.y = 1.15; dama.group.scale.setScalar(1.18); stepGrass({ x: B.x - 1, z: B.z - 3.4, yaw: 1.15, sink: 0 }); held = true; dama.jaw.rotation.x = -.6; dama.core.visible = false; dama.body.rotation.z = 0; grass.visible = true; face('tsugumi', B.x, B.z - 3); P.yaw = 2.9;
    G.setCut(B.x + (T ? 2.4 : 4.6), P.y + 3.2, B.z + (T ? 9.4 : 7.6), B.x, P.y + 1, B.z - .6, true); await say(Z2.won.slice(0, 1)); face('tsugumi', P.x, P.z); G.lookAtNpc(npc.tsugumi); await say(Z2.won.slice(1)); await fade(true); held = false; dama.group.visible = false; P.x = -20.8; P.z = -39.6; P.y = floor(P.x, P.z); P.yaw = -.7; at('tsugumi', -19, -40, -.8); G.setCut(T ? -20.4 : -18.6, P.y + (T ? 5 : 4), T ? -28.4 : -31.4, T ? -20.8 : -22, P.y + .2, -39, true); await fade(false); await say(Z2.dry.slice(0, 2)); sfx('knock'); await say(Z2.dry.slice(2)); G.gain(220);
    const y = floor(0, -28), wide = () => G.setCut(T ? 1.2 : -.2, y + 3.1, T ? -14.2 : -19.8, T ? 1.3 : .8, y + 1.05, -26.6, true); await fade(true); P.x = 1; P.z = -25.4; P.y = floor(P.x, P.z); P.yaw = Math.PI; at('muro', 2.2, -27.5, 0); at('crow', -1.2, -26, 0); at('kinu', -.2, -27.6, 0); at('tsugumi', 3.5, -25.5, 0); at('hagi', 14, -20, 0); at('tobi', 12.4, -20.4, 0); for (const k of ['muro', 'crow', 'kinu', 'tsugumi']) face(k, k === 'crow' ? 2.2 : P.x, k === 'crow' ? -27.5 : P.z); wide(); await fade(false); await say(Z2.back);
    const k = await ask(Object.entries(SHOW).map(([v, w]) => [v, w.name, w.note]), 'ムロの縄を、だれに見せる'); await fade(true); S.show = k; sync(); if (k === 'minna') { P.x = .6; P.z = -19.2; at('hagi', -1.7, -19.6, 0); at('tobi', 2.2, -19.9, 0); at('muro', 3.7, -22, 0); at('kinu', -2.9, -20.2, 0); at('tsugumi', 3.6, -19.7, 0); at('crow', -4.4, -21.4, 0); for (const n of ['hagi', 'tobi', 'kinu', 'tsugumi', 'crow']) face(n, npc[n].x * .5, -22.3); face('muro', 0, -19.5); P.yaw = Math.PI; P.y = floor(P.x, P.z); G.setCut(T ? 0 : 1.6, y + 3.4, T ? -9 : -12.8, 0, y + 1, -21.6, true); } else { npc.crow.hide = npc.kinu.hide = true; G.lookAtNpc(npc.muro); face('tsugumi', npc.muro.x, npc.muro.z); }
    await fade(false); await say(Z2.after[k]); G.S.hp = G.maxHp(); sfx('level'); await banner(SHOW[k].name, SHOW[k].gift, 3000); { const r = SATO.rock, h = floor(r.x, r.z); await fade(true); for (const n of ['tobi', 'hagi', 'crow', 'muro', 'kinu', 'tsugumi']) npc[n].hide = true; G.setCut(r.x - (T ? 5 : 7), h + 3.2, r.z + (T ? 8 : 6.4), r.x - .6, h + 1.7, r.z, true); await fade(false); await say(Z2.last.slice(0, 1)); sfx('slam'); G.shake(.5); await say(Z2.last.slice(1)); }
    S.step = 'done'; quietOn(0); await G.finish(Z2.epilogue[k], { minna: 'ムロの縄は、里のみんなで見た。', tsugumi: 'ムロの縄は、ツグミが引きついだ。', matsu: 'ムロが自分で話すのを、待つことにした。' }[k] + '沢は、まだ黙ったまま。', '第三部 第二章 おわり', [['張った縄', '3本'], ['ダマリを見つけた', `${S.found}回`], ['杖のつきまちがい', `${S.miss}回`], ['縄を見せた相手', { minna: '里のみんな', tsugumi: 'ツグミ', matsu: 'まだ、だれにも' }[k]], ['測量士レベル', G.S.lv]]); P.x = 0; P.z = -18; P.yaw = Math.PI; G.view.yaw = 0; G.placeAll();
  }

  // ---- 置き場所と見た目 ----
  function init() {
    if (made) return; made = true; ropes = ORDER.map(k => { const s = SIGHT[k], g = M9.makeRope([s.from, s.red, s.blue], W.height); set.add(g); return g; }); hata = ORDER.map(k => { const s = SIGHT[k], g = new THREE.Group(); [[s.red, '#d5301f'], [s.blue, '#2f7fa6']].forEach(([p, c]) => { const m = M9.makeHata(c); m.position.set(p[0], W.height(p[0], p[1]), p[1]); m.rotation.y = Math.atan2(s.blue[0] - s.red[0], s.blue[1] - s.red[1]) + Math.PI / 2; g.add(m); }); set.add(g); return g; });
    old = M9.makeOldLine(OLD, W.height); set.add(old); nawa = M9.makeNawa(); set.add(nawa); const R = W.rng(77); for (let i = 0; i < 1400 && spots.length < 300; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 8.9, x = B.x + Math.cos(a) * r, z = B.z + Math.sin(a) * r; if (spots.some(p => hyp(p.x - x, p.z - z) < .7)) continue; spots.push({ x, z, y: R() * 6, s: .6 + R() * .34, h: W.height(x, z) - .03 }); }
    grass = new THREE.InstancedMesh(M9.susuki(), M9.toon, spots.length); grass.frustumCulled = false; set.add(grass); stepGrass(null);
  }
  function tone() { const w = SATO.water; if (!w) return; const [c, e] = past('quiet') ? ['#86745c', '#1c140c'] : st() ? ['#b99663', '#3a2a14'] : ['#7fb3bd', '#1f4a52']; w.color.set(c); w.emissive.set(e); }
  function sync() {
    const S = st(); set.visible = here() && !!S; if (!S) return; ropes.forEach((r, i) => r.visible = S.n > i); hata.forEach((h, i) => h.visible = step() === 'sight' && S.n === i && !bare); old.visible = seen; grass.visible = past('quiet'); nawa.visible = !!S.rope && (!past('done') && !S.show || S.show === 'minna'); if (S.show === 'minna') nawa.position.set(-2.4, floor(0, -22.4), -22.4); else nawa.position.set(NAWA.x, floor(NAWA.x + 2, NAWA.z), NAWA.z);
  }
  function place(keep) {   // keep: 途中でついて来るツグミは動かさない
    const t = npc.tsugumi, k0 = [t.x, t.z]; one.place(); if (!here()) { set.visible = false; audio.hush = 0; for (const m of beams) m.visible = false; if (dama) dama.group.visible = false; return; } if (!st()) return sync(); const s = step(); sync(); if (dama && !G.boss) dama.group.visible = false;
    at('kinu', -12.2, -32.8, -1.2); at('muro', 2.4, -27.6, .1); if (s === 'sight') { if (keep) { t.x = k0[0]; t.z = k0[1]; } else at('tsugumi', P.x + 1.4, P.z + 1.2, 0); }
    if (s === 'crow' || s === 'muro') { at('crow', 1.4, -17, Math.PI); at('tsugumi', 5, -20.4, -.6); } if (s === 'muro') at('crow', -2, -24.4, 2.6); if (s === 'quiet' || s === 'dry') { at('crow', -2.2, -25.4, 1.4); at('kinu', -1, -28, .3); at('tsugumi', P.x + 1.4, P.z + 1, 0); }
    if (s === 'done') { at('crow', -3.4, -15.6, .7); at('tsugumi', 4.6, -20.4, -.8); if (S9().show === 'minna') at('muro', 3.6, -23.6, .2); } npc.crow.h.shears.visible = false;
  }
  const S9 = () => st() || {};
  const enter = () => { one.enter(); init(); tone(); if (st()) W.setSurvey(7, 0, -25, past('muro') ? 22 : 0, 0, true); quietOn(past('quiet') && !past('done') ? .85 : 0); };
  const goto = async () => { await G.travel('sato', .4, -14.4, Math.PI); toast('ツグミが、里まで案内してくれた'); };
  const leave = async () => { if (await ask([['stay', 'もう少し、里にいる'], ['back', '谷へ戻る']]) === 'back') { npc.crow.h.shears.visible = true; await G.travel('valley', 0, 12, Math.PI); toast('里の外なので、ポルの布をほどいた'); } };

  const over = {
    POWER: { ...one.POWER, d: { hp: 118, exp: 46 } }, makeFoe: k => k === 'd' ? M9.makeOdomi() : one.makeFoe(k), stepFoe, stepBoss, winBoss, endBoss, place, enter, poke, aligned, tie, meet2: meet, SIGHT, B, get cd() { return cd; }, get nawa() { return nawa; },
    calm: () => one.calm() && !G.foes.some(f => f.kind === 'd' && f.st !== 'dead'), bonus2: k => st()?.show === k,
    clearFx() { one.clearFx(); for (const o of ripples) { o.t = 9; o.m.visible = false; } },
    respawn: boss => { drop(); return boss && st() && past('quiet') ? [-19.4, -35.4] : one.respawn(boss); },
    update(dt) {
      one.update(dt); stepBeams(); stepRipples(dt); if (!here() || !st()) return; if (!held) stepGrass(G.boss); const s = step(); if (growT < 1) { growT = Math.min(1, growT + dt * .3); old.grow(growT); }
      audio.brook *= past('quiet') ? 0 : .75; if (s === 'quiet' && !G.boss) quietOn(.85); if (P.z < -40 && P.x < -5) W.dark.haze = Math.max(W.dark.haze, .16); if (G.mode !== 'play' || G.boss) return;
      if (s === 'quiet' && inB() < 7.6) meet(); else if (s === 'dry') G.act(last);   // 途中で閉じたときは、続きの場面から
    },
    near(add, D) { if (G.boss?.kind === 'dama') { if (G.boss.st === 'hide') add(40, 41, '杖でつく', poke); return; } one.near(add, D); if (here() && step() === 'sight' && aligned()) add(.05, 1, '縄を張る', tie); },
    async talk(k) {
      if (!first()) return one.talk(k); const S = st(), s = step();
      if (k === 'crow' && !here()) { if (await ask([['go', '名なしの里へ行く'], ['no', 'またにする']]) === 'go') await goto(); return true; }
      if (!here() || !(k === 'crow' || Z2.say[k])) return one.talk(k);
      if (!S) { if (k !== 'tsugumi') return one.talk(k); await say(Z2.call); if (await ask(Z2.callQ.map((q, j) => [j, q])) === 0) await open(); else await one.talk(k); return true; }
      if (k === 'crow' && s === 'crow') { await crowScene(); return true; } if (k === 'muro' && s === 'muro') { await muroScene(); return true; }
      if (s === 'done') { const l = Z2.done[k]; await say(Array.isArray(l) ? l : l[S.show]); } else await say(Z2.say[k][s] || Z2.say[k].quiet || Z2.say[k].sight || []); if (k === 'crow') { if (s === 'sight') return one.talk(k); await leave(); } if (k === 'hagi') one.rest(); return true;
    },
    goal() {
      if (!first() || G.boss?.kind === 'sora') return one.goal(); const S = st(), s = step(), b = G.boss;
      if (!here()) { if (s === 'done' || (G.S.sea && G.S.sea3?.step !== 'done')) return one.goal(); return W.area === 'valley' ? ['クロウと、名なしの里へ', npc.crow.x, npc.crow.z] : ['谷でクロウと話し、名なしの里へ', null]; }
      if (b) return b.st === 'hide' ? ['草の揺れる所を、杖でつく', null] : [b.st === 'open' ? 'ダマリを打つ' : b.st === 'gulp' ? '吸いこまれないように離れる' : b.st === 'under' ? '足もとの輪から出る' : 'ダマリの動きを見る', b.x, b.z];
      if (!S) return ['第二章　ツグミと話す', npc.tsugumi.x, npc.tsugumi.z]; if (s === 'sight') { const q = cur(), o = off(); return aligned() ? ['重なった。縄を張る', null] : [`${LINE[ORDER[S.n]]}で、赤と青の布を重ねる(${S.n}/3)`, ...(o.d < 9 && o.back ? [null] : q.from)]; }
      if (s === 'crow') return ['里の入口で、クロウと話す', npc.crow.x, npc.crow.z]; if (s === 'muro') return ['ムロに、わけを聞く', npc.muro.x, npc.muro.z]; if (s === 'quiet') return ['かたり沢の上流へ', ...(P.z > -36 && P.x > -14 ? [-17.6, -36] : [B.x, B.z])]; return ['第三部 第二章 おわり。自由に歩ける', null];
    },
    pins: () => [...one.pins(), ...(here() && past('dry') ? [{ x: Q.x, z: Q.z + 3, name: '沢の源', done: true }] : [])],
    notes: () => { const S = st(), l = one.notes(); if (!S) return l; return [['言い伝えの線', [...ORDER.map((k, i) => [LINE[k], S.n > i ? '縄を張った' : '縄はまだ']), ['大ぬけの境', past('muro') ? '割れ目とつながり、里を囲む' : '？'], ['ムロの縄', S.rope ? '二十八年ぶんの結び目' : '？'], ['沢の水', past('dry') ? '割れ目の底へ落ちている' : past('quiet') ? '止まった' : '濁っている'], ...(past('done') ? [['沢が黙ったら', '横の尾根へ上る']] : [])]], ...l]; },
  };
  return new Proxy(one, { get: (t, k) => k in over ? over[k] : t[k], set: (t, k, v) => { if (k in over) over[k] = v; else t[k] = v; return true; } });
}
