// 第四部 第二章「たぶんの絵師」の進行。第一章の進行 one を包み、かさねの町と絵の里を足す。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M12 from './models12.js';
import { KASANE, ENO, kasaneOuter, enoOuter, riverZ } from './kasane.js';
import { T12 as T, SPOT12, WORDS, KEEP, CHIGAI, kan } from './story12.js';
import { fold } from './toge.js';
import { T11 } from './story11.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const CAST = ['nazuna', 'fuki', 'kozo', 'harima'], STEPS = ['town', 'window', 'walk', 'news', 'sato', 'omo', 'after', 'back', 'done'], { arena: A } = ENO, { tree: TR, rocks: RK, top: TOP, foot: FT, studio: SD } = KASANE;
export const ORDER12 = ['ki', 'iwa', 'ishi', 'oka'], PARTS = ['door', 'brook', 'muro'];
// 言葉で描く四つの場所。dir: 絵の正面が向く方  r: 糸電話が使える広さ  s: 測れる広さ
export const SP = { ki: { x: TR.x, z: TR.z, dir: -Math.PI / 2, r: 8, s: 11 }, iwa: { x: RK.x, z: RK.z, dir: Math.atan2(-RK.nz, RK.nx), r: 7, s: 10.5 }, ishi: { x: KASANE.cross, z: -37, dir: 0, r: 8.6, s: 12 }, oka: { x: TOP.x, z: TOP.z, dir: Math.atan2(FT.x - TOP.x, FT.z - TOP.z), r: 4.6, s: 18 } };
const SPAWN_K = [['p', 7.4, -20.6], ['b', 11.5, -7.5], ['z', -9.6, -26], ['b', -12.6, -46], ['p', -9.8, -47.6], ['z', 1, -53], ['b', 8.4, -55.6]], SPAWN_E = [['g', -5, 23], ['g', 6.4, 15], ['g', -12, 13], ['b', 8.4, -1.6], ['g', -6.6, -7.6], ['b', -2, 3]];

export function map2(G, one) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), inK = () => W.area === 'kasane', inE = () => W.area === 'eno', here = () => inK() || inE(), solids = [], setK = new THREE.Group(), setE = new THREE.Group(); setK.visible = setE.visible = false; scene.add(setK, setE);
  for (const id of CAST) { const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const fresh = () => ({ step: 'town', done: [], seen: [], kazu: [], hd: 0, k: 0, vague: 0, wrong: {}, rule: 0, three: 0, kid: 0, chigai: [], miss: 0, back: 0, boss: false, keep: null });
  const st = () => G.S.map2 || fresh(), step = () => st().step, past = k => STEPS.indexOf(step()) >= STEPS.indexOf(k), did = id => st().done.includes(id), cur = () => ORDER12.find(k => !did(k)), F = s => s.replaceAll('{k}', kan(st().k || 60)), L = l => l.map(([a, b]) => [a, F(b)]);
  const at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; }, turnTo = (n, x, z) => { const c = npc[n]; c.yaw = c.vy = c.base = Math.atan2(x - c.x, z - c.z); };
  let madeK = false, madeE = false, said = 0, studio, suzuri, phone, real = {}, pic = null, emura = null, omo = null, little = null, keep = null, glow = null, slipT = 6, wave = 0, note = 0; const anims = [];
  const run = (dur, fn, end) => anims.push({ t: 0, dur: ui.fast ? .05 : dur, fn, end }), anim = (dur, fn) => new Promise(r => run(dur, fn, r));

  // ---- 落ちてくる家、のびる影、抜ける足場 ----
  const pool = (n, mk) => [...Array(n)].map(() => { const m = mk(); m.visible = false; scene.add(m); return { on: false, m }; }), falls = pool(6, () => { const g = new THREE.Group(); g.ring = M12.makeSlip(); g.ring.visible = true; g.ring.hole.visible = false; g.h = M12.makeFallHouse(); g.add(g.ring, g.h); return g; }), slips = pool(3, M12.makeSlip), shades = pool(4, M12.makeShade);
  const fall = (x, z, dur = 1.1, r = 2.1) => { const o = falls.find(o => !o.on); if (!o) return; Object.assign(o, { on: true, t: 0, dur, x, z, r }); }, slip = (x, z) => { const o = slips.find(o => !o.on); if (o) Object.assign(o, { on: true, t: 0, x, z, hit: false }); };
  const shade = (x, z, yaw, len, wide, wait_, v = 0, life = .35) => { const o = shades.find(o => !o.on); if (o) Object.assign(o, { on: true, t: 0, x, z, yaw, len, wide, wait: wait_, v, life, hit: false }); };
  const inShade = (o, x = P.x, z = P.z) => { const dx = x - o.x, dz = z - o.z, lz = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw), lx = dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw); return lz > 0 && lz < o.len && Math.abs(lx) < o.wide / 2 + .2; };
  function stepFx(dt) {
    const live = G.mode === 'play', y = (x, z) => W.groundY(x, z);
    for (const o of falls) { o.m.visible = o.on; if (!o.on) continue; if (live) o.t += dt; const k = o.t / o.dur; o.m.position.set(o.x, y(o.x, o.z), o.z); o.m.ring.position.y = .14; o.m.ring.scale.setScalar(o.r); o.m.ring.ring.material.opacity = .5 + Math.sin(o.t * 22) * .3; o.m.h.position.y = Math.max(0, (1 - k * k) * 11); o.m.h.rotation.y = o.t * 2; if (k >= 1) { o.on = false; o.m.visible = false; sfx('slam'); G.shake(.25); G.burst(o.x, y(o.x, o.z) + .4, o.z, '#f0dcae', 16, 6, 5); G.burst(o.x, y(o.x, o.z) + .4, o.z, '#c08a4a', 10, 5, 4); if (hyp(P.x - o.x, P.z - o.z) < o.r) G.hurtHero(17, o.x, o.z); } }
    for (const o of slips) { o.m.visible = o.on; if (!o.on) continue; if (live) o.t += dt; const op = o.t > 1.15, s = op ? Math.min(1, (o.t - 1.15) * 6) * Math.min(1, Math.max(0, (4 - o.t) * 3)) : 0; o.m.position.set(o.x, y(o.x, o.z) + .13, o.z); o.m.scale.setScalar(1.75); o.m.hole.scale.setScalar(Math.max(.01, s)); o.m.ring.material.opacity = op ? .25 : .55 + Math.sin(o.t * 20) * .35; if (op && !o.hit) { o.hit = true; sfx('splash'); G.burst(o.x, y(o.x, o.z) + .2, o.z, '#75624a', 14, 4, 4); if (hyp(P.x - o.x, P.z - o.z) < 1.75) G.hurtHero(13, o.x, o.z); } if (o.t > 4) { o.on = false; o.m.visible = false; } }
    for (const o of shades) { o.m.visible = o.on; if (!o.on) continue; if (live) { o.t += dt; if (o.t > o.wait) o.yaw += o.v * dt; } const hot = o.t > o.wait, k = Math.min(1, o.t / o.wait); o.m.position.set(o.x, y(o.x, o.z) + .17, o.z); o.m.rotation.y = o.yaw; o.m.scale.set(o.wide, 1, o.len * (hot ? 1 : k)); o.m.material.opacity = hot ? .85 : .3 + k * .2; if (hot && live && !o.hit && inShade(o)) { if (P.inv > 0) { if (!o.v) o.hit = P.dodge > 0; } else { o.hit = true; G.hurtHero(16, o.x, o.z); } } if (o.t > o.wait + o.life) { o.on = false; o.m.visible = false; } }
  }
  function clearFx() { one.clearFx(); for (const l of [falls, slips, shades]) for (const o of l) { o.on = false; o.m.visible = false; } }
  const onStone = (x, z) => KASANE.stones.findIndex((s, i) => hyp(x - KASANE.cross - Math.sin(i * 2.3) * .18, z - s) < .86), wet = (x, z) => Math.abs(z - riverZ(x)) < 4.1;
  const wade = () => inK() ? wet(P.x, P.z) && onStone(P.x, P.z) < 0 ? .55 : 1 : inE() ? slips.some(o => o.on && o.t > 1.15 && hyp(P.x - o.x, P.z - o.z) < 1.7) ? .5 : 1 : one.wade();

  // ---- 敵 ----
  const POWER = { ...one.POWER, b: { hp: 135, exp: 46 }, g: { hp: 160, exp: 50 } }, makeFoe = k => k === 'b' ? M12.makeMoyari() : k === 'g' ? M12.makeKage() : one.makeFoe(k);
  const miss = f => {
    if (['tired', 'stun'].includes(f.st) || (f.kind === 'b' ? f.st === 'wind' || f.st === 'rush' : f.st === 'up')) return false; sfx('paper'); G.num(f.x, f.y + (f.kind === 'b' ? 1.9 : .8), f.z, f.kind === 'b' ? 'ぼやけた' : '影だけ', 'i');
    if (!G.S.tips[f.kind + '12']) { G.S.tips[f.kind + '12'] = 1; toast(f.kind === 'b' ? 'モヤリは、形が定まったときだけ打てる' : 'カゲボシは、立ち上がったところを打とう'); } return 1;
  };
  // まだ通れない所の敵は、こちらへ手を出さない
  const beyond = f => inK() && step() === 'walk' && (!did('ki') ? f.z < -12.6 && f.x < 6.4 : !did('iwa') ? f.z < -18 && f.x < -7 : !did('ishi') && f.z < -44);
  function stepFoe(f, dt, d, active, safe) {
    if (active && beyond(f)) active = false;
    if (!'bg'.includes(f.kind)) return one.stepFoe(f, dt, d, active, safe); if (!f.onHit) f.onHit = () => miss(f);
    let nx = f.x, nz = f.z, sx = 1, sy = 1; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), turn = r => { f.yaw += clamp(wrap(a - f.yaw), -r * dt, r * dt); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }, moya = f.kind === 'b'; let blur = 1, flat = 1;
    if (f.minion && f.st === 'idle' && active && d < 16) { f.st = 'chase'; f.t = .6; }
    switch (f.st) {
      case 'idle': f.yaw += dt * .5 * Math.sin(time * .5 + f.hx); if (hyp(f.x - f.hx, f.z - f.hz) > 2.5) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.6); if (active && d < 10 && !safe) { f.st = 'chase'; f.t = .8; } break;
      case 'chase': turn(5); if (!active || d > 18 || safe) { f.st = 'idle'; break; } go(f.yaw, moya ? d > 3 ? 2.9 : d < 2 ? -1.2 : 0 : d > 4.4 ? 4.2 : d < 2.6 ? -1.6 : 0); if (moya) f.lift = .15 + Math.sin(time * 4 + f.hx) * .12; if (f.t <= 0 && d < (moya ? 4.4 : 6) && G.foes.filter(o => o.st === 'wind').length < 2) { f.st = 'wind'; f.t = moya ? .85 : .7; sfx('warn'); } break;
      case 'wind': turn(moya ? 7 : f.t > .3 ? 6 : 0); if (moya) { blur = clamp((f.t - .35) * 2, 0, 1); sy = .72 + f.t * .3; sx = 1.18; if (f.t <= 0) { f.st = 'rush'; f.t = .42; f.hit = false; sfx('dodge'); } } else { G.showLane(f, 1.5, 6.6); if (f.t <= 0) { f.st = 'up'; f.t = .5; f.hit = false; G.clearTele(f); sfx('swing'); } } break;
      case 'rush': blur = 0; go(f.yaw, 10.5); f.lift = Math.sin(clamp(f.t / .42, 0, 1) * Math.PI) * .9; if (!f.hit && d < f.r + .65) { f.hit = true; G.hurtHero(15, f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = 1.9; } break;
      case 'up': flat = 0; go(f.yaw, 12); if (!f.hit && d < f.r + .7) { f.hit = true; G.hurtHero(16, f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = 2.2; } break;
      case 'tired': blur = flat = 0; sy = .84 + Math.sin(time * 14) * .03; if (f.t <= 0) { f.st = 'chase'; f.t = .9; } break;
      case 'stun': blur = flat = 0; if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break;
      default: f.st = 'chase'; f.t = .6;
    }
    if (moya) { f.bl = (f.bl ?? 1) + (blur - (f.bl ?? 1)) * Math.min(1, dt * 10); f.m.ghost.forEach((m, i) => { const q = time * (2 + i * .7) + i * 2.1 + f.hx; m.position.set(Math.sin(q) * .34 * f.bl, Math.cos(q * 1.3) * .2 * f.bl, .03 + i * .02); m.visible = f.bl > .06; }); f.m.main.visible = f.bl < .75; }
    else { f.fl = (f.fl ?? 1) + (flat - (f.fl ?? 1)) * Math.min(1, dt * 13); f.m.body.rotation.x = f.fl * 1.5; f.m.body.position.y = f.fl * .16; f.m.body.scale.y = 1 + f.fl * .5; } return [nx, nz, sx, sy];
  }

  // ---- 里の主 オモカゲ ----
  const BHP = 6000, floorOf = b => b.max * (2 - b.seg) / 3, need = b => (b.torn > b.seg ? 6 : b.seg ? 11 : 10);
  function stand() { if (!omo) { omo = M12.makeOmokage(); scene.add(omo.group); } const g = omo.group; g.visible = true; g.position.set(A.x, G.floorY(A.x, A.z - 3.6), A.z - 3.6); g.rotation.set(0, 0, 0); g.scale.setScalar(1); omo.parts.forEach(p => { p.visible = true; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); }); omo.core.visible = false; omo.torso.rotation.set(0, 0, 0); omo.torso.position.y = 0; omo.kid.group.visible = true; }
  function startBoss() { stand(); P.chan = null; G.boss = { kind: 'omo', name: 'オモカゲ', ax: A.x, az: A.z, R: A.r, x: A.x, z: A.z - 3.6, y: 0, yaw: 0, st: 'stalk', t: 1.8, n: 0, max: BHP, hp: BHP, r: 2, hitT: 0, seg: 0, torn: 0, yure: 0, arm: 0, onHit: () => guard(G.boss) }; if (emura) emura.home.visible = false; }
  function guard(b) {
    if (!b || b.st === 'open') return false; sfx('paper'); if (b.st === 'show') { G.num(b.x, b.y + 3, b.z, '言葉で！', 'i'); return 1; } b.yure += b.st === 'rest' ? 2 : 1; b.hitT = .1; G.num(b.x, b.y + 3 + Math.random(), b.z, '元にもどる', 'i');
    if (!b.told) { b.told = 1; toast('打っても元にもどる。打ちつづけて、姿をゆらがせよう'); } if (b.yure >= need(b) && !['fall', 'shadow'].includes(b.st)) { G.clearTele(b); b.yure = 0; if (b.torn > b.seg) open(b); else { b.st = 'show'; b.t = 11; sfx('echo'); toast(`${CHIGAI[PARTS[b.seg]].name}が、ゆらいだ。ちがう所を言おう`); } } return 1;
  }
  const open = b => { b.st = 'open'; b.t = b.seg === 2 ? 8 : 6.8; sfx('good'); G.shake(.3); };
  const speak = () => {
    const b = G.boss, k = PARTS[b.seg], q = CHIGAI[k], opts = [['ok', q.ok], ['a', q.bad[0]], ['b', q.bad[1]]]; return G.act(async () => {
      const f = Math.atan2(P.x - b.x, P.z - b.z), w = G.tall ? 13 : 9.6; b.yaw = f; stepBoss(b, 0); G.setCut(b.x + Math.sin(f + .5) * w, b.y + 4.4, b.z + Math.cos(f + .5) * w, b.x, b.y + (G.tall ? 3.2 : 3.6), b.z, true); const r = await ask(opts.map((_, i) => opts[(i + b.seg * 2 + 1) % 3]), q.q);
      if (r !== 'ok') { G.S.map2.miss++; sfx('paper'); await say(T.wrong); b.st = 'stalk'; b.t = .2; b.n = 0; b.yure = 0; return; }
      await say(L(q.right)); const p = omo.parts[b.seg]; sfx('build'); G.shake(.4); await anim(.8, t => { p.position.set(0, -t * t * 4.2, t * 2.6); p.rotation.x = t * 1.1; }); p.visible = false; G.burst(b.x + Math.sin(f) * 2, b.y + 2.4, b.z + Math.cos(f) * 2, ['#d8492c', '#3f9fc4', '#fdfaf0'][b.seg], 34, 7, 6); b.torn++; open(b);
    });
  };
  function stepBoss(b, dt) {
    if (b.kind !== 'omo') return one.stepBoss(b, dt); const live = G.mode === 'play', time = W.uniforms.uTime.value, hard = b.seg > 0, d = hyp(P.x - b.x, P.z - b.z), face = Math.atan2(P.x - b.x, P.z - b.z), turn = r => { b.yaw += clamp(wrap(face - b.yaw), -r * dt, r * dt); }, go = v => { b.x += Math.sin(b.yaw) * v * dt; b.z += Math.cos(b.yaw) * v * dt; }; b.hitT = Math.max(0, b.hitT - dt); let walk = 0, arm = 0, bow = 0;
    if (live) {
      b.t -= dt;
      switch (b.st) {
        case 'stalk': turn(1.7); if (d > 4.4) { go(1.9); walk = 1; } if (b.t <= 0) { const k = b.n++ % 3; if (k === 0) { b.st = 'drop'; b.k = hard ? 4 : 3; b.t = .5; sfx('warn'); } else if (k === 1) { b.st = 'aim'; b.t = 1.05; b.k = hard ? 2 : 1; sfx('warn'); } else { b.st = 'shadow'; b.t = hard ? 2.7 : 2.2; const s = Math.random() < .5 ? 1 : -1; shade(b.x, b.z, face - s * 1.0, 12, 2.3, .85, s * 1.5, 1.35); if (b.seg > 1) shade(b.x, b.z, face - s * 1.0 + Math.PI, 12, 2.3, .85, s * 1.5, 1.35); sfx('warn'); } } break;
        case 'drop': arm = -2.7; turn(1.2); if (b.t <= 0) { fall(P.x + P.mx * .3, P.z + P.mz * .3); sfx('swing'); if (--b.k > 0) b.t = .52; else { b.st = 'rest'; b.t = hard ? 1.9 : 2.3; } } break;
        case 'aim': if (b.t > .4) turn(2.6); G.showLane(b, 4.8, 7); arm = -2.9; bow = -.12; if (b.t <= 0) { b.st = 'fall'; b.t = .22; G.clearTele(b); sfx('swing'); } break;
        case 'fall': arm = -.5; bow = .5; if (b.t <= 0) { const dx = P.x - b.x, dz = P.z - b.z, lz = dx * Math.sin(b.yaw) + dz * Math.cos(b.yaw), lx = dx * Math.cos(b.yaw) - dz * Math.sin(b.yaw); sfx('slam'); G.shake(.5); for (const k of [2.6, 4.4, 6.2]) G.burst(b.x + Math.sin(b.yaw) * k, b.y + .3, b.z + Math.cos(b.yaw) * k, '#f0dcae', 14, 6, 4); if (Math.abs(lx) < 2.5 && lz > -.4 && lz < 7) G.hurtHero(21, b.x, b.z); if (--b.k > 0) { b.st = 'aim'; b.t = .9; sfx('warn'); } else { b.st = 'rest'; b.t = hard ? 2 : 2.5; } } break;
        case 'shadow': arm = -1.5; if (b.t <= 0) { b.st = 'rest'; b.t = 1.6; } break;
        case 'rest': bow = .16; if (b.t <= 0) { b.st = 'stalk'; b.t = hard ? .9 : 1.4; } break;
        case 'show': turn(1); if (b.t <= 0) { b.st = 'stalk'; b.t = .8; b.yure = 4; } break;
        case 'open': bow = .38; if (b.hp <= floorOf(b) && b.seg < 2) { b.hp = floorOf(b); b.seg++; b.st = 'stalk'; b.t = .8; b.yure = 0; sfx('build'); G.shake(.4); toast(['', '沢の帯が、まだ残っている', '笑った人たちが、まだ残っている'][b.seg]); if (!b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('g', A.x + s * 7.4, A.z + 5); f.st = 'chase'; f.t = 1.4; f.minion = true; } } } else if (b.t <= 0) { b.st = 'stalk'; b.t = .8; } break;
      }
      const l = hyp(b.x - A.x, b.z - A.z); if (l > 5.4) { b.x = A.x + (b.x - A.x) / l * 5.4; b.z = A.z + (b.z - A.z) / l * 5.4; } if (d < 2.35 && d > .01) { P.x = b.x + (P.x - b.x) / d * 2.35; P.z = b.z + (P.z - b.z) / d * 2.35; }
    }
    b.arm += (arm - b.arm) * Math.min(1, dt * (b.st === 'fall' ? 22 : 7)); b.bow = (b.bow || 0) + (bow - (b.bow || 0)) * Math.min(1, dt * 8); b.wk = (b.wk || 0) + (walk - (b.wk || 0)) * Math.min(1, dt * 5); b.y = G.floorY(b.x, b.z);
    const o = omo, shiver = b.st === 'show' ? Math.sin(time * 34) * .06 : 0; o.group.position.set(b.x + shiver, b.y, b.z); o.group.rotation.y = b.yaw; o.group.scale.setScalar(b.hitT > 0 ? 1.02 : 1); o.roll.rotation.z = Math.sin(time * 4.6) * .045 * b.wk; o.legs.forEach((l, i) => { l.rotation.x = Math.sin(time * 4.6 + i * 3.14) * .3 * b.wk; }); o.torso.rotation.x = b.bow; o.head.rotation.y = Math.sin(time * .9) * .12; o.arms.forEach((a, i) => { a.rotation.x = b.arm; a.rotation.z = (i ? 1 : -1) * (.12 + Math.sin(time * 1.4) * .04); }); o.parts.forEach((p, i) => { if (b.torn <= i) p.visible = !(b.st === 'show' && i === b.seg && Math.sin(time * 16) > .35); }); o.kid.walk(dt, 0); o.kid.armBusy = true; o.kid.armR.rotation.x = -2.5 + Math.sin(time * 7) * .4; o.core.visible = b.st === 'open'; o.core.rotation.y = time * 4;
  }
  function endBoss() { clearFx(); G.clearTele(null); if (omo) omo.group.visible = false; if (emura && inE()) emura.home.visible = true; }
  const boss = () => G.act(async () => {
    const S = G.S; clearFx(); at('tobi', 0, -29.8, 0); P.x = 0; P.z = G.tall ? -27.8 : -26.9; P.y = floor(P.x, P.z); P.yaw = Math.PI; G.view.yaw = 0; if (!S.tips.omo) { G.lookAtNpc(npc.tobi); G.snap(); await say(T.meet.slice(0, 5)); } npc.tobi.hide = true; P.z = -20; startBoss(); const b = G.boss; stepBoss(b, 0); G.setCut(G.tall ? 5 : 7.5, b.y + 3.6, G.tall ? -13 : -17.5, 0, b.y + (G.tall ? 2.4 : 3.6), -29, true);
    if (!S.tips.omo) { sfx('build'); G.shake(.5); const g = omo.group; await anim(1.6, k => { g.scale.set(1, .15 + k * .85, 1); g.rotation.z = Math.sin(k * 12) * .05 * (1 - k); }); g.rotation.z = 0; sfx('slam'); await say(T.meet.slice(5)); await say(T.hide); } S.tips.omo = 1;
    S.hp = G.maxHp(); S.food = Math.max(S.food, 3); G.bossBar(true); audio.battle = true; b.t = 1.6; await banner('思い出の主 オモカゲ', '打ってゆらがせ、ちがう所を言い当てる', 1900);
  });
  function winBoss() {
    const b = G.boss; if (b.kind !== 'omo') return one.winBoss(); G.burst(b.x, b.y + 3, b.z, '#ffcf6a', 60, 9, 8); G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); const S = G.S.map2; S.boss = true; S.step = 'after'; sfx('settle'); G.gain(260); return after();
  }

  // ---- 言葉で描く ----
  const wobY = (x, z) => W.groundY(x, z) - W.height(x, z), baseY = id => id === 'ishi' ? KASANE.water - .08 : W.height(SP[id].x, SP[id].z) - .05;
  function showPic(id, a, b, pop) { if (pic) { setK.remove(pic); pic = null; } if (!id) { for (const k in real) real[k].visible = true; return; } const s = SP[id]; pic = M12.makePic(id, a, b); pic.position.set(s.x, baseY(id), s.z); pic.rotation.y = s.dir; pic.key = id; setK.add(pic); if (real[id]) real[id].visible = false; if (pop) { const p = pic; run(.55, k => { p.scale.set(1, Math.max(.02, k < .7 ? k / .7 * 1.12 : 1.12 - (k - .7) * .4), 1); }, () => p.scale.setScalar(1)); } }
  const cam = (id, a, b) => { const s = SP[id], y = Math.max(-.6, W.height(s.x, s.z)), t = G.tall ? 1.5 : 1, C = { ki: [-10, 3.4, 5, 0, 2.6], iwa: [9 * t, 4.4, 5.4, 0, 1], ishi: [7 * t, 6.4, 8.5 * t, 0, .4], oka: [-7.6 * t, 3.6, 8.4 * t, 0, 2] }[id], big0 = a === 'big' ? id === 'ki' ? 2.3 : 1.7 : a === 'high' ? 1.9 : a === 'rippa' ? 1.35 : a === 'row' || b === 'open' ? 1.35 : 1, big = G.tall && id === 'ki' ? 1 + (big0 - 1) * .4 : big0; G.setCut(s.x + C[0] * big, y + C[1] * (big > 1 ? big * .85 : 1), s.z + C[2] * big, s.x + C[3], y + C[4] * big, s.z, false); };
  function spill(id) { const s = SP[id]; for (let i = 0; i < 2; i++) { const a = Math.atan2(P.x - s.x, P.z - s.z) + (i ? .8 : -.8), f = G.addFoe('b', P.x + Math.sin(a) * -3.4 * (i ? 1 : -1) * .8, P.z + Math.cos(a) * 3.2); f.st = 'chase'; f.t = 1.4; f.minion = true; } toast(T.moya); }
  const tell = id => G.act(async () => {
    const S = G.S.map2, picks = []; clearFx(); G.foes.forEach(f => { if (f.minion && f.st !== 'dead') G.settle(f, true); }); npcAway(id); cam(id); await fast(500);
    for (let i = 0; i < 2; i++) {
      const w = WORDS[id][i], ok = S.seen.includes(w.need), o = [...w.bad]; if (ok) o.splice((ORDER12.indexOf(id) + i * 2 + 1) % 3, 0, ['ok', F(w.ok)]); o.push(['wait', ok ? 'もう一度、見に行く' : 'もっとよく、確かめてくる']); const r = await ask(o, w.q); if (r === 'wait') { showPic(...(S.wrong[id] ? [id, ...S.wrong[id]] : [])); toast(ok ? 'あわてずに、見に行こう' : w.hint); return; }
      picks.push(r); sfx('pencil'); await fast(350); showPic(id, picks[0], picks[1], true); cam(id, picks[0], picks[1]); sfx(r === 'ok' ? 'good' : 'paper'); G.burst(SP[id].x, baseY(id) + 1.6, SP[id].z, r === 'ok' ? '#8fc45a' : '#a9a5c4', 22, 6, 5); await fast(r === 'ok' ? 1400 : 900);
      if (r !== 'ok') { const t = r === 'near' && id === 'oka' ? T.bad.near2 : T.bad[r]; await say(Array.isArray(t) ? t : t[id]); }
    }
    if (picks.some(p => p !== 'ok')) { S.vague++; S.wrong[id] = picks; sync(); if (S.vague === 1) await say(T.again); spill(id); return; }
    delete S.wrong[id]; S.done.push(id); G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - SP[id].x, f.z - SP[id].z) < SP[id].s + 1) G.settle(f, true); }); await fast(500); if (real[id]) real[id].visible = true; if (id === 'oka') W.setSurvey(7, 0, -20, 130, 0); else W.setSurvey(ORDER12.indexOf(id), SP[id].x, SP[id].z, SP[id].s, 0); sfx('settle'); sync(); await fast(1300); showPic(); await banner(SPOT12[id], '言葉どおりに、描けた', 2100); G.gain(62); if (id === 'oka') await wavePaper(); else await say(L(T.good[id]));
    const left = 4 - S.done.length; if (left) { toast(`町はずれの白い所　残り${left}`); if (id === 'ishi') place(true); } else { S.step = 'news'; await news(); }
  });
  const npcAway = id => { if (id === 'oka') for (const k of ['hayate', 'kozo', 'fuki']) npc[k].hide = true; };
  async function wavePaper() { const y = W.height(TOP.x, TOP.z), dx = SD.x + 2 - TOP.x, dz = SD.z - TOP.z, l = hyp(dx, dz), ux = dx / l, uz = dz / l; P.x = TOP.x + ux * 1.5; P.z = TOP.z + uz * 1.5; P.yaw = Math.atan2(dx, dz); G.setCut(P.x - ux * 5.4 + uz * 2, y + 3.4, P.z - uz * 5.4 - ux * 2, SD.x + 2, 5, SD.z, true); await say(L(T.good.oka).slice(0, 4)); note = 1; wave = 1; await say(L(T.good.oka).slice(4)); await fast(700); wave = 0; }
  // 確かめる
  const learn = (k, pose) => G.act(async () => { const S = G.S.map2; pose?.(); sfx('knock'); await say(T.see[k]); S.seen.push(k); word(k); });
  function word(k) { const w = Object.values(WORDS).flat().find(w => w.need === k); sfx('good'); toast(`言葉がふえた「${F(w.ok)}」`); }
  const poseAt = (x, z, cx, cz, k = 1) => () => { const y = W.height(x, z); G.setCut(cx, y + 2.7 * k, cz, x, y + (G.tall ? 1.5 : .95) * k, z, true); };

  // ---- 場面 ----
  const winCam = (snap = true) => { const y = 4.1; G.setCut(SD.x + (G.tall ? 7.4 : 5.6), y + .9, SD.z + 1.5, SD.x + 1.5, y - (G.tall ? .5 : .25), SD.z, snap); }, wideCam = () => G.setCut(G.tall ? 7 : 5.4, 4.2, G.tall ? 15 : 14, G.tall ? -4 : -5, G.tall ? 2.6 : 3, 8, true);
  async function arrival() {
    G.S.tips.kasane = 1; P.x = .3; P.z = 47.6; P.y = 0; P.yaw = Math.PI; at('lira', 1.8, 47.2, Math.PI); G.setCut(G.tall ? 2.6 : 3.4, 4.6, G.tall ? 57 : 55, 0, 2.6, 36, true); await banner('第四部　歩かない地図', '第二章　たぶんの絵師', 3200); await say(T.arrive.slice(0, 2)); G.lookAtNpc(npc.lira); await say(T.arrive.slice(2)); G.cutTo(null); place(); toast('通りで、町の人に話を聞こう');
  }
  const start = async () => { const S = G.S; await say(T.call.slice(0, 3)); S.map2 = fresh(); await say(T.call.slice(3)); await G.travel('kasane', .3, 47.6, Math.PI); await arrival(); };
  const windowTalk = () => G.act(async () => {
    const S = G.S.map2, s = S.step; P.x = -2.4; P.z = SD.z; P.y = floor(P.x, P.z); P.yaw = -Math.PI / 2;
    if (s === 'town') { toast('まず、通りで町の人に話を聞こう'); wideCam(); await fast(900); return; }
    if (s === 'window') { at('lira', -1.4, 6, -.5); wideCam(); await fast(300); winCam(false); await say(T.window); winCam(); await say(T.window2.slice(0, 2)); G.lookAtNpc(npc.lira); await say(T.window2.slice(2, 3)); winCam(); await say(T.window2.slice(3)); await say(T.window3); wideCam(); await say(T.window4); S.step = 'walk'; sfx('level'); await banner('凧の糸電話', '見たものを、言葉で伝える', 2400); place(); toast('家のわきから、尾根の切れ目をぬけて、町はずれへ'); return; }
    winCam(); await say(L(s === 'done' ? T.done.suzuri : T.suzuriWait));
  });
  const rule = () => G.act(async () => { G.S.map2.rule = 1; G.setCut(P.x - 3.4, P.y + 3, P.z + 7.4, 14, 1.6, -16, true); await say(T.rule); G.cutTo(null); toast('はぐれ杉に近づいて、確かめよう'); });
  const three = () => G.act(async () => { const S = G.S.map2; S.three = 1; P.x = FT.x + .4; P.z = FT.z + 1; P.yaw = 2.6; at('hayate', FT.x + 2.2, FT.z - 1.6, -1); at('kozo', FT.x + 3.4, FT.z + .5, -1.5); at('fuki', FT.x + 1.1, FT.z - 2.5, -.4); for (const k of ['hayate', 'kozo', 'fuki']) turnTo(k, P.x, P.z); const y = W.height(FT.x, FT.z); G.setCut(FT.x - (G.tall ? 5 : 3.6), y + 2.8, FT.z + (G.tall ? 4.6 : 3.4), FT.x + 1.9, y + (G.tall ? 1 : 1.2), FT.z - .9, true); await say(T.three); S.hd = 0; G.cutTo(null); toast('ふもとの印から、てっぺんまで。歩数をかぞえよう'); });
  async function news() {
    const S = G.S.map2, y = W.height(TOP.x, TOP.z); place(); P.x = TOP.x - .6; P.z = TOP.z + .6; P.yaw = Math.atan2(18, -21); glow.visible = true; W.dark.far = .3; G.setCut(TOP.x - 5, y + 3.4, TOP.z + 6.4, KASANE.glow.x - (G.tall ? 4 : 8), y + 2.6, KASANE.glow.z, true); sfx('echo'); await say(T.glow); G.setCut(TOP.x + 4, y + 2.4, TOP.z - 4, KASANE.glow.x, y + 3, KASANE.glow.z, false); await say(T.how[G.S.sato3?.map] || T.how.shiro); await say(T.how2); W.dark.far = 0;
    at('tsugumi', TOP.x - 2.4, TOP.z + 1, 1.2); P.yaw = -1.4; G.lookAtNpc(npc.tsugumi); G.snap(); await say(T.tsugumi); S.step = 'sato'; G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); await G.travel('eno', 0, 47, Math.PI); await enoIn();
  }
  async function enoIn() { P.x = 0; P.z = 46.4; P.yaw = Math.PI; at('tsugumi', 1.7, 46.8, Math.PI); G.setCut(G.tall ? 2 : 3.4, 5.4, G.tall ? 55 : 53.4, -1.4, G.tall ? 5.6 : 5, 20, true); await fast(400); await say(T.eno.slice(0, 5)); G.lookAtNpc(npc.tsugumi); await say(T.eno.slice(5)); place(); G.cutTo(null); toast('トビを探そう'); }
  const kid = () => G.act(async () => { const S = G.S.map2; S.kid = 1; at('tobi', .9, 23.2, 0); P.x = 0; P.z = 25.6; P.yaw = Math.PI; G.lookAtNpc(npc.tobi); G.snap(); await say(T.tobiSee.slice(0, 4)); const c = npc.tobi; await anim(1.7, k => { c.x = .9 - k * .9; c.z = 23.2 - k * 16.6; c.vy = c.yaw = Math.PI; c.h.walk(.03, 1); G.setCut(G.tall ? 2 : 3, 6, 30.4, 0, 2.6, 8, k < .02); }); await say(T.tobiSee.slice(4)); place(); G.cutTo(null); toast('ほんとうの里とちがう所を、三つ見つけよう'); });
  const look = k => G.act(async () => { const S = G.S.map2, q = CHIGAI[k], p = ENO[k], y = W.height(p.x, p.z), t = G.tall ? 1.4 : 1, C = { door: [1.4, 2.6, 8.8 * t, -1.2, 3, -.4], brook: [-5, 3.4 * t, G.tall ? 4.4 : 6, .4, .3, 0], muro: [1.2, 2.3, 6.2 * t, 0, 1.7, 0] }[k]; if (k === 'door') { P.x = p.x + .5; P.z = p.z + 2.6; P.yaw = -2.9; } if (k === 'brook') { P.x = p.x - 1.9; P.z = p.z + .4; P.yaw = 1.5; } if (k === 'muro') { P.x = p.x - .9; P.z = p.z + 2.2; P.yaw = 2.8; } G.setCut(p.x + C[0], y + C[1], p.z + C[2], p.x + C[3], y + C[4], p.z + C[5], true); if (k === 'muro') sfx('paper'); await say(q.look); S.chigai.push(k); sfx('good'); const n = 3 - S.chigai.length; if (n) toast(`里とちがう所　残り${n}`); else { G.setCut(0, 8, -6, 0, 4, -32, true); await say(T.allSeen); S.step = 'omo'; place(); toast('奥の、大きな家へ'); } });
  // 勝ったあと。途中で閉じても、ここから続く
  const front = snap => G.setCut(G.tall ? 1.5 : 3, 11, G.tall ? 29 : 38, 0, 4, 0, snap);
  const after = () => G.act(async () => {
    const S = G.S.map2; clearFx(); if (!S.keep) {
      emura.home.visible = false; at('tobi', .6, -27.4, .2); P.x = -.6; P.z = G.tall ? -25.7 : -24.6; P.y = floor(P.x, P.z); P.yaw = 2.7; G.lookAtNpc(npc.tobi); G.snap(); await say(T.won.slice(0, 5)); phoneAt = [3, 7.4, -33]; G.setCut(-3, 3.4, -18.4, 1, 4.4, -31, true); await say(T.won.slice(5, 9)); await say(T.won.slice(9)); front(true); await say(T.ask);
      const k = await ask(Object.entries(KEEP).map(([v, w]) => [v, w.name, w.note.replace('{n}', G.S.name)]), '絵の里を、どうする'); if (k === 'chiisaku') { G.lookAtNpc(npc.tobi); await say(T.keep[k].slice(0, 2)); front(true); } else { G.lookAtNpc(npc.tobi); await say(T.keep[k].slice(0, k === 'tobi' ? 3 : 2)); front(true); }
      sfx(k === 'chiisaku' ? 'echo' : 'paper'); if (k === 'chiisaku') { const c = npc.tobi, y = W.height(c.x, c.z) + .8; emura.word.visible = false; await anim(2.6, t => { const s = 1 - t * t * .985; emura.scale.setScalar(s); emura.position.set(c.x * (1 - s), y * (1 - s), c.z * (1 - s)); W.dark.dusk = 1 - t; }); emura.visible = false; } else { const sun0 = emura.sun.position.y; emura.word.visible = false; await anim(2.8, t => { fold.value.set(0, -30, t * 88); W.dark.dusk = 1 - t; emura.sun.position.y = sun0 - t * t * 46; }); emura.visible = false; }
      S.keep = k; sfx('settle'); await fast(500); little.visible = k === 'chiisaku'; G.lookAtNpc(npc.tobi); await say(T.keep[k].slice(k === 'tobi' ? 3 : 2)); G.S.hp = G.maxHp(); sfx('level'); await banner(KEEP[k].name, KEEP[k].gift, 3000);
    }
    W.dark.dusk = 0; phoneAt = null; at('tobi', .6, -24, .1); at('tsugumi', 0, -20.8, Math.PI); P.x = -2.4; P.z = -23.2; P.yaw = 1.2; turnTo('tobi', npc.tsugumi.x, npc.tsugumi.z); G.setCut(G.tall ? -4.2 : -3.4, W.height(0, -22) + 2.8, G.tall ? -13.6 : -17, G.tall ? -.9 : .2, W.height(0, -22) + 1, -22.8, true); await say(T.after); S.step = 'back'; await G.travel('kasane', -2.4, 8, -Math.PI / 2); await back();
  });
  async function back() {
    const S = G.S.map2; place(); P.x = -2.4; P.z = SD.z; P.yaw = -Math.PI / 2; at('lira', -1.4, 6, -.5); wideCam(); W.dark.dusk = .75; await say(T.back.slice(0, 1)); winCam(); await say(T.back.slice(1, 5)); G.lookAtNpc(npc.lira); await say(T.back.slice(5, 6)); winCam(); await say(T.back.slice(6)); at('lira', -4.4, 11.6, 2.6); at('harima', G.tall ? -.8 : .4, 6.2, -1.2); G.lookAtNpc(npc.harima); G.snap(); sfx('knock'); await say(T.back2); winCam(); await say(L(T.back3.slice(0, -1))); npc.harima.hide = npc.lira.hide = true; P.x = 3; P.z = 15.5; G.setCut(1.6, 4.6, G.tall ? 13 : 9.6, SD.x + 2.4, 1.2, SD.z - 1.8, false); await say(T.back3.slice(-1)); S.step = 'done'; W.dark.dusk = 0;
    const k = S.keep; await G.finish(T.epilogue[k], '千枚の地図は、もう町を出ている。夏祭りまで、あと十日。', '第四部 第二章 おわり', [['言葉で描いた所', '4/4'], ['てっぺんまで', `${S.k}歩`], ['言いなおした回数', `${S.vague}回`], ['里とちがう所', '3/3'], ['言いまちがい', `${S.miss}回`], ['絵の里', { kesu: '赤で消した', tobi: 'トビが消した', chiisaku: '小さな絵にした' }[k]], ['測量士レベル', G.S.lv]]); P.x = 1.5; P.z = 13; P.yaw = 0; G.view.yaw = Math.PI; G.placeAll();
  }

  // ---- 土地の出入り、人の置き場所 ----
  let phoneAt = null;
  function init() {
    if (inK() && !madeK) {
      madeK = true; const h = W.height, mat = W.paperize(new THREE.MeshLambertMaterial({ vertexColors: true })); studio = M12.makeStudio(); studio.position.set(SD.x, 0, SD.z); studio.rotation.y = SD.dir; setK.add(studio); suzuri = M.makeHuman(M.PEOPLE.suzuri); suzuri.group.position.set(0, studio.eye.y - .16, studio.eye.z); suzuri.armBusy = true; studio.add(suzuri.group); note = 0; phone ||= M12.makePhone(); setK.add(phone);
      const put = (o, id, y) => { const s = SP[id]; o.position.set(s.x, y ?? h(s.x, s.z) - .05, s.z); setK.add(o); return o; }; real = { ki: put(M12.makeSugi(mat), 'ki'), iwa: put(M12.makeBoulders(mat, RK.off), 'iwa') }; real.iwa.rotation.y = SP.iwa.dir; const s5 = M12.makeStones(mat, KASANE.stones, KASANE.water + .3); s5.position.x = KASANE.cross; setK.add(s5); real.ishi = s5; glow = M12.makeGlow(); glow.position.set(KASANE.glow.x, h(TOP.x, TOP.z) + .4, KASANE.glow.z); glow.rotation.y = Math.atan2(TOP.x - KASANE.glow.x, TOP.z - KASANE.glow.z); setK.add(glow); const mark = new THREE.Mesh(new THREE.DodecahedronGeometry(.4), new THREE.MeshLambertMaterial({ color: '#d5301f' })); mark.position.set(FT.x, h(FT.x, FT.z) + .1, FT.z); mark.scale.set(1.2, .5, 1); setK.add(mark); setK.mark = mark; const kago = setK.kago = M12.makeKago(); kago.position.set(SD.x + 3.6, h(SD.x + 3.6, SD.z - 3.4), SD.z - 3.4); kago.rotation.y = .7; setK.add(kago);
      paper = new THREE.Mesh(new THREE.BoxGeometry(.7, .95, .03), new THREE.MeshBasicMaterial({ color: '#fffdf4' })); paper.position.set(.5, 4.55, 2.5); paper.visible = false; studio.add(paper);
    }
    if (inE() && !madeE) { madeE = true; emura = M12.makeEmura(W.height); setE.add(emura); little = M12.makeLittle(); little.visible = false; npc.tobi.h.armR.add(little); little.position.set(0, -.52, .16); little.rotation.set(.9, 0, 0); little.scale.setScalar(1.25); }
  }
  let paper = null;
  function sync() {
    const S = st(), s = S.step; solids.length = 0; setK.visible = inK(); setE.visible = inE(); if (little) little.visible = S.keep === 'chiisaku' && past('after');
    if (inK()) {
      glow.visible = ['news', 'sato', 'omo', 'after'].includes(s); setK.mark.visible = did('ishi'); setK.kago.visible = past('back'); const w = cur(), v = w && S.wrong[w]; if (v) { if (pic?.key !== w) showPic(w, ...v); } else if (G.mode !== 'talk') showPic();
      for (const a of [-2, 0, 2]) for (const b of [-1.6, .4, 1.4]) solids.push({ x: SD.x + b, z: SD.z + a, r: 1.35 }); if (past('back')) solids.push({ x: SD.x + 3.6, z: SD.z - 3.4, r: 1 }); solids.push({ x: TR.x, z: TR.z, r: v && w === 'ki' && v[0] === 'big' ? 1.6 : .5 }); for (const k of [-1, 1]) { solids.push({ x: RK.x + RK.nx * RK.off * k, z: RK.z + RK.nz * RK.off * k, r: 1.95 }, { x: RK.x + RK.nx * 5.7 * k, z: RK.z + RK.nz * 5.7 * k, r: 1.2 }); } if (v && w === 'iwa' && pic?.block) solids.push({ x: RK.x, z: RK.z, r: 1.3 });
    }
    if (inE()) { emura.visible = !S.keep; emura.scale.setScalar(1); emura.position.set(0, 0, 0); emura.home.visible = !G.boss && !past('after'); if (!S.keep) for (const [x, z, r] of [[ENO.door.x - 1.6, ENO.door.z - .4, 1], [12.6, 17.6, .9], [-14.4, 18, .9], [-9.2, -10.6, .9], [ENO.muro.x, ENO.muro.z, .5], [-6.6, 4, .45], [-5.8, -5.2, .5], [5.4, 20, .45], [-7.4, 20.4, .45], [6.2, -9.6, .7]]) for (const k of r > .8 ? [-2.6, -1.3, 0, 1.3, 2.6] : [0]) solids.push({ x: x + k * (r > .8 ? .92 : 1), z: z + (x < 0 ? -k * .4 : k * .4) * (r > .8 ? 1 : 0), r }); }
  }
  const tint = () => { const S = st(); if (inK()) { W.setSurvey(4, 0, 34, 38.5, 0, true); ORDER12.forEach((k, i) => { if (did(k) && k !== 'oka') W.setSurvey(i, SP[k].x, SP[k].z, SP[k].s, 0, true); }); if (did('oka')) W.setSurvey(7, 0, -20, 130, 0, true); } if (inE()) { W.setSurvey(7, 0, 0, 150, 0, true); fold.value.set(0, 0, -20); } W.dark.dusk = inE() && !S.keep ? 1 : 0; };
  function enter() { if (!here()) return one.enter(); anims.length = 0; init(); pic && showPic(); sync(); tint(); phoneAt = null; wave = 0; if (emura) emura.word.visible = true; }
  function place(keepAway) {
    one.place(); for (const k of CAST) npc[k].hide = true; if (!here()) { setK.visible = setE.visible = false; W.dark.dusk = 0; if (omo) omo.group.visible = false; if (little) little.visible = false; return; } for (const k in npc) npc[k].hide = true; const S = st(), s = S.step; sync(); if (omo && !G.boss) omo.group.visible = false;
    if (inK()) {
      const hill = s === 'walk' && did('ishi'); at('nazuna', -4.5, 30.8, 1.3); at('harima', 5.2, 34.2, -1.5); at('lira', 3.4, 14.6, -2.3); if (hill) { at('hayate', FT.x + 2.2, FT.z - 1.6, -1); at('kozo', FT.x + 3.4, FT.z + .5, -1.5); at('fuki', FT.x + 1.1, FT.z - 2.5, -.4); } else { at('fuki', -3.4, 32.2, 1.6); at('kozo', 4.7, 26.6, -1.5); }
      if (s === 'done') { at('tobi', -1.2, 16.6, .3); at('tsugumi', .4, 17.4, -.3); at('hayate', -4.2, 39.4, 1.2); } if (['sato', 'omo'].includes(s)) at('tsugumi', .6, 14, .2);
    } else { at('tsugumi', 1.8, 44.4, Math.PI); if (S.kid && s === 'sato') at('tobi', 0, -29.6, 0); if (s === 'omo' && !G.boss) at('tobi', 0, -29.8, 0); }
  }
  const floor = (x, z, e) => { if (!inK()) return inE() ? W.groundY(x, z) : one.floor(x, z, e); const y = W.groundY(x, z); return Math.abs(x - KASANE.cross) < 1.2 && onStone(x, z) >= 0 ? Math.max(y, KASANE.water + .3 + wobY(x, z)) : y; };
  function move(e, nx, nz, r, hero) {
    if (!here()) return one.move(e, nx, nz, r, hero); const out = inK() ? kasaneOuter : enoOuter, now = Math.max(-.3, out(e.x, e.z)), S = st(), s = S.step, halt = t => { if (said <= 0) { said = 4; toast(t); } };
    const gate = (x, z) => { if (!hero) return inK() ? z > -5 : G.boss ? 0 : z < -13; if (inK()) { if (!past('walk')) return z < .5 && 'まず、スズリに会おう'; if (s !== 'walk') return 0; if (!did('ki')) return z < -13 && x < 6 && 'はぐれ杉のことを、先に伝えよう'; if (!did('iwa')) return z < -18 && x < -7.4 && '岩の門のことを、先に伝えよう'; if (!did('ishi')) return z < -44.4 && 'とび石の川のことを、先に伝えよう'; if (!S.three) return x > -2 && z < -44 && '先に、ふもとの人に話を聞こう'; return 0; } return s === 'sato' && z < -14.4 && (S.kid ? `ほんとうの里とちがう所を、あと${3 - S.chigai.length}つ見つけよう` : 'トビを探そう'); };
    const bad = (x, z) => { if (out(x, z) > now + 1e-4) return true; const g = gate(x, z); if (g && !gate(e.x, e.z)) { if (hero) halt(g); return true; } return false; };
    if (bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
    for (const l of [W.colliders, solids]) for (const c of l) { const dx = nx - c.x, dz = nz - c.z, R = c.r + r; if (dx * dx + dz * dz < R * R) { const d = hyp(dx, dz) || .01; nx = c.x + dx / d * R; nz = c.z + dz / d * R; } } if (bad(nx, nz)) { nx = e.x; nz = e.z; }
    if (hero) for (const k in npc) { const c = npc[k]; if (c.hide) continue; const dx = nx - c.x, dz = nz - c.z, d = hyp(dx, dz) || .01; if (d < .75) { nx = c.x + dx / d * .75; nz = c.z + dz / d * .75; } } e.x = nx; e.z = nz;
  }
  const rest = t => { if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast(t); sfx('ok'); } }, valley = async () => { await G.travel('valley', -4.6, 28.4, Math.PI); toast('谷へ戻った'); };
  const home = () => ['sato', 'omo'].includes(step()) ? ['eno', 0, 46] : past('after') || !past('walk') ? ['kasane', .3, 47] : ['kasane', 1.5, 15], goto = async () => { const [a, x, z] = home(); if (step() === 'after') await G.travel('eno', 0, -20, Math.PI); else await G.travel(a, x, z, Math.PI); };

  const over = {
    POWER, makeFoe, stepFoe, stepBoss, winBoss, endBoss, clearFx, floor, move, wade, place, enter, SP, KASANE, ENO, W12: WORDS, tell, look, speak, sync, get solids() { return here() ? solids : one.solids; }, get pic() { return pic; }, get step2() { return step(); }, get emura() { return emura; }, get omo() { return omo; }, get suzuri() { return suzuri; }, get kago() { return setK.kago; },
    calm: () => inK() ? step() !== 'walk' : inE() ? past('omo') : one.calm(), spawns: () => inK() ? step() === 'walk' ? SPAWN_K.filter(([, x, z]) => !ORDER12.some(k => did(k) && hyp(x - SP[k].x, z - SP[k].z) < SP[k].s + 1)) : [] : inE() ? step() === 'sato' ? SPAWN_E : [] : one.spawns(),
    respawn: b => inK() ? !did('ki') ? [10, 1] : !did('iwa') ? [10.4, -15] : !did('ishi') ? [-9, -27] : [-12, -45] : inE() ? b ? [0, -13] : [0, 45] : one.respawn(b),
    zones: () => [...one.zones(), ...falls.filter(o => o.on).map(o => ({ x: o.x, z: o.z, r: o.r, t: o.dur - o.t })), ...slips.filter(o => o.on).map(o => ({ x: o.x, z: o.z, r: 1.75, t: 1.15 - o.t })), ...shades.filter(o => o.on && !o.hit).map(o => ({ shade: true, t: o.wait - o.t, in: inShade({ ...o, wide: o.wide + 1.5 }) }))],
    update(dt) {
      one.update(dt); stepFx(dt); said = Math.max(0, said - dt); for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { anims.splice(anims.indexOf(a), 1); a.end?.(); } } if (!here()) return; const live = G.mode === 'play', S = st(), s = S.step, time = W.uniforms.uTime.value;
      if (inK()) {
        const lx = P.z - SD.z, a = Math.atan2(-(P.z - SD.z), P.x - SD.x); suzuri.walk(dt, 0); suzuri.group.rotation.y = hyp(P.x - SD.x, P.z - SD.z) < 16 ? clamp(a, -.9, .9) : -.5 + Math.sin(time * .3) * .1; suzuri.armR.rotation.x = -1.15 + Math.sin(time * 3.2) * .12; suzuri.armL.rotation.x = -.8; paper.visible = wave > 0; paper.position.x = .5 + Math.sin(time * 7) * .55; paper.rotation.z = Math.sin(time * 7) * -.3;
        const on = past('walk') && s !== 'done'; phone.visible = on; if (on) { const k = P.z > -3 && P.x < 9 ? new THREE.Vector3(1, 13, 5) : new THREE.Vector3(P.x * .8 - 1, P.y + 11.5, P.z * .86 + 2.4), c = phone.k ||= k.clone(); c.lerp(k, Math.min(1, dt * 1.6)); if (c.distanceTo(k) > 30) c.copy(k); studio.updateMatrixWorld(); const w = studio.tie.clone().applyMatrix4(studio.matrixWorld), h = new THREE.Vector3(P.x + Math.sin(P.yaw - 1.2) * .42, P.y + 1.05, P.z + Math.cos(P.yaw - 1.2) * .42); phone.set(w, c, h, time); }
      } else { const h = W.height(0, 40); if (emura.visible) emura.word.position.y = W.height(ENO.gate.x, ENO.gate.z) + 5.03; }
      if (inE() && phoneAt) { if (!phone) { phone = M12.makePhone(); } if (phone.parent !== setE) setE.add(phone); phone.visible = true; phone.set(new THREE.Vector3(20, 30, 10), new THREE.Vector3(...phoneAt), new THREE.Vector3(P.x + .4, P.y + 1.05, P.z), time); } else if (inK() && phone.parent !== setK) setK.add(phone); else if (inE() && phone) phone.visible = false;
      if (!live || G.boss || !G.S.map2) return;
      if (inK()) {
        if (s === 'town' && !G.S.tips.kasane) return void G.act(arrival); if (s === 'news') return void G.act(news); if (s === 'back') return void G.act(back); if (s === 'after') return void G.act(goto);
        if (s !== 'walk') return; if (!S.rule && P.z < -7.4) return void rule(); const w = cur();
        if (w === 'ishi' && !S.seen.includes('kazu')) { const i = onStone(P.x, P.z); if (i >= 0 && !S.kazu.includes(i)) { S.kazu.push(i); sfx('pick'); toast(`とび石　${T.kazu[S.kazu.length - 1]}`); if (S.kazu.length === 5) { S.seen.push('kazu'); setTimeout(() => word('kazu'), ui.fast ? 1 : 900); } } }
        if (w === 'oka') { if (!S.three && hyp(P.x - FT.x, P.z - FT.z) < 4.6) return void three(); if (S.three && !S.seen.includes('hosu')) { const n0 = Math.floor(S.hd / .62 / 10); if (hyp(P.x - FT.x, P.z - FT.z) < 1.2) { if (S.hd > 12) toast('ふもとの印に戻った。はじめから、かぞえなおそう'); S.hd = 0; } else S.hd += hyp(P.mx, P.mz) * dt; const n = Math.floor(S.hd / .62 / 10); if (n > n0 && n > 0) toast(`${kan(n * 10)}歩`); if (hyp(P.x - TOP.x, P.z - TOP.z) < 3) { S.k = clamp(Math.round(S.hd / .62), 20, 199); S.seen.push('hosu'); word('hosu'); } } }
        return;
      }
      if (s === 'after') return void after(); if (s === 'sato' && !S.kid && P.z < 27) return void kid(); if (s === 'omo' && hyp(P.x - A.x, P.z - A.z) < 8.4) return void boss();
      if (s === 'sato' && S.kid && P.z < 25) { slipT -= dt; if (slipT <= 0) { slipT = 5.5 + Math.random() * 3; slip(P.x + P.mx * .5, P.z + P.mz * .5); sfx('warn'); if (!G.S.tips.slip) { G.S.tips.slip = 1; toast('絵の下で、土が動いた。赤い輪から離れよう'); } } }
    },
    near(add, D) {
      if (!here()) return one.near(add, D); if (G.boss) { if (G.boss.st === 'show') add(.1, 1, 'ちがう所を言う', speak); return; } const S = st(), s = S.step;
      for (const k in npc) if (!npc[k].hide) add(D(npc[k].x, npc[k].z), 2.2, '話す', () => G.talkTo(k));
      if (inK()) {
        add(D(-3.4, SD.z), 2.6, '窓に声をかける', windowTalk); if (s !== 'walk') return; const id = cur(), p = SP[id], d = D(p.x, p.z), seen = k => S.seen.includes(k);
        if (id === 'ki') { if (!seen('se') && d < 2.6) add(.3, 1, 'ポルで背をくらべる', () => learn('se', poseAt(p.x, p.z, p.x - (G.tall ? 11 : 8.4), p.z + 2.4, 1.35))); if (!seen('katamuki') && d > 2.6 && d < 8.4 && Math.abs(P.x - p.x) > Math.abs(P.z - p.z) * 1.4) add(.6, 1, 'かたむきを見る', () => learn('katamuki', poseAt(p.x, p.z, p.x - (G.tall ? 12 : 9.4), p.z, 1.35))); }
        if (id === 'iwa') { if (!seen('haba') && d < 1.2) add(.2, 1, 'ポルを横にわたす', () => learn('haba', () => { P.x = p.x; P.z = p.z; P.yaw = p.dir; G.setCut(p.x + 5.4, W.height(p.x, p.z) + 3.4, p.z + 3.6, p.x, W.height(p.x, p.z) + .9, p.z, true); })); if (!seen('takasa') && [-1, 1].some(k => D(p.x + RK.nx * RK.off * k, p.z + RK.nz * RK.off * k) < 2.9) && (d > 1.2 || seen('haba'))) add(.5, 1, 'ポルで背をくらべる', () => learn('takasa', () => G.setCut(P.x + 5, P.y + 2.4, P.z + 3.4, (P.x + p.x) / 2, P.y + 1, (P.z + p.z) / 2, true))); }
        if (id === 'ishi' && !seen('fukasa') && wet(P.x, P.z) && onStone(P.x, P.z) < 0) add(.4, 1, 'ポルで深さを測る', () => learn('fukasa', () => G.setCut(P.x + 3.8, P.y + 2.6, P.z + 3.4, P.x, P.y + .8, P.z, true)));
        if (id === 'oka' && !seen('nagame') && S.three && d < 4) add(.4, 1, 'ながめる', () => learn('nagame', () => { const y = W.height(p.x, p.z), dx = SD.x - p.x, dz = SD.z - p.z, l = hyp(dx, dz); P.yaw = Math.atan2(dx, dz); W.dark.far = .2; G.setCut(P.x - dx / l * 4.6 + 1.8, y + 3.6, P.z - dz / l * 4.6, SD.x, 0, SD.z, true); }).then(() => { W.dark.far = 0; }));
        if (d < p.r && (id !== 'oka' || S.three)) add(3, 4, '糸電話で伝える', () => tell(id)); return;
      }
      if (s === 'sato' && S.kid) for (const k of PARTS) if (!S.chigai.includes(k)) add(D(ENO[k].x, ENO[k].z), k === 'door' ? 4 : 3, CHIGAI[k].act, () => look(k));
    },
    async talk(k) {
      if (!here()) {
        const S1 = G.S.map1, S = G.S.map2; if (k !== 'lira' || G.S.stage < 18 || S1?.step !== 'done' || (W.area !== 'valley' && W.area !== 'toge')) return one.talk(k); const top = W.area === 'toge'; if (top) await say(T11.lira9[S1.sign] || []); const r = await ask([['kasane', S ? 'かさねの町へ行く' : T.go[0]], ...(top ? [['stay', 'もう少し、峠にいる'], ['back', '谷へ戻る']] : [['go', T.go[1]], ['song', T.go[2]], ['no', T.go[3]]])]);
        if (r === 'kasane') { if (S) await goto(); else await start(); } if (r === 'go') await G.travel('toge', -4, -27, Math.PI); if (r === 'back') await valley(); return r !== 'song';
      }
      const S = G.S.map2 || fresh(), s = S.step, done = s === 'done', D = T.done;
      if (k === 'nazuna') { if (s === 'town') { await say(T.nazuna); await say(T.nazuna2); S.step = 'window'; toast('通りの奥の、スズリの家へ'); } else await say(done || S.done.length > 1 ? T.nazuna3 : T.nazuna2); }
      else if (k === 'fuki') await say(T.fuki); else if (k === 'harima') { await say(done ? T.harima9 : S.hari ? T.harima2 : T.harima); S.hari = 1; } else if (k === 'kozo') await say(done ? D.kozo : T.kozo); else if (k === 'hayate') await say(L(done ? D.hayate : T.three.slice(1, 2)));
      else if (k === 'tobi') await say(D.tobi[S.keep] || T.meet.slice(1, 2));
      else if (k === 'tsugumi') { if (inE()) { await say(S.kid ? S.chigai.length < 3 ? T.tsugumiHint : T.tsugumiNow : T.tsugumiNow); rest('ツグミのむすびで、体力が戻った'); if (await ask([['stay', '里へもどる'], ['town', 'いったん、かさねの町へ']]) === 'town') await G.travel('kasane', 1.5, 16.5, Math.PI); } else if (done) await say(D.tsugumi); else if (await ask([['go', '絵の里へ行く'], ['no', 'またにする']]) === 'go') await G.travel('eno', 0, 46, Math.PI); }
      else if (k === 'lira') { await say(done ? D.lira.all : T.lira); rest('お茶とむすびで、体力が戻った'); if (await ask(T.stay.map((t, i) => [i ? 'back' : 'stay', t])) === 'back') await valley(); }
      return true;
    },
    goal() {
      if (G.boss && G.boss.kind !== 'omo') return one.goal(); const S = G.S.map2, S1 = G.S.map1; if (!here()) { if (S1?.step !== 'done') return one.goal(); if (S?.step === 'done') return null; const t = S ? 'リラと、かさねの町へ' : '第二章　リラと話す'; return W.area === 'valley' || W.area === 'toge' ? [t, npc.lira.x, npc.lira.z] : ['谷でリラと話し、かさねの町へ', null]; }
      const s = step(), b = G.boss; if (b) return [b.st === 'open' ? 'いまのうちに打つ' : b.st === 'show' ? 'ちがう所を言う' : b.st === 'rest' ? '打って、ゆらがせる' : 'オモカゲの動きを見る', b.x, b.z]; if (!S) return ['かさねの町', null];
      if (s === 'town') return ['ナズナに、地図の話を聞く', npc.nazuna.x, npc.nazuna.z]; if (s === 'window') return ['スズリの窓に、声をかける', -3.4, SD.z];
      if (s === 'walk') { const id = cur(), p = SP[id], W0 = WORDS[id], n = W0.filter(w => S.seen.includes(w.need)).length; if (P.z > 1) return ['尾根の切れ目をぬけて、町はずれへ', 10, -3]; if (id === 'oka' && !S.three) return ['丘のふもとへ', FT.x, FT.z]; if (id === 'oka' && !S.seen.includes('hosu')) return ['歩数をかぞえて、てっぺんへ', p.x, p.z]; const r = W0.find(w => !S.seen.includes(w.need)); return [n < 2 ? `${SPOT12[id]}　${{ se: '背をくらべる', katamuki: 'かたむきを見る', takasa: '岩と背をくらべる', haba: 'あいだを測る', kazu: 'とび石を数える', fukasa: '深さを測る', nagame: 'ながめる' }[r.need]}` : `${SPOT12[id]}　糸電話で伝える`, p.x, p.z]; }
      if (s === 'sato' || s === 'omo') { if (inK()) return ['ツグミと、絵の里へ', npc.tsugumi.x, npc.tsugumi.z]; if (!S.kid) return ['トビを探す', 0, 22]; if (s === 'omo') return ['奥の、大きな家へ', 0, -29]; const l = PARTS.filter(k => !S.chigai.includes(k)).sort((a, c) => hyp(P.x - ENO[a].x, P.z - ENO[a].z) - hyp(P.x - ENO[c].x, P.z - ENO[c].z)); return [`ほんとうの里とちがう所を探す(${S.chigai.length}/3)`, ENO[l[0]].x, ENO[l[0]].z]; }
      return ['第四部 第二章 おわり。自由に歩ける', null];
    },
    pins: () => inK() ? [{ x: SD.x, z: SD.z, name: 'スズリの家', done: true }, ...(past('walk') ? ORDER12.filter((k, i) => i <= st().done.length).map(k => ({ x: SP[k].x, z: SP[k].z, name: SPOT12[k], done: did(k) })) : [])] : inE() ? PARTS.map(k => ({ x: ENO[k].x, z: ENO[k].z, name: st().chigai.includes(k) ? CHIGAI[k].name : '？', done: st().chigai.includes(k) })) : one.pins(),
    notes: () => { const S = G.S.map2, l = one.notes(); if (!S) return l; const o = [['スズリに伝えた言葉', ORDER12.map(k => [SPOT12[k], did(k) ? WORDS[k].map(w => F(w.ok)).join('。') : k === cur() ? WORDS[k].filter(w => S.seen.includes(w.need)).map(w => F(w.ok)).join('。') || 'まだ確かめていない' : '？'])]]; if (past('sato')) o.unshift(['ほんとうの里', PARTS.map(k => [CHIGAI[k].name, S.chigai.includes(k) ? { door: 'トビが背のびして、戸のさんに手が届いた', brook: 'いつも、しゃべっていた', muro: '絵は笑っている。知っている人に聞くこと' }[k] : '？'])]); return [...o, ...l]; },
  };
  return new Proxy(one, { get: (t, k) => k in over ? over[k] : t[k], set: (t, k, v) => { if (k in over) over[k] = v; else t[k] = v; return true; } });
}
