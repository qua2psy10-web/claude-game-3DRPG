// 第三部の土地「名なしの里」。地図から切り取られ、白いまま残った山の里
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, house, paperize, pathDist, height } from './world.js';

export const SATO = {
  gate: { x: 0, z: 60 }, crow: { x: -4.4, z: 56.4 }, post: { x: 0, z: 51 }, yabu: 20.4, up: -11,
  // 沢が顔を出す淵と、音をまねする岩。順にたどる
  pools: [{ x: -13, z: 40 }, { x: 12, z: 33.5 }, { x: -3, z: 24.5 }],
  fakes: [[{ x: 13.5, z: 42 }, { x: 1.5, z: 35.5 }], [{ x: -20.5, z: 29.5 }, { x: -3, z: 32 }], [{ x: 20.5, z: 25.5 }, { x: 7.5, z: 23.8 }]],
  rows: [{ z: 14.5, safe: 1 }, { z: 4.5, safe: -1 }, { z: -5.5, safe: 0 }], lane: 9,   // 三つの分かれ道。safe: まっすぐな木の道(-1 左, 0 中, 1 右)
  field: { x: -12.5, z: -18.5 }, brook: { x: -17.5, z: -31.5 }, rock: { x: 13.5, z: -16.5 }, home: { x: .5, z: -32.5 }, mid: { x: 0, z: -21 },
  path: { x: 19.6, z: -36 }, arena: { x: 23, z: -47, r: 10.4 }, cedars: [[14.6, -57.4], [24, -60.6], [33.2, -57]],
  spring: { x: -19, z: -50, r: 9.4 }, source: { x: -19, z: -57.4 }, water: null, open: () => false,   // 沢の源(第二章)。open: 割れ目をまたげるか
  crack: [[42, -51], [36.5, -53.4], [31, -54.4], [25, -55.8], [18, -53.4], [10.5, -47], [2, -43], [-8, -41.6], [-17, -40.4], [-25, -36]],
  // 横の尾根へ上がる道(第三章)。stakes: 杭の候補。左右どちらかだけ、土が固い。west: 道が開いているか。fall: 山がくずれたあとは 1
  way: [[-21, -28.6], [-27, -28.6], [-34, -23.5], [-38, -14.5], [-45, -13.4]], ridge: { x: -49, z: -20, r: 9.4, y: 20.6 }, stone: { x: -53.2, z: -23.4 }, west: () => false, fall: 0, giants: [], houses: [],
};
// 杭の候補。道の中心から左右に 2.1m。good の側がまっすぐな杉
export const STAKES = [[-25.6, -28.6, 0, 1, 1], [-31.2, -25.6, .589, .808, -1], [-36.3, -18.4, .913, .406, -1], [-41.6, -14, .155, .988, 1]].map(([x, z, nx, nz, good]) => ({ x, z, good, at: s => ({ x: x + nx * 2.1 * s, z: z + nz * 2.1 * s }), side: (s, a) => ({ x: x + nx * 4.1 * s + nz * a, z: z + nz * 4.1 * s - nx * a }) }));
const { arena: A, rows: ROWS, lane: LW, spring: B, source: Q } = SATO;
const LIM = [[-90, 21], [-38, 21], [-14, 22], [-9.5, 13], [19, 13], [25, 24], [50, 24], [58, 9], [64, 7], [90, 7]];
const lim = z => { for (let i = 1; i < LIM.length; i++) if (z <= LIM[i][0]) { const [a, p] = LIM[i - 1], [b, q] = LIM[i]; return p + (q - p) * (z - a) / (b - a); } return 7; };
const RG = SATO.ridge, seg = (x, z, l) => { let m = 99; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; };
export const westOut = (x, z) => Math.min(seg(x, z, SATO.way) - 3.6, Math.hypot(x - RG.x, z - RG.z) - RG.r);   // 尾根道から、どれだけ外か
// 歩ける範囲から、どれだけ外にいるか(m)
export const outer = (x, z) => SATO.west() ? Math.min(inner(x, z), westOut(x, z)) : inner(x, z);
const inner = (x, z) => Math.min(Math.max(Math.abs(x) - lim(z), z - 63, -38 - z), Math.hypot(x - A.x, z - A.z - .6) - 14.2, Math.hypot(x - B.x, z - B.z) - 13);
const BASE = [[-80, 13], [-46, 12.6], [-37, 11], [-12, 10.6], [-8.5, 10.2], [19.5, 3.7], [24, 3.2], [40, 1.6], [64, 0], [90, 0]];
const base = z => { for (let i = 1; i < BASE.length; i++) if (z <= BASE[i][0]) { const [a, p] = BASE[i - 1], [b, q] = BASE[i]; return p + (q - p) * (z - a) / (b - a); } return 0; };
// 西の斜面。尾根まで、ゆるく上がる
const WEST = [[-90, 11], [-72, 16], [-58, 20.6], [-41, 20.6], [-21, 11.1], [90, 11.1]], cap = x => { for (let i = 1; i < WEST.length; i++) if (x <= WEST[i][0]) { const [a, p] = WEST[i - 1], [b, q] = WEST[i]; return p + (q - p) * (x - a) / (b - a); } return 11; };
// くずれる土地。割れ目と古い線で囲まれた所
const LAND = [...SATO.crack.slice(4), [-19.6, -37.2], [-14.4, -33], [-14.5, -24], [-14.9, -14.6], [-8, -13.7], [2, -14], [11.4, -14.4], [13.2, -18.4], [13.5, -27], [13.9, -36], [16.4, -45]], RING = [...LAND, LAND[0]];
const inLand = (x, z) => { let c = false; for (let i = 0, j = LAND.length - 1; i < LAND.length; j = i++) { const [a, b] = LAND[i], [p, q] = LAND[j]; if (b > z !== q > z && x < (p - a) * (z - b) / (q - b) + a) c = !c; } return c; };
export const mudDepth = (x, z) => { if (x < -30 || x > 24 || z < -58 || z > -9) return 0; const d = seg(x, z, RING); return smooth(-1.6, 3.6, inLand(x, z) ? d : -d) * (2.75 + (fbm(x * .16 + 3, z * .16) - .5) * 2.6); };
export const satoHeight = (x, z) => rawHeight(x, z) + (SATO.fall ? mudDepth(x, z) : 0);
export function rawHeight(x, z) {
  const o = inner(x, z), n = fbm(x * .1 + 31, z * .1 + 7) - .5, town = smooth(-8, -13, z); let h = base(z) + n * lerp(1.6, .5, town);
  for (const p of SATO.pools) h -= .75 * (1 - smooth(1.2, 2.6, Math.hypot(x - p.x, z - p.z)));
  const f = SATO.field, d = Math.hypot((x - f.x) / 1.25, z - f.z); if (d < 9) h += (Math.round((f.z - z) * .42) * .28 - .1) * (1 - smooth(6, 8.6, d));   // 段々の田
  h -= .8 * (1 - smooth(.9, 2.1, Math.hypot(x - SATO.brook.x, z - SATO.brook.z)));
  const k = Math.hypot(x - A.x, z - A.z); h = lerp(12.6, h, smooth(9, 15, k)); { const q = Math.hypot(x - B.x, z - B.z); h = lerp(12.9, h, smooth(9, 14, q)) - .9 * (1 - smooth(1.6, 3, Math.hypot(x - Q.x, z - Q.z))); }
  if (o > 0) h += smooth(0, 5, o) * 3.4 + Math.min(26, Math.max(0, o - 2) * (z < -36 ? .95 : z > 50 ? .5 : .62)) * (.75 + fbm(x * .06, z * .06 + 9) * .6);
  if (x < -20.5) { const w = smooth(-20.5, -23, x) * smooth(-52, -34, z) * (1 - smooth(-9, -2, z)), c = cap(x); if (w > 0) h = lerp(h, Math.min(h, c + .5 + n * 1.2), w); h = lerp(c + n * .25, h, smooth(-.6, 4.4, westOut(x, z))); }
  return h;
}
const PATHS = [[[0, 66], [0, 51], [0, 45]], [[0, -9], [0, -20], [1, -30]], [[0, -21], [-9, -20]], [[0, -22], [-9, -27], [-15.5, -29.5]], [[1, -20], [10.5, -18]], [[3, -25], [14, -31], [19.6, -36], [21, -42]]];
const C = n => new THREE.Color(n), COL = { g1: C('#7f9a56'), g2: C('#9bab62'), leaf: C('#a9825a'), dirt: C('#c9ab82'), mud: C('#8a7352'), rock: C('#7e7a72'), rock2: C('#a29c90') };
function satoColor(x, z, out) {
  const n = fbm(x * .13 + 5, z * .13 + 21), e = .6, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), f = SATO.field;
  out.copy(COL.g1).lerp(COL.g2, smooth(.3, .7, n)); if (z < -37 || z > 20) out.lerp(COL.leaf, .55 * smooth(.35, .6, n)); out.lerp(COL.mud, (1 - smooth(5, 7, Math.hypot((x - f.x) / 1.25, z - f.z))) * .8);
  out.lerp(COL.dirt, 1 - smooth(.8, 1.7, pathDist(x, z, PATHS))); out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.8, 1.25, sl)); return out;
}

const cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), dode = r => new THREE.DodecahedronGeometry(r), ico = r => new THREE.IcosahedronGeometry(r, 1);
const V = (x, y, z) => new THREE.Vector3(x, y, z), tube = (pts, r, n = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7);
const crown = (y, z = 0) => [part(cone(1.25, 2.1), '#355f4c', { p: [0, y, z] }), part(cone(1.0, 1.9), '#3d6e57', { p: [0, y + 1.2, z], r: [0, .5, 0] }), part(cone(.66, 1.7), '#4a7f64', { p: [0, y + 2.4, z], r: [0, 1, 0] })];
// まっすぐな杉と、根もとが斜面の下へ曲がった杉
export const sugi = () => merge([part(cyl(.17, .27, 3.4), '#8a5f42', { p: [0, 1.7, 0] }), ...crown(4.1)], true);
export const magari = () => merge([part(tube([[0, -.2, -.2], [0, .22, .75], [0, .8, 1.5], [0, 1.7, 1.72], [0, 2.7, 1.5], [0, 3.6, 1.3]], .24, 12), '#8a5f42'), ...crown(4.2, 1.25)], true);
export const sasa = () => merge([...Array(11)].map((_, i) => { const a = i * 2.4, r = .12 + (i % 4) * .17, t = .28 + (i % 3) * .16; return part(cone(.13, 1.25 + (i % 3) * .3, 4), ['#7f9b5e', '#94ad6c', '#6b8750'][i % 3], { p: [Math.cos(a) * r * 1.5, .5, Math.sin(a) * r * 1.5], r: [Math.sin(a) * t, a, -Math.cos(a) * t], s: [1, 1, .35] }); }), true);

function buildSato(scene) {
  SATO.fall = 0; makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(2803);
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  const spots = { sugi: [], magari: [], sasa: [], rock: [], tuft: [] }, all = [...SATO.pools, ...SATO.fakes.flat()], H = Math.hypot;
  const far = (x, z, m) => colliders.every(c => H(c.x - x, c.z - z) > m + c.r * .6);

  // 分かれ道: 道ごとに木を並べ、あいだを岩で仕切る
  for (const w of ROWS) {
    for (let k = -1; k <= 1; k++) for (const s of [-1, 1]) for (const dz of [-3, -.2, 2.6]) { const x = k * LW + s * 2.95 + (R() - .5) * .3, z = w.z + dz; spots[k === w.safe ? 'sugi' : 'magari'].push({ x, z, s: 1.24 + R() * .2, y: k === w.safe ? R() * 6 : (R() - .5) * .5 }); colliders.push({ x, z, r: .32 }); }
    for (const x of [-4.5, 4.5]) for (const dz of [-3.1, -1.1, .9, 2.9]) { spots.rock.push({ x, z: w.z + dz, s: .85 + R() * .4, y: R() * 6 }); colliders.push({ x, z: w.z + dz, r: 1.05 }); }
  }
  // 霧の森。淵とこだま岩のまわりは空けておく
  for (let i = 0, n = 0; i < 4000 && n < 120; i++) { const x = (R() - .5) * 58, z = 22 + R() * 42; if (inner(x, z) > 7 || pathDist(x, z, PATHS) < 2.6 || !far(x, z, 2.5) || all.some(p => H(x - p.x, z - p.z) < 3.2) || H(x, z - 46) < 5 || H(x, z - 21) < 3.5) continue; const s = .95 + R() * .5; spots.sugi.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: .36 * s }); n++; }
  // 里をかこむ山と、杉林
  const keep = [...SATO.crack.map(([x, z]) => ({ x, z, m: 2.6 })), { ...SATO.home, m: 8 }, { ...SATO.brook, m: 4 }];
  for (let i = 0, n = 0; i < 9000 && n < 215; i++) { const x = (R() - .5) * 118, z = 62 - R() * 134, o = inner(x, z), k = H(x - A.x, z - A.z); if (o < (z < -38 ? .6 : 1.6) || o > 24 || (o < 0 && k < 12) || !far(x, z, 2.7) || keep.some(p => H(x - p.x, z - p.z) < p.m) || SATO.cedars.some(c => H(x - c[0], z - c[1]) < 3.6)) continue; if (z < -38 && z > -52 && x > 4 && x < 12) continue; const bent = o < 7 && z < -10 && z > -36, s = 1 + R() * .6; spots[bent && R() < .6 ? 'magari' : 'sugi'].push({ x, z, s, y: bent ? (R() - .5) * .8 : R() * 6 }); colliders.push({ x, z, r: .36 * s }); n++; }
  for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = 11.6 + R() * 2.2, x = A.x + Math.cos(a) * r, z = A.z + Math.sin(a) * r; if (H(x - SATO.path.x, z - SATO.path.z) < 5 || z < -52.5 || !far(x, z, 2.1)) continue; const s = 1.05 + R() * .4; spots.sugi.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: .4 * s }); }
  // 笹と草
  for (const p of all) for (let i = 0; i < 5; i++) { const a = i * 1.257 + p.x, r = 1.5 + (i % 2) * .5; spots.sasa.push({ x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, s: .85 + R() * .4, y: R() * 6 }); }
  for (let i = 0; i < 1500; i++) { const x = (R() - .5) * 62, z = 62 - R() * 122, o = inner(x, z); if (o > 9 || pathDist(x, z, PATHS) < 1.5 || H(x - A.x, z - A.z) < 9 || H((x - SATO.field.x) / 1.25, z - SATO.field.z) < 6.4 || all.some(p => H(x - p.x, z - p.z) < 1.8)) continue; const wood = z > 21 || z < -38; if (R() < (wood ? .24 : .05)) { if (Math.abs(z - 20.4) > 2 && spots.sasa.length < 260) spots.sasa.push({ x, z, s: .5 + R() * .5, y: R() * 6 }); } else spots.tuft.push({ x, z, s: .6 + R() * .8, y: R() * 6 }); }
  for (let i = 0, n = 0; i < 500 && n < 26; i++) { const x = (R() - .5) * 60, z = 60 - R() * 110, o = inner(x, z); if (o < .8 || o > 9 || !far(x, z, 2)) continue; const s = .6 + R() * 1; spots.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s }); n++; }
  // 尾根道にかかる木はのけて、杭の候補のわきに、まっすぐな杉と曲がった杉を植える
  for (const k in spots) spots[k] = spots[k].filter(p => { const w = westOut(p.x, p.z); if (p.x > -21 || w > (k === 'tuft' ? -1.5 : k === 'sasa' ? .3 : 1.3)) return true; const i = colliders.findIndex(c => c.x === p.x && c.z === p.z); if (i >= 0) colliders.splice(i, 1); return false; });
  for (const q of STAKES) for (const s of [-1, 1]) for (const a of [-1.5, 1.5]) { const { x, z } = q.side(s, a); if (colliders.some(c => H(c.x - x, c.z - z) < 1.2)) continue; spots[s === q.good ? 'sugi' : 'magari'].push({ x, z, s: 1.2 + (a > 0 ? .12 : 0), y: s === q.good ? a : 1.57 + a * .2 }); colliders.push({ x, z, r: .32 }); }
  plant(scene, { sugi: sugi(), magari: magari(), sasa: sasa(), rock: flora.rock(), tuft: flora.tuft() }, spots, mat, ['sasa', 'tuft']);

  // 三本の大杉。三本目だけ、わずかに傾いている
  const giant = merge([part(cyl(.85, 1.25, 9, 10), '#7d553b', { p: [0, 4.4, 0] }), ...[...Array(6)].map((_, i) => part(cone(.5, 2.2, 5), '#6f4a33', { p: [Math.cos(i * 1.05) * 1.15, .6, Math.sin(i * 1.05) * 1.15], r: [Math.sin(i * 1.05) * -.35, 0, Math.cos(i * 1.05) * .35] })), part(new THREE.TorusGeometry(1.06, .13, 6, 18).rotateX(1.57), '#e3cf9a', { p: [0, 2.6, 0] }), ...[0, 1, 2, 3].map(i => part(box(.22, .5, .03), '#fdfaf0', { p: [Math.sin(i * 1.57) * 1.14, 2.25, Math.cos(i * 1.57) * 1.14], r: [0, i * 1.57, 0] })), part(cone(3.1, 4.4, 9), '#2f5a47', { p: [0, 9.6, 0] }), part(cone(2.5, 4, 9), '#386753', { p: [0, 12, 0], r: [0, .4, 0] }), part(cone(1.7, 3.6, 9), '#437a60', { p: [0, 14.2, 0], r: [0, .8, 0] })], true);
  SATO.cedars.forEach(([x, z], i) => { const m = add(giant, x, z, i, 1.5, height(x, z) - .3); if (i === 2) m.rotation.set(.085, 2, .03, 'YXZ'); SATO.giants[i] = m; });

  // 里の家と小物
  const h1 = house('#e6dcc6', '#6b5a48', 5.4, 3.8), h2 = house('#e9e0cd', '#77664f'), h3 = house('#ded2ba', '#5f6458', 3.7);
  const thatch = merge([part(new THREE.CylinderGeometry(.001, 3.6, 2.3, 4, 1).rotateY(Math.PI / 4), '#b79a63', { s: [1.5, 1, 1.08] }), part(box(2.6, .35, .55), '#8c7346', { p: [0, 1.15, 0] })], true);
  const home = (g, x, z, ry, r, roof) => { SATO.houses.push([add(g, x, z, ry, r), roof && add(thatch, x, z, ry, 0, height(x, z) + 3.1)].filter(Boolean)); };
  home(h1, SATO.home.x, SATO.home.z - 2, 0, 3.2, true); home(h2, -8.4, -30.6, .5, 2.8, true); home(h3, 9.6, -28.4, -.5, 2.6); home(h2, 18.2, -23.4, -1.3, 2.8, true); home(h3, -19, -23, 1.3, 2.5);
  const kaki = merge([...[-1, 1].map(s => part(cyl(.05, .06, 2.2), '#6b4a31', { p: [s * 1.5, 1.05, 0] })), part(cyl(.04, .04, 3.3), '#7d5a3d', { p: [0, 2.1, 0], r: [0, 0, 1.57] }), ...[...Array(8)].flatMap((_, i) => [0, 1, 2, 3].map(j => part(ico(.1), i % 2 ? '#e2772f' : '#d3632a', { p: [-1.25 + i * .36, 1.82 - j * .25, 0] })))], true);
  add(kaki, 5.3, -27.6, -.3, .5); add(kaki, 17, -30.6, -1.1, .5);
  const logs = merge([...Array(9)].map((_, i) => part(cyl(.2, .2, 1.7, 8), i % 2 ? '#a57a50' : '#8f6640', { p: [(i % 3 - 1) * .42 + (Math.floor(i / 3) % 2) * .16, .2 + Math.floor(i / 3) * .36, 0], r: [1.57, 0, 0] })), true); add(logs, -4.6, -31.4, .4, 1); add(logs, 20.4, -28.4, 1.2, 1);
  add(merge([part(cyl(.42, .3, .75, 10), '#7a5b48', { p: [0, .38, 0] }), part(cyl(.36, .36, .05, 10), '#5e93a0', { p: [0, .74, 0] })], true), 4.3, -30.6, 0, .5);
  // まねき岩
  add(merge([part(dode(1.5), '#8b867b', { p: [0, .9, 0], s: [1.1, .95, 1] }), part(dode(.85), '#a09a8d', { p: [.35, 2.35, 0], s: [.8, 1.25, .8], r: [0, 0, -.25] }), part(dode(.55), '#b3ad9f', { p: [-.15, 3.35, .1], s: [1.5, .6, .8], r: [0, 0, .5] }), part(ico(.45), '#7d9a62', { p: [-.6, 1.9, .5], s: [1.2, .4, 1] })], true), SATO.rock.x, SATO.rock.z, -.6, 1.7);
  // かかし
  const f = SATO.field; add(merge([part(cyl(.05, .06, 2), '#7d5a3d', { p: [0, 1, 0] }), part(cyl(.04, .04, 1.5), '#7d5a3d', { p: [0, 1.35, 0], r: [0, 0, 1.57] }), part(box(1.1, .6, .2), '#5f7f9a', { p: [0, 1.2, 0] }), part(ico(.24), '#efe3c8', { p: [0, 1.85, 0] }), part(cone(.45, .28, 10), '#d8b979', { p: [0, 2.1, 0] })], true), f.x - 3.4, f.z - 1.5, .4, .3);
  const rice = merge([0, 1, 2, 3, 4].map(i => part(cone(.05, .75, 3), i % 2 ? '#d5b85a' : '#c3a548', { p: [Math.cos(i * 1.26) * .12, .34, Math.sin(i * 1.26) * .12], r: [Math.sin(i * 1.26) * .3, 0, -Math.cos(i * 1.26) * .3] })), true), rs = { rice: [] };
  for (let i = -9; i <= 9; i++) for (let j = -7; j <= 7; j++) { const x = f.x + i * .72 + (j % 2) * .3, z = f.z + j * .74; if (H((x - f.x) / 1.25, z - f.z) < 5.2 && j % 3 && H(x - f.x - 3.4, z - f.z) > 1.8) rs.rice.push({ x, z, s: .9 + R() * .3, y: R() * 6 }); } plant(scene, rs.rice.length ? { rice } : {}, rs, mat, ['rice']);
  // 水。淵と、里を流れる沢
  const wm = paperize(new THREE.MeshLambertMaterial({ color: '#7fb3bd', emissive: '#1f4a52', side: THREE.DoubleSide }), false, true), vm = paperize(new THREE.MeshLambertMaterial({ color: '#7fb3bd', emissive: '#1f4a52', side: THREE.DoubleSide }), false, true), disc = (x, z, r, y, w = wm) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), w); m.position.set(x, y, z); scene.add(m); };
  for (const p of SATO.pools) disc(p.x, p.z, 1.9, height(p.x, p.z) + .42); disc(SATO.brook.x, SATO.brook.z, 1.75, height(SATO.brook.x, SATO.brook.z) + .45, vm); disc(Q.x, Q.z, 2.4, height(Q.x, Q.z) + .5, vm); SATO.water = vm;
  const run = [[-19.5, -56], [-24.5, -54], [-27, -49], [-26, -44], [-23.5, -40], [-21.5, -37], [-19.5, -34.5], [-17.5, -31.5], [-19.6, -28], [-21, -24], [-21, -19], [-20.6, -14.4]], pts = new THREE.CatmullRomCurve3(run.map(([x, z]) => V(x, 0, z))).getPoints(66), v = [], ix = [];
  pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], a = Math.atan2(q.x - o.x, q.z - o.z), w = .62 + Math.sin(i) * .1; for (const s of [-1, 1]) { const x = p.x + Math.cos(a) * w * s, z = p.z - Math.sin(a) * w * s; v.push(x, height(x, z) + .1, z); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, vm));
  return {};
}
AREAS.sato = { height: satoHeight, color: satoColor, build: buildSato, still: true, ink: true, wet: (x, z) => [...SATO.pools, SATO.brook].some(p => Math.hypot(x - p.x, z - p.z) < 1.7) };
