// 外伝「七月二日の使い」の進行。main.js から道具一式 G を受け取って動く。
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import { makeOldBridge, makeCart, makeFire, makeRain } from './models4.js';
import { NIGHT, HIGH } from './night.js';
import { N as TOWN } from './town.js';
import { X, HELP, CHOICE } from './story4.js';
import { audio, sfx } from './audio.js';
import { $, ui, say, ask, toast, banner, fade, wait } from './ui.js';
const hyp = Math.hypot, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), E = 6.4;
const CAST = ['nagi2', 'tome2', 'genk', 'gaku', 'kusu', 'iwa', 'v0', 'v1', 'v2'];
const LOOK = { v0: 'vill', v1: 'vill', v2: 'vill2' }, WHO = { gen: 'genk', gaku: 'gaku', kusu: 'kusu', iwa: 'iwa' };
const VILL = { v0: [44.6, .3], v1: [40.6, -.7], v2: [37.4, .4] }, START = { night1: [54.6, 5.2, -1.9], night2: [36, 55.4, -2.1] };
const SPEED = 5.6, TOP = 88;   // TOP: 水の先端が出発する位置(川上の端)

export function side(G) {
  const { P, npc, scene } = G, fast = ms => wait(ui.fast ? 1 : ms), here = () => !!NIGHT[W.area];
  for (const id of CAST) { const h = M.makeHuman(M.PEOPLE[LOOK[id] || id]); npc[id] = { id, h, x: 0, z: 0, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
  const at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.run = null; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; };
  const sets = {}, fire = makeFire(), rain = makeRain(); scene.add(fire, rain); fire.visible = rain.visible = false;
  const lamp = new THREE.PointLight('#ffc78c', 0, 30, 1); lamp.visible = false; scene.add(lamp);
  let front = TOP, hold = null, rise = HIGH, burning = 0, lit = 0, swim = 0, stepT = 0, warned = false;
  const st = () => G.S.side, on = () => !!st()?.active;
  const props = name => {   // 橋と荷車。土地ごとに一度だけ作る
    if (sets[name]) return sets[name]; const g = new THREE.Group(), D = NIGHT[name], o = sets[name] = { g, bridges: {} }; scene.add(g);
    for (const [x, n] of D.bridges) { const b = makeOldBridge(E, n); b.position.x = x; g.add(b); o.bridges[n] = { b, x, n, fall: 0 }; }
    if (D.help.kusu) { const c = makeCart(), [x, z] = D.help.kusu; c.position.set(x + 1, W.height(x + 1, z - .6), z - .6); c.rotation.y = .6; g.add(c); } return o;
  };
  const order = () => NIGHT[W.area].bridges, nextBridge = () => order().find(([, n]) => !st().over.includes(n));
  const quiet = () => { for (const k in npc) npc[k].hide = true; };
  const waters = () => { const f = W.place().flood; f.front = front; f.high = rise; };

  // ---- 土地に入ったとき ----
  function leave() { for (const k in sets) sets[k].g.visible = false; fire.visible = rain.visible = lamp.visible = false; W.dark.night = W.dark.dawn = W.dark.far = W.dark.mist = 0; audio.rain = audio.roar = 0; document.body.classList.remove('night'); }
  function enterNight() {
    const S = st(), name = W.area, D = NIGHT[name], o = props(name); for (const k in sets) sets[k].g.visible = k === name; quiet();
    W.dark.night = 1; W.dark.dawn = W.dark.far = 0; rain.visible = lamp.visible = true; audio.rain = 1; document.body.classList.add('night'); W.setSurvey(5, 0, 0, 200, 0, true); burning = lit = swim = 0; fire.visible = false; hold = null; rise = HIGH; warned = false;
    const gone = S.step === 'hill' ? D.bridges.map(b => b[1]) : D.bridges.filter(b => S.over.includes(b[1]) && b[0] > front).map(b => b[1]); D.restore(gone); for (const n in o.bridges) { const b = o.bridges[n]; b.fall = 0; b.b.visible = !gone.includes(+n); b.b.position.y = 0; b.b.position.z = 0; b.b.rotation.set(0, 0, 0); }
    const p = W.place(); p.lamps?.forEach(l => l.visible = false); p.homes?.forEach(h => { h.position.y = W.height(h.position.x, h.position.z); h.visible = true; if (h.userData.x != null) { h.position.x = h.userData.x; h.rotation.z = 0; } h.userData.x = h.position.x; });
    for (const k in D.help) if (!S.helped.includes(k)) at(WHO[k], ...D.help[k], 0);
    if (S.step === 'vill') { for (const k in VILL) if (!S.told.includes(k)) at(k, ...VILL[k], 1.4); front = TOP + 60; hold = front; }
    if (S.step === 'hill') { front = -47; hold = front; rise = .25; }
    waters();
  }
  // 決まった場所から再開する
  async function warp(x, z, yaw) { P.x = x; P.z = z; P.yaw = yaw; G.view.yaw = yaw - Math.PI; G.cutTo(null); }
  const startAt = () => {   // いちばん新しい安全な場所と、水の位置
    const S = st(), D = NIGHT[W.area]; if (S.step === 'hill') return [-33.9, -8, Math.PI, -47]; if (S.step === 'vill') return [...START.night1, TOP + 60];
    const last = [...D.bridges].reverse().find(b => S.over.includes(b[1])); return last ? [last[0] - E - .9, 0, -Math.PI / 2, last[0] + (last[1] === 2 ? 46 : 38)] : [...START[W.area], TOP + (W.area === 'night2' ? 18 : 0)];
  };
  function reset() { const [x, z, yaw, f] = startAt(); front = f; enterNight(); warp(x, z, yaw); }
  async function toNight(name) { await fade(true); P.x = START[name][0]; P.z = START[name][1]; G.setHero('nagi'); await wait(30); G.enterArea(name); reset(); document.body.classList.remove('cut'); }

  // ---- はじまり ----
  async function start() {   // act の中から呼ぶ
    G.S.side = { ...G.S.side, active: true, step: 'open', helped: [], told: [], over: [], fails: 0, time: 0 }; await fade(true); P.x = 1.2; P.z = 9.6; if (W.area !== 'valley') { await wait(30); G.enterArea('valley'); } pair(); await fade(false); await banner('外伝　七月二日の使い', '橋板の、背くらべの線', 2600); await say(X.open); await night();
  }
  function pair(snap = true) { quiet(); at('tome', 2.3, 6.4, .7); at('nagi2', 4.0, 6.9, -.9); P.x = -3; P.z = 16; G.setHero('none'); G.setCut(G.tall ? 1.4 : .6, 2.1, G.tall ? 12.4 : 11, 3.1, G.tall ? .5 : .8, 6.6, snap); }
  async function night() { const S = st(); S.step = 'vill'; await toNight('night1'); at('tome2', 53.2, 3.4, .8); G.lookAtNpc(npc.tome2); G.snap(); await fade(false); await banner('三十一年前', '七月二日、夜', 2600); await say(X.night); npc.tome2.run = [58, 9]; toast('橋の上の三人に、声をかけよう'); }
  const act = fn => G.act(fn);

  // ---- 声をかける ----
  function warn(k) { return act(async () => { G.lookAtNpc(npc[k]); const S = st(); await say(X.vill[+k[1]]); S.told.push(k); sfx('ok'); npc[k].run = [P.x > npc[k].x ? 49 : 52, 1]; if (S.told.length < 3) { toast(`橋の上に、あと${3 - S.told.length}人`); return; }
    await fast(900); await fade(true); for (const v in VILL) npc[v].hide = true; P.x = 47.6; P.z = .2; at('tome2', 49.8, .9, -1.6); G.lookAtNpc(npc.tome2); G.snap(); await fade(false); await say(X.cleared.slice(0, 3)); npc.tome2.run = [57, 8]; await fast(1300); await say(X.cleared.slice(3)); S.step = 'run'; front = TOP; hold = null; P.yaw = -Math.PI / 2; G.view.yaw = Math.PI / 2; npc.tome2.hide = true; await banner('川下へ走れ', '後ろから、水が来る', 1700); }); }
  function rescue(k) { return act(async () => { const S = st(), n = npc[WHO[k]]; G.lookAtNpc(n); await say(X[k]); S.helped.push(k); sfx('good'); toast(HELP[k].done); n.run = [n.x + Math.sin(n.yaw + 2.4) * 9, n.z + Math.cos(n.yaw + 2.4) * 9]; }); }

  // ---- 水に追いつかれた ----
  function caught() { return act(async () => { const S = st(); S.fails++; sfx('splash'); G.shake(.5); G.burst(P.x, P.y + .6, P.z, '#cbd6d2', 26, 5, 5); await fast(350); await fade(true); reset(); await fade(false); await banner('水に追いつかれた', 'いちばん近い岸から、もう一度', 1900); }); }
  function fall(n) { const b = sets[W.area].bridges[n]; NIGHT[W.area].drop(n); if (!b.fall) { b.fall = .01; G.shake(.35); sfx('slam'); } }

  // ---- 場面 ----
  async function half() { const S = st(); G.setCut(P.x - 4, P.y + 2.6, P.z + 4.5, P.x, P.y + 1, P.z); await say(X.half); S.step = 'run'; await toNight('night2'); await fade(false); toast('六番橋を渡れば、千杭だ'); }
  async function six() {
    const S = st(), bx = -Math.PI / .075; S.step = 'hill'; hold = bx - 5; P.x = -34.6; P.z = 0; P.yaw = -Math.PI / 2; G.setCut(-30.6, 4.6, 5.6, bx + 1, .2, -.4); await say(X.six.slice(0, 1)); rise = .25; front = Math.min(front, bx + 16); hold = front; const f0 = front; let k = 0; await new Promise(r => { tick = dt => { k += dt / (ui.fast ? .1 : 2.2); front = f0 + (bx - 5 - f0) * Math.min(1, k); hold = front; if (k >= 1) { tick = null; r(); } }; });
    await say(X.six.slice(1, 2)); fall(6); await fast(1900); await say(X.six.slice(2, 4)); W.dark.far = 1; G.setCut(-32, 7, -6, -60, 1.5, 10); await fast(700); await say(X.six.slice(4, 6)); G.setCut(-38, 5, 4, -24, 9, -56); await say(X.six.slice(6)); W.dark.far = 0; G.view.yaw = 0; hold = front = -47;
  }
  let tick = null; const eye = new THREE.Vector3();
  async function light() {
    const S = st(), [hx, hz] = NIGHT.night2.hut, y = W.height(hx, hz); await say(X.hut[S.helped.includes('iwa') ? 'yes' : 'no']); await fade(true);
    P.x = hx - 5.4; P.z = hz + 2.2; P.yaw = -1.1; burning = .01; fire.position.set(hx, y, hz); fire.visible = true; W.dark.far = 1; sfx('slam'); G.setCut(hx - 10, y + 3.4, hz + 10, hx - 1.6, y + 1.9, hz, true); await fade(false); await fast(2200); await say(X.fire);
    G.setCut(...(G.tall ? [-37, 23, -30, -61, 2, 14] : [-39, 19, -25, -61, 1.5, 14]), true); await fast(900); lit = 1; sfx('pick'); await fast(1100); await say(X.lights.slice(0, 1)); lit = 1.01; await fast(3600); if (ui.fast) lit = 99; await say(X.lights.slice(1)); await fade(true);
    S.step = 'dawn'; rain.visible = false; audio.rain = .15; W.dark.dawn = 1; burning = 0; fire.visible = false; W.place().hut.visible = false; rise = HIGH; G.setHero('nagi', false); lit = 0; W.place().lamps.forEach(l => l.visible = false); G.setCut(...(G.tall ? [-37, 23, -30, -61, 2, 14] : [-39, 19, -25, -61, 1.5, 14]), true); await fast(300); await fade(false);
    swim = .01; const f0 = front; let k = 0; const until = v => new Promise(r => { const f = () => k >= v ? r() : setTimeout(f, 60); f(); }); ['v0', 'v1', 'v2'].forEach((n, i) => { const h = W.place().homes[1 + i * 3]; at(n, h.position.x, h.position.z, 2.6); }); await say(X.dawn.slice(0, 1)); tick = dt => { k += dt / (ui.fast ? .2 : 6); front = hold = f0 - 43 * Math.min(1, k); if (k >= 1.6) tick = null; }; await until(.6); await say(X.dawn.slice(1, 2)); await until(1.6); await say(X.dawn.slice(2, 3)); P.yaw = -.6; G.setCut(hx - 9.6, y + 2.2, hz + 6.4, P.x, y + 1, P.z, true); await say(X.dawn.slice(3)); tick = null; await now();
  }
  async function now() { const S = st(); S.step = 'back'; await fade(true); await wait(30); G.enterArea('valley'); pair(); await fade(false); await say(X.back); S.choice = await ask(Object.entries(CHOICE).map(([k, c]) => [k, c.name, c.note]), 'ナギは、どうする'); await land(); }
  async function land() {
    const S = st(); S.step = 'land'; await fade(true); P.x = TOWN.foot + .2; P.z = TOWN.canal - 8.5; if (W.area !== 'town') { await wait(30); G.enterArea('town'); } settle(); G.setCut(P.x + 3.4, 2.6, P.z - 4.4, P.x, 1, P.z + 1.5, true); await fade(false); await banner('千杭', '杭の木の橋', 2000); await say(X.land[S.choice]); G.cutTo(null); toast('小さな橋を渡ろう');
  }
  function settle() { quiet(); G.setHero('nagi2'); P.yaw = 0; G.view.yaw = Math.PI; at('kaname', TOWN.foot + 1.6, TOWN.canal + 8.4, Math.PI); at('koma', TOWN.foot - 1.7, TOWN.canal + 7.2, 2.7); }
  async function meet() {
    const S = st(), c = S.choice; P.x = TOWN.foot + .1; P.z = TOWN.canal + 6.3; if (c !== 'cross') at('koma', TOWN.foot + 4.6, TOWN.canal + 10.5, 2.9); G.lookAtNpc(npc[c === 'cross' ? 'koma' : 'kaname']); await say(X.end[c]); await fast(500); S.done = true; S.active = false; S.best = [...new Set([...(S.best || []), ...S.helped])];
    const people = S.helped.map(k => HELP[k].end).join(''); await G.finish(X.epilogue[c], people || 'あの晩、川沿いで声を上げていた人が、ほかにもいた。', '外伝 おわり', [['高台へ逃がした人', `${S.helped.length}/4人`], ['水に追いつかれた', `${S.fails}回`], ['川下へ走った時間', `${Math.floor(S.time / 60)}分${String(Math.floor(S.time % 60)).padStart(2, '0')}秒`], ['ナギの選んだこと', CHOICE[c].name]]); G.setHero('hero'); P.x = TOWN.foot + .4; P.z = TOWN.canal + 5.6; G.placeAll();
  }
  async function quit() { st().active = false; await fade(true); P.x = 1; P.z = 10; await wait(30); G.setHero('hero'); G.enterArea('valley'); G.view.yaw = 0; await fade(false); toast('外伝は、トメに話すとまた始められる'); }

  return {
    on, here, leave, front: () => front, start: () => act(start), talkTome: async () => {
      if (G.S.stage < 18 || on()) return false; const S = G.S.side;
      const c = await ask([['go', S?.done ? 'もう一度、あの夜の話を聞く' : '外伝「七月二日の使い」を始める', 'トメの弟ナギが、三十一年前の大水の夜を語る'], ['talk', 'いつもの話をする'], ['no', 'やめておく']], 'トメ'); if (c === 'no') return true; if (c === 'talk') return false; await start(); return true;
    },
    resume() {   // 保存した所からの再開
      if (!on()) { if (here()) { G.enterArea('valley'); P.x = 1; P.z = 10; } return; } const S = st();
      if (here() && ['vill', 'run', 'hill'].includes(S.step)) { G.setHero('nagi'); reset(); return; }
      if (S.step === 'land') { settle(); P.x = TOWN.foot + .2; P.z = TOWN.canal - 8.5; return; }
      setTimeout(() => act(S.step === 'open' ? start : now), 700);
    },
    place() {   // 本編の土地での置き場所
      for (const k of CAST) if (!on()) npc[k].hide = true; if (on() && W.area === 'town' && st().step === 'land') settle(); if (!on() && G.S.side?.done && W.area === 'valley') { at('nagi2', 4.9, 5.4, -.3); }
    },
    enterNight, floor: (x, z) => { if (swim) for (const h of W.place().homes) if (hyp(h.position.x - x, h.position.z - z) < .1) return h.position.y + 3.95; return NIGHT[W.area].deck(x, z); }, pace: () => W.area === 'town' ? 3.7 : NIGHT[W.area]?.muddy(P.x, P.z) && G.floorY(P.x, P.z) < 9 ? SPEED * .4 : SPEED,
    async talk(k) {
      if (k === 'nagi2') { await say(X.after); return true; } if (k === 'tome') return await this.talkTome(); return false;
    },
    menu: () => act(async () => { const c = await ask([['go', '続ける'], ['mute', audio.muted ? '音を出す' : '音を消す'], ['quit', '外伝をやめて谷へ戻る', 'あの夜の途中までの記録は消える']], 'ひと休み'); if (c === 'mute') G.mute(); if (c === 'quit') await quit(); }),
    near(add, D) {
      const S = st(); if (W.area === 'town') return; for (const k in VILL) if (S.step === 'vill' && !S.told.includes(k)) add(D(npc[k].x, npc[k].z), 2.4, '知らせる', () => warn(k));
      if (S.step === 'run' || S.step === 'hill') for (const k in NIGHT[W.area].help) if (!S.helped.includes(k)) { const n = npc[WHO[k]]; add(D(n.x, n.z), 2.6, '助ける', () => rescue(k)); }
      if (S.step === 'hill') { const [x, z] = NIGHT.night2.hut; add(D(x, z), 7, '炭に火をつける', () => act(light)); }
    },
    goal() {
      if (!on()) return G.S.side?.done || W.area === 'upper' ? W.area === 'upper' && !G.S.side?.done ? ['外伝　谷のトメと話す', null] : ['外伝も おわり。自由に歩ける', null] : ['外伝　トメと話す', npc.tome.x, npc.tome.z];
      const S = st(); if (S.step === 'land') return ['小さな橋を渡る', TOWN.foot, TOWN.canal + 6];
      if (S.step === 'vill') { const k = Object.keys(VILL).find(k => !S.told.includes(k)); return k ? ['橋の上の人に知らせる', npc[k].x, npc[k].z] : ['', null]; }
      if (S.step === 'hill') return ['丘の炭焼き小屋へ登る', NIGHT.night2.hut[0], NIGHT.night2.hut[1] + 3];
      if (!here()) return ['', null]; const b = nextBridge(); return b ? [`${'〇一二三四五六'[b[1]]}番橋へ走る`, b[0] + E, 0] : ['川下へ', -56, -5];
    },
    clues: () => here() && on() ? Object.keys(NIGHT[W.area].help).filter(k => !st().helped.includes(k)) : [],
    get debug() { return { front, hold, rise, nextBridge, order }; }, set debugFront(v) { front = v; },
    hud() {   // 川上から川下までの帯
      const pos = x => clamp((TOP - x) / (TOP + 58) * 100, 0, 100), c = $('flood'); c.querySelector('.w').style.width = pos(front) + '%'; c.querySelector('.p').style.left = pos(P.x) + '%';
      const key = W.area + st().over.join(); if (c.dataset.k !== key) { c.dataset.k = key; c.querySelector('.b').replaceChildren(...order().map(([x, n]) => { const i = document.createElement('i'); i.style.left = pos(x) + '%'; i.textContent = '〇一二三四五六'[n]; if (st().over.includes(n)) i.className = 'd'; return i; })); }
      const gap = front - P.x, t = st().step !== 'run' ? '' : gap > 45 ? '水の音は、まだ遠い' : gap > 22 ? '水の音が近づいている' : 'すぐ後ろまで来ている'; if ($('fl').textContent !== t) $('fl').textContent = t; $('fl').className = gap <= 22 && st().step === 'run' ? 'hot' : '';
    },
    update(dt) {
      for (const k of CAST) { const n = npc[k]; if (!n.run || n.hide) continue; const dx = n.run[0] - n.x, dz = n.run[1] - n.z, l = hyp(dx, dz); if (l < .4 || (n.rt = (n.rt || 0) + dt) > 3.2) { n.hide = true; n.run = null; n.rt = 0; continue; } n.x += dx / l * 4.4 * dt; n.z += dz / l * 4.4 * dt; n.base = n.yaw = n.vy = Math.atan2(dx, dz); }
      if (on() && W.area === 'town' && st().step === 'land' && G.mode === 'play' && P.z > TOWN.canal + 4) { act(meet); return; }
      if (!here()) return; const S = st(), D = NIGHT[W.area], live = G.mode === 'play', time = W.uniforms.uTime.value, o = sets[W.area];
      tick?.(dt); if (live) S.time += dt;
      if (S.step === 'run' && live && hold == null) {   // 離しすぎると水も速まり、近いと少しゆるむ
        const gap = front - P.x, v = (1.75 + clamp((gap - 32) / 30, 0, 1) * 1.7) * Math.max(.6, 1 - S.fails * .1); front -= v * dt;
        const nb = nextBridge(); if (nb && P.x < nb[0] - E + 1.8 && P.x > nb[0] - E - 4 && Math.abs(P.z) < 4) { S.over.push(nb[1]); sfx('ok'); }
        for (const [x, n] of D.bridges) { const b = o.bridges[n]; if (b.fall || front > x + 3) continue; const deck = Math.abs(P.x - x) < E + .5 && Math.abs(P.z) < 2; if (!S.over.includes(n) || deck) { caught(); return; } fall(n); toast(X.bridge[n] || '二番橋が、流された'); }
        if (front < P.x - .5) { caught(); return; }
        if (W.area === 'night1' && S.over.includes(4) && P.x < -51) { act(half); return; }
        if (W.area === 'night2' && S.over.includes(5) && hyp(P.x + 41.9 - E, P.z) < 2.6) { act(six); return; }
      }
      waters(); for (const n in o.bridges) { const b = o.bridges[n]; if (!b.fall || b.fall > 4) continue; b.fall += dt; const f = b.fall; b.b.rotation.x = -Math.min(.9, f * f * .16); b.b.rotation.y = f * .1; b.b.position.y = -(Math.max(0, f - .8) ** 2) * .75; b.b.position.z = -f * f * .35; if (f > 4) b.b.visible = false; }
      // 灯りと雨と音
      const fl = 1 + Math.sin(time * 11) * .035 + Math.sin(time * 23) * .03; if (burning) { burning += dt; const k = Math.min(1, burning / 2.4), [hx, hz] = D.hut; fire.scale.set(1, .25 + k * .75, 1); fire.tick(time); lamp.position.set(hx - 1.5, W.height(hx, hz) + 5, hz + 2.5); lamp.intensity = 46 * k * fl; lamp.distance = 60; lamp.color.set('#ff8f45'); } else { lamp.position.set(P.x + Math.sin(P.yaw) * .9, P.y + 3, P.z + Math.cos(P.yaw) * .9); lamp.intensity = (W.dark.dawn ? 0 : 14) * fl; lamp.distance = 30; lamp.color.set('#ffc78c'); }
      rain.tick(time, W.dark.far ? eye.copy(G.cam.position).setY(G.cam.position.y - 6) : W.uniforms.uHero.value); audio.roar = W.dark.dawn ? .6 : S.step === 'run' ? clamp(1.15 - (front - P.x) / 55, 0, 1) : S.step === 'hill' ? .35 : .1;
      if (lit > 1 && lit < 90) lit += dt * 3; if (lit) W.place().lamps.forEach((l, i) => { const v = i < lit; if (v && !l.visible && i) sfx('tick'); l.visible = v; });
      if (swim) { swim += dt; W.place().homes.forEach((h, i) => { const wet = W.place().level(h.position.x) > .8; if (!wet) return; h.userData.t = (h.userData.t || 0) + dt; const t = h.userData.t, go = i % 3 !== 1; h.position.y += ((go ? .2 : -.1) + W.height(h.userData.x, h.position.z) - h.position.y) * dt; if (go) { h.position.x -= dt * Math.min(2.2, t * .5); h.rotation.y += dt * .06; h.rotation.z = Math.sin(time + i) * .07; } }); }
    },
  };
}
