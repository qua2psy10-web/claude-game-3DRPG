// 第三章の土地「千杭」。測り尽くされて動かない、升目の町。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, smooth, lerp, rng, pathDist, makeGround, plant, flora, house, paperize, height } from './world.js';

const CELL = 9, CZ = 4, CW = 3;                    // 升目の幅、水路の中心と半幅
export const N = {
  gate: { x: 54, z: 24 }, kaname: { x: 6, z: 17 }, arena: { x: 8, z: -30 }, road: 22, foot: -12, canal: CZ,
  // 要の杭がある場所。石の標は残し、木の杭だけを抜く
  sites: {
    a: { x: 32, z: 40, name: '東の畑', posts: [[-2.6, 1.2, 'wood'], [2.4, 1.6, 'stone'], [.2, -2.6, 'wood']] },
    b: { x: -32, z: 27, name: '西の長屋', posts: [[2.6, -1, 'stone'], [-2.4, -1.4, 'wood'], [-.3, 2.6, 'wood']] },
    c: { x: -32, z: -30, name: '北の井戸', posts: [[-.2, 2.7, 'wood'], [-2.7, -.8, 'wood'], [2.5, -1.6, 'stone']] },
  },
  brands: [[44, 14], [14, 45], [-14, 34], [-47, 12], [32, -20]],
};
const level = (i, j) => Math.round((fbm(i * .55 + 13, j * .55 + 47) - .46) * 11) * .55;
const FLATS = [[6, 20, 13, 17], [8, -30, 14, 18], [54, 24, 4, 8], ...Object.values(N.sites).map(s => [s.x, s.z, 5, 8])];
function townHeight(x, z) {
  const u = x / CELL - .5, v = z / CELL - .5, i = Math.floor(u), j = Math.floor(v), a = smooth(.45, .55, u - i), b = smooth(.45, .55, v - j);
  let h = lerp(lerp(level(i, j), level(i + 1, j), a), lerp(level(i, j + 1), level(i + 1, j + 1), a), b);
  for (const [fx, fz, r0, r1] of FLATS) h = lerp(0, h, smooth(r0, r1, Math.max(Math.abs(x - fx), Math.abs(z - fz))));
  h = lerp(0, h, smooth(CW + 1.6, CW + 5, Math.abs(z - CZ)));
  h += Math.round(smooth(.88, 1.25, Math.max(Math.abs(x) / 66, Math.abs(z) / 74)) * 9) * 2.2;   // 町を囲む段
  return lerp(-1.9, h, smooth(CW - .25, CW + .25, Math.abs(z - CZ)));
}
// 橋の上なら高さを返す。foot は第三章の結末で架かる小さな橋
export const town = { foot: false };
export function townDeck(x, z) {
  if (Math.abs(z - CZ) > CW + .9) return null; const u = (z - CZ) / (CW + .9);
  if (Math.abs(x - N.road) < 1.75) return .22; if (town.foot && Math.abs(x - N.foot) < 1.35) return .12 + .75 * (1 - u * u); return null;
}
export const inCanal = (x, z) => Math.abs(z - CZ) < CW + .35 && townDeck(x, z) === null;
const PATHS = [[[58, 24], [40, 24], [22, 24], [6, 24]], [[22, 24], [22, -12], [8, -12], [8, -30]], [[32, 24], [32, 40]], [[6, 24], [-20, 24], [-32, 27]], [[8, -12], [-32, -12], [-32, -30]]];
const C = n => new THREE.Color(n), COL = { a: C('#7fb04a'), b: C('#a9c65a'), c: C('#c3b65a'), dirt: C('#d3b283'), stone: C('#a59d8f'), wall: C('#9a8a6c') };
function townColor(x, z, out) {
  const n = fbm(x * .13 + 2, z * .13 + 6); out.copy(COL.a).lerp(COL.b, smooth(.3, .7, n)).lerp(COL.c, smooth(.62, .8, n));
  const e = .5, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)); out.lerp(COL.wall, smooth(.35, .8, sl));
  out.lerp(COL.dirt, 1 - smooth(1.1, 1.8, pathDist(x, z, PATHS))); if (Math.abs(z - CZ) < CW + 1.1) out.lerp(COL.stone, .85);
  if (Math.hypot(x - 8, z + 30) < 13) out.lerp(COL.dirt, .75); return out;
}
function buildTown(scene) {
  makeGround(scene);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
  const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), live = paperize(new THREE.MeshLambertMaterial({ vertexColors: true }), false, false, true);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(170, CW * 2 + .4, 90, 3).rotateX(-Math.PI / 2), paperize(new THREE.MeshLambertMaterial({ color: '#4fa6b4', emissive: '#12404a' }), false, true)); water.position.set(0, -.75, CZ); scene.add(water);
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  // 町並み。どの家も升目にそろっている
  const hs = [house('#e6dfd0', '#5a6470', 4.6), house('#ddd3bf', '#7a5b45', 4), house('#ece4d2', '#4f6e6a', 4.2)], Q = Math.PI / 2, homes = [];
  [[-4.5, 13.5, 2], [13.5, 31.5, 2], [4.5, 31.5, 2], [-4.5, 31.5, 1], [15.5, 13.5, 3], [40.5, 31.5, 2], [40.5, 40.5, 3], [-22.5, 31.5, 1], [-40.5, 31.5, 1], [-31.5, 36.5, 2], [-22.5, 13.5, 0], [-40.5, 13.5, 1], [-22.5, -31.5, 3], [-40.5, -22.5, 1], [-40.5, -36, 1], [31.5, -13.5, 3], [27.5, -36, 3], [-9, -31.5, 1], [-13.5, -20, 0], [13.5, 50, 2]].forEach(([x, z, r], i) => { add(hs[i % 3], x, z, r * Q, 2.8); homes.push({ x, z }); });
  // 水路の石積みと、町の橋
  add(merge([-1, 1].flatMap(s => [...Array(19)].map((_, i) => part(box(8.9, .5, .5), i % 2 ? '#a59d8f' : '#b7ae9e', { p: [(i - 9) * 9, .06, CZ + s * (CW + .3)] }))), true), 0, 0, 0, 0, 0);
  add(merge([part(box(3.6, .3, CW * 2 + 2), '#a79d8e', { p: [0, .06, 0] }), ...[-1, 1].map(s => part(box(.25, .8, CW * 2 + 2), '#8d8375', { p: [s * 1.8, .5, 0] }))], true), N.road, CZ, 0, 0, 0);
  const well = merge([part(box(1.8, .9, 1.8), '#998e7f', { p: [0, .45, 0] }), part(box(1.3, .1, 1.3), '#31525a', { p: [0, .88, 0] }), ...[-1, 1].map(s => part(box(.14, 2.4, .14), '#6b4a31', { p: [s * .8, 1.2, 0] })), part(box(2.3, .16, 1.7), '#5a6470', { p: [0, 2.45, 0] })], true); add(well, -36, -31, 0, 1.3); add(well, 9, 24.8, 0, 1.3);
  // 升目の線に並ぶ杭
  const stake = merge([part(box(.13, .95, .13), '#e9e0c8', { p: [0, .42, 0] }), part(box(.145, .2, .145), '#d5301f', { p: [0, .84, 0] })], true), S = [], clear = (x, z) => Math.abs(z - CZ) > CW + 1 && !(Math.abs(x - N.foot) < 2.6 && Math.abs(z - CZ) < 12) && Math.hypot(x - 1, z - 19.5) > 5 && pathDist(x, z, PATHS) > 1.7 && Math.hypot(x - 8, z + 30) > 13.5 && homes.every(h => Math.max(Math.abs(h.x - x), Math.abs(h.z - z)) > 3) && Object.values(N.sites).every(s => Math.hypot(s.x - x, s.z - z) > 4.4);
  for (let i = -7; i <= 7; i++) for (let k = -21; k <= 21; k++) for (const [x, z] of [[i * CELL, k * 3], [k * 3, i * CELL]]) if (Math.abs(x) < 62 && Math.abs(z) < 66 && clear(x, z)) S.push({ x, z, s: 1, y: 0 });
  // 四角く刈られた木と、土地がゆるむと伸びる草木
  const R = rng(3131); for (let i = S.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [S[i], S[j]] = [S[j], S[i]]; }
  const roomy = (x, z) => Math.hypot(x - 7, z - 19) > 8.5 && Object.values(N.sites).every(s => Math.hypot(s.x - x, s.z - z) > 7);
  const cube = [], far = (x, z, d) => cube.every(o => Math.hypot(o.x - x, o.z - z) > d);
  for (let i = -7; i <= 6; i++) for (let j = -7; j <= 6; j++) for (const [a, b] of [[2.2, 2.2], [6.8, 6.8], [2.2, 6.8]]) { const x = i * CELL + a, z = j * CELL + b; if (R() < .42 || !roomy(x, z) || !clear(x, z) || pathDist(x, z, PATHS) < 2.6 || homes.some(h => Math.hypot(h.x - x, h.z - z) < 4.6)) continue; cube.push({ x, z, s: .85 + (i + j & 1) * .2, y: 0 }); colliders.push({ x, z, r: .75 }); }
  const topiary = merge([part(box(.3, 1.2, .3), '#6b4a31', { p: [0, .6, 0] }), part(box(1.7, 1.7, 1.7), '#4f8a4c', { p: [0, 1.95, 0] }), part(box(1.05, .8, 1.05), '#62a05a', { p: [0, 3.15, 0] })], true);
  plant(scene, { stake, topiary }, { stake: S, topiary: cube }, mat, []);
  const stakes = scene.children[scene.children.length - 2], sp = { tuft: [], flower: [], tree: [], bush: [] };
  for (let i = 0; i < 2600; i++) { const x = (R() - .5) * 122, z = (R() - .5) * 130; if (Math.abs(z - CZ) < CW + .8 || pathDist(x, z, PATHS) < 1.5 || Math.hypot(x - 8, z + 30) < 13) continue; const q = R(); sp[q < .3 ? 'flower' : 'tuft'].push({ x, z, s: .8 + R() * .9, y: R() * 6 }); if (q > .975 && far(x, z, 2.2) && clear(x, z) && pathDist(x, z, PATHS) > 2.4 && homes.every(h => Math.hypot(h.x - x, h.z - z) > 4.6)) { sp[q > .985 ? 'tree' : 'bush'].push({ x, z, s: .65 + R() * .4, y: R() * 6 }); } }
  const bush = merge([part(new THREE.IcosahedronGeometry(.6, 1), '#7fae48', { p: [0, .45, 0] }), part(new THREE.IcosahedronGeometry(.42, 1), '#9cc45c', { p: [.5, .4, .2] }), ...[0, 1, 2, 3].map(i => part(new THREE.IcosahedronGeometry(.1, 0), '#f3d8e2', { p: [Math.cos(i * 1.6) * .5, .75, Math.sin(i * 1.6) * .5] }))], true);
  plant(scene, { tuft: flora.tuft(), flower: flora.flower(), tree: flora.round('#8fbc4c', '#a8cf60', '#79a63f'), bush }, sp, live, ['tuft', 'flower', 'tree', 'bush']);
  const all = S.length; return { thin(k) { stakes.count = k ? Math.floor(all * .3) : all; } };
}
AREAS.town = { height: townHeight, color: townColor, build: buildTown, canal: CW, wet: (x, z) => Math.abs(z - CZ) < CW, blue: true };
