// 第二章の進行。main.js から道具一式 G を受け取って動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M2 from './models2.js';
import { U, water, xr } from './upper.js';
import { Q, SHARE, TAGS } from './story2.js';
import { audio, sfx } from './audio.js';
import { ui, say, ask, toast, banner, fade, wait, startRod } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const TRAIL = { x: 50, z: 16 }, NAMES2 = Object.fromEntries(Object.entries(U.marks).map(([k, p]) => [k, p.name]));
export const SPAWN2 = [['n', 13, 47], ['w', -4, 52], ['n', 3, 30], ['n', -14, 34], ['n', -12, -3], ['w', -24, -3], ['n', -30, 2], ['k', -20, -14], ['n', 20, -14], ['w', 13, -20], ['n', 7, -26], ['k', 22, -24]];
const B = U.basin;

export function chapter2(G) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms);
  const set = new THREE.Group(); scene.add(set); set.visible = false;   // 上流だけに置く物
  const marks = {}, tags = [], pegs = []; let share = null; const solids = [];
  const init = () => {   // はじめて上流に入ったとき一度だけ
    if (tags.length) return;
    for (const k in U.marks) { const p = U.marks[k], m = M.makeMarker(); m.position.set(p.x, W.height(p.x, p.z), p.z); marks[k] = m; set.add(m); }
    U.tags.forEach(([x, z], i) => { const g = M2.makeTag(); g.position.set(x, W.height(x, z), z); g.rotation.y = i * 1.1; tags.push({ i, x, z, g }); set.add(g); });
    for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + i * 2.094, g = M2.makePeg(), x = B.x + Math.cos(a) * 9, z = B.z + Math.sin(a) * 9; g.position.set(x, W.height(x, z), z); g.visible = false; pegs.push({ x, z, g, on: false }); set.add(g); }
  };
  // 広がる波と水柱
  const flat = (geo, c, o) => { const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; scene.add(m); return m; };
  const wave = { m: flat(new THREE.RingGeometry(.93, 1, 48), '#2f86a0', .85), r: 0, on: false }, cols = [];
  for (let i = 0; i < 6; i++) { const c = { on: false, t: 0, ring: flat(new THREE.CircleGeometry(1, 28), '#e0341f', .4), jet: new THREE.Mesh(new THREE.CylinderGeometry(.75, 1.1, 5, 12, 1, true).translate(0, 2.5, 0), new THREE.MeshBasicMaterial({ color: '#7cc8d6', transparent: true, opacity: .75, side: THREE.DoubleSide })) }; c.jet.visible = false; scene.add(c.jet); cols.push(c); }
  function column(x, z, r = 1.7, t = .95, dmg = 11) { const c = cols.find(o => !o.on); if (!c) return; Object.assign(c, { on: true, x, z, r, t, dmg, hit: false }); const y = G.floorY(x, z) + .16; c.ring.position.set(x, y, z); c.ring.scale.setScalar(r); c.ring.visible = true; c.jet.position.set(x, y - .2, z); }
  function stepFx(dt) {
    for (const c of cols) if (c.on) {
      c.t -= dt; if (c.t <= 0 && !c.hit) { c.hit = true; c.ring.visible = false; c.jet.visible = true; sfx('splash'); G.burst(c.x, c.ring.position.y, c.z, '#cdeef2', 8, 3, 6); if (hyp(P.x - c.x, P.z - c.z) < c.r + .15) G.hurtHero(c.dmg, c.x, c.z); }
      if (c.hit) { const k = clamp(1 + c.t / .5, 0, 1); c.jet.scale.set(c.r / 1.2, Math.sin(Math.min(1, (1 - k) * 2.2) * Math.PI * .5) * (k > .35 ? 1 : k / .35) + .01, c.r / 1.2); if (k <= 0) { c.on = false; c.jet.visible = false; } }
    }
    if (wave.on) { wave.r += dt * 8.5; wave.m.scale.setScalar(wave.r); wave.m.material.opacity = .9 - wave.r / 18; const d = hyp(P.x - wave.x, P.z - wave.z); if (!wave.hit && Math.abs(d - wave.r) < .55) { if (P.inv <= 0) { wave.hit = true; G.hurtHero(12, wave.x, wave.z); } } if (wave.r > 14) { wave.on = false; wave.m.visible = false; } }
  }
  function clearFx() { for (const c of cols) { c.on = false; c.ring.visible = c.jet.visible = false; } wave.on = false; wave.m.visible = false; }
  function sendWave(x, z) { Object.assign(wave, { on: true, r: 2, x, z, hit: false }); wave.m.position.set(x, G.floorY(x, z) + .22, z); wave.m.visible = true; sfx('slam'); G.shake(.25); }

  // ---- 同行するクロウ ----
  const ally = { on: false, x: 0, z: 0, yaw: 0, cd: 0, swing: 0, v: 0 };
  function stepAlly(dt) {
    const c = npc.crow, h = c.h; let tx, tz, stop = 2.1, foe = null; ally.cd -= dt; ally.swing = Math.max(0, ally.swing - dt);
    if (G.mode === 'play') { let bd = 8; for (const f of G.foes) if (f.st !== 'dead' && f.st !== 'idle') { const d = hyp(f.x - c.x, f.z - c.z); if (d < bd) { bd = d; foe = f; } } }
    if (foe) { tx = foe.x; tz = foe.z; stop = foe.r + 1.2; } else { const a = G.view.yaw; tx = P.x + Math.cos(a) * 1.9 - Math.sin(a) * .5; tz = P.z - Math.sin(a) * 1.9 - Math.cos(a) * .5; /* 画面の右どなり */ stop = .5; }
    const dx = tx - c.x, dz = tz - c.z, d = hyp(dx, dz); let v = 0;
    if (hyp(P.x - c.x, P.z - c.z) > 16) { c.x = P.x + Math.sin(P.yaw + Math.PI) * 1.6; c.z = P.z + Math.cos(P.yaw + Math.PI) * 1.6; }
    else if (d > stop && G.mode === 'play') { v = foe ? 6 : Math.min(7.5, d * 2.6); G.moveTo(c, c.x + dx / d * v * dt, c.z + dz / d * v * dt, .35, false); }
    const look = foe || v > .6 ? Math.atan2(dx, dz) : Math.atan2(P.x - c.x, P.z - c.z); c.yaw += wrap(look - c.yaw) * Math.min(1, dt * 9);
    if (foe && d < stop + .5 && ally.cd <= 0) { ally.cd = 1.5; ally.swing = .35; foe.hp -= 5 + G.S.lv; foe.hitT = .12; G.num(foe.x, foe.y + 1.5, foe.z, 5 + G.S.lv); sfx('swing'); if (foe.hp <= 0) G.defeat(foe); }
    c.vy = c.yaw; h.armBusy = true; h.group.position.set(c.x, G.floorY(c.x, c.z), c.z); h.group.rotation.y = c.yaw; h.walk(dt, clamp(v / 6, 0, 1)); h.armR.rotation.x += ((ally.swing > 0 ? -2.7 + (1 - ally.swing / .35) * 3 : -.5) - h.armR.rotation.x) * Math.min(1, dt * 18);
  }

  // ---- 上流の敵 ----
  const POWER = { n: { hp: 46, exp: 16 }, m: { hp: 16, exp: 5 }, w: { hp: 34, exp: 18 }, k: { hp: 70, exp: 26 } };
  const makeFoe = kind => kind === 'n' ? M2.makeNigori(false) : kind === 'm' ? M2.makeNigori(true) : M2.makeSaka();
  // サカナミだけは離れて戦うので、専用に動かす。戻り値は [次のx, 次のz, 横の伸び, 縦の伸び]
  function stepSaka(f, dt, d, active, safe) {
    let nx = f.x, nz = f.z, sx = 1, sy = 1; const a = Math.atan2(P.x - f.x, P.z - f.z), face = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = v => { nx += Math.sin(a) * v * dt; nz += Math.cos(a) * v * dt; };
    switch (f.st) {
      case 'idle': f.yaw += dt * .4; if (active && d < 14 && !safe) { f.st = 'chase'; f.t = .8; } break;
      case 'chase': face(6); if (!active || d > 21 || safe) { f.st = 'idle'; break; } go(d < 6 ? -3 : d > 10 ? 2.6 : 0); if (f.t <= 0 && d < 13) { f.st = 'wind'; f.t = .7; f.n = 2; sfx('warn'); } break;
      case 'wind': face(4); sy = 1.25; sx = .88; if (f.t <= 0) { column(P.x + P.mx * .5, P.z + P.mz * .5); if (--f.n > 0) f.t = .55; else { f.st = 'tired'; f.t = 2.1; } } break;
      case 'tired': sy = .84; sx = 1.1; if (f.t <= 0) { f.st = 'chase'; f.t = 1.1; } break;
      case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .5; } break;
      default: f.st = 'chase'; f.t = .5;
    }
    return [nx, nz, sx, sy];
  }

  // ---- ミナモト ----
  let mina = null;
  const BHP = 1300;
  function startBoss() {
    if (!mina) { mina = M2.makeMinamoto(); scene.add(mina.group); } mina.group.visible = true; mina.tint(0);
    pegs.forEach(p => { p.on = false; p.g.visible = true; p.g.flag.visible = false; p.g.halo.visible = true; });
    P.chan = null; G.boss = { kind: 'mina', name: 'ミナモト', ax: B.x, az: B.z, R: 11.6, x: B.x, z: B.z, y: 0, yaw: 0, st: 'flow', t: 2, n: 0, max: BHP, hp: BHP, r: 2.3, hitT: 0, tint: 0 };
  }
  function stepBoss(b, dt) {
    const time = W.uniforms.uTime.value, d = hyp(P.x - b.x, P.z - b.z), live = G.mode === 'play', hard = b.hp < b.max * .55; b.hitT = Math.max(0, b.hitT - dt); let sx = 1, sy = 1;
    if (live) {
      b.t -= dt; b.yaw += wrap(Math.atan2(P.x - b.x, P.z - b.z) - b.yaw) * Math.min(1, dt * 2);
      if (b.st === 'flow') {
        sy = 1 + Math.sin(time * 3) * .1; sx = 1 - Math.sin(time * 3) * .07; const a = time * .35; b.x += (B.x + Math.cos(a) * 2.6 - b.x) * dt * .8; b.z += (B.z + Math.sin(a) * 2.6 - b.z) * dt * .8;
        if (b.t <= 0) { b.n++; if (b.n % 3 === 0) { b.st = 'swell'; b.t = .9; sfx('warn'); } else { b.st = 'jets'; b.t = .2; b.k = hard ? 4 : 3; sfx('warn'); } }
      } else if (b.st === 'swell') { sy = 1.28 - b.t * .25; sx = .86; if (b.t <= 0) { sendWave(b.x, b.z); b.st = 'flow'; b.t = 2.4; } }
      else if (b.st === 'jets') { sy = .92; sx = 1.06; if (b.t <= 0) { column(P.x + P.mx * .55, P.z + P.mz * .55, 1.9, 1.0, 12); if (--b.k > 0) b.t = .5; else { b.st = 'flow'; b.t = hard ? 1.8 : 2.4; } } }
      else if (b.st === 'open') { if (b.t <= 0) { b.st = 'swell'; b.t = .9; pegs.forEach(p => { p.on = false; p.g.flag.visible = false; p.g.halo.visible = true; }); toast('形がくずれた。もう一度、三か所で高さを決める'); if (!b.called) { b.called = true; for (const s of [-1, 1]) { const f = G.addFoe('m', B.x + s * 8, B.z + 6); f.st = 'chase'; f.minion = true; } } } }
      if (d < b.r + .35 && b.st !== 'open') { G.hurtHero(8, b.x, b.z); }
    }
    b.tint += ((b.st === 'open' ? 1 : pegs.filter(p => p.on).length * .22) - b.tint) * Math.min(1, dt * 4); mina.tint(b.tint); mina.core.visible = b.st === 'open'; mina.core.rotation.y = time * 4;
    b.y = G.floorY(b.x, b.z); const k = b.hitT > 0 ? 1.05 : 1; mina.group.position.set(b.x, b.y - .1, b.z); mina.group.rotation.y = b.yaw; mina.group.scale.set(sx * k, sy, sx * k); mina.crown.rotation.y = time * (b.st === 'open' ? .2 : 1.4);
    pegs.forEach((p, i) => { p.g.halo.scale.setScalar(1 + Math.sin(time * 4 + i) * .08); });
    if (P.chan && live) { P.chan.t += dt; if (hyp(P.x - P.chan.p.x, P.z - P.chan.p.z) > 2.4) { P.chan = null; toast('杭から離れた'); } else if (P.chan.t >= 1) { const p = P.chan.p; P.chan = null; p.on = true; p.g.flag.visible = true; p.g.halo.visible = false; sfx('good'); G.burst(p.x, G.floorY(p.x, p.z) + 1.4, p.z, '#6fd0a8', 14, 3, 5); const n = pegs.filter(o => o.on).length; if (n === 3) { b.st = 'open'; b.t = 11; b.k = 0; clearFx(); sfx('settle'); toast('形が定まった。いまのうちに打て'); } else toast(`高さを決めた(${n}/3)`); } }
  }
  function endBoss() { clearFx(); P.chan = null; pegs.forEach(p => p.g.visible = false); if (mina) mina.group.visible = false; }
  function meetMina() { return G.act(async () => { P.x = B.x + .6; P.z = B.z + 10.4; P.yaw = Math.PI; startBoss(); const b = G.boss; npc.crow.x = 2.6; npc.crow.z = B.z + 11; G.setCut(4.5, 8.4, B.z + 16.5, 0, 6.2, B.z); await say(Q.boss); G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, 3); audio.battle = true; b.t = 2; G.bossBar(true); await banner('水源の主 ミナモト', '三本の杭で高さを決めると、形が定まる', 1900); }); }
  function winBoss() {
    const b = G.boss; G.burst(b.x, b.y + 2, b.z, '#bfe9ee', 60, 9, 10); G.endBoss(); G.foes.forEach(f => { if (f.st !== 'dead') G.settle(f, true); }); G.S.stage = 11; sfx('settle');
    return G.act(async () => { await fast(500); G.lookAtNpc(npc.crow); await say(Q.won.slice(0, 1)); G.survey(5, 0, 0, 135); G.setCut(-16, 19, -8, 2, 1, -28, true); await fast(4200); await say(Q.won.slice(1)); G.gain(120); await fade(true); place(); await fade(false); toast('堰の村へ戻って、セキに知らせよう'); });
  }

  // ---- 水準測量 ----
  const diff = k => W.AREAS.upper.height(U.marks[k].x, U.marks[k].z) - .35;
  function levelAt(k) {
    const p = U.marks[k], S = G.S;
    return G.act(async () => {
      const y = W.height(p.x, p.z), tool = M2.makeLevelTool(); P.x = p.x + 1.9; P.z = p.z + 1.5; P.yaw = Math.atan2(-1.9, -1.5); npc.crow.x = p.x - 1.1; npc.crow.z = p.z + .4; tool.position.set(p.x + 1.35, W.height(p.x + 1.35, p.z + 1.0), p.z + 1.0); tool.rotation.y = P.yaw; set.add(tool);
      G.pole.removeFromParent(); scene.add(G.pole); G.pole.position.set(p.x, y + .2, p.z); G.pole.rotation.set(0, .7, 0); G.setCut(p.x + 3.4, y + 2.6, p.z + 5, p.x + .4, y + .9, p.z); await say([['me', Q.mark[k]]]);
      if (!Object.keys(S.marks).length) await say(Q.first);
      const h = diff(k), bs = 1.1 + Math.abs(h * 7.3 % 1) * .6, fs = clamp(bs - ((h % 1.1)), .5, 2.6); G.mode = 'survey'; const mm = await startRod(p.name, bs, fs); G.mode = 'talk';
      S.marks[k] = mm; const n = Object.keys(S.marks).length; G.setCut(p.x + 9, y + 13, p.z + 15, p.x, y, p.z); G.survey('bts'.indexOf(k) + 2, p.x, p.z, mm <= 3 ? 16 : mm <= 8 ? 14 : 12); marks[k].beam.visible = false; sfx('settle'); G.foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - p.x, f.z - p.z) < 13) G.settle(f, true); });
      await banner(p.name, `堰との高低差 ${h > 0 ? '+' : '−'}${Math.abs(h).toFixed(3)}m　読みの誤差 ${mm}mm`, 2800); set.remove(tool); G.holdPole(); G.gain(mm <= 3 ? 35 : mm <= 8 ? 26 : 18);
      if (k === 'b') { const bx = xr(38); P.x = bx - 2.2; P.z = 44.5; P.yaw = 2.6; npc.crow.x = bx - .6; npc.crow.z = 43.4; npc.crow.yaw = Math.PI; G.setCut(bx + 6.5, 3.2, 50, bx - .3, -2.2, 41, true); await say(Q.wreck); }
      if (n === 3) { S.stage = 10; G.lookAtNpc(npc.crow); await say(Q.leveled); toast('水源の真ん中へ向かおう'); }
    });
  }

  // ---- 水の分け方 ----
  function putShare(kind) { if (share) set.remove(share); share = M2.makeShare(kind); share.position.set(U.share.x, W.height(U.share.x, U.share.z) + .02, U.share.z); set.add(share); solids.length = 0; solids.push(...(kind === 'ike' ? [[-2.6, -1.6, 2.5], [2.4, -.8, 2.8], [-.4, 3, 2.2]] : kind === 'ban' ? [[0, -1, 2]] : [[0, 0, 3.7]]).map(([x, z, r]) => ({ x: U.share.x + x, z: U.share.z + z, r }))); }
  async function council() {
    const S = G.S; await say(Q.record); G.setCut(U.share.x - 6.4, 2.6, 34.5, U.share.x - 3, .2, 29); await say(Q.gather);
    const k = await ask(Object.entries(SHARE).map(([v, s]) => [v, s.name, s.note]), '水をどう分ける'); S.share = k; await fade(true); putShare(k); S.stage = 12; audio.layers = 4; P.x = 11.5; P.z = 31; G.setCut(U.share.x - 9, 6.4, U.share.z + 9.5, U.share.x + 1, -.6, U.share.z - 1, true); share.scale.y = .01; let c = 0; share.tick = dt => { c += dt; share.scale.y = clamp(c / 1.6, .01, 1); };
    await fade(false); sfx('build'); await fast(1700); share.tick = null; share.scale.y = 1; sfx('level'); await banner(SHARE[k].name, SHARE[k].done, 3400); toast(SHARE[k].gift); S.hp = G.maxHp(); if (k === 'ban') S.food = 5; await say(Q.after[k]);
    await G.travel('valley', 1.4, 8.2, Math.PI); G.lookAtNpc(npc.tome); npc.crow.vy = npc.crow.yaw = npc.crow.base; await say(Q.confess); await fade(true); G.setCut(21, 3, -4, 0, -3, -11, true); await fade(false); await fast(3000); await G.finish(Q.epilogue[k], Q.bridge[S.ending], '第二章 おわり');
  }

  // ---- 人の置き場所 ----
  function place() {
    const S = G.S, at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; }; ally.on = (S.stage >= 7 && S.stage < 12) || (S.stage >= 13 && S.stage < 18);
    if (W.area === 'town') { /* 町の人は chapter3.js が置く */ } else if (W.area === 'upper') {
      for (const n of ['tome', 'lira', 'gen', 'sou']) npc[n].hide = true; at('mio', 28.4, 31, 2.6); at('seki', 13.6, 19.6, -1.2);
      if (S.stage === 11) { at('seki', 14.2, 29.6, -.4); at('gen', 12.2, 31.6, .8); at('sou', 16.8, 29.4, -.6); } if (S.stage >= 12) { at('seki', 11.6, 34.6, 1.2); at('crow', 9.4, 43, .4); }
      if (ally.on) at('crow', P.x + 1.4, P.z + 1, 0);
    } else { npc.seki.hide = npc.mio.hide = true; for (const n of ['tome', 'lira', 'gen', 'sou']) npc[n].hide = false; if (S.stage === 6) { at('sou', 4.6, 7.8, -.9); at('crow', -1.6, 6.4, .8); } if (ally.on) at('crow', P.x + 1.4, P.z + 1, 0); if (S.stage >= 12 && !ally.on) at('crow', 4.4, 7.6, -1); }
    set.visible = W.area === 'upper'; if (!mina || !G.boss) endBoss();
  }
  function enterUpper() {
    init(); const S = G.S; for (const k in marks) marks[k].beam.visible = S.marks[k] == null; tags.forEach(t => t.g.visible = !S.tags.includes(t.i)); if (S.share && !share) putShare(S.share);
    W.setSurvey(0, 25, 20, 16, 0, true); W.setSurvey(1, 5, 58, 7, 0, true); W.setSurvey(6, U.weir.x + 3, U.weir.z, 10, 0, true); 'bts'.split('').forEach((k, i) => { if (S.marks[k] != null) W.setSurvey(2 + i, U.marks[k].x, U.marks[k].z, S.marks[k] <= 3 ? 16 : S.marks[k] <= 8 ? 14 : 12, 0, true); }); if (S.stage >= 11) W.setSurvey(5, 0, 0, 135, 0, true);
    Object.assign(water, level()); W.place().draw?.();
  }
  const level = () => G.S.stage < 11 ? { up: 0, pool: .45, down: 0 } : { up: 1, pool: 1, down: G.S.stage >= 12 ? 1 : .3 };

  // ---- main.js から呼ばれる窓口 ----
  return {
    solids, ally, POWER, makeFoe, stepSaka, stepBoss, stepAlly, winBoss, endBoss, clearFx, place, enterUpper,
    update(dt) {
      stepFx(dt); share?.tick?.(dt); if (W.area !== 'upper') return; const w = level(), S = G.S; for (const k in w) water[k] += clamp(w[k] - water[k], -dt * .3, dt * .3);
      for (const k in marks) { marks[k].visible = S.stage >= 9; marks[k].position.y = W.groundY(U.marks[k].x, U.marks[k].z); marks[k].beam.material.opacity = .26 + Math.sin(W.uniforms.uTime.value * 2.5) * .1; }
      if (G.mode === 'play' && S.stage === 10 && !G.boss && hyp(P.x - B.x, P.z - B.z) < 11) meetMina();
    },
    goal() {
      const S = G.S, D = p => hyp(P.x - p.x, P.z - p.z), up = W.area === 'upper';
      if (S.stage === 6) return ['第二章　トメと話す', npc.tome.x, npc.tome.z];
      if (S.stage >= 12) return ['第二章 おわり。自由に歩ける', null];
      if (!up) return ['東の道から川上へ向かう', TRAIL.x, TRAIL.z];
      if (S.stage === 8) return ['堰守のセキと話す', npc.seki.x, npc.seki.z];
      if (S.stage === 9) { const l = Object.keys(U.marks).filter(k => S.marks[k] == null).map(k => U.marks[k]).sort((a, b) => D(a) - D(b)); return [`${l[0].name}の高さを測る(残り${l.length})`, l[0].x, l[0].z]; }
      if (S.stage === 10) { if (!G.boss) return ['水源の真ん中へ行く', B.x, B.z + 8]; const p = pegs.filter(o => !o.on).sort((a, b) => D(a) - D(b))[0]; return G.boss.st === 'open' || !p ? ['ミナモトを打つ', G.boss.x, G.boss.z] : ['杭のそばで高さを決める', p.x, p.z]; }
      return ['セキに知らせる', npc.seki.x, npc.seki.z];
    },
    near(add, D) {
      const S = G.S; if (G.boss) { if (G.boss.kind === 'mina' && G.boss.st !== 'open') for (const p of pegs) if (!p.on) add(D(p.x, p.z), 2, P.chan ? '測っている…' : '高さを決める', () => { if (!P.chan) { P.chan = { p, t: 0 }; sfx('tick'); } }); return; }
      if (W.area === 'valley') { if (S.stage >= 7) add(D(TRAIL.x, TRAIL.z), 3, '川上へ向かう', () => G.act(async () => { const first = S.stage === 7; if (first) S.stage = 8; await G.travel('upper', U.gate.x, U.gate.z, Math.PI); if (first) await say(Q.arrive); })); return; }
      add(D(U.gate.x, U.gate.z + 1.6), 1.8, '谷へ戻る', () => G.act(() => G.travel('valley', TRAIL.x - 2.5, TRAIL.z - 1, -1.6)));
      if (S.stage === 9) for (const k in U.marks) if (S.marks[k] == null) add(D(U.marks[k].x, U.marks[k].z), 2.4, '高さを測る', () => levelAt(k));
      for (const t of tags) if (!S.tags.includes(t.i)) add(D(t.x, t.z), 1.9, '木札を読む', () => G.act(async () => { S.tags.push(t.i); await say([['me', TAGS[t.i]]]); t.g.visible = false; G.gain(15); if (S.tags.length === 5) { toast('木札が五枚そろった。経験を多く得た'); G.gain(60); } else toast(`堰守の木札 ${S.tags.length}/5`); }));
    },
    async talk(k) {   // 第二章での会話。扱わない相手なら false
      const S = G.S, st = S.stage;
      if (k === 'tome') { if (st === 6) { await say(Q.tome[S.ending]); await say(Q.join); S.stage = 7; place(); toast('クロウが仲間になった'); } else if (st >= 12) await say(Q.tome9); else await say([['tome', '東の崖の鼻の先に、川上への道がある。……気をつけてお行き。']]); return true; }
      if (k === 'crow' && st >= 12) { await say(Q.crow9); return true; }
      if (k === 'mio') { await say(st >= 12 ? Q.mio2 : Q.mio); return true; }
      if (k === 'seki') {
        if (st === 8) { await say(Q.seki0); S.stage = 9; toast('三か所で高さを測ろう'); } else if (st === 9) await say(Q.seki1); else if (st === 10) await say(Q.seki2); else if (st === 11) { await council(); return true; } else await say(Q.seki9[S.share]);
        if (S.hp < G.maxHp() || S.food < G.maxFood()) { S.hp = G.maxHp(); S.food = Math.max(S.food, G.maxFood()); toast('堰の村で休み、むすびをもらった'); sfx('ok'); } return true;
      }
      return false;
    },
    pins: () => W.area === 'upper' && G.S.stage >= 9 ? Object.entries(U.marks).map(([k, p]) => ({ ...p, done: G.S.marks[k] != null, note: G.S.marks[k] != null ? `${diff(k) > 0 ? '+' : '−'}${Math.abs(diff(k)).toFixed(2)}m` : '' })) : [],
    pegs, diff, threat: () => ({ wave: wave.on ? hyp(P.x - wave.x, P.z - wave.z) - wave.r : 99, col: cols.find(c => c.on && !c.hit && hyp(P.x - c.x, P.z - c.z) < c.r + .7) }),
  };
}
