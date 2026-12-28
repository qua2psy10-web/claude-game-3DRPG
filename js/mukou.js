// 第六部の土地「ひとえ峠の西の尾根」。南が谷の口、北がかさねの口。二つの口は、まん中の山にさえぎられて、たがいに見えない
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, house, paperize, height } from './world.js';

export const TANI = { x: -3, z: 56 }, KASA = { x: 5, z: -56 };            // 高い竿を立てる所。谷の口と、かさねの口
export const lineX = z => lerp(KASA.x, TANI.x, (z - KASA.z) / (TANI.z - KASA.z));   // 二本の竿を結ぶ、まっすぐな線
export const FACE = 49.6, POST = 22, TOP = 12.4;                           // 掘りはじめる岩の壁(中心からの距離)、尾根の竿場、尾根の高さ
export const KIRI = { x: 2, z: -1, r: 10 }, KOYA = { x: -13.4, z: 5 };
const P1 = [[-3, 64], [-3, 53], [8, 47], [15, 41], [7, 35.4], [-6, 32], [-7, 27], [-1, 22], [1, 10], [1, 0]], P2 = [[5, -64], [5, -53], [-6, -47], [-13, -41], [-5, -35.4], [8, -32], [9, -27], [3, -22], [1, -10], [1, 0]];
const H = Math.hypot, seg = (x, z, l) => { let m = 99; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, H(x - ax - dx * t, z - az - dz * t)); } return m; };
export const pathD = (x, z) => seg(x, z, z > 0 ? P1 : P2);
// 歩ける範囲から、どれだけ外にいるか(m)
export function mukouOuter(x, z) {
  const s = Math.abs(z), top = (H((x - 1) / 18, z / 27) - 1) * 18, yard = Math.max(Math.abs(x - lineX(z)) - 12, 49.6 - s, s - 64);
  const wall = s > 38 && s < FACE + .3 && Math.abs(x - lineX(z)) < 4.6 ? 1 : -9; return Math.max(Math.min(pathD(x, z) - 4.6, top, yard), s - 65.5, wall);
}
export function mukouHeight(x, z) {
  const s = Math.abs(z), t = Math.min(1, Math.max(0, (50 - s) / 25)), n = fbm(x * .1 + 31, z * .1 + 57) - .5, u = Math.abs(x - lineX(z)), o = mukouOuter(x, z), pd = pathD(x, z);
  let h = TOP * lerp(t, t * t * (3 - 2 * t), .5) + n * lerp(.5, 1.1, smooth(2, 7, pd)) * smooth(0, .2, t);
  const side = smooth(5, 11, u) * smooth(1.5, 5, o); h += side * (2 + Math.min(17, Math.max(0, o - 4) * .72) * (.65 + fbm(x * .06 + 4, z * .06) * .8));   // 両わきは、もっと高い山
  if (s > 40 && s < FACE) h = lerp(Math.max(h, 3.7 + n * .5), h, smooth(3.2, 5.6, u));      // 口の岩の壁
  if (s >= FACE && s < FACE + 1.4) h = lerp(0, h, smooth(3.2, 5.6, u)); return s > 66 ? h - smooth(66, 80, s) * 1.5 * (1 - side) : h;
}
const C = n => new THREE.Color(n), COL = { g1: C('#5d9a45'), g2: C('#83b14d'), k1: C('#5b9160'), k2: C('#88b56a'), dirt: C('#cbab7c'), rock: C('#847d76'), rock2: C('#a89f92') };
function color(x, z, out) {
  const n = fbm(x * .12 + 9, z * .12 + 3), e = .6, sl = H(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), k = smooth(12, -12, z), u = Math.abs(x - lineX(z)), s = Math.abs(z);
  out.copy(COL.g1).lerp(COL.g2, smooth(.3, .7, n)); if (k > 0) out.lerp(n > .5 ? COL.k2 : COL.k1, k * .75);
  out.lerp(COL.dirt, 1 - smooth(1, 1.9, pathD(x, z) + (noise(x * .8, z * .8) - .5))); if (s > FACE) out.lerp(COL.dirt, (1 - smooth(5, 9, H(u * .9, s - 54) + (noise(x, z) - .5) * 2)) * .85);
  out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.95, 1.5, sl)); return out;
}
function build(scene) {
  makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(6106), sp = { pine: [], buna: [], rock: [], tuft: [], flower: [] };
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), dode = r => new THREE.DodecahedronGeometry(r);
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  // 谷がわ: 板屋根の家と、坑木の山
  const h1 = house('#eadfc8', '#8a5a3b'), h2 = house('#dfd0b2', '#5e6b63', 4.6), busy = [[KOYA.x, KOYA.z, 5]]; for (const [x, z, r, g] of [[-15.5, 60, 1.2, h1], [-16.5, 53.5, 1.5, h2], [11.6, 61, -1.3, h2]]) { add(g, x, z, r, 2.7); busy.push([x, z, 4.4]); }
  const logs = merge([0, 1, 2, 3, 4, 5].map(i => part(cyl(.17, .19, 3.2, 8), i % 2 ? '#b58a5a' : '#a67a4e', { p: [(i < 3 ? i - 1 : i < 5 ? i - 3.5 : 0) * .38, .18 + (i < 3 ? 0 : i < 5 ? .33 : .66), 0], r: [1.57, 0, 0] })), true); for (const [x, z, r] of [[5.6, 60.4, .5], [7.4, 58.2, .6], [-3.2, -60.6, 1.2]]) { add(logs, x, z, r, 1.2); busy.push([x, z, 2.6]); }
  // かさねがわ: 紙すきの家と、紙を干す台
  const k1 = house('#eee5d2', '#5a6f86', 4.4), k2 = house('#e8dcc4', '#8c5a44', 3.8); for (const [x, z, r, g] of [[15.4, -60.4, -1.2, k1], [16.4, -53.6, -1.5, k2], [-7.8, -61.6, 1.2, k1]]) { add(g, x, z, r + (x > 0 ? 0 : 0), 2.7); busy.push([x, z, 4.4]); }
  const rack = merge([...[-1, 0, 1].map(s => part(cyl(.05, .06, 2.1), '#7a5a3c', { p: [s * 1.6, 1, 0] })), part(cyl(.04, .04, 3.6), '#8a6a48', { p: [0, 2, 0], r: [0, 0, 1.57] }), ...[0, 1, 2, 3, 4, 5].map(i => part(box(.46, 1.1, .02), i % 5 === 2 ? '#a9cbe0' : '#fffdf4', { p: [-1.4 + i * .56, 1.4, .02 * (i % 2)] }))], true); for (const [x, z, r] of [[11.6, -62.2, .2], [12.4, -58, -.3], [-2.4, -63.2, .1]]) { add(rack, x, z, r, 1.2); busy.push([x, z, 2.6]); }
  // 尾根の小屋と、六地蔵
  add(house('#d9c7a2', '#6f5a3e', 3.6, 3), KOYA.x, KOYA.z, 1.35, 2.3); add(merge([part(box(1.5, .1, .4), '#8a6a48', { p: [0, .42, 0] }), ...[-.6, .6].map(x => part(box(.1, .42, .36), '#6b4a31', { p: [x, .2, 0] }))], true), KOYA.x + 2.9, KOYA.z + 1.9, 1.35, .5);
  const jizo = merge([part(cyl(.2, .26, .62, 8), '#9a958b', { p: [0, .4, 0] }), part(new THREE.IcosahedronGeometry(.2, 1), '#a7a298', { p: [0, .86, 0] }), part(cyl(.23, .26, .16, 8), '#c23b2a', { p: [0, .62, 0] }), part(box(.62, .14, .5), '#857f76', { p: [0, .06, 0] })], true); for (let i = 0; i < 6; i++) add(jizo, 15.2 - i * .16, 5.6 - i * .95, -1.5, .3); busy.push([15, 3.2, 4]);
  // 口の両わきの岩
  for (const s of [1, -1]) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) add(part(dode(.9 + i * .22), i % 2 ? '#7d766f' : '#968d82', { s: [1.1, 1.2, 1] }), lineX(s * FACE) + q * (4 + i * 1.1), s * (FACE - .2 - i * .9), i + q, i ? 0 : .9, height(lineX(s * FACE) + q * (4.4 + i * 1.1), s * (FACE + .6)) + .2 + i * .5);
  // 草木。二本の竿を見通す所には、背の高い木を植えない
  const ok = (x, z, m) => busy.every(b => H(x - b[0], z - b[1]) > b[2] + m); for (let i = 0, n = 0; i < 12000 && n < 330; i++) { const x = (R() - .5) * 120, z = (R() - .5) * 156, o = mukouOuter(x, z); if (o < 1.2 || o > 27 || Math.abs(x - lineX(z)) < 8.5 || pathD(x, z) < 3.4 || !ok(x, z, 0) || !colliders.every(c => H(c.x - x, c.z - z) > 2.3)) continue; const s = .85 + R() * .6; sp[R() < (z > 0 ? .62 : .4) ? 'pine' : 'buna'].push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: .42 * s }); n++; }
  for (let i = 0, n = 0; i < 900 && n < 44; i++) { const x = (R() - .5) * 70, z = (R() - .5) * 128, o = mukouOuter(x, z); if (o < -.6 || o > 8 || H(x - KIRI.x, z - KIRI.z) < 13 || pathD(x, z) < 2.6 || !ok(x, z, 0) || !colliders.every(c => H(c.x - x, c.z - z) > 1.8)) continue; const s = .5 + R() * .8; sp.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s * .9 }); n++; }
  for (let i = 0; i < 2600; i++) { const x = (R() - .5) * 84, z = (R() - .5) * 134, o = mukouOuter(x, z); if (o > 9 || pathD(x, z) < 1.7 || !ok(x, z, -1.6) || (Math.abs(z) > FACE - 1 && Math.abs(x - lineX(z)) < 7)) continue; sp[R() < .2 ? 'flower' : 'tuft'].push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { pine: flora.conifer(), buna: flora.round('#5f9f45', '#7ab354', '#4d8a3c'), rock: flora.rock(), tuft: flora.tuft(), flower: flora.flower() }, sp, mat, ['tuft', 'flower']); return { update() { } };
}
AREAS.mukou = { height: mukouHeight, color, build, still: true, wet: () => false };
