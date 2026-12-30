// 第六部 第三章の人と物: 荷はこびの人、支えの柱、くずれた土、くぐり穴、音の輪、ズリコ、コダマ、主オモシ
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid as solid0, sph, cyl, box, cone, tor, PEOPLE } from './models.js';
const solid = (l, p = [0, 0, 0]) => solid0(l, p), flat = (color, opacity = 1, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || !!o.transparent, opacity, depthWrite: opacity >= 1 && !o.transparent, side: THREE.DoubleSide, ...o });
const dode = r => new THREE.DodecahedronGeometry(r), coreMat = new THREE.MeshBasicMaterial({ vertexColors: true }), coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; }, IWA = ['#8a7f73', '#756b61', '#9a8d7c', '#6b6560', '#83776a'];
PEOPLE.hakobi = { hair: '#4a3a2c', top: '#b0894f', legs: '#54483a', hat: '#d9bf84', scarf: '#6c8f9c', skin: '#d9ab84', scale: 1.04 };
// 背負子。荷はこびの人の背中につける
export const makeShoiko = () => mk([...[-1, 1].map(s => part(box(.05, .95, .05), '#7a5636', { p: [s * .2, .95, -.26] })), ...[0, 1, 2].map(i => part(box(.46, .05, .05), '#8a6a48', { p: [0, .62 + i * .3, -.26] })), part(box(.44, .05, .26), '#8a6a48', { p: [0, .52, -.38] })]);
// 天井をささえる柱。y=0 が床
export function makeTate(h = 3.5) {
  const g = new THREE.Group(), a = solid([part(cyl(.17, .19, h, 10), '#a67a4e', { p: [0, h / 2, 0] }), part(box(.86, .16, .5), '#7a5636', { p: [0, h - .06, 0] }), part(box(.62, .12, .62), '#6b4a31', { p: [0, .06, 0] }), ...[.5, 1.4, 2.3].map((y, i) => part(tor(.185, .02).rotateX(Math.PI / 2), '#6b4a31', { p: [0, y, 0], r: [0, i, 0] }))]);
  g.add(a); g.hibi = solid([part(box(.05, .9, .05), '#2a2018', { p: [.13, 1.5, .13], r: [0, 0, .3] }), part(box(.05, .7, .05), '#2a2018', { p: [-.06, 1.9, .17], r: [0, 0, -.5] }), part(box(.4, .05, .08), '#e2c08a', { p: [0, 1.66, .15], r: [0, 0, .5] })]); g.hibi.visible = false; g.add(g.hibi); g.w = new THREE.Mesh(new THREE.RingGeometry(1.12, 1.2, 40).rotateX(-Math.PI / 2), flat('#ffd45e', .7)); g.w.position.y = .1; g.add(g.w); return g;
}
export const makeMaruta = () => solid([part(cyl(.13, .14, 2.5, 9), '#a67a4e', { r: [1.57, 0, 0] }), ...[-1.25, 1.25].map(z => part(cyl(.115, .115, .02, 9), '#e2c08a', { p: [0, 0, z], r: [1.57, 0, 0] }))]);
// 広い所をうめた、土と岩。s は中心からの距離で、a から b まで。+z が掘った奥のほう
export function makeKuzure(len = 9, w = 5) {
  const L = [], R = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); }; for (const e of [-1, 1]) for (let i = 0; i < 74; i++) { const x = (R(i, 1) - .5) * w * 2, y = R(i, 2) * 3.7, r = .42 + R(i, 3) * .62; L.push(part(dode(r), IWA[i % 5], { p: [x, y, e * (len / 2 - .4 - y * .36 - R(i, 4) * .7)], r: [i, i * 2.3, i * .7] })); } for (let i = 0; i < 20; i++) L.push(part(dode(1.5), '#5f574f', { p: [(R(i, 5) - .5) * w * 1.8, R(i, 6) * 3, (R(i, 7) - .5) * (len - 4.4)], r: [i, i, 0] }));
  for (const e of [-1, 1]) for (const [x, y, a] of [[-1.6, 1.1, .9], [1.3, .8, -.7], [.3, 2, 1.5]]) L.push(part(box(.2, 2.3, .24), '#8a6242', { p: [x, y, e * (len / 2 + .1 - y * .3)], r: [.4 * e, 0, a] })); return solid(L);
}
// 人がひとり通れる、くぐり穴のあいた壁。厚さは d。原点は、壁のまん中の床
export function makeKuguri(d = 3, r = .66, y = 1.12) {
  const g = new THREE.Group(), h = (x, k) => { const v = Math.sin(x * 12.7 + k * 31.1) * 4375.5; return v - Math.floor(v); }, T = IWA.map(c => new THREE.Color(c)), m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const men = () => { const q = new THREE.PlaneGeometry(5.4, 3.5, 24, 16).toNonIndexed(), p = q.attributes.position, P = [], C = [], cy = y - 1.7; for (let i = 0; i < p.count; i += 3) { const V = []; let naka = 0; for (let j = 0; j < 3; j++) { let a = p.getX(i + j), b = p.getY(i + j); const l = Math.hypot(a, b - cy), z = (h(Math.round(a * 4.4), Math.round(b * 4.6)) - .5) * .34 + .1; if (l < r + .02) naka++; if (l < r + .16) { const w = Math.atan2(b - cy, a), R = r * (1 + Math.sin(w * 5 + 1) * .05); a = Math.cos(w) * R; b = cy + Math.sin(w) * R; V.push([a, b, .05]); } else V.push([a, b, z]); } if (naka === 3) continue; const c = T[Math.floor(h(i, 3) * 4.99)]; for (const v of V) { P.push(...v); C.push(c.r, c.g, c.b); } } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.computeVertexNormals(); return o; };
  for (const e of [1, -1]) { const o = new THREE.Mesh(men(), m); o.position.set(0, 1.7, e * (d / 2 - .1)); o.rotation.y = e > 0 ? 0 : Math.PI; o.receiveShadow = true; g.add(o); } const t = new THREE.CylinderGeometry(r * 1.02, r * 1.02, d - .1, 18, 8, true).rotateX(Math.PI / 2).toNonIndexed(), p = t.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 1 + Math.sin(p.getX(i) * 9 + p.getY(i) * 7 + p.getZ(i) * 5) * .06, q = T[Math.floor(h(Math.floor(i / 3), 5) * 4.99)]; p.setXY(i, p.getX(i) * k, p.getY(i) * k); c.set([q.r * .8, q.g * .8, q.b * .8], i * 3); } t.setAttribute('color', new THREE.BufferAttribute(c, 3)); t.computeVertexNormals(); const o = new THREE.Mesh(t, m); o.position.y = y; g.add(o); return g;
}
// 穴のむこうから出てくる手。よごれて、まっ黒
export const makeTe = () => { const c = '#6b4d38', t = '#58402f'; return solid([part(cyl(.055, .07, .9, 8), '#d99a2c', { p: [0, 0, -.55], r: [1.57, 0, 0] }), part(sph(.085, 10, 8), c, { s: [1, .7, 1.15] }), part(cyl(.022, .025, .2, 7), t, { p: [-.02, .01, .16], r: [1.5, 0, 0] }), part(sph(.024, 7, 6), c, { p: [-.02, .02, .26] }), ...[-1, 1, 2].map(i => part(cyl(.022, .024, .1, 7), t, { p: [-.02 + i * .036, -.03, .09], r: [2.3, 0, 0] })), part(cyl(.022, .025, .11, 7), c, { p: [-.09, .02, .04], r: [1.3, 0, .8] })]); };
// 壁を伝わってくる音の輪。壁の面にそって、広がる
export function makeHibiki(n = 4) { const g = new THREE.Group(); g.rings = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40), flat('#ff7a52', .9, { fog: false, depthTest: false })); m.visible = false; m.t = 9; g.add(m); return m; }); g.hit = (s = 1) => { const m = g.rings.find(q => q.t >= 1) || g.rings[0]; m.t = 0; m.s = s; }; g.tick = dt => { for (const m of g.rings) { m.t += dt * 1.1; m.visible = m.t < 1; if (m.visible) { m.scale.setScalar(.15 + m.t * m.s); m.material.opacity = 1 - m.t; } } }; return g; }
// 床に張った、二本の赤い糸
export const makeIto = l => { const m = new THREE.Mesh(box(.022, .012, l), flat('#e8321c')); return m; };
// ぬけた所の石のお守り。二つに割って、合わせられる
export function makeOmamori() { const g = new THREE.Group(); g.a = solid([part(dode(.2), '#8f887d', { s: [.55, 1, .8] }), part(box(.02, .3, .24), '#c9bfae', { p: [.1, 0, 0] })]); g.b = solid([part(dode(.2), '#8f887d', { s: [.55, 1, .8] }), part(box(.02, .3, .24), '#c9bfae', { p: [-.1, 0, 0] })]); g.add(g.a, g.b); return g; }

// 岩くずの集まり。ひとつ打つと、ばらばらになる
export function makeZuriko() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const L = [[0, .42, 0, .4], [.36, .26, .12, .27], [-.36, .26, .1, .28], [.1, .24, -.36, .26], [-.12, .82, .04, .29], [.26, .72, -.06, .22], [-.3, .64, -.12, .2]], st = L.map(([x, y, z, r], i) => { const m = solid([part(dode(r), IWA[i % 5], { r: [i, i * 2, 0] }), ...(i === 4 ? [-1, 1].flatMap(s => [part(sph(.07, 8, 6), '#fffdf4', { p: [s * .12, .06, .25] }), part(sph(.038, 6, 6), '#1d1a16', { p: [s * .12, .06, .31] })]) : [])], [x, y, z]); m.p0 = [x, y, z]; body.add(m); return m; });
  return { group: g, body, st, core: coreOf(g, .22, .42), r: .58 };
}
// 音のこだま。すけた体の中を、輪が行き来する
export function makeKodama() {
  const g = new THREE.Group(), body = new THREE.Group(), m = flat('#bcd3d8', .34), w = flat('#ffb48e', .85); g.add(body); const a = new THREE.Mesh(sph(.5, 14, 10), m); a.position.y = 1.05; a.scale.set(1, 1.2, .8); body.add(a); const rings = [0, 1, 2].map(i => { const q = new THREE.Mesh(tor(.42, .028), w); q.position.y = 1.05; body.add(q); return q; }); const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(sph(.07, 8, 6), flat('#2a2620')); e.position.set(s * .16, 1.2, .38); body.add(e); return e; }), kuchi = new THREE.Mesh(tor(.1, .025), flat('#2a2620')); kuchi.position.set(0, .94, .42); body.add(kuchi);
  return { group: g, body, rings, eyes, kuchi, m, core: coreOf(g, .17, 1.95), r: .6 };
}
// 主オモシ。天井から下りてくる、大きな顔と、二つの石の手
export function makeOmoshi() {
  const g = new THREE.Group(), kao = new THREE.Group(), R = i => { const s = Math.sin(i * 91.7) * 4375.5; return s - Math.floor(s); }; g.add(kao);
  kao.add(solid([part(dode(1.9), '#756b61', { s: [1.35, .86, .8] }), ...Array.from({ length: 22 }, (_, i) => part(dode(.42 + R(i) * .4), IWA[i % 5], { p: [Math.cos(i * 1.7) * (1.5 + R(i + 9)), .5 + R(i + 3) * 1.5, -.5 + Math.sin(i * 1.7) * .7], r: [i, i, 0] })), part(dode(.34), '#9a8d7c', { p: [0, -.24, 1.42], s: [1.2, .8, .8] }), part(box(1.7, .16, .3), '#3a332c', { p: [0, -.92, 1.16] }), ...[-1, 1].map(s => part(box(.92, .2, .4), '#5f574f', { p: [s * .78, .5, 1.36], r: [0, 0, s * .12] })), ...Array.from({ length: 7 }, (_, i) => part(cone(.12, .5 + R(i) * .5, 6), '#8fa04a', { p: [(i - 3) * .44, 1.35 + R(i) * .2, .7] }))]));
  const mata = [-1, 1].map(s => { const e = new THREE.Group(), w = new THREE.Mesh(sph(.31, 14, 10), flat('#ffe2a0', 1, { fog: false })), k = new THREE.Mesh(sph(.13, 10, 8), flat('#1d1a16', 1, { fog: false })), l = new THREE.Mesh(sph(.345, 14, 8, 0, 6.3, 0, 1.6), new THREE.MeshLambertMaterial({ color: '#6b6158', side: THREE.DoubleSide })); k.position.z = .25; e.add(w, k, l); e.position.set(s * .76, .16, 1.24); e.scale.z = .8; kao.add(e); e.lid = l; e.hitomi = k; return e; });
  const te = [-1, 1].map(s => { const h = new THREE.Group(), L = [part(dode(.92), '#83776a', { p: [0, .5, 0], s: [1.15, .55, 1.05] }), ...[-2, -1, 0, 1].map(i => part(dode(.36), i % 2 ? '#756b61' : '#8a7f73', { p: [i * .5 + .25, .34, .98 - Math.abs(i + .5) * .1], s: [.8, .7, 1.35] })), part(dode(.36), '#756b61', { p: [s * -1.12, .36, .2], s: [1.2, .7, .8] }), part(dode(.6), '#6b6560', { p: [0, .9, -.62], s: [.9, 1, .9] })]; h.add(solid(L)); const c = mk([part(new THREE.OctahedronGeometry(.3), '#e8321c')], [0, 1.5, .1], coreMat); c.visible = false; h.add(c); h.core = c; const ude = solid(Array.from({ length: 5 }, (_, i) => part(dode(.5 - i * .03), IWA[i % 5], { p: [0, 1.4 + i * .62, -.8 - i * .1], r: [i, i, 0] }))); h.add(ude); g.add(h); return h; });
  g.visible = false; return { group: g, kao, mata, te };
}

// 横へ曲げてよけた所の、板がこい。両がわの壁と、屋根
export const itabei = w => merge([...[-1, 1].flatMap(s => Array.from({ length: 27 }, (_, i) => part(box(.07, 2.6 + (i % 3) * .04, .56), ['#8a6a48', '#7d5f40', '#95744f'][i % 3], { p: [s * (w - .16), 1.3, (i - 13) * .6] }))), ...Array.from({ length: 27 }, (_, i) => part(box(w * 2, .07, .56), ['#7a5c3e', '#6e5237'][i % 2], { p: [0, 2.66, (i - 13) * .6] })), ...[-6, -2, 2, 6].flatMap(z => [part(box(w * 2, .2, .22), '#6b4a31', { p: [0, 2.54, z] }), ...[-1, 1].map(s => part(box(.18, 2.6, .22), '#7a5636', { p: [s * (w - .28), 1.3, z] }))])], true);
