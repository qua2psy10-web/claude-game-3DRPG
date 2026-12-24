// 第二章の土地「川上」。北の水源から堰の村を通って南へ川が下る。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, pathDist, makeGround, plant, flora, house, paperize, height, SIZE } from './world.js';

export const xr = z => 7 * Math.sin(z * 0.055);          // 川の中心線
const fall = z => (20 - z) * 0.075;                       // 上流ほど高い
const WZ = 16.5, WX = xr(WZ);                              // 堰の位置
export const U = {
  gate: { x: 5, z: 58 }, village: { x: 25, z: 20 }, weir: { x: WX, z: WZ }, share: { x: 17, z: 38 }, basin: { x: 0, z: -48 },
  // 水準点。k は野帳と記録で使う名前
  marks: { b: { x: -7.5, z: 41, name: '一番橋の跡' }, t: { x: -34, z: -8, name: '西の段丘' }, s: { x: 14, z: -31, name: '水源の縁' } },
  tags: [[33, 8], [-20, 28], [-24, -26], [20, -8], [-14, 52]],   // 堰守の木札
};
const bed = z => fall(z) - 2.5 - 1.1 * smooth(WZ - .5, WZ + 1.5, z);
const POOL = bed(15) + 2.1;
const FLATS = [[25, 20, 0, 11, 18], [17, 38, -1.1, 6, 11], [5, 58, -2.6, 4, 10], [-34, -8, 6.6, 4, 11], [14, -31, 4.4, 3, 8], [0, -48, 4.7, 13, 19], [31, 36, -1, 6, 10]];
function upperHeight(x, z) {
  let h = fall(z) + fbm(x * .05 + 70, z * .05 + 31) * 8 - 3.4;
  for (const [fx, fz, fh, a, b] of FLATS) h = lerp(fh, h, smooth(a, b, Math.hypot(x - fx, z - fz)));
  h += smooth(.86, 1.2, Math.hypot(x / 64, (z + 2) / 74)) * 24 * (.45 + fbm(x * .08 + 5, z * .08));
  const inR = smooth(-41, -34, z); if (inR <= 0) return h;
  const d = Math.abs(x - xr(z)), k = lerp(1, smooth(3.6, 8.2, d), inR);
  return lerp(bed(z) + noise(x * .7, z * .7) * .35, h, k);
}
// 水面の高さ。state.up: 上流の水(0〜1) state.pool: 堰の池 state.down: 下流
export const water = { up: 0, pool: .45, down: 0 };
const flowY = (z, k) => bed(z) - .35 + k * 1.05;
export function waterTop(x, z) {
  if (z < -36 || Math.abs(x - xr(z)) > 8) return -99;
  return z > WZ ? flowY(z, water.down) : Math.max(flowY(z, water.up), POOL - 1.6 * (1 - water.pool));
}
export const onWeir = (x, z) => Math.abs(z - WZ) < .95 && Math.abs(x - WX) < 8.2;
const PATHS = [[[5, 62], [9, 50], [11, 40], [15, 28], [25, 20]], [[17, 22], [14, 17], [13.7, 16.5]], [[25, 20], [21, 8], [16, -6], [15, -20], [14, -31], [8, -40], [0, -48]], [[-2.8, 16.5], [-9, 12], [-17, 2], [-34, -8]], [[17, -6], [4, -8], [-10, -7], [-20, -1]], [[9, 48], [2, 45], [-7, 41]]];
const C = n => new THREE.Color(n);
const COL = { a: C('#5f9a55'), b: C('#93b75a'), up: C('#7fa07a'), dirt: C('#c9a878'), rock: C('#7d7a78'), rock2: C('#9a958c'), gravel: C('#b9ad97'), gravel2: C('#a0927d') };
function upperColor(x, z, out) {
  const n = fbm(x * .11 + 8, z * .11 + 2);
  out.copy(COL.a).lerp(COL.b, smooth(.3, .7, n)).lerp(COL.up, smooth(-10, -45, z) * .7);
  const e = .6, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
  out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.7, 1.25, sl));
  const d = Math.abs(x - xr(z)); if (z > -40) out.lerp(noise(x * 1.3, z * 1.3) > .5 ? COL.gravel : COL.gravel2, 1 - smooth(4.4, 6.6, d));
  out.lerp(COL.dirt, 1 - smooth(.9, 1.7, pathDist(x, z, PATHS)));
  const db = Math.hypot(x, z + 48); out.lerp(COL.gravel, (1 - smooth(11.5, 13.5, db)) * .85);
  return out;
}
const wet = (x, z) => (water.up > .5 && Math.hypot(x, z + 48) < 12.6) || waterTop(x, z) > upperHeight(x, z) + .1;

// 川に沿った帯状の水面。z0→z1、高さは毎回計算し直す
function ribbon(z0, z1, width, yOf, mat) {
  const n = Math.round(Math.abs(z1 - z0) / 1.5), pos = [], idx = [];
  for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), x = xr(z); pos.push(x - width / 2, 0, z, x + width / 2, 0, z); if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
  m.redraw = () => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, yOf(p.getZ(i))); p.needsUpdate = true; g.computeVertexNormals(); };
  m.redraw(); return m;
}

function buildUpper(scene) {
  makeGround(scene);
  const wmat = paperize(new THREE.MeshLambertMaterial({ color: '#4fa6b4', emissive: '#12404a', side: THREE.DoubleSide }), false, true);
  const up = ribbon(-37, WZ, 15, z => Math.max(flowY(z, water.up), POOL - 1.6 * (1 - water.pool)), wmat), down = ribbon(WZ, 86, 13, z => flowY(z, water.down), wmat);
  scene.add(up, down);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(12.6, 40).rotateX(-Math.PI / 2), wmat); lake.position.set(0, 4.82, -48); scene.add(lake);
  const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };

  // 草木。上流は竹と柳
  const stalk = (x, z, h, t) => [part(cyl(.06, .08, h, 5), '#7f9f4a', { p: [x, h / 2, z], r: [t, 0, t * .6] }), ...[.55, .72, .88, 1].map((k, i) => part(new THREE.ConeGeometry(.62 - i * .08, .5, 5), i % 2 ? '#9dbf5e' : '#86ac4e', { p: [x + t * h * k * -.5, h * k, z + t * h * k], s: [1, .8, 1], r: [.2, i * 1.3, .1] }))];
  const bamboo = merge([...stalk(0, 0, 5.6, .05), ...stalk(.5, .3, 4.7, -.06), ...stalk(-.4, .35, 5.1, .03), ...stalk(.1, -.45, 4.2, .08)], true);
  const willow = merge([part(cyl(.18, .3, 2.4), '#6b5540', { p: [0, 1.2, 0] }), part(new THREE.IcosahedronGeometry(1.4, 1), '#a4bf62', { p: [0, 3.2, 0], s: [1.2, .75, 1.2] }), ...[...Array(9)].map((_, i) => part(new THREE.ConeGeometry(.3, 2.2, 5), i % 2 ? '#93b356' : '#b2ca74', { p: [Math.cos(i * .7) * 1.35, 2.25, Math.sin(i * .7) * 1.35], r: [Math.PI, 0, 0] }))], true);
  const R = rng(777), spots = { conifer: [], bamboo: [], willow: [], rock: [], tuft: [], flower: [] }, trees = [];
  const keep = (x, z, m) => Math.abs(x - xr(z)) > (z > -40 ? 7.5 + m : 0) && pathDist(x, z, PATHS) > 1.5 + m && Math.hypot(x, z + 48) > 14 + m && Math.hypot(x - 25, z - 20) > 12 + m && Math.hypot(x - 17, z - 38) > 7 + m && Math.hypot(x - 32, z - 37) > 8 + m
    && Object.values(U.marks).every(p => Math.hypot(x - p.x, z - p.z) > 3.6 + m) && U.tags.every(p => Math.hypot(x - p[0], z - p[1]) > 2 + m);
  const far = (x, z, d) => trees.every(o => Math.hypot(o.x - x, o.z - z) > d);
  for (let i = 0, n = 0; i < 7000 && n < 300; i++) {
    const x = (R() - .5) * 150, z = (R() - .5) * 156; if (!keep(x, z, .5) || !far(x, z, 2.4)) continue;
    const grove = fbm(x * .06 + 90, z * .06 + 12); if (R() > (grove > .52 ? .85 : .16)) continue;
    const near = Math.abs(x - xr(z)) < 13 && z > -34, kind = near && R() < .5 ? 'willow' : z > -14 && grove > .5 ? 'bamboo' : 'conifer', s = .85 + R() * .5;
    spots[kind].push({ x, z, s, y: R() * 6.28 }); trees.push({ x, z }); colliders.push({ x, z, r: (kind === 'bamboo' ? .7 : .45) * s }); n++;
  }
  for (let i = 0, n = 0; i < 1500 && n < 74; i++) { const x = (R() - .5) * 130, z = (R() - .5) * 138, river = Math.abs(x - xr(z)) < 6 && z > -34; if (pathDist(x, z, PATHS) < 2 || (!river && !keep(x, z, .6)) || !far(x, z, 2) || Math.abs(z - WZ) < 4 || (z > 34 && z < 46 && river)) continue; const s = river ? .35 + R() * .5 : .6 + R() * 1.1; spots.rock.push({ x, z, s, y: R() * 6 }); trees.push({ x, z }); colliders.push({ x, z, r: s }); n++; }
  for (let i = 0; i < 2300; i++) { const x = (R() - .5) * 128, z = (R() - .5) * 138; if (Math.abs(x - xr(z)) < 6.5 || pathDist(x, z, PATHS) < 1.5 || Math.hypot(x, z + 48) < 13.5) continue; (R() < .12 ? spots.flower : spots.tuft).push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { conifer: flora.conifer(), bamboo, willow, rock: flora.rock(), tuft: flora.tuft(), flower: flora.flower() }, spots, mat, ['tuft', 'flower']);

  // 堰の村
  const h1 = house('#e2ddd0', '#4a5f72', 4.4), h2 = house('#d9d3c2', '#5d5348', 3.8), h3 = house('#e8e0cd', '#3f6a66', 4);
  add(h1, 33, 24, -1.5, 2.9); add(h2, 27, 12.5, .1, 2.7); add(h3, 33, 15.5, -1.1, 2.8); add(h2, 27, 29, 3.0, 2.7);
  const kura = merge([part(box(3, 3.2, 3), '#f2efe6', { p: [0, 1.7, 0] }), part(box(3.1, 1, 3.1), '#3b4048', { p: [0, .6, 0] }), part(new THREE.CylinderGeometry(.001, 2.7, 1.3, 4).rotateY(Math.PI / 4), '#3b4048', { p: [0, 3.9, 0] }), part(box(1, 1.7, .1), '#5b3f2a', { p: [0, 1.1, 1.56] })], true); add(kura, 18.5, 13, .6, 2.1);
  // 田(水が来る前は干上がっている)
  const dry = C('#b99d6b'), lush = C('#6fbf6a'), pmat = paperize(new THREE.MeshLambertMaterial({ color: dry.clone() }));
  for (let i = 0; i < 4; i++) { const x = 28.6 + (i % 2) * 5.6, z = 34 + (i >> 1) * 5, m = new THREE.Mesh(box(5, .22, 4.4), pmat); m.position.set(x, -.98, z); m.receiveShadow = true; scene.add(m); add(merge([part(box(5.5, .3, .3), '#8f7a54', { p: [0, .1, 2.4] }), part(box(5.5, .3, .3), '#8f7a54', { p: [0, .1, -2.4] }), part(box(.3, .3, 5), '#8f7a54', { p: [2.7, .1, 0] }), part(box(.3, .3, 5), '#8f7a54', { p: [-2.7, .1, 0] })], true), x, z, 0, 0, -1.05); }
  const rice = new THREE.InstancedMesh(merge([0, 1, 2].map(i => part(new THREE.ConeGeometry(.05, .55, 3), '#8fd06a', { p: [Math.cos(i * 2.1) * .07, .25, Math.sin(i * 2.1) * .07], r: [Math.sin(i * 2) * .25, 0, Math.cos(i * 2) * .25] })), true), mat, 4 * 48); const M = new THREE.Matrix4(); let q = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 48; j++) rice.setMatrixAt(q++, M.makeTranslation(28.6 + (i % 2) * 5.6 - 2.1 + (j % 8) * .6, -.88, 34 + (i >> 1) * 5 - 1.75 + (j >> 3) * .7)); rice.visible = false; scene.add(rice);
  // 堰。天端は渡れる
  const wy = .35, wl = [part(box(17, wy - bed(15) + .6, 1.7), '#8f897d', { p: [0, (wy + bed(15) - .6) / 2 - .06, 0] }), part(box(17.2, .22, 2), '#b3ab9c', { p: [0, wy - .11, 0] })];
  for (const x of [-2.6, 0, 2.6]) wl.push(part(box(1.7, 2.6, .24), '#7a5636', { p: [x, wy - 1.9, 1] }), part(box(.2, 2.6, .2), '#5b3f2a', { p: [x - .9, wy + .8, 1.1] }), part(box(.2, 2.6, .2), '#5b3f2a', { p: [x + .9, wy + .8, 1.1] }), part(box(2.3, .22, .26), '#5b3f2a', { p: [x, wy + 2.1, 1.1] }), part(cyl(.3, .3, .1, 10), '#d8b24a', { p: [x, wy + 1.6, 1.1], r: [1.57, 0, 0] }));
  add(merge(wl, true), WX, WZ, 0, 0, 0);
  // 一番橋の跡。部材はどれも下流(南)へ倒れている
  const bx = xr(38), wreck = [];
  for (const s of [-1, 1]) wreck.push(part(box(2.4, 2.6, 2.6), '#8d8375', { p: [s * 7.2, .4, 0] }), part(box(2.8, .4, 3), '#a79d8e', { p: [s * 7.2, 1.7, 0] }));
  wreck.push(part(box(.45, .45, 7), '#6b5a48', { p: [-1.6, -.5, 3.5], r: [.1, .16, 0] }), part(box(.45, .45, 6), '#5e4e3e', { p: [.9, -.45, 4.4], r: [-.06, -.1, 0] }), part(box(.4, .4, 5), '#74624e', { p: [2.6, -.4, 3], r: [.12, .22, 0] }), part(box(2.6, .3, .5), '#7a6650', { p: [-.4, -.2, 6.4], r: [0, .3, .1] }), part(box(1.8, .9, 1.4), '#8d8375', { p: [-3, -.5, 1.6], r: [.4, .3, .2] }), part(box(1.4, .8, 1.2), '#a79d8e', { p: [3.4, -.4, 5.6], r: [.2, .9, .4] }));
  add(merge(wreck, true), bx, 38, 0, 0, bed(38) + 1); for (const s of [-1, 1]) colliders.push({ x: bx + s * 7.2, z: 38, r: 1.5 });
  const sign = merge([part(cyl(.07, .09, 1.7), '#6b4a31', { p: [0, .8, 0] }), part(box(1.3, .42, .08), '#b07d4a', { p: [.25, 1.4, .06] }), part(new THREE.ConeGeometry(.3, .4, 3), '#b07d4a', { p: [1.05, 1.4, .06], r: [0, 0, -1.57] })], true); add(sign, 7.6, 57, 1.9);

  const draw = () => { up.redraw(); down.redraw(); }; let last = '';
  return { draw, update() { const k = `${water.up.toFixed(3)}${water.pool.toFixed(3)}${water.down.toFixed(3)}`; if (k !== last) { last = k; draw(); pmat.color.copy(dry).lerp(lush, water.down); rice.visible = water.down > .6; } lake.visible = water.up > .5; } };
}
AREAS.upper = { height: upperHeight, color: upperColor, build: buildUpper, wet };
