// 第三部 第二章の敵・沢の主・縄と竹
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid, sph, cyl, box, cone, tor, toon } from './models.js';
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true }), coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
// 竹と布。見通しの目印
export const makeHata = c => { const g = new THREE.Group(), L = [part(cyl(.045, .065, 3.2, 7), '#8fa35a', { p: [0, 1.55, 0] }), part(box(.04, .85, 1), c, { p: [0, 2.6, .5] }), part(box(.05, .1, 1.04), '#fdfaf0', { p: [0, 3.04, .5] })]; for (let i = 0; i < 4; i++) L.push(part(tor(.06, .015), '#6f8245', { p: [0, .5 + i * .7, 0], r: [1.57, 0, 0] })); g.add(mk(L)); return g; };
// 地面に沿って張った縄
export function makeRope(pts, height, y = .95) {
  const L = [], v = []; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], n = Math.max(3, Math.round(Math.hypot(bx - ax, bz - az) / 1.2)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const t = k / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; v.push(new THREE.Vector3(x, height(x, z) + y, z)); } }
  L.push(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v), v.length * 3, .055, 5), '#c08a3e')); v.forEach((p, i) => { if (i % 2) L.push(part(box(.14, .3, .02), '#fdfaf0', { p: [p.x, p.y - .16, p.z], r: [0, i, .15] })); }); for (const [x, z] of pts) L.push(part(cyl(.05, .07, y + .35, 6), '#7d5a3d', { p: [x, height(x, z) + y / 2, z] }));
  const g = new THREE.Group(); g.add(mk(L)); return g;
}
// 切れ端の裏にあった、古い線。grow で端から現れる
export function makeOldLine(pts, height) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal').getPoints(150), v = [], ix = [];
  c.forEach((p, i) => { const q = c[Math.min(i + 1, c.length - 1)], o = c[Math.max(i - 1, 0)], a = Math.atan2(q.x - o.x, q.z - o.z), w = .2 + Math.sin(i * 1.7) * .05; for (const s of [-1, 1]) { const x = p.x + Math.cos(a) * w * s, z = p.z - Math.sin(a) * w * s; v.push(x, height(x, z) + .14, z); } if (i && i % 5) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#b0452f', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 2; m.grow = t => g.setDrawRange(0, Math.floor(ix.length / 6 * t) * 6); return m;
}
// ムロの縄。二十八の結び目。最後の三つだけ、間が広い
export const KNOTS = (() => { const l = [.35]; for (let i = 0; i < 27; i++) l.push(l[i] + (i < 24 ? .062 : i === 24 ? .16 : i === 25 ? .45 : 2)); return l; })();
export function makeNawa() {
  const g = new THREE.Group(), W = KNOTS[27] + .45, sag = x => 1.52 - Math.sin(x / W * Math.PI) * .13, pts = [...Array(21)].map((_, i) => new THREE.Vector3(i / 20 * W, sag(i / 20 * W), 0));
  const L = [part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .032, 6), '#b9924e'), ...[0, W].flatMap(x => [part(cyl(.055, .08, 1.9, 7), '#7d5a3d', { p: [x, .9, 0] }), part(tor(.075, .035), '#b9924e', { p: [x, 1.52, 0], r: [1.57, 0, 0] })])];
  KNOTS.forEach((x, i) => L.push(part(sph(i > 23 ? .085 : .05, 8, 6), i > 23 ? '#b0452f' : '#8d6a34', { p: [x, sag(x), 0], s: [.8, 1.15, 1.1] }))); g.add(mk(L)); g.width = W; return g;
}
// ニゴリ: 濁った水から湧く泥のかたまり
export function makeNigori() {
  const g = new THREE.Group(), pts = [[.98, 0], [.92, .1], [.6, .2], [.52, .5], [.58, .82], [.5, 1.1], [.28, 1.28], [0, 1.33]].map(p => new THREE.Vector2(...p)), L = [part(new THREE.LatheGeometry(pts, 18), '#93a08d'), part(tor(.86, .05), '#c5cdb6', { p: [0, .12, 0], r: [1.57, 0, 0] }), part(tor(.56, .035), '#6f7f70', { p: [0, .38, 0], r: [1.6, 0, 0] })];
  for (let i = 0; i < 7; i++) { const a = i * .9; L.push(part(sph(.09 + (i % 3) * .03, 7, 5), i % 2 ? '#7d776c' : '#a69a86', { p: [Math.cos(a) * .82, .1, Math.sin(a) * .82] })); }   // 流れてきた小石
  for (const s of [-1, 1]) L.push(part(sph(.12, 10, 8), '#fbf5e2', { p: [s * .21, .88, .49], s: [1, 1.25, .5] }), part(sph(.06, 8, 8), '#1d1a16', { p: [s * .2, .87, .55] }), part(sph(.13, 8, 6), '#93a08d', { p: [s * .72, .52, .12], s: [1.5, .7, .8], r: [0, 0, s * -.5] })); L.push(part(sph(.1, 10, 6), '#3f4a40', { p: [0, .62, .54], s: [1.1, .7, .4] }));
  L.push(part(sph(.34, 10, 6), '#5f8a4c', { p: [.1, 1.34, 0], s: [1.35, .16, .8], r: [0, .5, .12] }), part(cyl(.02, .02, .3, 5), '#47683a', { p: [.42, 1.42, -.18], r: [0, 0, -.8] }));   // 頭に落ち葉
  const body = mk(L); g.add(body); return { group: g, body, core: coreOf(g, .19, 1.85), r: .7 };
}
// ダマリ: 沢の源にすむ、音をのみこむ大きなサンショウウオ
export function makeDamari() {
  const g = new THREE.Group(), body = new THREE.Group(), jaw = new THREE.Group(), tail = [], C1 = '#5f4a3a', C2 = '#7a624c', C3 = '#3f3027'; g.add(body);
  const spots = (n, rx, rz, y, z0) => [...Array(n)].map((_, i) => part(sph(.12 + (i % 3) * .05, 7, 5), i % 2 ? C3 : '#8f765c', { p: [Math.sin(i * 2.4) * rx, y - Math.abs(Math.sin(i * 2.4)) * .22, z0 + Math.cos(i * 1.7) * rz], s: [1.2, .35, 1.2] }));
  body.add(mk([part(sph(1.05, 16, 12), C1, { p: [0, .72, -.9], s: [1.05, .72, 1.75] }), part(sph(.95, 14, 8), '#cdb592', { p: [0, .45, -.8], s: [.95, .5, 1.6] }), ...spots(12, .8, 1.3, 1.45, -.9), part(sph(1.18, 20, 10), '#a98d6a', { p: [0, .42, 1.15], s: [1.2, .3, .95] }), part(sph(1.02, 18, 8), '#b8504a', { p: [0, .68, 1.14], s: [1.24, .2, .98] }), part(sph(.5, 12, 8), '#d9807a', { p: [0, .84, 1.2], s: [1, .16, 1.2] }),
    ...[-1, 1].flatMap(s => [part(cyl(.2, .26, .8, 8), C1, { p: [s * 1.12, .34, .1], r: [0, 0, s * .9] }), part(sph(.3, 10, 6), C2, { p: [s * 1.45, .12, .22], s: [1, .4, 1.2] }), part(cyl(.2, .26, .8, 8), C1, { p: [s * 1.05, .34, -1.9], r: [0, 0, s * .9] }), part(sph(.3, 10, 6), C2, { p: [s * 1.38, .12, -1.8], s: [1, .4, 1.2] })])]));
  jaw.position.set(0, .78, .25); jaw.add(mk([part(sph(1.18, 18, 12), C1, { p: [0, .12, .92], s: [1.22, .48, .98] }), part(sph(1.02, 16, 8), '#c9605a', { p: [0, -.12, .95], s: [1.12, .14, .88] }), ...spots(9, .8, .6, .72, .8), ...[-1, 1].flatMap(s => [part(sph(.17, 10, 8), C2, { p: [s * .74, .55, 1.35] }), part(sph(.085, 8, 8), '#f3e6c4', { p: [s * .78, .6, 1.48] }), part(sph(.045, 8, 8), '#15110d', { p: [s * .79, .61, 1.55] }), part(sph(.05, 6, 6), C3, { p: [s * .22, .34, 2.02] })])])); body.add(jaw);
  let at = body, z = -2.5; for (let i = 0; i < 3; i++) { const t = new THREE.Group(), w = .72 - i * .2; t.position.set(0, i ? 0 : .68, i ? -.95 : z); t.add(mk([part(sph(w, 12, 8), i % 2 ? C2 : C1, { p: [0, 0, -.35], s: [.6, 1.05, 1.25] }), part(sph(w * 1.25, 12, 8), C3, { p: [0, w * .5, -.45], s: [.09, .95, .85] })])); at.add(t); tail.push(t); at = t; }
  return { group: g, body, jaw, tail, core: coreOf(g, .4, 2.75), r: 1.5 };
}
export const susuki = () => merge([...Array(7)].map((_, i) => { const a = i * 2.4, t = .16 + (i % 3) * .12; return part(cone(.05, 1.15 + (i % 3) * .25, 4), ['#cbb27c', '#b99c63', '#dccb9c'][i % 3], { p: [Math.cos(a) * .12, .5, Math.sin(a) * .12], r: [Math.sin(a) * t, a, -Math.cos(a) * t] }); }), true);
export { toon };
