// 第七部の土地「町はずれの丘」。イト先生の蔵、辻の井戸、古い土手、一本松、町ざかいの石橋。ハルが、はじめて地図を持って歩きだした道
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, house, paperize, height } from './world.js';

// 測る人が立つ点。順に、戸口の石、辻の井戸、土手、一本松、石橋の手前。そのさきは谷への道
export const TEN7 = [{ x: 0, z: 46, name: '蔵の戸口' }, { x: 12, z: 22, name: '辻の井戸' }, { x: -12, z: 2, name: '土手の上' }, { x: 10, z: -23, name: '一本松' }, { x: -8, z: -47, name: '石橋の手前' }, { x: -5, z: -77, name: '谷への道' }];
export const DAME = { 2: { x: -17.4, z: 9.6, name: '下の道' }, 3: { x: 3.4, z: -12.6, name: '丘のふもと' }, 4: { x: -8, z: -64, name: '橋のまん中', y: 1.72 } };   // 前の点にすると、あとで困る所
export const KURA = { x: 0, z: 53, w: 7.2, d: 6 }, HIROBA = { x: -8, z: -46, r: 11.4 }, MIZU7 = -.7;
const PATH = [[0, 48], [0, 42], [4, 35], [9.6, 28], [12, 22], [6, 14.6], [-5, 10.4], [-12, 7], [-12, 2], [-8, -4.6], [0, -10.6], [8, -17], [10, -23], [6.4, -31], [-2, -38.6], [-8, -46], [-8, -58]], H = Math.hypot;
const seg = (x, z, l) => { let m = 99; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, H(x - ax - dx * t, z - az - dz * t)); } return m; };
const p2 = o => [o.x, o.z], SIGHT = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]].map(([a, b]) => [p2(TEN7[a]), p2(TEN7[b])]).concat([2, 3, 4].map(i => [p2(TEN7[i - 1]), p2(DAME[i])]));
export const HARAU = { f: null };   // 第三章の丘だけ、ここに入れた線にかかる木を植えない
export const pathD7 = (x, z) => seg(x, z, PATH), sightD = (x, z) => Math.min(...SIGHT.map(s => seg(x, z, s)));
export const inKura = (x, z, m = 0) => Math.abs(x - KURA.x) < KURA.w / 2 + m && Math.abs(z - KURA.z) < KURA.d / 2 + m;
// 歩ける範囲から、どれだけ外にいるか(m)
export function kuraOuter(x, z) {
  const o = Math.min(pathD7(x, z) - 6.4, H(x, z - 51) - 9.4, H(x - 12, z - 22) - 9, H(x + 12, z - 3) - 8.4, H(x - 10, z + 23) - 8, H(x - HIROBA.x, z - HIROBA.z) - 12.4); return Math.max(o, -57.4 - z, inKura(x, z, .5) ? 1 : -9);
}
const mound = (d, r0, r1) => 1 - smooth(r0, r1, d);
export function kuraHeight(x, z) {
  const n = fbm(x * .07 + 13, z * .07 + 41) - .5, o = kuraOuter(x, z), far = smooth(3, 26, Math.max(0, o));
  let h = .5 + n * 1.5 + far * (2.2 + fbm(x * .045 + 7, z * .045 + 3) * 10) * smooth(0, 10, sightD(x, z));
  h = lerp(h, 1.2, mound(H(x - 12, z - 22), 6, 15)); h = lerp(h, .9, mound(H(x - HIROBA.x, z - HIROBA.z), 12, 20));
  h = lerp(h, 7, mound(H(x, (z - 53) * (z < 53 ? 1.12 : .8)), 8.4, 25));                                  // 蔵の丘
  { const c = 2 + Math.sin(x * .09) * .8, w = Math.abs(z - c), e = smooth(17, 5, x) * smooth(-46, -34, x); h = Math.max(h, lerp(h, 4.1 + n * .2, (1 - smooth(1.5, 6.2, w)) * e)); }   // 昔の土手
  h = Math.max(h, lerp(h, 6.2, mound(H((x - 10) / 1.75, z + 23), 3, 14)));                                 // 一本松の丘
  { const w = Math.abs(z + 64 + Math.sin(x * .06) * 1.5); h = lerp(-2.4, w < 9 ? Math.min(h, 1.1) : h, smooth(3.4, 6.2, w)); }   // 町ざかいの川
  if (z < -69) h = lerp(h, 1.2, mound(H(x + 6, z + 78), 5, 12)); return h;
}
const C = n => new THREE.Color(n), COL = { g1: C('#6aa348'), g2: C('#8fb94f'), ta: C('#a4cf5a'), ta2: C('#7fb84c'), aze: C('#8f8a55'), dirt: C('#d3b684'), rock: C('#8b847b'), suna: C('#c9b58c'), yama: C('#4f8a4c') };
const inTa = (x, z) => x > -34 && x < 3.5 && z > 12.6 && z < 27 && sightD(x, z) > -1 && H(x - 12, z - 22) > 11 && H(x, z - 53) > 23;
function color(x, z, out) {
  const n = fbm(x * .12 + 5, z * .12 + 21), e = .6, sl = H(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), o = kuraOuter(x, z);
  out.copy(COL.g1).lerp(COL.g2, smooth(.3, .7, n)).lerp(COL.yama, smooth(6, 22, o) * .7);
  if (inTa(x, z)) { const a = Math.abs((x / 7.4 + 20) % 1 - .5), b = Math.abs((z / 4.8 + 20) % 1 - .5); out.copy(a > .455 || b > .43 ? COL.aze : (Math.floor(x / 7.4 + 20.5) + Math.floor(z / 4.8 + 20.5)) % 2 ? COL.ta : COL.ta2); }
  out.lerp(COL.dirt, 1 - smooth(1.1, 2, pathD7(x, z) + (noise(x * .8, z * .8) - .5))); out.lerp(COL.dirt, (1 - smooth(4, 8.4, H(x - 12, z - 22) + (noise(x, z) - .5) * 2)) * .8); out.lerp(COL.dirt, (1 - smooth(7, 12, H(x - HIROBA.x, z - HIROBA.z) + (noise(x, z) - .5) * 2)) * .75);
  if (H(x, z - 51) < 8.6) out.lerp(COL.dirt, .7); out.lerp(COL.suna, 1 - smooth(4.4, 7.4, Math.abs(z + 64))); out.lerp(COL.rock, smooth(1, 1.6, sl)); return out;
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), dode = r => new THREE.DodecahedronGeometry(r);
// 白い壁、なまこ壁の腰、瓦の屋根。戸口は北(-z)を向く
function kuraGeo() {
  const { w, d } = KURA, h = 4.3, L = [], k = '#f4f0e4', dk = '#4a4c52', dw = 1.15, g = '#d9d4c6';
  L.push(part(box(w, .4, d + .3), '#9c958a', { p: [0, .1, 0] }), part(box(w, h, .3), k, { p: [0, h / 2 + .3, d / 2 - .15] }), ...[-1, 1].map(s => part(box(.3, h, d), k, { p: [s * (w / 2 - .15), h / 2 + .3, 0] })));
  for (const s of [-1, 1]) L.push(part(box(w / 2 - dw, h, .3), k, { p: [s * (w / 2 + dw) / 2, h / 2 + .3, -d / 2 + .15] })); L.push(part(box(dw * 2, h - 2.7, .3), k, { p: [0, (h + 2.7) / 2 + .3, -d / 2 + .15] }));
  const koshi = (len, x, z, ry) => { L.push(part(box(len, 1.4, .06), dk, { p: [x, 1, z], r: [0, ry, 0] })); const n = Math.round(len / .52), c = Math.cos(ry), s = -Math.sin(ry); for (let i = 0; i < n; i++) for (const q of [-1, 1]) L.push(part(box(.07, 1.7, .1), k, { p: [x + ((i + .5) / n - .5) * len * c, 1, z + ((i + .5) / n - .5) * len * s], r: [0, ry, q * .62] })); L.push(part(box(len, .1, .14), k, { p: [x, 1.74, z], r: [0, ry, 0] }), part(box(len, .1, .14), k, { p: [x, .32, z], r: [0, ry, 0] })); };
  for (const s of [-1, 1]) { koshi(w / 2 - dw - .1, s * (w / 2 + dw) / 2, -d / 2 - .02, 0); koshi(d, s * (w / 2 + .01), 0, Math.PI / 2); } koshi(w, 0, d / 2 + .02, 0);
  // 戸口の枠と、開いた厚い戸
  for (const s of [-1, 1]) L.push(part(box(.22, 2.9, .5), g, { p: [s * (dw + .04), 1.7, -d / 2] }), part(box(.24, 2.6, 1.15), k, { p: [s * (dw + .5), 1.65, -d / 2 - .42], r: [0, s * -.75, 0] }), part(box(.1, 2.2, .85), g, { p: [s * (dw + .42), 1.65, -d / 2 - .54], r: [0, s * -.75, 0] })); L.push(part(box(dw * 2 + .7, .26, .6), g, { p: [0, 3.2, -d / 2] }), part(box(dw * 2 + 1.5, .12, 1.1), dk, { p: [0, 3.72, -d / 2 - .5], r: [-.24, 0, 0] }));
  // 中の棚と、野帳
  L.push(part(box(w - .7, .06, d - .6), '#a88a62', { p: [0, .34, 0] }), part(box(2.9, 3.3, .12), '#7a5f42', { p: [0, 2, .75] })); const R = rng(77), bk = ['#a5473a', '#4d6b86', '#c9a24e', '#6f7f58', '#8a6d8c', '#d9cdb2']; for (let y = 0; y < 5; y++) { L.push(part(box(2.8, .06, .44), '#9a7a52', { p: [0, .62 + y * .56, .52] })); for (let x = -1.32; x < 1.3;) { const t = .06 + R() * .07, q = .3 + R() * .16; if (R() < .9) L.push(part(box(t - .012, q, .3), bk[Math.floor(R() * 6)], { p: [x + t / 2, .66 + y * .56 + q / 2, .5] })); x += t; } }
  for (const s of [-1, 1]) L.push(part(box(.1, 3.3, 3.1), '#7a5f42', { p: [s * 1.62, 2, -.75] })); L.push(part(box(3.3, .1, 3.2), '#6b5238', { p: [0, 3.64, -.75] }));
  // 屋根
  const e = .7, rise = 2.1, half = d / 2 + e, len = H(half, rise), a = Math.atan2(rise, half); for (const s of [-1, 1]) { L.push(part(box(w + 1.3, .2, len), dk, { p: [0, h + .3 + rise / 2, s * half / 2], r: [s * a, 0, 0] })); for (let i = 0; i < 15; i++) L.push(part(cyl(.09, .09, len, 6), '#5d6068', { p: [(i - 7) * .58, h + .44 + rise / 2, s * half / 2], r: [Math.PI / 2 + s * a, 0, 0] })); }
  const gab = new THREE.CylinderGeometry(0, 1, 1, 4, 1).rotateY(Math.PI / 4); for (const s of [-1, 1]) L.push(part(gab, k, { p: [s * (w / 2 - .17), h + .3 + rise * .44, 0], s: [.22, rise * .9, d * .707] })); L.push(part(box(w + 1.4, .34, .42), dk, { p: [0, h + rise + .42, 0] }), ...[-1, 1].map(s => part(box(.2, .62, .6), '#5d6068', { p: [s * (w / 2 + .66), h + rise + .5, 0] })));
  L.push(part(box(.9, .8, .16), g, { p: [0, 4.0, -d / 2 - .06] }), part(box(.62, .54, .2), '#3c3a38', { p: [0, 4.0, -d / 2 - .06] }), part(box(.05, .54, .24), g, { p: [0, 4.0, -d / 2 - .06] })); return merge(L, true);
}
function build(scene) {
  makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(7107), sp = { pine: [], buna: [], sakura: [], rock: [], tuft: [], flower: [], ine: [] }, busy = [[KURA.x, KURA.z, 7]];
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  add(kuraGeo(), KURA.x, KURA.z);
  for (const [x, z] of [[4.6, 51.4], [-4.8, 55]]) add(merge([part(cyl(.42, .5, .95, 10), '#8a6a48', { p: [0, .48, 0] }), part(cyl(.45, .45, .06, 10), '#4a4038', { p: [0, .3, 0] }), part(cyl(.47, .47, .06, 10), '#4a4038', { p: [0, .72, 0] })], true), x, z, 0, .6);
  // 石段
  { const L = []; for (let i = 0; i < 17; i++) { let q = i * 1.02, x = 0, z = 0; const pts = PATH; for (let j = 1; j < 4; j++) { const [ax, az] = pts[j], [bx, bz] = pts[j + 1], l = H(bx - ax, bz - az); if (q <= l) { x = ax + (bx - ax) * q / l; z = az + (bz - az) * q / l; L.push(part(box(2, .3, .62), i % 2 ? '#a9a296' : '#968f84', { p: [x, height(x, z) - .04, z], r: [0, Math.atan2(bx - ax, bz - az), 0] })); break; } q -= l; } } add(merge(L, true), 0, 0, 0, 0, 0); }
  // 辻の井戸と、町の家
  add(merge([part(cyl(.85, .92, .8, 12, 1), '#9a9388', { p: [0, .4, 0] }), part(cyl(.66, .66, .06, 12), '#2f4a57', { p: [0, .72, 0] }), ...[-1, 1].map(s => part(box(.14, 2.3, .14), '#6b4a31', { p: [s * .95, 1.15, 0] })), part(box(2.3, .14, .14), '#6b4a31', { p: [0, 2.2, 0] }), ...[-1, 1].map(s => part(box(2.5, .08, .9), '#7a5636', { p: [0, 2.5, s * .38], r: [s * .5, 0, 0] })), part(cyl(.16, .13, .3, 8), '#a67a4e', { p: [.1, 1.3, 0] }), part(cyl(.015, .015, .8, 5), '#d9c79a', { p: [.1, 1.8, 0] })], true), 15.4, 24.6, .5, 1.25); busy.push([15.4, 24.6, 2]);
  const h1 = house('#eadfc8', '#5a5f6b'), h2 = house('#e2d3b6', '#6b5648', 4.6), h3 = house('#efe6d4', '#4e6a72', 3.8); for (const [x, z, r, g] of [[23.6, 27.4, -1.7, h1], [24.4, 19, -1.5, h2], [19.4, 11.8, -.8, h3], [30.4, 23, -1.6, h3], [28.6, 12.6, -1.1, h1], [1.6, 26.4, 1.2, h2], [16.4, 33.6, 3.6, h1], [23.8, 35.2, 3.8, h3], [32, 31, -1.8, h2]]) if (sightD(x, z) > 3.4) { add(g, x, z, r, 2.7); busy.push([x, z, 4.2]); }
  // 田の道具小屋、稲のかけ棒、六つの丸い飛び石
  add(house('#cdb58c', '#7a6a4a', 2.8, 2.4), -25, 9.4, .6, 2); busy.push([-25, 9.4, 3.4]);
  // 一本松。丘のてっぺんの東
  { const L = []; let y = 0, x = 0, z = 0; for (let i = 0; i < 6; i++) { const r = .46 - i * .055; L.push(part(cyl(r - .05, r, 1.35, 8), i % 2 ? '#7a5238' : '#6b472f', { p: [x, y + .6, z], r: [0, 0, (i % 2 ? .22 : -.26)] })); y += 1.2; x += i % 2 ? -.26 : .3; } for (const [a, b, c, s] of [[0, 7.7, 0, 2], [-1.9, 6.4, .6, 1.5], [2.1, 5.9, -.5, 1.6], [.5, 6.5, -1.7, 1.35], [-.5, 5.4, 1.8, 1.25]]) { L.push(part(dode(1), '#2f6a45', { p: [a, b, c], s: [s, s * .42, s] }), part(dode(.8), '#3b7d4f', { p: [a + .2, b + .32 * s, c], s: [s * .9, s * .4, s * .9] })); L.push(part(cyl(.07, .12, H(a, c) + .6, 5), '#6b472f', { p: [a * .5, b - .55, c * .5], r: [c * .55, 0, -a * .55] })); } add(merge(L, true), 14.6, -25.4, 0, .75); busy.push([14.6, -25.4, 3]); }
  // 町ざかいの石橋
  { const L = []; for (let i = -6; i <= 6; i++) { const y = 1.55 - (i * i) * .026; L.push(part(box(3, .42, 1.06), i % 2 ? '#a9a296' : '#9a9388', { p: [0, y - .14, i * .98], r: [i * .052, 0, 0] })); for (const s of [-1, 1]) L.push(part(box(.24, .5, 1.02), '#8d867b', { p: [s * 1.44, y + .32, i * .98], r: [i * .052, 0, 0] })); } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI; L.push(part(box(.5, .62, 1), i % 2 ? '#8d867b' : '#7f786e', { p: [s * 1.2, -.9 + Math.sin(a) * 1.9, Math.cos(a) * 3.9], r: [Math.PI / 2 - a, 0, 0] })); } for (const s of [-1, 1]) for (const q of [-1, 1]) L.push(part(box(.36, 1.3, .36), '#7f786e', { p: [s * 1.5, 1.2, q * 6.6] })); add(merge(L, true), -8, -64, 0, 0, .1); busy.push([-8, -64, 8]); }
  const water = new THREE.Mesh(new THREE.PlaneGeometry(170, 17, 60, 4).rotateX(-Math.PI / 2), paperize(new THREE.MeshLambertMaterial({ color: '#4f9fb0', emissive: '#12404a' }), false, true)); water.position.set(0, MIZU7, -64); scene.add(water);
  // 町ざかいの道しるべと、地蔵
  add(merge([part(box(.36, 1.5, .3), '#9a9388', { p: [0, .7, 0] }), part(box(.24, .9, .02), '#5b554c', { p: [0, .8, .16] }), part(box(.6, .16, .5), '#857f76', { p: [0, .06, 0] })], true), -1.6, -56.4, .5, .5);
  const jizo = merge([part(cyl(.2, .26, .62, 8), '#9a958b', { p: [0, .4, 0] }), part(new THREE.IcosahedronGeometry(.2, 1), '#a7a298', { p: [0, .86, 0] }), part(cyl(.23, .26, .16, 8), '#c23b2a', { p: [0, .62, 0] }), part(box(.62, .14, .5), '#857f76', { p: [0, .06, 0] })], true); for (let i = 0; i < 3; i++) add(jizo, -19.2 + i * .1, -52 + i * .95, 1.4, .3);
  // 草木。点と点を見通す線の上には、植えない
  const ok = (x, z, m) => busy.every(b => H(x - b[0], z - b[1]) > b[2] + m), clear = (x, z, r) => colliders.every(c => H(c.x - x, c.z - z) > r); for (let i = 0, n = 0; i < 14000 && n < 330; i++) { const x = (R() - .5) * 124, z = (R() - .5) * 160, o = kuraOuter(x, z); if (o < 1 || o > 30 || sightD(x, z) < 3.8 || pathD7(x, z) < 3.4 || inTa(x, z) || Math.abs(z + 64) < 8 || !ok(x, z, .4) || !clear(x, z, 2.3)) continue; const s = .8 + R() * .6, q = R(); if (HARAU.f?.(x, z)) { R(); continue; } sp[q < .34 ? 'pine' : q < .9 ? 'buna' : 'sakura'].push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: .42 * s }); n++; }
  for (let i = 0, n = 0; i < 900 && n < 34; i++) { const x = (R() - .5) * 60, z = (R() - .5) * 128, o = kuraOuter(x, z); if (o < -.4 || o > 8 || H(x - HIROBA.x, z - HIROBA.z) < 13 || pathD7(x, z) < 2.8 || sightD(x, z) < 1.8 || inTa(x, z) || !ok(x, z, .3) || !clear(x, z, 1.8)) continue; const s = .5 + R() * .7; sp.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s * .9 }); n++; }
  for (let i = 0; i < 3000; i++) { const x = (R() - .5) * 84, z = (R() - .5) * 140, o = kuraOuter(x, z); if (inTa(x, z)) { if (pathD7(x, z) > 2.4 && Math.abs((x / 7.4 + 20) % 1 - .5) < .42 && Math.abs((z / 4.8 + 20) % 1 - .5) < .38) sp.ine.push({ x, z, s: 1 + R() * .5, y: R() * 6 }); continue; } if (o > 9 || pathD7(x, z) < 1.9 || !ok(x, z, -1.4) || H(x, z - 51) < 9 || H(x - HIROBA.x, z - HIROBA.z) < 8 || Math.abs(z + 64) < 6) continue; sp[R() < .22 ? 'flower' : 'tuft'].push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { pine: flora.conifer(), buna: flora.round('#5f9f45', '#7ab354', '#4d8a3c'), sakura: flora.round('#6fae52', '#8cc063', '#5b9646'), rock: flora.rock(), tuft: flora.tuft(), flower: flora.flower(), ine: merge([0, 1, 2, 3, 4].map(i => part(new THREE.ConeGeometry(.045, .7, 3), i % 2 ? '#b6d95e' : '#93c24a', { p: [Math.cos(i * 1.3) * .16, .28, Math.sin(i * 1.3) * .16], r: [Math.sin(i * 1.3) * .22, 0, -Math.cos(i * 1.3) * .22] })), true) }, sp, mat, ['tuft', 'flower', 'ine']); return { update() { } };
}
AREAS.kura = { height: kuraHeight, color, build, still: true, wet: (x, z) => kuraHeight(x, z) < MIZU7 };
