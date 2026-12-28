// 第六部 第二章「暗い道」の進行。第一章までの進行 one を包み、峠の下の二つの穴と、水の道を足す。操るのはコマとサザの二人で、「替」で入れかわる
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import * as M4 from './models4.js';
import * as M14 from './models14.js';
import * as M16 from './models16.js';
import * as M18 from './models18.js';
import * as M19 from './models19.js';
import { KUCHI, FACES, HORA, TOMOSHI, ana, gumi, haba, mat, yokoOuter } from './yokoana.js';
import { HITO } from './story18.js';
import { T19 as T, MIZU, KUMI, RESULT2, yubi } from './story19.js';
import { audio, sfx } from './audio.js';
import { $, ui, say, ask, toast, banner, fade, wait, startSeno, startOke, nozo, startNozo, sayNozo, endNozo } from './ui.js';
const hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const FOLK = ['gen2', 'tobi2', 'tsugumi2', 'suzuri2', 'kozo2', 'koma2', 'saza2'], STEPS = ['hajime', 'hori', 'kumu', 'tasu', 'kabe', 'mizu', 'sodan', 'done'], ID = { koma: 'koma2', saza: 'saza2' }, OTHER = { koma: 'saza', saza: 'koma' }, SG = { koma: 1, saza: -1 }, KS = ['koma', 'saza'];
const START = { koma: [.2, 62.4, Math.PI], saza: [-.2, -62.4, 0] }, FUDA = { koma: { x: 3.4, z: 64 }, saza: { x: -3.4, z: -64 } }, OKE = { kami: { x: 4.2, z: -60.4, r: -1.57 }, nomi: { x: -4.2, z: -58.4, r: 1.57 }, kabe: { x: 1.5, z: 36.6, r: -1.57 }, oku: { x: -.9, z: 27.2, r: 0 } };
const SPAWN = [['3', .6, 48], ['3', -1, 42], ['4', .4, 38], ['3', .8, 34.5], ['3', -.6, -48], ['4', .8, -43], ['3', -.8, -38], ['4', 0, -34.5]], NOTE = { hori: 2, kumu: 1 };

export function tunnel2(G, one) {
  const { P, npc, scene } = G, S7 = () => G.S.tun2, mine = () => W.area === 'yokoana', H = (x, z) => W.height(x, z), ally = one.ally;
  const fresh = () => ({ step: 'hajime', met: [], who: 'koma', at: { koma: [...START.koma], saza: [...START.saza] }, hotta: { koma: 0, saza: 0 }, zure: [], miss: 0, kazu: [], kumi: [], swaps: 0, fail: 0, mizu: null });
  const st = () => S7() || fresh(), step = () => st().step, past = k => STEPS.indexOf(step()) >= STEPS.indexOf(k), ready = () => G.S.tun1?.step === 'done' || !!S7(), who = () => st().who, mate = () => ID[OTHER[who()]], pol = () => G.S.tun1?.pol || 'koma', round = () => st().met.includes('tegami') ? 2 : 1;
  const set = new THREE.Group(), anims = []; set.visible = false; scene.add(set);
  const at = (n, x, z, y) => { const c = npc[n]; c.hide = false; c.x = x; c.z = z; c.yaw = c.vy = c.base = y; c.y = null; c.deck = false; c.v = 0; }, stand = (x, z, y) => { P.x = x; P.z = z; P.yaw = y; P.y = H(x, z); }, two = (a, b) => { a.yaw = a.vy = a.base = Math.atan2(b.x - a.x, b.z - a.z); };
  const run = (dur, fn, end) => anims.push({ t: 0, dur: ui.fast ? .05 : dur, fn, end }), anim = (dur, fn) => new Promise(r => run(dur, fn, r)), fast = ms => wait(ui.fast ? 1 : ms), deck = (x, z) => {   // 直したあとの、橋と板の高さ
    const h = H(x, z), k = mine() ? naosu() : null, q = Math.abs(z) - HORA.s - 1, s = Math.sign(z); if (k === 'mata' && Math.abs(x - .4) < 1.56 && Math.abs(q) < 5.2) return Math.max(h, H(.4, s * (HORA.s + 1)) + .33 + .72 * Math.cos(q / 5.4 * 1.5708)); if (k === 'toi' && Math.abs(x - .4) < 1.8 && Math.abs(q) < 3.1) return Math.max(h, H(.4, s * (HORA.s + 1)) + .15); return h;
  }, floor = (x, z, e) => mine() ? deck(x, z) : one.floor(x, z, e);
  let made = 0, held = false, was = false, kaeT = 0, scope = null, tomo, hada, oke, fuda, miz, mina, naoshi, nami, hint = 0; const lamps = [], kabe = [], marks = {}, hashi = [], bowa = [], arms = new Map();

  // ---- 当たり判定 ----
  function move(e, nx, nz, r, hero) {
    if (!mine()) return one.move(e, nx, nz, r, hero); const out = (x, z) => Math.max(yokoOuter(x, z), G.boss && hero ? Math.abs(z) - HORA.s - 9.5 : -9) + r * .6 - .3, bad = (x, z) => out(x, z) > 0 && out(x, z) > out(e.x, e.z) - .001 || naosu() === 'mata' && Math.abs(deck(x, z) - deck(e.x, e.z)) > .3;
    if (bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { const X = nx, Z = nz, w = hyp(nx - e.x, nz - e.z) * .8, q = [[e.x + w, Z], [e.x - w, Z], [X, e.z + w], [X, e.z - w]].find(([a, b]) => !bad(a, b)); [nx, nz] = q || [e.x, e.z]; } } const push = (c, R) => { const dx = nx - c.x, dz = nz - c.z, d = hyp(dx, dz) || .01; if (d < R) { nx = c.x + dx / d * R; nz = c.z + dz / d * R; } };
    if (!G.boss) { for (const k of KS) push(FUDA[k], .4 + r); for (const k in OKE) if (oke?.[k].visible) push(OKE[k], .42 + r); if (hero) for (const k of FOLK) if (!npc[k].hide) push(npc[k], k === 'suzuri2' ? .95 : .75); }
    if (out(nx, nz) > 0 && out(nx, nz) > out(e.x, e.z)) { nx = e.x; nz = e.z; } e.x = nx; e.z = nz;
  }

  // ---- 作るのは一度だけ ----
  function init() {
    if (made++) return; const put = (g, x, z, ry = 0, y) => { g.position.set(x, y ?? H(x, z), z); g.rotation.y = ry; set.add(g); return g; }, each = f => Object.fromEntries(KS.map(k => [k, f(k, SG[k])]));
    tomo = each((k, s) => TOMOSHI.map(q => put(M19.makeTomoshi(), 0, s * q))); hada = each((k, s) => put(M19.makeHada(), 0, s * 31, s > 0 ? 0 : Math.PI)); fuda = each((k, s) => put(M16.makeFuda(['野帳をめくる', '外へ']), FUDA[k].x, FUDA[k].z, s > 0 ? -.5 : Math.PI - .5));
    for (const s of [1, -1]) for (const [q, d] of [[57.2, 1], [48.4, -1], [37.8, 1], [33.8, -1]]) kabe.push(put(M19.makeKabeakari(), d * (haba(q) - .28), s * q, d > 0 ? -1.57 : 1.57)); for (const k of KS) for (const d of [-1, 1]) { const a = put(M16.makeAkari('#ffc070', 3), HORA.x + d * 6.1, SG[k] * (HORA.s + 3.4), 0, 2.4); a.k = k; kabe.push(a); }
    oke = Object.fromEntries(Object.entries(OKE).map(([k, p]) => [k, put(M19.makeMizuba(KUMI[k].mae ? 'izumi' : k), p.x, p.z, p.r)])); for (const k in OKE) { marks[k] = put(M.makeMarker(), OKE[k].x, OKE[k].z); } for (const k of KS) marks['oku' + k] = put(M.makeMarker(), 0, SG[k] * 33); for (const k in marks) { marks[k].beam.scale.y = .13; marks[k].children[0].visible = false; }
    miz = M19.makeMizuchi(); set.add(miz.group); mina = each((k, s) => put(M19.makeMinamo(), HORA.x, s * HORA.s, 0, -1)); naoshi = Object.fromEntries(Object.keys(MIZU).map(q => [q, each((k, s) => { const g = M19.makeNaoshi(q); g.visible = false; g.traverse(m => { if (m.material?.vertexColors) m.material = mat; }); return q === 'mage' ? put(g, -1.7, s * 25.6, s > 0 ? .95 : Math.PI + .95) : put(g, q === 'toi' || q === 'mata' ? .4 : 1.4, s * (HORA.s + (q === 'wake' ? -.2 : 1)), s > 0 ? 0 : Math.PI); })]));
    for (let i = 0; i < 4; i++) { const g = M19.makeHashira(), r = M18.makeWa('#3f8ba6'); g.visible = r.visible = false; set.add(g, r); hashi.push({ on: false, g, r }); } nami = M19.makeNami(); nami.visible = false; set.add(nami); for (let i = 0; i < 3; i++) { const l = new THREE.PointLight('#ffffff', 0, 20, 1.2); l.visible = false; scene.add(l); lamps.push(l); }
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.12, 6, 5), new THREE.MeshBasicMaterial({ color: '#e6f6fa' })); m.visible = false; set.add(m); bowa.push(m); }
  }
  // 右手にはポルかハルの白い棒、左手には灯り
  function arm(h, kind) {
    let w = arms.get(h); if (!w) { const hold = m => { m.rotation.set(.55, 0, 0); m.scale.setScalar(.92); m.position.set(0, -.98, -.52); h.armR.add(m); return m; }, a = new THREE.Group(), l = M4.makeLantern(), g = M16.makeAkari('#ffc45e', 1.3); l.scale.setScalar(.72); a.add(l, g); a.position.set(0, -.74, .06); h.armL.add(a); w = { pol: hold(M14.makeOldPole()), shiro: hold(M18.makeShiro()), a }; arms.set(h, w); }
    w.pol.visible = kind === 'pol'; w.shiro.visible = kind === 'shiro'; w.a.visible = !!kind;
  }
  const hands = () => { arm(G.hero, pol() === who() ? 'pol' : 'shiro'); for (const q of KS) arm(npc[ID[q]].h, pol() === q ? 'pol' : 'shiro'); };
  const heroOf = () => { if (mine()) { G.setHero(ID[who()]); held = true; hands(); } else if (held) { held = false; for (const w of arms.values()) w.pol.visible = w.shiro.visible = w.a.visible = false; if (W.area !== 'harukawa' && W.area !== 'mukou') one.hero?.(); else if (W.area === 'mukou') one.place(); } };
  function mood() { const D = W.dark; D.dawn = D.moon = D.far = D.haze = D.dusk = D.mist = 0; D.night = D.ana = 1; audio.theme = 19; audio.rain = audio.roar = 0; audio.brook = past('mizu') ? .5 : step() === 'kabe' ? .25 : .08; audio.battle = false; }
  const naosu = () => past('done') ? st().mizu : null;
  function dig() { const S = st(); for (const k of KS) { const open = past('mizu'), n = open ? 3 : clamp(S.hotta[k], 0, 2); ana[k].face = FACES[n]; ana[k].open = open; const q = gumi[k]; q.sec.forEach((g, i) => { g.visible = i < n; }); q.hora.visible = open; const h = hada[k]; h.visible = !open; h.position.z = SG[k] * (FACES[n] - .1); h.mark.visible = h.hole.visible = false; mina[k].visible = open; } }
  function sync() {
    const S = st(), s = S.step; dig(); for (const k in OKE) { const b = KUMI[k]; oke[k].visible = !!b.mae || past('kumu') && !past('mizu'); marks[k].visible = s === 'kumu' && !S.kumi.includes(k); oke[k].mizu.position.y = .1 + b.ima * .055; } for (const k of KS) { const m = marks['oku' + k], z = SG[k] * (ana[k].face + 1.5); m.visible = s === 'hori' && S.hotta[k] < round() || s === 'kabe' && k === 'koma'; m.position.set(0, H(0, z), z); }
    for (const q in naoshi) for (const k of KS) naoshi[q][k].visible = naosu() === q; for (const a of kabe) if (a.k) a.visible = past('mizu'); miz.group.visible = nami.visible = false; for (const o of hashi) o.g.visible = o.r.visible = o.on = false; for (const m of bowa) m.visible = false; level(.5, .5, 1); hands();
  }
  const putMate = () => { const S = st(), o = OTHER[S.who], [x, z, y] = S.at[o]; at(ID[o], x, z, y || 0); npc[ID[S.who]].hide = true; };
  function enter() { if (!mine()) return one.enter(); init(); anims.length = 0; scope = null; kaeT = yukiF = 0; clearFx(); W.setSurvey(0, 0, 0, 300, 0, true); heroOf(); mood(); dig(); if (!(yokoOuter(P.x, P.z) < .3)) { const [x, z] = START[who()]; P.x = x; P.z = z; } for (const l of lamps) l.visible = true; }
  function folk() { at('gen2', -2.7, 59.4, 1.2); at('tobi2', 2.5, 57.6, -.5); at('tsugumi2', -1.9, 63.6, 2.4); at('suzuri2', 2.3, -63, Math.PI - .6); at('kozo2', 2.7, -58.6, Math.PI - .9); }
  function place() {
    const here = mine(); if (!here && was) { was = false; for (const k of FOLK) npc[k].hide = true; const D = W.dark; D.ana = D.night = 0; for (const l of lamps) l.visible = false; $('mz').hidden = true; $('bKae').hidden = true; } if (!here) heroOf(); one.place(); set.visible = here; if (!here) return;
    was = true; for (const k in npc) npc[k].hide = true; heroOf(); ally.on = false; ally.goal = null; mood(); sync(); G.pole.visible = false; if (step() === 'hajime') return; folk(); putMate();
  }
  // ---- 入れかわる ----
  const canSwap = () => mine() && G.mode === 'play' && st().met.includes('open') && !(P.dodge > 0) && !['tasu', 'sodan'].includes(step()) && kaeT <= 0;
  const yet = k => Object.keys(KUMI).filter(q => KUMI[q].k === k && !st().kumi.includes(q));
  const needSwap = () => { const S = st(), s = S.step, w = S.who, b = G.boss; return b?.kind === 'mizu' ? b.side !== w : s === 'hori' ? S.hotta[w] >= round() : s === 'kumu' ? !yet(w).length : s === 'kabe' ? w === 'saza' : false; };
  function change() { const S = S7(), a = S.who, b = OTHER[a]; S.at[a] = [P.x, P.z, P.yaw]; S.who = b; S.swaps++; const [x, z, y] = S.at[b]; stand(x, z, y || 0); P.kx = P.kz = P.mx = P.mz = 0; P.swing = P.combo = P.comboT = 0; P.buffered = false; P.inv = Math.max(P.inv, .5); for (const f of G.foes) if (f.st !== 'dead' && f.st !== 'idle' && hyp(f.x - x, f.z - z) > 18) { f.st = 'idle'; G.clearTele(f); } kaeT = .5; heroOf(); putMate(); sfx('paper'); }
  function swap() {
    if (!mine()) return one.swap(); if (!canSwap()) return; if (G.boss) { change(); clearFx(); G.cutTo(null); const b = G.boss; G.view.yaw = Math.atan2(P.x - HORA.x, P.z - SG[who()] * HORA.s); if (b.side === who()) emerge(b); return; }
    G.act(async () => { await fade(true); change(); G.view.yaw = P.yaw + Math.PI; G.cutTo(null); await fade(false); await arrive(); });
  }
  async function arrive() { const S = S7(); if (S.who === 'saza' && S.step === 'hori' && !S.met.includes('kasane')) { S.met.push('kasane'); two(npc.kozo2, P); two(npc.suzuri2, P); await talk(T.kasane); G.cutTo(null); toast(T.kasaneT); } }

  // ---- 場面 ----
  const cam = (a, b, snap = true) => G.setCut(...a, ...b, snap), far = v => G.tall ? v * 1.35 : v;
  function shot(c) {   // 顔の正面を、人にさえぎられない向きから写す
    const L = G.tall ? 4 : 3.3, y = H(c.x, c.z), all = FOLK.map(k => npc[k]).filter(n => !n.hide && n !== c).concat(c === P ? [] : [P]).map(n => [n.x, n.z, .66]), near = [...KS.map(k => [FUDA[k].x, FUDA[k].z, .5]), ...Object.keys(OKE).filter(k => oke[k].visible).map(k => [OKE[k].x, OKE[k].z, .4])]; let best = 1e9, A = 0; const Y0 = c !== P && hyp(P.x - c.x, P.z - c.z) < 5 ? Math.atan2(P.x - c.x, P.z - c.z) : c.yaw;
    for (let i = -10; i <= 10; i++) { const o = i * .13, a = Y0 + o, X = Math.sin(a), Y = Math.cos(a); let s = Math.abs(Math.abs(o) - .4) + (c === P || c === npc.koma2 || c === npc.saza2 ? Math.max(0, wrap(a - c.yaw) - .05) * 2.4 : 0) + Math.max(0, yokoOuter(c.x + X * L, c.z + Y * L) + .2) * 3; if (!past('mizu') && Math.abs(c.z + Y * L) < ana[c.z > 0 ? 'koma' : 'saza'].face + .35) s += 30; for (const [x, z, r] of [...all, ...near]) { const t = clamp((x - c.x) * X + (z - c.z) * Y, 0, L + .4), d = hyp(x - c.x - X * t, z - c.z - Y * t); if (t > .3 && d < r) s += (r - d) * 9 * (t / L + .3); s += Math.max(0, 1.5 - hyp(x - c.x - X * L, z - c.z - Y * L)) * .9; const u = L + .1 - t; if (r === .66 && t > .3) s += u < .25 ? Math.max(0, 1.2 - d) * 3 : Math.max(0, (G.tall ? .32 : .62) - Math.max(0, d - .55) / u) * 3.2; } if (s < best) { best = s; A = a; } }
    cam([c.x + Math.sin(A) * L, y + 1.85, c.z + Math.cos(A) * L], [c.x, y + (G.tall ? 1 : 1.2) - (c === npc.suzuri2 ? .1 : 0), c.z]);
  }
  const self = () => shot(P), person = k => k === ID[who()] ? P : npc[k];
  async function talk(lines, view) { let was_ = ''; for (const [w, t] of lines) { const q = w === 'self' ? ID[who()] : w, k = q === 'me' ? was_ : q === 'pol2' ? ID[pol()] : q; if (q === 'me' && view) { was_ = ''; view(); } else if (k !== was_) { was_ = k; const c = person(k); if (c && (c === P || !c.hide)) shot(c); } await say([[q, t]]); } }
  const hiroba = k => { const s = SG[k]; cam([s * (G.tall ? 1.8 : 3), G.tall ? 3.3 : 3, s * (KUCHI + (G.tall ? 5 : 4.2))], [s * -.2, G.tall ? .7 : 1, s * (KUCHI - 1.2)]); }, oku = (k, d = 6.4) => { const s = SG[k], z = s * (ana[k].face + far(d)); cam([s * .9, 2.5, z], [0, 1.25, s * ana[k].face]); }, sotoe = k => { const s = SG[k], f = ana[k].face; cam([s * -.8, 1.9, s * (f + .9)], [0, 1.55, s * KUCHI]); };
  const horaCam = (k, up = 1) => { const s = SG[k]; cam([HORA.x - 2.6, 3.5 * up, s * (HORA.s + 6.9)], [HORA.x + .4, G.tall ? .1 : .6, s * (HORA.s - 1.5)]); };
  const back = async (x, z, y, msg) => { await fade(true); stand(x, z, y); G.view.yaw = y + Math.PI; place(); G.cutTo(null); await fade(false); if (msg) toast(msg); };
  const face = (k, d = 2.6, x = 0) => [x, SG[k] * (ana[k].face + d), k === 'koma' ? Math.PI : 0];
  async function start() { await fade(true); G.S.tun2 = fresh(); await say(T.start); stand(...START.koma); await wait(30); G.view.yaw = 0; G.enterArea('yokoana'); await open(); }
  async function open() {
    const S = S7(), mieru = v => { G.hero.gone = !!v; npc.gen2.hide = npc.tobi2.hide = !!v; }; S.who = 'koma'; heroOf(); for (const k of FOLK) npc[k].hide = true; dig(); const f = ana.koma.face; stand(-.5, f + 2.2, .25); at('gen2', .95, f + 2.9, -2.2); at('tobi2', -1.35, f + 4.5, 2.6); two(npc.gen2, P); two(npc.tobi2, P);
    cam([.9, 2.5, 63.6], [0, 1.5, 44]); await fade(false); await banner('第六部　むこうの槌', '第二章　暗い道', 3200); mieru(1); sotoe('koma'); await say(T.open.slice(0, 1)); mieru(0); await talk(T.open.slice(1, 3)); mieru(1); cam([.6, 1.5, f + 1.1], [0, 1.9, 46]); await say(T.open.slice(3, 4)); mieru(0); await talk(T.open.slice(4, 7)); oku('koma', 7); await say(T.open.slice(7, 8)); await talk(T.open.slice(8));
    await fade(true); S.step = 'hori'; S.met.push('open'); S.at = { koma: [...START.koma], saza: [...START.saza] }; stand(...START.koma); place(); two(npc.tsugumi2, P); two(P, npc.tsugumi2); self(); await fade(false); await talk(T.open2); G.gain(80); G.S.hp = G.maxHp(); await back(...START.koma, T.kasaneT);
  }

  // ---- 後ろの二つの灯りを重ねる。のぞく人のほうが、左右に動く ----
  function peep(k) { const s = SG[k], z = s * (ana[k].face + 1.15), x = (st().hotta[k] % 2 ? -1 : 1) * s * (1.15 + Math.random() * .4); scope = { k, x, z, s, v: 0, t: 0, off: x, sg: -s, ok: st().hotta[k] ? .055 : .075, fov: 30 }; G.hero.gone = true; W.uniforms.uHero.value.set(0, -99, 0); look(); }
  function look() { const o = scope, y = H(0, o.z) + 1.93; cam([o.x, y, o.z], [o.x * .25, H(0, o.s * TOMOSHI[0]) + 1.9, o.s * TOMOSHI[0]]); }
  function unpeep() { if (!scope) return; scope = null; G.hero.gone = false; G.cam.fov = G.tall ? 62 : 52; G.cam.updateProjectionMatrix(); }
  function stepPeep(dt) {
    const o = scope; if (!o) return; const d = nozo.on ? nozo.dir : 0; o.t = d ? o.t + dt : 0; const want = d * o.sg * Math.min(1.3, .1 + o.t * .9); o.v += (want - o.v) * Math.min(1, dt * 12); if (Math.abs(o.v) > .004) o.x = clamp(o.x + o.v * dt, -1.75, 1.75); o.off = o.x; look(); o.fov += (clamp(7 + Math.abs(o.x) * 17, 8, 30) * (G.tall ? 1.35 : 1) - o.fov) * Math.min(1, dt * 1.8); G.cam.fov = o.fov; G.cam.updateProjectionMatrix();
    if (nozo.on) { const a = Math.abs(o.off), L = pol() === o.k ? T.kasaP : T.kasaN; sayNozo(a > .7 ? L.far : a > .2 ? L.near : a > o.ok ? L.hai : L.ok); }
  }
  const mannaka = () => { G.mode = 'survey'; const o = scope; return startNozo(HITO[o.k] + 'がふり返る', T.kasaneru, T.kasaneH, () => { if (Math.abs(o.off) < o.ok) { sfx('good'); endNozo(); } else { S7().miss++; sfx('hurt'); sayNozo(T.mada); } }, 'ここ！').then(() => { G.mode = 'talk'; }); };
  async function tsuki(k, name, unit, need, up) {   // のみを打つ
    const h = hada[k], s = SG[k], f = ana[k].face; stand(...face(k, 1.5, s * -.75)); two(P, { x: 0, z: s * f }); cam([s * far(2.6), 2.5, s * (f + far(5.2))], [0, G.tall ? .4 : .7, s * f]); h.mark.visible = true; G.mode = 'survey';
    const r = await startSeno(name, need, unit, (q, v) => { P.swing = P.swingMax = .42; P.combo = 0; P.struck = true; if (!v) return; h.hole.visible = true; h.hole.scale.setScalar(Math.max(.01, q * up)); G.burst(0, 1.4, s * (f + .5), '#a39b8f', 14, 4, 4); G.shake(.14); }, T.horiW); G.mode = 'talk'; return r;
  }
  const horu = () => G.act(async () => {
    const S = S7(), k = S.who, i = S.hotta[k]; quiet(P.z, 40); await fade(true); peep(k); await fade(false); await mannaka(); S.zure.push(Math.round(Math.abs(scope.off) * 1000)); await fast(450); await fade(true); unpeep(); stand(...face(k, 1.7, .2 * SG[k])); hada[k].mark.visible = true; self(); await fade(false); await talk(T.ato[k][i]);
    await tsuki(k, T.hori[k], T.horiU, 3, 1); G.gain(90); await fade(true); S.hotta[k]++; G.S.food = Math.max(G.S.food, 2); await wait(ui.fast ? 1 : 500); stand(...face(k)); place(); oku(k, 8); await fade(false); sfx('settle'); await banner(T.hotta[i], `${HITO[k]}の穴　${30 + i * 3}メートル`, 2000);
    if (S.hotta[OTHER[k]] < round()) return void await back(...face(k, 4), T.kae); await (round() === 1 ? tegami : awanai)();
  });
  const quiet = (z, r = 16) => { for (const f of G.foes) if (f.st !== 'dead' && Math.abs(f.z - z) < r) G.settle(f, true); };
  const yard = async (list, x = .3) => { const S = S7(); await fade(true); S.who = 'koma'; S.at.saza = face('saza', 4); stand(x, 60.6, Math.PI - .5); place(); for (const [n, a, b] of list) at(n, a, b, 0); for (const [n] of list) two(npc[n], P); hiroba('koma'); await fade(false); };
  // ---- 届いた数を、足す ----
  async function tegami() {
    const S = S7(); await yard([['gen2', -1.7, 59.2], ['tsugumi2', 1.9, 61.6], ['tobi2', 1.5, 58.8]]); sfx('paper'); await talk(T.tegami, () => hiroba('koma')); await say(T.tegamiF[G.S.tun1?.fumi] || T.tegamiF.suuji); await talk(T.tashi);
    for (;;) { hiroba('koma'); const r = await ask(T.tashiA, T.tashiQ); if (r === '40') break; sfx('hurt'); S.miss++; await talk(T.tashiNo[r]); } sfx('good'); await talk(T.tashi2, () => hiroba('koma')); S.met.push('tegami'); G.gain(100); G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); S.at.saza = face('saza', 4); await back(...face('koma', 4), 'もう十日ぶん。奥で、灯りを重ねよう');
  }
  async function awanai() {
    const S = S7(); await yard([['gen2', -1.7, 59.2], ['tsugumi2', 1.9, 61.6], ['tobi2', 1.5, 58.8]]); sfx('paper'); const v = () => hiroba('koma'); await talk(T.awa, v); await talk(T.awaF[G.S.tun1?.fumi] || T.awaF.suuji, v); await talk(T.awa2, v); S.step = 'kumu'; G.gain(120); S.at.saza = [...START.saza]; await back(...START.koma, T.kumuT);
  }
  // ---- 桶で、水を測る ----
  const kumu = k => G.act(async () => {
    const S = S7(), p = OKE[k], b = KUMI[k], g = oke[k]; quiet(P.z, 14); await fade(true); marks[k].visible = false; for (const q of ['kozo2', 'suzuri2']) if (hyp(npc[q].x - p.x, npc[q].z - p.z) < 4.6) npc[q].hide = true; const a = Math.atan2(-p.x, SG[b.k] * (k === 'oku' ? 60 : Math.abs(p.z) + (b.mae ? -.4 : 1)) - p.z), x = p.x + Math.sin(a) * 1.15, z = p.z + Math.cos(a) * 1.15; stand(x, z, 0); two(P, p); const v = () => cam([p.x + Math.sin(a + 1.35) * far(3.2), H(x, z) + 2.1, p.z + Math.cos(a + 1.35) * far(3.2)], [lerp(x, p.x, .5), H(x, z) + (G.tall ? .5 : .75), lerp(z, p.z, .5)]); v(); await fade(false);
    G.mode = 'survey'; g.mizu.position.y = .06; g.now = 1; S.kazu.push(await startOke(b.name, T.oke)); g.now = 0; G.mode = 'talk'; g.mizu.position.y = .1 + b.ima * .055; S.kumi.push(k); sfx('settle'); v(); await banner(b.name, `前は${yubi(b.mae)}。いまは${yubi(b.ima)}`, 2200); if (b.mae) { const n = npc[T.kumu[k][0][0]]; at(n === npc.kozo2 ? 'kozo2' : 'suzuri2', x + Math.sin(a) * 1.5 - SG[b.k] * .4, z + Math.cos(a) * 1.5, 0); two(n, P); two(P, n); } await talk(T.kumu[k], v); G.gain(60);
    if (S.kumi.length < 4) return void await back(x, z, Math.atan2(p.x - x, p.z - z), yet(S.who).length ? 'もうひとつ、水の出ている所がある' : T.kumuK.replace('{x}', HITO[OTHER[S.who]])); S.step = 'tasu'; await tasu();
  });
  async function tasu() {
    const S = S7(); await yard([['gen2', -2.4, 59.6], ['saza2', 1.7, 60], ['kozo2', .9, 58.3], ['tsugumi2', -1.3, 62.6]], -.5); two(P, npc.saza2); const v = () => hiroba('koma'); await talk(T.tasu, v); for (;;) { v(); const r = await ask(T.tasuA, T.tasuQ); if (r === 'ana') break; sfx('hurt'); S.miss++; await talk(T.tasuNo[r]); } sfx('good'); v(); await say(T.tasu2.slice(0, 1)); await talk(T.tasu2.slice(1)); S.step = 'kabe'; G.gain(160); G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); S.at.saza = face('saza', 3); await back(...START.koma, '奥の壁に、さぐり穴をあけよう');
  }
  // ---- さぐり穴の先 ----
  const kabeA = () => G.act(async () => {
    const S = S7(); quiet(P.z, 40); await fade(true); stand(...face('koma', 1.7)); at('gen2', -1.6, ana.koma.face + 4.6, Math.PI); npc.tobi2.hide = true; self(); await fade(false); await talk(T.kabe); await tsuki('koma', T.saguriN, T.saguriU, 2.4, .28); const v = () => cam([far(2.2), 2.2, ana.koma.face + far(4.4)], [0, 1.2, ana.koma.face]); v(); await say(T.kabe2.slice(0, 1)); self(); await say(T.kabe2.slice(1, 2)); v(); sfx('steam'); await say(T.kabe2.slice(2, 3)); self(); await say(T.kabe2.slice(3)); await hiraku(); await tatakai();
  });
  async function hiraku() {
    const S = S7(), h = hada.koma; oku('koma', 6); sfx('slam'); G.shake(.6); await anim(.9, k => { h.position.x = Math.sin(k * 60) * .05; if (Math.random() < .5) G.burst(Math.random() * 3 - 1.5, 1 + Math.random() * 2, ana.koma.face + .5, '#a39b8f', 8, 5, 4); }); h.position.x = 0; await fade(true); S.hotta = { koma: 3, saza: 3 }; S.step = 'mizu'; S.at = { koma: [.4, HORA.s + 8.4, Math.PI], saza: [.4, -HORA.s - 8.4, 0] }; stand(...S.at.koma); place(); for (const n of ['gen2', 'tobi2', 'tsugumi2', 'suzuri2', 'kozo2']) npc[n].hide = true; mood(); horaCam('koma', 1.2); await fade(false); await say(T.aita); await fade(true); horaCam('saza', 1.1); await fade(false); await say(T.aita2.slice(0, 1)); shot(npc.saza2); await say(T.aita2.slice(1, 2)); horaCam('saza', 1.1); await say(T.aita2.slice(2));
    await fade(true); horaCam('koma', 1.1); await fade(false); run(3, k => { level(.5 + .4 * k, .5 - .4 * k, 1); }); sfx('gulp'); await say(T.mizu.slice(0, 1)); while (anims.length) await wait(20); audio.battle = true; await say(T.mizu.slice(1));
  }

  // ---- 敵 ヤミヨリ、イワツララ ----
  const clampS = z => Math.sign(z) * Math.min(55, Math.abs(z));   // 口の広場へは、出てこない
  const POWER = { ...one.POWER, 3: { hp: 210, exp: 66 }, 4: { hp: 230, exp: 74 } }, makeFoe = k => k === '3' ? M19.makeYamiyori() : k === '4' ? M19.makeTsurara() : one.makeFoe(k), tip = (k, t) => { if (!G.S.tips[k]) { G.S.tips[k] = 1; toast(t); } };
  function stepFoe(f, dt, d, active, safe) {
    if (f.kind !== '3' && f.kind !== '4') return one.stepFoe(f, dt, d, active, safe); let nx = f.x, nz = f.z, sx = 1, sy = 1; f.bold = true; const time = W.uniforms.uTime.value, a = Math.atan2(P.x - f.x, P.z - f.z), turn = r => { f.yaw += wrap(a - f.yaw) * Math.min(1, dt * r); }, go = (dir, v) => { nx += Math.sin(dir) * v * dt; nz += Math.cos(dir) * v * dt; }, busy = () => G.foes.filter(o => ['wind', 'rush'].includes(o.st)).length >= 2, same = f.z * P.z > 0 && Math.abs(P.z) < 54.5;
    if (f.kind === '3') {   // 灯りを向けると、すくむ。背中を見せると、よってくる
      const lit = same && d < 6.4 && Math.abs(wrap(a + Math.PI - P.yaw)) < .72; f.lit = clamp((f.lit || 0) + (lit ? dt * 5 : -dt * 3), 0, 1); f.esc = Math.max(0, (f.esc || 0) - dt);
      switch (f.st) {
        case 'idle': f.yaw += dt * .6 * Math.sin(time * .5 + f.hz); if (hyp(f.x - f.hx, f.z - f.hz) > 2) go(Math.atan2(f.hx - f.x, f.hz - f.z), 1.6); if (active && same && d < 11) { f.st = 'chase'; f.t = .8; } break;
        case 'chase': turn(7); if (!active || !same || d > 19) { f.st = 'idle'; break; } if (lit && !f.esc) { f.st = 'tired'; f.t = 2.6; sfx('poke'); tip('yamiyori', T.yami); break; } go(a + (d < 3.4 ? 1.1 * Math.sign(f.hx || 1) : 0), d > 2.4 ? 4.2 : 1); if (f.t <= 0 && d < 3.4 && !lit && !busy()) { f.st = 'wind'; f.t = .7; sfx('warn'); } break;
        case 'wind': turn(6); sy = .72; sx = 1.14; G.showLane(f, 1.5, 4.6); if (lit) { f.st = 'tired'; f.t = 3; G.clearTele(f); sfx('good'); G.num(f.x, f.y + 1.7, f.z, '照らした！', 'c'); break; } if (f.t <= 0) { f.st = 'rush'; f.t = .36; f.hit = false; G.clearTele(f); sfx('dodge'); } break;
        case 'rush': go(f.yaw, 12.5); f.lift = Math.sin(clamp(f.t / .36, 0, 1) * 3.14) * .7; if (!f.hit && d < f.r + .62) { f.hit = true; G.hurtHero(19, f.x, f.z); } if (f.t <= 0) { f.st = 'chase'; f.t = 1.3; f.esc = .6; } break;
        case 'tired': sx = 1.12; sy = .7 + Math.sin(time * 40) * .03; if (f.t <= 0) { f.st = 'nige'; f.t = .55; f.dir = a + (Math.random() < .5 ? .5 : -.5); sfx('dodge'); } break;
        case 'nige': go(f.dir, 11); sy = .8; if (f.t <= 0) { f.st = 'chase'; f.t = .9; f.esc = 1.1; } break;   // 足もとをすりぬけて、背中がわへ回る
        default: if (f.t <= 0) { f.st = 'chase'; f.t = .5; }
      }
      const sq = f.st === 'tired'; f.m.eyes.forEach(e => { e.scale.set(1, sq ? .18 : 1 + Math.sin(time * 3) * .05, 1); }); f.m.kuchi.visible = !sq; return [nx, clampS(nz), sx, sy];
    }
    if (!f.onHit) f.onHit = () => { if (f.st === 'tired') return 0; G.num(f.x, f.y + 2.2, f.z, 'とどかない', 'i'); return 1; };   // 天井にいて、影だけが下を追ってくる
    const UP = 2.35; f.up ??= UP; switch (f.st) {
      case 'idle': f.up += (UP - f.up) * Math.min(1, dt * 3); if (active && same && d < 8) { f.st = 'chase'; f.t = 1.4; sfx('echo'); } break;
      case 'chase': f.up += (UP - f.up) * Math.min(1, dt * 4); if (!active || !same || d > 15) { f.st = 'idle'; G.clearTele(f); break; } go(a, Math.min(4.4, d * 4)); G.showRing(f, f.x, f.z, .9); if (f.t <= 0 && d < 1.2 && !busy()) { f.st = 'wind'; f.t = .62; sfx('warn'); tip('tsurara', T.tsurara); } break;
      case 'wind': f.up = UP + Math.sin(time * 60) * .05; G.showRing(f, f.x, f.z, 1.2); if (f.t <= 0) { f.st = 'rush'; f.t = .2; f.hit = false; } break;
      case 'rush': f.up = Math.max(0, f.t / .2 * UP); if (f.t <= 0) { f.up = 0; f.st = 'tired'; f.t = 3.4; G.clearTele(f); sfx('slam'); G.shake(.25); G.burst(f.x, f.y + .3, f.z, '#a39b8f', 16, 5, 4); if (d < 1.35) G.hurtHero(20, f.x + .01, f.z); } break;
      case 'tired': f.up = 0; sx = 1 + Math.max(0, f.t - 3.1) * .5; if (f.t <= 0) { f.st = 'chase'; f.t = 1.6; } break; default: if (f.t <= 0) { f.st = f.up < .1 ? 'tired' : 'chase'; f.t = 1; }
    }
    f.lift = f.up; f.m.core.visible = f.st === 'tired'; return [nx, clampS(nz), sx, sy];
  }

  // ---- 主 ミズチ。水のかたよりが、そのまま体力。打つたびに、行ったり来たりが小さくなる ----
  const BHP = 7200, OPEN = [3.6, 3.3, 3], WAIT = 12, floorOf = b => b.max * (2 - b.seg) / 3, inHora = (x, z, m = 0) => hyp(x - HORA.x, Math.abs(z) - HORA.s) < 6.6 - m;
  function clearFx() { one.clearFx(); if (!made) return; for (const o of hashi) { o.on = false; o.g.visible = o.r.visible = false; } nami.visible = false; nami.on = false; }
  function level(a, b, k) { mina.koma.y0 = lerp(mina.koma.y0 ?? .5, a, k); mina.saza.y0 = lerp(mina.saza.y0 ?? .5, b, k); for (const q of KS) { const v = mina[q].y0; mina[q].position.y = -.34 + v * .72; } const e = $('mz').querySelectorAll('i'); if (e[0]) { e[0].style.height = `${8 + mina.koma.y0 * 84}%`; e[1].style.height = `${8 + mina.saza.y0 * 84}%`; } }
  const depth = (x, z) => mine() && past('mizu') && hyp(x - HORA.x, Math.abs(z) - HORA.s) < 7.4 ? mina[z > 0 ? 'koma' : 'saza'].position.y - H(x, z) : 0;
  function startBoss() { P.chan = null; const z = SG.koma * (HORA.s - 1.5); G.boss = { kind: 'mizu', name: 'ミズチ', x: HORA.x + 1, z, y: H(HORA.x, z), bx: HORA.x + 1, bz: z, yaw: 0, st: 'in', t: 1, max: BHP, hp: BHP, r: 1.15, hitT: 0, seg: 0, side: 'koma', n: 0, op: 0, hidden: true, free: true, wait: WAIT, warn: 0, job: null, h: -1.5, muki6: { x: HORA.x, z }, onHit() { if (this.st === 'open') return 0; if (this.warn <= 0) { this.warn = .8; G.num(this.x, this.y + 3, this.z, T.hajiku, 'i'); } return 1; } }; hint = 0; $('mz').hidden = false; }
  function emerge(b) { const s = SG[b.side], c = { x: HORA.x, z: s * (HORA.s - .6) }; let best = -9; for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, r = 1 + Math.random() * 3.6, x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, d = hyp(x - P.x, z - P.z), v = -Math.abs(d - 4.8); if (v > best) { best = v; b.bx = x; b.bz = z; } } b.x = b.bx; b.z = b.bz; b.y = H(b.x, b.z); b.yaw = Math.atan2(P.x - b.x, P.z - b.z); b.st = 'in'; b.t = b.t0 = .85; b.hidden = true; b.free = false; b.job = null; b.h = -1.6; sfx('gulp'); G.burst(b.x, b.y + .3, b.z, '#cfeaf2', 22, 4, 5); }
  const dive = b => { b.st = 'dive'; b.t = .7; b.hidden = true; b.job = null; G.clearTele(b); clearFx(); sfx('steam'); };
  const flip = b => { b.side = OTHER[b.side]; b.wait = WAIT; b.st = 'away'; b.hidden = b.free = true; if (b.side !== who()) { toast(T.nige.replace('{x}', HITO[b.side])); sfx('warn'); } else { toast(T.kita); emerge(b); } };
  function stepBoss(b, dt) {
    if (b.kind !== 'mizu') return one.stepBoss(b, dt); const live = G.mode === 'play', time = W.uniforms.uTime.value, S = st(), amp = .12 + .38 * b.hp / b.max; b.hitT = Math.max(0, b.hitT - dt); b.warn -= dt; level(.5 + (b.side === 'koma' ? amp : -amp), .5 + (b.side === 'saza' ? amp : -amp), Math.min(1, dt * 1.6)); { const e = $('mz').querySelectorAll('span'); e[0].classList.toggle('on', b.side === 'koma'); e[1].classList.toggle('on', b.side === 'saza'); }
    if (live && b.side !== who()) {   // むこうへ行っているあいだ、もう一人が水をかぶる
      if (b.st !== 'away') { b.st = 'away'; b.hidden = b.free = true; b.job = null; G.clearTele(b); } b.wait -= dt; b.muki6 = { x: HORA.x, z: SG[who()] * (HORA.s - 3) }; if (b.wait <= 0) { b.hp = Math.min(b.max * (3 - b.seg) / 3, b.hp + b.max * .04); toast(T.kabutta.replace('{x}', HITO[b.side])); b.side = who(); b.wait = WAIT; emerge(b); }
    } else if (live) {
      if (b.st === 'away') emerge(b); b.t -= dt; const d = hyp(P.x - b.x, P.z - b.z), a = Math.atan2(P.x - b.bx, P.z - b.bz), q = [1, .92, .84][b.seg]; if (hyp(b.x - P.x, b.z - P.z) > 1.2) b.muki6 = { x: b.x, z: b.z };
      if (b.st === 'in') { b.h = lerp(-1.6, 2.5, 1 - b.t / (b.t0 || 1)); b.yaw = a; G.showRing(b, b.bx, b.bz, 1.5); if (b.t <= 0) { G.clearTele(b); b.st = 'stalk'; b.t = .9 * q; b.hidden = false; b.h = 2.5; if (d < 1.6) G.hurtHero(15, b.x, b.z); } }
      else if (b.st === 'stalk') { b.yaw += wrap(a - b.yaw) * Math.min(1, dt * 5); b.h = 2.5 + Math.sin(time * 2.4) * .16; b.x += (b.bx + Math.sin(b.yaw) * .7 - b.x) * Math.min(1, dt * 5); b.z += (b.bz + Math.cos(b.yaw) * .7 - b.z) * Math.min(1, dt * 5); if (b.t <= 0) { const L = [['kami'], ['hashira', 'kami'], ['nami', 'kami', 'hashira', 'kami']][b.seg], k = L[b.n++ % L.length]; b.job = k; sfx('warn'); if (k === 'kami') { b.st = 'wind'; b.t = .95 * q; } else if (k === 'hashira') { b.st = 'hashira'; b.t = 0; b.c = 3 + b.seg; } else { b.st = 'nami'; b.t = .8; } } }
      else if (b.st === 'wind') { if (b.t > .3) { b.yaw += wrap(a - b.yaw) * Math.min(1, dt * 8); b.len = clamp(hyp(P.x - b.bx, P.z - b.bz) + 1.4, 3.4, 9); while (b.len > 3.2 && !inHora(b.bx + Math.sin(b.yaw) * b.len, b.bz + Math.cos(b.yaw) * b.len) && yokoOuter(b.bx + Math.sin(b.yaw) * b.len, b.bz + Math.cos(b.yaw) * b.len) > -.1) b.len -= .2; } b.h = 2.5 + (1 - b.t / .95) * .6; const o = b.o ||= {}; o.x = b.bx; o.z = b.bz; o.yaw = b.yaw; G.showLane(o, 2.2, b.len + .8); b.x = b.bx - Math.sin(b.yaw) * .5; b.z = b.bz - Math.cos(b.yaw) * .5; if (b.t <= 0) { b.st = 'lunge'; b.t = .26; b.hit = false; G.clearTele(o); sfx('dodge'); } }
      else if (b.st === 'lunge') { const k = 1 - Math.max(0, b.t) / .26; b.h = lerp(2.8, .5, k); b.x = b.bx + Math.sin(b.yaw) * b.len * k; b.z = b.bz + Math.cos(b.yaw) * b.len * k; if (!b.hit && hyp(P.x - b.x, P.z - b.z) < 1.5) { b.hit = true; G.hurtHero(24, b.bx, b.bz); } if (b.t <= 0) { b.st = 'open'; b.t = OPEN[b.seg]; b.y = H(b.x, b.z); sfx('slam'); G.shake(.4); G.burst(b.x, b.y + .4, b.z, '#a39b8f', 26, 6, 5); if (!hint++) toast('岩にかみついた！ いまだ'); } }
      else if (b.st === 'open') { b.h = .5; if (b.hp <= floorOf(b) && b.seg < 2) { b.hp = floorOf(b); b.seg++; b.n = 0; sfx('build'); G.shake(.4); G.burst(b.x, b.y + 1, b.z, '#cfeaf2', 40, 8, 6); b.nige = 1; if (b.seg === 2) toast(T.chiisai); dive(b); } else if (b.t <= 0) { b.op++; b.nige = b.seg > 0 && b.op % 2 === 0; dive(b); } }
      else if (b.st === 'dive') { b.h = lerp(-1.8, .8, Math.max(0, b.t) / .7); if (b.t <= 0) { if (b.nige) { b.nige = 0; flip(b); } else emerge(b); } }
      else if (b.st === 'hashira') { b.h = 2.7 + Math.sin(time * 9) * .1; b.yaw += wrap(a - b.yaw) * Math.min(1, dt * 4); if (b.t <= 0) { if (b.c-- > 0) { const o = hashi.find(o => !o.on); if (o) Object.assign(o, { on: true, t: 0, hit: false, x: P.x + P.mx * .28, z: P.z + P.mz * .28 }); b.t = .52 * q; } else { b.st = 'stalk'; b.t = .8 * q; } } }
      else if (b.st === 'nami') { b.h = 2.5 + (1 - b.t / .8) * .9; if (b.t <= 0 && !nami.on) { nami.on = true; nami.r = .8; nami.hit = false; nami.x = b.bx; nami.z = b.bz; sfx('slam'); G.shake(.3); b.st = 'stalk'; b.t = 1.5 * q; } }
    }
    draw(b, dt);
  }
  function stepFx(dt) {
    const live = G.mode === 'play'; for (const o of hashi) { if (!o.on) { o.g.visible = o.r.visible = false; continue; } if (live) o.t += dt; const y = H(o.x, o.z), k = (o.t - .8) / .55; o.r.visible = o.t < .85; o.r.position.set(o.x, Math.max(y, mina[o.z > 0 ? 'koma' : 'saza'].position.y) + .1, o.z); o.r.scale.setScalar(1.5); o.r.f.scale.setScalar(clamp(o.t / .8, .01, 1)); o.g.visible = k > 0; if (k > 0) { if (!o.hit) { o.hit = true; sfx('steam'); G.burst(o.x, y + .5, o.z, '#cfeaf2', 14, 4, 6); if (hyp(P.x - o.x, P.z - o.z) < 1.5) G.hurtHero(18, o.x, o.z); } o.g.position.set(o.x, y - .4, o.z); o.g.scale.set(1.1 - k * .5, Math.max(.01, Math.sin(Math.min(1, k * 1.15) * 3.14)), 1.1 - k * .5); if (k >= 1) o.on = false; } }
    nami.visible = !!nami.on; if (nami.on) { if (live) nami.r += dt * 6.6; const y = Math.max(-.1, mina[nami.z > 0 ? 'koma' : 'saza'].position.y); nami.position.set(nami.x, y, nami.z); nami.scale.set(nami.r, 1 - nami.r * .04, nami.r); const d = hyp(P.x - nami.x, P.z - nami.z); if (live && !nami.hit && Math.abs(d - nami.r) < .4 && inHora(P.x, P.z, -1)) { if (P.inv > 0) nami.hit = P.dodge > 0; else { nami.hit = true; G.hurtHero(18, nami.x, nami.z); } } if (nami.r > 11) nami.on = false; }
  }
  const V0 = new THREE.Vector3();
  function draw(b, dt) {
    const time = W.uniforms.uTime.value, g = miz.group; g.visible = b.st !== 'away' && b.side === who(); if (!g.visible) return; const y = b.y, low = b.st === 'open' || b.st === 'lunge', h = miz.head; h.position.set(b.x, y + b.h + .25, b.z); h.rotation.set(b.st === 'open' ? .32 + Math.sin(time * 18) * .03 : b.st === 'wind' ? -.25 : b.st === 'nami' ? -.6 : .12, b.yaw, 0, 'YXZ'); h.scale.setScalar(b.hitT > 0 ? 1.1 : 1); miz.ago.rotation.x = b.st === 'wind' || b.st === 'nami' ? .75 : b.st === 'open' ? .1 : .3; miz.core.visible = b.st === 'open'; miz.core.rotation.y = time * 4;
    const n = miz.segs.length, bk = low ? 1.7 : .6, tx = b.bx - Math.sin(b.yaw) * .4, tz = b.bz - Math.cos(b.yaw) * .4, mh = low ? 2.3 : b.h * .9, cx = lerp(b.bx, b.x, .35) - Math.sin(b.yaw) * bk, cz = lerp(b.bz, b.z, .35) - Math.cos(b.yaw) * bk; miz.segs.forEach((q, i) => { const t = 1 - (i + .6) / n, u = 1 - t, sw = Math.sin(time * 3 - i * .55) * .22 * Math.sin(t * 3.14), X = u * u * tx + 2 * u * t * cx + t * t * (b.x - Math.sin(b.yaw) * .55), Y = u * u * (y - 1.1) + 2 * u * t * (y + mh) + t * t * (y + b.h + .1), Z = u * u * tz + 2 * u * t * cz + t * t * (b.z - Math.cos(b.yaw) * .55); q.position.set(X + Math.cos(b.yaw) * sw, Y, Z - Math.sin(b.yaw) * sw); q.lookAt(V0.copy(i ? miz.segs[i - 1].position : h.position)); });
    miz.sui.emissive.set(b.st === 'open' ? '#1f6f86' : b.st === 'wind' ? '#5a3340' : '#123b4c');
  }
  function endBoss() { one.endBoss(); if (!made) return; clearFx(); G.clearTele(null); miz.group.visible = false; $('mz').hidden = true; }
  async function tatakai(again) {
    const S = S7(); await fade(true); S.at = { koma: [HORA.x - 2.4, HORA.s + 5, Math.PI], saza: [HORA.x - 2.4, -HORA.s - 5, 0] }; S.who = 'koma'; stand(...S.at.koma); G.view.yaw = Math.atan2(P.x - HORA.x, P.z - HORA.s); place(); for (const n of ['gen2', 'tobi2', 'tsugumi2', 'suzuri2', 'kozo2']) npc[n].hide = true; startBoss(); const b = G.boss; level(.9, .1, 1); b.h = 2.5; b.yaw = Math.atan2(P.x - b.x, P.z - b.z); b.st = 'stalk'; b.t = 1.1; draw(b, .01); cam([HORA.x + 2.2, 2.7, HORA.s + 7], [b.x - .9, G.tall ? .9 : 1.5, b.z]); await fade(false); sfx('slam'); G.shake(.5); G.burst(b.x, b.y + 1, b.z, '#cfeaf2', 50, 9, 7); G.bossBar(true); audio.battle = true; await banner('水の道の主 ミズチ', T.mizuS, again ? 1600 : 2600); G.cutTo(null);
  }
  function winBoss() {
    const b = G.boss; if (b.kind !== 'mizu') return one.winBoss(); const x = b.x, z = b.z, y = b.y, w = b.yaw, bx = b.bx, bz = b.bz; G.endBoss(); G.burst(x, y + 1, z, '#ffffff', 50, 8, 6); const S = S7(); S.boss = true; S.step = 'sodan'; sfx('settle'); G.gain(400); audio.brook = .5;
    return G.act(async () => {
      const q = { ...b, x, z, y, yaw: w, bx, bz, st: 'yasumu', h: .5, hitT: 0, side: S.who }, R = far(5.4), v = () => cam([x + Math.sin(w + .8) * R, y + 2.6, z + Math.cos(w + .8) * R], [x - Math.sin(w) * .6, y + .5, z - Math.cos(w) * .6]); G.S.hp = G.maxHp(); if (hyp(P.x - x, P.z - z) < 2.2) stand(clamp(x + Math.sin(w) * 2.3, HORA.x - 5, HORA.x + 5), z + Math.cos(w) * 2.3, 0); two(P, { x, z }); v(); const a0 = mina.koma.y0, c0 = mina.saza.y0; draw(q, .01); run(2.4, k => { level(lerp(a0, .5, k), lerp(c0, .5, k), 1); q.h = .5 - k * .15; draw(q, .01); }); await say(T.katta.slice(0, 1)); while (anims.length) await wait(20); await say(T.katta.slice(1, 2)); await talk(T.katta.slice(2, 3)); v(); await say(T.katta.slice(3, 4)); await talk(T.katta.slice(4, 5)); v(); run(2.2, k => { q.h = .35 - k * 2.4; draw(q, .01); miz.sui.opacity = .9 - k * .7; }, () => { miz.group.visible = false; miz.sui.opacity = .9; }); sfx('gulp'); await say(T.katta.slice(5)); while (anims.length) await wait(20); await sodan();
    });
  }
  // ---- 水の道と、どう交わる ----
  async function sodan() {
    const S = S7(); await fade(true); S.who = 'koma'; const z = HORA.s + 5.2, c = { x: 1.2, z }; stand(-1, z + .9, 0); place(); for (const [n, x, q] of [['saza2', 2.9, z + 1], ['gen2', 1.1, z + 1.7], ['kozo2', 3.2, z - .9], ['tsugumi2', -1, z - 1]]) { at(n, x, q, 0); two(npc[n], c); } npc.tobi2.hide = npc.suzuri2.hide = true; two(P, c); const all = () => cam([HORA.x - far(1), 3.4, HORA.s - far(1.6)], [1.1, 1, z + .6]), kawa = () => cam([5.4, 3.3, z - .9], [1.4, .1, HORA.s - 3]); kawa(); await fade(false); await talk(T.sodan, kawa); all();
    const r = await ask(Object.entries(MIZU).map(([k, v]) => [k, v.name, v.note]), T.mizuQ); S.mizu = r; sfx('pencil'); await talk(T.sodanA[r]); await banner(MIZU[r].name, MIZU[r].gift, 3000);
    // 冬じたく。できあがった物を見せる
    await fade(true); G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); for (const k of FOLK) npc[k].hide = true; stand(-1.2, SG.koma * 27.4, 0); G.hero.gone = true; W.uniforms.uHero.value.set(0, -99, 0); for (const k of KS) naoshi[r][k].visible = true; const mi = () => r === 'mage' ? cam([1.2, 2.1, 25.4 + far(4)], [-1.5, G.tall ? 1 : 1.25, 25.2]) : r === 'toi' ? cam([G.tall ? -.4 : -2, 1.7, HORA.s + (G.tall ? 7.2 : 8.2)], [1.6, G.tall ? 1.8 : 2.2, HORA.s]) : r === 'wake' ? cam([4.6, 3.4, HORA.s + far(5.4)], [2, .4, HORA.s - .4]) : cam([G.tall ? -1.6 : -3, 2.8, HORA.s + (G.tall ? 7.2 : 8)], [.8, G.tall ? .5 : .8, HORA.s]); mi(); await wait(60); { const c = G.cam.position, d = G.cam.getWorldDirection(new THREE.Vector3()); W.uniforms.uHero.value.set(c.x - d.x * 6, c.y - d.y * 6, c.z - d.z * 6); } await fade(false); await say(T.fuyu); await say(T.fuyuA[r].slice(0, 1)); await fade(true); G.hero.gone = false; S.who = 'saza'; heroOf(); stand(2.4, -61.9, 1.2); at('kozo2', 2.9, -60.2, .8); at('suzuri2', .9, -62.8, .8); npc.koma2.hide = true; two(P, npc.kozo2); shot(npc.kozo2); await fade(false); await say(T.fuyuA[r].slice(1));
    await fade(true); S.who = 'koma'; heroOf(); for (const k of FOLK) npc[k].hide = true; stand(.4, 61.2, Math.PI); at('gen2', -1.4, 60.2, 0); two(npc.gen2, P); yukiF = 1; const v = () => cam([-2.4, 2.3, 57.2 - far(1)], [.4, 1.3, 64]); v(); await fade(false); sfx('paper'); await talk(T.yuki, v); G.gain(300);
    await fade(true); yukiF = 0; npc.gen2.hide = true; const oz = SG.koma * (HORA.s - 5.6), ox = .3; stand(ox, oz, Math.PI + .5); const o2 = () => cam([ox + 1.9, 1.7, oz + far(2.5)], [ox - .1, 1.05, oz - .3]); o2(); await fade(false); await say(T.mimi.slice(0, 2)); await fast(700); sfx('knock'); await say(T.mimi.slice(2, 3)); self(); await say(T.mimi.slice(3, 4)); await fade(true); at('saza2', ox, -oz, -.5); cam([ox - 1.9, 1.7, -oz - far(2.5)], [ox + .1, 1.05, -oz + .3]); await fade(false); { const h = npc.saza2.h; h.armBusy = true; run(.5, q => { h.armR.rotation.x = -2.6 * (1 - q); }, () => { h.armBusy = false; }); } sfx('knock'); await say(T.mimi.slice(4));
    await fade(true); S.step = 'done'; const mm = S.zure.length ? Math.max(...S.zure) : 0, kz = S.kazu.length ? (S.kazu.reduce((a, c) => a + c, 0) / S.kazu.length).toFixed(1) : '0'; S.at = { koma: [...START.koma], saza: [...START.saza] }; stand(...START.koma); place(); await G.finish([T.epilogue[0], `${T.epilogue[1]}\n${T.mizuE[r]}`], T.extra, '第六部 第二章 おわり', RESULT2({ zure: mm, kazu: kz, swaps: S.swaps, mizu: r, lv: G.S.lv })); P.yaw = Math.PI; G.view.yaw = 0; G.placeAll(); G.cutTo(null);
  }
  let yukiF = 0;

  // ---- 行き来 ----
  const home = () => { const S = st(); return S.at[S.who] || START[S.who]; }, go7 = async () => { if (!S7() || !S7().met.includes('open')) return start(); const [x, z, y] = home(); await G.travel('yokoana', x, z, y || 0); }, leave = async (r) => { S7().at[who()] = [P.x, P.z, P.yaw]; if (r === 'tani') { await G.travel('valley', W.FIRE.x + 1.6, W.FIRE.z + 1.8, Math.PI); toast('昔の頁へ戻った'); } else { const k = who(); G.S.tun1.who = k; const [x, z, y] = k === 'koma' ? [-1.2, 60.4, Math.PI] : [3.4, -60.4, 0]; await G.travel('mukou', x, z, y); } };
  { const p6 = G.page6, g6 = G.go6; G.page6 = () => S7() ? T.again : p6?.(); G.go6 = () => S7() ? go7() : g6(); }

  return { ...one,
    floor, move, enter, place, swap, POWER, makeFoe, stepFoe, stepBoss, winBoss, endBoss, clearFx, step7: step, start7: () => G.act(start), D7: { gone: () => G.hero.gone, START, FUDA, OKE, HORA, ana, hashi, nami: () => nami, mina: () => mina, needSwap, yet, round, get scope() { return scope; } },
    wade: () => mine() ? (who() === 'saza' ? 1.1 : 1) * (depth(P.x, P.z) > .3 && naosu() !== 'mata' ? .86 : 1) : one.wade(), power: () => mine() ? who() === 'koma' ? 1.12 : 1 : one.power?.() ?? 1, surf: (x, z) => mine() ? Math.max(H(x, z), H(x, z) + depth(x, z)) : one.surf(x, z),
    stepAlly: dt => { if (!mine()) one.stepAlly(dt); }, get mate() { return mine() ? '' : one.mate; }, get ally() { return one.ally; }, get who() { return mine() ? HITO[who()] : one.who; }, mine: () => mine() || one.mine(), here: () => mine() || one.here(), calm: () => mine() ? !NOTE[step()] && step() !== 'kabe' : one.calm(), spawns: () => mine() ? !past('hori') || past('mizu') ? [] : SPAWN : one.spawns(),
    respawn: b => { if (!mine()) return one.respawn(b); if (b) { st().fail++; return [HORA.x - 2.4, SG[who()] * (HORA.s + 5)]; } return START[who()]; }, down: () => mine() ? [['me', T.down]] : one.down(), zones: () => mine() ? [] : one.zones(), onStage: (x, z) => !mine() && one.onStage(x, z),
    update(dt) {
      one.update(dt); if (!mine() || !made) return; for (const a of [...anims]) { a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k); if (k >= 1) { anims.splice(anims.indexOf(a), 1); a.end?.(); } } const S = st(), s = S.step, live = G.mode === 'play', time = W.uniforms.uTime.value; kaeT -= dt; for (const k in marks) marks[k].beam.material.opacity = (.3 + Math.sin(time * 2.5) * .1) * (live ? 1 : 0); stepPeep(dt); stepFx(dt);
      {   // 灯り。手もとの灯りと、口からさす外の光、近くの壁の灯り
        const c = live || G.mode === 'survey' ? P : G.hero.gone ? G.cam.position : { x: G.cam.position.x * .35 + W.uniforms.uHero.value.x * .65, z: G.cam.position.z * .35 + W.uniforms.uHero.value.z * .65 }, k = c.z > 0 ? 1 : -1, fl = 1 + Math.sin(time * 9) * .03 + Math.sin(time * 23) * .02, [a, b, e] = lamps; a.color.set('#ffc98a'); a.intensity = 11 * fl; a.distance = 15; a.position.set(c.x, 3, c.z); b.color.set('#d7ecf2'); b.intensity = 13; b.distance = 24; b.position.set(0, 3.9, k * 64); const hora = past('mizu') && Math.abs(c.z) < 31; let q = null, d0 = 99; for (const l of kabe) if (l.visible && !l.k) { const d = hyp(l.position.x - c.x, l.position.z - c.z); if (d < d0) { d0 = d; q = l; } } e.color.set(hora ? '#9fd4e6' : '#ffb566'); e.intensity = hora ? 30 : 11 * fl; e.distance = hora ? 24 : 12; if (hora) e.position.set(HORA.x, 5, k * HORA.s); else if (q) e.position.set(q.position.x * .6, 2.1, q.position.z);
        for (const k of KS) for (const t of tomo[k]) t.a.children[0].scale.setScalar(scope ? .5 : 1.5 + Math.sin(time * 7 + t.position.z) * .06), t.a.children[1].scale.setScalar(scope ? .3 : .45);
      }
      for (const k in oke) { const g = oke[k]; if (!g.visible) continue; const q = (time * (g.top < 1 ? 2.4 : .8) + g.position.z) % 1; g.sizu.position.set(0, lerp(g.top, .3, q * q), 0); } for (const k of KS) if (mina[k].visible) { mina[k].rings.forEach((r, i) => { const q = (time * .16 + i * .25) % 1; r.scale.setScalar(1 + q * 6.4); r.material.opacity = .4 * (1 - q); }); mina[k].nagare.forEach((r, i) => { const x = ((time * (1 + (i % 3) * .3) + i * 2.7) % 11) - 5.5; r.position.x = x; r.visible = hyp(x, r.position.z) < 6.6; }); } for (const m of Object.values(naoshi)) for (const k of KS) if (m[k].water) m[k].water.opacity = .72 + Math.sin(time * 5) * .1;
      if (yukiF) bowa.forEach((m, i) => { m.visible = true; const q = (time * .22 + i * .37) % 1; m.scale.setScalar(.35); m.position.set(Math.sin(i * 7.3 + time * .6) * 2.3, 3.4 - q * 3.3, 65.2 + (i % 3) * .3); }); else for (const m of bowa) m.visible = false; if (!G.boss && s !== 'mizu') { const n = past('done') ? .5 : mina.koma.y0; if (past('done')) level(n, n, 1); }
      { const b = $('bKae'), show = S.met.includes('open') && !['tasu', 'sodan'].includes(s); if (b.hidden === show) b.hidden = !show; if (show) { const t = HITO[OTHER[S.who]] + 'へ', e = $('kaew'); if (e.textContent !== t) e.textContent = t; b.classList.toggle('call', needSwap()); } }
      if (!live || !S7()) return; if (!S.met.includes('open')) return void G.act(async () => { await fade(true); await open(); }); if (s === 'mizu' && !G.boss) return void G.act(() => tatakai(S.fail > 0)); if (s === 'tasu') return void G.act(tasu); if (s === 'sodan') return void G.act(sodan);
      if (s === 'hori' && S.hotta.koma >= round() && S.hotta.saza >= round()) return void G.act(round() === 1 ? tegami : awanai);
    },
    near(add, D) {
      one.near(add, D); if (W.area === 'mukou' && S7() && !G.boss) { const k = G.S.tun1?.who || 'koma', s = SG[k], x = k === 'koma' ? -2.5 : 4.5; add(D(x, s * 51.4) * .6, 2.6, T.hairu, () => G.act(async () => { S7().who = k; S7().at[k] = [...START[k]]; await go7(); })); return; } if (!mine() || G.boss) return; const S = st(), s = S.step, w = S.who; for (const k of FOLK) if (!npc[k].hide) add(D(npc[k].x, npc[k].z) + .3, 2.2, '話す', () => G.talkTo(k));
      const zf = SG[w] * (ana[w].face + 1.5); if (s === 'hori' && S.hotta[w] < round()) add(D(0, zf) * .4, 1.2, '灯りをふり返る', horu); if (s === 'kumu') for (const k of yet(w)) add(D(OKE[k].x, OKE[k].z) * .4, 1.1, '桶で測る', () => kumu(k)); if (s === 'kabe' && w === 'koma') add(D(0, zf) * .4, 1.2, T.saguru, kabeA);
      add(D(FUDA[w].x, FUDA[w].z) * .8, 1.8, '野帳をめくる', () => G.act(async () => { const r = await ask(T.back); if (r !== 'no') await leave(r); })); if (G.S.hp < G.maxHp() || G.S.food < G.maxFood()) { const p = w === 'koma' ? [-3.9, 62.6] : [3.9, -62.6]; add(D(...p) * .8, 2, 'わらの上で、ひと休みする', () => { G.S.hp = G.maxHp(); G.S.food = Math.max(G.S.food, G.maxFood()); toast('体力が戻り、むすびをもらった'); sfx('ok'); }); }
    },
    async talk(k) {
      if (!mine()) { if (k === 'gen2' && W.area === 'mukou' && ready() && G.S.tun1?.step === 'done') { await one.talk(k); if (!S7()) await say(T.gen); if (await ask([['go', S7() ? T.hairu : T.go], ['no', T.stay]]) === 'go') await go7(); return true; } return one.talk(k); }
      if (!FOLK.includes(k)) return false; G.lookAtNpc(npc[k]); if (step() === 'done') { await say(T.after[k]); return true; } await say(T.say[k]?.[step()] || T.say[k]?.hori || []); return true;
    },
    goal() {
      if (!mine()) { if (W.area === 'mukou' && ready() && step() !== 'done' && G.S.tun1?.step === 'done' && !G.boss) { if (S7()) return ['穴の中へもどる', G.S.tun1.who === 'saza' ? 4.5 : -2.5, (G.S.tun1.who === 'saza' ? -1 : 1) * 51.4]; return G.S.tun1.who === 'saza' ? ['「替」でコマに入れかわり、ゲンと話す(第二章へ)', null] : ['ゲンと話して、第二章をはじめる', npc.gen2.x, npc.gen2.z]; } if (S7() && step() !== 'done' && W.area === 'valley') return ['第六部の頁へもどる(たき火)', W.FIRE.x, W.FIRE.z]; if (S7() && step() !== 'done' && W.area === 'harukawa' && !npc.gen2.hide) return ['ゲンと話して、第六部へもどる', npc.gen2.x, npc.gen2.z]; if (ready() && !S7() && G.S.tun1?.step === 'done' && W.area === 'valley') return ['第六部 第二章へ(たき火)', W.FIRE.x, W.FIRE.z]; return one.goal(); }
      const S = st(), s = S.step, w = S.who, o = HITO[OTHER[w]], b = G.boss, kae = t => [`「替」で${o}に入れかわり、${t}`, null], zf = SG[w] * (ana[w].face + 1.5); if (b) return b.side !== w ? [`「替」で${o}に入れかわる`, null] : b.st === 'open' ? ['ミズチを打つ', b.x, b.z] : [T.mizuS, null];
      if (s === 'hori') return S.hotta[w] >= round() ? kae('むこうの穴を掘る') : [T.goal.hori, 0, zf]; if (s === 'kumu') { const y = yet(w); return y.length ? [`${KUMI[y[0]].name}を、桶で測る`, OKE[y[0]].x, OKE[y[0]].z] : kae('水を測る'); } if (s === 'kabe') return w === 'saza' ? kae('さぐり穴をあける') : [T.goal.kabe, 0, zf]; return [s === 'done' ? T.goal.done : '暗い道を、まっすぐ掘る', null];
    },
    pins: () => mine() ? [{ x: 0, z: KUCHI, name: '谷の口', done: true }, { x: 0, z: -KUCHI, name: 'かさねの口', done: true }, ...(past('mizu') ? [{ x: HORA.x, z: HORA.s, name: '水の道', done: past('done') }, { x: HORA.x, z: -HORA.s, name: '水の道', done: past('done') }] : [])] : one.pins(),
    notes: () => {
      const S = S7(); if (!S) return one.notes(); const n = k => 27 + Math.min(3, S.hotta[k]) * 3 + (past('done') ? 6 : 0), a = n('koma'), b = n('saza');
      return [['第六部の頁　暗い道', [['いま操る人', HITO[S.who]], ['谷の穴', `${a}m`], ['かさねの穴', `${b}m`], ['のこり', `${100 - a - b}m`], ['足すと', '100m'], ...(S.zure.length ? [['灯りのずれ(最大)', `${Math.max(...S.zure)}mm`]] : []), ...S.kumi.map(k => [KUMI[k].name, `${yubi(KUMI[k].mae)}→${yubi(KUMI[k].ima)}`]), ...(S.mizu ? [['水の道', MIZU[S.mizu].name]] : [])]], ...one.notes()];
    },
  };
}
