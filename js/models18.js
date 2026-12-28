// 第六部 第一章の人と物: 高い竿、ハルの白い棒、口の枠、赤い旗、キリダマ、イシヅミ、主ヘダテ
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid as solid0, sph, cyl, box, cone, tor, PEOPLE } from './models.js';
Object.assign(PEOPLE, { kozo2: { ...PEOPLE.kozo, hair: '#eceae4', scale: .98, cane: 1 } });
const solid = (l, p = [0, 0, 0]) => solid0(l, p), flat = (color, opacity = 1, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || !!o.transparent, opacity, depthWrite: opacity >= 1 && !o.transparent, side: THREE.DoubleSide, ...o });
export const SAO = 17;   // 高い竿の長さ(m)
// ハルの白い棒。ポルと同じ長さで、顔はない
export const makeShiro = () => mk([part(cyl(.045, .05, 2.2, 8), '#f3efe4', { p: [0, 1.15, 0] }), ...[0, 1, 2, 3, 4, 5].map(i => part(cyl(.053, .053, .035, 8), '#6a6258', { p: [0, .32 + i * .34, 0] })), part(cone(.05, .16, 8), '#555', { p: [0, .06, 0], r: [Math.PI, 0, 0] })]);
// 高い竿。谷は古い帆柱に紅白の布、かさねは竹を束ねて青白の紙の吹き流し
export function makeSao(k) {
  const g = new THREE.Group(), tani = k === 'tani', L = []; for (let i = 0; i < 5; i++) { const y = i * SAO / 5, r = .24 - i * .035; L.push(part(cyl(r - .03, r, SAO / 5 + .1, 9), tani ? (i % 2 ? '#8a6242' : '#7a5636') : (i % 2 ? '#a9b36a' : '#bcc47d'), { p: [0, y + SAO / 10, 0] }), part(cyl(r + .025, r + .025, .22, 9), tani ? '#e9ddbb' : '#5b3f2a', { p: [0, y + SAO / 5, 0] })); }
  L.push(part(sph(.2, 10, 8), tani ? '#d8b24a' : '#f3efe4', { p: [0, SAO + .15, 0] })); g.add(solid(L));
  const cs = tani ? ['#d5301f', '#fffdf5', '#d5301f'] : ['#2f6fb0', '#fffdf5', '#2f6fb0'], n = 8, geo = cs.map(() => new THREE.PlaneGeometry(.62, 4.2, 1, n)); g.cloth = geo.map((q, i) => { const m = new THREE.Mesh(q, flat(cs[i], 1, { fog: false })); m.position.set((i - 1) * .6, SAO - 2.4, .24); g.add(m); return m; });
  g.wave = t => { geo.forEach((q, i) => { const p = q.attributes.position; for (let j = 0; j < p.count; j++) { const v = (2.1 - p.getY(j)) / 4.2; p.setZ(j, Math.sin(t * 2.6 - v * 5 + i * .8) * .34 * v); p.setX(j, (j % 2 ? .31 : -.31) + Math.sin(t * 1.7 - v * 3 + i) * .16 * v); } p.needsUpdate = true; }); }; g.wave(0); return g;
}
// 口。岩の壁に組んだ木の枠と、掘った穴。印は赤いチョーク
export function makeKuchi() {
  const g = new THREE.Group(); g.add(solid([...[-1, 1].map(s => part(box(.3, 3.1, .34), '#8a6242', { p: [s * 1.45, 1.5, .1], r: [0, 0, s * .05] })), part(box(3.5, .34, .36), '#7a5636', { p: [0, 3.1, .1] }), ...[-1, 1].map(s => part(box(.16, .9, .18), '#a67a4e', { p: [s * 1.12, 2.66, .12], r: [0, 0, s * .8] }))]));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3), flat('#8d857b')); face.position.set(0, 1.5, -.02); g.add(face); g.hole = new THREE.Mesh(new THREE.CircleGeometry(1, 20), flat('#1c1713')); g.hole.position.set(0, 1.35, .02); g.hole.scale.setScalar(.01); g.hole.visible = false; g.add(g.hole);
  g.mark = new THREE.Mesh(new THREE.PlaneGeometry(.09, 2.6), flat('#e8321c')); g.mark.position.set(0, 1.45, .06); g.mark.visible = false; g.add(g.mark); return g;
}
// 尾根に立てる、見通しの棒
export const makeBou = c => { const g = new THREE.Group(), f = new THREE.Mesh(new THREE.PlaneGeometry(.62, .42), flat(c, 1, { fog: false })); f.position.set(.33, 2.5, 0); g.add(solid([...[0, 1, 2, 3, 4].map(i => part(cyl(.05, .05, .54, 8), i % 2 ? c : '#fffdf5', { p: [0, .27 + i * .54, 0] })), part(cyl(.24, .3, .16, 8), '#8d857b', { p: [0, .06, 0] })]), f); return g; };
// 赤いチョークの棒。壁ぎわの人が、右へ左へ動かす
export const makeChoku = () => solid([part(cyl(.035, .035, 2.7, 8), '#e8321c', { p: [0, 1.4, 0] })]);
// 合図の旗
export const makeHata = () => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(.7, .5), flat('#d5301f')); m.position.set(.37, 1.05, 0); g.add(mk([part(cyl(.02, .025, 1.4, 6), '#e9ddbb', { p: [0, .6, 0] })]), m); return g; };
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true }), coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };

// 霧の玉。ふだんは手がすりぬける。中の灯がともった時だけ、打てる
export function makeKirido() {
  const g = new THREE.Group(), body = new THREE.Group(), fog = flat('#eef3f3', .62), lamp = new THREE.Mesh(sph(.2, 10, 8), flat('#ffb52e')), eye = flat('#33424c'); g.add(body);
  for (const [x, y, z, r] of [[0, .8, 0, .52], [.34, .6, .1, .34], [-.36, .64, -.05, .32], [0, .42, .16, .36], [.08, 1.18, -.1, .28]]) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), fog); m.position.set(x, y, z); body.add(m); }
  for (const s of [-1, 1]) { const m = new THREE.Mesh(sph(.06, 8, 6), eye); m.position.set(s * .19, .86, .5); m.scale.set(1, 1.4, .5); body.add(m); } lamp.position.set(0, .74, 0); lamp.renderOrder = 2; body.add(lamp); return { group: g, body, fog, lamp, core: coreOf(g, .15, 1.65), r: .6 };
}
// 石をつんだ番人。三つ投げおわると、中の小さいのだけになる
export function makeIshizumi() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const core = mk([part(sph(.27, 10, 8), '#7e8f6a', { p: [0, .3, 0] }), part(cone(.12, .26, 6), '#9fb286', { p: [0, .6, 0] }), ...[-1, 1].map(s => part(sph(.045, 6, 6), '#1d1a16', { p: [s * .1, .36, .24] }))]); body.add(core);
  const ishi = [['#8f887d', .5, .44], ['#a39b8f', .42, 1.12], ['#7f786f', .34, 1.66]].map(([c, r, y], i) => { const m = solid([part(new THREE.DodecahedronGeometry(r), c, { s: [1.2, .82, 1.08], r: [0, i * 1.3, 0] })]); m.position.y = y; m.home = y; body.add(m); return m; }); return { group: g, body, ishi, core: coreOf(g, .15, 1.15), r: .7 };
}
export const makeTobiishi = () => solid([part(new THREE.DodecahedronGeometry(.36), '#8f887d', { s: [1.1, .9, 1] })]);
export const makeWa = (c = '#e0341f') => { const g = new THREE.Group(), r = new THREE.Mesh(new THREE.RingGeometry(.88, 1, 40).rotateX(-Math.PI / 2), flat(c, .9)), f = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), flat(c, .22)); g.add(r, f); g.r = r; g.f = f; return g; };

// 主ヘダテ。霧の屏風が三つ。ほんものの裏にだけ、小さなけものがいる。むこうから灯りをあてると、影がうつる
function shadow() {
  const s = new THREE.Shape(); s.moveTo(-.62, 0); s.quadraticCurveTo(-.86, .5, -.6, .98); s.quadraticCurveTo(-.52, 1.2, -.46, 1.3); s.lineTo(-.5, 1.78); s.lineTo(-.2, 1.52); s.quadraticCurveTo(0, 1.6, .2, 1.52); s.lineTo(.5, 1.78); s.lineTo(.46, 1.3); s.quadraticCurveTo(.52, 1.2, .6, .98); s.quadraticCurveTo(.86, .5, .62, 0); s.quadraticCurveTo(1.15, .1, 1.3, .62); s.quadraticCurveTo(1.0, -.12, .5, -.12); s.lineTo(-.5, -.12); return new THREE.ShapeGeometry(s, 8);
}
export function makeTsuitate() {
  const g = new THREE.Group(), body = new THREE.Group(), fog = flat('#eaf0f1', .86), rim = flat('#9fb4bd', .9), kumo = flat('#f7fafa', .8), dark = flat('#1b2430', 0, { transparent: true }), glow = flat('#ffd05a', 0, { transparent: true }); g.add(body);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 3.3), fog), e = new THREE.Mesh(box(.07, 3.4, .07), rim), a = (i % 2 ? 1 : -1) * .42; m.position.set((i - 1.5) * .93, 1.95, 0); m.rotation.y = a; e.position.set((i - 1.5) * .93 + .47, 1.95, (i % 2 ? -1 : 1) * .2); body.add(m); if (i < 3) body.add(e); }
  const top = new THREE.Mesh(box(3.9, .1, .12), rim); top.position.set(0, 3.62, 0); body.add(top); g.puffs = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(.42 + (i % 3) * .12, 1), kumo); m.position.set((i - 4) * .5, .3 + (i % 2) * .16, (i % 3 - 1) * .28); body.add(m); g.puffs.push(m); }
  const eye = new THREE.Group(); for (const s of [-1, 1]) for (const z of [-.36, .36]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.2, 16), flat('#5b7482')); m.scale.set(1.5, .34, 1); m.position.set(s * .62, 2.55, z); m.rotation.z = s * .22; eye.add(m); } body.add(eye);
  const sg = shadow(), sh = new THREE.Group(); for (const z of [.42]) { const m = new THREE.Mesh(sg, dark); m.scale.setScalar(1.25); m.position.set(0, .5, z); m.renderOrder = 3; sh.add(m); for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.CircleGeometry(.09, 12), glow); e.position.set(s * .26, 2.05, z * 1.06); e.renderOrder = 4; sh.add(e); } } body.add(sh); return Object.assign(g, { body, fog, rim, kumo, dark, glow, eye, core: coreOf(body, .3, 1.35) });
}
// 屏風の中にいた、霧の子
export const makeKiriko = () => mk([part(sph(.34, 12, 9), '#dfe8ea', { p: [0, .36, 0], s: [1, .95, 1.15] }), part(sph(.27, 12, 9), '#eef4f4', { p: [0, .78, .16] }), ...[-1, 1].flatMap(s => [part(cone(.1, .26, 6), '#dfe8ea', { p: [s * .15, 1.06, .12], r: [0, 0, -s * .25] }), part(sph(.04, 6, 6), '#1d1a16', { p: [s * .1, .8, .41] }), part(sph(.09, 6, 6), '#c9d6da', { p: [s * .18, .07, .16] })]), part(sph(.03, 6, 6), '#5b7482', { p: [0, .73, .43] }), part(cone(.14, .7, 7), '#cfdcdf', { p: [0, .42, -.56], r: [-1.1, 0, 0] })]);
// 飛んでいく霧の板
export const makeIta = () => { const g = new THREE.Group(); for (const x of [-.75, 0, .75]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.8, 2.1), flat('#f1f6f6', .78)); m.position.set(x, 1.1, Math.abs(x) * -.3); m.rotation.y = x * .5; g.add(m); } return g; };
