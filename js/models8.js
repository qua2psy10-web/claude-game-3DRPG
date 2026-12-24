// 第三部 第一章の人物・敵・山の主・小物
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid, sph, cyl, box, cone, tor, makePole, PEOPLE } from './models.js';
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
Object.assign(PEOPLE, {
  tsugumi: { hair: '#6a4a34', top: '#efe3c6', vest: '#8a5a34', legs: '#56604a', scarf: '#3f8f8a', band: '#f3ead0', bun: 1, scale: .95, brow: -.05 },
  muro: { hair: '#8d8a84', top: '#5c5348', cloak: '#6d5c45', legs: '#3f3a33', brow: .32, skin: '#d2a37c', scale: 1.1, belt: '#b0452f' },
  kinu: { hair: '#efece4', top: '#7c6a94', robe: '#8f7da8', belt: '#e6c66a', legs: '#5b4d6e', old: 1, bun: 1, stoop: 1, cane: 1, scale: .86 },
  hagi: { hair: '#4a3a2c', top: '#6f8a58', legs: '#6b5a44', hat: '#dcc48a', apron: '#cfc2a2', skin: '#d39f74', scale: 1.04, brow: .04 },
  tobi: { hair: '#3a2c24', top: '#d8663a', legs: '#4c6478', band: '#fbf4e2', scale: .7 },
});
// 案内の杖。鈴がひとつ下がっている
export const makeStaff = () => { const g = new THREE.Group(); g.add(mk([part(cyl(.045, .055, 2.1, 7), '#9a6d42', { p: [0, 1.05, 0] }), part(sph(.09, 8, 6), '#7d5532', { p: [0, 2.12, 0], s: [1.2, .9, 1] }), part(tor(.1, .02), '#d5472a', { p: [0, 1.82, 0], r: [1.57, 0, 0] }), part(sph(.075, 8, 8), '#e0b64a', { p: [.13, 1.7, 0] }), part(box(.1, .3, .015), '#fdfaf0', { p: [-.1, 1.66, .03], r: [0, 0, -.15] })])); return g; };
// 布で巻かれたポル。目だけ出ている
export function makeWrapped() {
  const g = new THREE.Group(); g.add(makePole());
  const L = [part(cyl(.1, .08, 1.7, 9), '#e6d7b4', { p: [0, 1.2, 0] }), part(sph(.178, 14, 10), '#efe2c2', { p: [0, 2.2, 0], s: [1.04, .62, 1.04] }), part(sph(.17, 14, 8), '#e6d7b4', { p: [0, 2.44, -.01], s: [1.04, .62, 1.04] }), part(cone(.09, .2, 6), '#e6d7b4', { p: [.12, 2.5, -.12], r: [-.5, 0, -.9] })];
  for (let i = 0; i < 6; i++) L.push(part(tor(.1 - i * .002, .018), i % 2 ? '#c9b283' : '#d6c296', { p: [0, .5 + i * .28, 0], r: [1.45, i % 2 ? .25 : -.25, 0] })); L.push(part(tor(.105, .022), '#b0452f', { p: [0, 1.9, 0], r: [1.57, 0, 0] }));
  g.add(mk(L)); return g;
}
// コダマ: 岩にこもった音。声の輪を広げてくる
export function makeKodama() {
  const g = new THREE.Group(), L = [part(new THREE.DodecahedronGeometry(.52), '#8f8b82', { p: [0, .5, 0], s: [1.05, .95, .95] }), part(new THREE.DodecahedronGeometry(.3), '#a8a398', { p: [-.1, 1.02, -.05] }), part(cone(.42, .55, 14), '#d9c9a4', { p: [0, .72, .5], r: [-1.57, 0, 0] }), part(cyl(.36, .36, .03, 14), '#3a2f2a', { p: [0, .72, .775], r: [1.57, 0, 0] }), ...[-1, 1].map(s => part(sph(.07, 8, 8), '#1d1a16', { p: [s * .2, 1.12, .26], s: [1, 1.3, .6] })), ...[0, 1, 2].map(i => part(sph(.13, 7, 5), '#7f9a62', { p: [Math.cos(i * 2.2) * .4, .8, Math.sin(i * 2.2) * .4 - .15], s: [1, .5, 1] }))];
  const body = mk(L); g.add(body); return { group: g, body, core: coreOf(g, .19, 1.62), r: .6 };
}
// ネコロガシ: 斜面をころがってくる切り株
export function makeNeko() {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.y = .55; g.add(body);
  body.add(mk([part(cyl(.55, .55, 1.5, 12), '#8a5f42', { r: [0, 0, 1.57] }), ...[-1, 1].flatMap(s => [part(cyl(.5, .5, .04, 12), '#e6cfa0', { p: [s * .76, 0, 0], r: [0, 0, 1.57] }), part(tor(.32, .025), '#b58f5e', { p: [s * .785, 0, 0], r: [0, 1.57, 0] }), part(tor(.16, .02), '#b58f5e', { p: [s * .785, 0, 0], r: [0, 1.57, 0] })]), ...[0, 1, 2, 3, 4].map(i => part(cone(.12, .5, 5), '#6f4a33', { p: [(i - 2) * .3, Math.sin(i * 2.3) * .55, Math.cos(i * 2.3) * .55], r: [Math.cos(i * 2.3) > 0 ? 1.2 : -1.2, 0, 0] })), ...[-1, 1].map(s => part(sph(.12, 10, 8), '#fbf5e2', { p: [s * .26, .22, .46] })), ...[-1, 1].map(s => part(sph(.06, 8, 8), '#1d1a16', { p: [s * .25, .23, .57] })), part(box(.44, .05, .06), '#4a3226', { p: [0, -.08, .54] })]));
  return { group: g, body, core: coreOf(g, .19, 1.55), r: .72 };
}
// ソラミミ: 大きな耳の、杉林の主
export function makeSora() {
  const g = new THREE.Group(), body = new THREE.Group(), ears = []; g.add(body); const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(t, .75)) * 1.18 * (1 - t * .2) + (i ? 0 : .55), t * 2.9)); } pts[12].x = 0;
  const L = [part(new THREE.LatheGeometry(pts, 20), '#e9e2d0'), part(sph(.86, 16, 12), '#fbf6e8', { p: [0, 1.15, .42], s: [1, 1.15, .85] })];
  for (let r = 0; r < 3; r++) for (let i = -2; i <= 2; i++) L.push(part(cone(.1, .24, 4), '#b79c74', { p: [i * .27 + (r % 2) * .13, .8 + r * .34, 1.12 - Math.abs(i) * .1], r: [Math.PI, 0, 0] }));
  for (const s of [-1, 1]) L.push(part(sph(.34, 14, 10), '#cbb48a', { p: [s * .36, 2.08, .72], s: [1, 1, .5] }), part(tor(.17, .03, 3.14), '#2a2620', { p: [s * .36, 2.06, .9], r: [0, 0, Math.PI] }), part(sph(.62, 12, 9), '#c3ab80', { p: [s * 1.05, 1.25, -.05], s: [.4, 1.25, .8], r: [0, 0, s * .18] }), part(cone(.12, .3, 5), '#d08a3a', { p: [s * .36, .1, .55], r: [1.3, 0, 0] }));
  L.push(part(cone(.13, .34, 6), '#d08a3a', { p: [0, 1.86, .98], r: [2.2, 0, 0] })); body.add(mk(L));
  for (const s of [-1, 1]) {   // ラッパのような耳
    const e = new THREE.Group(), prof = [[.1, 0], [.16, .5], [.28, .95], [.52, 1.35], [.92, 1.62], [.98, 1.6], [.55, 1.28], [.26, .8], [.06, .4]].map(p => new THREE.Vector2(...p)); e.position.set(s * .5, 2.5, -.05); e.rotation.set(.55, 0, s * -.72);
    e.add(mk([part(new THREE.LatheGeometry(prof, 18), '#d9c396'), ...[...Array(9)].map((_, i) => part(box(.035, .5, .05), '#b0905c', { p: [Math.cos(i * .698) * .66, 1.4, Math.sin(i * .698) * .66], r: [Math.sin(i * .698) * .95, 0, Math.cos(i * .698) * -.95] })), part(sph(.24, 10, 8), '#e0704a', { p: [0, .95, 0], s: [1, .4, 1] })])); body.add(e); ears.push(e);
  }
  return { group: g, body, ears, core: coreOf(g, .4, 4.55), r: 1.5 };
}
// 地面に沿った割れ目。w: 幅
export function makeCrack(pts, height) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(190), v = [], lip = [], ix = [];
  c.forEach((p, i) => { const q = c[Math.min(i + 1, c.length - 1)], o = c[Math.max(i - 1, 0)], a = Math.atan2(q.x - o.x, q.z - o.z), t = i / (c.length - 1), end = Math.min(1, t * 9, (1 - t) * 9); let j = Math.sin(i * 1.9) * .16 + Math.sin(i * .83) * .2, w = (.13 + .09 * Math.sin(i * 1.3) + .1) * end + .01; const thin = p.x < 9 ? .55 : 1; j *= thin; w *= thin; const cx = p.x + Math.cos(a) * j, cz = p.z - Math.sin(a) * j;
    for (const s of [-1, 1]) { const x = cx + Math.cos(a) * w * s, z = cz - Math.sin(a) * w * s; v.push(x, height(x, z) + .1, z); const X = cx + Math.cos(a) * (w + .13 + .1 * Math.sin(i * 2.7)) * s, Y = cz - Math.sin(a) * (w + .13 + .1 * Math.sin(i * 2.7)) * s; lip.push(X, height(X, Y) + .075, Y); } if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const mesh = (arr, color, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: o, polygonOffsetUnits: o })); m.renderOrder = 2; return m; };
  const g = new THREE.Group(); g.add(mesh(lip, '#8d6d4f', -2), mesh(v, '#2b1f1a', -4)); g.line = c; return g;
}
export const makeTwig = (c = '#d5472a') => solid([part(cyl(.03, .045, .85, 5), '#7d5a3d', { p: [0, .4, 0], r: [.05, 0, .06] }), part(cyl(.02, .025, .3, 4), '#7d5a3d', { p: [.09, .62, 0], r: [0, 0, -.8] }), part(box(.16, .1, .02), c, { p: [-.07, .72, 0] })], [0, 0, 0]);
export const makeNaru = () => { const g = new THREE.Group(); g.add(solid([...[-1, 1].map(s => part(cyl(.05, .07, 1.5, 6), '#7d5a3d', { p: [s * 1.5, .7, 0] })), part(cyl(.018, .018, 3, 5), '#e3cf9a', { p: [0, 1.28, 0], r: [0, 0, 1.57] }), ...[-.9, 0, .9].flatMap(x => [part(box(.42, .5, .05), '#c79c5f', { p: [x, .98, 0] }), ...[-1, 1].map(s => part(cyl(.035, .035, .36, 5), '#8f6640', { p: [x + s * .1, .92, .06] }))])], [0, 0, 0])); return g; };
export const makeTag = () => solid([part(cyl(.05, .06, 1.7, 6), '#7d5a3d', { p: [0, .8, 0] }), part(box(.9, .5, .07), '#e2cfa4', { p: [0, 1.45, .03] }), part(box(.98, .08, .12), '#8f6640', { p: [0, 1.74, .03] }), ...[-.26, 0, .26].map(x => part(box(.13, .3, .03), '#b0452f', { p: [x, 1.42, .085] }))], [0, 0, 0]);
// こだまの岩。沢の音をまねる、口のあいた岩
export const makeEchoRock = () => solid([part(new THREE.DodecahedronGeometry(1.05), '#8d8a84', { p: [0, .7, 0], s: [1.05, 1, .9] }), part(new THREE.DodecahedronGeometry(.6), '#a5a198', { p: [.55, 1.45, -.1] }), part(cyl(.4, .26, .4, 10), '#3b332e', { p: [0, .8, .82], r: [1.57, 0, 0] }), part(tor(.42, .09), '#b8b2a4', { p: [0, .8, 1.0] })], [0, 0, 0]);
