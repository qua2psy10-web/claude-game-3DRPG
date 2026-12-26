// 第五部の土地。十二年後の秋の、潮目の町とかもめ島。地形は port.js と同じで、土の堤、氷屋、井戸、桟道が増えている
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, smooth, lerp, rng, pathDist, makeGround, plant, flora, house, paperize, height } from './world.js';
import { PORT, BX, PATHS, portHeight, line, inner, tide, isle } from './port.js';

export const HOMES = [[-4, 36, 0, 0], [-13, 38, .1, 1], [-26, 38, -.2, 2], [-29.5, 30.5, .4, 0], [-12, 25, 2.9, 2], [-21, 24.5, 3.3, 1], [22, 41, -.2, 0], [29, 43, -.3, 1], [-6, 47, .2, 1], [8, 46, -.1, 2], [-20, 48, .1, 0], [27, 28, -1.2, 2]];   // 十二年前からある家
const NEW = [[-35, 43, -.3, 3], [-11, 53, .1, 4], [15, 49, 0, 3], [35, 40, -.5, 4], [2, 54, .1, 3], [22, 33.4, -.3, 4], [-29, 51, .2, 4]];   // 十二年のあいだに建った家
export const doorOf = ([x, z, y], out = 2) => { const a = y + Math.PI, lx = -.6, lz = 1.7 + out; return { x: x + lx * Math.cos(a) + lz * Math.sin(a), z: z - lx * Math.sin(a) + lz * Math.cos(a), a }; };
export const PED = { x: -33.7, z: -26.4 };                          // 潮の石
export const HASHIRA = { x: -36.1, z: -27.5 };                      // 石のとなりの潮見柱
export const ISLE_POST = { x: 25.6, z: -40.4 };                     // 島の岩に立つ潮見柱
export const ARENA5 = { x: 0, z: -14, r: 10.4 };
const at = (h, o) => { const d = doorOf(h, o); return { x: d.x, z: d.z }; };
// 比べられる所。d: 標石から見たずれ(cm)。ふれ幅の 0 は動いていない
export const SPOTS = {
  koori: { ...at(HOMES[2], 1.5), d: -3, name: '氷屋の戸口' }, hashi: { x: BX, z: -9.2, d: 6, name: '橋の継ぎ目', deck: true }, fune: { x: -45.6, z: 14.6, d: 9, name: '古い船着き場' },
  tsume: { x: 5.6, z: 32.2, d: 0, name: '橋役の詰所' }, ami: { ...at(HOMES[3], 1.5), d: 0, name: '網小屋の戸口' }, kui: { x: -37.4, z: 20.4, d: 0, name: '桟橋の杭' }, kawa: { x: 38.6, z: 32.4, d: 0, name: '川の量水標' },
};
export const STEP5 = { x: -47.2, y: .06, z: 13.6 }, RING5 = { x: -44.8, z: 10.6 };   // 古い船着き場の石段と、貝の輪のついた柱
export const WELLS = [[-31.4, 35.6], [-20.6, 32.2], [-16.6, 34.8], [-8.6, 41.4], [2.6, 42.4], [16.6, 41.6], [25.4, 37]];
export const WALK = [[-1.6, -43.4, 0], [-5.4, -37.4, 1.35], [-9.4, -31, 1.12], [-20, -28.6, 1.02], [-31.4, -27.1, 1.0], [-37.6, -27.6, 1.0]];   // 島から潮の石までの桟道 [x, z, 床の高さ]
const segs = WALK.slice(1).map((b, i) => { const a = WALK[i]; return { a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
WALK[0][2] = 1.9;
export function walkAt(x, z, w = .95) {   // 桟道の床の高さ。乗っていなければ null
  let y = null, m = w; for (const { a, b, L } of segs) { const t = Math.min(1, Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (L * L))), d = Math.hypot(x - a[0] - (b[0] - a[0]) * t, z - a[1] - (b[1] - a[1]) * t); if (d < m) { m = d; y = lerp(a[2], b[2], t); } } return y;
}
const BANK = 2.95;
function shiomeHeight(x, z) {
  const h = portHeight(x, z); if (z < 9 || z > 42 || x < -46 || x > 36) return h; const l = line(x, z), d = l.d; if (d > 8) return h;
  return Math.max(h, BANK - Math.max(0, d - 1.05) * (inner(x, z) ? .95 : .56));   // 土の堤
}
const NPATH = [...PATHS, [[-45.6, 15.6], [-42, 22], [-33, 27]], [[-10, 31], [-9, 40], [2, 41], [15, 41]]], C = n => new THREE.Color(n);
const COL = { g: C('#a8a24b'), g2: C('#cdb45c'), bank: C('#93a052'), sand: C('#e2cf9e'), wet: C('#c2a97c'), wet2: C('#ad9a78'), rock: C('#7f7d7c'), rock2: C('#9b968d'), dirt: C('#d2b283'), deep: C('#2f6f80') };
function shiomeColor(x, z, out) {
  const h = height(x, z), n = fbm(x * .12 + 5, z * .12 + 1), e = .6, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), l = z > 12 && z < 40 ? line(x, z).d : 99, bank = (1 - smooth(2.4, 4.4, l)) * smooth(1, 1.6, h);
  out.copy(COL.g).lerp(COL.g2, smooth(.3, .7, n)).lerp(COL.bank, bank * .8); out.lerp(COL.sand, 1 - smooth(1.1, 1.75, h + (n - .5) * .7)); out.lerp(COL.dirt, (1 - smooth(1, 1.8, pathDist(x, z, NPATH))) * smooth(.9, 1.5, h) * (1 - bank)); out.lerp(COL.dirt, (1 - smooth(.5, .95, l)) * .85);
  out.lerp(n > .5 ? COL.wet : COL.wet2, 1 - smooth(-.75, .3, h)); out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.62, 1.05, sl) * (1 - bank)); out.lerp(COL.deep, smooth(-1.9, -3.2, h)); return out;
}

// ---- 建物の形。昔の町を重ねるときにも使う ----
let shapes = null;
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), ico = r => new THREE.IcosahedronGeometry(r, 1);
export function builds() {
  return shapes ||= {
    old: [house('#f1ede2', '#2f6d7c', 4.4), house('#efe6d4', '#b5563a', 4), house('#e8e6dc', '#3f5566', 4.8)], neo: { 3: house('#f3e9d2', '#7a4a8a', 4.2), 4: house('#f6f0de', '#c9813a', 4.6) },
    office: merge([part(box(5.6, 2.6, 4), '#e8dfc9', { p: [0, 1.4, 0] }), part(box(6.2, .3, 4.7), '#7f776a', { p: [0, .1, 0] }), part(new THREE.CylinderGeometry(.001, 3.5, 1.7, 4).rotateY(Math.PI / 4), '#23424e', { p: [0, 3.5, 0], s: [1.35, 1, 1] }), part(box(1.1, 1.8, .1), '#5b3f2a', { p: [0, 1.1, -2.04] }), part(box(2.6, .6, .1), '#f3ead0', { p: [0, 2.35, -2.08] }), part(box(2.1, .1, .04), '#d5301f', { p: [0, 2.35, -2.15] })], true),
    staff: c => merge([part(box(.36, 4.4, .14), '#fbf8ee', { p: [0, 1, 0] }), ...[...Array(11)].map((_, i) => part(box(i % 5 ? .2 : .34, .1, .16), c, { p: [i % 5 ? -.07 : 0, -.9 + i * .4, 0] })), part(box(.16, 4.4, .16), '#6b4a31', { p: [0, 1, .15] })], true),
    steps: merge([0, 1, 2, 3, 4].map(i => part(box(3.4, .5, .9), i % 2 ? '#a59d8f' : '#8f897d', { p: [0, .9 - i * .46, -i * .85] })), true),
    pier: merge([...[...Array(9)].map((_, i) => part(box(2.4, .14, .92), i % 2 ? '#a27c54' : '#8a6a48', { p: [0, 0, -i] })), ...[0, 4, 8].flatMap(i => [-1, 1].map(s => part(cyl(.12, .14, 4), '#6b4a31', { p: [s * 1.1, -1.7, -i] })))], true),
    post: merge([part(cyl(.17, .2, 5, 9), '#7a5b40', { p: [0, 0, 0] }), part(cyl(.24, .24, .16, 9), '#5d6f66', { p: [0, 2.3, 0] })], true), ring: merge([part(cyl(.235, .235, .16, 12), '#eef1ea', {}), part(cyl(.25, .25, .07, 12), '#5f8a5a', { p: [0, -.12, 0] })], true),
  };
}
const maple = () => flora.round('#c9642c', '#e59038', '#a9431f');
function buildShiome(scene) {
  makeGround(scene); const B = builds();
  const N = 130, geo = new THREE.PlaneGeometry(170, 170, N, N).rotateX(-Math.PI / 2), pos = geo.attributes.position, aH = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); aH[i] = shiomeHeight(x, z); if (Math.abs(x) > 84.9) { pos.setX(i, Math.sign(x) * 300); aH[i] = -9; } if (Math.abs(z) > 84.9) { pos.setZ(i, Math.sign(z) * 300); if (z < 0) aH[i] = -9; } }
  geo.setAttribute('aH', new THREE.BufferAttribute(aH, 1)); const sea = new THREE.Mesh(geo, paperize(new THREE.MeshLambertMaterial({ color: '#3f8fa8', emissive: '#0f3f50', transparent: true }), false, 'sea')); sea.frustumCulled = false; sea.renderOrder = 1; scene.add(sea);
  const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  HOMES.forEach(([x, z, y, k]) => add(B.old[k], x, z, y + Math.PI, 2.8)); NEW.forEach(([x, z, y, k]) => add(B.neo[k], x, z, y + Math.PI, 2.8)); add(B.office, 5, 36, 0, 3);
  add(B.old[1], -3, -51, .5, 2.8); add(B.old[0], 14, -55, -.4, 2.8); add(B.old[2], 21, -50, -.8, 2.8); add(B.neo[4], -9, -56, .3, 2.8);
  add(merge([part(cyl(1.15, 1.7, 6.4, 10), '#f6f2e6', { p: [0, 3.2, 0] }), part(cyl(1.42, 1.53, 1.2, 10), '#d5301f', { p: [0, 2.1, 0] }), part(cyl(1.25, 1.33, 1.1, 10), '#d5301f', { p: [0, 4.7, 0] }), part(cyl(1.5, 1.5, .25, 10), '#3b4650', { p: [0, 6.5, 0] }), part(cyl(.8, .8, 1.1, 8), '#ffe7a3', { p: [0, 7.1, 0] }), part(new THREE.ConeGeometry(1.2, .9, 10), '#3b4650', { p: [0, 8.1, 0] })], true), 5, -61, 0, 2);
  // 氷屋ののれんと氷の箱、干物の棚
  { const h = HOMES[2], d = doorOf(h, .35), g = merge([part(box(3.6, .1, .1), '#6b4a31', { p: [.6, 2.3, 0] }), ...[0, 1, 2, 3].map(i => part(box(.82, .62, .05), i % 2 ? '#e9f3f6' : '#2f7fb0', { p: [-.65 + i * .84, 1.95, 0] }))], true); add(g, d.x, d.z, d.a, 0); const q = doorOf(h, 1.2), ice = merge([part(box(1.5, .7, .95), '#8a6a48', { p: [0, .35, 0] }), ...[-.4, .12, .5].map((x, i) => part(box(.42, .42, .6), ['#d9f0f6', '#c4e6f0', '#e8f7fa'][i], { p: [x, .84, 0], r: [0, i * .3, 0] }))], true), w = 2.5; add(ice, q.x + Math.cos(d.a) * w, q.z - Math.sin(d.a) * w, d.a, .85); }
  const rack = merge([...[-1.6, 1.6].map(x => part(cyl(.06, .07, 2), '#7a5636', { p: [x, 1, 0] })), part(cyl(.05, .05, 3.6), '#8a6a48', { p: [0, 1.9, 0], r: [0, 0, 1.57] }), part(cyl(.05, .05, 3.6), '#8a6a48', { p: [0, 1.15, 0], r: [0, 0, 1.57] }), ...[...Array(14)].map((_, i) => part(box(.22, .5, .05), ['#d9b98a', '#c89a66', '#e4cfa6'][i % 3], { p: [-1.35 + (i % 7) * .45, i < 7 ? 1.58 : .84, 0], r: [0, 0, .1 * (i % 2 ? 1 : -1)] }))], true); for (const [x, z, y] of [[-17, 29.6, .1], [-34.4, 33.4, 1.2], [-33, 39.4, .2], [-5.4, -43.8, .6], [19.4, 36.6, .2]]) add(rack, x, z, y, 1.2);
  const well = merge([part(cyl(.8, .86, .8, 10), '#9a9184', { p: [0, .4, 0] }), part(cyl(.6, .6, .06, 10), '#27424c', { p: [0, .79, 0] }), ...[-1, 1].map(s => part(cyl(.06, .07, 2.1, 6), '#6b4a31', { p: [s * .72, 1.1, 0] })), part(cyl(.05, .05, 1.6, 6), '#8a6a48', { p: [0, 1.95, 0], r: [0, 0, 1.57] }), part(new THREE.ConeGeometry(1.15, .62, 4).rotateY(Math.PI / 4), '#46707c', { p: [0, 2.45, 0], s: [1.15, 1, .8] }), part(cyl(.17, .13, .3, 8), '#b98d5c', { p: [.12, 1.3, 0] }), part(cyl(.015, .015, .5, 4), '#f3ead0', { p: [.12, 1.68, 0] })], true); WELLS.forEach(([x, z], i) => add(well, x, z, i * .7, 1));
  // 木と草
  const pine = merge([part(cyl(.13, .24, 1.7, 6), '#6d4f3a', { p: [.05, .8, 0], r: [0, 0, -.12] }), part(cyl(.1, .14, 1.4, 6), '#6d4f3a', { p: [.02, 2.1, 0], r: [0, 0, .28] }), part(ico(1.25), '#3f7350', { p: [.35, 2.4, .1], s: [1.1, .42, 1] }), part(ico(1.05), '#4a8059', { p: [-.4, 3.1, -.1], s: [1.1, .42, 1] }), part(ico(.7), '#578d62', { p: [-.05, 3.65, 0], s: [1.1, .5, 1] })], true);
  const susuki = merge([0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.26, l = .2 + (i % 2) * .12, c = Math.cos(a), s = Math.sin(a); return [part(cyl(.014, .02, 1.05, 3), '#b9a45a', { p: [c * l * .5, .5, s * l * .5], r: [s * .3, 0, -c * .3] }), part(new THREE.ConeGeometry(.075, .46, 4), '#f4ead2', { p: [c * l * 1.35, 1.12, s * l * 1.35], r: [s * .55, 0, -c * .55] })]; }), true);
  const R = rng(5512), sp = { pine: [], maple: [], rock: [], susuki: [], tuft: [], flower: [] }, spots = [], S = PORT.signs, busy = [...[...HOMES, ...NEW].map(h => [h[0], h[1], 4]), [5, 36, 5], [-3, -51, 4], [14, -55, 4], [21, -50, 4], [-9, -56, 4], [5, -61, 3], [BX, 24, 5], [BX, -42, 4.5], [PORT.bm1.x, PORT.bm1.z, 4.2], [PORT.bm2.x, PORT.bm2.z, 4], [-20, 32, 4], [ISLE_POST.x, ISLE_POST.z, 5], [40.7, 32, 4], [-46, 14, 4], [-38, 20, 4], ...WELLS.map(w => [...w, 2.2]), ...Object.values(SPOTS).map(s => [s.x, s.z, 3]), [S.chart.x, S.chart.z, 2.4], [-34.4, 33.4, 2.4], [-33, 39.4, 2.4], [19.4, 36.6, 2.4], [-17, 29.6, 2.4], [-5.4, -43.8, 2.4]];
  const open = (x, z, m) => pathDist(x, z, NPATH) > 1.5 + m && busy.every(b => Math.hypot(x - b[0], z - b[1]) > b[2] + m) && Math.abs(x - BX) > (z > -42 && z < 26 ? 3.4 : 0) && (z < 12 || z > 40 || line(x, z).d > 3.6) && walkAt(x, z, 2) == null;
  for (let i = 0; i < 5000 && spots.length < 132; i++) { const x = (R() - .5) * 140, z = (R() - .5) * 146, h = shiomeHeight(x, z); if (h < 1.5 || !open(x, z, .5) || R() > (fbm(x * .08 + 9, z * .08) > .48 ? .9 : .2) || !spots.every(o => Math.hypot(o.x - x, o.z - z) > 2.8)) continue; const s = .8 + R() * .6, m = z > 22 && R() < .42; sp[m ? 'maple' : 'pine'].push({ x, z, s: m ? s * .9 : s, y: R() * 6 }); spots.push({ x, z }); colliders.push({ x, z, r: .4 * s }); }
  for (let i = 0; i < 900 && sp.rock.length < 40; i++) { const x = (R() - .5) * 120, z = (R() - .5) * 130, h = shiomeHeight(x, z); if (h < -1.6 || h > 2.2 || !open(x, z, .8) || Math.hypot(x - ARENA5.x, z - ARENA5.z) < ARENA5.r + 1.6 || (h < 0 && R() < .6)) continue; const s = .35 + R() * .7; sp.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s }); }
  for (let i = 0; i < 3000; i++) { const x = (R() - .5) * 132, z = (R() - .5) * 142, h = shiomeHeight(x, z), k = R(); if (h < 1.35 || !open(x, z, 0)) continue; (k < .3 ? sp.susuki : k < .36 ? sp.flower : sp.tuft).push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  for (let i = 0; i < 260; i++) { const x = -40 + R() * 72, z = 14 + R() * 20, l = line(x, z).d; if (l > 1.9 && l < 3.4 && Math.abs(x - BX) > 4 && Math.hypot(x - PORT.bm1.x, z - PORT.bm1.z) > 3) (R() < .5 ? sp.susuki : sp.tuft).push({ x, z, s: .7 + R() * .6, y: R() * 6 }); }
  plant(scene, { pine, maple: maple(), rock: flora.rock(), susuki, tuft: flora.tuft(), flower: flora.flower() }, sp, mat, ['tuft', 'flower', 'susuki']);
  // 桟橋、船着き場、舟
  const px = PORT.pier.x; add(B.pier, px, 17.5, 0, 0, .95); add(B.steps, STEP5.x, STEP5.z, 0, 0, STEP5.y);
  const boat = c => merge([part(new THREE.CylinderGeometry(.9, .55, 4.4, 8, 1, false, 0, Math.PI), '#7a5636', { r: [Math.PI / 2, 0, Math.PI / 2], p: [0, .42, 0], s: [1, 1, .8] }), part(box(1.7, .12, 4.2), '#b98d5c', { p: [0, .38, 0] }), part(cyl(.05, .07, 2.6, 6), '#6b4a31', { p: [0, 1.6, -.3] }), part(box(.06, 1.5, 1.3), c, { p: [0, 1.95, .4] })], true), bs = ['#f3ead0', '#d9896a', '#9fc4cf'].map(boat), AF = [[px + 2.6, 11.4, .1, 0], [px - 2.8, 12.6, -.15, 1], [36.6, 18, 1.2, 2], [30, -33, 2.2, 0], [-26, -30.6, 1.6, 1], [-42, -23.4, .5, 2], [px + 6.6, 9.4, .5, 2]], boats = AF.map(([x, z, y, k]) => add(bs[k], x, z, y, 0, 0));
  add(B.staff('#1f5c78'), 40.7, 32, 2.05, .5, .1); add(B.staff('#a3372a'), ISLE_POST.x, ISLE_POST.z, .35, .5, -.4); add(merge([[0, -.1, 0, 1.9], [1.3, -.2, .7, 1.2], [-1.2, -.25, .5, 1.3], [.3, -.3, -1.3, 1.4]].map(([x, y, z, s]) => part(new THREE.DodecahedronGeometry(.8), '#7d7a78', { p: [x, y, z], s: [s, .62, s] })), true), ISLE_POST.x, ISLE_POST.z, 0, 0, Math.max(.05, height(ISLE_POST.x, ISLE_POST.z)));
  add(merge([part(box(2.2, 1.3, .1), '#e9d9ae', { p: [0, 1.4, 0] }), part(box(2.4, .12, .16), '#6b4a31', { p: [0, 2.08, 0] }), part(box(.9, .5, .04), '#7fb0b8', { p: [.1, 1.4, -.06] }), part(box(.12, .12, .05), '#d5301f', { p: [.05, 1.42, -.09] }), ...[-1, 1].map(s => part(box(.12, 2.1, .12), '#6b4a31', { p: [s * 1.1, 1.05, 0] }))], true), -4, 36.8 - 4.6, 0, 0);
  // 桟道
  { const P = []; for (const { a, b, L } of segs) { const n = Math.round(L / .62), ang = Math.atan2(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < n; i++) { const t = (i + .5) / n; P.push(part(box(1.7, .1, .54), i % 2 ? '#b79468' : '#a58258', { p: [lerp(a[0], b[0], t), lerp(a[2], b[2], t) - .05, lerp(a[1], b[1], t)], r: [0, ang, 0] })); } for (let i = 0; i <= Math.floor(L / 3); i++) { const t = i * 3 / L; for (const s of [-1, 1]) P.push(part(cyl(.09, .1, 3.4, 6), '#6b4a31', { p: [lerp(a[0], b[0], t) + Math.cos(ang) * s * .86, lerp(a[2], b[2], t) - 1.45, lerp(a[1], b[1], t) - Math.sin(ang) * s * .86] })); } } const m = new THREE.Mesh(merge(P, true), mat); m.castShadow = m.receiveShadow = true; scene.add(m); }
  // 道ぞいの提灯の柱と、橋のたもとの屋台
  const pole = merge([part(cyl(.05, .06, 2.5, 6), '#6b4a31', { p: [0, 1.25, 0] }), part(box(.6, .06, .06), '#6b4a31', { p: [.22, 2.4, 0] }), part(cyl(.16, .16, .4, 9), '#e8503a', { p: [.42, 2.1, 0] }), part(cyl(.1, .1, .5, 9), '#2a2620', { p: [.42, 2.1, 0] })], true); for (const [x, z, y] of [[-28.6, 27, .3], [-16.4, 31.6, 1.6], [-7.6, 32.6, 1.6], [1.8, 31, 1.6], [10.4, 30.6, 2.4], [16.6, 26.2, 3], [22, 37.4, 1.2]]) add(pole, x, z, y, .15);
  const stall = c => merge([part(box(2.4, .8, .9), '#a2835c', { p: [0, .4, 0] }), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(cyl(.05, .05, 2.3, 5), '#6b4a31', { p: [s * 1.15, 1.15, q * .55] }))), ...[0, 1, 2, 3, 4].map(i => part(box(.52, .08, 1.6), i % 2 ? '#f6f0de' : c, { p: [-1.04 + i * .52, 2.35, 0], r: [.12, 0, 0] })), ...[0, 1, 2, 3].map(i => part(ico(.15), ['#e8923a', '#d9b98a', '#c9d8dc', '#b5563a'][i], { p: [-.75 + i * .5, .92, 0] }))], true); add(stall('#d5563a'), 9.4, 27.4, 2.2, 1.35); add(stall('#2f7fb0'), 18.6, 26.6, -2, 1.35);
  const gull = merge([part(ico(.22), '#fbf9f2', { s: [.7, .6, 1.5] }), part(box(1.0, .05, .3), '#fbf9f2', { p: [.55, .06, 0], r: [0, .2, .3] }), part(box(1.0, .05, .3), '#fbf9f2', { p: [-.55, .06, 0], r: [0, -.2, -.3] })], true), gulls = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(gull, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(m); return m; });
  const open0 = aH.slice(), shut = aH.slice(); for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); if (inner(x, z - .55) && aH[i] < 2.75) shut[i] = 99; }   // 嵐の夜は、堤の内側に水を出さない
  return { sea, guard(on) { geo.attributes.aH.array.set(on ? shut : open0); geo.attributes.aH.needsUpdate = true; }, update(t) {
    sea.position.y = tide.y; boats.forEach((b, i) => { const [x, z] = AF[i], g = portHeight(x, z) + .1, y = Math.max(g, tide.y - .1); b.position.y = y + (y > g ? Math.sin(t * 1.4 + i) * .06 : 0); b.rotation.z = y > g ? Math.sin(t * 1.1 + i * 2) * .05 : .12; });
    gulls.forEach((g, i) => { const a = t * (.16 + i * .02) + i * 1.3, r = 17 + i * 5; g.position.set(BX - 8 + Math.cos(a) * r, 10.5 + i * 1.4 + Math.sin(t * .7 + i) * .7, -14 + Math.sin(a) * r); g.rotation.set(0, -a, .25); g.scale.y = 1 + Math.sin(t * 5 + i) * .3; });
  } };
}
AREAS.shiome = { height: shiomeHeight, color: shiomeColor, build: buildShiome, still: true, wet: (x, z) => shiomeHeight(x, z) < -1.05 };
export { isle };
