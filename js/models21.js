// 第七部 第一章の人と物: イト先生、三脚、点の杭、のぞく的、折れ線、クイナ、セナカ、主カゲボシ
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid as solid0, sph, cyl, box, cone, tor, PEOPLE, makeHuman } from './models.js';
import { makeShiro } from './models18.js';
Object.assign(PEOPLE, { ito: { hair: '#f1efe9', top: '#5d6f8c', robe: '#4c5d79', belt: '#c98f3d', legs: '#3b465a', old: 1, bun: 1, stoop: 1, scale: .82, scarf: '#d9c38a' } });
const solid = (l, p = [0, 0, 0]) => solid0(l, p), flat = (color, opacity = 1, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || !!o.transparent, opacity, depthWrite: opacity >= 1 && !o.transparent, side: THREE.DoubleSide, ...o });
const head = () => [part(box(.3, .1, .3), '#5a4632', { p: [0, 0, 0] }), part(cyl(.075, .075, .46, 10), '#c79a3c', { p: [0, .19, 0], r: [1.57, 0, 0] }), part(cyl(.1, .085, .1, 10), '#2f2a26', { p: [0, .19, .25], r: [1.57, 0, 0] }), part(cyl(.05, .06, .08, 10), '#2f2a26', { p: [0, .19, -.26], r: [1.57, 0, 0] }), part(cyl(.14, .14, .05, 14), '#e2c678', { p: [0, .07, 0] })];
// 先生の古い三脚。立てたものと、たたんでかついだもの
export function makeSankyaku() { const g = new THREE.Group(); g.add(solid([0, 1, 2].flatMap(i => { const a = i * 2.094 + .5; return [part(cyl(.035, .045, 1.5, 7), i % 2 ? '#a67a4e' : '#94693f', { p: [Math.sin(a) * .3, .64, Math.cos(a) * .3], r: [Math.cos(a) * -.42, 0, Math.sin(a) * .42] }), part(cone(.05, .14, 7), '#4b4b50', { p: [Math.sin(a) * .6, .02, Math.cos(a) * .6], r: [Math.PI, 0, 0] })]; }))); g.top = new THREE.Group(); g.top.position.y = 1.34; g.top.add(mk(head())); g.add(g.top); return g; }
export const makeTatami = () => mk([...[0, 1, 2].map(i => part(cyl(.036, .044, 1.62, 7), i % 2 ? '#a67a4e' : '#94693f', { p: [Math.sin(i * 2.09) * .055, .98, Math.cos(i * 2.09) * .055] })), part(tor(.1, .025), '#7d2a20', { p: [0, 1.36, 0], r: [1.57, 0, 0] }), part(tor(.1, .025), '#7d2a20', { p: [0, .5, 0], r: [1.57, 0, 0] }), part(box(.24, .1, .24), '#5a4632', { p: [0, 1.84, 0] }), part(cyl(.07, .07, .34, 10), '#c79a3c', { p: [0, 2, 0], r: [1.57, 0, 0] }), part(cyl(.09, .08, .08, 10), '#2f2a26', { p: [0, 2, .2], r: [1.57, 0, 0] }), part(cone(.09, .2, 7), '#4b4b50', { p: [0, .1, 0], r: [Math.PI, 0, 0] })]);
// 点。最初の点だけは、むかしからある石
export const makeTen = ishi => solid(ishi ? [part(box(.62, .3, .62), '#a9a296', { p: [0, .1, 0] }), part(cyl(.05, .05, .02, 10), '#d5301f', { p: [0, .26, 0] })] : [part(box(.15, .5, .15), '#e9ddbb', { p: [0, .2, 0] }), part(box(.16, .1, .16), '#d5301f', { p: [0, .42, 0] })]);
// うしろの点に立てる、先生のほうきと、白い棒
export const makeHouki = () => { const g = new THREE.Group(); g.add(solid([part(cyl(.03, .035, 1.5, 7), '#c9b26a', { p: [0, .78, 0] }), part(cone(.26, .72, 9), '#8a6a3c', { p: [0, 1.72, 0], r: [Math.PI, 0, 0] }), part(tor(.09, .025), '#5b3f2a', { p: [0, 1.46, 0], r: [1.57, 0, 0] })])); return g; };
export const makeShiroB = () => { const g = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(.5, .34), flat('#d5301f', 1, { fog: false })); f.position.set(.27, 2.02, 0); g.add(makeShiro(), f); g.cloth = f; return g; };
// 前の点の候補。布の色で見分ける
export const makeNuno = c => { const g = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(.8, .56), flat(c, 1, { fog: false })); f.position.set(.42, 1.86, 0); g.add(solid([part(cyl(.035, .045, 2.2, 7), '#f3efe4', { p: [0, 1.1, 0] }), ...[.5, 1.2].map(y => part(cyl(.048, .048, .2, 7), c, { p: [0, y, 0] }))]), f); g.cloth = f; return g; };
// 点と点をつなぐ、折れ線の一本
export const makeSen = () => new THREE.Mesh(box(.055, .055, 1), flat('#e8321c', .92, { fog: false }));

const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true }), coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
// 杭ぬき鳥クイナ。くちばしで突いてきて、地面にささる
export function makeKuina() {
  const g = new THREE.Group(), a = '#8a5a3a', b = '#5f6f86', body = new THREE.Group(); body.position.y = .78; g.add(body);
  body.add(mk([part(sph(.4), a, { p: [0, 0, -.06], s: [.82, .8, 1.25] }), part(sph(.33), b, { p: [0, -.05, .16], s: [.9, .85, 1] }), ...[-1, 1].map(s => part(sph(.3), '#6f452b', { p: [s * .27, .03, -.12], s: [.34, .66, 1.2] })), part(cone(.17, .42, 6), '#6f452b', { p: [0, .16, -.6], r: [-2.1, 0, 0] }), ...[-1, 0, 1].map(i => part(box(.62, .035, .06), '#efe6d2', { p: [0, -.04 + i * .09, -.32 + Math.abs(i) * .04], r: [0, 0, 0] }))]));
  const neck = new THREE.Group(); neck.position.set(0, .2, .3); body.add(neck); neck.add(mk([part(cyl(.12, .19, .4, 8), b, { p: [0, .14, .04], r: [.3, 0, 0] }), part(sph(.2), a, { p: [0, .38, .1] }), part(cone(.055, .92, 7), '#d8452c', { p: [0, .35, .66], r: [1.6, 0, 0] }), ...[-1, 1].map(s => part(sph(.045, 8, 8), '#1d1a16', { p: [s * .14, .43, .22] })), ...[-1, 1].map(s => part(sph(.03, 8, 8), '#e8321c', { p: [s * .165, .43, .22], s: [.5, 1.6, 1.6] }))]));
  const legs = [-1, 1].map(s => { const l = mk([part(cyl(.028, .032, .56, 6), '#c9803a', { p: [0, -.28, 0] }), ...[-.5, 0, .5].map(q => part(box(.035, .03, .26), '#c9803a', { p: [Math.sin(q) * .1, -.56, .09], r: [0, q, 0] }))], [s * .15, .58, 0]); g.add(l); return l; });
  return { group: g, body, neck, legs, core: coreOf(g, .18, 1.8), r: .55 };
}
// 背中にまわる影セナカ。ふり返られると、止まる
export function makeSenaka() {
  const g = new THREE.Group(), body = new THREE.Group(), m = flat('#2b2a3d', .9), eye = flat('#ffe9b0'); g.add(body); const pts = []; for (let i = 0; i <= 9; i++) { const t = i / 9; pts.push(new THREE.Vector2(i === 9 ? 0 : (.52 - t * .3) * (1 + Math.sin(t * 9) * .08), t * 1.5)); }
  const l = new THREE.Mesh(new THREE.LatheGeometry(pts, 12), m); body.add(l); const eyes = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(sph(.075, 8, 8), eye); e.position.set(s * .13, 1.08, .3); e.scale.set(1, 1.3, .5); eyes.add(e); } body.add(eyes); const te = [-1, 1].map(s => { const q = new THREE.Mesh(cone(.1, .62, 6), m); q.position.set(s * .42, .82, .14); q.rotation.set(1.1, 0, s * .4); body.add(q); return q; });
  return { group: g, body, mat: m, eyes, te, core: coreOf(g, .18, 1.86), r: .58 };
}
// 主カゲボシ。ハルとまったく同じ形の、まっ黒な影。kage は地面にのびる影
export function makeKagebo() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#1a1826', transparent: true, opacity: .94 }), h = makeHuman({ ...PEOPLE.hero, pole: 0 }); h.group.traverse(o => { if (o.isMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; } }); g.add(h.group);
  const bo = new THREE.Mesh(merge([part(cyl(.05, .06, 1.9, 7), '#fff', { p: [0, .3, 0] }), part(box(.24, .2, .3), '#fff', { p: [0, 1.3, 0] })]), mat); bo.position.set(0, -.5, .06); bo.rotation.x = 1.3; h.armR.add(bo);
  const eyes = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(sph(.05, 8, 8), flat('#ffd98a')); e.position.set(s * .12, -.02, .3); e.scale.set(1, 1.5, .5); eyes.add(e); } h.head.add(eyes);
  const kami = new THREE.Mesh(box(.44, .56, .03), flat('#fbf8ef')); kami.position.set(0, .82, .34); kami.visible = false; h.body.add(kami); const core = coreOf(g, .26, 2.35); return { group: g, h, mat, eyes, core, kami, bo };
}
// 地面にはりつく影。長さ1で作り、のばして使う
export const makeJime = () => { const s = new THREE.Shape(); s.moveTo(-.16, 0); s.lineTo(.16, 0); s.lineTo(.3, .34); s.lineTo(.27, .66); s.quadraticCurveTo(.12, .7, .2, .84); s.quadraticCurveTo(.16, 1, 0, 1); s.quadraticCurveTo(-.16, 1, -.2, .84); s.quadraticCurveTo(-.12, .7, -.27, .66); s.lineTo(-.3, .34); s.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 8).rotateX(Math.PI / 2), flat('#1a1826', .78, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; return m; };
// 影の足あと。踏んでくる
export const makeAto = () => new THREE.Mesh(new THREE.CircleGeometry(.52, 18).rotateX(-Math.PI / 2), flat('#1a1826', .7, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
// 主の広場にうつ、五つの点
export function makeKui() { const g = new THREE.Group(), r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 36).rotateX(-Math.PI / 2), flat('#e8321c', .9)), f = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), flat('#ff9a5a', .3)); r.position.y = f.position.y = .05; g.add(solid([part(box(.13, .3, .13), '#f3efe4', { p: [0, .12, 0] }), part(box(.14, .08, .14), '#d5301f', { p: [0, .26, 0] })]), r, f); g.r = r; g.f = f; return g; }
// 先生の古い野帳
export const makeNocho = () => mk([part(box(.3, .035, .4), '#8a4a34', { p: [.06, -.43, .1], r: [1.25, 0, 0] }), part(box(.27, .045, .37), '#f3ead0', { p: [.06, -.41, .11], r: [1.25, 0, 0] })]);
