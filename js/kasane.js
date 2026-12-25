// 第四部 第二章の土地。紙すきの町「かさね」と町はずれ、山あいに立ち上がった「絵の里」
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, house, paperize, height } from './world.js';

const H = Math.hypot, C = n => new THREE.Color(n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), ico = r => new THREE.IcosahedronGeometry(r, 1);
const seg = (x, z, l) => { let m = 99; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, H(x - ax - dx * t, z - az - dz * t)); } return m; };

// ---- かさねの町と、町はずれ ----
export const KASANE = {
  start: { x: 0, z: 50 }, studio: { x: -8, z: 8, dir: Math.PI / 2 }, talk: { x: -2.6, z: 8 }, shop: { x: 9.8, z: 34 },
  street: [[0, 56], [0, 12]], way: [[2, 9], [7, 3], [10, -3], [14, -11], [10, -19], [3, -22.6], [-9, -26.6], [-14, -31], [-14, -44], [-6, -50], [16, -58]],
  tree: { x: 17, z: -18 }, rocks: { x: -3, z: -24.6, nx: .316, nz: -.949, off: 3.1 }, stones: [-40.4, -38.7, -37, -35.3, -33.6], cross: -14, foot: { x: -7, z: -49.6 }, top: { x: 16, z: -58 }, glow: { x: 34, z: -79 },
  water: -.82,
};
const K = KASANE, { street: ST, way: WAY, top: TOP, tree: TR } = K, PLAZA = { x: 1.5, z: 9.5, r: 9.5 };
export const riverZ = x => -37 + 2.6 * (Math.cos((x + 14) * .06) - 1);
// 歩ける範囲から、どれだけ外にいるか(m)
export const kasaneOuter = (x, z) => Math.max(Math.min(seg(x, z, ST) - 5.6, H(x - PLAZA.x, z - PLAZA.z) - PLAZA.r, seg(x, z, WAY) - 4.5, H(x - 14.5, z + 16.5) - 7.4, H(x - K.foot.x, z - K.foot.z) - 6, H(x - TOP.x, z - TOP.z) - 5.4), z - 54);
export function kasaneHeight(x, z) {
  const n = fbm(x * .1 + 13, z * .1 + 41) - .5, p = seg(x, z, WAY), town = smooth(-1, 5, z), o = lerp(kasaneOuter(x, z) - 1.5, Math.max(Math.abs(x) - 18, z - 62), town), r = Math.abs(z - riverZ(x)), calm = Math.max(town, 1 - smooth(5, 11, r), 1 - smooth(2, 5, p) * .9);
  let h = n * lerp(1.9, .18, calm) + 4.1 * Math.exp(-(((z + 6) / 4.4) ** 2)) * smooth(3.4, 8, p);   // 家の裏の尾根。窓からは、丘のてっぺんだけが見える
  const d = H(x - TOP.x, z - TOP.z), k = Math.min(1, Math.max(0, 1 - (d - 3.5) / 20)); h += 12.4 * (k * .45 + k * k * (3 - 2 * k) * .55);
  if (o > 0) h += smooth(0, 5, o) * 1.8 + Math.min(20, Math.max(0, o - 5) * (z < -62 ? .3 : .62)) * (.7 + fbm(x * .05 + 8, z * .05 + 2) * .7);
  const b = smooth(3.7, 6, r); return b < 1 ? lerp(-1.32 + noise(x * .5, z * .5) * .1, h, b) : h;
}
const COL = { g1: C('#6a9c48'), g2: C('#8db455'), dirt: C('#d2b283'), rock: C('#86817a'), rock2: C('#a8a195'), bed: C('#8d8a78') };
function kasaneColor(x, z, out) {
  const n = fbm(x * .12 + 4, z * .12 + 7), e = .6, sl = H(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), w = (noise(x * .8, z * .8) - .5) * .9;
  out.copy(COL.g1).lerp(COL.g2, smooth(.3, .7, n)).lerp(COL.dirt, 1 - smooth(1.1, 2, Math.min(seg(x, z, WAY), seg(x, z, ST) - 1.4, H(x - 1.5, z - 10) - 5) + w)); out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.8, 1.3, sl)); if (Math.abs(z - riverZ(x)) < 5) out.lerp(COL.bed, 1 - smooth(4, 5, Math.abs(z - riverZ(x)))); return out;
}
export const rackGeo = () => merge([...[-1, 0, 1].map(s => part(cyl(.05, .06, 2.1), '#7a5a3c', { p: [s * 1.6, 1, 0] })), part(cyl(.04, .04, 3.6), '#8a6a48', { p: [0, 2, 0], r: [0, 0, 1.57] }), ...[...Array(6)].map((_, i) => part(box(.46, 1.1, .02), i % 5 === 2 ? '#f0b9b0' : '#fffdf4', { p: [-1.4 + i * .56, 1.4, .02 * (i % 2)] }))], true);
export const kiteGeo = (a = '#e8553a') => merge([part(box(1.5, 1.9, .05), a), part(box(.9, .9, .07), '#fbf3da', { p: [0, .1, 0] }), part(ico(.28), '#26231d', { p: [0, .1, 0], s: [1, 1, .3] }), ...[-1, 1].map(s => part(cyl(.02, .02, 2.4, 4), '#fbf3da', { p: [s * .4, -2, 0], r: [0, 0, -s * .12] }))], true);
function buildKasane(scene) {
  makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(4409), spots = { conifer: [], broad: [], rock: [], tuft: [], flower: [] };
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; }, far = (x, z, m) => colliders.every(c => H(c.x - x, c.z - z) > m);
  // 家並み。通りの両がわ
  const h1 = house('#eee5d2', '#5a6f86', 4.4), h2 = house('#e8dcc4', '#8c5a44', 3.9), h3 = house('#f0e8d8', '#6d7f5c', 5, 3.8), rack = rackGeo();
  for (const [x, z, g, r] of [[-10, 46, h1, 1.5], [-10.4, 38.5, h2, 1.62], [-10, 31, h3, 1.55], [-10.2, 23, h1, 1.5], [10, 47, h2, -1.5], [10.2, 40.6, h1, -1.6], [10, 27, h3, -1.52], [10.4, 19.6, h2, -1.6], [-17.5, 43, h2, 1.5], [17.6, 44, h3, -1.5], [17.4, 31, h1, -1.4], [-17.6, 28, h1, 1.7], [17.8, 22, h2, -1.7], [-17.8, 16, h2, 1.4], [-3.4, 60, h2, 2.9], [6, 61.5, h1, 3.4]]) add(g, x, z, r, 2.5);
  for (const [x, z, r] of [[-6.6, 42, 1.5], [6.7, 23.4, 1.6], [-6.7, 26.6, 1.6], [-6.9, 19, 1.5], [6.8, 43.8, 1.55]]) { add(rack, x, z, r); for (const k of [-1.4, -.5, .5, 1.4]) colliders.push({ x: x + Math.sin(r + 1.57) * k, z: z + Math.cos(r + 1.57) * k, r: .3 }); }
  // 紙すきの桶と、重ねた紙
  const vat = merge([part(box(2, .75, 1.2), '#8a6646', { p: [0, .4, 0] }), part(box(1.8, .06, 1), '#dfeae6', { p: [0, .76, 0] }), part(box(.9, .04, .7), '#c99f60', { p: [.2, .84, .05], r: [0, .2, .08] })], true), pile = merge([0, 1, 2, 3, 4, 5].map(i => part(box(.95, .09, .7), i % 2 ? '#fffaf0' : '#efe6d2', { p: [(i % 3 - 1) * .03, .06 + i * .09, 0], r: [0, (i % 3 - 1) * .07, 0] })), true);
  add(vat, 6.4, 28.4, 1.4, .95); add(vat, -6.5, 34, 1.6, .95); add(pile, 6.7, 30.5, 1.2, .5); add(pile, -6.6, 22.6, 1.8, .5);
  // 版元の店先
  const S = K.shop; add(house('#e9d8bb', '#5b4a6e', 5.4, 4), S.x, S.z, -1.57, 2.8); add(merge([part(box(1.1, 1.5, .1), '#fbf3dc', { p: [0, 1.9, 0] }), ...[-1, 1].map(s => part(cyl(.05, .06, 2.7), '#6b4a31', { p: [s * .62, 1.3, 0] })), part(box(.8, .5, .03), '#4f86b8', { p: [0, 2.2, .06] }), part(box(.8, .45, .03), '#7db352', { p: [0, 1.72, .06] }), part(box(.12, .9, .03), '#dcb26c', { p: [0, 1.85, .08], r: [0, 0, .4] })], true), 6.9, 36.4, -1.3, .5);
  const maps = merge([part(box(2, .7, .8), '#8a6646', { p: [0, .35, 0] }), ...[-.6, 0, .6].flatMap(x => [0, 1, 2].map(i => part(box(.5, .06, .6), i === 2 ? '#a9cbd6' : '#fbf3dc', { p: [x, .74 + i * .06, 0], r: [0, (i - 1) * .06, 0] })))], true); add(maps, 6.7, 33.2, 1.57, .9);
  // 町はずれの木。丘の上と窓のあいだは、空けておく
  const eye = [[TOP.x, TOP.z], [K.studio.x + 3, K.studio.z]];
  for (let i = 0, n = 0; i < 9000 && n < 200; i++) { const x = (R() - .5) * 124, z = 60 - R() * 138, o = kasaneOuter(x, z); if (o < 1.6 || (z > -1 && Math.abs(x) < 21) || Math.abs(z - riverZ(x)) < 6 || H(x - TR.x, z - TR.z) < 11 || (z < -10 && z > -56 && Math.abs(Math.atan2(x - 16, z + 58) + .19) < .24) || !far(x, z, 2.5) || (seg(x, z, eye) < 3.4 && z < 4) || (z < -60 && x > -6 && x < 56) || o > 30) continue; const s = .85 + R() * .6; spots[R() < .55 ? 'conifer' : 'broad'].push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: .42 * s }); n++; }
  for (let i = 0, n = 0; i < 700 && n < 34; i++) { const x = (R() - .5) * 90, z = -4 - R() * 66, o = kasaneOuter(x, z); if (o < .3 || o > 8 || Math.abs(z - riverZ(x)) < 3 || !far(x, z, 1.7)) continue; const s = .5 + R() * .8; spots.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s * .9 }); n++; }
  for (let i = 0; i < 2400; i++) { const x = (R() - .5) * 74, z = 56 - R() * 122, o = kasaneOuter(x, z); if (o > 7 || Math.min(seg(x, z, WAY), seg(x, z, ST) - 1.6) < 1.8 || Math.abs(z - riverZ(x)) < 5.2 || (z > 4 && H(x - 1.5, z - 10) < 7)) continue; spots[R() < .2 ? 'flower' : 'tuft'].push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { conifer: flora.conifer(), broad: flora.round('#7aa845', '#93b952', '#648f38'), rock: flora.rock(), tuft: flora.tuft(), flower: flora.flower() }, spots, mat, ['tuft', 'flower']);
  // 川
  const v = [], ix = []; for (let i = 0; i <= 60; i++) { const x = -85 + i * 170 / 60, z = riverZ(x); for (const s of [-1, -.33, .33, 1]) v.push(x, K.water, z + s * 5.4); if (i) { const k = i * 4; for (let j = 0; j < 3; j++) ix.push(k - 4 + j, k - 3 + j, k + j, k - 3 + j, k + 1 + j, k + j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, paperize(new THREE.MeshLambertMaterial({ color: '#63aebc', emissive: '#17464e', side: THREE.DoubleSide }), false, true)));
  const kites = [['#e8553a', -15, 17, 34], ['#4f86b8', 14, 20, 40], ['#e0a93c', 13, 16.5, 16]].map(([c, x, y, z]) => add(kiteGeo(c), x, z, .3, 0, y));
  return { update(t) { kites.forEach((k, i) => { k.rotation.z = Math.sin(t * 1.3 + i * 2) * .22; k.position.y = [17, 20, 16.5][i] + Math.sin(t * .9 + i) * .6; }); } };
}
AREAS.kasane = { height: kasaneHeight, color: kasaneColor, build: buildKasane, wet: (x, z) => Math.abs(z - riverZ(x)) < 4.4 };

// ---- 絵の里。去年、山くずれで埋まった所に立っている ----
export const ENO = {
  start: { x: 0, z: 48 }, gate: { x: 0, z: 32 }, way: [[0, 56], [0, 30], [0, 14], [0, -14]], town: { x: 0, z: 8, rx: 17, rz: 15 }, arena: { x: 0, z: -26, r: 10.6 },
  door: { x: -9.6, z: 8 }, brook: { x: 11, z: 6 }, muro: { x: 3.4, z: -4.6 }, home: { x: 0, z: -35 },
  sawa: [[15, 27], [12, 19], [11.4, 12], [10.6, 5], [12, -2], [15, -8]],
};
const T = ENO.town, A = ENO.arena;
export const enoOuter = (x, z) => Math.max(Math.min(seg(x, z, ENO.way) - 4.6, (H((x - T.x) / T.rx, (z - T.z) / T.rz) - 1) * 13, H(x - A.x, z - A.z) - A.r - .5), z - 52);
export function enoHeight(x, z) {
  const o = enoOuter(x, z), n = fbm(x * .16 + 3, z * .16) - .5, k = Math.max(1 - smooth(9, 15, H(x - A.x, z - A.z)), 0); let h = n * lerp(1.5, .35, k) + smooth(-20, 46, -z) * 2.4;
  h += Math.max(0, fbm(x * .4, z * .4 + 7) - .62) * 1.6 * (1 - k); if (o > 0) h += smooth(0, 6, o) * 2.4 * (.6 + fbm(x * .2, z * .2) * .9) + Math.min(28, Math.max(0, o - 5) * (z > 40 ? .4 : .8)) * (.7 + fbm(x * .05, z * .05 + 5) * .7); return h;
}
const EC = { m1: C('#8a7352'), m2: C('#a08a66'), m3: C('#75624a'), rock: C('#8c877d'), g: C('#93a060') };
function enoColor(x, z, out) { const n = fbm(x * .2 + 5, z * .2 + 21), o = enoOuter(x, z); out.copy(EC.m1).lerp(EC.m2, smooth(.3, .7, n)).lerp(EC.m3, smooth(.6, .8, fbm(x * .5, z * .5)) * .7).lerp(EC.g, smooth(14, 24, o) * .8); return out; }
function buildEno(scene) {
  makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(2690), spots = { log: [], rock: [], conifer: [], sprout: [] }, far = (x, z, m) => colliders.every(c => H(c.x - x, c.z - z) > m);
  // 流された杉と、かたまった土。山くずれのあと
  const log = merge([part(cyl(.2, .3, 5.4), '#8a6a4c', { p: [0, .35, 0], r: [1.5, 0, 0] }), ...[0, 1, 2, 3].map(i => part(cyl(.03, .09, .9, 5), '#7a5c42', { p: [Math.sin(i * 1.6) * .3, .45 + Math.cos(i * 1.6) * .25, 2.8], r: [.9, i * 1.6, 0] })), part(cyl(.05, .07, .8, 5), '#7a5c42', { p: [.2, .7, -1], r: [0, 0, -.8] })], true);
  for (let i = 0, n = 0; i < 1500 && n < 22; i++) { const x = (R() - .5) * 70, z = 48 - R() * 96, o = enoOuter(x, z); if (o < 1.6 || o > 15 || !far(x, z, 4)) continue; spots.log.push({ x, z, s: .8 + R() * .5, y: R() * 6 }); colliders.push({ x, z, r: .9 }); n++; }
  for (let i = 0, n = 0; i < 1500 && n < 48; i++) { const x = (R() - .5) * 74, z = 50 - R() * 100, o = enoOuter(x, z); if (o < .6 || o > 14 || !far(x, z, 1.9)) continue; const s = .5 + R() * 1.1; spots.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s * .9 }); n++; }
  for (let i = 0, n = 0; i < 4000 && n < 120; i++) { const x = (R() - .5) * 140, z = 70 - R() * 150, o = enoOuter(x, z); if (o < 17 || o > 40 || !far(x, z, 2.6)) continue; spots.conifer.push({ x, z, s: 1 + R() * .7, y: R() * 6 }); colliders.push({ x, z, r: .4 }); n++; }
  const sprout = merge([0, 1, 2].map(i => part(new THREE.ConeGeometry(.06, .34, 3), i % 2 ? '#a9c45e' : '#86b04a', { p: [Math.cos(i * 2.1) * .08, .15, Math.sin(i * 2.1) * .08], r: [Math.sin(i * 2.1) * .5, 0, -Math.cos(i * 2.1) * .5] })), true);
  for (let i = 0; i < 420; i++) { const x = (R() - .5) * 50, z = 48 - R() * 88; if (enoOuter(x, z) < 6) spots.sprout.push({ x, z, s: .7 + R() * .7, y: R() * 6 }); }
  plant(scene, { log, rock: flora.rock(), conifer: flora.conifer(), sprout }, spots, mat, ['sprout']); return {};
}
AREAS.eno = { height: enoHeight, color: enoColor, build: buildEno, still: true };
