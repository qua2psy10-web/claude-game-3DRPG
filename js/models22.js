// 第七部 第二章の人と物: ハギとヨネ、広場の五つの点、ケシカス、アトズサリ、主アトモドリ、古い消しゴム
import * as THREE from '../vendor/three.module.min.js';
import { part } from './geo.js';
import { mk, solid as solid0, sph, cyl, box, cone, tor, PEOPLE } from './models.js';
Object.assign(PEOPLE, { hagi2: { ...PEOPLE.hagi, hair: '#8d8474', old: 1 }, yone2: { ...PEOPLE.yone, hair: '#f1eee4', cane: 1 } });
const solid = (l, p = [0, 0, 0]) => solid0(l, p), flat = (color, opacity = 1, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || !!o.transparent, opacity, depthWrite: opacity >= 1 && !o.transparent, side: THREE.DoubleSide, ...o });
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true }), coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
// 主の広場に立つ、五つの点。土地の色の布がついた棒。ring は消され具合、moto は打ちなおす輪
export function makeTen5(c) {
  const g = new THREE.Group(), bo = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(.9, .58), flat(c, 1, { fog: false })), r = new THREE.Mesh(new THREE.RingGeometry(1.32, 1.5, 40).rotateX(-Math.PI / 2), flat(c, .85)), w = new THREE.Mesh(new THREE.CircleGeometry(1.32, 36).rotateX(-Math.PI / 2), flat('#fdfbf4', .92, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  f.position.set(.47, 2.12, 0); bo.add(solid([part(cyl(.05, .06, 2.5, 8), '#f3efe4', { p: [0, 1.22, 0] }), ...[.4, 1.1].map(y => part(cyl(.063, .063, .22, 8), c, { p: [0, y, 0] })), part(box(.3, .2, .3), '#a9a296', { p: [0, .06, 0] })]), f); r.position.y = .06; w.position.y = .05; w.scale.setScalar(.01); g.add(bo, r, w); g.bo = bo; g.cloth = f; g.r = r; g.w = w; return g;
}
// 転がる消しかす ケシカス
export function makeKesikasu() {
  const g = new THREE.Group(), body = new THREE.Group(), core = new THREE.Group(); body.position.y = .5; g.add(body); const L = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = t * 9; L.push(part(sph(.15 + Math.sin(t * Math.PI) * .14, 9, 7), i % 3 === 1 ? '#8d8f98' : i % 2 ? '#e9e6dd' : '#d7d3c9', { p: [(t - .5) * .94, Math.cos(a) * .2, Math.sin(a) * .2] })); }
  core.add(mk(L)); body.add(core); const eyes = new THREE.Group(); for (const s of [-1, 1]) { const e = new THREE.Mesh(sph(.075, 8, 8), flat('#2a2824')); e.position.set(s * .16, .1, .42); e.scale.set(1, 1.4, .5); eyes.add(e); } body.add(eyes); return { group: g, body, roll: core, eyes, core: coreOf(g, .18, 1.5), r: .55 };
}
// うしろ向きに寄ってくる アトズサリ。背中は紙ばさみの板、顔は前だけ
export function makeAtozusari() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  body.add(mk([part(cyl(.3, .44, 1.05, 10), '#e6e2d6', { p: [0, .78, 0] }), part(sph(.36, 12, 9), '#f0ede3', { p: [0, 1.42, .03], s: [1, .92, .95] }), part(box(.86, 1.34, .1), '#7c6a55', { p: [0, .98, -.42], r: [.05, 0, 0] }), part(box(.74, 1.16, .04), '#fbf8ef', { p: [0, .96, -.49], r: [.05, 0, 0] }), part(box(.34, .1, .08), '#b9bdc2', { p: [0, 1.62, -.44], r: [.05, 0, 0] }), ...[0, 1, 2, 3].map(i => part(box(.5 - i * .06, .03, .01), '#c9c5ba', { p: [-.04, 1.24 - i * .2, -.52 + i * .008] })), ...[-1, 1].map(s => part(sph(.05, 8, 8), '#26231d', { p: [s * .13, 1.45, .36], s: [1, 1.5, .5] })), part(sph(.07, 8, 6), '#d5301f', { p: [0, 1.3, .35], s: [1.2, .6, .5] })]));
  const te = [-1, 1].map(s => { const q = mk([part(cyl(.07, .05, .62, 7), '#d9d5c9', { p: [0, -.26, 0] }), part(sph(.1, 8, 7), '#f0ede3', { p: [0, -.58, 0] })], [s * .4, 1.18, .02]); q.rotation.z = s * .4; body.add(q); return q; }), legs = [-1, 1].map(s => { const l = mk([part(cyl(.09, .07, .4, 7), '#a39d8e', { p: [0, -.18, 0] }), part(box(.17, .1, .3), '#5b5348', { p: [0, -.38, .05] })], [s * .18, .42, 0]); g.add(l); return l; });
  return { group: g, body, te, legs, core: coreOf(g, .18, 2.1), r: .6 };
}
// 主アトモドリ。古い消しゴムの形。うしろ向きに歩くので、顔はいつも、来たほうを見ている
export function makeAtomodori() {
  const g = new THREE.Group(), body = new THREE.Group(), s1 = '#f4f1e8', s2 = '#d9d4c6', gomu = new THREE.Shape(); g.add(body); const w = 1.02, h = 2.5; gomu.moveTo(-w + .2, 0); gomu.lineTo(w - .2, 0); gomu.quadraticCurveTo(w, 0, w, .2); gomu.lineTo(w, h - .95); gomu.quadraticCurveTo(w * .86, h - .24, w * .3, h - .06); gomu.quadraticCurveTo(-w * .4, h + .1, -w + .16, h - .02); gomu.quadraticCurveTo(-w, h - .1, -w, h - .34); gomu.lineTo(-w, .2); gomu.quadraticCurveTo(-w, 0, -w + .2, 0);
  const e = new THREE.ExtrudeGeometry(gomu, { depth: 1.04, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 2, curveSegments: 6 }); e.translate(0, 0, -.52); e.deleteAttribute('uv'); const obi = (y, hh, c, k = 0) => part(box(2.3 + k, hh, 1.36 + k), c, { p: [0, y, 0] });
  body.add(mk([part(e, s1, { p: [0, .5, 0] }), obi(1.02, 1.06, '#2f5f8a'), obi(1.36, .2, '#f3efe4', .02), obi(1.06, .16, '#c0402e', .02), ...[[-.5, 2.4, .5, .3], [.35, 2.05, .7, -.2], [-.2, 1.85, .4, .5]].map(([x, y, l, r]) => part(box(l, .13, .03), '#8b8c93', { p: [x, y, -.64], r: [0, 0, r] })), part(box(.9, .5, .03), '#c9c6bf', { p: [.2, 2.62, -.62], r: [0, 0, .1] }), ...[[-.7, 2.95, 0], [-.4, 3.03, .2], [.1, 2.98, -.2]].map(p => part(sph(.13, 7, 6), s2, { p }))]));
  const face = new THREE.Group(); face.position.set(0, 2.12, .64); body.add(face); const eyes = new THREE.Group(); for (const s of [-1, 1]) { const q = mk([part(sph(.17, 12, 10), '#fffdf5', { s: [1, 1.2, .4] }), part(sph(.095, 10, 8), '#26231d', { p: [s * -.03, -.03, .055], s: [1, 1.2, .5] }), part(box(.36, .06, .05), '#6d6a62', { p: [0, .26, .04], r: [0, 0, s * -.32] })], [s * .42, 0, 0]); eyes.add(q); } face.add(eyes); const kuchi = mk([part(cyl(.2, .2, .06, 14), '#7e2f2a', { r: [1.57, 0, 0], s: [1.2, .55, 1] })], [0, -.36, .03]); face.add(kuchi);
  const te = [-1, 1].map(s => { const q = new THREE.Group(); q.position.set(s * 1.14, 1.72, 0); q.add(mk([part(cyl(.15, .12, .92, 9), s2, { p: [0, -.42, 0] }), part(box(.42, .36, .5), s1, { p: [0, -.98, .04] }), part(box(.43, .1, .51), '#8b8c93', { p: [0, -1.13, .04] })])); q.rotation.z = s * .3; body.add(q); return q; }), legs = [-1, 1].map(s => { const l = mk([part(cyl(.2, .17, .5, 9), '#b9b3a4', { p: [0, -.2, 0] }), part(box(.42, .2, .62), '#5b5348', { p: [0, -.46, .06] })], [s * .48, .56, 0]); g.add(l); return l; });
  return { group: g, body, face, eyes, kuchi, te, legs, core: coreOf(g, .3, 3.5), r: 1.15 };
}
// 通ったあとの白い所
export const makeShiroato = () => new THREE.Mesh(new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2), flat('#fdfbf4', .9, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
// 顔からふき出す、白いこすり跡
export const makeKosuri = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, .5, 1).translate(0, .25, .5), flat('#fdfbf4', .85)); return m; };
// 先生の机にあった、丸い消しゴム
export const makeMaru = () => mk([part(cyl(.11, .11, .07, 18), '#f1ede1', { p: [0, .035, 0] }), part(cyl(.112, .112, .02, 18), '#2f5f8a', { p: [0, .035, 0] }), part(box(.09, .05, .1), '#cfcabc', { p: [.09, .055, 0], r: [0, 0, -.5] })]);
// 千杭の、まぎらわしい杭
export const makeNise = () => solid([part(cyl(.045, .05, 1.9, 7), '#f1ede1', { p: [0, .95, 0] }), part(cyl(.055, .055, .2, 7), '#b5563a', { p: [0, 1.5, 0] })]);
