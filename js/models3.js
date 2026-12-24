// 第三章の敵・人物・杭
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, toon, ink, solid, sph, box, tor, PEOPLE } from './models.js';
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
Object.assign(PEOPLE, {
  kaname: { hair: '#4a4f58', top: '#f1eee4', robe: '#2f4f7a', belt: '#d5301f', legs: '#2a3f5e', vest: '#2f4f7a', scale: 1.08, brow: .2, bun: 1 },
  yone: { hair: '#c9c3b4', top: '#8a6b4a', robe: '#7a5d40', belt: '#5a7a4a', legs: '#5b4632', old: 1, stoop: 1, hat: '#d9bf84', scale: .92 },
  koma: { hair: '#2f2620', top: '#4f8fb0', legs: '#6a4b3a', band: '#d5301f', scale: .72 },
});
// クイツキ: 杭に顔がついた敵
export function makeKui() {
  const g = new THREE.Group(), body = mk([part(box(.72, 1.35, .72), '#e9dcba', { p: [0, .85, 0] }), part(box(.76, .36, .76), '#d5301f', { p: [0, 1.38, 0] }), part(cone(.5, .5, 4), '#b89a68', { p: [0, .06, 0], r: [Math.PI, .785, 0] }), part(box(.5, .16, .06), '#3a2a1c', { p: [0, .66, .37] }), ...[-.17, -.06, .06, .17].map(x => part(cone(.05, .12, 4), '#fffdf4', { p: [x, .7, .4], r: [Math.PI, 0, 0] })), ...[-1, 1].map(s => part(box(.13, .2, .05), '#1d1a16', { p: [s * .17, 1.0, .37], r: [0, 0, s * .25] })), ...[-1, 1].map(s => part(box(.5, .14, .14), '#b89a68', { p: [s * .55, .8, .05], r: [0, 0, s * .5] }))]);
  g.add(body); return { group: g, body, core: coreOf(g, .2, 1.95), r: .55 };
}
// ナワバリ: 縄を張って囲もうとする四つ脚
export function makeNawa() {
  const g = new THREE.Group(), body = mk([part(sph(.5), '#d9bf84', { p: [0, 1.15, 0], s: [1.1, .85, 1.1] }), part(tor(.52, .09), '#b08d50', { p: [0, 1.05, 0], r: [1.57, 0, 0] }), part(tor(.46, .08), '#c7a567', { p: [0, 1.3, 0], r: [1.57, 0, 0] }), part(tor(.3, .08), '#b08d50', { p: [0, 1.52, 0], r: [1.57, 0, 0] }),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([x, z]) => [part(box(.12, 1.25, .12), '#e9dcba', { p: [x * .68, .55, z * .68], r: [z * -.22, 0, x * .22] }), part(box(.14, .24, .14), '#d5301f', { p: [x * .57, 1.08, z * .57], r: [z * -.22, 0, x * .22] })]), ...[-1, 1].map(s => part(sph(.085, 8, 8), '#1d1a16', { p: [s * .2, 1.2, .5], s: [.8, 1.4, .6] }))]);
  g.add(body); return { group: g, body, core: coreOf(g, .2, 2.1), r: .75 };
}
// ヨスミ: 四隅の杭に守られた、動かない主
export function makeYosumi() {
  const g = new THREE.Group(), pale = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon.gradientMap }), w = '#ffffff';
  const body = mk([part(box(3.7, 3.3, 3.7), w, { p: [0, 2.15, 0] }), part(box(2.5, .9, 2.5), w, { p: [0, 4.2, 0] }), part(box(4.3, .55, 4.3), '#d8dfe8', { p: [0, .4, 0] })], [0, 0, 0], pale); body.add(new THREE.Mesh(body.geometry, ink)); g.add(body);
  g.add(mk([...[-1, 1].map(s => part(box(.5, .72, .1), '#101c2a', { p: [s * .85, 2.6, 1.88] })), ...[-1, 1].map(s => part(box(.16, .2, .04), w, { p: [s * .85 + .1, 2.78, 1.95] })), part(box(1.1, .14, .1), '#101c2a', { p: [0, 1.75, 1.88] }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(box(.3, 1.2, .3), '#d5301f', { p: [x * 1.75, 4.3, z * 1.75] })),
    ...[1.05, 3.3].flatMap(y => [...[-1, 1].map(s => part(box(3.95, .2, .2), '#d9bf84', { p: [0, y, s * 1.9] })), ...[-1, 1].map(s => part(box(.2, .2, 3.95), '#d9bf84', { p: [s * 1.9, y, 0] }))]), ...[-1, 1].map(s => part(box(.8, 1.9, 1.0), '#8fa3bd', { p: [s * 2.4, 1.7, .2] }))]));
  const A = new THREE.Color('#5f8fc4'), B = new THREE.Color('#c08a55'); return { group: g, body, core: coreOf(g, .5, 5.6), r: 2.2, tint: k => pale.color.copy(A).lerp(B, k) };
}
// 要の杭。木は抜き、石は残す
export function makePost(kind) {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(b); g.body = b;
  if (kind === 'wood') b.add(solid([part(box(.42, 2, .42), '#8a6a48', { p: [0, .9, 0] }), part(box(.45, .4, .45), '#d5301f', { p: [0, 1.75, 0] }), part(box(.24, .34, .03), '#3a2a1c', { p: [0, 1.15, .215] }), part(box(.46, .1, .46), '#4a4a4a', { p: [0, .5, 0] })], [0, 0, 0]));
  else b.add(solid([part(box(.5, .72, .5), '#8f8b82', { p: [0, .3, 0] }), part(box(.42, .1, .42), '#a5a198', { p: [0, .7, 0] }), part(box(.28, .04, .05), '#5e5b54', { p: [0, .765, 0] }), part(box(.05, .04, .28), '#5e5b54', { p: [0, .765, 0] }), part(sph(.14, 6, 5), '#6f8f4a', { p: [.24, .2, .18], s: [1, .6, 1] })], [0, 0, 0]));
  const halo = new THREE.Mesh(new THREE.RingGeometry(.75, .95, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .85, depthWrite: false, side: THREE.DoubleSide })); halo.position.y = .1; g.add(halo); g.halo = halo; return g;
}
export function makeBrand() { const g = new THREE.Group(); g.add(solid([part(box(.34, 1.5, .34), '#7a5c3e', { p: [0, .7, 0], r: [0, .3, .06] }), part(box(.24, .5, .04), '#f0e2c0', { p: [.02, 1.0, .18], r: [0, .3, .06] })], [0, 0, 0])); return g; }
// 抜いた杭の木で架けた小さな橋
export function makeFoot(half) {
  const L = half + .9, Y = u => .12 + .75 * (1 - u * u), P = [], g = new THREE.Group();
  for (let i = 0; i < 20; i++) { const u = (i + .5) / 10 - 1, sl = Math.atan2(-1.5 * u, L); P.push(part(box(2.7, .13, 2 * L / 20 * .92), ['#8a6a48', '#a27c54', '#75583b'][i % 3], { p: [0, Y(u) - .07, u * L], r: [-sl, 0, 0] })); }
  for (const s of [-1, 1]) for (let i = 0; i <= 5; i++) { const u = i / 2.5 - 1; P.push(part(box(.17, 1.0, .17), '#8a6a48', { p: [s * 1.36, Y(u) + .4, u * L] }), part(box(.19, .2, .19), '#d5301f', { p: [s * 1.36, Y(u) + .85, u * L] })); if (i < 5) { const v = u + .4, d = Y(v) - Y(u); P.push(part(box(.09, .09, Math.hypot(.4 * L, d)), '#a27c54', { p: [s * 1.36, (Y(u) + Y(v)) / 2 + .62, (u + .2) * L], r: [-Math.atan2(d, .4 * L), 0, 0] })); } }
  g.add(solid(P, [0, 0, 0])); return g;
}
// 境の決め方ごとに、広場に置くもの
export function makePromise(kind) {
  const g = new THREE.Group(), st = '#a59d8f', s2 = '#c4bcad', wd = '#a27c54', w2 = '#75583b';
  if (kind === 'haba') g.add(solid([part(box(2.2, .3, 1.5), st, { p: [0, .12, 0] }), part(box(1.5, 1.6, .5), s2, { p: [0, 1.0, 0] }), part(box(.42, .46, .06), '#d5301f', { p: [0, 1.0, .26] }), ...[-.15, -.05, .05, .15].map((x, i) => part(box(.07, [.3, .38, .36, .26][i], .06), '#d5301f', { p: [x, 1.38, .26] })), part(box(.26, .08, .06), '#d5301f', { p: [.3, 1.06, .26], r: [0, 0, .7] })], [0, 0, 0]));   // 手形を刻んだ石
  if (kind === 'hiroba') g.add(solid([...[-1, 1].flatMap(s => [part(box(2.1, .13, .55), wd, { p: [0, .5, s * 1.5] }), ...[-.8, .8].map(x => part(box(.14, .5, .45), w2, { p: [x, .24, s * 1.5] }))]), part(cyl(.75, .8, .4, 12), st, { p: [0, .18, 0] }), ...[0, 1, 2, 3, 4, 5].map(i => part(sph(.17, 7, 6), ['#f3d8e2', '#f0b43c', '#fff3d6'][i % 3], { p: [Math.cos(i * 1.05) * .42, .58, Math.sin(i * 1.05) * .42] })), part(sph(.45, 8, 6), '#7fae48', { p: [0, .42, 0], s: [1.2, .5, 1.2] })], [0, 0, 0]));   // 向かい合う椅子と花
  if (kind === 'tachiai') g.add(solid([part(box(3.2, .12, 1.0), wd, { p: [0, .74, 0] }), ...[[-1.4, -.35], [1.4, -.35], [-1.4, .35], [1.4, .35]].map(([x, z]) => part(box(.12, .72, .12), w2, { p: [x, .36, z] })), ...[-1, 1].map(s => part(box(2.8, .1, .36), w2, { p: [0, .42, s * 1.0] })), ...[-1, 1].flatMap(s => [-1.2, 1.2].map(x => part(box(.1, .4, .3), w2, { p: [x, .2, s * 1.0] }))), ...[-1.1, -.35, .4, 1.15].map((x, i) => part(cone(.17, .26, 3), '#fffdf4', { p: [x, .93, i % 2 ? .2 : -.18] })), part(cyl(.16, .12, .2), '#8a5a3b', { p: [0, .9, 0] })], [0, 0, 0]));   // 長い昼飯の卓
  return g;
}
