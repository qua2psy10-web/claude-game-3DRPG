// ゲーム本体: 入力・移動・戦い・物語の進行・保存
import * as THREE from '../vendor/three.module.min.js';
import * as W from './world.js';
import * as M from './models.js';
import { T, BRIDGES, ITEM, PLACE } from './story.js';
import { chapter2, SPAWN2, NAMES2 } from './chapter2.js';
import { SHARE } from './story2.js';
import { water, waterTop, onWeir, U } from './upper.js';
import { chapter3, SPAWN3, PLEDGE } from './chapter3.js';
import { N as TOWN, townDeck, inCanal } from './town.js';
import { side } from './side.js';
import { NIGHT } from './night.js';
import { sea1 } from './sea1.js';
import { sea2 } from './sea2.js';
import { sea3 } from './sea3.js';
import { white1 } from './white1.js'; import { white2 } from './white2.js'; import { white3 } from './white3.js';
import { map1 } from './map1.js'; import { map2 } from './map2.js'; import { map3 } from './map3.js'; import './shiome.js'; import { zero1 } from './zero1.js'; import './kawasuji.js'; import { zero2 } from './zero2.js'; import './machinoshita.js'; import { zero3 } from './zero3.js'; import { zero4 } from './zero4.js'; import './mukou.js'; import { tunnel1 } from './tunnel1.js'; import './yokoana.js'; import { tunnel2 } from './tunnel2.js';
import { tunnel3 } from './tunnel3.js'; import { kura1 } from './kura1.js';
import { kura2 } from './kura2.js'; import { kura3 } from './kura3.js'; import { drawBigMap, legend, writeNotes } from './yacho.js'; import { TEKI, NAREMAX, teki } from './tegokoro.js';
import { makeStaff, makeWrapped } from './models8.js'; import { makeOldPole } from './models14.js';
import { PORT } from './port.js';
import { makeLantern } from './models4.js';
import { makeMotoi } from './models7.js';
import { audio, startAudio, setMute, sfx } from './audio.js';
import { $, ui, say, ask, toast, banner, fade, wait, level, startLevel, tickLevel, hitLevel, rod, tickRod, hitRod, tug, tickTug, hitTug, mark, tickMark, hitMark, gauge, tickGauge, hitGauge, margin, tickMargin, hitMargin, moveMargin, shio, tickShio, hitShio, kage, tickKage, hitKage, yomu, tickYomu, soko, tickSoko, hitSoko, sage, tickSage, seno, tickSeno, hitSeno, nozo, hitNozo, oke, tickOke, hitOke, oto, tickOto, hitOto, tapTalk, design, red } from './ui.js';

const KEY = 'hakuchizu-save-1', KEY2 = 'hakuchizu-save-2', DEBUG = location.hash === '#debug';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const HALF = W.HALF, BZ = -10;

// ---- 進行の記録 ----
const fresh = () => ({ v: 1, name: 'ハル', stage: 0, pts: {}, lv: 1, exp: 0, hp: 40, wood: 0, stone: 0, vine: 0, food: 0, took: [], bridge: null, ending: null, time: 0, dist: 0, x: 0, z: 38, tips: {}, area: 'valley', marks: {}, tags: [], share: null, pulled: [], brands: [], tugs: 0, slips: 0, promise: null, side: null, sea: null, sea2: null, sea3: null, sato: null, sato2: null, sato3: null, map1: null, map2: null, map3: null, zero1: null, zero2: null, zero3: null, zero4: null, tun1: null, tun2: null, tun3: null, kura1: null, kura2: null, kura3: null, deck: false, teki: 'futsu', make: {} });
let S = fresh(), mode = 'title', slot = KEY;   // slot: 記録の置き場所。第二部だけを遊ぶ人は KEY2
const LV = [0, 25, 70, 130, 210, 310, 430, 570, 740, 940, 1180, 1450, 1760, 2110, 2490, 2900, 3350, 3840, 4370, 4940, 5550, 6200, 6900, 7650, 8450, 9e9];
const maxHp = () => 40 + (S.lv - 1) * 8 + (S.bridge === 'arch' ? 16 : 0) + (S.share === 'ike' ? 20 : 0) + (S.sea?.joint === 'ita' ? 20 : 0) + (S.sea2?.tell === 'narabe' ? 20 : 0) + (S.sea3?.zero === 'shima' ? 20 : 0) + (S.sato?.watch === 'naru' ? 20 : 0) + (S.sato2?.show === 'tsugumi' ? 20 : 0) + (S.sato3?.map === 'shiro' ? 20 : 0) + (S.map1?.sign === 'nawa' ? 20 : 0) + (S.map2?.keep === 'tobi' ? 20 : 0) + (S.map3?.maps === 'naosu' ? 20 : 0) + (S.zero2?.line === 'soe' ? 20 : 0) + (S.zero3?.town === 'tsumu' ? 20 : 0) + (S.zero3?.town === 'kaesu' ? 10 : 0) + (S.zero4?.word === 'mina' ? 20 : S.zero4?.word === 'hi' ? 10 : 0) + (S.tun1?.fumi === 'mayoi' ? 20 : 0) + (S.tun2?.mizu === 'toi' ? 20 : S.tun2?.mizu === 'wake' ? 10 : 0) + (S.tun3?.toru === 'tome' ? 20 : S.tun3?.toru === 'futari' ? 10 : 0) + (S.kura1?.ten === 'ishi' ? 20 : 0) + (S.kura2?.naosu === 'kasane' ? 20 : 0) + (S.kura3?.zure === 'kura' ? 20 : S.kura3?.zure === 'hakaru' ? 10 : 0) + (S.kura3?.watasu === 'nocho' ? 20 : 0);
const maxFood = () => (S.share === 'ban' ? 5 : 3) + (S.sea2?.tell === 'sen' ? 2 : 0) + (S.sea3?.zero === 'ryo' ? 2 : 0) + (S.sato?.watch === 'muro' ? 2 : 0) + (S.sato2?.show === 'minna' ? 2 : 0) + (S.sato3?.map === 'sato' ? 2 : 0) + (S.map1?.sign === 'michi' ? 2 : 0) + (S.map2?.keep === 'chiisaku' ? 2 : 0) + (S.map3?.maps === 'iro' ? 2 : 0) + (S.zero2?.line === 'hokan' ? 2 : 0) + (S.zero3?.town === 'ban' ? 2 : 0) + (S.zero3?.town === 'kaesu' ? 1 : 0) + (S.zero4?.word === 'dare' ? 2 : S.zero4?.word === 'hi' ? 1 : 0) + (S.tun1?.fumi === 'irekae' ? 2 : 0) + (S.tun2?.mizu === 'mata' ? 2 : S.tun2?.mizu === 'wake' ? 1 : 0) + (S.tun3?.toru === 'hakobi' ? 2 : S.tun3?.toru === 'futari' ? 1 : 0) + (S.kura1?.ten === 'hito' ? 2 : 0) + (S.kura2?.naosu === 'hito' ? 2 : 0) + (S.kura3?.zure === 'minna' ? 2 : S.kura3?.zure === 'hakaru' ? 1 : 0) + (S.kura3?.watasu === 'pol' ? 2 : 0);
const atk = () => (eight.power?.() ?? 1) * (6 + (S.lv - 1) * 2 + (S.bridge === 'girder' ? 3 : 0) + (S.share === 'ento' ? 4 : 0) + (S.sea?.joint === 'dan' ? 5 : 0) + (S.sea2?.tell === 'naosu' ? 5 : 0) + (S.sea3?.zero === 'machi' ? 5 : 0) + (S.sato?.watch === 'eda' ? 5 : 0) + (S.sato2?.show === 'matsu' ? 5 : 0) + (S.sato3?.map === 'abunai' ? 5 : 0) + (S.map1?.sign === 'fuda' ? 5 : 0) + (S.map2?.keep === 'kesu' ? 5 : 0) + (S.map3?.maps === 'yaku' ? 5 : 0) + (S.zero2?.line === 'ake' ? 5 : 0) + (S.zero3?.town === 'tomeru' ? 5 : 0) + (S.zero4?.word === 'hito' ? 5 : 0) + (S.tun1?.fumi === 'suuji' ? 5 : 0) + (S.tun2?.mizu === 'mage' ? 5 : 0) + (S.tun3?.toru === 'suzuri' ? 5 : 0) + (S.kura1?.ten === 'ki' ? 5 : 0) + (S.kura2?.naosu === 'sen' ? 5 : 0) + (S.kura3?.zure === 'kaku' ? 5 : 0) + (S.kura3?.watasu === 'kami' ? 5 : 0));
const speed = () => 5.6 * (S.bridge === 'rope' ? 1.15 : 1) * (S.sea?.joint === 'saka' ? 1.1 : 1) * (S.sea3?.zero === 'atara' ? 1.08 : 1) * (S.sato3?.map === 'noseru' ? 1.08 : 1) * (S.map3?.maps === 'issho' ? 1.08 : 1);
const readSave = (k = KEY) => { try { const d = JSON.parse(localStorage.getItem(k)); return d?.v === 1 ? { ...fresh(), ...d } : null; } catch { return null; } };
function save() { if (mode === 'title' || boss) return; S.x = P.x; S.z = P.z; S.deck = W.area === 'port' ? P.y > 1.9 && five.deckAt(P.x, P.z) != null : W.area === 'shiome' && P.y > .6 && eight.onStage(P.x, P.z); try { localStorage.setItem(slot, JSON.stringify(S)); } catch { /* 保存できない環境でも遊べる */ } }

// ---- 描画の準備 ----
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); }
catch { $('fade').classList.remove('on'); $('loading').textContent = 'この端末では3D表示(WebGL)が使えないため、遊べません。'; throw new Error('WebGL unavailable'); }
let ratio = Math.min(devicePixelRatio || 1, 2);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(52, 1, .1, 400);
const hemi = new THREE.HemisphereLight('#fff8ea', '#b9ab8c', 1.75), sun = new THREE.DirectionalLight('#fff0d2', 2.5);
sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 90 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
scene.add(hemi, sun, sun.target);
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  cam.aspect = w / h; cam.fov = w < h ? 62 : 52; cam.updateProjectionMatrix();
}
addEventListener('resize', resize);

const world = W.buildWorld(scene);

// ---- 主人公と人々 ----
let hero = M.makeHuman(M.PEOPLE.hero); const heroes = { hero }, pole = M.makePole(); scene.add(hero.group);
const holdPole = on => { if (on) { hero.armR.add(pole); pole.rotation.set(.55, 0, 0); pole.scale.setScalar(.92); pole.position.set(0, -.98, -.52); } };
holdPole(true);
const P = { x: 0, z: 38, y: 0, yaw: Math.PI, vx: 0, vz: 0, inv: 0, dodge: 0, dcd: 0, swing: 0, combo: 0, comboT: 0, buffered: false, kx: 0, kz: 0, mx: 0, mz: 0, chan: null };
const npc = {};
for (const [id, x, z, yaw] of [['tome', 2.6, 6.2, .3], ['lira', -6.8, 26.4, 1.0], ['gen', 5.5, 24, -.6], ['sou', 2.5, -48, 0], ['seki', 13.6, 19.6, -1.2], ['mio', 28.4, 31, 2.6], ['kaname', 6, 17, 0], ['yone', 9, 16, 0], ['koma', 20, 26.6, 0]]) {
  const h = M.makeHuman(M.PEOPLE[id]); npc[id] = { id, h, x, z, yaw, base: yaw }; scene.add(h.group);
}
{ const h = M.makeCrow(); npc.crow = { id: 'crow', h, x: 0, z: -38, yaw: 0, base: 0, hide: true }; scene.add(h.group); }
const solids = [];   // 進行に応じて置く小物の当たり判定

const valleyOnly = new THREE.Group(); scene.add(valleyOnly);
const stub = M.makeStub(); valleyOnly.add(stub);
let bridge = null, gate = null, lamps = null;
const markers = {};
for (const k in W.POINTS) { const m = M.makeMarker(), p = W.POINTS[k]; markers[k] = m; valleyOnly.add(m); m.position.set(p.x, W.height(p.x, p.z), p.z); }
const items = W.pickups.map(p => { const g = M.makeItem(p.kind); g.position.set(p.x, W.height(p.x, p.z), p.z); g.rotation.y = p.x; valleyOnly.add(g); return { ...p, g }; });

// 三角形の赤い線
const triGeo = new THREE.BufferGeometry(), tri = new THREE.Line(triGeo, new THREE.LineBasicMaterial({ color: '#d5301f', fog: false })); tri.visible = false; scene.add(tri);
{ const v = ['a', 'b', 'c', 'a'].map(k => new THREE.Vector3(W.POINTS[k].x, W.height(W.POINTS[k].x, W.POINTS[k].z) + 7, W.POINTS[k].z)); triGeo.setFromPoints(v); }

// ---- 効果 ----
const FXN = 170, fxM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.13), new THREE.MeshBasicMaterial(), FXN), fx = [];
fxM.frustumCulled = false; scene.add(fxM);
const Mx = new THREE.Matrix4(), Qx = new THREE.Quaternion(), Vx = new THREE.Vector3(), Sx = new THREE.Vector3(), Ex = new THREE.Euler(), Cx = new THREE.Color();
for (let i = 0; i < FXN; i++) { fx.push({ t: 0, life: 1 }); fxM.setMatrixAt(i, Mx.makeScale(0, 0, 0)); fxM.setColorAt(i, Cx.set('#fff')); }
let fxi = 0;
function burst(x, y, z, color, n = 10, v = 4, up = 3) {
  for (let i = 0; i < n; i++) { const k = fxi++ % FXN, a = Math.random() * 6.28, r = Math.random() * v; Object.assign(fx[k], { x, y, z, vx: Math.cos(a) * r, vz: Math.sin(a) * r, vy: Math.random() * up + 1, t: .5 + Math.random() * .4, life: .9 }); fxM.setColorAt(k, Cx.set(color)); }
  fxM.instanceColor.needsUpdate = true;
}
const arc = new THREE.Mesh(new THREE.RingGeometry(1.1, 2.5, 20, 1, -.95, 1.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fffdf2', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); scene.add(arc);
const teleMat = () => new THREE.MeshBasicMaterial({ color: '#e0341f', transparent: true, opacity: .4, depthWrite: false, side: THREE.DoubleSide });
const ring = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), teleMat()), lane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), teleMat());
ring.visible = lane.visible = false; scene.add(ring, lane);
let shake = 0, stopT = 0;
function num(x, y, z, text, cls = '') {
  Vx.set(x, y, z).project(cam); if (Vx.z > 1 || ui.fast) return;
  const b = document.createElement('b'); b.textContent = text; b.className = cls; b.style.left = (Vx.x + 1) * 50 + '%'; b.style.top = (1 - Vx.y) * 50 + '%'; $('nums').append(b); setTimeout(() => b.remove(), 800);
}

// ---- 高さと当たり判定 ----
const night = () => !!W.AREAS[W.area].night, coast = () => W.area === 'port' || W.area === 'ebb', SEAB = ['shio', 'futa', 'moto'], SATOB = ['sora', 'dama', 'yama'], MAPB = ['kaki', 'omo', 'fude'], ZEROB = ['futae', 'kagero', 'uro', 'heda', 'mizu', 'omoshi', 'kagebo', 'atomodori', 'madoka'], LAND5 = ['shiome', 'kawasuji', 'soko', 'shiro', 'harukawa', 'mukou', 'yokoana', 'mannaka', 'kura', 'a_tani', 'a_sato', 'a_ana', 'a_kasane', 'a_umi', 'a_sen', 'a_kura', 'b_kura', 'shita'], LAND4 = ['toge', 'kasane', 'eno', 'hara'];   // 第二部の土地と主、第三部と第四部の主
const ext = () => coast() ? five : W.area === 'sato' ? six : LAND4.includes(W.area) ? seven : LAND5.includes(W.area) ? eight : null;   // 第二部から第五部の土地
const inGorge = (x, z) => Math.abs(z - W.zc(x)) < HALF + .15;
const onDeck = (x, z) => bridge && W.area === 'valley' && Math.abs(x) < 1.9 && Math.abs(z - BZ) <= HALF + .25;
function floorY(x, z, e) { { const o = ext(); if (o) return o.floor(x, z, e); } if (night()) return four.floor(x, z) ?? W.groundY(x, z); if (W.area === 'town') return townDeck(x, z) ?? W.groundY(x, z); if (W.area === 'upper' && onWeir(x, z)) return .36; if (!onDeck(x, z)) return W.groundY(x, z); const u = clamp((BZ - z) / HALF, -1, 1); return M.deckY[bridge.type](u) + (bridge.type === 'rope' ? Math.sin(W.uniforms.uTime.value * 1.6) * .05 * (1 - u * u) : 0); }
function moveTo(e, nx, nz, r, isHero) {
  { const o = ext(); if (o) return o.move(e, nx, nz, r, isHero); }
  if (night()) { for (const c of W.colliders) { const dx = nx - c.x, dz = nz - c.z, R = c.r + r, d = hyp(dx, dz) || .01; if (d < R) { nx = c.x + dx / d * R; nz = c.z + dz / d * R; } } [e.x, e.z] = W.AREAS[W.area].clamp(nx, nz); return; }
  const upper = W.area === 'upper', isTown = W.area === 'town', was = !upper && !isTown && inGorge(e.x, e.z);
  if (upper || isTown) {   // 深い水と高い段差には入れない
    const bad = (x, z) => (isTown ? inCanal(x, z) : !onWeir(x, z) && waterTop(x, z) - W.height(x, z) > .95) || floorY(x, z) - floorY(e.x, e.z) > 1;
    if (bad(nx, nz)) { if (!bad(nx, e.z)) nz = e.z; else if (!bad(e.x, nz)) nx = e.x; else { nx = e.x; nz = e.z; } }
  } else if (inGorge(nx, nz)) {
    if (isHero && bridge && was) nx = clamp(nx, -1.35, 1.35);
    else if (!(isHero && bridge && Math.abs(nx) <= 1.35)) { const c = W.zc(nx); nz = c + Math.sign(e.z - W.zc(e.x) || 1) * (HALF + .16); }
  }
  for (const list of [W.colliders, upper ? two.solids : isTown ? three.solids : solids]) for (const c of list) { const dx = nx - c.x, dz = nz - c.z, R = c.r + r; if (dx * dx + dz * dz < R * R) { const d = hyp(dx, dz) || .01; nx = c.x + dx / d * R; nz = c.z + dz / d * R; } }
  if (isHero) for (const k in npc) { const c = npc[k]; if (c.hide || (boss && k === 'crow') || (two.ally.on && k === 'crow')) continue; const dx = nx - c.x, dz = nz - c.z, d = hyp(dx, dz) || .01; if (d < .75) { nx = c.x + dx / d * .75; nz = c.z + dz / d * .75; } }
  if (isTown) { nx = clamp(nx, -57, 57); nz = clamp(nz, -62, 62); }
  const q = isTown ? 0 : hyp(nx / 56, nz / 63); if (q > 1) { nx /= q; nz /= q; }
  e.x = nx; e.z = nz;
}

// ---- 敵 ----
const SPAWN = [['y', 17, 41], ['y', 29, 43], ['y', 33, 52], ['y', -22, 38], ['y', -30, 22], ['y', 20, 14], ['k', 30, 18], ['k', 14, 53], ['y', -5, -27.5, 1], ['y', 6, -27, 1]];
const foes = []; let boss = null;
const ch = () => ext() || (W.area === 'town' ? three : two), calmed = () => ext() ? ext().calm() : S.stage >= (W.area === 'town' ? 17 : 11);   // いまいる土地の章と、敵が静まったか
function addFoe(kind, x, z, north) {
  const m = kind === 'y' ? M.makeYuragi() : kind === 'k' ? M.makeKiri() : ch().makeFoe(kind); scene.add(m.group);
  const f = { kind, m, x, z, hx: x, hz: z, north: !!north, yaw: Math.random() * 6, st: 'idle', t: Math.random() * 3, r: m.r, max: kind === 'y' ? 18 : 40, y: 0, lift: 0, hitT: 0 };
  f.max = W.area !== 'valley' ? ch().POWER[kind].hp : f.max; f.exp = W.area !== 'valley' ? ch().POWER[kind].exp : kind === 'y' ? 8 : 18; f.hp = f.max; foes.push(f); return f;
}
function settle(f, quiet) {   // 倒した敵は土に帰る
  if (f.kind === 'n' && !quiet) for (const s of [-1, 1]) { const c = addFoe('m', f.x + Math.cos(f.yaw) * s * .9, f.z - Math.sin(f.yaw) * s * .9); c.st = 'stun'; c.t = .7; c.minion = true; }
  f.st = 'dead'; f.t = 40; burst(f.x, f.y + .6, f.z, '#f7f2e2', 14); burst(f.x, f.y + .4, f.z, '#8fb04a', 10); if (!quiet) sfx('down'); clearTele(f);
}
function clearTele(f) { if (ring.owner === f) ring.visible = false; if (lane.owner === f) lane.visible = false; }
const steep = (x, z) => Math.max(W.height(x + 1.6, z), W.height(x - 1.6, z), W.height(x, z + 1.6), W.height(x, z - 1.6));   // 川すじの戦いで、カメラが斜面にもぐらない高さ。北へよけた先の -16 は橋の手前
const teleY = (x, z) => W.area === 'kawasuji' || W.area === 'harukawa' ? eight.surf(x, z) : floorY(x, z);   // 川の中では水の上に出す
function showRing(f, x, z, r) { ring.owner = f; ring.visible = true; ring.position.set(x, teleY(x, z) + .12, z); ring.scale.setScalar(r); }
function showLane(f, w, l) { lane.owner = f; lane.visible = true; lane.position.set(f.x, teleY(f.x, f.z) + .16, f.z); lane.rotation.y = f.yaw; lane.scale.set(w, 1, l); }
const facing = (f, dt, rate = 6) => { const a = Math.atan2(P.x - f.x, P.z - f.z); f.yaw += wrap(a - f.yaw) * Math.min(1, dt * rate); };
function hurtHero(d, fx_, fz) {
  if (P.inv > 0 || mode !== 'play') return; const q = teki(S, boss?.kind); if (q) d = Math.max(1, Math.round(d * q.hurt)); P.inv = q?.inv ?? .9; if (P.chan) { toast(P.chan.stop || '測るのを中断された'); P.chan = null; } S.hp = Math.max(0, S.hp - d); sfx('hurt'); shake = .3; num(P.x, P.y + 1.8, P.z, d, 'h');
  const l = hyp(P.x - fx_, P.z - fz) || 1; P.kx = (P.x - fx_) / l * 9; P.kz = (P.z - fz) / l * 9; burst(P.x, P.y + 1, P.z, '#d5301f', 6); if (S.hp <= 0) fallDown();
}
function foeStep(f, dt) {
  const g = f.m.group, d = hyp(P.x - f.x, P.z - f.z), kind = f.kind, up = W.area !== 'valley';
  if (f.st === 'dead') { f.t -= dt; const s = clamp(g.scale.y - dt * 3, 0, 1); g.scale.set(1 + (1 - s) * .8, s, 1 + (1 - s) * .8); g.visible = s > .02; if (f.t <= 0 && d > 26 && !f.minion && (up ? !calmed() : f.north ? S.stage === 4 : S.stage < 2)) { f.st = 'idle'; f.hp = f.max; f.x = f.hx; f.z = f.hz; g.scale.setScalar(1); g.visible = true; } return; }
  f.t -= dt; f.hitT = Math.max(0, f.hitT - dt); let nx = f.x, nz = f.z; f.lift = 0; let sx = 1, sy = 1; const time = W.uniforms.uTime.value;
  const active = mode === 'play' && (up ? !calmed() : f.north ? S.stage >= 4 && P.z < BZ - HALF + 1 : S.stage >= 1);
  const safe = W.surveyed(P.x, P.z) > .5, y = kind !== 'k', see = y ? 11 : 14, big = W.area === 'town' ? 6 : up ? 4 : 0;
  if (kind === 'w') [nx, nz, sx, sy] = two.stepSaka(f, dt, d, active, safe);
  else if (kind === 'r') [nx, nz, sx, sy] = three.stepNawa(f, dt, d, active, safe);
  else if (kind === 'c' || kind === 'j' || kind === 'u' || kind === 'i') [nx, nz, sx, sy] = five.stepFoe(f, dt, d, active, safe);
  else if ('elvd'.includes(kind)) [nx, nz, sx, sy] = six.stepFoe(f, dt, d, active, safe);
  else if ('pzbgst'.includes(kind)) [nx, nz, sx, sy] = seven.stepFoe(f, dt, d, active, safe);
  else if ('ahfox2143567890MT'.includes(kind)) [nx, nz, sx, sy] = eight.stepFoe(f, dt, d, active, safe);
  else switch (f.st) {
    case 'idle': if (f.t <= 0) { f.t = 2 + Math.random() * 3; f.wy = hyp(f.x - f.hx, f.z - f.hz) > 5 ? Math.atan2(f.hx - f.x, f.hz - f.z) : Math.random() * 6.28; }
      f.yaw += wrap((f.wy ?? 0) - f.yaw) * dt * 2; if (f.t > 1.4) { nx += Math.sin(f.yaw) * dt * .8; nz += Math.cos(f.yaw) * dt * .8; }
      if (active && d < see && !safe) { f.st = 'chase'; f.t = .4; } break;
    case 'chase': facing(f, dt); if (!active || d > see + 7 || safe) { f.st = 'idle'; f.t = 1; break; }
      if (d > (y ? 2.4 : 5)) { const v = y ? 2.7 : 3.4; nx += Math.sin(f.yaw) * v * dt; nz += Math.cos(f.yaw) * v * dt; }
      if (f.t <= 0 && d < (y ? 3.2 : 9.5) && foes.filter(o => o.st === 'wind' || o.st === 'rush').length < 2) { f.st = 'wind'; f.t = y ? .6 : .85; sfx('warn'); } break;
    case 'wind': facing(f, dt, y ? 5 : f.t > .3 ? 5 : 0); if (y) { sy = .55 + f.t * .6; sx = 1.3 - f.t * .4; } else { showLane(f, 1.7, 12); g.rotation.x = -.12; } if (f.t <= 0) { f.st = 'rush'; f.t = y ? .36 : .85; f.hit = false; clearTele(f); if (!y) sfx('dodge'); } break;
    case 'rush': { const v = y ? 10 : 14.5; nx += Math.sin(f.yaw) * v * dt; nz += Math.cos(f.yaw) * v * dt; if (y) { f.lift = Math.sin(clamp(f.t / .36, 0, 1) * Math.PI) * 1.0; sy = 1.25; sx = .85; }
      if (!f.hit && d < f.r + .62) { f.hit = true; hurtHero((y ? 6 : 11) + (kind === 'm' ? 0 : big), f.x, f.z); } if (f.t <= 0) { f.st = 'tired'; f.t = y ? 1.5 : 1.9; } break; }
    case 'tired': sy = .86 + Math.sin(time * 14) * .03; sx = 1.08; if (f.t <= 0) { f.st = 'chase'; f.t = .7; } break;
    case 'stun': if (f.t <= 0) { f.st = 'chase'; f.t = .4; } break;
  }
  const px = f.x, pz = f.z;
  if (f.kx || f.kz) { nx += f.kx * dt; nz += f.kz * dt; f.kx *= 1 - Math.min(1, dt * 9); f.kz *= 1 - Math.min(1, dt * 9); }
  moveTo(f, nx, nz, f.r * .8, false); if (!boss && !f.bold && W.surveyed(f.x, f.z) > .5 && W.surveyed(px, pz) <= .5) { f.x = px; f.z = pz; if (f.st === 'rush') f.t = 0; }
  if (y && f.st !== 'rush') { sy *= 1 + Math.sin(time * 4 + f.hx) * .05; sx *= 1 - Math.sin(time * 4 + f.hx) * .04; }
  if (!y) { f.m.legs.forEach((l, i) => l.rotation.x = f.st === 'rush' || f.st === 'chase' ? Math.sin(time * (f.st === 'rush' ? 26 : 11) + (i % 3 ? 3 : 0)) * .6 : 0); g.rotation.x = f.st === 'wind' ? -.14 : 0; }
  f.y = floorY(f.x, f.z); g.position.set(f.x, f.y + f.lift, f.z); g.rotation.y = f.yaw; if (f.hitT > 0) { sx *= 1.18; sy *= .85; } g.scale.set(sx, sy, sx);
  g.visible = !cut || hyp(f.x - camP.x, f.z - camP.z) > 6;   // 場面の切り替え中、カメラの前をふさがない
  f.m.core.visible = f.st === 'tired'; f.m.core.rotation.y = time * 5;
}
// クロウ(一騎打ち)
function bossStep(b, dt) {
  if (b.kind === 'mina') return two.stepBoss(b, dt); if (b.kind === 'yosu') return three.stepBoss(b, dt); if (SEAB.includes(b.kind)) return five.stepBoss(b, dt); if (SATOB.includes(b.kind)) return six.stepBoss(b, dt); if (MAPB.includes(b.kind)) return seven.stepBoss(b, dt); if (ZEROB.includes(b.kind)) return eight.stepBoss(b, dt);
  const h = npc.crow.h, d = hyp(P.x - b.x, P.z - b.z), hard = b.hp < b.max * .55; b.t -= dt; b.hitT = Math.max(0, b.hitT - dt); let nx = b.x, nz = b.z, v = 0; b.lift = 0; let arm = -.4;
  if (mode === 'play') switch (b.st) {
    case 'stalk': facing(b, dt, 5); v = d > 4.2 ? 3.6 : 0; if (d < 3 && b.t > .3) v = -2; nx += Math.sin(b.yaw) * v * dt; nz += Math.cos(b.yaw) * v * dt;
      if (b.t <= 0) { b.n = (b.n || 0) + 1; if (b.n % 3 === 0) { b.st = 'crouch'; b.t = .95; } else { b.st = 'aim'; b.t = hard ? .55 : .75; b.left = hard ? 2 : 1; } sfx('warn'); } break;
    case 'aim': facing(b, dt, b.t > .22 ? 8 : 0); showLane(b, 1.8, 9); arm = -2.6; if (b.t <= 0) { b.st = 'dash'; b.t = .42; b.hit = false; clearTele(b); sfx('swing'); } break;
    case 'dash': v = 20; arm = -1.2; nx += Math.sin(b.yaw) * v * dt; nz += Math.cos(b.yaw) * v * dt; if (!b.hit && d < 1.45) { b.hit = true; hurtHero(10, b.x, b.z); } if (b.t <= 0) { if (--b.left > 0) { b.st = 'aim'; b.t = .42; } else { b.st = 'open'; b.t = 1.9; } } break;
    case 'crouch': if (b.t > .3) { b.tx = P.x; b.tz = P.z; } showRing(b, b.tx, b.tz, 3.3); b.lift = Math.max(0, .95 - b.t - .25) * 5; arm = -3; { const k = Math.min(1, dt * (b.t < .5 ? 7 : 0)); nx += (b.tx - b.x) * k; nz += (b.tz - b.z) * k; }
      if (b.t <= 0) { clearTele(b); sfx('slam'); shake = .5; burst(b.x, b.y + .2, b.z, '#e9e2cf', 24, 8, 4); if (hyp(P.x - b.x, P.z - b.z) < 3.4) hurtHero(13, b.x, b.z); b.st = 'open'; b.t = 2.2; } break;
    case 'open': arm = .3; if (b.t <= 0) { b.st = 'stalk'; b.t = hard ? .7 : 1.1; } break;
  }
  if (hard && !b.called) { b.called = true; for (const s of [-1, 1]) { const f = addFoe('y', s * 9, W.ARENA.z - 3, 1); f.st = 'chase'; f.t = 1; f.minion = true; } toast('ユラギが集まってきた'); }
  const l = hyp(nx - W.ARENA.x, nz - W.ARENA.z); if (l > 11.5) { nx = W.ARENA.x + (nx - W.ARENA.x) / l * 11.5; nz = W.ARENA.z + (nz - W.ARENA.z) / l * 11.5; }
  b.x = npc.crow.x = nx; b.z = npc.crow.z = nz; npc.crow.yaw = b.yaw; b.y = floorY(b.x, b.z); h.armBusy = true; h.walk(dt, clamp(Math.abs(v) / 6, 0, 1)); h.armR.rotation.x += (arm - h.armR.rotation.x) * Math.min(1, dt * 14);
  h.group.position.set(b.x, b.y + b.lift, b.z); h.group.rotation.y = b.yaw; h.body.rotation.x = h.head.rotation.x = b.st === 'open' ? .35 : 0; h.group.scale.setScalar(1.16 * (b.hitT > 0 ? 1.06 : 1));
}

// ---- 主人公の攻撃 ----
function strike() {
  if (four.on()) return; if (mode !== 'play' || P.dodge > 0) return; if (P.swing > .12) { P.buffered = true; return; }
  P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0; P.swing = P.combo === 2 ? .46 : .34; P.swingMax = P.swing; P.comboT = .75; P.struck = false; sfx('swing');
  let best = null, bd = 5; for (const f of targets()) { const d = hyp(f.x - P.x, f.z - P.z) - f.r; if (d < bd) { bd = d; best = f; } }
  if (best) { P.yaw = Math.atan2(best.x - P.x, best.z - P.z); if (bd > .9) { P.kx = Math.sin(P.yaw) * 5; P.kz = Math.cos(P.yaw) * 5; } }
}
const targets = () => boss && !boss.hidden ? [...foes.filter(f => f.st !== 'dead'), boss] : foes.filter(f => f.st !== 'dead');
function connect() {
  let any = false;
  for (const f of targets()) {
    const dx = f.x - P.x, dz = f.z - P.z, d = hyp(dx, dz); if (d > 2.5 + f.r || (d > 1 && Math.abs(wrap(Math.atan2(dx, dz) - P.yaw)) > 1.15)) continue;
    if (f.st === 'dead') continue; const q = f.onHit?.(); if (q) { any = q === 1 ? any || 1 : 2; continue; }   // 散らばった声を打った。1 は、紙の正面を打った
    if ((f.kind === 'mina' || f.armored) && f.st !== 'open') { any = any || 1; num(f.x, f.y + 2.6, f.z, f.armored || '手応えなし', 'i'); continue; }
    const weak = f.st === 'tired' || f.st === 'open', dmg = Math.round(atk() * (P.combo === 2 ? 1.6 : 1) * (weak ? 1.8 : f === boss ? .6 : 1) * (.92 + Math.random() * .16) * (teki(S, boss?.kind)?.power ?? 1));
    f.hp -= dmg; f.hitT = .12; any = weak ? 2 : any || 1; num(f.x, f.y + 1.6, f.z, dmg, weak ? 'c' : ''); burst(f.x, f.y + .9, f.z, weak ? '#ffd45e' : '#fffdf2', weak ? 12 : 6);
    if (f !== boss) { f.kx = dx / (d || 1) * 7; f.kz = dz / (d || 1) * 7; if (f.st === 'chase' || f.st === 'idle' || (f.kind !== 'k' && P.combo === 2 && f.st === 'wind')) { f.st = 'stun'; f.t = .3; } if (f.hp <= 0) defeat(f); }
    else if (f.hp <= 0) { f.hp = 0; if (f.kind === 'mina') two.winBoss(); else if (f.kind === 'yosu') three.winBoss(); else if (SEAB.includes(f.kind)) five.winBoss(); else if (SATOB.includes(f.kind)) six.winBoss(); else if (MAPB.includes(f.kind)) seven.winBoss(); else if (ZEROB.includes(f.kind)) eight.winBoss(); else winBoss(); break; }
  }
  if (any) { sfx(any === 2 ? 'crit' : 'hit'); stopT = any === 2 ? .07 : .035; shake = Math.max(shake, any === 2 ? .22 : .1); }
}
function defeat(f) { settle(f); if (!f.minion || f.kind === 'm') gain(f.exp); if (!f.minion && Math.random() < .55 && S.stage < 4) drop(f); }
function drop(f) { const k = ['wood', 'stone', 'vine'][Math.floor(Math.random() * 3)]; S[k]++; num(f.x, f.y + 1.1, f.z, `${ITEM[k]} +1`, 'i'); }
function gain(e) { S.exp += e; while (S.exp >= LV[S.lv]) { S.lv++; S.hp = maxHp(); sfx('level'); toast(`レベル${S.lv}になった。体力と攻撃が上がった`); burst(P.x, P.y + 1, P.z, '#e0bd62', 20, 3, 6); } }
function dodge() { if (four.on()) return; if (mode !== 'play' || P.dcd > 0) return; P.dodge = .34; P.dcd = .62; P.inv = Math.max(P.inv, teki(S, boss?.kind)?.dodge ?? .38); P.swing = 0; sfx('dodge'); const v = stickDir(); P.dyaw = v ? Math.atan2(v[0], v[1]) : P.yaw; P.yaw = P.dyaw; burst(P.x, P.y + .1, P.z, '#e2d6b8', 5, 2, 1); }
function eat() { if (four.on()) return; if (mode !== 'play') return; if (!S.food) return toast('むすびがない'); if (S.hp >= maxHp()) return toast('おなかは空いていない'); S.food--; const h = Math.min(Math.max(30, Math.round(maxHp() * .35)), maxHp() - S.hp); S.hp += h; sfx('eat'); num(P.x, P.y + 1.8, P.z, `+${h}`, 'i'); }

// ---- 入力 ----
const keys = {}, stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0, y: 0, moved: 0 }, view = { yaw: 0, pitch: .36, dist: 7.6 };
const bot = { x: 0, y: 0 };
function stickDir() {
  let x = stick.x + bot.x + (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), y = stick.y + bot.y + (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0);
  const l = hyp(x, y); if (l < .15) return null; if (l > 1) { x /= l; y /= l; } const c = Math.cos(view.yaw), s = Math.sin(view.yaw);
  return [c * x + s * y, -s * x + c * y, x, y];
}
const V = $('view'), touchy = () => matchMedia('(pointer:coarse)').matches;
V.addEventListener('pointerdown', e => {
  startAudio(); if (mode === 'talk') return tapTalk(); if (mode !== 'play') return;
  if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .48 && stick.id === null) { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); }
  else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; look.y = e.clientY; look.moved = 0; }
  try { V.setPointerCapture(e.pointerId); } catch { /* 無視してよい */ }
});
V.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) { const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, l = hyp(dx, dy), k = Math.min(1, l / 46) / (l || 1); stick.x = dx * k; stick.y = dy * k; $('stick').firstElementChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; }
  else if (e.pointerId === look.id) { const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy); view.yaw -= dx * .0062; view.pitch = clamp(view.pitch + dy * .0045, .06, 1.15); }
});
const release = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').classList.remove('on'); $('stick').firstElementChild.style.transform = ''; } if (e.pointerId === look.id) { look.id = null; if (e.type === 'pointerup' && e.pointerType === 'mouse' && look.moved < 5) strike(); } };
V.addEventListener('pointerup', release); V.addEventListener('pointercancel', release);
V.addEventListener('wheel', e => { view.dist = clamp(view.dist + e.deltaY * .006, 4.5, 12); }, { passive: true });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());
const press = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); startAudio(); fn(); });
press('bHit', strike); press('bDodge', dodge); press('bEat', eat); press('bKae', () => eight.swap?.()); press('act', () => doAct()); $('mini').addEventListener('click', () => openBook()); if (!touchy()) $('minit').textContent = '野帳(M)';
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase(); if (['arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault(); if (margin.on && (k === 'arrowleft' || k === 'arrowright')) { e.preventDefault(); moveMargin(margin.end + (k === 'arrowleft' ? -.25 : .25)); return; } if (e.repeat) return; keys[k] = true; startAudio();
  const go = k === ' ' || k === 'enter' || k === 'e';
  if (mode === 'talk' && !$('talk').hidden) { if (go) { e.preventDefault(); tapTalk(); } return; } if (level.on || rod.on || tug.on || mark.on || gauge.on || margin.on || shio.on || kage.on || soko.on || yomu.on || sage.on || seno.on || nozo.on || oke.on || oto.on) { if (oto.on) return; if (go) { e.preventDefault(); if (sage.on) return; if (oke.on) hitOke(); else if (nozo.on) hitNozo(); else if (seno.on) hitSeno(); else if (soko.on) hitSoko(); else if (yomu.on) document.activeElement?.click(); else if (kage.on) hitKage(); else if (shio.on) hitShio(); else if (gauge.on) hitGauge(); else if (margin.on) hitMargin(); else if (mark.on) hitMark(); else if (tug.on) hitTug(); else if (rod.on) hitRod(); else hitLevel(); } return; }
  if (k === 'm' || k === 'escape') { if (!$('book').hidden) closeBook(); else if (!$('design').hidden) $('dsclose').click(); else if (mode === 'play') openBook(); }
  if (mode !== 'play') return; if (k === 'j') strike(); if (k === ' ') dodge(); if (k === 'r') eat(); if (k === 'q' || k === 'tab') { e.preventDefault(); eight.swap?.(); } if (k === 'e' || k === 'enter') doAct();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; stick.id = null; stick.x = stick.y = 0; $('stick').classList.remove('on'); });

// ---- 調べる・話す ----
function near() {
  if (mode !== 'play' || (boss && boss.kind === 'crow')) return null; const D = (x, z) => hyp(P.x - x, P.z - z); let best = null, bd = 99; const add = (d, r, label, fn) => { if (d < r && d < bd) { bd = d; best = { label, fn }; } };
  if (four.on()) { four.near(add, D); return best; }
  five.near(add, D); six.near(add, D); seven.near(add, D); eight.near(add, D); if (ext()) return best;
  if (S.stage >= 7 && W.area !== 'town') two.near(add, D); if (S.stage >= 13) three.near(add, D); if (boss) return best;
  for (const k in npc) if (!npc[k].hide && !(k === 'crow' && two.ally.on)) add(D(npc[k].x, npc[k].z), 2.3, '話す', () => talkTo(k));
  if (S.stage === 1) for (const k in W.POINTS) if (S.pts[k] == null) add(D(W.POINTS[k].x, W.POINTS[k].z), 2.4, 'ここを測る', () => surveyAt(k));
  if (S.stage === 3) add(D(0, 4.2), 3, '橋を架ける', () => planBridge());
  return best;
}
let current = null; const doAct = () => { const a = current; if (a && mode === 'play') a.fn(); };
async function act(fn) { mode = 'talk'; $('act').hidden = true; clearMove(); try { await fn(); } finally { cut = null; document.body.classList.remove('cut'); mode = 'play'; save(); } }
const clearMove = () => { stick.id = null; stick.x = stick.y = 0; $('stick').classList.remove('on'); P.kx = P.kz = 0; P.swing = 0; };
let cut = null;
function lookAtNpc(n) { const a = Math.atan2(P.x - n.x, P.z - n.z); n.yaw = a; P.yaw = a + Math.PI; const mx = (P.x + n.x) / 2, mz = (P.z + n.z) / 2, s = a + Math.PI / 2 - .55, y = floorY(mx, mz, P), k = cam.aspect < 1 ? 5.2 : 4.1; let up = y + 1.9; for (const t of [.35, .5, .65, .8]) up = Math.max(up, y + .15 + (W.height(mx + Math.sin(s) * k * t, mz + Math.cos(s) * k * t) - y) / t);   // 手前の丘に隠れるときは、見下ろす
  setCut(mx + Math.sin(s) * k, Math.min(up, y + 4.6), mz + Math.cos(s) * k, mx, y + (cam.aspect < 1 ? .55 : .8), mz); }
const setCut = (x, y, z, lx, ly, lz, snap) => { cut = { p: new THREE.Vector3(x, Math.max(y, W.height(x, z) + .6), z), l: new THREE.Vector3(lx, ly, lz), snap }; document.body.classList.add('cut'); };
const rest = () => { if (S.hp < maxHp()) { S.hp = maxHp(); toast('火にあたって体力が戻った'); sfx('ok'); } if (S.stage >= 1 && S.food < maxFood()) { S.food = maxFood(); toast('体力が戻り、むすびを三つもらった'); } };
function talkTo(k) {
  const n = npc[k];
  return act(async () => {
    lookAtNpc(n); const st = S.stage;
    if (await four.talk(k)) return; if (await eight.talk(k)) return; if (await seven.talk(k)) return; if (await six.talk(k)) return; if (await five.talk(k)) return; if (st >= 12 && await three.talk(k)) return; if (st >= 6 && await two.talk(k)) return;
    if (k === 'tome') {
      if (st === 0) { await say(T.tome0); S.stage = 1; S.food = 3; toast('三つの点を測りに行こう'); }
      else if (st === 2) { await say(T.tome2); S.stage = 3; toast('橋の材料を集めて、たもとへ'); }
      else await say(st === 1 ? T.tome1 : st === 3 ? T.tome3 : st < 6 ? T.tome4 : T.tome6[S.ending]);
    } else if (k === 'lira') { const i = st < 2 ? 0 : st < 4 ? 1 : st < 6 ? 2 : 3; if (S.tips.lira !== i) { S.tips.lira = i; await say(T.lira[i]); } else await say(T.rest); rest(); }
    else if (k === 'gen') await say(st >= 4 ? T.gen4 : st === 3 ? T.gen3 : T.gen0);
    else if (k === 'sou') { if (st === 5) await decide(); else await say(T.sou6[S.ending] || T.sou6.open); }
    else if (k === 'crow') await say(st === 5 ? [['crow', 'ソウの話を聞いてこい。里の真ん中にいる。']] : T.crow6);
  });
}

// ---- 測量 ----
const pointRadius = mm => mm <= 4 ? 16 : mm <= 10 ? 14 : 12;
function surveyAt(k) {
  const p = W.POINTS[k];
  return act(async () => {
    const y = W.height(p.x, p.z); P.x = p.x + .9; P.z = p.z + .5; P.yaw = Math.atan2(-.9, -.5); pole.removeFromParent(); scene.add(pole); pole.position.set(p.x, y + .2, p.z); pole.rotation.set(0, Math.PI * .25, 0);
    setCut(p.x + 2.6, y + 2.2, p.z + 4.2, p.x + .2, y + 1.0, p.z); await say([['me', PLACE[k]]]);
    mode = 'survey'; const mm = await startLevel(p.name); mode = 'talk';
    S.pts[k] = mm; const i = 2 + 'abc'.indexOf(k), n = Object.keys(S.pts).length; setCut(p.x + 9, y + 13, p.z + 15, p.x, y, p.z); W.setSurvey(i, p.x, p.z, pointRadius(mm), 1); markers[k].beam.visible = false; sfx('settle'); foes.forEach(f => { if (f.st !== 'dead' && hyp(f.x - p.x, f.z - p.z) < pointRadius(mm)) settle(f, true); });
    await banner(p.name, `平均誤差 ${mm}mm　${mm <= 4 ? '見事な精度だ' : mm <= 10 ? '十分な精度だ' : '粗いが、使える'}`, 2600);
    hero.armR.add(pole); holdPole(true); gain(mm <= 4 ? 20 : mm <= 10 ? 15 : 10);
    if (n === 1) await say(T.pol1);
    if (n === 2) { const c = npc.crow; c.hide = false; c.x = 0; c.z = -24.5; c.yaw = 0; setCut(1.6, 2.4, -14, 0, 1.6, -24.5, true); await wait(ui.fast ? 1 : 900); await say(T.glimpse.slice(0, 2)); burst(0, 1, -24.5, '#2d313c', 30, 3, 5); c.hide = true; sfx('down'); await wait(ui.fast ? 1 : 500); await say(T.glimpse.slice(2)); c.z = -38; }
    if (n === 3) await closeTriangle();
  });
}
const sides = () => { const { a, b, c } = W.POINTS, d = (p, q) => hyp(p.x - q.x, p.z - q.z); return { ab: d(a, b), bc: d(b, c), ca: d(c, a) }; };
const misclose = () => Math.round(Object.values(S.pts).reduce((s, v) => s + v, 0) * .9 + 1);
async function closeTriangle() {
  await wait(ui.fast ? 1 : 300); tri.visible = true; triGeo.setDrawRange(0, 1); setCut(-8, 58, 82, 6, 0, 22, true);
  for (let i = 2; i <= 4; i++) { triGeo.setDrawRange(0, i); sfx('good'); await wait(ui.fast ? 1 : 550); }
  W.setSurvey(5, 0, 30, 120, 1); sfx('settle'); foes.forEach(f => { if (!f.north && f.st !== 'dead') settle(f, true); }); S.stage = 2; audio.layers = 2;
  await banner('三角形が閉じた', `内角の和 180°00′${String(misclose()).padStart(2, '0')}″　閉合差 ${misclose()}秒`, 4200); gain(misclose() <= 12 ? 30 : 20); tri.visible = false; await say(T.closed);
}

// ---- 橋 ----
function planBridge() { return act(async () => { mode = 'panel'; const t = await design(S, HALF * 2, W.DEPTH); mode = 'talk'; if (t) await raise(t); }); }
function placeBridge(t) { bridge = M.makeBridge(t); valleyOnly.add(bridge.group); stub.visible = false; if (t === 'rope') for (const x of [-2.3, 2.3]) for (const s of [-1, 1]) solids.push({ x, z: BZ + s * (HALF + 5.6), r: .7 }); }
async function raise(t) {
  for (const [k, n] of Object.entries(BRIDGES[t].need)) S[k] -= n;
  P.x = 0; P.z = 5.2; P.yaw = Math.PI; placeBridge(t); const n = bridge.parts.length, T0 = 6.5; let clock = 0, last = -1; const b = bridge; b.parts.forEach(p => p.visible = false); setCut(cam.aspect < 1 ? 27 : 21, 1.5, -3.5, 0, -2.6, -10, true); S.bridge = t; S.stage = 4; S.hp = maxHp();
  await new Promise(res => { b.tick = dt => { clock += dt; b.parts.forEach((p, i) => { const k = clamp((clock - .6 - i / n * T0) / .5, 0, 1); p.visible = k > 0; const e = 1 - (1 - k) ** 3; p.position.y = p.userData.y + (1 - e) * 7; if (k > .9 && i > last) { last = i; if (i % 3 === 0) sfx('build'); } }); if (clock > T0 + 1.6) { b.tick = null; res(); } }; });
  audio.layers = 3; sfx('level'); await banner(BRIDGES[t].name, BRIDGES[t].done, 3400); toast(BRIDGES[t].gift); await say(T.built); npc.crow.hide = false; npc.crow.z = -38;
}

// ---- クロウとの対決 ----
function meetCrow() {
  return act(async () => {
    const c = npc.crow; foes.forEach(f => { if (f.st !== 'dead') settle(f, true); }); P.x = 0; P.z = -32; P.yaw = Math.PI; lookAtNpc({ ...c }); c.yaw = 0; setCut(4.6, 2.0, -31, 0, 1.0, -35.5);
    await say(T.crow1); const i = await ask(T.crowQ.map((q, j) => [j, q])); await say(T.crowA[i]);
    boss = { kind: 'crow', name: 'クロウ', ax: W.ARENA.x, az: W.ARENA.z, R: 12.4, x: c.x, z: c.z, y: 0, yaw: 0, st: 'stalk', t: 1.2, max: 400, hp: 400, r: .6, hitT: 0 }; bossBar(true); audio.battle = true; S.food = Math.max(S.food, 3); S.hp = maxHp(); await banner('断ち手 クロウ', '刃を振り抜いた直後が打ちどき', 1700);
  });
}
const bossBar = on => { $('boss').hidden = !on; if (on) { $('bname').textContent = boss.name; if (S.teki !== 'tegowai') S.food = Math.max(S.food, maxFood()); } };
function endBoss() { const kind = boss.kind; if (boss.hp <= 0) delete S.make[kind]; clearTele(boss); boss = null; bossBar(false); audio.battle = false; for (let i = foes.length - 1; i >= 0; i--) if (foes[i].minion) { scene.remove(foes[i].m.group); foes.splice(i, 1); } if (kind === 'mina') return two.endBoss(); if (kind === 'yosu') return three.endBoss(); if (SEAB.includes(kind)) return five.endBoss(); if (SATOB.includes(kind)) return six.endBoss(); if (MAPB.includes(kind)) return seven.endBoss(); if (ZEROB.includes(kind)) return eight.endBoss(); const h = npc.crow.h; h.armBusy = false; h.body.rotation.x = h.head.rotation.x = 0; h.group.scale.setScalar(1.16); }
function winBoss() {
  endBoss(); S.stage = 5; stopT = .25; sfx('crit');
  return act(async () => { await wait(ui.fast ? 1 : 500); lookAtNpc(npc.crow); await say(T.crow2); await fade(true); placePeople(); W.setSurvey(6, 0, -46, 21, -1, true); W.drawMap(); await fade(false); gain(80); toast('里のソウに会いに行こう'); });
}
function fallDown() {
  if (mode !== 'play') return; const wasBoss = !!boss, nushi = boss?.kind, how = ui.how, up = W.area !== 'valley', inTown = W.area === 'town'; if (boss) endBoss(); two.clearFx(); three.clearFx(); five.clearFx(); six.clearFx(); seven.clearFx(); eight.clearFx();
  return act(async () => {
    await fade(true); S.hp = maxHp(); S.food = Math.max(S.food, S.stage >= 1 ? 2 : 0); if (up) { [P.x, P.z] = ext() ? ext().respawn(wasBoss) : inTown ? wasBoss ? [22, -10] : [6, 21] : wasBoss ? [12, -33] : [19, 21]; if (two.ally.on) { npc.crow.x = P.x + 1.5; npc.crow.z = P.z + 1; } } else if (wasBoss) { npc.crow.x = 0; npc.crow.z = -38; P.x = 0; P.z = -24; P.yaw = Math.PI; view.yaw = 0; } else { P.x = W.FIRE.x + 2; P.z = W.FIRE.z + 1.5; }
    foes.forEach(f => { if (f.st !== 'dead') { f.x = f.hx; f.z = f.hz; f.st = 'idle'; f.hp = f.max; } }); P.y = W.height(P.x, P.z); if (inTown || ext()) { for (let i = foes.length - 1; i >= 0; i--) if (foes[i].minion) { scene.remove(foes[i].m.group); foes.splice(i, 1); } placeAll(); } cut = null; await fade(false); await say(ext()?.down?.() || (up ? T.down.slice(0, 1) : T.down)); if (nushi) await again(nushi, how);
  });
}
// 主に負けたあと。倒し方をもう一度見せて、強さを選びなおせる
async function again(kind, how) {
  const n = S.make[kind] = (S.make[kind] || 0) + 1, eased = S.teki !== 'tegowai' && n <= NAREMAX;
  if (S.teki !== 'yasashi') { const k = await ask([['mama', 'このまま、もう一度', eased ? '動きに慣れて、すこし楽になる' : ''], ['yasashi', '主を「やさしい」にする', TEKI.yasashi.note + '。野帳で、いつでも戻せる']], how ? `倒し方：${how}` : 'もう一度、いどむ'); if (k === 'yasashi') S.teki = 'yasashi'; }
  else if (how) toast('倒し方：' + how); save();
}
async function decide() {
  await say(T.sou); const e = await ask(T.choice, '橋をどうする'); S.ending = e; S.stage = 6; await say(T.after[e]); await fade(true);
  finishBridge(); placePeople(); setCut(25, 13, -3, -2, -1, -20, true); W.setSurvey(7, 0, -45, 120, -1); audio.layers = 4; await fade(false); sfx('settle'); await wait(ui.fast ? 1 : 5200); await fade(true);
  if (e === 'cut') { P.x = 0; P.z = 6; } mode = 'end'; save(); showEnd(); const go = waitGoon(); await fade(false); await go;
}
const waitGoon = async () => {
  await new Promise(r => $('goon').onclick = () => { $('end').hidden = true; r(); });
};
function finishBridge() {
  if (S.ending === 'cut') { if (bridge) valleyOnly.remove(bridge.group); bridge = null; solids.length = 0; lamps = new THREE.Group(); for (const z of [4.2, -24.2]) { const l = M.makeLamp(); l.position.set(-2.6, W.height(-2.6, z), z); lamps.add(l); solids.push({ x: -2.6, z, r: .7 }); } valleyOnly.add(lamps); stub.visible = false; }
  if (S.ending === 'gate') { gate = M.makeGate(); gate.position.set(0, 0, -23.6); valleyOnly.add(gate); for (const x of [-2.3, 2.3]) solids.push({ x, z: -24, r: .5 }); }
}
const clockText = s => `${Math.floor(s / 60)}分${String(Math.floor(s % 60)).padStart(2, '0')}秒`;
const stats = () => [['歩いた距離', `${(S.dist / 1000).toFixed(2)}km`], ['かかった時間', clockText(S.time)], ['閉合差', `${misclose()}秒`], ['架けた橋', BRIDGES[S.bridge]?.name || 'まだない'], ['測量士レベル', S.lv]];
const dl = (e, rows) => e.replaceChildren(...rows.flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }));
function showEnd([t, p] = T.epilogue[S.ending], extra = '', label = '第一章 おわり', rows = stats()) { $('ec').textContent = label; $('et').textContent = t; $('ep').textContent = p; $('ex').textContent = extra; $('ex').hidden = !extra; $('goon').textContent = S.stage === 6 ? '第二章へ進む' : S.stage === 12 ? '第三章へ進む' : label === '第二部 第一章 おわり' ? '第二章へ進む' : label === '第二部 第二章 おわり' ? '第三章へ進む' : 'この土地を歩く'; dl($('es'), rows); $('es').classList.toggle('two', rows.length > 8); $('end').hidden = false; }
async function finish(text, extra, label, rows) { await fade(true); cut = null; mode = 'end'; save(); showEnd(text, extra, label, rows || [['歩いた距離', `${(S.dist / 1000).toFixed(2)}km`], ['かかった時間', clockText(S.time)], ['高さの平均誤差', `${Math.round(Object.values(S.marks).reduce((a, b) => a + b, 0) / 3)}mm`], ['水の分け方', SHARE[S.share].name], ['堰守の木札', `${S.tags.length}/5枚`], ['測量士レベル', S.lv]]); const go = waitGoon(); await fade(false); await go; }

// 三章を通した記録
const mean = o => { const v = Object.values(o); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0; };
const record = () => [['歩いた距離', `${(S.dist / 1000).toFixed(2)}km`], ['かかった時間', clockText(S.time)], ['閉合差', `${misclose()}秒`], ['高さの平均誤差', `${mean(S.marks)}mm`], ['杭をゆすった回数', `${S.tugs}回`], ['架けた橋', BRIDGES[S.bridge]?.name || 'なし'], ['水の分け方', SHARE[S.share]?.name || 'なし'], ['境の決め方', PLEDGE[S.promise].name], ['堰守の木札', `${S.tags.length}/5枚`], ['橋の刻印', `${S.brands.length}/5本`], ['測量士レベル', S.lv]];

// ---- 土地の移動 ----
function enterArea(name) {
  S.area = name; W.enter(scene, name); W.clearSurvey(); valleyOnly.visible = name === 'valley'; audio.theme = { valley: 0, upper: 1, town: 2, port: 4, ebb: 5, sato: 6, toge: 7, kasane: 8, eno: 9, hara: 10, shiome: 12, kawasuji: 13 }[name] ?? 3;
  while (foes.length) scene.remove(foes.pop().m.group); clearTele(null); ring.visible = lane.visible = false; two.clearFx(); three.clearFx(); five.clearFx(); six.clearFx(); seven.clearFx(); eight.clearFx(); P.y = 0;
  if (night()) { valleyOnly.visible = false; two.place(); three.place(); five.place(); six.place(); seven.place(); eight.place(); four.enterNight(); return; } four.leave();
  if (coast()) { valleyOnly.visible = false; two.place(); three.place(); four.place(); six.place(); seven.place(); eight.place(); five.enterPort(); five.place(); P.y = name === 'port' && S.deck && five.deckAt(P.x, P.z) != null ? 3.2 : W.height(P.x, P.z); for (const [k, x, z] of five.spawns()) addFoe(k, x, z); W.drawMap(); return; }
  if (name === 'sato') { two.place(); three.place(); four.place(); five.place(); seven.place(); eight.place(); six.enter(); six.place(); P.y = W.height(P.x, P.z); for (const [k, x, z] of six.spawns()) addFoe(k, x, z); W.drawMap(); return; }
  if (LAND4.includes(name)) { two.place(); three.place(); four.place(); five.place(); six.place(); eight.place(); seven.enter(); seven.place(); P.y = W.height(P.x, P.z); for (const [k, x, z] of seven.spawns()) addFoe(k, x, z); W.drawMap(); return; }
  if (LAND5.includes(name)) { two.place(); three.place(); four.place(); five.place(); six.place(); seven.place(); eight.enter(); eight.place(); P.y = Math.max(W.height(P.x, P.z), S.deck ? eight.deckAt(P.x, P.z) ?? eight.walkAt(P.x, P.z) ?? -9 : -9); if (name === 'shiome' && Math.abs(P.x - PORT.pier.x) < 1.25 && P.z > 8.9 && P.z < 17.6) P.y = Math.max(P.y, 1.02); for (const [k, x, z] of eight.spawns()) addFoe(k, x, z); W.drawMap(); return; }
  if (name === 'valley') { valleySurvey(); for (const [k, x, z, n] of SPAWN) if (n ? S.stage <= 4 : S.stage < 2) addFoe(k, x, z, n); placePeople(); }
  else if (name === 'town') { three.enterTown(); if (S.stage < 17) for (const [k, x, z] of SPAWN3) addFoe(k, x, z); }
  else { two.enterUpper(); if (S.stage < 11) for (const [k, x, z] of SPAWN2) addFoe(k, x, z); }
  if (name !== 'valley') two.place(); else npc.seki.hide = npc.mio.hide = true; three.place(); four.place(); five.place(); six.place(); seven.place(); eight.place(); W.drawMap();
}
const placeAll = () => { if (W.area === 'valley') placePeople(); else two.place(); three.place(); four.place(); five.place(); six.place(); seven.place(); eight.place(); };
async function travel(name, x, z, yaw) { await fade(true); P.x = x; P.z = z; P.yaw = yaw; view.yaw = yaw - Math.PI; await wait(30); enterArea(name); cut = null; camInit = false; document.body.classList.remove('cut'); update(.02); await fade(false); }

// 進行に合わせて人を置く
function placePeople() {
  const c = npc.crow, set = (n, x, z, y) => { n.x = x; n.z = z; n.yaw = n.base = y; };
  c.hide = S.stage < 4; if (S.stage === 5) set(c, -2.2, -46, .6); else if (S.stage === 4) set(c, 0, -38, 0);
  if (S.stage >= 6) { set(npc.tome, 2.6, 6.2, .3); set(npc.lira, -6.8, 26.4, 1.0); set(npc.gen, 5.5, 24, -.6); set(npc.sou, 2.5, -48, 0); set(c, S.ending === 'cut' ? -4 : 3.2, S.ending === 'cut' ? -26 : 5.4, S.ending === 'cut' ? .3 : -.6); if (S.ending === 'open') { set(npc.sou, 3, 22, -.5); set(npc.lira, 1.2, -9, -1.57); } if (S.ending === 'cut') { set(c, 4, 9, -.8); set(npc.sou, -5, 8.5, 1); } if (S.ending === 'gate') set(npc.sou, 3.4, -26.5, .4); two.place(); }
}
function applyState() {
  npc.sou.hide = npc.tome.hide = false; if (S.bridge) placeBridge(S.bridge); if (S.ending) finishBridge();
  const took = new Set(S.took); items.forEach(i => { if (took.has(i.id)) { i.gone = true; i.g.visible = false; } });
  P.x = S.x; P.z = S.z; enterArea(S.area); four.resume();
  audio.layers = S.stage < 2 ? 1 : S.stage < 4 ? 2 : S.stage < 6 ? 3 : 4; ui.name = S.name; $('nm').textContent = eight.who || S.name;
}
function valleySurvey() {
  W.setSurvey(0, 0, 30, 18, 1, true); W.setSurvey(1, 0, 7, 9, 1, true);
  'abc'.split('').forEach((k, i) => { if (S.pts[k] != null) { W.setSurvey(2 + i, W.POINTS[k].x, W.POINTS[k].z, pointRadius(S.pts[k]), 1, true); markers[k].beam.visible = false; } });
  if (S.stage >= 2) W.setSurvey(5, 0, 30, 120, 1, true); if (S.stage >= 5) W.setSurvey(6, 0, -46, 21, -1, true); if (S.stage >= 6) W.setSurvey(7, 0, -45, 120, -1, true);
}

// ---- 画面の情報 ----
function goal() {
  const D = (x, z) => hyp(P.x - x, P.z - z);
  if (S.stage >= 18) return four.on() ? four.goal() : eight.goal() || seven.goal() || six.goal() || five.goal();
  if (S.stage === 0) return ['橋の跡でトメと話す', npc.tome.x, npc.tome.z];
  if (S.stage === 1) { const l = Object.keys(W.POINTS).filter(k => S.pts[k] == null).map(k => W.POINTS[k]).sort((a, b) => D(a.x, a.z) - D(b.x, b.z)); return [`${l[0].name}を測る(残り${l.length})`, l[0].x, l[0].z]; }
  if (S.stage === 2) return ['トメに知らせる', npc.tome.x, npc.tome.z];
  if (S.stage === 3) {
    const lack = b => Object.entries(b.need).filter(([k, n]) => S[k] < n); const best = Object.values(BRIDGES).map(b => [b, lack(b)]).sort((a, b) => a[1].reduce((s, [k, n]) => s + n - S[k], 0) - b[1].reduce((s, [k, n]) => s + n - S[k], 0))[0];
    if (!best[1].length) return ['橋のたもとで橋を架ける', 0, 4.2]; const [k] = best[1][0], i = items.filter(o => !o.gone && o.kind === k).sort((a, b) => D(a.x, a.z) - D(b.x, b.z))[0];
    return [`材料を集める(近くの${ITEM[k]})`, i?.x ?? 0, i?.z ?? 4.2];
  }
  if (S.stage === 4) return boss ? ['クロウの問いに腕で答える', boss.x, boss.z] : ['橋を渡る', 0, P.z > -20 ? -24 : -38];
  if (S.stage === 5) return ['里のソウと話す', npc.sou.x, npc.sou.z];
  return S.stage >= 12 ? three.goal() : two.goal();
}
const mini = $('minicv').getContext('2d'); let hudT = 0, mapT = 0, lastHud = '';
function pin(g, x, y, c, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#26231d'; g.stroke(); }
function hud() {
  const [text, gx, gz] = goal(), d = gx == null ? null : hyp(P.x - gx, P.z - gz);
  const sig = [S.hp, maxHp(), S.exp, S.lv, S.food, S.wood, S.stone, S.vine, S.stage, text, d && Math.round(d), boss?.hp].join();
  if (sig !== lastHud) {
    lastHud = sig; $('lv').textContent = `Lv ${S.lv}`; $('hpn').textContent = `${S.hp}/${maxHp()}`; $('hp').firstElementChild.style.width = S.hp / maxHp() * 100 + '%'; $('xp').firstElementChild.style.width = clamp((S.exp - LV[S.lv - 1]) / (LV[S.lv] - LV[S.lv - 1]), 0, 1) * 100 + '%';
    $('gtext').textContent = text + (d > 4 ? `　${Math.round(d)}m` : ''); $('mu').textContent = S.food; $('mats').textContent = S.stage >= 1 && S.stage < 4 ? Object.keys(ITEM).map(k => `${ITEM[k]} ${S[k]}`).join('　') : ''; if (boss) $('boss').lastElementChild.firstElementChild.style.width = boss.hp / boss.max * 100 + '%';
  }
  $('arrow').style.visibility = d > 3 ? '' : 'hidden'; if (d) { const dx = gx - P.x, dz = gz - P.z, c = Math.cos(view.yaw), s = Math.sin(view.yaw); $('arrow').style.transform = `rotate(${Math.atan2(dx * c - dz * s, -(dx * s + dz * c))}rad)`; }
  const a0 = near(); if (night()) { four.hud(); setAct(a0); return; }
  if (coast()) five.hud(); eight.hud();
  const N = 220, k = N / 62, [mx, my] = W.toMap(P.x, P.z), q = W.mapCanvas.width / W.SIZE; mini.fillStyle = W.blank(); mini.fillRect(0, 0, N, N); mini.save(); mini.translate(N / 2, N / 2); mini.scale(k / q, k / q); mini.drawImage(W.mapCanvas, -mx, -my); mini.restore();
  const at = (x, z) => [N / 2 + (x - P.x) * k, N / 2 + (z - P.z) * k]; if (bridge && W.area === 'valley') { const [a, b] = at(0, BZ); mini.fillStyle = '#74502f'; mini.fillRect(a - 6, b - HALF * k, 12, HALF * 2 * k); }
  for (const n in npc) if (!npc[n].hide) pin(mini, ...at(npc[n].x, npc[n].z), '#e0bd62', 7); foes.forEach(f => { if (f.st !== 'dead' && !f.noPin && hyp(f.x - P.x, f.z - P.z) < 24) pin(mini, ...at(f.x, f.z), '#fff', 5); });
  if (gx != null) { let [a, b] = at(gx, gz); pin(mini, clamp(a, 12, N - 12), clamp(b, 12, N - 12), '#d5301f', 9); }
  mini.save(); mini.translate(N / 2, N / 2); mini.rotate(Math.PI - P.yaw); mini.beginPath(); mini.moveTo(0, -15); mini.lineTo(10, 11); mini.lineTo(0, 5); mini.lineTo(-10, 11); mini.closePath(); mini.fillStyle = '#174a39'; mini.fill(); mini.strokeStyle = '#fff'; mini.lineWidth = 3; mini.stroke(); mini.restore();
  setAct(a0);
}
function setAct(a) {
  current = a; const b = $('act'); b.hidden = !a; b.classList.toggle('chan', !!P.chan); b.style.backgroundSize = P.chan ? `${P.chan.t * 100}% 100%` : ''; if (a && b.textContent !== a.label) b.textContent = a.label;
}
// 第一部の、つぎにすることのやり方
const HOW = { 0: '人のそばへ行くと「話す」が出る', 1: '点のそばへ行くと「ここを測る」が出る。三つとも測ると、谷に色がもどる', 2: 'トメは、橋の跡のそばにいる', 3: '材料は、近づくだけで拾える。地図の四角い印の所に落ちている', 4: '橋のむこうで、だれかが待っている', 5: '里の人のそばへ行くと「話す」が出る', 9: '印のそばへ行くと「高さを測る」が出る', 15: '打つと抜ける杭が、まわりに立っている' };
const ITEMC = { wood: '#8a5a2b', stone: '#6f757c', vine: '#3f9a3a' };
function placeNames(up, inTown) { const l = [], label = (t, x, z) => l.push([t, x, z]); if (W.area === 'port') { label('潮目', -12, 42); label('かもめ島', 8, -62); } else if (W.area === 'ebb') { label('海の底', 28, 40); label('沖の岩', 8, -66); } else if (W.area === 'sato') label('名のない白い所', -34, 8); else if (W.area === 'toge') { label('かさねの町', -6, -66); label('谷', 24, -50); } else if (W.area === 'kasane') label('かさねの町', 0, 30); else if (W.area === 'eno') label(S.map2?.keep ? '名なしの里の跡' : '絵の里', 0, 12); else if (W.area === 'hara') label('大橋の絵', -18, -22); else if (W.area === 'shiome') { label('潮目', -12, 44); label('かもめ島', 8, -64); } else if (W.area === 'soko') label('町の下', 0, 24); else if (W.area === 'shiro') label('千杭', 0, 50); else if (W.area === 'kawasuji' || W.area === 'harukawa') { label('海', 0, 66); label('山', -22, -66); } else if (W.area === 'mukou') { label('谷', 15, 64); label('かさねの町', -15, -62); } else if (W.area === 'yokoana') { label('谷', 14, 60); label('かさねの町', -14, -60); } else if (W.area === 'mannaka') { label('谷の側', 14, 42); label('かさねの側', -14, -42); } else if (W.area === 'kura') { label('先生の蔵', -14, 56); label('谷への道', 14, -74); } else if (eight.chimei?.()) { const [n8, x8, z8] = eight.chimei(); label(n8, x8, z8); } else if (inTown) { label('千杭', TOWN.kaname.x, 12); label('四つ辻', TOWN.arena.x, TOWN.arena.z); } else if (up) { label('堰の村', 27, 22); label('堰', U.weir.x, 14); label('水源', 0, -50); } else label('谷戸村', 0, 33); if (S.stage >= 5 && !up) label('音無の里', 0, -56); return l; }
function bookMap() {
  const up = W.area !== 'valley', inTown = W.area === 'town', pins = [...two.pins(), ...three.pins(), ...five.pins(), ...six.pins(), ...seven.pins(), ...eight.pins()], lines = [], atsume = !up && S.stage === 3;
  if (S.stage >= 1 && !up) { const L = sides(); for (const [i, j, l] of [['a', 'b', L.ab], ['b', 'c', L.bc], ['c', 'a', L.ca]]) if (S.pts[i] != null && S.pts[j] != null) lines.push({ a: W.POINTS[i], b: W.POINTS[j], text: l.toFixed(2) + 'm' }); for (const k in W.POINTS) pins.push({ ...W.POINTS[k], done: S.pts[k] != null }); }
  const o = { base: W.mapCanvas, baseSize: W.SIZE, blank: W.blank(), hero: { x: P.x, z: P.z, yaw: P.yaw, name: eight.who || S.name }, goal: goal(), pins, lines, items: atsume ? items.filter(i => !i.gone && ITEMC[i.kind]).map(i => ({ x: i.x, z: i.z, color: ITEMC[i.kind] })) : [], names: placeNames(up, inTown).filter(n => !pins.some(p => p.name === n[0])), bridge: bridge && !up ? { z: BZ, half: HALF } : null,
    doneWord: S.stage < 18 ? inTown ? 'ゆるんだ所' : '測った点' : '終わった所', yetWord: S.stage < 18 ? inTown ? 'まだの所' : 'まだ測っていない点' : 'まだの所', itemWords: atsume ? Object.keys(ITEMC).map(k => [ITEMC[k], ITEM[k]]) : [], white: !up && S.stage < 5 ? 'まだ測っていない土地' : '' };
  const ji = [o.hero.name, '目的', ...o.pins.flatMap(p => [p.name, p.note || '']), ...o.names.map(n => n[0]), '0123456789.m'].join(''), kaku = () => drawBigMap($('bigmap'), o); kaku(); legend($('maplegend'), o);
  const f = '700 20px "Zen Kaku Gothic New"'; if (!document.fonts.check(f, ji)) document.fonts.load(f, ji).then(() => { if (!$('book').hidden) kaku(); }).catch(() => {});   // 字の形が届いてから、もう一度かく
}
function openBook() {
  if (mode !== 'play') return; if (boss) return toast('戦いのあいだは、野帳をひらけない'); if (four.on()) return four.menu(); mode = 'panel'; clearMove(); W.drawMap(); S.tips.book = 1; $('book').hidden = false; $('book').scrollTop = 0; bookMap();
  const g = goal(), d = g[1] == null ? null : Math.round(hyp(P.x - g[1], P.z - g[2])), part = S.stage >= 18 ? [eight, seven, six, five].map(q => [q.goal(), q.notes()]) : [], now = [], old = [], mine = part.find(q => q[0] && q[1].length), zure = '「ずれ」は、ほんとうの位置との差。小さいほど正確で、色のもどる所が広くなる';
  if (mine) now.push(mine[1][0]); for (const q of part) for (const r of q[1]) if (r !== now[0]) old.push(r);
  const add = (on, r) => (on ? now : old).push(r), ten = Object.entries(W.POINTS).map(([k, p]) => [p.name, S.pts[k] != null ? `測った　ずれ ${S.pts[k]}mm` : 'まだ']);
  if (S.stage >= 15) add(S.stage < 18, ['千杭の境', [...three.count(), ['橋の刻印', `${S.brands.length}/5本`]]]); if (S.stage >= 9) add(S.stage < 15, ['堰からの高低差', Object.keys(NAMES2).map(k => [NAMES2[k], S.marks[k] != null ? `${two.diff(k) > 0 ? '+' : '−'}${Math.abs(two.diff(k)).toFixed(3)}m` : 'まだ']), '＋は堰より高い所、−は低い所']);
  if (S.stage >= 1) add(S.stage < 9, [S.stage >= 6 ? '第一章で測った点' : '測る点', ten, zure]); old.push(['歩いた距離', [['はじめから', `${(S.dist / 1000).toFixed(2)}km`]]]);
  writeNotes($('notes'), { goal: g[0], metre: d, how: S.stage === 3 && g[0].startsWith('橋') ? '材料はそろった。たもとへ行くと「橋を架ける」が出る' : S.stage < 18 && HOW[S.stage] || (d == null ? '' : `赤い旗の所まで行ってみよう。ボタンが出たら${touchy() ? '押す' : '押す(Eキーでもいい)'}`), now, old, needs: S.stage === 3 ? Object.values(BRIDGES).map(b => ({ name: b.name, rows: Object.entries(b.need).map(([k, n]) => [ITEM[k], S[k], n]) })) : [],
    bag: [['むすび(食べると体力がもどる)', `${S.food}/${maxFood()}`], ...(S.stage >= 1 && S.stage < 3 ? Object.keys(ITEM).map(k => [ITEM[k], S[k]]) : [])], keys: touchy() ? [[['画面の左'], 'なぞって歩く'], [['画面の右'], 'なぞって見まわす'], [['打'], '打つ'], [['避'], 'かわす'], [['食'], 'むすびを食べる']] : [[['W', 'A', 'S', 'D'], '歩く'], [['ドラッグ'], '見まわす'], [['J'], '打つ'], [['Space'], 'かわす'], [['E'], '話す、測る'], [['R'], 'むすびを食べる'], [['M'], '野帳をひらく、とじる']], teki: TEKI, tekiNow: () => S.teki, onTeki: k => { S.teki = k; save(); }, muted: () => audio.muted, onMute: () => setMute(!audio.muted) }); save();
}
function closeBook() { $('book').hidden = true; mode = 'play'; } $('bkclose').onclick = closeBook;

// ---- 毎フレーム ----
const DUSK = ['#ffb071', '#ffe0c4'].map(c => new THREE.Color(c)), camP = new THREE.Vector3(), camL = new THREE.Vector3(); let camInit = false;
function update(dt) {
  const live = mode === 'play'; if (stopT > 0) { stopT -= dt; dt *= .08; }
  const own = dt; if (live && boss) dt *= teki(S, boss.kind).pace;   // 主との戦いでは、主人公のほかが、すこしゆっくり動く
  world.update(dt, W.area === 'sato' ? .35 : LAND5.includes(W.area) ? 1 : W.area === 'toge' ? (S.map1?.step === 'done' ? 1 : .55) : LAND4.includes(W.area) ? 1 : coast() ? (calmed() ? 1 : .75) : W.area === 'town' ? (calmed() ? 1 : .6) : W.area === 'upper' ? (S.stage < 11 ? .45 : 1) : S.stage < 2 ? .25 : S.stage < 5 ? .7 : 1, P, W.area === 'town' && !calmed() ? 1 : 0); two.update(dt); three.update(dt); four.update(dt); five.update(dt); six.update(dt); seven.update(dt); eight.update(dt); { const n = W.dark.night ? W.dark.dawn ? 2 : 1 : 0; hemi.intensity = [1.75, W.dark.moon ? 1.5 : W.dark.far ? .75 : .42, 1.95][n]; hemi.color.set(['#fff8ea', '#7f9cc8', '#dfe3ea'][n]); hemi.groundColor.set(['#b9ab8c', '#1b2434', '#8a8478'][n]); sun.intensity = [2.5, W.dark.moon ? 1.7 : W.dark.far ? .6 : .3, 1.2][n]; sun.color.set(['#fff0d2', W.dark.moon ? '#c3d3ee' : '#8fb0e0', '#ffd9b8'][n]); if (W.dark.dusk) { const q = W.dark.dusk; sun.color.lerp(DUSK[0], q); hemi.color.lerp(DUSK[1], q); hemi.intensity -= .15 * q; } }
  if (W.area === 'valley') { const w = W.place().water, y = -W.DEPTH + (S.stage >= 6 && S.stage < 11 ? .7 : 2.2); w.position.y += (y - w.position.y) * Math.min(1, dt); }
  if (W.growSurvey(dt)) { mapT -= dt; if (mapT <= 0) { mapT = .35; W.drawMap(); mapT0 = true; } } else if (mapT0) { mapT0 = false; W.drawMap(); }
  // 主人公
  const slow = dt; dt = own; P.inv = Math.max(0, P.inv - dt); P.dcd = Math.max(0, P.dcd - dt); P.comboT = Math.max(0, P.comboT - dt); let nx = P.x, nz = P.z, v = 0;
  if (live) {
    if (!four.on()) S.time += dt; const s = stickDir();
    if (P.dodge > 0) { P.dodge -= dt; nx += Math.sin(P.dyaw) * 12.5 * dt; nz += Math.cos(P.dyaw) * 12.5 * dt; }
    else if (s) { v = hyp(s[2], s[3]); const k = P.swing > 0 ? .25 : 1; const sp = four.on() ? four.pace() : speed() * five.wade() * seven.wade() * eight.wade(); nx += s[0] * sp * k * dt; nz += s[1] * sp * k * dt; if (P.swing <= 0) P.yaw += wrap(Math.atan2(s[0], s[1]) - P.yaw) * Math.min(1, dt * 13); if (look.id === null && !boss) view.yaw -= s[2] * dt * 1.0; v *= k; }
    nx += P.kx * dt; nz += P.kz * dt; P.kx *= 1 - Math.min(1, dt * 10); P.kz *= 1 - Math.min(1, dt * 10); const ox = P.x, oz = P.z; moveTo(P, nx, nz, .38, true);
    if (boss) { const l = hyp(P.x - boss.ax, P.z - boss.az); if (l > boss.R) { P.x = boss.ax + (P.x - boss.ax) / l * boss.R; P.z = boss.az + (P.z - boss.az) / l * boss.R; } }
    P.mx = (P.x - ox) / dt; P.mz = (P.z - oz) / dt;
    if (!four.on()) S.dist += hyp(P.x - ox, P.z - oz);
    if (W.area === 'valley') for (const i of items) if (!i.gone && S.stage >= 1 && hyp(i.x - P.x, i.z - P.z) < 1.25) { i.gone = true; i.g.visible = false; S.took.push(i.id); S[i.kind]++; sfx('pick'); num(i.x, P.y + 1.3, i.z, `${ITEM[i.kind]} +1`, 'i'); }
    if (S.stage === 4 && !boss && P.z < -31 && !npc.crow.hide) meetCrow();
    if (S.stage === 1 && !S.tips.book && S.dist > 25) { S.tips.book = 1; toast(touchy() ? '迷ったら、右上の「野帳」をひらこう' : '迷ったら、Mキーで野帳をひらこう'); }
    if (S.stage === 1 && !S.tips.foe && foes.some(f => f.st === 'chase')) { S.tips.foe = 1; toast('敵が縮んだら「かわす」。赤い芯が出たら「打つ」'); }
  }
  P.y = floorY(P.x, P.z, P); hero.group.position.set(P.x, P.y, P.z); hero.group.rotation.set(0, P.yaw, 0);
  if (P.dodge > 0) { hero.group.rotation.order = 'YXZ'; hero.group.rotation.x = (1 - P.dodge / .34) * 6.28; hero.group.position.y += .35; }
  if (P.swing > 0) {
    P.swing -= dt; const k = 1 - P.swing / P.swingMax; hero.armBusy = true; const e = k < .25 ? -2.9 * (k / .25) : -2.9 + 3.3 * Math.min(1, (k - .25) / .25); hero.armR.rotation.x = e; hero.armR.rotation.z = P.combo === 1 ? -.7 : .35; hero.body.rotation.y = P.combo === 1 ? -.35 : .35;
    if (k > .34 && !P.struck) { P.struck = true; connect(); arc.position.set(P.x, P.y + .85, P.z); arc.rotation.set(0, P.yaw + Math.PI / 2 - Math.PI, P.combo === 1 ? .35 : -.25); arc.material.opacity = .75; }
    if (P.swing <= 0) { hero.armBusy = false; hero.body.rotation.y = 0; if (P.buffered) { P.buffered = false; strike(); } }
  } else { hero.armBusy = !!hero.lamp; if (hero.lamp) { hero.armR.rotation.x = -1.15; hero.armR.rotation.z = .1; } hero.body.rotation.y = 0; }
  arc.material.opacity = Math.max(0, arc.material.opacity - dt * 5); arc.visible = arc.material.opacity > 0; hero.walk(dt, v); hero.group.visible = !(P.inv > 0 && P.dodge <= 0 && live && Math.floor(P.inv * 16) % 2) && !hero.gone && !hero.yoke;
  // 人々
  dt = slow; for (const k in npc) { const n = npc[k]; n.h.group.visible = !n.hide; if (n.hide || (boss?.kind === 'crow' && k === 'crow')) continue; if (k === 'crow' && two.ally.on) { two.stepAlly(dt); continue; } if (n.ally && five.ally.on) { five.stepAlly(dt); continue; } if (k === 'tsugumi' && six.ally.on) { six.stepAlly(dt); continue; } if (k === 'lira' && seven.ally.on) { seven.stepAlly(dt); continue; } if (k === eight.mate && eight.ally.on && mode !== 'talk') { eight.stepAlly(dt); continue; } const d = hyp(P.x - n.x, P.z - n.z), want = d < 5 && !n.muku ? Math.atan2(P.x - n.x, P.z - n.z) : n.base; n.vy = (n.vy ?? n.yaw) + wrap(want - (n.vy ?? n.yaw)) * Math.min(1, dt * 4); n.h.group.position.set(n.x, floorY(n.x, n.z, n), n.z); n.h.group.rotation.y = n.vy; n.h.walk(dt, n.v || 0); if (k === 'lira') n.h.armR.rotation.z = .3 + Math.sin(W.uniforms.uTime.value * 6) * .14; if (k === 'crow') { n.h.armBusy = false; n.h.armR.rotation.x = -.5; } }
  for (const f of [...foes]) foeStep(f, dt); if (boss) bossStep(boss, dt); if (!foes.some(f => f.st === 'wind') && !boss) { ring.visible = lane.visible = false; }
  dt = own; audio.battle = !!boss || (live && foes.some(f => ['chase', 'wind', 'rush', 'tired', 'stun'].includes(f.st)));
  if (W.area === 'valley') for (const i of items) if (!i.gone) { const d = hyp(i.x - P.x, i.z - P.z); i.g.visible = d < 70 && S.stage >= 1; if (d < 45) i.g.position.y = W.groundY(i.x, i.z) + .06 + Math.abs(Math.sin(W.uniforms.uTime.value * 2 + i.x)) * .12; }
  for (const k in markers) { const p = W.POINTS[k]; markers[k].visible = S.stage >= 1; markers[k].position.y = W.groundY(p.x, p.z); markers[k].beam.material.opacity = .26 + Math.sin(W.uniforms.uTime.value * 2.5) * .1; }
  bridge?.tick?.(dt); if (mode === 'survey') { tickLevel(dt); tickRod(dt); tickTug(dt); tickMark(dt); tickGauge(dt); tickMargin(dt); tickShio(dt); tickKage(dt); tickYomu(dt); tickSoko(dt); tickSage(dt); tickSeno(dt); tickOke(dt); tickOto(dt); }
  fx.forEach((f, i) => { if (f.t <= 0) return; f.t -= dt; f.vy -= 9 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; fxM.setMatrixAt(i, Mx.compose(Vx.set(f.x, f.y, f.z), Qx.setFromEuler(Ex.set(f.t * 9, f.t * 7, 0)), Sx.setScalar(Math.max(0, f.t / f.life)))); }); fxM.instanceMatrix.needsUpdate = true;
  // カメラ
  if (cut) { const k = cut.snap ? 1 : Math.min(1, dt * 3.2); cut.snap = false; camP.lerp(cut.p, k); camL.lerp(cut.l, k); }
  else if (mode === 'title') { npc.tome.hide = cam.aspect < 1; const t = W.uniforms.uTime.value * .05, tall = cam.aspect < 1; camP.set(tall ? 1.6 : 2.6 + Math.sin(t) * .5, 2.5, tall ? 14.5 : 12.6); camL.set(tall ? 1.1 : cam.aspect < 1.25 ? 1 : -.3, tall ? 1.6 : 2.3, 2); }
  else {
    view.wide = (view.wide || 0) + ((boss?.free ? 1 : 0) - (view.wide || 0)) * Math.min(1, dt * 3); const vp = view.pitch + view.wide * .24, far = view.wide * (cam.aspect < 1 ? 6.5 : 2.6) + (boss ? view.dist + (boss.kind === 'omo' ? 3 : ZEROB.includes(boss.kind) ? 3.2 : boss.kind === 'fude' ? 3.6 : 1.6) : view.dist), cp = Math.cos(vp), tx = P.x, tz = P.z, ty = P.y + (boss?.kind === 'omo' ? 2.7 : ZEROB.includes(boss?.kind) ? 1.9 : boss?.kind === 'fude' ? 1.9 : 1.35); if (boss) { const a = boss.kind === 'kagero' && boss.free ? Math.atan2(P.x - boss.cx, P.z - boss.cz) : boss.muki6 ? Math.atan2(P.x - boss.muki6.x, P.z - boss.muki6.z) : boss.hidden || boss.free ? view.yaw : Math.atan2(P.x - boss.x, P.z - boss.z); view.yaw += wrap(a - view.yaw) * Math.min(1, dt * 1.6); }
    let cx = tx + Math.sin(view.yaw) * cp * far, cz = tz + Math.cos(view.yaw) * cp * far, cy = ty + Math.sin(vp) * far; const mid = boss?.kind === 'kagero' ? .18 + .24 * view.wide : 0, lx = mid ? tx + (boss.cx - tx) * mid : tx, lz = mid ? tz + (boss.cz - tz) * mid : tz; if (boss && W.area === 'kawasuji') for (let i = 0; i < 14 && ([.3, .5, .7, .85, 1].some(q => W.height(tx + (cx - tx) * q, tz + (cz - tz) * q) + .8 > ty + (cy - ty) * q) || steep(cx, cz) + .3 > cy || cz > -16.4); i++) { cx = tx + (cx - tx) * .9; cz = tz + (cz - tz) * .9; cy += far * .03; } cy = Math.max(cy, W.height(cx, cz) + .7); const k = camInit ? Math.min(1, dt * 9) : 1; camP.lerp(Vx.set(cx, cy, cz), k); camL.lerp(Vx.set(lx, ty, lz), camInit ? Math.min(1, dt * 14) : 1); if (boss && W.area === 'kawasuji') camP.z = Math.min(camP.z, -15.6), camP.y = Math.max(camP.y, steep(camP.x, camP.z) + .4); camInit = true;
  }
  if (cut) W.uniforms.uHero.value.copy(camL); else W.uniforms.uHero.value.set(P.x, P.y + 1, P.z); W.uniforms.uSee.value = mode === 'title' || (cut && camP.distanceTo(camL) > 9) ? 0 : 1;
  cam.position.copy(camP); shake = Math.max(0, shake - dt); if (shake > 0 && !calm) { cam.position.x += (Math.random() - .5) * shake * .5; cam.position.y += (Math.random() - .5) * shake * .5; } cam.lookAt(camL);
  const f = cut ? camL : P; sun.target.position.set(f.x, 0, f.z); sun.position.set(f.x - 20 - 14 * W.dark.dusk, 34 - 18 * W.dark.dusk, f.z + 16 - 30 * W.dark.dusk);
  hudT -= dt; if (mode === 'play' && hudT <= 0) { hudT = .06; hud(); }
}
// ---- 第二章と第三章に渡す道具 ----
const kit = {
  P, npc, foes, scene, pole, view, get hero() { return hero; }, get S() { return S; }, get mode() { return mode; }, set mode(v) { mode = v; }, get boss() { return boss; }, set boss(v) { boss = v; },
  act, setCut, lookAtNpc, gain, floorY, moveTo, burst, num, hurtHero, addFoe, settle, defeat, endBoss, bossBar, maxHp, maxFood, travel, finish, hiro: () => teki(S, boss?.kind)?.hiro ?? 1,
  survey: (i, x, z, r) => W.setSurvey(i, x, z, r, 0), holdPole: () => { hero.armR.add(pole); holdPole(true); }, shake: v => { shake = Math.max(shake, v); }, enterArea, placeAll, record, talkTo, showRing, showLane, clearTele: f => f ? clearTele(f) : (ring.visible = lane.visible = false), get tall() { return cam.aspect < 1; }, get ally() { return two.ally; },
};
// 里では、ポルを布で巻いて背負い、案内の杖を持つ
let staff = null, bundle = null;
function gear(on) {
  pole.visible = !on; if (on && !staff) { staff = makeStaff(); staff.rotation.set(.55, 0, 0); staff.scale.setScalar(.92); staff.position.set(0, -.98, -.52); heroes.hero.armR.add(staff); bundle = makeWrapped(); bundle.position.set(.3, -.32, -.5); bundle.rotation.set(.08, Math.PI, -.24); bundle.scale.setScalar(.86); heroes.hero.body.add(bundle); }
  if (staff) staff.visible = bundle.visible = on;
}
// 操る人を替える。none は語りの場面で姿を消す
function setHero(k, lamp = k === 'nagi') {
  const h = k === 'none' ? 'hero' : k; if (!heroes[h]) { heroes[h] = M.makeHuman(M.PEOPLE[h]); scene.add(heroes[h].group); if (h === 'nagi') { const l = heroes[h].lantern = new THREE.Group(), q = makeLantern(); q.position.y = -.46; l.add(q); l.position.set(0, -.44, 0); l.rotation.x = 1.15; heroes[h].armR.add(l); } }
  for (const i in heroes) heroes[i].group.visible = false; hero = heroes[h]; hero.gone = k === 'none'; const own = ['hero', 'saza2', 'koma2'].includes(k); document.body.classList.toggle('side', !own); $('minit').textContent = own ? touchy() ? '野帳' : '野帳(M)' : '休む'; if (k === 'saza2') $('nm').textContent = 'サザ'; else if (k === 'koma2') $('nm').textContent = 'コマ'; else if (k === 'hero') $('nm').textContent = S.name; hero.lamp = lamp; if (hero.lantern) hero.lantern.visible = lamp;
}
Object.assign(kit, { cam, snap: () => { if (cut) cut.snap = true; }, setHero, cutTo: v => { cut = v; camInit = false; if (!v) document.body.classList.remove('cut'); }, mute: () => setMute(!audio.muted), gear });
const two = chapter2(kit), three = chapter3(kit), four = side(kit), five = sea3(kit, sea2(kit, sea1(kit))), six = white3(kit, white2(kit, white1(kit))), seven = map3(kit, map2(kit, map1(kit))), eight = kura3(kit, kura2(kit, kura1(kit, tunnel3(kit, tunnel2(kit, tunnel1(kit, zero4(kit, zero3(kit, zero2(kit, zero1(kit))))))))));
let mapT0 = false, last = 0, slow = 0, saveT = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000; last = t; const dt = clamp(raw, .001, .05); if (window.__pause) return; update(dt); renderer.render(scene, cam);
  if (raw > .027 && raw < .2) slow += raw; else slow = Math.max(0, slow - raw * 2); if (slow > 2.5 && ratio > 1) { slow = 0; ratio = Math.max(1, ratio - .3); resize(); }   // 重い端末では解像度を下げる
  saveT += dt; if (saveT > 8 && mode === 'play') { saveT = 0; save(); }
}

// 会話用の顔写真を、3Dモデルから撮る
function portraits() {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, .1, 20), n = 208; s.background = new THREE.Color('#cfe0d6'); const l = new THREE.DirectionalLight('#fff0d8', 2.6); l.position.set(-2, 3, 4); s.add(l, new THREE.HemisphereLight('#fff8ea', '#b9ab8c', 1.8));
  renderer.setPixelRatio(1); renderer.setSize(n, n, false); const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const shot = (id, o, y, d) => { s.add(o); c.position.set(d * .28, y + .08, d); c.lookAt(0, y, 0); renderer.render(s, c); cv.getContext('2d').drawImage(renderer.domElement, 0, 0, n, n); ui.faces[id] = cv.toDataURL('image/png'); s.remove(o); };
  for (const id of ['tome', 'lira', 'gen', 'sou', 'seki', 'mio', 'kaname', 'yone', 'koma', 'nagi', 'nagi2', 'tome2', 'genk', 'gaku', 'kusu', 'iwa', 'vill', 'yodo', 'hama', 'saza', 'nami', 'oki', 'isana', 'daiku', 'tsugumi', 'muro', 'kinu', 'hagi', 'tobi', 'hayate', 'suzuri', 'harima', 'nazuna', 'fuki', 'kozo', 'isha', 'maigo', 'saza2', 'nami2', 'yodo2', 'hama2', 'isana2', 'wakai', 'machi1', 'machi2', 'machi3', 'mio2', 'koma2', 'tobi2', 'haru', 'gen2', 'tome3', 'lira2', 'crow2', 'kaname2', 'tsugumi2', 'suzuri2', 'seki2', 'kozo2', 'hakobi', 'ito', 'hagi2', 'yone2', 'ito0', 'minarai']) { const h = M.makeHuman(M.PEOPLE[id]); h.walk(0, 0); shot(id, h.group, 1.3 * (M.PEOPLE[id].scale || 1), id === 'lira' ? 3.0 : 2.5); }
  const k = M.makeCrow(); k.walk(0, 0); shot('crow', k.group, 1.52, 2.7); const p = M.makePole(); p.rotation.y = .2; shot('pol', p, 2.2, 1.55); { const q = makeOldPole(); q.rotation.y = .2; shot('pol2', q, 2.2, 1.55); } const w = makeWrapped(); w.rotation.y = .2; shot('polw', w, 2.25, 1.6); shot('moto', makeMotoi().group, 2.3, 9.5); resize();
}

// ---- はじまり ----
function begin(s, isNew) {
  S = s; $('menu').hidden = $('nameform').hidden = true;
  return (async () => { await fade(true); document.body.classList.remove('title'); applyState(); view.yaw = 0; camInit = false; cut = null; mode = 'talk'; if (isNew) { P.yaw = Math.PI; if (!ui.fast) await wait(200); await say(T.intro); await fade(false); await say(T.wake); mode = 'play'; toast(touchy() ? '画面の左をなぞって歩く。右をなぞると見まわせる' : 'WASDで歩く。ドラッグで見まわす'); } else { if (S.area === 'valley' && S.stage === 5 && S.z > -20 && !S.ending) { P.x = 0; P.z = -40; } mode = 'play'; await fade(false); } save(); })();
}
$('new').onclick = () => { startAudio(); sfx('ok'); $('menu').hidden = true; $('nameform').hidden = false; if (!touchy()) $('nameinput').select(); };
$('nameform').onsubmit = async e => { e.preventDefault(); startAudio(); $('nameinput').blur(); const s = forSea ? seaOnly() : fresh(); s.name = $('nameinput').value.trim() || 'ハル'; if (!forSea) return begin(s, true); slot = KEY2; if (forSea === 'white') Object.assign(s, { area: 'valley', x: 1.6, z: 7, lv: 13, exp: 1800, hp: 152 }); if (forSea === 'map') Object.assign(s, { area: 'valley', x: -4.6, z: 28.4, lv: 17, exp: 3400, hp: 184 }); if (forSea === 'tunnel') Object.assign(s, tunnelOnly()); if (forSea === 'kura') Object.assign(s, kuraOnly()); if (forSea === 'zero') Object.assign(s, { area: 'valley', x: W.FIRE.x + 1.6, z: W.FIRE.z + 1.8, lv: 20, exp: 5000, hp: 208 }); await begin(s, false); if (forSea === 'tunnel') return void eight.start6(); if (forSea === 'kura') return void eight.start7k(); (forSea === 'white' ? six : forSea === 'map' ? seven : forSea === 'zero' ? eight : five).start(true); };
$('cont').onclick = () => { startAudio(); sfx('ok'); const s = readSave(); if (s) begin(s, false); };
// 第二部。本編を終えた記録があれば引き継ぎ、なければ第二部だけの記録を別に作る
const seaOnly = () => ({ ...fresh(), stage: 18, bridge: 'arch', ending: 'open', share: 'ento', promise: 'haba', lv: 11, exp: 1200, hp: 136, food: 3, pts: { a: 3, b: 4, c: 3 }, marks: { b: 3, t: 4, s: 3 }, pulled: Object.entries(TOWN.sites).flatMap(([k, s]) => s.posts.flatMap((p, i) => p[2] === 'wood' ? [k + i] : [])), area: 'port', x: PORT.pier.x + .6, z: PORT.pier.z + .5 });
let forSea = false;
// 第六部だけを遊ぶ人の、それまでの選び方
const tunnelOnly = () => ({ area: 'valley', x: W.FIRE.x + 1.6, z: W.FIRE.z + 1.8, lv: 23, exp: 6950, hp: 272, map3: { step: 'done', maps: 'issho' }, sato3: { step: 'done', g: 3, n: 4, holes: [], map: 'shiro' }, zero1: { step: 'done', met: ['saza'], reads: [9, 12, 7], seen: ['koori', 'hashi', 'fune'], miss: 0, fail: 0, boss: true }, zero2: { step: 'done', half: 0, met: ['open'], err: [5], gap: [1], miss: 0, fail: 0, boss: true, line: 'soe' }, zero3: { step: 'done', met: ['open', 'ochita', 'aruku'], dan: ['nishi', 'hashi', 'kawa'], tsun: ['nishi', 'hashi', 'kawa'], err: [4], miss: 0, ice: 3, melt: 0, fail: 0, boss: true, town: 'ban', pol: 'saza' }, zero4: { step: 'done', met: ['open', 'rule'], fuda: ['kuchi', 'sen', 'tani', 'iwa', 'seki'], katame: [0, 0, 0, 0, 0, 0, 0], sue: [0, 1, 2, 3, 4, 5, 6], tate: ['kuchi', 'sen', 'tani', 'sato', 'kasane', 'seki'], err: [2], redo: 0, raft: 24, pull: 8, mochi: 6, word: 'dare' } });
// 第七部。ここから始める人の、それまでの選び方
const kuraOnly = () => ({ ...tunnelOnly(), lv: 25, exp: 8450, hp: 300, tun1: { step: 'done', met: ['open', 'kasane'], who: 'koma', at: { koma: [-1.2, 60.4, Math.PI], saza: [3.4, -60.4, 0] }, pol: 'koma', sao: ['koma', 'saza'], err: [4, 5], tatsu: ['koma', 'saza'], px: { koma: 5.9, saza: -2.4 }, look: 8, gap: [], kiri: 2, swaps: 6, fail: 0, shiru: { koma: .02, saza: -.03 }, fumi: 'suuji' }, tun2: { step: 'done', met: ['open', 'kasane', 'tegami'], who: 'koma', at: { koma: [.2, 62.4, Math.PI], saza: [-.2, -62.4, 0] }, hotta: { koma: 3, saza: 3 }, zure: [20, 14, 26, 9], miss: 0, kazu: [3, 2, 4, 1], kumi: ['kami', 'nomi', 'kabe', 'oku'], swaps: 3, fail: 0, mizu: 'toi' }, tun3: { step: 'done', met: ['open', 'kasane', 'ame', 'ochiru', 'kuzure', 'yami', 'kikoe', 'omo', 'aita'], who: 'koma', at: { koma: [.1, 39.4, Math.PI], saza: [-.1, -39.4, 0] }, hotta: { koma: 1, saza: 1 }, ame: 1, nagasu: null, kusabi: [0, 1, 2], tata: 3, kiita: ['kega', 'akari', 'mizu'], doko: ['hidari', 'naka', 'migi'], yoru: 3, hold: false, miss: 0, oreta: 0, swaps: 4, fail: 0, cm: 7, toru: 'tome' } });
$('part7').onclick = async () => { startAudio(); sfx('ok'); const s = readSave(), t = readSave(KEY2); if (s?.stage >= 18) { await begin(s, false); if (!S.kura1) eight.start7k(); } else if (t) { slot = KEY2; await begin(t, false); if (!S.kura1) eight.start7k(); } else { forSea = 'kura'; $('menu').hidden = true; $('nameform').hidden = false; if (!touchy()) $('nameinput').select(); } };
$('part6').onclick = async () => { startAudio(); sfx('ok'); const s = readSave(), t = readSave(KEY2); if (s?.stage >= 18) { await begin(s, false); if (!S.tun1) eight.start6(); } else if (t) { slot = KEY2; await begin(t, false); if (!S.tun1) eight.start6(); } else { forSea = 'tunnel'; $('menu').hidden = true; $('nameform').hidden = false; if (!touchy()) $('nameinput').select(); } };
$('part2').onclick = async () => { startAudio(); sfx('ok'); const s = readSave(), t = readSave(KEY2); if (s?.stage >= 18) { await begin(s, false); if (!S.sea) five.start(); } else if (t) { slot = KEY2; await begin(t, false); if (!S.sea) five.start(true); } else { forSea = true; $('menu').hidden = true; $('nameform').hidden = false; if (!touchy()) $('nameinput').select(); } };
// 第三部。第二部を終えていなくても始められる
$('part3').onclick = async () => { startAudio(); sfx('ok'); const s = readSave(), t = readSave(KEY2); if (s?.stage >= 18) { await begin(s, false); if (!S.sato) six.start(); } else if (t) { slot = KEY2; await begin(t, false); if (!S.sato) six.start(true); } else { forSea = 'white'; $('menu').hidden = true; $('nameform').hidden = false; if (!touchy()) $('nameinput').select(); } };
// 第四部。ここから遊ぶこともできる
$('part5').onclick = async () => { startAudio(); sfx('ok'); const s = readSave(), t = readSave(KEY2); if (s?.stage >= 18) { await begin(s, false); if (!S.zero1) eight.start(); } else if (t) { slot = KEY2; await begin(t, false); if (!S.zero1) eight.start(true); } else { forSea = 'zero'; $('menu').hidden = true; $('nameform').hidden = false; if (!touchy()) $('nameinput').select(); } };
$('part4').onclick = async () => { startAudio(); sfx('ok'); const s = readSave(), t = readSave(KEY2); if (s?.stage >= 18) { await begin(s, false); if (!S.map1) seven.start(); } else if (t) { slot = KEY2; await begin(t, false); if (!S.map1) seven.start(true); } else { forSea = 'map'; $('menu').hidden = true; $('nameform').hidden = false; if (!touchy()) $('nameinput').select(); } };
$('extra').onclick = async () => { startAudio(); sfx('ok'); const s = readSave(); if (s) { await begin(s, false); four.start(); } };
let sure = 0;
$('again').onclick = () => {
  if (Date.now() - sure > 5000) { sure = Date.now(); $('again').textContent = '記録を消します。もう一度押すと消えます'; setTimeout(() => $('again').textContent = 'はじめからやり直す', 5000); return; }
  try { localStorage.removeItem(slot); } catch { /* 保存なし */ } location.reload(); };
addEventListener('pagehide', () => { if (mode === 'play') save(); });

if (!touchy()) for (const [id, k] of [['bHit', 'J'], ['bDodge', 'Space'], ['bEat', 'R']]) $(id).title = `キー: ${k}`;
portraits(); W.setSurvey(0, 0, 30, 18, 1, true); W.setSurvey(1, 0, 7, 9, 1, true); P.x = -.4; P.z = 5.2; P.yaw = Math.PI - .5; npc.crow.hide = npc.sou.hide = npc.seki.hide = npc.mio.hide = npc.kaname.hide = npc.yone.hide = npc.koma.hide = true; W.drawMap();
$('loading').hidden = true; $('menu').hidden = false; { const s = readSave(); if (s) $('cont').hidden = false; if (s?.stage >= 18 && !s.side?.active) $('extra').hidden = false; if (s?.side?.active || s?.sea) $('part2').hidden = true; else if (!(s?.stage >= 18)) { $('new').after($('part2')); const t = readSave(KEY2); $('part2').textContent = t?.sea ? '第二部のつづき' : '第二部から始める'; $('part2').after($('part3')); $('part3').textContent = t?.sato ? '第三部のつづき' : '第三部から始める'; $('part3').after($('part4')); $('part4').textContent = t?.map1 ? '第四部のつづき' : '第四部から始める'; $('part4').after($('part5')); $('part5').textContent = t?.zero1 ? '第五部のつづき' : '第五部から始める'; $('part5').after($('part6')); $('part6').textContent = t?.tun1 ? '第六部のつづき' : '第六部から始める'; $('part6').after($('part7')); $('part7').textContent = t?.kura1 ? '第七部のつづき' : '第七部から始める'; if (t?.tun1 && t.kura1) $('part6').hidden = true; if (t?.zero1 && t.tun1) $('part5').hidden = true; if (t?.sea && (t.sato || t.map1 || t.zero1)) $('part2').hidden = true; if (t?.sato && (t.map1 || t.zero1)) $('part3').hidden = true; if (t?.map1 && t.zero1) $('part4').hidden = true; }
  if (s?.side?.active || s?.sato) $('part3').hidden = true; if (s?.side?.active || s?.map1) $('part4').hidden = true; if (s?.side?.active || s?.zero1) $('part5').hidden = true; if (s?.side?.active || s?.tun1) $('part6').hidden = true; if (s?.side?.active || s?.kura1) $('part7').hidden = true; }
// 新しい版に差し替わったとき、遊んでいた続きから再開する
const hot = window.claude?.hot; hot?.snapshot?.(() => { if (mode === 'title') return {}; if (!boss) save(); return { s: S, k: slot }; });
const boot = d => { if (d?.s?.v === 1) slot = d.k === KEY2 ? KEY2 : KEY, begin({ ...fresh(), ...d.s }, false); };
if (hot?.ready) hot.ready(boot); else if (hot?.data) boot(hot.data);
if (DEBUG) window.__g = { kuraOnly, maxHp, maxFood, hurtHero, get S() { return S; }, get mode() { return mode; }, get boss() { return boss; }, get current() { return current; }, P, npc, foes, items, view, bot, W, ui, level, rod, tug, mark, gauge, margin, hitGauge, hitMargin, moveMargin, shio, hitShio, kage, hitKage, yomu, soko, hitSoko, sage, seno, hitSeno, nozo, hitNozo, oke, hitOke, oto, hitOto, two, three, four, five, six, seven, eight, red, PORT, NIGHT, setHero, toast, town: TOWN, water, markPos: U.marks, travel, enterArea, update, strike, dodge, eat, doAct, endBoss, goal, hud, renderer, scene, cam, render: () => renderer.render(scene, cam), begin, fresh, setCut, get cut() { return cut; }, set cut(v) { cut = v; } };
requestAnimationFrame(t => { last = t; $('fade').classList.remove('on'); frame(t); });
