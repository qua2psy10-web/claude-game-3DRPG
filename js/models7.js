// 第二部 第三章の人物・敵・標石・海の底の小物
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid, sph, cyl, box, cone, tor, PEOPLE } from './models.js';
import { BLUE, RED, makeLabel } from './models6.js';
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true }), dode = r => new THREE.DodecahedronGeometry(r);
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
Object.assign(PEOPLE, {
  isana: { hair: '#e6e3da', top: '#dfe0d6', robe: '#7d8f96', belt: '#e8a23c', legs: '#4c565c', long: 1, old: 1, scarf: '#a3b7bd', scale: 1.04, brow: .06, skin: '#dcae86' },
  daiku: { hair: '#5a5248', top: '#8a6a48', legs: '#4a4038', apron: '#cdb98f', band: '#e8e2d0', scale: 1.1, brow: .2, skin: '#d9a67a' },
});
// ヒキズリ: 錨を投げ、刺さった錨へ自分の体を引き寄せる
const anchor = (k = 1) => [part(cyl(.07 * k, .08 * k, 1.25 * k, 7), '#5d6a72', { p: [0, .2 * k, 0] }), part(cyl(.05 * k, .05 * k, .7 * k, 6), '#7d6a4a', { p: [0, .62 * k, 0], r: [0, 0, 1.57] }), part(tor(.52 * k, .075 * k, 3.14), '#5d6a72', { p: [0, .1 * k, 0], r: [0, 0, 3.14] }), ...[-1, 1].map(s => part(cone(.17 * k, .32 * k, 5), '#8b979d', { p: [s * .55 * k, .14 * k, 0], r: [0, 0, s * -.35] })), part(tor(.13 * k, .035 * k), '#8b979d', { p: [0, .93 * k, 0] })];
export function makeHiki() {
  const g = new THREE.Group(), rope = '#b79c6a', r2 = '#9c8252', body = mk([...[0, 1, 2, 3].map(i => part(tor(.5 - i * .06, .15), i % 2 ? r2 : rope, { p: [Math.sin(i * 2) * .03, .2 + i * .25, 0], r: [1.57, 0, i] })), part(sph(.42, 14, 10), rope, { p: [0, .72, 0], s: [1, 1.15, 1] }), ...[-1, 1].flatMap(s => [part(sph(.13, 10, 8), '#f4f0df', { p: [s * .17, .92, .36] }), part(sph(.06, 8, 8), '#1d1a16', { p: [s * .17, .92, .47] })]), part(box(.3, .035, .04), '#5b4632', { p: [0, .68, .43] }), part(cyl(.05, .09, .5, 6), rope, { p: [0, 1.32, -.04], r: [-.4, 0, 0] })]);
  const hook = new THREE.Group(); hook.add(mk(anchor(1))); hook.position.set(.72, .3, .1);
  const line = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 1, 6).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshLambertMaterial({ color: rope })); line.position.set(0, .75, .3); line.visible = false;
  g.add(body, hook, line); return { group: g, body, hook, line, core: coreOf(g, .19, 1.85), r: .62 };
}
// 標石。両わきに町(青)と島(赤)の目盛り。k: 大きさ
export function makeHyoseki(k = 1) {
  const t = (s, y0, c) => [0, 1, 2, 3, 4].map(i => part(box(.05, .035, i % 2 ? .2 : .32), c, { p: [s * .275, y0 + i * .15, 0] })), g = new THREE.Group();
  g.add(solid([part(box(.52, 1.1, .52), '#d8d2c2', { p: [0, .55, 0] }), part(cone(.37, .16, 4).rotateY(Math.PI / 4), '#e7e2d3', { p: [0, 1.18, 0] }), part(sph(.07, 8, 6), '#d9a83e', { p: [0, 1.27, 0] }), ...t(-1, .28, BLUE), ...t(1, .36, RED), ...[[-1, -1], [1, 1]].map(([x, z]) => part(box(.14, .3, .14), '#b8ad93', { p: [x * .24, .95, z * .24] })), part(box(.3, .3, .02), '#c2bba9', { p: [0, .72, .265] }), part(tor(.09, .02), '#4a5450', { p: [0, .72, .28] })], [0, 0, 0])); g.scale.setScalar(k); return g;
}
// モトイ: 標石を抱いて座る、笠貝のような主
export function makeMotoi() {
  const g = new THREE.Group(), body = new THREE.Group(), top = new THREE.Group(), stone = makeHyoseki(1.3); g.add(stone, body); body.add(top);
  const ribs = [...Array(12)].map((_, i) => part(cone(.15, 1.75, 4), i % 2 ? '#f1e6cf' : '#8d6f86', { p: [Math.cos(i * .5236) * .8, 3.35, Math.sin(i * .5236) * .8], r: [Math.sin(i * .5236) * -.7, 0, Math.cos(i * .5236) * .7] }));
  top.add(mk([part(new THREE.ConeGeometry(1.5, 1.7, 12), '#bda3b6', { p: [0, 3.5, 0] }), ...ribs, part(cyl(1.46, 1.34, .24, 12), '#e9dcc4', { p: [0, 2.62, 0] }), part(sph(1.36, 20, 14), '#d98f6d', { p: [0, 1.95, .1], s: [1.08, .74, 1.06] }),
    ...[-1, 1].flatMap(s => [part(sph(.36, 14, 10), '#fbf5e2', { p: [s * .5, 2.02, 1.3], s: [1, 1.15, .6] }), part(sph(.17, 10, 8), '#1d1a16', { p: [s * .47, 1.98, 1.5] }), part(sph(.055, 6, 6), '#ffffff', { p: [s * .47 + .07, 2.06, 1.64] }), part(box(.62, .13, .16), '#a8604a', { p: [s * .5, 2.42, 1.3], r: [.2, 0, s * -.32] })]), part(tor(.22, .06, 3.14), '#7a3b30', { p: [0, 1.38, 1.44], r: [.2, 0, 0] }), ...[[-.8, 3.4, .6], [.6, 3.8, .45], [.2, 3.05, 1.25]].map(p => part(cone(.15, .2, 6), '#f7f1e2', { p }))]));
  const arms = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .52, p = new THREE.Group(), n = 6; p.position.set(Math.cos(a) * .85, 1.55, Math.sin(a) * .85); p.rotation.y = -a; p.add(mk([...Array(n)].map((_, j) => part(sph(.34 - j * .035, 9, 7), j % 2 ? '#c97d5e' : '#d98f6d', { p: [.25 + j * .4, -.1 - Math.sin(j / n * 2.2) * 1.05 + j * .03, 0], s: [1.15, .85, .9] })).concat([...Array(4)].map((_, j) => part(sph(.08, 6, 5), '#f7e3cf', { p: [.6 + j * .4, -.55 - j * .16, .18] }))))); body.add(p); arms.push(p); }
  return { group: g, body, top, arms, stone, core: coreOf(top, .5, 5.0), r: 1.9 };
}
// 上がり下がりする足場
export function makePlate(r, h = 4.4) {
  const g = new THREE.Group(); g.add(solid([part(new THREE.CylinderGeometry(r, r * 1.08, h - .3, 8), '#76808a', { p: [0, -h / 2 - .15, 0] }), part(new THREE.CylinderGeometry(r * .97, r, .3, 8), '#a9b0ad', { p: [0, -.15, 0] }), ...[0, 1, 2, 3, 4, 5].map(i => part(sph(.17, 6, 5), i % 2 ? '#d9c9a8' : '#6f9a8c', { p: [Math.cos(i * 1.1) * r * .93, -.06, Math.sin(i * 1.1) * r * .93], s: [1, .5, 1] }))], [0, 0, 0]));
  const halo = new THREE.Mesh(new THREE.RingGeometry(r * .7, r * .86, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false })); halo.position.y = .08; halo.renderOrder = 4; halo.visible = false; g.add(halo); return { group: g, halo };
}
export const makeFlag = () => solid([part(cyl(.035, .045, 1.9, 6), '#f3ead0', { p: [0, .95, 0] }), part(box(.7, .42, .03), '#d5301f', { p: [.36, 1.62, 0] }), part(tor(.2, .05), '#d5301f', { p: [0, .06, 0], r: [1.57, 0, 0] })], [0, 0, 0]);
// 先生の潮見の杭。n: 何年目か
export function makeKui(n) {
  const g = new THREE.Group(); g.add(solid([part(box(.24, 2.7, .1), '#efe9d8', { p: [0, 1.3, 0] }), part(cyl(.06, .08, 2.9, 6), '#8a7452', { p: [0, 1.35, -.1] }), ...[...Array(12)].map((_, i) => part(box(i % 5 ? .1 : .2, .035, .02), '#4c565c', { p: [i % 5 ? -.06 : 0, .4 + i * .17, .055] })), part(dode(.32), '#7d878c', { p: [.24, .1, .1] }), part(dode(.26), '#8f989c', { p: [-.26, .08, .05] }), part(tor(.09, .03), '#a8905f', { p: [0, 2.35, -.05], r: [1.57, 0, 0] })], [0, 0, 0]));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabel(`${n}年目`, '#1d1a16', '#fbf6e6', 192, 96), fog: false })); s.scale.set(1.15, .575, 1); s.position.y = 3.15; s.renderOrder = 2; g.add(s); g.sign = s; return g;
}
// ゼロの札
export function makeZeroBoard(lines) {
  const g = new THREE.Group(); g.add(solid([...[-1, 1].map(s => part(box(.11, 1.95, .11), '#6b4a31', { p: [s * .92, .95, 0] })), part(box(2.2, .12, .22), '#5e7f86', { p: [0, 2.0, 0] })], [0, 0, 0])); const m = new THREE.MeshBasicMaterial({ map: makeLabel(lines, '#1d1a16', '#fbf6e6', 384, 192) }), a = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .9), m), b = a.clone(); a.position.set(0, 1.4, .06); b.position.set(0, 1.4, -.06); b.rotation.y = Math.PI; g.add(a, b); return g;
}
// 沖の岩の小屋と灯り
export function makeHut() {
  return solid([part(box(3.6, .3, 3), '#7a7468', { p: [0, .1, 0] }), ...[...Array(9)].map((_, i) => part(box(.38, 2 + (i % 3) * .06, .1), ['#b9a78c', '#a8957a', '#c7b79c'][i % 3], { p: [-1.52 + i * .38, 1.2, i > 2 && i < 5 ? 1.12 : 1.28] })), part(box(3.4, 2, 2.4), '#9c8a70', { p: [0, 1.2, 0] }), part(box(.72, 1.55, .06), '#4b3a2a', { p: [-.2, 1.0, 1.36] }), part(box(.7, .55, .06), '#ffe7a3', { p: [1.0, 1.4, 1.36] }), part(box(4.1, .14, 1.9), '#5e7f86', { p: [0, 2.62, .82], r: [.42, 0, 0] }), part(box(4.1, .14, 1.9), '#54737a', { p: [0, 2.62, -.82], r: [-.42, 0, 0] }), ...[[-1.3, .7], [.4, 1.2], [1.4, .5]].map(([x, z]) => part(dode(.24), '#8f989c', { p: [x, 2.85, z] })), part(cyl(.3, .3, .6, 10), '#8a7452', { p: [2.1, .4, .9] }), part(cyl(.26, .26, .5, 10), '#a08a63', { p: [2.2, .35, .25] })], [0, 0, 0]);
}
export const glowTex = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return t = new THREE.CanvasTexture(c); }; })();
export function makeBeacon() {   // 沖の岩の灯り。遠くからも見える
  const g = new THREE.Group(); g.add(solid([part(cyl(.07, .1, 4.4, 7), '#7a6a52', { p: [0, 2.2, 0] }), part(cyl(.34, .38, .1, 8), '#3b4650', { p: [0, 4.3, 0] }), part(cone(.42, .34, 8), '#3b4650', { p: [0, 5.05, 0] })], [0, 0, 0])); const l = new THREE.Mesh(new THREE.CylinderGeometry(.24, .24, .5, 8), new THREE.MeshBasicMaterial({ color: '#ffdf8a', fog: false })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffc25a', transparent: true, opacity: .8, depthWrite: false, fog: false })); l.position.y = h.position.y = 4.62; h.scale.setScalar(6); h.renderOrder = 2; g.add(l, h); g.halo = h; return g;
}
// 月
export function makeMoon() {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshBasicMaterial({ color: '#f7efcf', fog: false })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#cfdcf0', transparent: true, opacity: .55, depthWrite: false, fog: false })); h.scale.setScalar(70); for (const [x, y, r] of [[-2.6, 2, 1.7], [2.5, -1.5, 2.2], [-1.4, -4, 1.2], [3.6, 3.4, 1]]) { const c = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: '#e6dab4', fog: false })); c.position.set(x, y, .05); g.add(c); } g.add(h, m); return g;
}
// 迎えの舟。c: 帆の印の色
export function makeSkiff(c) {
  const g = new THREE.Group(); g.add(solid([part(new THREE.CylinderGeometry(.95, .6, 4.8, 8, 1, false, 0, Math.PI), '#7a5636', { r: [Math.PI / 2, 0, Math.PI / 2], p: [0, .34, 0], s: [1, 1, .8] }), part(box(1.8, .12, 4.5), '#b98d5c', { p: [0, .3, 0] }), part(cyl(.05, .07, 3, 6), '#6b4a31', { p: [0, 1.7, -1.3] }), part(box(.05, 1.3, 1.1), '#f3ead0', { p: [0, 2.3, -.7] }), part(box(.07, .42, .42), c, { p: [0, 2.4, -.7] })], [0, 0, 0]));
  const l = new THREE.Mesh(new THREE.BoxGeometry(.3, .38, .3), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb04a', transparent: true, opacity: .6, depthWrite: false, fog: false })); l.position.set(0, 1.2, 2.1); h.position.copy(l.position); h.scale.setScalar(3); h.renderOrder = 2; g.add(l, h); return g;
}
// 岩の上の暮らしの道具。机と野帳、干した網、米の袋
export function makeCamp() {
  return solid([part(box(1.3, .08, .8), '#a2835c', { p: [0, .78, 0] }), ...[[-.55, -.3], [.55, -.3], [-.55, .3], [.55, .3]].map(([x, z]) => part(box(.08, .78, .08), '#6b4a31', { p: [x, .39, z] })), part(box(.42, .05, .32), '#f7f1e2', { p: [-.2, .85, .05], r: [0, .25, 0] }), part(box(.4, .02, .3), '#a3372a', { p: [-.2, .81, .05], r: [0, .25, 0] }), part(cyl(.05, .05, .14, 7), '#2a3a44', { p: [.32, .89, -.1] }), part(cyl(.26, .3, .42, 9), '#8a7452', { p: [.1, .21, .95] }),
    ...[-1.5, 1.5].map(x => part(cyl(.05, .07, 2, 6), '#7a6a52', { p: [x + 3.4, 1, -1.2] })), part(cyl(.025, .025, 3.2, 5), '#c9b27a', { p: [3.4, 1.85, -1.2], r: [0, 0, 1.57] }), ...[0, 1, 2, 3, 4].map(i => part(box(.44, .66, .03), ['#aebfc6', '#dfe0d6', '#e8a23c', '#c4d2d6', '#7d8f96'][i], { p: [2.3 + i * .55, 1.5, -1.2], r: [0, 0, i % 2 ? .05 : -.05] })), ...[[-2.4, -.2, 0], [-2.0, .5, 1]].map(([x, z, r]) => part(sph(.34, 9, 7), '#d9cba6', { p: [x, .24, z], s: [1.1, .72, .8], r: [0, r, 0] }))], [0, 0, 0]);
}
