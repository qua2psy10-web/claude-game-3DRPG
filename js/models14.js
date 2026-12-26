// 第五部 第一章の人物・敵・主・小物。「昔」を写す青い線の姿もここで作る
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid, sph, cyl, box, cone, tor, PEOPLE, makePole, makeHuman, ink } from './models.js';
import { makeLabel, BLUE } from './models6.js';
import { glowTex } from './models7.js';
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
Object.assign(PEOPLE, {   // 十二年後の人たち
  saza2: { hair: '#2f2620', top: '#f0c65a', legs: '#3f6f80', band: '#2f6d7c', belt: '#a3553f', scale: 1.06, brow: .05, skin: '#dca97c', shoes: '#7a5636' },
  nami2: { hair: '#33424c', top: '#f3f0e6', robe: '#1f4a63', belt: '#e8a23c', legs: '#22384a', long: 1, scarf: '#d9813a', scale: 1.04, brow: .14, skin: '#e2b48a' },
  yodo2: { hair: '#8d867a', top: '#56707a', legs: '#4a4a48', vest: '#7a5a42', band: '#f3ead0', scale: 1.1, brow: .02, skin: '#d9a67a', old: 1 },
  hama2: { hair: '#b9b3a4', top: '#e6efee', robe: '#2f7fb0', belt: '#f3ead0', legs: '#4b5a62', bun: 1, apron: '#f6f0de', skin: '#e2b48a' },
  isana2: { hair: '#f6f4ec', top: '#dfe0d6', robe: '#6d8088', belt: '#e8a23c', legs: '#4c565c', long: 1, old: 1, scarf: '#a3b7bd', scale: .98, brow: -.02, skin: '#d9a884', stoop: 1, cane: 1 },
  wakai: { hair: '#5a3b26', top: '#2f6d7c', legs: '#4a5a52', vest: '#c9813a', band: '#e8503a', scale: 1.02, skin: '#edc29a' },   // 若い橋役
  machi1: { hair: '#3b3230', top: '#d9896a', robe: '#8a5a7a', belt: '#f0c65a', legs: '#4b3f52', bun: 1, scale: .97 }, machi2: { hair: '#59493c', top: '#e8dfc9', legs: '#5d6b58', apron: '#7fa3a8', scale: 1.05, skin: '#d9a67a' }, machi3: { hair: '#4a3324', top: '#e8503a', legs: '#4f5f7a', scale: .68 },
});
// 十二年使ったポル。塗りがはげ、つぎ目に布が巻いてある
export function makeWear() {
  const g = new THREE.Group(), L = [part(cyl(.062, .062, .2, 9), '#4f7f8f', { p: [0, 1.32, 0] }), part(cyl(.058, .058, .1, 9), '#c9b27a', { p: [0, .84, 0] }), part(box(.1, .05, .02), '#4f7f8f', { p: [.05, 1.24, .05], r: [0, 0, -.7] })];
  for (const [y, a, w, h] of [[.36, .3, .05, .16], [.55, 2.2, .045, .1], [1.02, 1.1, .05, .18], [1.62, -.5, .055, .2], [1.86, .7, .045, .12], [2.04, 2.8, .05, .1]]) L.push(part(box(w, h, .012), '#a08a66', { p: [Math.sin(a) * .044, y, Math.cos(a) * .044], r: [0, a, 0] }));
  L.push(part(box(.07, .045, .012), '#a08a66', { p: [-.05, 2.46, .075], r: [-.7, -.4, .3] }), part(box(.05, .09, .012), '#c2ad86', { p: [.115, 2.36, .1], r: [-.1, .8, .2] })); g.add(mk(L)); return g;
}
export const makeOldPole = () => { const g = new THREE.Group(); g.add(makePole(), makeWear()); return g; };

// ---- 「昔」の姿。野帳の青い線で描いた町 ----
export const ghostMat = new THREE.MeshLambertMaterial({ color: '#4c8fe6', emissive: '#1d4fa8', transparent: true, opacity: .2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), ghostLine = new THREE.LineBasicMaterial({ color: '#1c56c4', transparent: true, opacity: .95 });
export function ghostOf(geo, angle = 34) { const g = new THREE.Group(), m = new THREE.Mesh(geo, ghostMat), l = new THREE.LineSegments(new THREE.EdgesGeometry(geo, angle), ghostLine); m.renderOrder = 3; l.renderOrder = 4; g.add(m, l); return g; }
const ghostHull = new THREE.MeshBasicMaterial({ color: '#1c56c4', side: THREE.BackSide, transparent: true, opacity: .5, depthWrite: false }); ghostHull.onBeforeCompile = ink.onBeforeCompile; const ghostSkin = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#7fb0ff', emissive: '#1d4fa8', transparent: true, opacity: .72 });
export function ghostMan(id) { const h = makeHuman(PEOPLE[id]); h.walk(0, 0); h.group.traverse(o => { if (!o.isMesh) return; o.material = o.material.side === THREE.BackSide ? ghostHull : ghostSkin; o.castShadow = false; o.renderOrder = o.material === ghostHull ? 3 : 4; }); return h; }
export const oldPole = () => { const p = makePole(); p.children.forEach(c => { c.material = ghostHull; c.renderOrder = 3; }); p.material = ghostSkin; p.castShadow = false; p.renderOrder = 4; return p; };

// ---- 潮の石のとなりの潮見柱。k: 石のゼロの線の高さ ----
export function makeHashira() {
  const g = new THREE.Group(), t = [...Array(21)].map((_, i) => part(box(i % 5 ? .16 : .28, .03, .012), i < 10 ? '#1f6f9a' : '#c8402c', { p: [i % 5 ? -.06 : 0, .1 + i * .15, .062] }));
  g.add(solid([part(box(.34, 4.6, .1), '#fbf8ee', { p: [0, 1.2, 0] }), part(box(.2, 4.9, .16), '#6b4a31', { p: [0, 1.25, -.12] }), ...t, part(box(.5, .06, .3), '#5e7f86', { p: [0, 3.55, -.04] })], [0, 0, 0])); return g;
}
export function makeHint(w = .9, c = '#d5301f') { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .045, .05), new THREE.MeshBasicMaterial({ color: c })); return m; }
export function makeLights(list) {   // 夜の家の灯り
  const g = new THREE.Group(), m = new THREE.SpriteMaterial({ map: glowTex(), color: '#ffbe62', transparent: true, opacity: .95, depthWrite: false, fog: false }); for (const [x, y, z, s] of list) { const a = new THREE.Sprite(m); a.position.set(x, y, z); a.scale.setScalar(s || 2.6); a.renderOrder = 2; g.add(a); } return g;
}
export function makeAndon() { const g = new THREE.Group(); g.add(solid([part(box(.34, .06, .34), '#4b3a2a', { p: [0, .03, 0] }), part(box(.36, .05, .36), '#4b3a2a', { p: [0, .52, 0] })], [0, 0, 0])); const l = new THREE.Mesh(new THREE.BoxGeometry(.28, .44, .28), new THREE.MeshBasicMaterial({ color: '#ffdf9a', fog: false })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb04a', transparent: true, opacity: .7, depthWrite: false, fog: false })); l.position.y = h.position.y = .28; h.scale.setScalar(3.4); h.renderOrder = 2; g.add(l, h); g.halo = h; return g; }
// 十九年分の帳面を積んだ机
export const makeDesk = () => solid([part(box(1.5, .08, .8), '#a2835c', { p: [0, .72, 0] }), ...[[-.65, -.3], [.65, -.3], [-.65, .3], [.65, .3]].map(([x, z]) => part(box(.08, .72, .08), '#6b4a31', { p: [x, .36, z] })), ...[...Array(19)].map((_, i) => part(box(.46, .045, .34), i < 7 ? ['#7d8f96', '#6d8088'][i % 2] : ['#a3372a', '#c9813a', '#2f6d7c'][i % 3], { p: [i < 7 ? -.45 : i < 13 ? .06 : .52, .785 + (i < 7 ? i : i < 13 ? i - 7 : i - 13) * .047, Math.sin(i * 2.3) * .03], r: [0, Math.sin(i * 1.7) * .09, 0] }))], [0, 0, 0]);
// 比べる所の目じるし
export function makeMark5(n) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabel(n, BLUE, '#eef5ff', 256, 80), fog: false, depthTest: false, transparent: true })); s.scale.set(1.9, .6, 1); s.renderOrder = 8; return s; }

// ---- 敵 ----
// ズレコ: 家の形の小さな影。少しおくれて、青い「昔」がついて来る
function zure(ghost) {
  const L = [part(box(.72, .62, .62), '#f3e9d2', { p: [0, .56, 0] }), part(new THREE.CylinderGeometry(.001, .72, .5, 4, 1).rotateY(Math.PI / 4), '#b5563a', { p: [0, 1.1, 0] }), part(box(.34, .1, .12), '#7a3b2a', { p: [0, 1.32, 0] }), ...[-1, 1].flatMap(s => [part(sph(.1, 10, 8), '#ffffff', { p: [s * .17, .68, .3] }), part(sph(.052, 8, 6), '#1d1a16', { p: [s * .16, .67, .385] }), part(cyl(.07, .09, .3, 7), '#6b4a31', { p: [s * .2, .14, .04] }), part(sph(.1, 7, 6), '#4b3526', { p: [s * .2, .05, .1], s: [1, .6, 1.4] })]), part(box(.22, .28, .04), '#5b3f2a', { p: [0, .42, .32] })];
  return ghost ? ghostOf(merge(L), 30) : mk(L);
}
export function makeZure() { const g = new THREE.Group(), body = zure(); g.add(body); const echo = zure(true); g.echo = echo; return { group: g, body, echo, core: coreOf(g, .16, 1.75), r: .55 }; }
// シズミ: 井戸のつるべをかぶった、しずむ泥
export function makeShizumi() {
  const g = new THREE.Group(), body = mk([part(sph(.5, 14, 10), '#7d6a56', { p: [0, .42, 0], s: [1.05, .95, 1] }), part(cyl(.42, .34, .44, 12), '#b98d5c', { p: [0, 1.02, 0] }), part(tor(.41, .04), '#6b4a31', { p: [0, 1.2, 0], r: [1.57, 0, 0] }), part(tor(.37, .035), '#6b4a31', { p: [0, .9, 0], r: [1.57, 0, 0] }), part(tor(.36, .025, 3.14), '#f3ead0', { p: [0, 1.24, 0] }), ...[-1, 1].flatMap(s => [part(sph(.1, 10, 8), '#f4f0df', { p: [s * .17, .6, .41] }), part(sph(.05, 8, 6), '#1d1a16', { p: [s * .17, .59, .495] })]), part(sph(.09, 8, 6), '#3b2f27', { p: [0, .38, .47], s: [1, .8, .4] }), ...[0, 1, 2, 3, 4, 5].map(i => part(sph(.17, 7, 5), '#6b5a48', { p: [Math.cos(i * 1.05) * .5, .08, Math.sin(i * 1.05) * .5], s: [1.2, .5, 1.2] }))]);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(.85, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a3b2d', transparent: true, opacity: .75, depthWrite: false })); hole.position.y = .05; hole.renderOrder = 2; g.add(body, hole); return { group: g, body, hole, core: coreOf(g, .16, 1.85), r: .55 };
}
// フタエ: 町ひとつを頭にのせた主。昔の姿(青)と今の姿が、同じ体に二重にうつっている
function futae(old) {
  const g = new THREE.Group(), R = old ? ['#5b7f8f', '#6d8fa0', '#4f7f8f'] : ['#b5563a', '#c9813a', '#7a4a8a'], roof = (w, y, c, x = 0, z = 0) => [part(box(w * .8, w * .42, w * .7), '#f1ede2', { p: [x, y, z] }), part(new THREE.CylinderGeometry(.001, w * .74, w * .52, 4, 1).rotateY(Math.PI / 4), c, { p: [x, y + w * .45, z], s: [1.12, 1, 1] }), part(box(w * .16, w * .18, .05), '#ffdf9a', { p: [x + w * .18, y, z + w * .36] }), part(box(w * .15, w * .26, .05), '#5b3f2a', { p: [x - w * .16, y - w * .06, z + w * .36] })];
  const base = [part(new THREE.CylinderGeometry(.72, 1.42, 1.9, 14), '#2f6d7c', { p: [0, .98, 0] }), part(cyl(1.44, 1.5, .16, 14), '#f3ead0', { p: [0, .1, 0] }), ...[...Array(9)].map((_, i) => part(cone(.2, .4, 5), '#f3ead0', { p: [Math.cos(i * .7) * 1.22, .42, Math.sin(i * .7) * 1.22] })), part(cyl(1.02, 1.06, .22, 14), '#f7f1e2', { p: [0, 1.36, 0] })];
  const top = [part(sph(.86, 20, 14), '#f6ddb8', { p: [0, 2.42, 0], s: [1.08, .9, 1] }), ...[-1, 1].flatMap(s => [part(sph(.2, 12, 10), '#ffffff', { p: [s * .34, 2.5, .72], s: [1, 1.15, .6] }), part(sph(.1, 9, 8), '#1d1a16', { p: [s * .32, 2.47, .84] }), part(box(.34, .06, .08), '#5b4632', { p: [s * .34, 2.8, .72], r: [.1, 0, s * .22] })]), part(tor(.17, .045, 3.14), '#8a3b2c', { p: [0, 2.04, .78], r: [.2, 0, Math.PI] }), part(cyl(1.05, .9, .22, 14), '#a58258', { p: [0, 3.2, 0] }), ...roof(1.05, 3.52, R[0], -.42, .28), ...roof(.95, 3.52, R[1], .5, .1), ...roof(1.1, 3.6, R[2], 0, -.45), ...roof(.72, 4.36, R[0], .05, -.2)];
  const arm = s => [part(cone(.52, 1.35, 9), '#3b86a5', { p: [s * .1, -.5, 0], r: [0, 0, s * .2] }), part(cyl(.5, .53, .14, 9), '#f3ead0', { p: [s * .22, -1.1, 0], r: [0, 0, s * .2] }), part(sph(.24, 9, 7), '#f6ddb8', { p: [s * .27, -1.3, .02] })];
  return { base, top, arm };
}
export function makeFutae5(ghost = false) {
  const g = new THREE.Group(), body = new THREE.Group(), F = futae(ghost), M = l => ghost ? ghostOf(merge(l), 40) : mk(l), b = M(F.base), t = new THREE.Group(), arms = [-1, 1].map(s => { const p = new THREE.Group(); p.add(M(F.arm(s))); p.position.set(s * .82, 1.95, 0); return p; }); t.add(M(F.top)); body.add(b, t, ...arms); g.add(body);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.07, .06, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d5301f' })); band.position.y = 1.36; body.add(band); return { group: g, body, top: t, arms, band, core: ghost ? null : coreOf(body, .42, 5.5), r: 1.25 };
}
// 見くらべる杭。岩まで打ってあり、動かない。赤い印の高さは、フタエの帯と同じ
export function makeKugi() {
  const g = new THREE.Group(); g.add(solid([part(cyl(.11, .13, 3.2, 9), '#fbf8ee', { p: [0, .9, 0] }), part(cone(.14, .24, 9), '#fbf8ee', { p: [0, 2.6, 0] }), ...[0, 1, 2, 3].map(i => part(cyl(.118, .118, .05, 9), '#4c565c', { p: [0, .55 + i * .55, 0] }))], [0, 0, 0])); const m = new THREE.Mesh(merge([part(cyl(.17, .17, .13, 12), '#d5301f'), part(cone(.17, .4, 4), '#d5301f', { p: [0, 0, .32], r: [1.57, 0, 0] })]), new THREE.MeshBasicMaterial({ vertexColors: true })); m.position.y = 1.36; g.add(m); g.mark = m; return g;
}
export const makeSeat = () => solid([part(box(.9, .1, .42), '#8a6a48', { p: [0, .42, 0] }), ...[-.34, .34].map(x => part(box(.1, .42, .34), '#6b4a31', { p: [x, .2, 0] })), part(box(.34, .05, .26), '#a3372a', { p: [0, .5, 0] })], [0, 0, 0]);   // オキの腰かけと、その上の帳面
