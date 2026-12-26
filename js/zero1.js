// 第五部「動くゼロ」第一章「合わない九センチ」の進行。main.js から道具一式 G を受け取って動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M5 from './models5.js';
import * as M6 from './models6.js';
import * as M7 from './models7.js';
import * as M14 from './models14.js';
import { PORT, DECK, BX, tide, LOWT, HIGHT, outside } from './port.js';
import { HOMES, SPOTS, WELLS, PED, HASHIRA, ISLE_POST, STEP5, RING5, ARENA5 as A, walkAt, doorOf, builds } from './shiome.js';
import { part, merge } from './geo.js';
import { ZERO } from './story7.js';
import { T14 as T, RESULT } from './story14.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait, startShio } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = k => k * k * (3 - 2 * k);
const CAST = ['saza2', 'nami2', 'yodo2', 'hama2', 'isana2', 'wakai', 'machi1', 'machi2', 'machi3'], STEPS = ['tsuku', 'ban', 'kasane', 'shima', 'futae', 'done'], NEED = ['koori', 'hashi', 'fune'], { pier } = PORT, GX = 10;   // GX: ずれを何倍にして見せるか
export const SPAWN14 = [['a', -41, 27.6], ['a', -10, 45.6], ['a', 33.6, 34.6], ['h', -4, 7], ['a', -20, 5], ['h', -28, -7], ['h', 6, -23], ['a', 25, -12], ['h', 28, 4], ['a', -14, -21], ['h', 20, -57]];

export function zero1(G) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), here = () => W.area === 'shiome', set = new THREE.Group(), old = new THREE.Group(), solids = []; set.visible = false; set.add(old); scene.add(set);
  for (const id of CAST) { const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const fresh = () => ({ step: 'tsuku', met: [], reads: [], seen: [], miss: 0, fail: 0, boss: false }), st = () => G.S.zero1 || fresh(), step = () => st().step, past = k => STEPS.indexOf(step()) >= STEPS.indexOf(k), calm = () => !['kasane', 'shima', 'futae'].includes(step()) || !!st().boss;
  const at = (n, x, z, y, deck = false) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; c.deck = deck; }, H = (x, z) => floor(x, z, { deck: true });
  let made = false, was = false, joint = null, stone = null, board = null, desk = null, andon = null, lights = null, wear = null, seat = null, tell = null, two = null, copies = [], pegs = [], shadow = null; const anims = [], marks = {}, ghosts = {}, echoes = [], ally = { on: false };
  const run = (dur, fn, end) => anims.push({ t: 0, dur: ui.fast ? .05 : dur, fn, end }), anim = (dur, fn) => new Promise(r => run(dur, fn, r));

  const dress = on => { if (on) wear ||= M14.makeWear(); if (!wear) return; if (wear.parent !== G.pole) G.pole.add(wear); wear.visible = on; };   // 十二年使ったポルの、はげと布

  // ---- 床と当たり判定 ----
  const dz = DECK.hi - DECK.lo, JK = () => G.S.sea?.joint || 'dan';
  function deckAt(x, z) {
    if (Math.abs(x - BX) > DECK.half + .25 || z > DECK.south || z < DECK.north) return null; const k = JK(), { a, b, lo, hi } = DECK;
    if (k === 'saka' && z < b + 15 && z > b) return lo + dz * (b + 15 - z) / 15 + .05; if (k === 'ita' && z < a + .9 && z > b - .6) return lo + .17 + dz * (a + .9 - z) / (a - b + 1.5);
    return z >= a ? lo : z <= b ? hi : lo + dz * Math.min(3, Math.floor(a - z) + 1) / 4;
  }
  const yOf = e => e === P ? P.y : e?.deck ? 9 : -9, onPier = (x, z) => Math.abs(x - pier.x) < 1.25 && z > 8.9 && z < 17.6;
  function floor(x, z, e) {
    const g = W.height(x, z), y = yOf(e); if (y > 1.9) { const d = deckAt(x, z); if (d != null) return Math.max(d, g); } const w = walkAt(x, z); if (w != null && y > w - .95) return Math.max(w, g); if (e && onPier(x, z) && (e !== P || P.y > .4)) return Math.max(1.02, g); return g;
  }
  function move(e, nx, nz, r, hero) {
    const up = hero && P.y > 2.4 && deckAt(e.x, e.z) != null, { south, north } = DECK;
    if (up) { if (nz < south - .6 && nz > north + .4) nx = clamp(nx, BX - 1.35, BX + 1.35); }
    else {
      const wk = hero && walkAt(nx, nz) != null && P.y > walkAt(nx, nz) - .95, bad = (x, z) => outside(x, z) || (hero ? W.height(x, z) - e.y > 1.05 : W.height(x, z) - W.height(e.x, e.z) > .3 && W.height(x, z) > 2.4) || (hero && P.y > 1.9 && z < south - 2.6 && z > north + .6 && Math.abs(x - BX) < 2);
      if (!wk && !(hero && onPier(nx, nz) && P.y > .4) && bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
      for (const l of [W.colliders, solids]) for (const c of l) { const dx = nx - c.x, d2 = nz - c.z, R = c.r + r; if (dx * dx + d2 * d2 < R * R) { const d = hyp(dx, d2) || .01; nx = c.x + dx / d * R; nz = c.z + d2 / d * R; } }
    }
    if (hero) for (const k of CAST) { const c = npc[k]; if (c.hide || (k === 'saza2' && ally.on) || Math.abs(floor(c.x, c.z, c) - P.y) > 1.2) continue; const dx = nx - c.x, d2 = nz - c.z, d = hyp(dx, d2) || .01; if (d < .75) { nx = c.x + dx / d * .75; nz = c.z + d2 / d * .75; } }
    e.x = nx; e.z = nz;
  }
  function footing() { solids.length = 0; solids.push({ x: PED.x, z: PED.z, r: 1.05 }, { x: HASHIRA.x, z: HASHIRA.z, r: .35 }, { x: PED.x + 2.1, z: PED.z + 1.6, r: .9 }, { ...RING5, r: .35 }); for (const z of [14, 5, -4, -17, -26, -34]) for (const x of [-1.2, 1.2]) solids.push({ x: BX + x, z, r: .32 }); }

  // ---- 作るのは一度だけ ----
  function init() {
    if (made) return; made = true; const B = builds(), k = JK(), span = M5.makeSpan(); span.position.x = BX; set.add(span); joint = M5.makeJoint(k); joint.position.x = BX; set.add(joint);
    stone = M7.makeHyoseki(1.45); stone.position.set(PED.x, W.height(PED.x, PED.z) - .05, PED.z); stone.rotation.y = .5; set.add(stone); const line = M14.makeHint(.85, '#d5301f'); line.position.set(0, .62, .29); stone.add(line);
    const hs = M14.makeHashira(); hs.position.set(HASHIRA.x, W.height(HASHIRA.x, HASHIRA.z) - .2, HASHIRA.z); hs.rotation.y = .75; set.add(hs); desk = M14.makeDesk(); desk.position.set(PED.x + 2.1, W.height(PED.x + 2.1, PED.z + 1.6), PED.z + 1.6); desk.rotation.y = -.7; set.add(desk);
    andon = M14.makeAndon(); andon.position.set(HASHIRA.x + 1.1, 1.0, HASHIRA.z + .9); set.add(andon); seat = M14.makeSeat(); seat.position.set(PED.x - 1.5, W.height(PED.x - 1.5, PED.z + 1.5), PED.z + 1.5); seat.rotation.y = 2.4; set.add(seat);
    const L = []; for (const h of HOMES) { const d = doorOf(h, .5); L.push([d.x, W.height(h[0], h[1]) + 1.7, d.z - 1.6, 2.6]); } for (const [x, z] of WELLS) L.push([x + 2, W.height(x, z) + 1.7, z - 1.4, 2]); for (let z = 18; z > -40; z -= 8) L.push([BX + 1.5, 4.4, z, 1.8]); L.push([5, 7.2 + W.height(5, -61), -61, 8], [-3, W.height(-3, -51) + 1.6, -48.6, 3], [20, W.height(20, -50) + 1.6, -47.5, 3]); lights = M14.makeLights(L); set.add(lights);
    // 青い線の、昔の町
    const put = (g, x, y, z, ry = 0) => { g.position.set(x, y, z); g.rotation.y = ry; old.add(g); return g; }, home = i => HOMES[i], gh = (i, up) => { const [x, z, y, q] = home(i); return put(M14.ghostOf(B.old[q]), x, W.height(x, z) + up, z, y + Math.PI); };
    HOMES.forEach((_, i) => gh(i, i === 2 ? 3 * GX / 100 : 0)); put(M14.ghostOf(B.office), 5, W.height(5, 36), 36); put(M14.ghostOf(B.steps), STEP5.x, STEP5.y, STEP5.z); put(M14.ghostOf(B.pier), pier.x, .95, 17.5); put(M14.ghostOf(B.staff('#1f5c78')), 40.7, .1, 32, 2.05);
    const bx = (x, y, z, p) => part(new THREE.BoxGeometry(x, y, z), '#fff', { p }), slab = () => merge([bx(3.3, .2, 7, [0, 0, 0]), ...[-1.55, 1.55].flatMap(x => [bx(.12, .1, 7, [x, 1.05, 0]), ...[-3, 0, 3].map(z => bx(.12, 1, .12, [x, .55, z]))])], true); put(M14.ghostOf(slab()), BX, DECK.lo - .1, DECK.a + 3.5); put(M14.ghostOf(slab()), BX, DECK.hi - .1 - 6 * GX / 100, DECK.b - 3.5);
    { const { x, z } = RING5, y = .2, p = new THREE.Mesh(B.post, new THREE.MeshLambertMaterial({ vertexColors: true })), q = new THREE.Mesh(B.ring, new THREE.MeshLambertMaterial({ vertexColors: true })); p.position.set(x, y, z); q.position.set(x, y + .3, z); p.castShadow = true; set.add(p, q); put(M14.ghostOf(B.post), x, y, z); put(M14.ghostOf(B.ring, 20), x, y + .3 - 9 * GX / 100, z); }
    ghosts.oki = M14.ghostMan('oki'); { const d = SPOTS.ami; put(ghosts.oki.group, d.x + 1.1, W.height(d.x + 1.1, d.z - .3), d.z - .3, 2.9); ghosts.oki.legL.rotation.x = ghosts.oki.legR.rotation.x = -1.2; ghosts.oki.group.position.y -= .22; ghosts.oki.armL.rotation.x = ghosts.oki.armR.rotation.x = -1.1; } ghosts.saza = M14.ghostMan('saza'); put(ghosts.saza.group, pier.x, 1.02, 11, 2.6); ghosts.yodo = M14.ghostMan('yodo'); put(ghosts.yodo.group, 8.6, W.height(8.6, 32.6), 32.6, 2.6); ghosts.hero = M14.ghostMan('hero'); put(ghosts.hero.group, BX + .8, DECK.lo, DECK.a + 2.2, 2.8); { const p = M14.oldPole(); ghosts.hero.armR.add(p); p.position.set(0, -1.25, .16); ghosts.hero.armR.rotation.x = -.5; }
    for (const [id, s] of Object.entries(SPOTS)) { const m = M.makeMarker(); m.position.set(s.x, s.deck ? DECK.lo : W.height(s.x, s.z), s.z); set.add(m); marks[id] = m; }
    marks.iso = M.makeMarker(); marks.iso.position.set(ISLE_POST.x, Math.max(.2, W.height(ISLE_POST.x, ISLE_POST.z)), ISLE_POST.z); set.add(marks.iso);
    shadow = M14.makeFutae5(true); shadow.group.visible = false; set.add(shadow.group); two = M14.makeFutae5(); two.group.visible = false; set.add(two.group); for (let i = 0; i < 4; i++) { const f = i ? M14.makeFutae5() : two; f.group.visible = false; set.add(f.group); copies.push(f); const p = M14.makeKugi(); p.visible = false; set.add(p); pegs.push(p); }
    footing();
  }
  function putBoard() { const z = G.S.sea3?.zero; if (board || !z) return; board = M7.makeZeroBoard(z === 'atara' ? ['潮の当番', '19年 / 19年'] : ZERO[z].board); board.position.set(PED.x + 2.6, W.height(PED.x + 2.6, PED.z - 1.4), PED.z - 1.4); board.rotation.y = -.5; set.add(board); }
  const _h = new THREE.Vector3(); function halo() { const c = G.cam.position, a = andon.position; _h.set(a.x - c.x, 0, a.z - c.z).setLength(1.5); andon.halo.position.set(_h.x, .5, _h.z); }   // にじみは灯りの奥に置き、人の顔にかぶせない
  function light() { const s = step(), D = W.dark; if (!here()) return; D.dusk = s === 'tsuku' ? .75 : s === 'ban' ? 1 : s === 'done' ? .85 : 0; D.night = D.dawn = D.moon = 0; lights.visible = s === 'ban'; andon.visible = s === 'ban'; tide.y = ['tsuku', 'ban'].includes(s) ? -.35 : LOWT; }
  function sync() { const s = step(), S = st(); old.visible = s === 'kasane'; for (const k in SPOTS) { marks[k].visible = s === 'kasane'; marks[k].beam.visible = s === 'kasane' && !S.seen.includes(k); } marks.iso.visible = s === 'shima'; ghosts.oki.group.visible = true; if (shadow && !G.boss) { shadow.group.visible = false; copies.forEach(c => c.group.visible = false); pegs.forEach(c => c.visible = false); } }
  function enter() { init(); putBoard(); anims.length = 0; clearFx(); W.setSurvey(0, 0, 0, 200, 0, true); light(); sync(); dress(true); audio.theme = 12; }
  function place() {
    const on = here(); set.visible = on; for (const k of CAST) npc[k].hide = true; ally.on = false; dress(on); if (!on) { if (was) { was = false; W.dark.dusk = W.dark.night = W.dark.dawn = W.dark.far = 0; audio.roar = 0; } return; } was = true; for (const k in npc) npc[k].hide = true; const s = step(); light(); sync();
    const town = () => { const d = doorOf(HOMES[2], 1.3); at('hama2', d.x - 1.4, d.z + .3, 2.9); at('yodo2', 9.2, 25.2, .4); at('wakai', BX - 1.1, 19.4, 1.2, true); at('machi1', 1, 32.6, -1.2); at('machi2', -15.6, 28.7, .3); at('machi3', -9.6, 30.4, 1.5); };
    if (s !== 'ban') town(); if (s === 'tsuku' && G.S.zero1) { if (st().met.includes('saza')) at('saza2', HASHIRA.x + 1.2, HASHIRA.z + 1.3, .9, true); else at('saza2', pier.x - .4, 14.4, .3, true); } if (s === 'ban') at('saza2', HASHIRA.x + .9, HASHIRA.z + 1.2, .9, true);
    if (s === 'kasane' || s === 'shima') { ally.on = true; at('saza2', P.x - Math.sin(P.yaw) * 1.6, P.z - Math.cos(P.yaw) * 1.6, P.yaw, true); at('nami2', PED.x + 1.7, PED.z + 3.2, .6); at('isana2', PED.x + .3, PED.z + 2.6, .5); } if (s === 'futae') { at('nami2', 5.6, -46, .2); at('saza2', 3.6, -44.6, .3); }
    if (s === 'done') { at('saza2', PED.x + 1, PED.z + 2.4, .6); at('nami2', PED.x + 3.4, PED.z + 2.6, -.4); at('isana2', PED.x - 1.6, PED.z + 2.2, .5); }
  }
  // サザがついて来る
  const trail = []; function stepAlly(dt) {
    const n = npc.saza2, d = hyp(P.x - n.x, P.z - n.z), l = trail.at(-1); if (!l || hyp(P.x - l[0], P.z - l[1]) > .5) trail.push([P.x, P.z, P.y]); if (d > 14) { n.x = P.x - Math.sin(P.yaw) * 1.4; n.z = P.z - Math.cos(P.yaw) * 1.4; n.y = P.y; trail.length = 0; }
    let v = 0; while (trail.length > 1 && hyp(trail[0][0] - n.x, trail[0][1] - n.z) < .45) trail.shift(); if (d > 2.3 && trail.length) { const [x, z, y] = trail[0], a = Math.atan2(x - n.x, z - n.z); v = Math.min(8, 3 + (d - 2.3) * 2.6); n.x += Math.sin(a) * v * dt; n.z += Math.cos(a) * v * dt; n.yaw += wrap(a - n.yaw) * Math.min(1, dt * 9); n.ty = y; } else if (d < 3) n.yaw += wrap(Math.atan2(P.x - n.x, P.z - n.z) - n.yaw) * Math.min(1, dt * 4);
    const high = (n.ty ?? P.y), fy = floor(n.x, n.z, { deck: high > .6 }); n.y = (n.y ?? fy) + (fy - (n.y ?? fy)) * Math.min(1, dt * 14); n.vy = n.yaw; n.h.group.position.set(n.x, n.y, n.z); n.h.group.rotation.y = n.yaw; n.h.walk(dt, clamp(v / 6, 0, 1));
  }

  // ---- 敵 ズレコ、シズミ ----
  const POWER = { a: { hp: 190, exp: 58 }, h: { hp: 210, exp: 62 } }, makeFoe = k => { const m = k === 'a' ? M14.makeZure() : M14.makeShizumi(); if (m.echo) { scene.add(m.echo); m.echo.visible = false; } return m; };
  const deep = f => { if ((f.sink || 0) < .5) return false; sfx('poke'); G.num(f.x, f.y + .9, f.z, 'もぐった', 'i'); return 1; };
  function stepFoe(f, dt, d, active, safe) {
    let nx = f.x, nz = f.z, sx = 1, sy = 1; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), turn = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }, busy = () => G.foes.filter(o => o.st === 'wind' || o.st === 'rush').length >= 2; f.bold = true; safe = false; if (Math.abs(P.y - f.y) > 1.9) active = false;
    if (f.kind === 'a') {
      const e = f.m.echo; if (f.st === 'dead') { e.visible = false; return [nx, nz, 1, 1]; } f.log ||= []; f.log.push([f.x, f.y + (f.lift || 0), f.z, f.yaw, f.st === 'rush' ? 1 : 0, dt]); let s = 0, i = f.log.length - 1; while (i > 0 && s < .62) s += f.log[i--][5]; if (i > 0) f.log.splice(0, i); const q = f.log[0]; e.visible = f.m.group.visible; e.position.set(q[0], q[1], q[2]); e.rotation.y = q[3]; if (q[4] && !f.eh && hyp(P.x - q[0], P.z - q[2]) < 1.05) { f.eh = 1; G.hurtHero(12, q[0], q[2]); }
      switch (f.st) {
        case 'idle': f.yaw += dt * .5 * Math.sin(time * .4 + f.hx); if (hyp(f.x - f.hx, f.z - f.hz) > 2.6) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.6); if (active && d < 10) { f.st = 'chase'; f.t = .8; } break;
        case 'chase': turn(7); if (!active || d > 18) { f.st = 'idle'; break; } go(f.yaw, d > 4 ? 3.6 : d < 2.4 ? -1.6 : 0); f.lift = Math.abs(Math.sin(time * 7 + f.hx)) * .16; if (f.t <= 0 && d < 5.6 && !busy()) { f.st = 'wind'; f.t = .66; sfx('warn'); } break;
        case 'wind': turn(f.t > .24 ? 8 : 0); sy = .75; sx = 1.15; G.showLane(f, 1.4, 6.4); if (f.t <= 0) { f.st = 'rush'; f.t = .5; f.hit = false; f.eh = 0; G.clearTele(f); sfx('dodge'); } break;
        case 'rush': go(f.yaw, 12.5); f.lift = Math.sin(clamp(f.t / .5, 0, 1) * Math.PI) * .7; sy = 1.12; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(16, f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = 2.1; } break;
        case 'tired': sy = .86 + Math.sin(time * 14) * .03; sx = 1.08; if (f.t <= 0) { f.st = 'chase'; f.t = 1; } break;
        case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break; default: f.st = 'chase'; f.t = .6;
      } return [nx, nz, sx, sy];
    }
    if (!f.onHit) f.onHit = () => deep(f); let up = 0;
    switch (f.st) {
      case 'idle': up = .62; if (hyp(f.x - f.hx, f.z - f.hz) > 2) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.5); if (active && d < 10) { f.st = 'chase'; f.t = .8; } break;
      case 'chase': turn(5); up = .3; if (!active || d > 18) { f.st = 'idle'; break; } go(f.yaw, d > 5 ? 2.6 : 0); if (f.t <= 0 && d < 9 && !busy()) { f.st = 'wind'; f.t = 1.25; sfx('gulp'); } break;
      case 'wind': up = 1; if (f.t > .42) { f.x = nx = f.x + (P.x + P.mx * .2 - f.x) * Math.min(1, dt * 5); f.z = nz = f.z + (P.z + P.mz * .2 - f.z) * Math.min(1, dt * 5); } G.showRing(f, f.x, f.z, 1.7); if (f.t <= 0) { f.st = 'rush'; f.t = .4; G.clearTele(f); sfx('slam'); G.burst(f.x, f.y + .2, f.z, '#8a745a', 16, 6, 6); if (hyp(P.x - f.x, P.z - f.z) < 1.75) G.hurtHero(18, f.x, f.z); } break;
      case 'rush': up = 0; f.lift = Math.sin(clamp(f.t / .4, 0, 1) * Math.PI) * 1.1; sy = 1.2; sx = .9; if (f.t <= 0) { f.st = 'tired'; f.t = 2.2; } break;
      case 'tired': up = 0; sy = .88 + Math.sin(time * 14) * .03; if (f.t <= 0) { f.st = 'chase'; f.t = 1.1; } break;
      case 'stun': up = 0; if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break; default: f.st = 'chase'; f.t = .6;
    }
    f.sink = (f.sink ?? .6) + (up - (f.sink ?? .6)) * Math.min(1, dt * 10); f.m.body.position.y = -1.42 * f.sink; f.m.body.visible = f.sink < .97; f.m.hole.scale.setScalar(1 + Math.sin(time * 3 + f.hx) * .05); return [nx, nz, sx, sy];
  }

  // ---- 主 フタエ ----
  const BHP = 6300, floorOf = b => b.max * (2 - b.seg) / 3, CNT = [3, 4, 4], MT = [9, 8.5, 8];
  function clearFx() { for (const e of echoes) e.on = false; echoes.length = 0; if (tell) tell.visible = false; if (shadow) shadow.group.visible = false; }
  const spotOf = (b, i, n) => { const a = b.a0 + i * Math.PI * 2 / n; return [A.x + Math.cos(a) * 5.7, A.z + Math.sin(a) * 5.7]; };
  const guard = b => { if (b.st === 'open') return false; if (b.st === 'mimic') return pick(b, b.near); if (b.warn <= 0) { b.warn = 1.4; G.num(b.x, b.y + 3, b.z, 'ぶれて当たらない', 'i'); } return 1; };
  function pick(b, i) {
    const c = b.cp[i]; if (!c || c.gone || c.dt > 0) return 1; if (i === b.real) { b.x = c.x; b.z = c.z; b.st = 'open'; b.t = 7; b.lift = 0; b.free = false; sfx('good'); sfx('settle'); G.shake(.3); G.burst(c.x, b.y + 2, c.z, '#ffd45e', 36, 7, 6); toast(T.hit); b.cp.forEach((o, j) => { if (j !== i && !o.gone) { G.burst(o.x, b.y + 1.6, o.z, '#8fb7ee', 18, 5, 4); o.gone = true; } }); return 1; }
    c.gone = true; const S = G.S.zero1; S.fail++; sfx('slam'); G.shake(.35); G.burst(c.x, b.y + 1.4, c.z, '#6f9ce0', 30, 8, 5); toast(T.miss); G.hurtHero(16, c.x, c.z); return 1;
  }
  function split(b) { const n = CNT[b.seg]; b.a0 = Math.random() * 6.28; b.real = (Math.floor(Math.random() * (n - 1)) + 1 + (b.real ?? 0)) % n; const ds = [1, -1, 1, -1].sort(() => Math.random() - .5); b.cp = [...Array(n)].map((_, i) => { const [x, z] = spotOf(b, i, n); return { x, z, ph: Math.random() * 6, dir: ds[i], off: 0, k: 0 }; }); b.st = 'mimic'; b.t = MT[b.seg]; b.free = true; b.near = 0; sfx('echo'); G.burst(b.x, b.y + 2, b.z, '#bcd3f4', 40, 8, 6); toast(T.mi[b.seg]); G.clearTele(b); }
  const slamAt = (x, z, r, dmg, t, ghost) => echoes.push({ on: true, kind: 'ring', x, z, r, dmg, t, ghost }), laneAt = (x, z, yaw, len, t) => echoes.push({ on: true, kind: 'lane', x, z, yaw, len, t, ghost: true });
  function stepEchoes(dt, b) {   // 青いほうが、あとから同じ所をくりかえす
    tell ||= (() => { const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2f74e0', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })); m.renderOrder = 4; m.visible = false; scene.add(m); return m; })(); tell.visible = false;
    for (const e of [...echoes]) {
      e.t -= dt; const g = shadow.group; g.visible = true; if (e.kind === 'ring') { tell.visible = true; tell.position.set(e.x, W.height(e.x, e.z) + .16, e.z); tell.scale.setScalar(e.r); const k = clamp(e.t / .5, 0, 1); g.position.set(e.x, b.y + k * 3.4, e.z); g.rotation.y = b.yaw; if (e.t <= 0) { sfx('slam'); G.shake(.3); G.burst(e.x, b.y + .3, e.z, '#8fb7ee', 22, 7, 5); if (hyp(P.x - e.x, P.z - e.z) < e.r) G.hurtHero(e.dmg, e.x, e.z); } }
      else { const k = clamp(1 - e.t / .5, 0, 1), q = e.t > .5 ? 0 : k, x = e.x + Math.sin(e.yaw) * e.len * q, z = e.z + Math.cos(e.yaw) * e.len * q; g.position.set(x, b.y, z); g.rotation.y = e.yaw; if (e.t < .5 && !e.hit && hyp(P.x - x, P.z - z) < 1.75) { e.hit = 1; G.hurtHero(15, x, z); } }
      if (e.t <= 0) { echoes.splice(echoes.indexOf(e), 1); g.visible = echoes.length > 0; }
    }
  }
  function startBoss() { P.chan = null; G.boss = { kind: 'futae', name: 'フタエ', ax: A.x, az: A.z, R: A.r - .6, x: A.x, z: A.z - 3, y: W.height(A.x, A.z - 3), yaw: 0, st: 'stalk', t: 1.6, n: 0, max: BHP, hp: BHP, r: 1.35, hitT: 0, seg: 0, lift: 0, warn: 0, cp: [], onHit: () => guard(G.boss) }; }
  function stepBoss(b, dt) {
    const live = G.mode === 'play', time = W.uniforms.uTime.value, d = hyp(P.x - b.x, P.z - b.z), turn = r => { b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * r); }, go = (a, v) => { b.x += Math.sin(a) * v * dt; b.z += Math.cos(a) * v * dt; }; b.hitT = Math.max(0, b.hitT - dt); b.warn -= dt; let arm = 0, sy = 1;
    if (live) {
      b.t -= dt; const fast_ = b.seg ? .8 : 1;
      switch (b.st) {
        case 'stalk': turn(4); go(b.yaw + 1.57 * (b.n % 2 ? 1 : -1), 1.8); if (d > 5) go(b.yaw, 2.4); if (b.t <= 0) { b.n++; if (b.n > (b.seg ? 3 : 2)) { b.n = 0; split(b); break; } sfx('warn'); if (b.n % 2) { b.st = 'jump'; b.t = 1.05 * fast_; b.fx = b.x; b.fz = b.z; } else { b.st = 'aim'; b.t = .95 * fast_; } } break;
        case 'jump': { const m = 1.05 * fast_, k = 1 - Math.max(0, b.t) / m; if (k < .62) { b.tx = P.x + P.mx * .12; b.tz = P.z + P.mz * .12; const q = hyp(b.tx - A.x, b.tz - A.z), R = A.r - 1.6; if (q > R) { b.tx = A.x + (b.tx - A.x) / q * R; b.tz = A.z + (b.tz - A.z) / q * R; } turn(6); } G.showRing(b, b.tx, b.tz, 2.9); b.lift = Math.sin(clamp((k - .2) / .8, 0, 1) * Math.PI) * 3.4; const e = ease(clamp((k - .2) / .8, 0, 1)); b.x = b.fx + (b.tx - b.fx) * e; b.z = b.fz + (b.tz - b.fz) * e; arm = -2; if (b.t <= 0) { b.lift = 0; G.clearTele(b); sfx('slam'); G.shake(.45); G.burst(b.x, b.y + .3, b.z, '#e2cf9e', 26, 7, 5); if (hyp(P.x - b.x, P.z - b.z) < 2.95) G.hurtHero(19, b.x, b.z); slamAt(b.tx, b.tz, 2.9, 16, 1.0, true); b.st = 'rest'; b.t = 1.5 * fast_; b.stay = [b.x, b.z]; } break; }
        case 'aim': if (b.t > .3) turn(7); G.showLane(b, 2.9, 12); arm = -.9; sy = .92; if (b.t <= 0) { b.st = 'rush'; b.t = .5; b.hit = false; b.fx = b.x; b.fz = b.z; G.clearTele(b); sfx('dodge'); laneAt(b.x, b.z, b.yaw, 9.5, 1.5); } break;
        case 'rush': { const k = 1 - Math.max(0, b.t) / .5; b.x = b.fx + Math.sin(b.yaw) * 9.5 * k; b.z = b.fz + Math.cos(b.yaw) * 9.5 * k; arm = 1.1; if (!b.hit && d < 2.2) { b.hit = true; G.hurtHero(18, b.x, b.z); } if (b.t <= 0) { b.st = 'rest'; b.t = 1.6 * fast_; } break; }
        case 'rest': sy = .96; if (b.t <= 0) { b.st = 'stalk'; b.t = .9 * fast_; } break;
        case 'mimic': { const c = b.cp, el = MT[b.seg] - b.t; let m = 99; c.forEach((o, i) => { if (o.gone) return; o.k = Math.min(1, el / .7); const g = clamp((el - .9) / (b.seg === 2 ? 5.5 : 4), 0, 1); o.off = i === b.real ? 0 : o.dir * (.12 + .5 * g) * (b.seg ? .8 + .2 * Math.sin(time * 1.3 + o.ph) : 1) * o.k; const q = hyp(P.x - o.x, P.z - o.z); if (q < m) { m = q; b.near = i; } const R = 1.7; if (q < R && q > .01) { P.x = o.x + (P.x - o.x) / q * R; P.z = o.z + (P.z - o.z) / q * R; } }); b.x = c[b.near].x; b.z = c[b.near].z;
          if (b.t <= 0) { sfx('slam'); G.shake(.5); toast(T.late); c.forEach(o => { if (!o.gone) slamAt(o.x, o.z, 3.1, 17, .95); }); const o = c[b.real]; b.x = o.x; b.z = o.z; b.st = 'rest'; b.t = 1.8; b.free = false; b.n = 0; } break; }
        case 'open': sy = .9 + Math.sin(time * 10) * .02; arm = .5; if (b.hp <= floorOf(b) && b.seg < 2) { b.hp = floorOf(b); b.seg++; b.st = 'rest'; b.t = 1; b.n = 0; sfx('build'); G.shake(.4); G.burst(b.x, b.y + 4, b.z, '#c9813a', 24, 7, 5); } else if (b.t <= 0) { b.st = 'rest'; b.t = .8; b.n = b.seg ? 1 : 0; sfx('slam'); } break;
      }
      const l = hyp(b.x - A.x, b.z - A.z), R = A.r - 1.4; if (l > R) { b.x = A.x + (b.x - A.x) / l * R; b.z = A.z + (b.z - A.z) / l * R; } if (b.st !== 'mimic' && b.lift < .6 && b.st !== 'rush') { const q = hyp(P.x - b.x, P.z - b.z), r = 1.85; if (q < r && q > .01) { P.x = b.x + (P.x - b.x) / q * r; P.z = b.z + (P.z - b.z) / q * r; } } stepEchoes(dt, b);
    }
    b.y = W.height(A.x, A.z); const mi = b.st === 'mimic', n = b.cp.length, showPeg = mi || (b.st === 'open' && n); pegs.forEach((p, i) => { p.visible = showPeg && i < n; if (p.visible) { const [x, z] = [b.cp[i].x, b.cp[i].z], a = Math.atan2(A.x - x, A.z - z); p.position.set(x + Math.sin(a + 1.0) * 1.75, b.y, z + Math.cos(a + 1.0) * 1.75); p.rotation.y = Math.atan2(x - p.position.x, z - p.position.z); } });
    copies.forEach((f, i) => { const o = b.cp[i], g = f.group; if (mi ? !o || o.gone : i) { g.visible = false; return; } g.visible = true; const br = 1 + Math.sin(time * 2.1 + (o?.ph || 0)) * .012; if (mi) { const a = Math.atan2(A.x - o.x, A.z - o.z); g.position.set(o.x, b.y + o.off - (1 - ease(o.k)) * 3.2, o.z); g.rotation.y = a; g.scale.set(1, 1, 1); f.top.rotation.z = Math.sin(time * 1.4 + o.ph) * .03; f.body.position.x = 0; f.arms.forEach((m, j) => { m.rotation.z = (j ? 1 : -1) * (.2 + Math.sin(time * 1.8 + o.ph) * .1); m.rotation.x = 0; }); f.core && (f.core.visible = false); return; }
      const k = b.hitT > 0 ? 1.04 : 1, op = b.st === 'open'; b.arm = (b.arm || 0) + (arm - (b.arm || 0)) * Math.min(1, dt * 11); g.position.set(b.x, b.y + b.lift, b.z); g.rotation.y = b.yaw; g.scale.set(k, sy * k * br, k); f.top.rotation.z = Math.sin(time * (op ? 6 : 1.6)) * (op ? .09 : .04); f.arms.forEach((m, j) => { m.rotation.x = b.arm; m.rotation.z = (j ? 1 : -1) * (.2 + Math.abs(b.arm) * .25 + Math.sin(time * 1.8) * .08); }); f.core.visible = op; f.core.rotation.y = time * 4; });
    if (!echoes.length && !mi && b.st !== 'open') { const g = shadow.group; g.visible = true; const q = time * 1.9; g.position.set(b.x + Math.sin(q) * .34, b.y + b.lift, b.z + Math.cos(q * 1.3) * .34); g.rotation.y = b.yaw; } else if (!echoes.length) shadow.group.visible = false;
  }
  function endBoss() { clearFx(); G.clearTele(null); copies.forEach(c => c.group.visible = false); pegs.forEach(p => p.visible = false); }

  // ---- 場面 ----
  const above = (a, b) => { for (let n = 0; n < 30; n++) { let ok = true; for (let t = 0; t < .8; t += .05) { const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t; if (W.height(x, z) + .45 > a[1] + (P.y + 1.2 - a[1]) * t) ok = false; } if (ok) break; a[1] += .25; } return [a, b]; };   // 地面に隠れない高さまで上げる
  const cam = (a, b, snap = true) => G.setCut(...a, ...b, snap), stand = (x, z, yaw, hi = false) => { P.x = x; P.z = z; P.yaw = yaw; P.y = hi ? Math.max(W.height(x, z), deckAt(x, z) ?? walkAt(x, z) ?? -9) : W.height(x, z); };
  function faceOn(c, y) {   // 顔の正面のうち、人や柱にさえぎられない向きから写す
    const L = G.tall ? 4.4 : 3.5, H5 = [[PED.x, PED.z, .9], [HASHIRA.x, HASHIRA.z, .5], [PED.x + 2.6, PED.z - 1.4, .9]], all = [...CAST.map(k => npc[k]).filter(n => !n.hide && n !== c), ...(c === P ? [] : [P])].map(n => [n.x, n.z, .62]), to = c === P ? 0 : wrap(Math.atan2(P.x - c.x, P.z - c.z) - c.yaw); let best = 1e9, A = 0;
    for (let i = -8; i <= 8; i++) { const o = i * .125, a = c.yaw + o, X = Math.sin(a), Z = Math.cos(a); let s = Math.abs(Math.abs(o) - .4) * 1.2 + (Math.sign(o) === Math.sign(to) ? 0 : .1); for (const [x, z, r] of [...all, ...H5]) { const t = clamp((x - c.x) * X + (z - c.z) * Z, 0, L + .3), d = hyp(x - c.x - X * t, z - c.z - Z * t); if (t > .3 && d < r) s += (r - d) * 9 * (t / L + .3); } if (s < best) { best = s; A = a; } }
    cam([c.x + Math.sin(A) * L, y + 1.95, c.z + Math.cos(A) * L], [c.x, y + (G.tall ? 1 : 1.2), c.z]);
  }
  const two_ = n => { const c = npc[n]; faceOn(c, floor(c.x, c.z, c)); }, self = () => faceOn(P, P.y);
  async function start(recap = false) {   // act の中から呼ぶ
    const S = G.S; await fade(true); if (recap) await say(T.recap); S.zero1 = fresh(); await say(T.start); stand(pier.x + .3, 11.2, 0, true); await wait(30); P.y = 1.02; G.view.yaw = Math.PI; G.enterArea('shiome'); await arrive();
  }
  async function arrive() {
    stand(pier.x + .4, 11.4, .2); P.y = 1.02; at('saza2', pier.x - .3, 14.6, Math.PI, true); cam([-50, 11, 6], [-14, 1.5, 30]); await fade(false); await banner('第五部　動くゼロ', '第一章　合わない九センチ', 3200); const h = npc.saza2.h; h.armBusy = true; run(3, k => { h.armR.rotation.x = -2.8; h.armR.rotation.z = Math.sin(k * 26) * .35; });
    cam(G.tall ? [pier.x + 3.4, 3.2, 8.6] : [pier.x + 3.2, 2.7, 9.4], [pier.x - .1, G.tall ? 1.9 : 2, 14]); await say(T.arrive.slice(0, 3)); h.armBusy = false; two_('saza2'); await say(T.arrive.slice(3)); cam([-34, 6.4, 12.5], [-16, 2.4, 33]); await say(T.arrive2.slice(0, 1)); two_('saza2'); await say(T.arrive2.slice(1)); G.S.zero1.met.push('saza'); await fade(true); place(); G.cutTo(null); stand(pier.x + .3, 13, 0); P.y = 1.02; G.view.yaw = Math.PI; await fade(false); toast('町をぬけて橋をわたり、島から潮の石へ');
  }
  const night = async n => { const D = W.dark; D.dusk = 0; D.night = 1; D.dawn = n < 3 ? 0 : 1; D.moon = n < 3 ? 1 : 0; lights.visible = andon.visible = n < 3; tide.y = [HIGHT, -.7, LOWT + .3][n - 1]; };
  const HX = HASHIRA.x, HZ = HASHIRA.z, wide = () => cam(G.tall ? [HX + 3, 3.9, HZ - 7] : [HX + 4.2, 3.3, HZ - 5.6], [HX + 1.1, G.tall ? 1.6 : 1.9, HZ + 2]), low = () => cam(G.tall ? [HX + 2.4, 2.7, HZ - 4.6] : [HX + 2.2, 2.4, HZ - 3.4], [HX + 1.3, G.tall ? 1.5 : 1.7, HZ + .9]);
  const ban = () => G.act(async () => {   // 最後の晩の当番
    const S = G.S.zero1, seatX = PED.x - 1.5, seatZ = PED.z + 1.5; at('saza2', HASHIRA.x + .9, HASHIRA.z + 1.35, 2.4, true); stand(HASHIRA.x + 1.9, HASHIRA.z + .5, -1.6, true); cam([seatX + 2.6, 2.6, seatZ + 3.6], [seatX, 1.05, seatZ]); await say(T.oki.slice(0, 1)); two_('saza2'); await say(T.oki.slice(1)); await fade(true); S.step = 'ban'; for (const k of CAST) if (k !== 'saza2') npc[k].hide = true; at('saza2', HX + .5, HZ + 1.3, 2.7, true); stand(HX + 2.2, HZ + .9, -2.7, true); await night(1); low(); await fade(false); await say(T.ban);
    for (let i = 0; i < 3; i++) { G.mode = 'survey'; const mm = await startShio(T.reads[i], { v: [1.9, 1.1, .3][i], night: i < 2, amp: [.16, .18, .14][i] }); G.mode = 'talk'; S.reads.push(mm); if (i === 0) wide(); if (i === 1) low(); if (i === 0) { await say(T.night1.slice(0, 1)); cam(G.tall ? [HX - 1.6, 3.4, HZ - 6.4] : [HX - 3.4, 3, HZ - 4.6], [HX + 5.4, 2.2, HZ + 9]); await say(T.night1.slice(1, 3)); low(); await say(T.night1.slice(3)); } if (i < 2) { if (i) await say(T.night2); await fade(true); await night(i + 2); wide(); await fade(false); if (i === 1) { await say(T.night3); low(); } } }
    P.yaw = .8; two_('saza2'); await say(T.asa.slice(0, 4)); cam([PED.x + 2, 5.5, PED.z + 7], [BX, 2.6, -14]); await say(T.asa.slice(4)); await heikin();
  });
  const RING = [['nami2', 1.5, 2.9, 3.4], ['isana2', .1, 3.1, 3.1], ['yodo2', 3.6, 3.5, -2.5], ['hama2', 4.6, 2.6, -2.2], ['wakai', 5.2, .6, -1.7], ['machi1', -1.6, 3.6, 2.8], ['machi2', -2.9, 2.6, 2.3], ['machi3', 2.6, 4.2, -2.9]];
  const gather = () => { for (const [k, x, z, y] of RING) at(k, PED.x + x, PED.z + z, y); at('saza2', PED.x - 2.4, PED.z + .8, 1.7); stand(PED.x - 1.3, PED.z + 2, 2.4); };
  const crowd = () => cam(G.tall ? [PED.x + .7, 5.6, PED.z - 7] : [PED.x + .6, 4.3, PED.z - 5], [PED.x + 1, G.tall ? .6 : .7, PED.z + 2.4]);
  async function heikin() {   // 石のまわり。九センチ合わない
    const S = G.S.zero1; await fade(true); S.step = 'kasane'; light(); tide.y = LOWT; old.visible = false; ally.on = false; gather(); crowd(); await fade(false); await say(T.atsu.slice(0, 1)); two_('isana2'); await say(T.atsu.slice(1, 2)); crowd(); await say(T.atsu.slice(2)); two_('nami2'); await say(T.zero[G.S.sea3?.zero] || T.zero.atara); await say(T.kyu.slice(0, 2)); sfx('echo');
    for (const k of CAST) npc[k].hide = true; cam(G.tall ? [PED.x + 1.7, 2.4, PED.z + 3.2] : [PED.x + 1.3, 2.2, PED.z + 2.4], [PED.x, 1.5, PED.z]); const b = M14.makeHint(1.0, '#2f74e0'); b.position.set(0, .62 + .09 * 1.6, .3); stone.add(b); await banner('石の線と、海の高さのずれ', '0.090m(九センチ)', 3000); gather(); crowd(); await say(T.kyu.slice(2, 5)); two_('isana2'); await say(T.kyu.slice(5, 6)); two_('saza2'); await say(T.kyu.slice(6)); two_('isana2'); await say(T.nani.slice(0, 1)); self(); await say(T.nani.slice(1, 3)); two_('isana2'); await say(T.nani.slice(3, 4)); await say(T.nani.slice(4));
    await fade(true); stone.remove(b); stand(-13.4, 30.9, .4); place(); G.view.yaw = .4 + Math.PI; spawn(); cam(G.tall ? [-9, 13, 15] : [-8, 12, 16], [-17, 2, 37]); await fade(false); G.gain(120); sfx('settle'); await say(T.rule); G.cutTo(null); G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('青い線と、ずれている所を三つさがそう');
  }
  const spawn = () => { for (const [k, x, z] of SPAWN14) if (!G.foes.some(f => f.hx === x && f.hz === z)) G.addFoe(k, x, z); };
  function look(k) {   // 比べる所を、横から見せる
    const s = SPOTS[k], t = G.tall; if (k === 'koori' || k === 'ami') { const h = HOMES[k === 'koori' ? 2 : 3], d = doorOf(h, 0), q = k === 'koori' ? -.72 : .6, r = t ? 12.6 : 10.8, y = W.height(h[0], h[1]); return cam([h[0] + Math.sin(d.a + q) * r, y + (t ? 4.2 : 3.6) + (k === 'koori' ? 1.3 : 0), h[1] + Math.cos(d.a + q) * r], [h[0] + .2, y + (t ? 1.9 : 2.1), h[1]]); }
    if (k === 'hashi') return cam([BX - (t ? 12 : 9.6), 5.2, -10.5 + (t ? 3 : 1.6)], [BX, 3.1, t ? -12.4 : -11.4]); if (k === 'fune') return cam(t ? [-39.6, 3.4, 2.4] : [-38.6, 2.8, 3.6], [-45.6, t ? .7 : .8, 11.8]); if (k === 'tsume') return cam(t ? [5.4, 6.2, 22.4] : [6.4, 5.4, 23.4], [6, 2.4, 34.4]); if (k === 'kui') return cam(t ? [-42.4, 5.4, 3] : [-43.4, 4.6, 5], [pier.x, 1.2, 14.6]); return cam([48, 4, 25.4], [40, 1.7, 32]);
  }
  const compare = k => G.act(async () => {
    const S = G.S.zero1, s = SPOTS[k], want = s.d > 0 ? 'up' : s.d < 0 ? 'down' : 'same'; stand(s.x, s.z, P.yaw, s.deck); look(k); marks[k].visible = false; { const [x, z] = { koori: [-1.6, .5], hashi: [.2, 1.5], fune: [1.3, .9], tsume: [-1.5, .3], ami: [-1.2, .5], kui: [1.4, .3], kawa: [-1.3, .4] }[k], n = npc.saza2; n.x = s.x + x; n.z = s.z + z; n.y = null; n.ty = P.y; trail.length = 0; n.yaw = P.yaw = Math.atan2(G.cam.position.x - s.x, G.cam.position.z - s.z) + 2.4; if (k === 'hashi') P.x = BX + .8; } if (k === 'koori') G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - s.x, f.z - s.z) < 7) { f.x = f.hx; f.z = f.hz; f.st = 'idle'; } });
    await fast(700); const r = await ask(T.askQ, `${s.name}。${T.ask}`); if (r !== want) { S.miss++; sfx('hurt'); await say(T.wrong[r]); sync(); G.cutTo(null); return; }
    sfx('good'); await say(T.spot[k]); S.seen.push(k); G.gain(s.d ? 60 : 30); await banner(s.name, s.d ? `石から見て、${Math.abs(s.d)}センチ${s.d > 0 ? '上' : '下'}にずれている` : '石から見て、動いていない', 2200); if (NEED.every(q => S.seen.includes(q))) { two_('saza2'); G.view.yaw = P.yaw + Math.PI; await say(T.three.slice(0, 2)); await say(T.three.slice(2)); S.step = 'shima'; sync(); G.cutTo(null); toast('橋をわたって、島の岩の潮見柱へ'); return; } sync(); G.cutTo(null); const n = NEED.filter(q => S.seen.includes(q)).length; if (s.d) toast(`ずれている所　${n}/3`);
  });
  const iso = () => G.act(async () => {   // 島の岩で、海を測る
    const S = G.S.zero1, q = ISLE_POST; G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - q.x, f.z - q.z) < 14) G.settle(f, true); }); ally.on = false; marks.iso.visible = false; stand(q.x - 1.2, q.z - 2.4, .5); at('saza2', q.x + 1.2, q.z - 2.6, -.4); const c = () => cam(...above(G.tall ? [q.x - 3.4, 4, q.z - 7.6] : [q.x - 4, 3.6, q.z - 7], G.tall ? [q.x, .2, q.z - 1.2] : [q.x, -.1, q.z - 1.4])); c(); await say(T.iso); G.mode = 'survey'; let mm = await startShio('島の岩の潮見柱', { v: .8, amp: .16, faded: true }); G.mode = 'talk'; S.reads.push(mm); await say(T.iso2.slice(0, 1)); two_('saza2'); await say(T.iso2.slice(1, 5)); c(); G.mode = 'survey'; mm = await startShio('島の岩の潮見柱　二度め', { v: .8, amp: .12, faded: true }); G.mode = 'talk'; S.reads.push(mm); await say(T.iso2.slice(5)); await banner('島の岩から見た、海の高さのずれ', '0.030m(三センチ)', 2800); await say(T.iso3.slice(0, 2));
    self(); await say(T.iso3.slice(2, 3)); at('nami2', q.x + 3, q.z - 3.7, -1.1); two_('nami2'); await say(T.iso3.slice(3, 6)); two_('saza2'); await say(T.iso3.slice(6, 7)); c(); await say(T.iso3.slice(7, 9)); sfx('slam'); G.shake(.7); await say(T.iso3.slice(9)); G.gain(140); S.step = 'futae'; copies.forEach((f, i) => { f.group.visible = i === 0; }); shadow.group.visible = true; two.group.position.set(A.x, W.height(A.x, A.z), A.z); two.group.rotation.y = 0; shadow.group.position.set(A.x + .6, W.height(A.x, A.z), A.z + .2); W.dark.far = .6; cam(G.tall ? [14, 9, -36] : [16, 7.6, -34], [A.x, 2.4, A.z]); await say(T.kage); W.dark.far = 0; await fade(true); place(); at('nami2', 8.6, -41, -1.9); stand(5.6, -43.6, 0); G.view.yaw = Math.PI; G.cutTo(null); await fade(false); toast('浜から干潟へおりて、二重の町へ');
  });
  const meet = () => G.act(async () => { const S = G.S; stand(A.x + 1.4, A.z - 9.2, 0); G.view.yaw = Math.PI; G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - A.x, f.z - A.z) < 20) G.settle(f, true); }); startBoss(); G.boss.z = A.z + 1; G.boss.yaw = Math.PI; stepBoss(G.boss, .01); cam(G.tall ? [A.x + 5.4, 3.4, A.z - 11] : [A.x + 5.6, 2.9, A.z - 8.6], [A.x, G.tall ? 2.6 : 2.9, A.z + 1]); sfx('slam'); G.shake(.6); G.burst(A.x, 0, A.z, '#9dbdf0', 44, 8, 7); await say(S.tips.futae5 ? T.boss.slice(-1) : T.boss); S.tips.futae5 = 1; S.hp = G.maxHp(); S.food = Math.max(S.food, G.maxFood()); G.boss.t = 1.4; G.bossBar(true); audio.battle = true; await banner('昔と今の主 フタエ', '青い影の二度めをかわし、動いていない姿を見抜く', 2000); G.cutTo(null); });
  function winBoss() {
    const b = G.boss, bx = b.x, bz = b.z; G.burst(b.x, b.y + 3, b.z, '#ffe2a0', 60, 9, 8); G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); const S = G.S.zero1; S.boss = true; sfx('settle'); G.gain(320);
    return G.act(async () => {
      two.group.visible = shadow.group.visible = true; two.group.scale.setScalar(1); two.core.visible = false; const y = W.height(bx, bz); two.group.position.set(bx, y, bz); cam([bx + (G.tall ? 4 : 5.4), y + 3.2, bz + (G.tall ? 9 : 6.6)], [bx, y + 2.6, bz]); await anim(1.8, k => { const e = 1 - ease(k); shadow.group.position.set(bx + e * 1.3, y, bz + e * .3); shadow.group.rotation.y = two.group.rotation.y; }); sfx('good'); G.burst(bx, y + 3, bz, '#8fb7ee', 40, 6, 7); await anim(.9, k => { const e = 1 - ease(k); two.group.scale.setScalar(Math.max(.01, e)); shadow.group.scale.setScalar(Math.max(.01, e)); }); two.group.visible = shadow.group.visible = false; two.group.scale.setScalar(1); shadow.group.scale.setScalar(1);
      stand(bx + 1, bz + 1, 2); at('saza2', bx - .7, bz + .9, 1.6); pegs[0].visible = true; pegs[0].position.set(bx + .1, y, bz - .9); two_('saza2'); await say(T.won); pegs[0].visible = false; await last();
    });
  }
  async function last() {   // 夕方。動いたのは、どちらか
    const S = G.S.zero1; await fade(true); S.step = 'done'; light(); sync(); gather(); lights.visible = false; crowd(); await fade(false); await say(T.last.slice(0, 1)); two_('saza2'); await say(T.last.slice(1, 2)); crowd(); await say(T.last.slice(2, 3)); two_('saza2'); await say(T.last.slice(3, 6)); two_('isana2'); await say(T.last.slice(6, 8)); two_('hama2'); await say(T.last.slice(8)); two_('saza2'); await say(T.last2.slice(0, 1)); self(); await say(T.last2.slice(1, 3)); two_('nami2'); await say(T.last2.slice(3, 4)); two_('saza2'); await say(T.last2.slice(4));
    await fade(true); for (const k of CAST) npc[k].hide = true; stand(PED.x + .4, PED.z + 2.4, .9); lights.visible = true; W.dark.dusk = 1; cam(G.tall ? [P.x + 2.6, P.y + 2, P.z + 3.6] : [P.x + 2.4, P.y + 1.7, P.z + 2.7], [P.x, P.y + 1.35, P.z]); await fade(false); await say(T.last3); const r = S.reads; await G.finish(T.epilogue.map(t => t.replaceAll('{n}', G.S.name)), T.extra, '第五部 第一章 おわり', RESULT({ mm: Math.max(1, Math.round(r.reduce((a, b) => a + b, 0) / Math.max(1, r.length))), n: S.seen.length, miss: S.miss, fail: S.fail, zero: G.S.sea3?.zero, lv: G.S.lv })); W.dark.far = 0; stand(PED.x + .4, PED.z + 3.6, 0); G.placeAll(); G.cutTo(null);
  }
  const goto = async () => { const [x, z] = home(); await G.travel('shiome', x, z, 0); }, home = () => ({ tsuku: [pier.x + .3, 13], ban: [pier.x + .3, 13], kasane: [-13.4, 30.9], shima: [10, 29], futae: [5.6, -43.6], done: [PED.x + .4, PED.z + 3.6] })[step()];
  const ready = () => W.area === 'valley' && G.S.stage >= 18 && (G.S.zero1 || G.S.map3?.step === 'done'), rest = () => { if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('井戸の水で体力が戻り、むすびをもらった'); sfx('ok'); } };

  return {
    CAST, POWER, SPOTS, NEED, A, makeFoe, stepFoe, stepBoss, winBoss, endBoss, clearFx, floor, move, calm, here, enter, place, ally, stepAlly, deckAt, walkAt, pick, step, set, copies, get lights() { return lights; }, get ghosts() { return ghosts; }, dress, start: r => G.act(() => start(r)), begun: () => !!G.S.zero1,
    spawns: () => calm() ? [] : SPAWN14, wade: () => 1, respawn: b => b ? [5.6, -43.6] : home(),
    zones: () => [...echoes.map(e => e.kind === 'ring' ? { x: e.x, z: e.z, r: e.r, t: e.t } : { lane: true, x: e.x, z: e.z, yaw: e.yaw, len: e.len, t: e.t - .3 })],
    onStage(x, z) { return deckAt(x, z) != null || walkAt(x, z) != null; },
    update(dt) {
      for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { anims.splice(anims.indexOf(a), 1); a.end?.(); } } if (!here()) return; const S = st(), s = S.step, time = W.uniforms.uTime.value, live = G.mode === 'play'; audio.roar = .09 + .06 * Math.sin(time * .55); if (andon.visible) halo(); if (!G.S.zero1) return;
      M14.ghostMat.opacity = .19 + Math.sin(time * 1.6) * .05; ghosts.saza.group.position.y = 1.02 + Math.abs(Math.sin(time * 5)) * .3; ghosts.yodo.armR.rotation.x = -2.5; ghosts.yodo.armR.rotation.z = Math.sin(time * 3) * .4; ghosts.oki.armL.rotation.x = -1.1 + Math.sin(time * 2.4) * .16;
      for (const k in marks) if (marks[k].beam.visible) marks[k].beam.material.opacity = .24 + Math.sin(time * 2.5) * .1; if (s === 'futae' && !G.boss && live) { two.group.visible = shadow.group.visible = true; const y = W.height(A.x, A.z); two.group.position.set(A.x, y, A.z); two.group.rotation.y = shadow.group.rotation.y = Math.atan2(P.x - A.x, P.z - A.z); shadow.group.position.set(A.x + Math.sin(time * 1.5) * .9, y, A.z + Math.cos(time * 1.1) * .4); }
      if (!live || G.boss) return; if (s === 'tsuku') { if (!S.met.includes('saza')) return void G.act(arrive); if (hyp(P.x - HASHIRA.x, P.z - HASHIRA.z) < 5.6) return void ban(); } if (s === 'ban') return void ban(); if (s === 'futae' && hyp(P.x - A.x, P.z - A.z) < 9.2 && P.y < 1.4) meet();
    },
    near(add, D) {
      if (ready()) add(D(W.FIRE.x, W.FIRE.z), 2.4, T.book, () => G.act(async () => { if (await ask(T.bookQ.map((q, i) => [i ? 'no' : 'go', q])) !== 'go') return; if (G.S.zero1) await goto(); else await start(); }));
      if (!here() || G.boss) return; const S = st(), s = S.step; for (const k of CAST) if (!npc[k].hide && !(k === 'saza2' && ally.on) && Math.abs(floor(npc[k].x, npc[k].z, npc[k]) - P.y) < 1.4) add(D(npc[k].x, npc[k].z), 2.2, '話す', () => G.talkTo(k));
      if (s === 'kasane') for (const k in SPOTS) if (!S.seen.includes(k) && Math.abs((SPOTS[k].deck ? 3 : W.height(SPOTS[k].x, SPOTS[k].z)) - P.y) < 1.5) add(D(SPOTS[k].x, SPOTS[k].z), 2.5, '昔とくらべる', () => compare(k)); if (s === 'shima') add(D(ISLE_POST.x, ISLE_POST.z), 4.4, '岩で潮を読む', iso);
      if (P.y > .8 && D(pier.x, 11) < 2.6) add(D(pier.x, 11), 2.6, '野帳をめくる', () => G.act(async () => { if (await ask(T.back.map((t, i) => [i ? 'stay' : 'back', t])) === 'back') { await G.travel('valley', W.FIRE.x + 1.6, W.FIRE.z + 1.8, Math.PI); toast('昔の頁へ戻った'); } })); if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) for (const [x, z] of WELLS) add(D(x, z), 2.1, '井戸で休む', rest);
    },
    async talk(k) {
      if (!here() || !CAST.includes(k)) return false; const S = G.S.zero1, c = npc[k], s = step(); G.lookAtNpc(c); if (s === 'done') await say(T.after[k]); else if (k === 'saza2') await say(s === 'futae' ? T.futae : s === 'shima' ? T.saza3 : T.saza); else if (k === 'nami2') await say(T.nami); else if (k === 'isana2') await say(T.nani.slice(3, 4)); else await say(T.yuu[k]); if (!S.met.includes(k)) S.met.push(k); return true;
    },
    goal() {   // 第五部の目的。関わらないときは null
      const S = G.S.zero1; if (!here()) { if (W.area !== 'valley' || !ready()) return null; return S?.step === 'done' ? null : [S ? '野帳の新しい頁へ(たき火)' : '第五部　野帳の新しい頁へ(たき火)', W.FIRE.x, W.FIRE.z]; }
      const s = step(), b = G.boss, island = P.z < -41; if (b) return [b.st === 'open' ? 'フタエを打つ' : b.st === 'mimic' ? '動いていない姿を打つ' : '青い影の二度めをかわす', b.st === 'mimic' ? A.x : b.x, b.st === 'mimic' ? A.z : b.z]; if (s === 'tsuku' || s === 'ban') { const w = walkAt(P.x, P.z) != null || island || P.x < 2 && P.z < -20; return ['日が暮れるまでに、潮の石へ', ...(w ? P.z < -42 ? [-1.6, -43.4] : [HASHIRA.x, HASHIRA.z] : P.z > 21 || Math.abs(P.x - BX) > 2 ? [BX, 20] : [BX, -41])]; }
      if (s === 'kasane') { const l = NEED.filter(k => !S.seen.includes(k)), n = Object.keys(SPOTS).filter(k => !S.seen.includes(k)).sort((a, c) => hyp(P.x - SPOTS[a].x, P.z - SPOTS[a].z) - hyp(P.x - SPOTS[c].x, P.z - SPOTS[c].z))[0]; return [`青い線とずれた所をさがす(あと${l.length})`, SPOTS[n].x, SPOTS[n].z]; }
      if (s === 'shima') return ['島の岩で、海を測る', ...(island || P.x > 18 && P.z < -30 ? [ISLE_POST.x, ISLE_POST.z] : P.y > 2.4 && Math.abs(P.x - BX) < 2 ? [BX, -41] : [BX, 20])]; if (s === 'futae') return ['干潟の、二重の町へ', A.x, A.z]; return ['第五部 第一章 おわり。自由に歩ける', null];
    },
    pins: () => !here() ? [] : [{ x: PED.x, z: PED.z, name: '潮の石', done: past('kasane') }, ...(step() === 'kasane' || st().seen.length ? Object.entries(SPOTS).map(([k, s]) => ({ x: s.x, z: s.z, name: s.name, done: st().seen.includes(k), note: st().seen.includes(k) ? s.d ? `${s.d > 0 ? '＋' : '−'}${Math.abs(s.d)}cm` : '±0' : '' })) : []), ...(past('shima') ? [{ x: ISLE_POST.x, z: ISLE_POST.z, name: '島の岩', done: past('futae'), note: past('futae') ? '＋3cm' : '' }] : [])],
    notes: () => { const S = G.S.zero1; if (!S) return []; return [['合わない九センチ', [['十九年の平均', S.step === 'tsuku' || S.step === 'ban' ? '今夜そろう' : '石の線より ＋9cm'], ...Object.entries(SPOTS).map(([k, s]) => [s.name, S.seen.includes(k) ? s.d ? `石から見て ${s.d > 0 ? '＋' : '−'}${Math.abs(s.d)}cm` : '石と同じ' : 'まだ']), ['島の岩から見た海', past('futae') ? '＋3cm' : 'まだ'], ['動いたのは', past('done') ? '石からは、わからない' : '？']]]]; },
  };
}
