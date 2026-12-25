// 第二部の土地。港町「潮目」と、潮で沈む干潟と、かもめ島
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, pathDist, makeGround, plant, flora, house, paperize, height } from './world.js';

export const BX = 14;                                     // 橋の中心線
export const DECK = { south: 21, a: -9, b: -12, north: -43, lo: 3, hi: 3.48, half: 1.6 };   // 町側 south→a、島側 b→north
export const PORT = {
  pier: { x: -38, z: 19 }, office: { x: 5, z: 31 }, bm1: { x: 4.5, z: 22 }, bm2: { x: 4, z: -47 },
  pts: { p1: { x: -14, z: 1, name: '貝がらの州' }, p2: { x: -32, z: -26, name: '沖の州' }, p3: { x: -9, z: -30, name: '島の岩場' } },
  arena: { x: -32, z: -12, r: 11.6 },
  rocks: [[-39, -6, .75], [-25.5, -7, .3], [-38.5, -18.5, .3], [-25, -17.5, .75]],   // 主との戦いで乗る岩。高いほど沈みにくい
  signs: { gauge: { x: 36.5, z: 33 }, tide: { x: 25, z: -42 }, steps: { x: -47, z: 24 }, chart: { x: -4, z: 38 } },
};
// 町を囲む土のうの堤(橋の西側と東側)。第二部 第二章
export const LEVEE = [[[-40, 33.5], [-36.5, 28], [-31, 21], [-22, 17.4], [-10, 17], [0, 17.8], [6.4, 18.4], [11.2, 20.4]], [[17.4, 21], [24, 20.4], [28.5, 23.5], [32, 29]]];
export const FOGC = { x: 0, z: -14, r: 10.4 };             // 霧の主と戦う所
export const line = (x, z) => { let m = 99, L = null; LEVEE.forEach((p, k) => { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < m) { m = d; L = { d, x: ax + dx * t, side: k }; } } }); return L; };
// 堤の内側か。west→east の折れ線より陸側
export const inner = (x, z) => { if (x < -40 || x > 32 || z > 47) return false; if (x > 11.2 && x < 17.4) return z > 20.4; for (const p of LEVEE) for (let i = 1; i < p.length; i++) if (x >= p[i - 1][0] && x <= p[i][0]) { const [ax, az] = p[i - 1], [bx, bz] = p[i]; return z > az + (bz - az) * (x - ax) / (bx - ax); } return false; };
export const LOWT = -1.95, HIGHT = .22, FLOOR = -1.25;     // 引き潮と満ち潮の水面、干潟の高さ
export const tide = { y: LOWT };
const { pts, arena, rocks } = PORT;
export const shore = x => 13.5 + 2.2 * Math.sin(x * .07 + 1) + (fbm(x * .1, 3) - .5) * 3;   // 町の岸の線
export const isle = (x, z) => Math.hypot((x - 8) / 1.35, z + 58) + (fbm(x * .09 + 4, z * .09) - .5) * 4;  // 島の中心からの遠さ
const river = z => 42 + 3 * Math.sin(z * .06);
const FLATS = [[5, 31, 1.75, 11, 17], [4, -47, 1.7, 4, 9], [-38, 22, 1.3, 4, 9], [-20, 34, 1.9, 9, 16], [BX, 24, 3, 2.6, 7.5], [BX, -42, 3.45, 2.8, 6.5], [-46, 26, 1.4, 3, 7], [4.5, 22, 1.1, 1.7, 4.6]];
export function portHeight(x, z) {
  // 海の底と干潟
  const deep = Math.max(smooth(47, 56, Math.abs(x + 4)), smooth(-34, -50, z) * smooth(16, 27, isle(x, z)));
  let h = lerp(FLOOR + (fbm(x * .13 + 7, z * .13) - .5) * .42 + noise(x * .9, z * .9) * .05, -4.5, deep);
  h = lerp(FLOOR + .1, h, smooth(arena.r, arena.r + 5, Math.hypot(x - arena.x, z - arena.z)));
  for (const k in pts) { const p = pts[k]; h = lerp(.62, h, smooth(2.6, 6.4, Math.hypot(x - p.x, z - p.z))); }
  for (const [rx, rz, ry] of rocks) h = lerp(ry, h, smooth(1.75, 2.7, Math.hypot(x - rx, z - rz)));
  // 町
  const s = z - shore(x); let land = 1.6 + smooth(18, 48, z) * 2.2 + (fbm(x * .06 + 30, z * .06) - .45) * 2.6 + smooth(.86, 1.25, Math.hypot(x / 62, (z - 2) / 66)) * smooth(30, 50, z) * 16;
  for (const [fx, fz, fh, a, b] of FLATS) if (fz > 0) land = lerp(fh, land, smooth(a, b, Math.hypot(x - fx, z - fz)));
  land = lerp(-1.75, land, smooth(3.4, 6.5, Math.abs(x - river(z))));
  h = lerp(h, land, smooth(-2.5, 5.5, s));
  // 島
  let is = 2 + smooth(17, 4, isle(x, z)) * 5.5 + (fbm(x * .1 + 50, z * .1) - .5) * 2.4;
  for (const [fx, fz, fh, a, b] of FLATS) if (fz < 0) is = lerp(fh, is, smooth(a, b, Math.hypot(x - fx, z - fz)));
  return lerp(is, h, smooth(15.5, 20.5, isle(x, z)));
}
export const PATHS = [[[-38, 18], [-30, 26], [-20, 30], [-6, 31], [5, 29], [BX, 25]], [[5, 29], [2.4, 24], [1, 16], [-4, 11]], [[5, 31], [16, 36], [30, 36]], [[-20, 30], [-16, 44]], [[BX, -41], [9, -45], [4, -46], [-3, -42]], [[4, -46], [12, -52], [23, -44]]];
const C = n => new THREE.Color(n), COL = { g: C('#7ea356'), g2: C('#a3bb63'), sand: C('#e2cf9e'), wet: C('#c2a97c'), wet2: C('#ad9a78'), rock: C('#7f7d7c'), rock2: C('#9b968d'), dirt: C('#d2b283'), deep: C('#2f6f80') };
function portColor(x, z, out) {
  const h = height(x, z), n = fbm(x * .12 + 5, z * .12 + 1), e = .6, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
  out.copy(COL.g).lerp(COL.g2, smooth(.3, .7, n)); out.lerp(COL.sand, 1 - smooth(1.1, 1.75, h + (n - .5) * .7)); out.lerp(COL.dirt, (1 - smooth(1, 1.8, pathDist(x, z, PATHS))) * smooth(.9, 1.5, h));
  out.lerp(n > .5 ? COL.wet : COL.wet2, 1 - smooth(-.75, .3, h)); out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.62, 1.05, sl)); if (rocks.some(r => Math.hypot(x - r[0], z - r[1]) < 2.4)) out.copy(n > .45 ? COL.rock : COL.rock2);
  out.lerp(COL.deep, smooth(-1.9, -3.2, h)); return out;
}
// いつも海の所(歩いては行けない)
export const outside = (x, z) => portHeight(x, z) < -1.72 || Math.abs(x) > 60 || z > 60 || z < -72;

function buildPort(scene) {
  makeGround(scene);
  // 海。広い板の、内側の網だけ細かい
  const N = 130, geo = new THREE.PlaneGeometry(170, 170, N, N).rotateX(-Math.PI / 2), pos = geo.attributes.position, aH = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); aH[i] = portHeight(x, z); if (Math.abs(x) > 84.9) { pos.setX(i, Math.sign(x) * 300); aH[i] = -9; } if (Math.abs(z) > 84.9) { pos.setZ(i, Math.sign(z) * 300); if (z < 0) aH[i] = -9; } }
  geo.setAttribute('aH', new THREE.BufferAttribute(aH, 1));
  const sea = new THREE.Mesh(geo, paperize(new THREE.MeshLambertMaterial({ color: '#3f9fb0', emissive: '#0f4650', transparent: true }), false, 'sea')); sea.frustumCulled = false; sea.renderOrder = 1; scene.add(sea);

  const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), ico = r => new THREE.IcosahedronGeometry(r, 1);
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  // 町の家。海に向けて、白い壁と青い屋根
  const hs = [house('#f1ede2', '#2f6d7c', 4.4), house('#efe6d4', '#b5563a', 4), house('#e8e6dc', '#3f5566', 4.8)], homes = [[-4, 36, 0, 0], [-13, 38, .1, 1], [-26, 38, -.2, 2], [-29.5, 30.5, .4, 0], [-12, 25, 2.9, 2], [-21, 24.5, 3.3, 1], [22, 41, -.2, 0], [29, 43, -.3, 1], [-6, 47, .2, 1], [8, 46, -.1, 2], [-20, 48, .1, 0], [27, 28, -1.2, 2]];
  for (const [x, z, y, k] of homes) add(hs[k], x, z, y + Math.PI, 2.8);
  const off = merge([part(box(5.6, 2.6, 4), '#e8dfc9', { p: [0, 1.4, 0] }), part(box(6.2, .3, 4.7), '#7f776a', { p: [0, .1, 0] }), part(new THREE.CylinderGeometry(.001, 3.5, 1.7, 4).rotateY(Math.PI / 4), '#23424e', { p: [0, 3.5, 0], s: [1.35, 1, 1] }), part(box(1.1, 1.8, .1), '#5b3f2a', { p: [0, 1.1, -2.04] }), part(box(2.6, .6, .1), '#f3ead0', { p: [0, 2.35, -2.08] }), part(box(2.1, .1, .04), '#d5301f', { p: [0, 2.35, -2.15] })], true); add(off, 5, 36, 0, 3);
  // 島の小屋と灯台
  add(hs[1], -3, -51, .5, 2.8); add(hs[0], 14, -55, -.4, 2.8); add(hs[2], 21, -50, -.8, 2.8);
  add(merge([part(cyl(1.15, 1.7, 6.4, 10), '#f6f2e6', { p: [0, 3.2, 0] }), part(cyl(1.42, 1.53, 1.2, 10), '#d5301f', { p: [0, 2.1, 0] }), part(cyl(1.25, 1.33, 1.1, 10), '#d5301f', { p: [0, 4.7, 0] }), part(cyl(1.5, 1.5, .25, 10), '#3b4650', { p: [0, 6.5, 0] }), part(cyl(.8, .8, 1.1, 8), '#ffe7a3', { p: [0, 7.1, 0] }), part(new THREE.ConeGeometry(1.2, .9, 10), '#3b4650', { p: [0, 8.1, 0] })], true), 5, -61, 0, 2);
  // 松
  const pine = merge([part(cyl(.13, .24, 1.7, 6), '#6d4f3a', { p: [.05, .8, 0], r: [0, 0, -.12] }), part(cyl(.1, .14, 1.4, 6), '#6d4f3a', { p: [.02, 2.1, 0], r: [0, 0, .28] }), part(ico(1.25), '#3f7350', { p: [.35, 2.4, .1], s: [1.1, .42, 1] }), part(ico(1.05), '#4a8059', { p: [-.4, 3.1, -.1], s: [1.1, .42, 1] }), part(ico(.7), '#578d62', { p: [-.05, 3.65, 0], s: [1.1, .5, 1] })], true);
  const R = rng(5150), sp = { pine: [], rock: [], tuft: [], flower: [] }, spots = []; const busy = [...homes.map(h => [h[0], h[1], 4]), [5, 36, 5], [-3, -51, 4], [14, -55, 4], [21, -50, 4], [5, -61, 3], [BX, 24, 5], [BX, -42, 4.5], [PORT.bm1.x, PORT.bm1.z, 3.5], [PORT.bm2.x, PORT.bm2.z, 4], [-20, 34, 5], ...Object.values(PORT.signs).map(s => [s.x, s.z, 2.4])];
  const open = (x, z, m) => pathDist(x, z, PATHS) > 1.5 + m && busy.every(b => Math.hypot(x - b[0], z - b[1]) > b[2] + m) && Math.abs(x - BX) > (z > -42 && z < 26 ? 3.4 : 0);
  for (let i = 0; i < 5000 && sp.pine.length < 130; i++) { const x = (R() - .5) * 140, z = (R() - .5) * 146, h = portHeight(x, z); if (h < 1.5 || !open(x, z, .5) || R() > (fbm(x * .08 + 9, z * .08) > .48 ? .9 : .2) || !spots.every(o => Math.hypot(o.x - x, o.z - z) > 2.8)) continue; const s = .8 + R() * .6; sp.pine.push({ x, z, s, y: R() * 6 }); spots.push({ x, z }); colliders.push({ x, z, r: .4 * s }); }
  for (let i = 0; i < 900 && sp.rock.length < 46; i++) { const x = (R() - .5) * 120, z = (R() - .5) * 130, h = portHeight(x, z); if (h < -1.6 || h > 2.2 || !open(x, z, .8) || Math.hypot(x - arena.x, z - arena.z) < 15 || Object.values(pts).some(p => Math.hypot(x - p.x, z - p.z) < 5) || (h < 0 && R() < .6)) continue; const s = .35 + R() * .7; sp.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s }); }
  { const wide = o => Math.hypot(o.x - FOGC.x, o.z - FOGC.z) > FOGC.r + 1.5; sp.rock = sp.rock.filter(wide); const near = new Set(sp.pine.filter(o => line(o.x, o.z).d < 3.4 || Math.hypot(o.x + 2, o.z - 22) < 4.5)); sp.pine = sp.pine.filter(o => !near.has(o)); const cut = [...near], keep = colliders.filter(o => wide(o) && !cut.some(p => p.x === o.x && p.z === o.z)); colliders.length = 0; colliders.push(...keep); }
  for (let i = 0; i < 2600; i++) { const x = (R() - .5) * 132, z = (R() - .5) * 142; if (portHeight(x, z) < 1.35 || !open(x, z, 0)) continue; (R() < .16 ? sp.flower : sp.tuft).push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { pine, rock: flora.rock(), tuft: flora.tuft(), flower: flora.flower() }, sp, mat, ['tuft', 'flower']);

  // 桟橋、舟、網干し
  const px = PORT.pier.x; add(merge([...[...Array(9)].map((_, i) => part(box(2.4, .14, .92), i % 2 ? '#a27c54' : '#8a6a48', { p: [0, 0, -i] })), ...[0, 4, 8].flatMap(i => [-1, 1].map(s => part(cyl(.12, .14, 4), '#6b4a31', { p: [s * 1.1, -1.7, -i] })))], true), px, 17.5, 0, 0, .95);
  const boat = merge([part(new THREE.CylinderGeometry(.9, .55, 4.4, 8, 1, false, 0, Math.PI), '#7a5636', { r: [Math.PI / 2, 0, Math.PI / 2], p: [0, .42, 0], s: [1, 1, .8] }), part(box(1.7, .12, 4.2), '#b98d5c', { p: [0, .38, 0] }), part(box(1.8, .16, .14), '#d5301f', { p: [0, .47, -1.9] }), part(cyl(.05, .07, 2.6, 6), '#6b4a31', { p: [0, 1.6, -.3] }), part(box(.06, 1.5, 1.3), '#f3ead0', { p: [0, 1.95, .4] })], true), boats = [add(boat, px + 2.4, 11, .1, 0, 0), add(boat, 37, 20, 1.2, 0, 0), add(boat, 28, -36, 2.2, 0, 0)];
  const rack = merge([...[-1.6, 1.6].flatMap(x => [part(cyl(.06, .07, 2), '#7a5636', { p: [x, 1, 0] })]), part(cyl(.05, .05, 3.6), '#8a6a48', { p: [0, 1.9, 0], r: [0, 0, 1.57] }), ...[...Array(7)].map((_, i) => part(box(.24, .62, .05), ['#c4d2d6', '#d8b98f', '#aebfc6'][i % 3], { p: [-1.3 + i * .43, 1.5, 0], r: [0, 0, .1 * (i % 2 ? 1 : -1)] }))], true); add(rack, -16, 20.5, .2, 0); add(rack, -24, 19.5, -.1, 0); add(rack, -6, -43.5, .6, 0); colliders.push({ x: -16, z: 20.5, r: 1.2 }, { x: -24, z: 19.5, r: 1.2 });
  // 抜かれた旗
  const flag = merge([part(cyl(.03, .03, 1.6, 5), '#e9e0c8', { p: [0, .06, 0], r: [1.5, 0, 0] }), part(box(.5, .03, .36), '#d5301f', { p: [.27, .08, .6] })], true); for (const [x, z, y] of [[-6, 7, .4], [4, 1, 2], [-19, 6, 4], [-22, -4, 1], [2, -14, 3], [-14, -18, 5.2], [20, -3, .9]]) add(flag, x, z, y);
  for (const [rx, rz, ry] of rocks) { const m = add(merge([...Array(9)].map((_, i) => part(new THREE.DodecahedronGeometry(.34 + (i % 3) * .1), i % 2 ? '#6f6d6c' : '#8a867e', { p: [Math.cos(i * .7) * 2.05, -.42 - (i % 2) * .16, Math.sin(i * .7) * 2.05], s: [1.2, .8, 1.1], r: [i, i * 2, 0] })), true), rx, rz, 0, 0, ry); m.castShadow = false; }
  // 水の印
  const staff = (c) => merge([part(box(.36, 4.4, .14), '#fbf8ee', { p: [0, 1, 0] }), ...[...Array(11)].map((_, i) => part(box(i % 5 ? .2 : .34, .1, .16), c, { p: [i % 5 ? -.07 : 0, -.9 + i * .4, 0] })), part(box(.16, 4.4, .16), '#6b4a31', { p: [0, 1, .15] })], true);
  add(staff('#1f5c78'), 40.7, 32, 2.05, .5, .1); add(staff('#a3372a'), 25.6, -40.4, 2.6, .5, -.4);
  add(merge([0, 1, 2, 3, 4].map(i => part(box(3.4, .5, .9), i % 2 ? '#a59d8f' : '#8f897d', { p: [0, .9 - i * .46, -i * .85] })), true), -47, 22.4, 0, 0, .35);
  add(merge([part(box(2.2, 1.3, .1), '#e9d9ae', { p: [0, 1.4, 0] }), part(box(2.4, .12, .16), '#6b4a31', { p: [0, 2.08, 0] }), part(box(.9, .5, .04), '#7fb0b8', { p: [.1, 1.4, -.06] }), part(box(.12, .12, .05), '#d5301f', { p: [.05, 1.42, -.09] }), ...[-1, 1].map(s => part(box(.12, 2.1, .12), '#6b4a31', { p: [s * 1.1, 1.05, 0] }))], true), -4, 40 - 3.2, 0, 0);
  // かもめ
  const gull = merge([part(ico(.22), '#fbf9f2', { s: [.7, .6, 1.5] }), part(box(1.0, .05, .3), '#fbf9f2', { p: [.55, .06, 0], r: [0, .2, .3] }), part(box(1.0, .05, .3), '#fbf9f2', { p: [-.55, .06, 0], r: [0, -.2, -.3] }), part(box(.3, .055, .2), '#4a525a', { p: [1.05, .24, -.08], r: [0, .3, .3] }), part(box(.3, .055, .2), '#4a525a', { p: [-1.05, .24, -.08], r: [0, -.3, -.3] })], true), gulls = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(gull, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(m); return m; });
  const afloat = [[px + 2.4, 11], [37, 20], [28, -36]];
  // 堤の内側には水を出さない(嵐の夜)
  const open0 = aH.slice(), shut = aH.slice(); for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); if (inner(x, z - .55) && aH[i] < 2.75) shut[i] = 99; }
  return { sea, guard(on) { geo.attributes.aH.array.set(on ? shut : open0); geo.attributes.aH.needsUpdate = true; }, update(t) {
    sea.position.y = tide.y; boats.forEach((b, i) => { const [x, z] = afloat[i], g = portHeight(x, z) + .1, y = Math.max(g, tide.y - .1); b.position.y = y + (y > g ? Math.sin(t * 1.4 + i) * .06 : 0); b.rotation.z = y > g ? Math.sin(t * 1.1 + i * 2) * .05 : .12; });
    gulls.forEach((g, i) => { const a = t * (.16 + i * .02) + i * 1.3, r = 17 + i * 5; g.position.set(BX - 8 + Math.cos(a) * r, 10.5 + i * 1.4 + Math.sin(t * .7 + i) * .7, -14 + Math.sin(a) * r); g.rotation.set(0, -a, .25); g.scale.y = 1 + Math.sin(t * 5 + i) * .3; });
  } };
}
AREAS.port = { height: portHeight, color: portColor, build: buildPort, still: true, wet: (x, z) => portHeight(x, z) < -1.72 };
