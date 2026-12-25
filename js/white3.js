// 第三部「白い所」第三章の進行。第一章・第二章の上に重ねて動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M9 from './models9.js';
import * as MX from './models10.js';
import { makeRain, makeLantern } from './models4.js';
import { makeTorch } from './models6.js';
import { SATO, STAKES, westOut, rawHeight } from './sato.js';
import { Z3, MAP, ROUNDS } from './story10.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait, startGauge, startMargin, startLevel } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const STEPS = ['gauge', 'line', 'words', 'path', 'drain', 'dawn', 'stone', 'done'], { arena: A, ridge: R, stone: ST } = SATO, OLD = { x: 31.4, z: -53.2 }, ALL = ['tsugumi', 'muro', 'kinu', 'hagi', 'tobi', 'crow'];
// 逃げる列が歩く道
const WALK = [[1, -20], [-6, -25.6], [-13.5, -28.4], ...SATO.way, [-48, -17.4], [-51.5, -19]], LEN = WALK.slice(1).reduce((l, p, i) => [...l, l[i] + hyp(p[0] - WALK[i][0], p[1] - WALK[i][1])], [0]), along = s => { s = clamp(s, 0, LEN.at(-1)); let i = 1; while (i < LEN.length - 1 && LEN[i] < s) i++; const t = (s - LEN[i - 1]) / (LEN[i] - LEN[i - 1]), a = WALK[i - 1], b = WALK[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), Math.atan2(b[0] - a[0], b[1] - a[1])]; };
const near = (x, z) => { let m = 99, r = 0; for (let s = 0; s < LEN.at(-1); s += .5) { const [a, b] = along(s), d = hyp(a - x, b - z); if (d < m) { m = d; r = s; } } return r; }, HEAD = [9, ...STAKES.map(p => near(p.x, p.z) - 2.6)];

export function white3(G, two) {
  const { P, npc, scene } = G, { at, face, floor } = two, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'sato', set = new THREE.Group(); scene.add(set); set.visible = false;
  const fresh = () => ({ step: 'gauge', g: 0, n: 0, miss: 0, lost: 0, holes: [], mm: null, map: null }), st = () => G.S.sato3, step = () => st()?.step, past = k => !!st() && STEPS.indexOf(step()) >= STEPS.indexOf(k), first = () => G.S.sato2?.step === 'done';
  let made = false, rain = null, wet = false, fence = null, mud = null, stone = null, stakes = [], puddles = [], yama = null, seeps = [], jets = [], surge = null, train = null, lamps = [], falls = null, view = null, calmT = 0;
  const extra = two.ally.extra; two.ally.extra = () => extra() || (here() && step() === 'path'); SATO.west = () => past('path');

  // ---- 天気と時刻 ----
  function mood() {
    const s = step(), dk = W.dark, dark = here() && (view ? view === 'night' || view === 'dawn' : ['line', 'words', 'path', 'drain', 'dawn'].includes(s)), rainy = here() && (view ? view !== 'clear' && view !== 'dawn' : dark);
    if (here() && st()) { dk.night = dark ? 1 : 0; dk.dawn = view === 'dawn' ? 1 : 0; dk.far = dark || past('stone') ? 1 : 0; dk.moon = dark && !dk.dawn ? 1 : 0; dk.mist = 0; } wet = rainy; if (rain) rain.visible = rainy; if (st() || !here()) audio.rain = rainy ? .75 : 0;
  }
  const fallen = v => { SATO.fall = v ? 1 : 0; if (!made) return; mud.visible = !!v; mud.flow(1); if (two.crack) two.crack.visible = !v; SATO.houses.forEach(l => l.forEach(m => { m.rotation.x = 0; })); SATO.giants.forEach((m, i) => { const [x, z] = SATO.cedars[i], o = m.userData; o.rot ??= m.rotation.clone(); m.rotation.copy(o.rot); m.position.set(x, rawHeight(x, z) - .3, z); if (v && i < 2) sink(i, 1); }); hideSmall(v); };
  // くずれたあとは、土の下になった小さな物に、ぶつからないようにする
  const hideSmall = v => { for (const c of W.colliders) { if (v && c.r <= 1.8 && c.x0 == null && c.x > -15 && c.x < 17 && c.z < -10 && c.z > -58 && rawHeight(c.x, c.z) + 1.4 < W.height(c.x, c.z)) { c.x0 = c.x; c.x = 999; } else if (!v && c.x0 != null) { c.x = c.x0; c.x0 = null; } } };
  const DOWN = [[4, -42, .9], [9.4, -44.4, -1.1]];
  function sink(i, k) { const m = SATO.giants[i], [x, z] = SATO.cedars[i], [tx, tz, tilt] = DOWN[i], e = k * k * (3 - 2 * k), px = lerp(x, tx, e), pz = lerp(z, tz, e); m.position.set(px, lerp(rawHeight(x, z), rawHeight(tx, tz) + 1.6, e) - .3, pz); m.rotation.set(m.userData.rot.x + 1.25 * e, m.userData.rot.y, tilt * e * .5); }

  // ---- 逃げる人の列。固い杭のところまで、縄をにぎって上がってくる ----
  const LOOK = ['kinu', 'hagi', 'tobi', 0, 1, 2, 3, 4, 1, 0];
  function crowd(on) {
    if (on && !train) { train = new THREE.Group(); scene.add(train); train.men = LOOK.map((k, i) => { const h = M.makeHuman(typeof k === 'string' ? M.PEOPLE[k] : MX.FOLK[k]); train.add(h.group); const l = i % 2 ? null : makeTorch(); if (l) { l.scale.setScalar(.82); train.add(l); } return { h, l, s: 0 }; }); train.rope = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .05, 1), new THREE.MeshBasicMaterial({ color: '#c9a25a' }), LOOK.length - 1); train.rope.frustumCulled = false; train.add(train.rope); train.men.forEach((m, i) => { m.s = head() - i * 1.5; }); }
    if (!on && train) { scene.remove(train); train = null; }
  }
  const head = () => HEAD[Math.min(st()?.n || 0, HEAD.length - 1)] + (step() === 'path' ? 0 : 8), rq = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3(), new THREE.Object3D()];
  function stepCrowd(dt, v = 2.3) {
    if (!train) return; const H = head(), pts = []; train.men.forEach((m, i) => { const to = H - i * 1.5, d = to - m.s, k = Math.min(Math.abs(d), v * dt) * Math.sign(d); m.s += k; const [x, z, a] = along(m.s), y = floor(x, z), q = m.h.group; q.position.set(x, y, z); if (Math.abs(d) > .02) q.rotation.y = a; m.h.walk(dt, Math.abs(d) > .05 ? .5 : 0); if (m.l) m.l.position.set(x + Math.cos(a) * .42, y, z - Math.sin(a) * .42); pts.push([x - Math.cos(a) * .3, y + .72, z + Math.sin(a) * .3]); });
    const [mm, , , , , o] = rq; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = hyp(a[0] - b[0], a[1] - b[1], a[2] - b[2]) || .01; o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .06, (a[2] + b[2]) / 2); o.lookAt(b[0], b[1], b[2]); o.scale.set(1, 1, l); o.updateMatrix(); train.rope.setMatrixAt(i - 1, mm.copy(o.matrix)); } train.rope.instanceMatrix.needsUpdate = true;
  }

  // ---- 尾根道の杭。二つの候補から、土の固いほうを選ぶ ----
  const spots = () => { const n = st()?.n; if (step() !== 'path' || n >= 4) return []; const q = STAKES[n]; return [-1, 1].map(s => ({ ...q.at(s), ok: s === q.good })); }, spot = () => spots().find(p => hyp(P.x - p.x, P.z - p.z) < 1.25);
  const RINGS = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1.05, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: .9, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; m.renderOrder = 4; scene.add(m); return m; });
  const plant = () => { const p = spot(); if (!p || P.chan) return; P.chan = { t: 0, p, stop: '杭を打つ手が止まった' }; sfx('build'); };
  function planted(p) {
    const S = st(); if (!p.ok) { S.miss++; sfx('gulp'); toast(Z3.soft[(S.miss - 1) % 3]); G.burst(p.x, P.y + .2, p.z, '#8a6539', 20, 5, 4); odomi(p.x, p.z, 1 + (S.miss > 1 ? 1 : 0)); return; }
    const i = S.n++; sfx('settle'); sync(); W.setSurvey(3 + i, p.x, p.z, 7.2, 0); G.gain(40); toast(Z3.hard[i]); calmT = 0; if (i === 1) { sfx('slam'); G.shake(.45); }
    if (i < 3) { const q = STAKES[i + 1]; odomi(lerp(p.x, q.x, .75), lerp(p.z, q.z, .75), i === 1 ? 2 : 1); if (i === 2) { const f = G.addFoe('e', q.x - 1.5, q.z + .5); f.st = 'chase'; f.t = 1.6; f.minion = f.bold = true; } }
  }
  function odomi(x, z, n) { for (let i = 0; i < n; i++) { const a = i * 2.6 + 1, f = G.addFoe('d', x + Math.cos(a) * 1.3, z + Math.sin(a) * 1.3); f.st = 'rise'; f.t = 1.3 + i * .3; f.minion = f.bold = true; } }
  const drop = () => { for (const f of G.foes) if (f.st !== 'dead' && (f.kind === 'd' || f.bold)) G.settle(f, true); };

  // ---- 山の主 ヤマナリ。倒せない。水抜きの穴を三つあけて、押す力をゆるめる ----
  const BHP = 4500, HOLE = [{ x: 16.6, z: -46.4 }, { x: 23.2, z: -41.4 }, { x: 29.8, z: -46 }], BX = 23.4, BZ = -57.2, HZ = -51.4;
  const rocks = [...Array(8)].map(() => ({ on: false, t: 0, m: null, r: null }));
  function bossInit() {
    if (yama) return; yama = MX.makeYama(); scene.add(yama.group); surge = MX.makeSurge(); scene.add(surge); seeps = HOLE.map(p => { const s = MX.makeSeep(); s.group.position.set(p.x, floor(p.x, p.z), p.z); scene.add(s.group); return s; }); jets = HOLE.map(p => { const j = MX.makeJet(); j.position.set(p.x, floor(p.x, p.z), p.z); scene.add(j); return j; });
    for (const o of rocks) { o.m = MX.makeRock(); o.r = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.4, 34).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d5301f', transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide })); o.m.visible = o.r.visible = false; o.r.renderOrder = 4; scene.add(o.m, o.r); } showBoss(false);
  }
  const showBoss = v => { if (!yama) return; yama.group.visible = v; surge.visible = false; seeps.forEach(s => s.group.visible = v); jets.forEach((j, i) => j.visible = v && !!G.boss?.done?.includes(i)); };
  const holes = b => b.done.length, floorHp = b => BHP * (1 - Math.max(holes(b), 0) / 3);
  function startBoss() { bossInit(); P.chan = null; G.boss = { kind: 'yama', name: 'ヤマナリ', armored: '岩の手応えだ。びくともしない', ax: A.x, az: A.z, R: A.r, x: BX, z: BZ + 3.4, y: 0, yaw: 0, st: 'rest', t: 2, n: 0, max: BHP, hp: BHP, r: 2.6, hitT: 0, open: 0, rise: 1, done: [], half: null, drills: 0, paw: 0, side: 0, px: 0, pz: 0, in: 0, wave: null }; showBoss(true); }
  const hole = () => { const b = G.boss; if (b?.kind !== 'yama' || b.st === 'open') return -1; return HOLE.findIndex((p, i) => !b.done.includes(i) && hyp(P.x - p.x, P.z - p.z) < 1.9); };
  const drill = () => { const i = hole(); if (i < 0 || P.chan) return; P.chan = { t: 0, hole: i, stop: '穴をあける手が止まった' }; sfx('build'); };
  function drilled(i) { const b = G.boss; b.drills++; b.half = i; jets[i].visible = true; b.st = 'open'; b.t = 8.5; b.wave = null; G.clearTele(b); two.clearFx(); sfx('splash'); sfx('crit'); G.shake(.4); G.burst(HOLE[i].x, floor(HOLE[i].x, HOLE[i].z) + 1, HOLE[i].z, '#c6ecf6', 44, 8, 9); toast('水がふき出した。頭が下がったいまのうちに打て'); }
  function stop(b) { b.done.push(b.half); b.half = null; b.st = 'rest'; b.t = 2.6; sfx('settle'); toast(`押す力が弱まった。水抜きの穴(${holes(b)}/3)`); if (holes(b) === 2) odomi(A.x, A.z + 3, 2); }
  const fallRock = (x, z, t) => { const o = rocks.find(o => !o.on); if (!o) return; const l = hyp(x - A.x, z - A.z); if (l > 9.6) { x = A.x + (x - A.x) / l * 9.6; z = A.z + (z - A.z) / l * 9.6; } Object.assign(o, { on: true, t, t0: t, x, z, y: floor(x, z) }); o.r.position.set(x, o.y + .15, z); o.r.visible = true; };
  function stepRocks(dt, live) { for (const o of rocks) { if (!o.on) continue; if (live) o.t -= dt; const k = clamp(o.t / .55, 0, 1); o.r.scale.setScalar(.75 + .25 * (1 - o.t / o.t0)); o.m.visible = o.t < .55; o.m.position.set(o.x, o.y + .5 + k * k * 13, o.z); o.m.rotation.x = o.t * 7; if (o.t <= 0) { o.on = false; o.m.visible = o.r.visible = false; sfx('slam'); G.shake(.14); G.burst(o.x, o.y + .3, o.z, '#8b8271', 12, 5, 5); if (hyp(P.x - o.x, P.z - o.z) < 1.55) G.hurtHero(14, o.x, o.z); } } }
  function clearBoss() { for (const o of rocks) { o.on = false; if (o.m) o.m.visible = o.r.visible = false; } if (surge) surge.visible = false; }
  function stepBoss(b, dt) {
    if (b.kind !== 'yama') return two.stepBoss(b, dt); const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = holes(b) > 0, wild = holes(b) > 1; b.hitT = Math.max(0, b.hitT - dt); let paw = 0, mouth = 0, low = 0;
    if (live) {
      b.t -= dt; const fl = BHP * (1 - (holes(b) + 1) / 3); if (b.st === 'open' && b.hp <= fl && fl > 0) { b.hp = fl; stop(b); }
      switch (b.st) {
        case 'rest': if (b.t <= 0) { const k = b.n++ % 3; if (k === 0) { b.st = 'aim'; b.t = 1.05; b.side = P.x > BX ? 1 : 0; b.k = wild ? 2 : 1; sfx('warn'); } else if (k === 1) { b.st = 'rock'; b.t = 1.7; sfx('slam'); G.shake(.3); const n = 3 + holes(b); fallRock(P.x, P.z, 1.25); for (let i = 1; i < n; i++) { const a = i * 2.4 + b.n, r = 2.4 + (i % 3) * 1.6; fallRock(P.x + Math.cos(a) * r, P.z + Math.sin(a) * r, 1.25 + i * .16); } } else { b.st = 'breath'; b.t = 1.25; sfx('gulp'); } } break;
        case 'aim': paw = .5; if (b.t > .4) { b.px = P.x; b.pz = Math.max(P.z, -52.4); } G.showRing(b, b.px, b.pz, 2.6); if (b.t <= 0) { G.clearTele(b); b.st = 'slam'; b.t = .85; sfx('slam'); G.shake(.5); G.burst(b.px, floor(b.px, b.pz) + .3, b.pz, '#8a6c4a', 30, 7, 5); if (hyp(P.x - b.px, P.z - b.pz) < 2.6) G.hurtHero(20, b.px, b.pz); two.shout(b.px, b.pz, hard ? 8.6 : 6.4, 13, 6.6); } break;
        case 'slam': paw = 1; if (b.t <= 0) { if (--b.k > 0) { b.st = 'aim'; b.t = .9; b.side = 1 - b.side; sfx('warn'); } else { b.st = 'rest'; b.t = 2.7; } } break;
        case 'rock': mouth = .6; if (b.t <= 0) { b.st = 'rest'; b.t = 2.7; } break;
        case 'breath': mouth = 1; if (b.t <= 0) { b.st = 'push'; b.wave = { z: -53, hit: false }; b.t = 2.2; sfx('slam'); G.shake(.5); } break;
        case 'push': { mouth = .9; const w = b.wave; w.z += dt * (wild ? 10 : 8.4); if (Math.random() < dt * 26) G.burst(BX + (Math.random() - .5) * 19, floor(BX, w.z) + .3, w.z, '#8a6c4a', 5, 4, 4); if (!w.hit && Math.abs(P.z - w.z) < .75) { if (P.inv > 0) w.hit = P.dodge > 0; else { w.hit = true; G.hurtHero(17, P.x, w.z - 1); P.kz = 15; } } if (w.z > -36.2) { b.wave = null; b.st = 'rest'; b.t = 2.5; } break; }
        case 'open': low = 1; if (b.t <= 0) { toast('水の出が弱くなった。同じ所に、もう一度'); jets[b.half].visible = false; b.half = null; b.st = 'rest'; b.t = 2; sfx('down'); } break;
      }
      const hz = b.st === 'open' ? HZ - .6 : BZ + 4.2, d = hyp(P.x - BX, P.z - hz) || .01, m = b.st === 'open' ? 2.9 : 3.4; if (d < m) { P.x = BX + (P.x - BX) / d * m; P.z = hz + (P.z - hz) / d * m; } if (P.z < -53) P.z = -53;
      if (P.chan?.hole != null) { const p = HOLE[P.chan.hole], c = P.chan; if (hyp(P.x - p.x, P.z - p.z) > 2.1) P.chan = null; else { c.t += dt / 1.9; if (Math.random() < dt * 14) G.burst(p.x, floor(p.x, p.z) + .3, p.z, '#9fd6e6', 4, 3, 4); if (c.t >= 1) { P.chan = null; drilled(c.hole); } } }
    }
    stepRocks(dt, live); surge.visible = !!b.wave; if (b.wave) { surge.position.set(BX, floor(BX, b.wave.z) + .1, b.wave.z); surge.rotation.x = b.wave.z * .9; }
    b.open += (low - b.open) * Math.min(1, dt * 6); b.paw += (paw - b.paw) * Math.min(1, dt * (paw === 1 ? 22 : 7)); b.in += (mouth - b.in) * Math.min(1, dt * 6); b.x = BX; b.z = lerp(BZ + 3.4, HZ, b.open); b.y = floor(BX, b.z); pose(b, time);
    seeps.forEach((s, i) => { const on = !b.done.includes(i) && b.half !== i && b.st !== 'open'; s.ring.visible = on; s.drops.visible = on; s.wet.visible = !b.done.includes(i); const u = (time * .7 + i * .3) % 1; s.ring.scale.setScalar(.7 + u * .9); s.ring.material.opacity = .95 * (1 - u); s.drops.position.y = Math.abs(Math.sin(time * 4 + i)) * .35; }); jets.forEach(j => j.visible && j.tick(time, live && (b.st !== 'open' || b.t < 7) && hyp(G.cam.position.x - j.position.x, G.cam.position.z - j.position.z) < 8.5));
  }
  function pose(b, time) {
    const y = floor(BX, -54), g = yama.group, br = Math.sin(time * 1.3) * .12, up = b.rise ?? 1; g.position.set(BX, y - (1 - up) * 8, BZ); g.scale.setScalar(b.hitT > 0 ? 1.012 : 1); yama.back.position.y = br + b.in * .5; yama.back.rotation.x = b.in * -.05; const o = b.open; yama.head.position.set(Math.sin(time * .7) * .2 * (1 - o), lerp(4.1 + br + b.in * .7, 1.5, o), lerp(1.7, BZ * -1 + HZ - 1.6, o)); yama.head.rotation.x = lerp(-.06 - b.in * .28, .42, o); yama.core.visible = b.st === 'open'; yama.core.rotation.y = time * 4; yama.eyes.scale.y = b.sleep ? .22 : b.st === 'open' ? .55 : 1;
    yama.paws.forEach((m, i) => { const s = i ? 1 : -1, hx = s * 6.3, hz = 4.2, k = b.side === i ? b.paw : 0, l = b.st === 'slam' ? k : 0; m.position.set(lerp(hx, b.px - BX, b.side === i ? (b.st === 'slam' ? 1 : k * .8) : 0), .9 + br * .4 + (b.st === 'aim' ? k * 9 : (k - l) * 6), lerp(hz, b.pz - BZ - .4, b.side === i ? (b.st === 'slam' ? 1 : k * .8) : 0)); m.rotation.x = b.st === 'aim' ? -k * .9 : 0; });
    SATO.giants.forEach((m, i) => { const [x, z] = SATO.cedars[i]; m.position.y = rawHeight(x, z) - .3 + up * (i === 1 ? 4.6 : 3) + br + b.in * .5; m.rotation.z = (m.userData.rot?.z || 0) + Math.sin(time * 1.1 + i) * .025; });
  }
  function endBoss() { two.endBoss(); clearBoss(); drop(); P.chan = null; showBoss(false); if (made) fallen(SATO.fall); }
  function meet() {
    return G.act(async () => {
      const S = G.S, T = G.tall; crowd(false); drop(); P.x = 22.6; P.z = -41.4; P.y = floor(P.x, P.z); P.yaw = Math.PI; G.view.yaw = 0; npc.tsugumi.hide = true; startBoss(); const b = G.boss; b.rise = 0; pose(b, 0); sfx('gulp'); G.setCut(BX + (T ? .6 : 2.4), P.y + 3.3, -37.2, BX, P.y + (T ? 4.4 : 3.4), -54, true);
      if (!S.tips.yama) await say(Z3.meet.slice(0, 1)); sfx('slam'); G.shake(.7); b.up = 1; await fast(1500); b.rise = 1; if (!S.tips.yama) await say(Z3.meet.slice(1)); S.tips.yama = 1; S.hp = G.maxHp(); S.food = Math.max(S.food, 3); G.bossBar(true); audio.battle = true; b.t = 1.8; await banner('山の主 ヤマナリ', '水のしみ出す所に、ポルを打ちこむ', 2200);
    });
  }
  function winBoss() {
    if (G.boss.kind !== 'yama') return two.winBoss(); const b = G.boss; b.hp = 1; b.done = [0, 1, 2]; b.st = 'rest'; b.sleep = 1; b.t = 99; G.clearTele(b); two.clearFx(); clearBoss(); drop(); jets.forEach(j => j.visible = true); sfx('settle'); G.bossBar(false); audio.battle = false; st().step = 'dawn';
    return G.act(async () => { const T = G.tall; P.x = 21.4; P.z = -43; P.y = floor(P.x, P.z); P.yaw = Math.PI; await fast(300); G.setCut(BX + (T ? .6 : 2.4), P.y + 4.6, -37.2, BX, P.y + 2.4, -54, true); await fast(900); await say(Z3.won); G.gain(260); await fade(true); G.endBoss(); await dawn(true); });
  }

  // ---- 物語の場面 ----
  const square = (w = 0) => { const T = G.tall, y = floor(0, -20); G.setCut(T ? .4 : 2.4, y + 3.6 - w, T ? -8.6 : -11.6, 0, y + 1, -21, true); };
  const gatherAt = () => { P.x = .5; P.z = -18.6; P.y = floor(P.x, P.z); P.yaw = Math.PI; at('hagi', -2.1, -20.4, 0); at('kinu', 2.5, -20.8, 0); at('tobi', 1.2, -21.5, 0); at('muro', 4.2, -19.6, 0); at('tsugumi', -1.5, -17.6, 0); at('crow', -4.4, -19, 0); for (const k of ALL) face(k, P.x, P.z); extras(1); };
  function extras(on) { lamps.forEach(o => scene.remove(o)); lamps = []; if (!on) return; const add = (k, x, z, l) => { const h = M.makeHuman(MX.FOLK[k]); h.group.position.set(x, floor(x, z), z); h.group.rotation.y = Math.atan2(P.x - x, P.z - z); scene.add(h.group); lamps.push(h.group); if (l) { const t = makeTorch(); t.scale.setScalar(.82); t.position.set(x + .45, floor(x, z), z); scene.add(t); lamps.push(t); } }; const L = on === 1 ? [[0, -3.6, -22.4, 1], [1, -.6, -23, 0], [2, 3.2, -23, 1], [3, 5.4, -21.6, 0], [4, -5.2, -21.2, 0], [1, 1.4, -24, 0]] : [[0, -45.6, -25.4], [1, -47.4, -26.2], [2, -44.6, -13.8], [3, -42.4, -12.6], [4, -43.6, -15]]; for (const l of L) add(...l); }
  async function open() {
    const T = G.tall; await fade(true); G.S.sato3 = fresh(); place(); view = 'cloud'; W.dark.haze = .3; const x = 2.4, z = -27.4; at('muro', x, z, 0); P.x = 1; P.z = -25.2; P.y = floor(P.x, P.z); P.yaw = 2.6; at('tsugumi', T ? 3.7 : 4.8, -26.2, 0); two.nawa.visible = false; face('muro', P.x, P.z); face('tsugumi', P.x, P.z); G.gear(true); G.setCut(T ? 2.9 : 3.7, P.y + (T ? 3 : 2.6), T ? -16 : -20.8, T ? 2.2 : 2.4, P.y + 1.05, -26.6, true); await fade(false); await banner('第三章　野帳の余白', '白い所', 2900); await say(Z3.open);
    await fade(true); G.gear(false); G.holdPole(); sfx('build'); P.yaw = 2.6; await fade(false); await say(Z3.open2); await fade(true); view = null; place(); await fade(false); toast('杉林の奥、三本目の杉の割れ目へ');
  }
  async function gaugeScene() {
    const S = st(), T = G.tall, y = floor(OLD.x, OLD.z); P.x = 30.2; P.z = -51.4; P.y = floor(P.x, P.z); P.yaw = 2.5; at('tsugumi', 28.4, -51.6, 0); at('muro', 32.4, -50.6, 0); npc.crow.hide = true; for (const k of ['tsugumi', 'muro']) face(k, P.x, P.z);
    const cam = () => G.setCut(T ? 29.6 : 27.4, y + 3.2, T ? -41 : -44.4, 30.6, y + 1, -52, true); cam(); if (!S.g) await say(Z3.gauge);
    while (S.g < 3) { const i = S.g; if (i) { await fade(true); view = i === 1 ? 'rain' : 'night'; mood(); cam(); await fade(false); } G.mode = 'survey'; const r = await startGauge(`${i + 1}回め`, ROUNDS[i]); G.mode = 'talk'; S.miss += r.miss; S.g++; sfx('slam'); G.shake(.4); await say(Z3.after[i]); }
    S.step = 'line'; view = null; mood(); await lineScene();
  }
  async function lineScene() {
    const S = st(); if (P.x < 20) { P.x = 30.2; P.z = -51.4; } P.y = floor(P.x, P.z); G.mode = 'survey'; G.setCut(G.tall ? 29.6 : 27.4, P.y + 3.2, G.tall ? -41 : -44.4, 30.6, P.y + 1, -52, true); const r = await startMargin(); G.mode = 'talk'; S.lost += r.miss; await say(Z3.margin); G.gain(80); S.step = 'words'; await fade(true); await words(true);
  }
  async function words(dark) {
    const S = st(), T = G.tall; if (!dark) await fade(true); mood(); gatherAt(); square(); await fade(false); await say(Z3.gather); P.z = T ? -10.4 : -14.6; G.setCut(.4, P.y + 2.3, T ? -11.8 : -16, .3, P.y + 1.05, -21, true); await say(Z3.gather2); P.z = -18.6; square(.4);
    for (const q of Z3.ask) for (;;) { const k = await ask(q.o, q.q); if (k !== 'ok') S.lost++; sfx(k === 'ok' ? 'good' : 'echo'); await say(q[k] || q.a); if (k === 'ok') break; }
    square(); await say(Z3.told); await say(Z3.told2[G.S.sato2?.show] || Z3.told2.minna); await say(Z3.told3); G.gain(80); S.step = 'path'; await fade(true); extras(0); P.x = -17; P.z = -27.6; P.y = floor(P.x, P.z); P.yaw = -Math.PI / 2; G.view.yaw = Math.PI / 2; G.placeAll(); place(); await fade(false); toast('まっすぐな杉の根もとに、杭を打とう');
  }
  async function ridgeScene() {
    const S = st(), T = G.tall; drop(); extras(2); const y = R.y; P.x = -47.4; P.z = -17.6; P.y = floor(P.x, P.z); P.yaw = Math.PI / 2; at('tobi', -45.4, -18.4, 0); at('kinu', -44.6, -16.6, 0); at('hagi', -46.4, -20.4, 0); at('crow', -48.9, -19.8, 0); at('tsugumi', -46, -15.4, 0); for (const k of ['tobi', 'kinu', 'hagi', 'crow', 'tsugumi']) face(k, P.x, P.z); W.setSurvey(0, R.x, R.z, 11, 0);
    G.setCut(T ? -38 : -40.6, y + 3.8, T ? -11.4 : -12.8, -47, y + 1, -18, true); await say(Z3.ridge.slice(0, 2)); sfx('slam'); G.shake(.45); await say(Z3.ridge.slice(2)); G.gain(60); S.step = 'drain'; await fade(true); extras(0); P.x = 16.8; P.z = -33.4; P.y = floor(P.x, P.z); P.yaw = 2.6; G.view.yaw = 2.6 - Math.PI; G.placeAll(); place(); await fade(false); toast('杉林の奥、三本の大杉の前へ');
  }
  const eyeRidge = quick => G.setCut(...(G.tall ? [-40, 41, 6, 0, 8, -34] : [-34, 31, -4, 3, 8, -33]), quick);
  async function dawn(dark) {
    const S = st(), T = G.tall; if (!dark) await fade(true); mood(); for (const k of ALL) npc[k].hide = true; const y = floor(0, -28); at('muro', 2.2, -27.6, .1); P.x = .7; P.z = -24.6; P.y = floor(P.x, P.z); P.yaw = 2.7; at('tsugumi', T ? 3.7 : 4.8, -26.2, 0); face('tsugumi', 2.2, -27.6); extras(0); { const t = makeTorch(); t.scale.setScalar(.82); t.position.set(1.1, y, -28.3); scene.add(t); lamps.push(t); } G.setCut(T ? 2.9 : 3.7, y + (T ? 3.2 : 2.8), T ? -15.6 : -20.4, T ? 2.2 : 2.4, y + 1.05, -26.6, true); await fade(false); await say(Z3.stay.slice(0, 5)); G.setCut(T ? 3.3 : 3.6, y + 2.2, T ? -20 : -23.2, T ? 2.8 : 2.9, y + 1.2, -27, true); await say(Z3.stay.slice(5)); sfx('slam'); G.shake(.6); await say(Z3.stay2); await fade(true); extras(0);
    ridgeCrowd(); view = 'dawn'; mood(); G.setCut(T ? -58.6 : -55.4, R.y + 4, T ? -13 : -15.6, -44, R.y + .6, -20.6, true); await fade(false); await say(Z3.watch.slice(0, 1)); eyeRidge(true); await fast(1300); await say(Z3.watch.slice(1)); await collapse(); await fast(1200); S.step = 'stone'; clearTint(); G.setCut(T ? -39.4 : -38.4, R.y + 3.2, T ? -20.4 : -19.6, -46, R.y + 1, -19.4, true); await say(Z3.fell); await fade(true); view = null; P.x = -46.6; P.z = -19.6; P.y = floor(P.x, P.z); P.yaw = -1.2; G.view.yaw = -1.2 - Math.PI; G.placeAll(); place(); G.setCut(T ? -58.6 : -56.6, R.y + 3.8, T ? -14 : -15.4, -46.6, R.y + .8, -20, true); await fade(false); await say(Z3.morning); toast('尾根の草の中を見に行こう');
  }
  const ridgeCrowd = () => { P.x = -44.8; P.z = -19.6; P.y = floor(P.x, P.z); P.yaw = 1.7; at('muro', -44.2, -21.8, 1.7); at('tsugumi', -45.4, -17.6, 1.7); at('tobi', -43.4, -18.2, 1.7); at('kinu', -46.4, -21.4, 1.6); at('hagi', -43.2, -23.6, 1.7); at('crow', -47.4, -18.8, 1.7); extras(2); lamps.forEach(m => m.rotation.y = 1.6); };
  async function collapse() { fallen(0); mud.visible = true; mud.flow(0); if (two.crack) two.crack.visible = false; falls = { t: 0 }; audio.roar = 1; sfx('slam'); const t0 = performance.now(); if (ui.fast) falls.t = 1; while (falls.t < 1 && performance.now() - t0 < 30000) await wait(60); falls = null; fallen(1); audio.roar = 0; sfx('down'); }
  function stepFall(dt) { if (!falls) return; falls.t = Math.min(1, falls.t + dt / 7); const t = falls.t; mud.flow(t); for (let i = 0; i < 2; i++) sink(i, clamp(t * 1.5 - .1 - i * .1, 0, 1)); SATO.houses.forEach((l, i) => { if (i < 3) l.forEach(m => m.rotation.x = Math.sin(clamp(t * 4 - 1.7, 0, 1) * Math.PI / 2) * .09); }); G.shake(.5 * Math.sin(t * Math.PI)); audio.roar = 1; const z = lerp(-66, -14, clamp(t * 1.25, 0, 1)); if (Math.random() < dt * 40) { const x = -12 + Math.random() * 28; G.burst(x, floor(x, z) + 1.5, z, Math.random() < .5 ? '#8a6c4a' : '#a99a80', 10, 7, 8); } if (Math.random() < dt * 5) sfx('slam'); }
  async function stoneScene() {
    const S = st(), T = G.tall, y = floor(ST.x, ST.z); P.x = ST.x + 1.6; P.z = ST.z + 1.3; P.y = floor(P.x, P.z); P.yaw = Math.atan2(ST.x - P.x, ST.z - P.z); at('tsugumi', ST.x - 1.5, ST.z + 1.7, 0); at('crow', ST.x + 3, ST.z - 1.8, 0); for (const k of ['tsugumi', 'crow']) face(k, ST.x, ST.z); G.setCut(ST.x + (T ? .7 : 1.2), y + 1.9, ST.z + (T ? 6.6 : 4.9), ST.x + .3, y + .85, ST.z, true); await say(Z3.stone); G.mode = 'survey'; S.mm = await startLevel('尾根の古い石'); G.mode = 'talk';
    W.setSurvey(7, -14, -28, 48, 0); eyeRidge(true); sfx('settle'); await fast(1600); await say(Z3.level); G.gain(120); await fade(true); for (const k of ALL) npc[k].hide = false; P.x = -47.2; P.z = -19; P.y = floor(P.x, P.z); at('muro', -45, -20.4, 0); at('tsugumi', -45.4, -17.8, 0); at('tobi', -47.4, -21.6, 0); at('kinu', -44.4, -22.2, 0); at('hagi', -43.4, -18.6, 0); at('crow', -48.8, -21.4, 0); for (const k of ALL) face(k, P.x, P.z); P.yaw = 2.1; extras(2); G.setCut(T ? -46 : -48.6, R.y + 3.2, T ? -7.6 : -11.6, -46, R.y + 1, -20, true); await fade(false); await say(Z3.choose);
    const k = await ask(Object.entries(MAP).map(([v, w]) => [v, w.name, w.note]), '里の地図を、どうする'); S.map = k; sfx('level'); await say(Z3.chosen[k]); G.S.hp = G.maxHp(); await banner(MAP[k].name, MAP[k].gift, 3000); G.setCut(T ? -46 : -44, R.y + 3, T ? -8.6 : -11.8, -46, R.y + 1, -20, false); await say(Z3.last); S.step = 'done';
    await G.finish(Z3.epilogue[k], Z3.end, '第三部 第三章 おわり', [['逃げた人', '26人、全員'], ['杭を打った所', '4か所'], ['水抜きの穴', '3か所'], ['地図の行き先', MAP[k].name], ['測量士レベル', G.S.lv]]); P.x = -46; P.z = -18; P.yaw = 1.6; G.view.yaw = 1.6 - Math.PI; G.placeAll();
  }

  // ---- 置き場所と見た目 ----
  function init() {
    if (made) return; made = true; rain = makeRain(); rain.visible = false; scene.add(rain); fence = MX.makeShiba(); fence.position.set(-21.6, W.height(-21.8, -28.6), -28.6); set.add(fence); mud = MX.makeMud(); mud.visible = false; set.add(mud); stone = MX.makeOldStone(); stone.position.set(ST.x, W.height(ST.x, ST.z) - .05, ST.z); stone.rotation.y = .25; set.add(stone);
    const pm = new THREE.MeshBasicMaterial({ color: '#4d5f63', transparent: true, opacity: .75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); stakes = STAKES.map(q => { const p = q.at(q.good), m = MX.makeStake(); m.position.set(p.x, W.height(p.x, p.z), p.z); set.add(m); const o = q.at(-q.good), g = new THREE.CircleGeometry(1.7, 18).rotateX(-Math.PI / 2), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, W.height(o.x + a.getX(i), o.z + a.getZ(i)) + .07); const d = new THREE.Mesh(g, pm); d.position.set(o.x, 0, o.z); d.renderOrder = 1; set.add(d); puddles.push(d); return m; });
  }
  function sync() {
    set.visible = here(); if (!made) return; const S = st(); fence.visible = !past('path'); stakes.forEach((m, i) => m.visible = !!S && S.n > i); puddles.forEach(d => d.visible = past('words') && !past('stone')); stone.visible = past('path'); const w = SATO.water; if (w && past('stone')) { w.color.set('#8fc3cd'); w.emissive.set('#1f4a52'); }
  }
  const clearTint = () => { for (const i of [3, 4, 5, 6, 7]) W.setSurvey(i, 0, 0, 0, 0, true); };
  function tint() { const S = st(); if (!S || !past('path')) return; if (past('done')) { W.setSurvey(7, -14, -28, 48, 0, true); return; } if (past('stone')) { clearTint(); W.setSurvey(0, R.x, R.z, 11, 0, true); return; } for (let i = 0; i < 4; i++) { const p = STAKES[i].at(STAKES[i].good); W.setSurvey(3 + i, p.x, p.z, S.n > i ? 7.2 : 0, 0, true); } if (S.n > 3) W.setSurvey(0, R.x, R.z, past('drain') ? 11 : 0, 0, true); }
  function place(keep) {
    two.place(keep); if (!here()) { set.visible = false; crowd(false); extras(0); if (rain) rain.visible = false; wet = false; view = null; showBoss(false); return; } sync(); two.solids.push({ x: ST.x, z: ST.z, r: .45 }); mood(); if (!st()) return; const s = step(); G.gear(false); G.holdPole(); npc.crow.h.shears.visible = false; if (!G.boss) showBoss(false);
    if (made && SATO.fall !== (past('stone') ? 1 : 0)) fallen(past('stone')); if (two.crack) two.crack.visible = !past('stone'); if (past('path')) two.nawa.visible = false; crowd(s === 'path');
    if (s === 'gauge') { at('muro', 32.6, -50.4, 0); at('tsugumi', 28.6, -51.4, -.6); at('crow', -3.4, -15.6, .7); } if (['line', 'words', 'path', 'drain', 'dawn'].includes(s)) { for (const k of ALL) npc[k].hide = true; if (s === 'path') at('tsugumi', P.x + 1.2, P.z + 1, 0); }
    if (past('stone')) { ridgeMorning(); extras(2); } else extras(0);
  }
  const ridgeMorning = () => { at('muro', -43.6, -21.6, 1.4); at('tsugumi', -55, -20.6, 2.6); at('tobi', -45.2, -15.6, .4); at('kinu', -46.6, -24.4, .5); at('hagi', -42.8, -17.8, 1.5); at('crow', -51.4, -14.8, 1.9); };
  function enter() { SATO.fall = 0; two.enter(); init(); if (past('stone')) fallen(1); else fallen(0); view = null; tint(); if (past('gauge') && !past('stone')) audio.hush = 0; }
  const home = async () => { const up = past('stone'); await G.travel('sato', up ? -47.8 : .4, up ? -17.4 : -14.4, up ? 4 : Math.PI); toast(up ? '尾根の人たちが、手をふってくれた' : 'ツグミが、里まで案内してくれた'); };
  const leave = async () => { if (await ask([['stay', 'もう少し、ここにいる'], ['back', '谷へ戻る']]) === 'back') { npc.crow.h.shears.visible = true; await G.travel('valley', 0, 12, Math.PI); toast('谷へ戻った'); } };

  const over = {
    stepBoss, winBoss, endBoss, place, enter, meet3: meet, plant, drill, STAKES, HOLE, spots, get rocks() { return rocks; }, get train() { return train; }, bonus3: k => st()?.map === k,
    calm: () => two.calm() && !G.foes.some(f => f.bold && f.st !== 'dead'),
    clearFx() { two.clearFx(); clearBoss(); },
    respawn: boss => { const s = step(); drop(); if (!st()) return two.respawn(boss); if (s === 'path') { const n = st().n; if (!n) return [-17, -27.6]; const p = STAKES[n - 1].at(STAKES[n - 1].good); return [p.x + .9, p.z]; } return s === 'drain' ? [16.8, -33.4] : past('stone') ? [-46, -18] : [.4, -17]; },
    update(dt) {
      two.update(dt); const s = step(), live = G.mode === 'play', time = W.uniforms.uTime.value; if (!here()) return; if (rain && wet) rain.tick(time, document.body.classList.contains('cut') ? rq[4].copy(G.cam.position).setY(G.cam.position.y - 6) : P); stepFall(dt); if (!st()) return;
      if (view === 'cloud' || view === 'rain') W.dark.haze = .3; if (past('stone')) W.dark.haze = P.x < -30 ? 0 : .08; audio.brook = past('stone') ? .12 : 0; if (!G.boss && past('gauge')) audio.hush = 0;
      if (G.boss?.kind === 'yama' && G.boss.up) { const b = G.boss; b.rise = Math.min(1, b.rise + dt / 1.5); if (b.rise >= 1) b.up = 0; }
      if (train) stepCrowd(dt); const L = here() && live && !G.boss ? spots() : []; RINGS.forEach((m, i) => { const p = L[i]; m.visible = !!p; if (!p) return; m.position.set(p.x, floor(p.x, p.z) + .16, p.z); m.scale.setScalar(1 + Math.sin(time * 3 + i) * .08); });
      if (!live || G.boss) return;
      if (P.chan?.p) { const c = P.chan; if (hyp(P.x - c.p.x, P.z - c.p.z) > 1.7) P.chan = null; else { const k = c.t; c.t += dt / 1.5; if (Math.floor(k * 3) !== Math.floor(c.t * 3)) { sfx(c.p.ok ? 'knock' : 'poke'); G.burst(c.p.x, P.y + .2, c.p.z, c.p.ok ? '#c9b68e' : '#6b5a44', 8, 3, 3); } if (c.t >= 1) { P.chan = null; planted(c.p); } } }
      if (s === 'line') G.act(lineScene); else if (s === 'words') G.act(() => words()); else if (s === 'dawn') G.act(() => dawn()); else if (s === 'path' && st().n > 3 && westOut(P.x, P.z) < 0 && hyp(P.x - R.x, P.z - R.z) < 7.6) G.act(ridgeScene); else if (s === 'drain' && hyp(P.x - A.x, P.z - A.z) < 8.4) meet();
    },
    near(add, D) {
      if (G.boss?.kind === 'yama') { if (hole() >= 0) add(.1, 1, P.chan ? '穴をあけている…' : '水抜きの穴をあける', drill); return; } const s = step(); if (!st() || G.boss) return two.near(add, D); if (s === 'path') { if (spot()) add(.1, 1, P.chan ? '杭を打っている…' : '杭を打つ', plant); return; } if (s === 'drain') return; two.near(add, D);
      if (s === 'gauge') add(D(OLD.x, OLD.z) * .4, 1.1, '割れ目を測る', () => G.act(gaugeScene)); if (s === 'stone') add(D(ST.x, ST.z) * .5, 1.1, '石を見る', () => G.act(stoneScene));
    },
    async talk(k) {
      if (!first()) return two.talk(k); const S = st(), s = step();
      if (!S) { if (!here() || k !== 'muro') return two.talk(k); await say(Z3.call); if (await ask(Z3.callQ.map((q, j) => [j, q])) === 0) await open(); else await two.talk(k); return true; }
      if (k === 'crow' && !here()) { if (await ask([['go', '名なしの里へ行く'], ['no', 'またにする']]) === 'go') await home(); return true; } if (!here() || !ALL.includes(k)) return two.talk(k);
      await say(s === 'done' ? Z3.done[k] : s === 'stone' ? Z3.morn[k] : Z3.say[k]?.[s] || Z3.say[k].gauge); if (k === 'hagi') two.rest(); if (k === 'crow') await leave(); return true;
    },
    goal() {
      const b = G.boss; if (!first() || (b && b.kind !== 'yama')) return two.goal(); const S = st(), s = step();
      if (!here()) { if (s === 'done' || (G.S.sea && G.S.sea3?.step !== 'done')) return two.goal(); return W.area === 'valley' ? ['クロウと、名なしの里へ', npc.crow.x, npc.crow.z] : ['谷でクロウと話し、名なしの里へ', null]; }
      if (!S) return ['第三章　ムロと話す', npc.muro.x, npc.muro.z];
      if (b) { if (b.st === 'open') return ['ヤマナリを打って、押す力をゆるめる', b.x, b.z]; const q = HOLE.filter((_, i) => !b.done.includes(i)).sort((a, c) => hyp(a.x - P.x, a.z - P.z) - hyp(c.x - P.x, c.z - P.z))[0]; return b.st === 'breath' || b.st === 'push' ? ['土の波を「かわす」でくぐる', null] : [`水のしみ出す所に、穴をあける(${holes(b)}/3)`, q?.x, q?.z]; }
      if (s === 'gauge') return ['三本目の杉の割れ目を測る', OLD.x - .8, OLD.z + 1.6]; if (s === 'path') return S.n > 3 ? ['尾根へ上がる', R.x + 3, R.z + 1] : [`土の固いほうに杭を打つ(${S.n}/4)`, STAKES[S.n].x, STAKES[S.n].z]; if (s === 'drain') return ['三本の大杉の前へ', A.x, A.z]; if (s === 'stone') return ['草の中の石を見る', ST.x, ST.z]; if (s === 'done') return ['第三部 おわり。自由に歩ける', null]; return ['……', null];
    },
    pins: () => { const l = two.pins(), S = st(); if (!here() || !S) return l; return [...l, ...STAKES.filter((_, i) => S.n > i).map(q => ({ ...q.at(q.good), name: '杭', done: true })), ...(past('stone') ? [{ x: ST.x, z: ST.z, name: '尾根の古い石', done: past('done') }] : [])]; },
    notes: () => { const S = st(), l = two.notes(); if (!S) return l; return [['野帳の余白', [...ROUNDS.map((r, i) => [`${r.end}まで`, S.g > i ? `一寸に${r.h}時間` : '？']), ['延ばした線', past('words') ? '朝の四時に行き当たる' : '？'], ...(past('path') ? [['里の言葉で', 'まねき岩が、あと三度鳴るまで']] : []), ...(past('stone') ? [['逃げた人', '26人、全員']] : []), ...(S.map ? [['里の地図', MAP[S.map].name]] : [])]], ...l]; },
  };
  return new Proxy(two, { get: (t, k) => k in over ? over[k] : t[k], set: (t, k, v) => { if (k in over) over[k] = v; else t[k] = v; return true; } });
}
