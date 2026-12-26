// 第五部 第二章の土地と、後日談の春の姿。海の町の川口から、千杭、谷、川原の大岩、堰まで、川をひとすじに縮めた「川すじ」。南が海、北が山
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, house, paperize, height } from './world.js';

export const xk = z => 7 * Math.sin(z * .05 + .6);                       // 川の中心線
const tab = (t, z) => { if (z >= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (z >= t[i][0]) return lerp(t[i][1], t[i - 1][1], smooth(t[i][0], t[i - 1][0], z)); return t[t.length - 1][1]; };
const FLOOR = [[74, 33], [52, 27], [30, 25], [10, 20], [0, 8.6], [-21, 8.6], [-27, 16.5], [-49, 16.5], [-58, 21], [-76, 21]];   // 川の中心から山すそまで
const GRAVEL = [[74, 3.6], [-14, 3.6], [-22, 10.8], [-47, 10.8], [-56, 3.8], [-76, 3.8]];                                      // 川原の広さ
export const wide = z => tab(FLOOR, z), gravel = z => tab(GRAVEL, z);
export const WEIR_Z = -63;                                               // 堰
const fall = z => .9 + (74 - z) * .078, terrace = z => fall(z) + 2.2 * smooth(-52, -60, z);
export const bed = z => fall(z) - 1.35 - 1.1 * smooth(66, 78, z), pondY = terrace(WEIR_Z) - .55;
export const waterY = z => z > WEIR_Z ? Math.max(.02, bed(z) + .34) : pondY;
const on = (z, d) => ({ x: xk(z) + d, z });
// 高さをつなぐ五つの石
export const STONES = { kuchi: { ...on(63, 8.4), name: '川口の石' }, sen: { ...on(29, 9.6), name: '千杭の標' }, tani: { ...on(-9, 6.6), name: '谷の石' }, iwa: { ...on(-41, 6.4), name: '川原の大岩' }, seki: { ...on(-67.5, 11.4), name: '堰の岩' } };
export const BRIDGE_Z = -12, TAKIBI = on(4, 10.2), WELL_K = on(24, 14.6), YASUMI = on(-61, 14.6), ARENA6 = { ...on(-30, 0), r: 9.7 };
export const SITE = { ...on(12.6, 14.4), y: 0 }; SITE.y = terrace(12.6) + .1;   // 後日談で小屋を建てる所
export const inRiver = (x, z) => z > WEIR_Z && Math.abs(x - xk(z)) < 3.3;
export function outer(x, z) { const d = Math.abs(x - xk(z)); return z > 70 || z < -74.5 || d > wide(z) + .7 || (z < WEIR_Z + 1.4 && d < 9) || (d < 4.4 && z > 67); }
export function kawaHeight(x, z) {
  const d = Math.abs(x - xk(z)), r = gravel(z), w = wide(z), b = bed(z), g = b + .62, T = terrace(z), n = fbm(x * .07 + 40, z * .07 + 8);
  let h = lerp(b + noise(x * .8, z * .8) * .16, g + (noise(x * .6, z * .6) - .5) * .22, smooth(2.4, 3.6, d)); if (z < WEIR_Z) h = lerp(pondY - 1.5, T, smooth(6.6, 9.4, d)); else h = lerp(h, T + (n - .5) * 1.1 * smooth(r + 4, r + 9, d), smooth(r, r + 2.6, d));
  const gorge = smooth(3, -2, z) * smooth(-25, -19, z), ws = lerp(12, 3.4, gorge), top = lerp(8 + 9 * fbm(x * .06 + 3, z * .06 + 70), 12.6 + n * 2, gorge), open = smooth(60, 80, z);
  h += smooth(w, w + ws, d) * top * (1 - open * .75); if (z < -74) h += smooth(-74, -84, z) * 9 * smooth(5, 12, d);
  for (const k in STONES) { const p = STONES[k], q = Math.hypot(x - p.x, z - p.z); if (q < 4) { const f = k === 'iwa' ? g + .1 : T; h = lerp(f, h, smooth(1.4, 4, q)); } }
  if (z > 70) h = lerp(h, -3.2, smooth(70, 80, z)); return h;
}
const C = n => new THREE.Color(n);
const COL = { a: C('#a9a24a'), b: C('#cfb55a'), hill: C('#8c8d45'), hill2: C('#c08a45'), dirt: C('#cfae80'), rock: C('#7f7873'), rock2: C('#a2978a'), gr: C('#cfc6b4'), gr2: C('#b3a894'), hot: C('#e2cfa4'), sand: C('#e2cf9e') };
export const pathX = z => xk(z) + lerp(8, 6.2, smooth(12, 0, z)) + 2.4 * smooth(-52, -60, z);
const HARU = { a: C('#93b84f'), b: C('#b3c861'), hill: C('#7fa24c'), hill2: C('#9ab457'), dirt: C('#d6b88a'), rock: COL.rock, rock2: COL.rock2, gr: C('#d6cfc0'), gr2: C('#bcb4a4'), hot: C('#dccfae'), sand: C('#e8d8aa') };
const color = COL => (x, z, out) => {
  const n = fbm(x * .12 + 5, z * .12 + 1), e = .6, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), d = Math.abs(x - xk(z)), r = gravel(z);
  out.copy(COL.a).lerp(COL.b, smooth(.3, .7, n)); out.lerp(n > .5 ? COL.hill : COL.hill2, smooth(wide(z) + 1, wide(z) + 6, d) * .8);
  out.lerp(COL.dirt, 1 - smooth(1, 1.8, Math.abs(x - pathX(z)) + (noise(x * .8, z * .8) - .5) * .8)); out.lerp(noise(x * 1.4, z * 1.4) > .5 ? COL.gr : COL.gr2, 1 - smooth(r + .3, r + 1.9, d)); out.lerp(COL.hot, (1 - smooth(r - 2, r, d)) * smooth(5, 8, r) * smooth(3.4, 5, d) * .55);
  out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.8, 1.3, sl)); out.lerp(COL.sand, smooth(62, 69, z) * (1 - smooth(6, 15, d))); return out;
};
function ribbon(z0, z1, half, yOf, mat) {
  const n = Math.round(Math.abs(z1 - z0) / 1.4), pos = [], idx = []; for (let i = 0; i <= n; i++) { const z = lerp(z0, z1, i / n), x = xk(z); pos.push(x - half, yOf(z), z, x + half, yOf(z), z); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m;
}
const HOUSES_A = [   // [z, 川からの距離, 向き, 形]
  [57, 15.6, -1.3, 0], [62, 17.4, -1.9, 1], [38, 17, -1.5, 2], [32, 20, -1.6, 3], [21, 18.4, -1.7, 2], [35, -13, 1.6, 3], [27, -15.4, 1.5, 2], [19, -12.6, 1.7, 3], [-58, 18.4, -1.6, 4], [-66, 19, -1.7, 5], [-71.5, 15.6, -.6, 4],
];
const HOUSES_H = HOUSES_A.filter(h => h[0] !== 21);   // 小屋のうしろの一軒は、春の頁では空き地
const build = haru => scene => {
  const HOUSES = haru ? HOUSES_H : HOUSES_A;
  makeGround(scene); const wmat = paperize(new THREE.MeshLambertMaterial({ color: '#4fa6b4', emissive: '#12404a', side: THREE.DoubleSide }), false, true), mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true }));
  scene.add(ribbon(80, WEIR_Z + .8, 4.6, waterY, wmat), ribbon(WEIR_Z - .6, -86, 9.4, () => pondY, wmat)); const sea = new THREE.Mesh(new THREE.PlaneGeometry(420, 130, 1, 1).rotateX(-Math.PI / 2), wmat); sea.position.set(0, .03, 134); sea.frustumCulled = false; scene.add(sea);
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), dode = r => new THREE.DodecahedronGeometry(r), ico = r => new THREE.IcosahedronGeometry(r, 1);
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  const H = [house('#f1ede2', '#2f6d7c', 4.4), house('#efe6d4', '#b5563a', 4), house('#eef1f3', '#3a567c', 4.2), house('#e4e9ee', '#6a4b3a', 4), house('#e2ddd0', '#4a5f72', 4.4), house('#e8e0cd', '#3f6a66', 4)]; for (const [z, d, y, k] of HOUSES) add(H[k], xk(z) + d, z, y, 2.8);
  // 堰。岩から岩へわたし、三つの口から水が落ちる
  { const z = WEIR_Z, x = xk(z), t = terrace(z) - .12, b = bed(z) - .6, L = [part(box(19, t - b, 1.9), '#8f897d', { p: [0, (t + b) / 2, 0] }), part(box(19.4, .24, 2.3), '#b3ab9c', { p: [0, t, 0] })]; for (const q of [-3, 0, 3]) L.push(part(box(.22, 2.2, .22), '#5b3f2a', { p: [q - .95, t + 1, .9] }), part(box(.22, 2.2, .22), '#5b3f2a', { p: [q + .95, t + 1, .9] }), part(box(2.4, .24, .28), '#5b3f2a', { p: [q, t + 2.1, .9] }), part(box(1.6, 1.3, .2), '#7a5636', { p: [q, t + .9, .9] })); add(merge(L, true), x, z, 0, 0, 0);
    for (const q of [-3, 0, 3]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(1.7, t - bed(z) - .2), wmat); f.position.set(x + q, (t + bed(z)) / 2 + .1, z + 1.14); f.rotation.x = -.05; scene.add(f); }
    const R = rng(91); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const k = .9 + R() * 1.1; add(part(dode(k), i % 2 ? '#7d7873' : '#938b80', { s: [1.2, .85, 1] }), x + s * (9.4 + R() * 1.8), z - 3 + i * .8, R() * 6, 0, terrace(z) - .5 - (i > 5 ? (i - 5) * .6 : 0)); } }
  // 千杭: 抜かれずに残った石の標と、豆の畑
  { const bean = merge([0, 1, 2, 3, 4].flatMap(i => [part(cyl(.03, .04, 1.5, 4), '#8a6a48', { p: [i * .7 - 1.4, .75, 0] }), part(ico(.3), i % 2 ? '#8fae4a' : '#a9bf55', { p: [i * .7 - 1.4, .7, 0], s: [1, 1.8, 1] })]), true); for (const [z, d] of [[26, 21], [24.6, 21], [23.2, 21], [38, -9.4], [36.6, -9.4]]) add(bean, xk(z) + d, z, 0, 0); const st = merge([part(box(.4, .7, .4), '#8f8b82', { p: [0, .3, 0] }), part(box(.3, .06, .3), '#d5301f', { p: [0, .68, 0] })], true); for (const [z, d] of [[41, 12], [34.6, 14], [25.6, 12.4], [18, 12], [33, -9], [22, -9.6]]) add(st, xk(z) + d, z, z, .35); }
  const well = merge([part(cyl(.8, .86, .8, 10), '#9a9184', { p: [0, .4, 0] }), part(cyl(.6, .6, .06, 10), '#27424c', { p: [0, .79, 0] }), ...[-1, 1].map(s => part(cyl(.06, .07, 2.1, 6), '#6b4a31', { p: [s * .72, 1.1, 0] })), part(cyl(.05, .05, 1.6, 6), '#8a6a48', { p: [0, 1.95, 0], r: [0, 0, 1.57] }), part(new THREE.ConeGeometry(1.15, .62, 4).rotateY(Math.PI / 4), '#46707c', { p: [0, 2.45, 0], s: [1.15, 1, .8] })], true); add(well, WELL_K.x, WELL_K.z, .4, 1); add(well, YASUMI.x, YASUMI.z, 1.2, 1);
  // 川原の大岩
  { const p = STONES.iwa; add(merge([part(dode(1.55), '#8b8580', { p: [0, .75, 0], s: [1.25, .8, 1.05] }), part(dode(.8), '#9d958c', { p: [1.6, .3, .7], s: [1.1, .8, 1] }), part(dode(.6), '#77716c', { p: [-1.5, .25, -.6] })], true), p.x + 1.7, p.z - .4, .5, 1.75); }
  // 堰の岩。水が何百年けずっても動かない
  { const p = STONES.seki; add(merge([part(dode(1.9), '#6f6b69', { p: [0, .5, 0], s: [1.3, .75, 1.1] }), part(dode(1.2), '#85807b', { p: [1.8, .35, -1], s: [1.2, .8, 1] }), part(dode(1.0), '#7a7571', { p: [-1.5, .2, -1.1] })], true), p.x + 1.9, p.z - 1.5, .2, 2.2); }
  // 草木
  const pine = flora.conifer(), maple = haru ? flora.round('#f1b9c8', '#fbdbe3', '#e39fb4') : flora.round('#c9642c', '#e59038', '#a9431f'), gold = haru ? flora.round('#9cc653', '#bcd870', '#7dac45') : flora.round('#d9a93a', '#e8c25a', '#b9852f'), R = rng(7714), sp = { pine: [], maple: [], gold: [], rock: [], susuki: [], tuft: [], flower: [] }, trees = [];
  const susuki = haru ? merge([0, 1, 2, 3].flatMap(i => { const a = i * 1.6, x = Math.cos(a) * .14, z = Math.sin(a) * .14, h = .5 + (i % 3) * .1; return [part(cyl(.014, .02, h, 3), '#7fa845', { p: [x, h / 2, z] }), part(ico(.1), i % 2 ? '#f6d53a' : '#ffe566', { p: [x, h + .02, z], s: [1, .8, 1] }), part(new THREE.ConeGeometry(.06, .22, 3), '#8fb850', { p: [x * 1.5, .16, z * 1.5], r: [z * 3, 0, -x * 3] })]; }), true) : merge([0, 1, 2, 3, 4].flatMap(i => { const a = i * 1.26, l = .2 + (i % 2) * .12, c = Math.cos(a), s = Math.sin(a); return [part(cyl(.014, .02, 1.05, 3), '#b9a45a', { p: [c * l * .5, .5, s * l * .5], r: [s * .3, 0, -c * .3] }), part(new THREE.ConeGeometry(.075, .46, 4), '#f4ead2', { p: [c * l * 1.35, 1.12, s * l * 1.35], r: [s * .55, 0, -c * .55] })]; }), true);
  const busy = [...HOUSES.map(([z, d]) => [xk(z) + d, z, 4.4]), ...Object.values(STONES).map(p => [p.x, p.z, 4.2]), [TAKIBI.x, TAKIBI.z, 4], [WELL_K.x, WELL_K.z, 3], [YASUMI.x, YASUMI.z, 3], [xk(24) + 21, 24.6, 4], [xk(37) - 9.4, 37, 3.6], [xk(34) + 14, 34, 4], ...(haru ? [[SITE.x, SITE.z, 6.6]] : [])], ok = (x, z, m) => busy.every(b => Math.hypot(x - b[0], z - b[1]) > b[2] + m) && Math.abs(x - pathX(z)) > 1.7 + m && Math.abs(x - xk(z)) > gravel(z) + 1.6 + m && !(z < 1 && z > -24 && Math.abs(x - xk(z)) < 14);
  for (let i = 0, n = 0; i < 9000 && n < 300; i++) { const x = (R() - .5) * 150, z = (R() - .5) * 156 - 3, d = Math.abs(x - xk(z)), hill = d > wide(z); if (z > 67 || !ok(x, z, .6) || !trees.every(o => Math.hypot(o.x - x, o.z - z) > 2.5) || R() > (hill ? .6 : .13)) continue; const s = .8 + R() * .55, q = R(), k = q < .5 ? 'pine' : q < .78 ? 'maple' : 'gold'; sp[k].push({ x, z, s, y: R() * 6 }); trees.push({ x, z }); if (d < wide(z) + 2) colliders.push({ x, z, r: .45 * s }); n++; }
  if (haru) for (let z = 62; z > -56; z -= 5.2) for (const s of [-1, 1]) { const x = pathX(z) + s * (2.9 + (z * 7 % 3) * .16) + (s < 0 ? .5 : 0); if (Math.abs(x - xk(z)) < gravel(z) + 1.4 || busy.some(b => Math.hypot(x - b[0], z - b[1]) < b[2] - .6) || (z < 2 && z > -25) || Math.abs(z - SITE.z) < 11 || trees.some(o => Math.hypot(o.x - x, o.z - z) < 2.2)) continue; sp.maple.push({ x, z, s: .95 + (z * 3 % 2 + 2) % 2 * .1, y: z }); trees.push({ x, z }); colliders.push({ x, z, r: .42 }); }   // 川ぞいの桜の並木
  for (let i = 0, n = 0; i < 2600 && n < 90; i++) { const z = 66 - R() * 136, r = gravel(z), d = (R() < .5 ? -1 : 1) * (2 + R() * (r + 1)), x = xk(z) + d, A = ARENA6, s = .22 + R() * .5; if (z < WEIR_Z + 3 || Math.hypot(x - A.x, z - A.z) < A.r + .6 || Math.abs(x - pathX(z)) < 1.8 || busy.some(b => Math.hypot(x - b[0], z - b[1]) < b[2] - 1.4)) continue; sp.rock.push({ x, z, s, y: R() * 6 }); if (s > .4) colliders.push({ x, z, r: s }); n++; }
  for (let i = 0; i < 2600; i++) { const x = (R() - .5) * 90, z = (R() - .5) * 140, d = Math.abs(x - xk(z)), k = R(); if (z > 66 || d < gravel(z) + 2 || d > wide(z) + 4 || Math.abs(x - pathX(z)) < 1.3) continue; (k < .3 ? sp.susuki : k < .38 ? sp.flower : sp.tuft).push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { pine, maple, gold, rock: flora.rock(), susuki, tuft: flora.tuft(), flower: flora.flower() }, sp, mat, ['tuft', 'flower', 'susuki']);
  // 川口の舟と、道しるべ
  const boat = c => merge([part(new THREE.CylinderGeometry(.9, .55, 4.4, 8, 1, false, 0, Math.PI), '#7a5636', { r: [Math.PI / 2, 0, Math.PI / 2], p: [0, .42, 0], s: [1, 1, .8] }), part(box(1.7, .12, 4.2), '#b98d5c', { p: [0, .38, 0] }), part(cyl(.05, .07, 2.6, 6), '#6b4a31', { p: [0, 1.6, -.3] }), part(box(.06, 1.5, 1.3), c, { p: [0, 1.95, .4] })], true); add(boat('#f3ead0'), xk(66) - 1.2, 66.5, .4, 0, .02); add(boat('#d9896a'), xk(58) + 5.6, 57.6, 2.8, 1.2, height(xk(58) + 5.6, 57.6) + .1);
  const sign = merge([part(cyl(.07, .09, 1.9), '#6b4a31', { p: [0, .9, 0] }), part(box(1.4, .42, .08), '#b07d4a', { p: [.25, 1.6, .06] }), part(new THREE.ConeGeometry(.3, .4, 3), '#b07d4a', { p: [1.1, 1.6, .06], r: [0, 0, -1.57] })], true); for (const z of [54, 44, haru ? 25 : 14, -50]) add(sign, pathX(z) + 1.9, z, 1.57, .25);
  return { update() { } };
};
export const haruHeight = (x, z) => { const d = Math.hypot(x - SITE.x, z - SITE.z), h = kawaHeight(x, z); return d > 9 ? h : lerp(SITE.y, h, smooth(6, 9, d)); };
const wetAt = (x, z) => z > 72 || waterY(z) > kawaHeight(x, z) + .04 && Math.abs(x - xk(z)) < 9;
AREAS.kawasuji = { height: kawaHeight, color: color(COL), build: build(false), still: true, wet: wetAt };
AREAS.harukawa = { height: haruHeight, color: color(HARU), build: build(true), still: true, wet: wetAt };
