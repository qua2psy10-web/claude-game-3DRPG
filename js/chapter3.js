// 第三章の進行。main.js から道具一式 G を受け取って動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M3 from './models3.js';
import { N, town } from './town.js';
import { Q3, PROMISE, BRANDS, POSTS } from './story3.js';
import { BRIDGES } from './story.js';
import { SHARE } from './story2.js';
import { U } from './upper.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait, startTug } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const WEST = { x: -49.5, z: 25.3 }, A = N.arena, C = N.kaname, OBJ = { x: .5, z: 20 }, SIDE = 2.1;
export const SPAWN3 = [['q', 41, 17], ['q', 26, 33], ['r', 36, 47], ['q', -17, 26], ['r', -25, 21], ['q', -38, 22], ['q', 15, -7], ['r', 32, -5], ['q', -20, -15], ['r', -37, -17], ['q', -25, -37], ['q', -6, -25], ['r', 25, -27]];
export const PLEDGE = PROMISE;

export function chapter3(G) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), solids = [];
  const set = new THREE.Group(); scene.add(set); set.visible = false;
  const posts = [], brands = [], pegs = []; let foot = null, obj = null, yosu = null;
  const wood = k => N.sites[k].posts.map((p, i) => [p[2], k + i]).filter(([t]) => t === 'wood').map(([, id]) => id);
  const cleared = k => wood(k).every(id => G.S.pulled.includes(id)), nDone = () => 'abc'.split('').filter(cleared).length;
  const init = () => {   // はじめて町に入ったとき一度だけ
    if (posts.length) return;
    for (const k in N.sites) N.sites[k].posts.forEach(([x, z, kind], i) => { const s = N.sites[k], g = M3.makePost(kind), o = { id: k + i, k, i, kind, x: s.x + x, z: s.z + z, g }; g.position.set(o.x, W.height(o.x, o.z), o.z); g.rotation.y = i * .7; posts.push(o); set.add(g); });
    N.brands.forEach(([x, z], i) => { const g = M3.makeBrand(); g.position.set(x, W.height(x, z), z); g.rotation.y = i * 1.3; brands.push({ i, x, z, g }); set.add(g); });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const g = M3.makePost('wood'), x = A.x + a * 6.2, z = A.z + b * 6.2; g.position.set(x, W.height(x, z), z); g.scale.setScalar(1.15); g.visible = false; pegs.push({ x, z, g, on: false, up: 0 }); set.add(g); }
  };
  const footing = () => { solids.length = 0; for (const o of posts) if (o.kind === 'stone' || !G.S.pulled.includes(o.id)) solids.push({ x: o.x, z: o.z, r: .32 }); if (obj) solids.push({ ...OBJ, r: 1.35 }); };

  // ---- 赤い線と、閉じる縄 ----
  const flat = (geo, c, o) => { const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; };
  const frame = () => { const s = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => new THREE.Vector2(...p))); s.holes.push(new THREE.Path([[-.93, -.93], [-.93, .93], [.93, .93], [.93, -.93]].map(p => new THREE.Vector2(...p)))); return new THREE.ShapeGeometry(s); };
  const lines = [...Array(6)].map(() => ({ on: false, m: flat(new THREE.PlaneGeometry(1, 1), '#e0341f', .4) })), nets = [...Array(5)].map(() => ({ on: false, fill: flat(new THREE.PlaneGeometry(2, 2), '#e0341f', .3), rope: flat(frame(), '#d9bf84', 1) }));
  function line(axis, at, t = 1.05, dmg = 13) { const o = lines.find(l => !l.on); if (!o) return; Object.assign(o, { on: true, axis, at, t, dmg, hit: false }); o.m.visible = true; o.m.material.color.set('#e0341f'); o.m.position.set(axis === 'x' ? at : A.x, .15, axis === 'x' ? A.z : at); }
  function net(x, z, t = 1.25, dmg = 12) { const o = nets.find(l => !l.on); if (!o) return; const y = G.floorY(x, z) + .16; Object.assign(o, { on: true, x, z, t, max: t, dmg }); o.fill.position.set(x, y, z); o.rope.position.set(x, y + .3, z); o.fill.scale.setScalar(SIDE); o.fill.visible = o.rope.visible = true; }
  const inLine = (o, m = 0) => Math.abs((o.axis === 'x' ? P.x : P.z) - o.at) < .85 + m, inNet = (o, m = 0) => Math.max(Math.abs(P.x - o.x), Math.abs(P.z - o.z)) < SIDE + m;
  function stepFx(dt) {
    for (const o of lines) if (o.on) {
      o.t -= dt; if (o.t <= 0 && !o.hit) { o.hit = true; sfx('slam'); G.shake(.2); o.m.material.color.set('#fffbe8'); if (inLine(o)) G.hurtHero(o.dmg, o.axis === 'x' ? o.at : P.x, o.axis === 'x' ? P.z : o.at); }
      const w = o.hit ? 1.7 * clamp(1 + o.t / .25, 0, 1) : 1.7; o.m.material.opacity = o.hit ? .9 : .3 + .25 * (1 - o.t); o.m.scale.set(o.axis === 'x' ? w : 24, 1, o.axis === 'x' ? 24 : w); if (o.t < -.25) { o.on = false; o.m.visible = false; }
    }
    for (const o of nets) if (o.on) { o.t -= dt; const k = clamp(o.t / o.max, 0, 1); o.rope.scale.setScalar(SIDE * (1 + k * .55)); o.fill.material.opacity = .18 + .35 * (1 - k); if (o.t <= 0) { o.on = false; o.fill.visible = o.rope.visible = false; sfx('build'); G.burst(o.x, o.rope.position.y, o.z, '#d9bf84', 10, 4, 3); if (inNet(o, -.1)) G.hurtHero(o.dmg, o.x, o.z); } }
  }
  function clearFx() { for (const o of lines) { o.on = false; o.m.visible = false; } for (const o of nets) { o.on = false; o.fill.visible = o.rope.visible = false; } }

  // ---- 町の敵 ----
  const POWER = { q: { hp: 62, exp: 22 }, r: { hp: 52, exp: 26 } };
  const makeFoe = kind => kind === 'q' ? M3.makeKui() : M3.makeNawa();
  function stepNawa(f, dt, d, active, safe) {
    let nx = f.x, nz = f.z, sx = 1, sy = 1; const a = Math.atan2(P.x - f.x, P.z - f.z), face = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = v => { nx += Math.sin(a) * v * dt; nz += Math.cos(a) * v * dt; };
    switch (f.st) {
      case 'idle': f.yaw += dt * .3; if (active && d < 13 && !safe) { f.st = 'chase'; f.t = .9; } break;
      case 'chase': face(6); if (!active || d > 20 || safe) { f.st = 'idle'; break; } go(d < 4 ? -2.6 : d > 7.5 ? 3 : 0); if (f.t <= 0 && d < 11) { f.st = 'wind'; f.t = .5; f.n = 2; sfx('warn'); } break;
      case 'wind': face(4); sy = .82; sx = 1.14; if (f.t <= 0) { net(P.x + P.mx * .3, P.z + P.mz * .3); if (--f.n > 0) f.t = .95; else { f.st = 'tired'; f.t = 2.4; } } break;
      case 'tired': sy = .86; sx = 1.08; if (f.t <= 0) { f.st = 'chase'; f.t = 1.2; } break;
      case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break;
      default: f.st = 'chase'; f.t = .5;
    }
    return [nx, nz, sx, sy];
  }

  // ---- ヨスミ: 四隅の杭を抜くまで、びくともしない ----
  const BHP = 1700;
  const setPegs = on => pegs.forEach(p => { p.on = false; p.up = 0; p.g.visible = on; p.g.body.position.y = 0; p.g.halo.visible = true; });
  function startBoss() {
    if (!yosu) { yosu = M3.makeYosumi(); scene.add(yosu.group); } yosu.group.visible = true; yosu.tint(0); setPegs(true); P.chan = null;
    G.boss = { kind: 'yosu', name: 'ヨスミ', armored: 'びくともしない', ax: A.x, az: A.z, R: 11.6, x: A.x, z: A.z, y: 0, yaw: 0, st: 'lock', t: 2, n: 0, max: BHP, hp: BHP, r: 2.2, hitT: 0, tint: 0 };
  }
  function stepBoss(b, dt) {
    const time = W.uniforms.uTime.value, live = G.mode === 'play', hard = b.hp < b.max * .55; b.hitT = Math.max(0, b.hitT - dt); let sx = 1, sy = 1, tilt = 0;
    if (live) {
      b.t -= dt;
      if (b.st === 'lock') { if (b.t <= 0) { b.n++; sfx('warn'); if (b.n % 2) { b.st = 'rule'; b.t = 1.3; const ax = b.n % 4 === 1 ? 'x' : 'z', at = ax === 'x' ? P.x : P.z; for (const o of hard ? [0, -4.6, 4.6] : [0, b.n % 3 ? 4.6 : -4.6]) line(ax, at + o); if (hard) line(ax === 'x' ? 'z' : 'x', ax === 'x' ? P.z : P.x, 1.5); } else { b.st = 'fence'; b.t = .1; b.k = hard ? 3 : 2; } } }
      else if (b.st === 'rule') { sy = .95; if (b.t <= 0) { b.st = 'lock'; b.t = hard ? 1.2 : 1.7; } }
      else if (b.st === 'fence') { sy = 1.05; if (b.t <= 0) { net(P.x + P.mx * .3, P.z + P.mz * .3, 1.15, 13); if (--b.k > 0) b.t = .85; else { b.st = 'lock'; b.t = hard ? 1.7 : 2.2; } } }
      else if (b.st === 'open') { tilt = Math.sin(time * 5) * .07; sy = .95 + Math.sin(time * 7) * .05; sx = 1.04 - Math.sin(time * 7) * .04; if (b.t <= 0) { b.st = 'lock'; b.t = 1.6; setPegs(true); sfx('slam'); G.shake(.4); toast('杭が打ち直された。もう一度、四隅を抜く'); if (!b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('q', A.x + s * 8, A.z + 7); f.st = 'chase'; f.minion = true; } } } }
      const dx = P.x - b.x, dz = P.z - b.z, m = Math.max(Math.abs(dx), Math.abs(dz)); if (m < 2.55) { if (Math.abs(dx) > Math.abs(dz)) P.x = b.x + Math.sign(dx) * 2.55; else P.z = b.z + Math.sign(dz || 1) * 2.55; }
    }
    b.tint += ((b.st === 'open' ? 1 : pegs.filter(p => p.on).length * .16) - b.tint) * Math.min(1, dt * 4); yosu.tint(b.tint); yosu.core.visible = b.st === 'open'; yosu.core.rotation.y = time * 4; b.y = G.floorY(b.x, b.z); const k = b.hitT > 0 ? 1.04 : 1; yosu.group.position.set(b.x, b.y, b.z); yosu.group.rotation.set(0, 0, tilt); yosu.group.scale.set(sx * k, sy, sx * k);
    pegs.forEach((p, i) => { p.g.halo.scale.setScalar(1.3 + Math.sin(time * 4 + i) * .08); if (p.on) { p.up += dt * 7; p.g.body.position.y = p.up; if (p.up > 5) p.g.visible = false; } });
    if (P.chan && live) { P.chan.t += dt / .85; const p = P.chan.p; p.g.body.rotation.z = Math.sin(time * 24) * .08; if (hyp(P.x - p.x, P.z - p.z) > 2.3) { P.chan = null; toast('杭から離れた'); } else if (P.chan.t >= 1) { P.chan = null; p.on = true; p.g.halo.visible = false; sfx('good'); G.burst(p.x, .5, p.z, '#d3b283', 14, 3, 5); const n = pegs.filter(o => o.on).length; if (n === 4) { b.st = 'open'; b.t = 11; clearFx(); sfx('settle'); toast('四隅がゆるんだ。いまのうちに打て'); } else toast(`杭を抜いた(${n}/4)`); } }
  }
  function endBoss() { clearFx(); P.chan = null; pegs.forEach(p => p.g.visible = false); if (yosu) yosu.group.visible = false; }
  const at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; };
  function meet() {
    return G.act(async () => {
      const S = G.S; at('kaname', A.x + 2.4, A.z + 12.6, 0); at('crow', A.x - 2, A.z + 11.4, Math.PI); P.x = A.x; P.z = A.z + 10.6; P.yaw = .4;
      if (!S.tips.yosu) { G.lookAtNpc(npc.kaname); await say(Q3.meet.slice(0, -1)); S.tips.yosu = 1; } npc.kaname.hide = true; startBoss(); P.yaw = Math.PI; sfx('slam'); G.shake(.5); G.burst(A.x, 1, A.z, '#8fb4e0', 40, 8, 6); G.setCut(A.x + 6, 7.6, A.z + 17, A.x, 3.2, A.z, true);
      await say([...Q3.meet.slice(-1), ...Q3.boss]); S.hp = G.maxHp(); S.food = Math.max(S.food, 3); audio.battle = true; G.boss.t = 1.6; G.bossBar(true); await banner('町の主 ヨスミ', '四隅の杭を抜くと、固まりがゆるむ', 1900);
    });
  }
  function winBoss() {
    const b = G.boss, S = G.S; G.burst(b.x, 3, b.z, '#bcd6f5', 60, 9, 9); G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); S.stage = 17; sfx('settle');
    return G.act(async () => { await fast(500); G.survey(5, 0, 0, 135); W.place().thin(1); G.setCut(A.x - 16, 17, A.z + 24, 8, 0, 0, true); await fast(4600); at('kaname', A.x + 1.6, A.z + 9, .3); at('yone', A.x + 3.2, A.z + 9.8, -.2); P.x = A.x; P.z = A.z + 11; G.lookAtNpc(npc.kaname); await say(Q3.won); G.gain(160); await fade(true); G.placeAll(); await fade(false); toast('町の真ん中で、カナメと話そう'); });
  }

  // ---- 杭を抜く ----
  function handle(o) {
    const S = G.S, s = N.sites[o.k];
    return G.act(async () => {
      const y = W.height(o.x, o.z), dx = P.x - o.x, dz = P.z - o.z, l = hyp(dx, dz) || 1; P.x = o.x + dx / l * 1.15; P.z = o.z + dz / l * 1.15; P.yaw = Math.atan2(-dx, -dz); const a = Math.atan2(dx, dz) + .9; const eye = ly => G.setCut(o.x + Math.sin(a) * 4.4, y + 2.5, o.z + Math.cos(a) * 4.4, o.x, y + ly, o.z), ca = a - 2.3; eye(.85); npc.crow.x = o.x + Math.sin(ca) * 2.6; npc.crow.z = o.z + Math.cos(ca) * 2.6;
      if (!S.tips.refuse) { S.tips.refuse = 1; await say(Q3.refuse); }
      await say([['me', POSTS[o.k][o.i]]]); if (await ask([['pull', '抜く'], ['keep', '残す']], 'この杭をどうする') === 'keep') return;
      if (o.kind === 'stone') { S.slips++; sfx('slam'); G.shake(.5); G.burst(o.x, y + .4, o.z, '#8f8b82', 18, 4, 4); await say(Q3.stone); S.hp = Math.max(1, S.hp - 10); for (const q of [-1, 1]) { const f = G.addFoe('q', o.x + q * 5, o.z - 5); f.minion = true; f.st = 'chase'; f.t = 1.2; } return; }
      eye(-.55); G.mode = 'survey'; const n = await startTug(s.name); G.mode = 'talk'; S.pulled.push(o.id); S.tugs += n; footing(); sfx('crit'); G.burst(o.x, y + .3, o.z, '#d3b283', 22, 4, 5); o.fly = .01; o.g.halo.visible = false; toast(n <= 3 ? `${n}回で抜けた。見事だ` : `${n}回で抜けた`); G.gain(n <= 3 ? 24 : 18); await fast(700);
      if (!cleared(o.k)) return;
      G.setCut(s.x + 11, W.height(s.x, s.z) + 13, s.z + 15, s.x, 0, s.z); G.survey('abc'.indexOf(o.k) + 2, s.x, s.z, 17); sfx('settle'); G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - s.x, f.z - s.z) < 16) G.settle(f, true); }); await banner(s.name, '石の標を残して、土がゆるんだ', 3000); G.gain(30);
      const c = nDone(); G.lookAtNpc(npc.crow); await say(c === 1 ? Q3.brand : c === 2 ? Q3.second : Q3.third); if (c === 3) { S.stage = 16; place(); }
    });
  }

  // ---- 境の決め方と、小さな橋 ----
  function putPromise(k) { if (obj) set.remove(obj); obj = M3.makePromise(k); obj.position.set(OBJ.x, W.height(OBJ.x, OBJ.z), OBJ.z); obj.rotation.y = .5; set.add(obj); footing(); }
  function putFoot() { if (!foot) { foot = M3.makeFoot(W.AREAS.town.canal); foot.position.set(N.foot, 0, N.canal); set.add(foot); } town.foot = true; }
  // 章をまたいで景色を見せる
  async function view(name, x, z, cut, title, sub) { await fade(true); P.x = x; P.z = z; if (W.area !== name) { await wait(30); G.enterArea(name); } G.setCut(...cut, true); await fade(false); await banner(title, sub, 3200); }
  async function council() {
    const S = G.S; G.setCut(C.x + 1.5, 4.2, C.z + 9.5, C.x, .8, C.z + .6); await say(Q3.council);
    const k = await ask(Object.entries(PROMISE).map(([v, p]) => [v, p.name, p.note]), '境をどうする'); await fade(true); S.promise = k; putPromise(k); G.setCut(OBJ.x - 3.2, 2.6, OBJ.z + 5.4, OBJ.x + .6, .7, OBJ.z, true); await fade(false); sfx('build'); await banner(PROMISE[k].name, PROMISE[k].note, 3000); G.lookAtNpc(npc.kaname); await say(Q3.after[k]); await say(Q3.build);
    await fade(true); putFoot(); foot.position.y = 5; P.x = N.foot + .4; P.z = N.canal + 6.4; P.yaw = Math.PI; gather(); G.setCut(N.foot - 4, 5, N.canal + 12, N.foot + .4, G.tall ? 1.8 : .6, N.canal, true); await fade(false);
    let t = 0; await new Promise(r => { foot.tick = dt => { t += dt; foot.position.y = 5 * (1 - clamp(t / 1.5, 0, 1)) ** 2; if (t > 1.5) { foot.tick = null; r(); } }; }); foot.position.y = 0; sfx('level'); G.burst(N.foot, .5, N.canal, '#e2d6b8', 20, 4, 3); await banner('杭の木の橋', '分けるための杭が、渡るための橋に戻った', 3200); await say(Q3.last.slice(0, 5)); S.stage = 18; audio.layers = 4;
    const cutEnd = S.ending === 'cut'; await view('valley', 0, 8, cutEnd ? [25, 13, -3, -2, -1, -20] : G.tall ? [8, 6.5, 13, -1, 2, -10] : [21, 3, -4, 0, -3, -11], '谷戸村と音無の里', cutEnd ? '灯りが、向こう岸へ届いている' : `${BRIDGES[S.bridge]?.name || '橋'}を、今日も誰かが渡る`);
    await view('upper', 11.5, 33, [U.share.x - 10, 6.5, U.share.z + 11, U.share.x, G.tall ? .8 : -1, U.share.z], '堰の村', `${SHARE[S.share]?.name || '分けた水'}が、田を満たしている`);
    await view('town', N.foot + .4, N.canal + 6.4, [N.foot - 4.5, 5.5, N.canal + 12.5, N.foot + 1.5, G.tall ? 2.2 : 1, N.canal], '千杭', '草が、好きなほうへ伸びていく'); await say(Q3.last.slice(5));
    await G.finish(Q3.epilogue[k], `${Q3.recap(S.ending, SHARE[S.share]?.name || '話し合い', BRIDGES[S.bridge]?.name || '橋')}境は「${PROMISE[k].name}」に決めた。`, '第三章 おわり　― 完 ―', G.record()); P.x = N.foot + .4; P.z = N.canal + 6; G.placeAll();
  }
  const gather = () => { at('kaname', N.foot - 2.2, N.canal + 6.6, 2.6); at('crow', N.foot + 2.4, N.canal + 6.8, -2.6); at('tome', N.foot - 3.6, N.canal + 5.6, 2.2); at('seki', N.foot + 3.8, N.canal + 6, -2.2); at('yone', N.foot - 1, N.canal + 8.2, Math.PI); at('koma', N.foot + 1.6, N.canal + 8.6, Math.PI); };

  // ---- 人の置き場所 ----
  function place() {
    const S = G.S, here = W.area === 'town'; set.visible = here; for (const n of ['kaname', 'yone', 'koma']) npc[n].hide = !here; if (!G.boss) endBoss(); if (!here) return;
    for (const n of ['tome', 'lira', 'gen', 'sou', 'seki', 'mio']) npc[n].hide = true; at('kaname', C.x, C.z, .1); at('yone', C.x + 2.9, C.z - 1.2, -.7); at('koma', 20, 26.6, 2.4);
    if (S.stage === 16) at('kaname', A.x + 2.6, A.z + 13.4, .2);
    if (S.stage === 17) { at('tome', C.x - 2.4, C.z + 1.4, .9); at('seki', C.x + 2.6, C.z + 1.5, -1); at('koma', C.x - 1.9, C.z - 1, .5); }
    if (S.stage >= 18) { at('koma', N.foot + 3.4, N.canal + 7.2, -1); at('crow', C.x - 9, C.z - 3.5, .6); at('tome', C.x - 2.6, C.z + 3.8, 1.2); }
    if (G.ally.on) at('crow', P.x + 1.4, P.z + 1, 0);
  }
  function enterTown() {
    init(); const S = G.S; posts.forEach(o => { const gone = S.pulled.includes(o.id); o.fly = 0; o.g.visible = !gone; o.g.body.position.y = 0; o.g.body.rotation.z = 0; }); if (S.promise && !obj) putPromise(S.promise); if (S.stage >= 18) putFoot(); footing(); W.place().thin(S.stage >= 17);
    W.setSurvey(0, N.gate.x, N.gate.z, 7, 0, true); W.setSurvey(1, C.x, C.z + 2, 11, 0, true); 'abc'.split('').forEach((k, i) => { if (cleared(k)) W.setSurvey(2 + i, N.sites[k].x, N.sites[k].z, 17, 0, true); }); if (S.stage >= 17) W.setSurvey(5, 0, 0, 135, 0, true);
  }

  return {
    solids, POWER, makeFoe, stepNawa, stepBoss, winBoss, endBoss, clearFx, place, enterTown, posts, pegs, meet,
    update(dt) {
      stepFx(dt); foot?.tick?.(dt); if (W.area !== 'town') return; const S = G.S, time = W.uniforms.uTime.value;
      for (const o of posts) { o.g.halo.visible = S.stage === 15 && !cleared(o.k) && !o.fly; if (o.fly) { o.fly += dt; o.g.body.position.y = o.fly * 7; o.g.body.rotation.z = o.fly * 1.5; if (o.fly > .8) { o.fly = 0; o.g.visible = false; } } else o.g.halo.scale.setScalar(1 + Math.sin(time * 3 + o.i) * .07); }
      if (G.mode === 'play' && S.stage === 16 && !G.boss && hyp(P.x - A.x, P.z - A.z) < 11.5) meet();
    },
    goal() {
      const S = G.S, D = p => hyp(P.x - p.x, P.z - p.z);
      if (S.stage === 12) return ['第三章　クロウと話す', npc.crow.x, npc.crow.z];
      if (S.stage >= 18) return ['全三章 おわり。自由に歩ける', null];
      if (W.area === 'upper') return ['谷へ戻る', U.gate.x, U.gate.z + 1.6];
      if (W.area === 'valley') return ['見晴らし丘の先から川下へ', WEST.x, WEST.z];
      if (S.stage <= 14) return ['測量頭のカナメと話す', npc.kaname.x, npc.kaname.z];
      if (S.stage === 15) { const l = Object.keys(N.sites).filter(k => !cleared(k)).sort((a, b) => D(N.sites[a]) - D(N.sites[b])), s = N.sites[l[0]]; return [`${s.name}の木の杭を抜く(残り${l.length})`, s.x, s.z]; }
      if (S.stage === 16) { if (!G.boss) return ['水路の北の四つ辻へ', A.x, A.z + 9]; const p = pegs.filter(o => !o.on).sort((a, b) => D(a) - D(b))[0]; return G.boss.st === 'open' || !p ? ['ヨスミを打つ', G.boss.x, G.boss.z] : ['四隅の杭を抜く', p.x, p.z]; }
      return ['カナメと話す', npc.kaname.x, npc.kaname.z];
    },
    near(add, D) {
      const S = G.S; if (G.boss) { if (G.boss.kind === 'yosu' && G.boss.st !== 'open') for (const p of pegs) if (!p.on) add(D(p.x, p.z), 2, P.chan ? '抜いている…' : '杭を抜く', () => { if (!P.chan) { P.chan = { p, t: 0, stop: '手を止められた' }; sfx('tick'); } }); return; }
      if (W.area === 'valley') { if (S.stage >= 13) add(D(WEST.x, WEST.z), 3, '川下へ下りる', () => G.act(async () => { const first = S.stage === 13; if (first) S.stage = 14; await G.travel('town', N.gate.x - 1, N.gate.z, -Math.PI / 2); if (first) await say(Q3.arrive); })); return; }
      if (W.area !== 'town') return; add(D(N.gate.x + 1.8, N.gate.z), 1.9, '谷へ戻る', () => G.act(() => G.travel('valley', WEST.x + 3, WEST.z + 1.5, 1.2)));
      if (S.stage === 15) for (const o of posts) if (!S.pulled.includes(o.id) && !cleared(o.k)) add(D(o.x, o.z), 1.9, '杭を調べる', () => handle(o));
      for (const b of brands) if (!S.brands.includes(b.i)) add(D(b.x, b.z), 1.9, '杭の裏を見る', () => G.act(async () => { S.brands.push(b.i); await say([['me', BRANDS[b.i]]]); G.gain(20); if (S.brands.length === 5) { toast('五つの橋の刻印がそろった。経験を多く得た'); G.gain(80); } else toast(`橋の刻印 ${S.brands.length}/5`); }));
    },
    async talk(k) {   // 第三章での会話。扱わない相手なら false
      const S = G.S, st = S.stage;
      if (k === 'crow') { if (st === 12) { await say(Q3.crow); S.stage = 13; G.placeAll(); toast('クロウが仲間になった'); } else await say(Q3.crow9); return true; }
      if (W.area !== 'town') return false;
      if (k === 'kaname') { if (st <= 14) { await say(Q3.kaname0); S.stage = 15; toast('三か所で、木の杭だけを抜こう'); } else if (st === 15) await say(Q3.kaname1); else if (st === 16) { setTimeout(meet, 0); } else if (st === 17) await council(); else await say(Q3.kaname9[S.promise]); return true; }
      if (k === 'yone') { await say(st >= 17 ? Q3.yone2 : Q3.yone); if (S.hp < G.maxHp() || S.food < G.maxFood()) { S.hp = G.maxHp(); S.food = Math.max(S.food, G.maxFood()); toast('ヨネの家で休み、豆のむすびをもらった'); sfx('ok'); } return true; }
      if (k === 'koma') { await say(st >= 17 ? Q3.koma2 : Q3.koma); return true; }
      if (k === 'tome') { await say(Q3.tome9); return true; } if (k === 'seki') { await say(Q3.seki9); return true; }
      return false;
    },
    pins: () => W.area === 'town' && G.S.stage >= 15 ? Object.entries(N.sites).map(([k, s]) => ({ ...s, done: cleared(k), note: cleared(k) ? 'ゆるんだ' : '' })) : [],
    count: () => ['a', 'b', 'c'].map(k => [N.sites[k].name, cleared(k) ? 'ゆるんだ' : `木の杭 残り${wood(k).filter(i => !G.S.pulled.includes(i)).length}本`]),
    zones: () => [...lines.filter(o => o.on && !o.hit).map(o => ({ o, t: o.t, in: inLine(o, .5), dir: o.axis === 'x' ? [Math.sign(P.x - o.at) || 1, 0] : [0, Math.sign(P.z - o.at) || 1] })), ...nets.filter(o => o.on).map(o => { const dx = P.x - o.x, dz = P.z - o.z; return { o, t: o.t, in: inNet(o, .5), dir: Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx) || 1, 0] : [0, Math.sign(dz) || 1] }; })],
  };
}
