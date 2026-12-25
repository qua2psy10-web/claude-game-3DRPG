// 第四部 第一章の人物・紙の景色・敵・主・小物
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { flora, house } from './world.js';
import { bake, paint, card, disc, brace, TOGE } from './toge.js';
import { mk, solid, sph, cyl, box, cone, tor, makeBridge, PEOPLE } from './models.js';
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
Object.assign(PEOPLE, {
  hayate: { hair: '#2c2622', top: '#f0e6cf', vest: '#c23b2a', legs: '#3f4b66', band: '#fdfaf0', pack: 1, belt: '#2f6f8f', scale: 1, brow: -.14 },
});
const still = paint(), sweep = paint(true), both = paint(false, { side: THREE.DoubleSide });
const THIN = .024, mesh = (g, mat = still, cast = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; return m; };
const V = (x, y, z) => new THREE.Vector3(x, y, z), tube = (pts, r, n = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7);
// 裏の、小さな字
export function makeWord(text, w = .9) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#5b5346'; x.font = '600 62px "Klee One","Hiragino Mincho ProN",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 66, 240);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.y = Math.PI; m.renderOrder = 3; return m;
}

// ---- 道ばたの絵の木と、絵の山 ----
const treeGeo = src => merge([bake(src, THIN), brace(1.7, .75)]);
export function makeFlats(height) {
  const g = new THREE.Group(), src = { pine: flora.conifer(), sakura: flora.round('#f0a9ba', '#f9ccd6', '#e78fa6'), maple: flora.round('#dc5a28', '#ee8a34', '#c4401f'), broad: flora.round('#6fae3e', '#93c94f', '#4f9238') }, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  for (const k in src) { const l = TOGE.flats[k], im = new THREE.InstancedMesh(treeGeo(src[k]), sweep, l.length); l.forEach((o, i) => im.setMatrixAt(i, m.compose(V(o.x, height(o.x, o.z) - .06, o.z), q.setFromAxisAngle(up, o.y), V(o.s * 1.15, o.s * 1.25, o.s)))); g.add(im); }
  const fuji = card([[[[-9, 0], [-6, 1.6], [-3.4, 4.4], [-1.3, 8.2], [-.5, 8.7], [.4, 8.5], [1.2, 8.3], [3.3, 4.6], [6, 1.7], [9, 0]], '#4f86b8'], [[[-1.3, 8.2], [-.5, 8.7], [.4, 8.5], [1.2, 8.3], [2.5, 6], [1.7, 5.4], [1.1, 6.1], [.4, 4.9], [-.3, 6], [-1.1, 5], [-1.7, 5.9], [-2.6, 5.7]], '#fbf8ee'], [[[-9, 0], [-6, 1.6], [-4.2, 2.1], [-1.4, 1.3], [1.6, 2], [4.4, 1.2], [6.2, 1.6], [9, 0]], '#6fa35a'], ...[-6.4, -4.6, -.6, 2.8, 5.6].map((x, i) => [disc(x, .75 + (i % 2) * .2, .8, 14, 1.2), i % 2 ? '#f0a9ba' : '#7fb84e'])]);
  g.peaks = TOGE.peaks.map(p => { const o = mesh(merge([fuji, brace(5, 2.4)]), sweep, false); o.position.set(p.x, height(p.x, p.z) - .5, p.z); o.rotation.y = p.dir; o.scale.setScalar(p.s); g.add(o); return o; }); return g;
}
// 地図の道。黄土色の帯が、地面に描いてある
export function makeRoad(lines, height) {
  const v = [], c = [], ix = [], col = new THREE.Color('#dcb26c'), edge = new THREE.Color('#b98a48');
  for (const l of lines) {
    const pts = new THREE.CatmullRomCurve3(l.map(([x, z]) => V(x, 0, z)), false, 'catmullrom', .3).getPoints(Math.round(l.length * 14)), b0 = v.length / 3;
    pts.forEach((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)], a = Math.atan2(q.x - o.x, q.z - o.z), w = .95; for (const [s, e] of [[-1, 1], [-.82, 1], [-.82, 0], [.82, 0], [.82, 1], [1, 1]]) { const x = p.x + Math.cos(a) * w * s, z = p.z - Math.sin(a) * w * s; v.push(x, Math.max(height(x, z), height(p.x, p.z) - .12) + .1, z); const k = e ? edge : col; c.push(k.r, k.g, k.b); } if (i) { const k = b0 + i * 6; for (const j of [0, 2, 4]) ix.push(k - 6 + j, k - 5 + j, k + j, k - 5 + j, k + 1 + j, k + j); } });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); const m = new THREE.Mesh(g, paint(true, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, false)); m.renderOrder = 1; return m;
}
// つづきの道が描いてある、大きな板。まっすぐ歩くと、ぶつかる
export function makeWall() {
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); const R = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]];
  const L = [[R(0, 0, 6.4, 4.3), '#bfe0e6'], [R(0, 2.9, 6.4, 1.4), '#8cc3da'], [[[-3.2, 1.5], [-2, 2.7], [-.7, 1.9], [.5, 3.1], [1.9, 2], [3.2, 2.5], [3.2, 1.3], [-3.2, 1.3]], '#5b8fb5'], [[[-3.2, 0], [3.2, 0], [3.2, 1.7], [1.5, 1.95], [-.4, 1.7], [-3.2, 1.9]], '#7db352'], [[[-1.05, 0], [1.05, 0], [.36, 1], [.5, 1.45], [.22, 1.72], [.06, 1.72], [.22, 1.4], [-.12, 1]], '#dcb26c']];
  for (const [x, y, s, c] of [[-2.4, .5, 1, 0], [-1.6, 1.05, .62, 1], [-.85, 1.4, .36, 2], [2.3, .45, 1, 1], [1.5, 1, .62, 2], [.95, 1.42, .34, 0], [-2.95, 1.3, .5, 2], [2.9, 1.35, .5, 0]]) L.push([R(x, y, .12 * s, .7 * s), '#6b4a31'], [disc(x, y + 1.02 * s, .52 * s, 14, 1.15), ['#f0a9ba', '#e2662c', '#6fae3e'][c]], [disc(x - .16 * s, y + 1.14 * s, .26 * s, 12), ['#f9d0da', '#f19a48', '#97cc55'][c]]);
  L.push([disc(1.9, 3.7, .32), '#e8553a']); tilt.add(mesh(merge([card(L), brace(3.2, 1.3)]))); const w = makeWord('みち'); w.position.set(-2.3, .55, -.03); tilt.add(w); g.tilt = tilt; return g;
}

// ---- 五つの場所。正面(+z)から見た姿は、どれも同じ塗り ----
export function makeShimizu() {
  const L = [part(cyl(.95, .8, .75, 9), '#9b9485', { p: [0, .37, .5] }), part(cyl(.78, .78, .06, 14), '#5fb4c9', { p: [0, .74, .5] }), part(sph(1.1, 7, 5), '#8a8478', { p: [-.7, .7, -.7], s: [1.2, 1.1, .8] }), part(sph(.8, 6, 5), '#a59d8e', { p: [.9, .5, -.6] }), part(cyl(.1, .1, 1.7, 8), '#7fb04a', { p: [0, 1.42, -.1], r: [1.15, 0, 0] }), part(cyl(.05, .05, .52, 6), '#8fdcea', { p: [0, .98, .66] }), part(box(1.3, .1, 1), '#7a4a32', { p: [-.7, 2.55, -.6], r: [0, 0, 0] }), part(cone(1.05, .6, 4), '#a8402c', { p: [-.7, 2.88, -.6], r: [0, .785, 0] }), part(box(.72, .7, .55), '#d9b988', { p: [-.7, 2.12, -.6] }), part(box(.24, .4, .04), '#5b3f2a', { p: [-.7, 2.06, -.31] }), part(cyl(.04, .04, .8, 6), '#c79c5f', { p: [.75, .86, .62], r: [0, 0, 1.2] }), part(cyl(.12, .1, .16, 8), '#c79c5f', { p: [.36, .82, .66] }), ...[0, 1, 2, 3].map(i => part(sph(.2, 6, 5), i % 2 ? '#86b04a' : '#6b9438', { p: [Math.cos(i * 1.7) * 1.2, .12, .4 + Math.sin(i * 1.7) * .8], s: [1.3, .6, 1] }))];
  const g = new THREE.Group(); g.add(mesh(bake(merge(L)))); return g;
}
export function makeKoya() {   // 紙の山小屋と、その裏にほんとうにある物
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); const h = house('#ecd9b4', '#8a4f34', 5.4, 3.8);
  const L = [h, part(box(1.5, 1.7, .1), '#ffd873', { p: [-.6, 1.05, 1.94] }), part(box(.08, 1.7, .14), '#6b4a31', { p: [-.6, 1.05, 1.95] }), part(box(1.5, .08, .14), '#6b4a31', { p: [-.6, 1.1, 1.95] }), part(sph(.27, 10, 8), '#e8553a', { p: [2.1, 1.75, 2.1], s: [1, 1.25, 1] }), part(box(1.9, .5, .08), '#f3e3b8', { p: [-.6, 2.45, 2.1] }), ...[0, 1, 2, 3].map(i => part(sph(.34 + i * .13, 9, 7), '#fbf8ee', { p: [1.5 + i * .36, 4.1 + i * .55, -.4], s: [1.25, .8, 1] })), part(cyl(.2, .2, 1, 8), '#8f867a', { p: [1.4, 3.5, -.4] })];
  tilt.add(mesh(merge([bake(merge(L), .014), brace(3, 1.1)]))); const w = makeWord('たぶん', 1.1); w.position.set(1.7, .8, -.06); tilt.add(w); g.tilt = tilt;
  const real = g.real = mesh(bake(merge([...[...Array(9)].map((_, i) => part(new THREE.DodecahedronGeometry(.42 + (i % 3) * .1), i % 2 ? '#8f867a' : '#a59b8c', { p: [-2.7 + i * .52, .25 + (i > 1 && i < 6 ? .12 : 0), -2.7 + Math.sin(i) * .15] })), ...[0, 1, 2, 3].map(i => part(new THREE.DodecahedronGeometry(.4), '#9b9284', { p: [-2.8, .22, -2.2 + i * .55] })), part(cyl(.72, .82, .8, 9), '#8a6a54', { p: [1.2, .4, -2.4] }), part(cyl(.42, .42, .06, 10), '#2b2420', { p: [1.2, .81, -2.4] }), part(box(.5, .36, .1), '#2b2420', { p: [1.2, .24, -1.6] }), ...[0, 1, 2].map(i => part(sph(.16, 6, 5), '#7fa04c', { p: [-1.4 + i * .9, .1, -2.1], s: [1.4, .6, 1] }))]))); g.add(real); return g;
}
const jizo = () => [part(cyl(.24, .3, .82, 9), '#a39d92', { p: [0, .55, 0] }), part(box(.72, .16, .6), '#8b8579', { p: [0, .08, 0] }), part(sph(.24, 12, 9), '#b5afa3', { p: [0, 1.16, 0] }), part(cone(.22, .34, 3), '#d5402a', { p: [0, .86, .17], r: [.12, Math.PI, Math.PI], s: [1.3, 1, .5] }), part(tor(.2, .035), '#d5402a', { p: [0, .98, 0], r: [1.57, 0, 0] }), part(cone(.44, .24, 12), '#dcbf82', { p: [0, 1.42, 0] }), ...[-1, 1].map(s => part(box(.09, .02, .03), '#4a453d', { p: [s * .08, 1.17, .225] })), part(box(.06, .015, .03), '#4a453d', { p: [0, 1.07, .22] })];
export const JIZO = [-2.7, -1.8, -.9, 0, .9, 1.8, 2.7];   // 七つ並ぶ。紙なのは一つだけ
export function makeJizo(fake) {
  const g = new THREE.Group(), real = bake(merge(jizo())), flat = merge([bake(merge(jizo()), .04), brace(.9, .4)]); g.list = JIZO.map((x, i) => { const m = mesh(i === fake ? flat : real); m.position.set(x, 0, 0); g.add(m); return m; }); return g;
}
export function makeMatsu() {   // できすぎた形の、ほんものの松
  const G1 = '#3f7d3a', G2 = '#5b9a47', pad = (x, y, z, r, c = G1) => [part(sph(r, 11, 7), c, { p: [x, y, z], s: [1.5, .42, 1.15] }), part(sph(r * .7, 9, 6), G2, { p: [x + r * .15, y + r * .24, z + r * .1], s: [1.45, .4, 1.1] })];
  const L = [part(tube([[0, -.2, 0], [.25, 1, 0], [.1, 2.1, .1], [-.5, 3.2, 0], [-.35, 4.4, -.1], [.25, 5.5, 0]], .3, 20), '#8a5a3c'), part(tube([[.1, 2.1, .1], [1, 2.9, .3], [2, 3.2, .5]], .14), '#8a5a3c'), part(tube([[-.45, 3, 0], [-1.4, 3.6, -.3], [-2.3, 3.8, -.4]], .13), '#8a5a3c'), part(tube([[-.35, 4.3, -.1], [.5, 4.7, -.6], [1.3, 4.9, -.9]], .11), '#8a5a3c'), ...[0, 1, 2, 3, 4].map(i => part(cone(.22, .9, 5), '#7a4c32', { p: [Math.cos(i * 1.26) * .38, .12, Math.sin(i * 1.26) * .38], r: [Math.sin(i * 1.26) * -.9, 0, Math.cos(i * 1.26) * .9] })), ...pad(2, 3.5, .5, .95), ...pad(-2.3, 4.1, -.4, 1), ...pad(1.35, 5.2, -.9, .85), ...pad(-.9, 5.1, .5, .8), ...pad(.25, 6.1, 0, 1.15), part(tor(.42, .06), '#e3cf9a', { p: [.24, 1, 0], r: [1.5, 0, 0] }), ...[0, 1, 2].map(i => part(box(.14, .34, .02), '#fdfaf0', { p: [.24 + Math.sin(i * 1 - 1) * .46, .78, Math.cos(i * 1 - 1) * .46], r: [0, i - 1, 0] }))];
  const g = new THREE.Group(); g.add(mesh(bake(merge(L)))); g.scale.setScalar(1.12); return g;
}
// 紙の大橋。谷戸の橋を、横から見た姿のまま、紙一枚の厚さにつぶした物
export function makePaperBridge(type) {
  const b = makeBridge(type || 'girder').group, L = []; b.updateMatrixWorld(true); b.traverse(o => { if (!o.isMesh) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); L.push(g); });
  const geo = merge(L); geo.translate(0, 0, 10); geo.rotateY(-Math.PI / 2); const g = new THREE.Group(), m = mesh(bake(geo, .013)); m.rotation.y = Math.PI / 2; g.add(m); const w = makeWord('たぶん', 1.3); w.rotation.y = -Math.PI / 2; w.position.set(-.09, .5, 11); g.add(w); return g;
}

// ---- 敵 ----
// ヒラリ: 紙のきつね。正面はするりとかわし、横から打つと破れる
export function makeHirari() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const grow = (l, k = 1.09, dy = -.03) => l.map(([x, y]) => [x * k, y * k + dy]);
  const head = [[-.2, .82], [-.44, 1.02], [-.42, 1.52], [-.2, 1.28], [.2, 1.28], [.42, 1.52], [.44, 1.02], [.2, .82]], robe = [[-.42, 0], [.42, 0], [.3, .84], [-.3, .84]], tail = [[.3, .1], [.72, .3], [.86, .8], [.7, 1.16], [.62, .74], [.34, .4]];
  const L = [[grow(tail, 1.08), '#fdfaf0'], [grow(robe, 1.1), '#fdfaf0'], [grow(head, 1.1, -.08), '#fdfaf0'], [tail, '#e98a3a'], [[[.6, .82], [.78, .92], [.7, 1.12], [.62, .9]], '#fff6e2'], [robe, '#3f7fae'], [[[-.12, 0], [.12, 0], [.04, .84], [-.04, .84]], '#f0c35a'], [head, '#ef9440'], [[[-.36, 1.12], [-.36, 1.38], [-.24, 1.24]], '#7a3a22'], [[[.36, 1.12], [.24, 1.24], [.36, 1.38]], '#7a3a22'], [[[-.2, .84], [0, .8], [.2, .84], [.12, 1.02], [-.12, 1.02]], '#fff6e2'], [disc(-.17, 1.1, .055, 10), '#1d1a16'], [disc(.17, 1.1, .055, 10), '#1d1a16'], [disc(0, .94, .045, 8), '#1d1a16'], [[[-.3, 1.0], [-.2, 1.02], [-.3, 1.05]], '#d5402a'], [[[.3, 1.0], [.3, 1.05], [.2, 1.02]], '#d5402a']];
  body.add(mesh(card(L, 1), new THREE.MeshBasicMaterial({ vertexColors: true }))); const back = mesh(card([[grow(head, 1.1, -.08), '#ece5d3']]).rotateY(Math.PI), new THREE.MeshBasicMaterial({ vertexColors: true })); body.add(back); return { group: g, body, core: coreOf(g, .18, 1.86), r: .55 };
}
// スミハネ: 筆からはねた墨。墨の玉を投げてくる
export function makeSumi() {
  const g = new THREE.Group(), body = mk([part(sph(.52, 16, 12), '#2c3140', { p: [0, .5, 0], s: [1.08, .92, 1.04] }), part(cone(.3, .62, 10), '#2c3140', { p: [0, 1.08, -.06], r: [-.25, 0, 0] }), part(cone(.12, .3, 8), '#5a6c94', { p: [-.05, 1.42, -.17], r: [-.7, 0, .2] }), part(sph(.13, 8, 6), '#6f82ab', { p: [-.24, .84, .3], s: [1.3, .7, .5] }), ...[-1, 1].flatMap(s => [part(sph(.14, 10, 8), '#fdfaf0', { p: [s * .19, .62, .42] }), part(sph(.065, 8, 6), '#1d1a16', { p: [s * .19, .61, .545] })]), part(sph(.09, 8, 6), '#d5402a', { p: [0, .38, .5], s: [1.2, .6, .5] }), ...[0, 1, 2, 3, 4].map(i => part(sph(.12, 7, 5), '#2c3140', { p: [Math.cos(i * 1.26 + .6) * .58, .1, Math.sin(i * 1.26 + .6) * .55], s: [1.2, .7, 1.2] }))]);
  g.add(body); return { group: g, body, core: coreOf(g, .18, 1.78), r: .6 };
}
// カキワリ: 山の絵の顔をした、大きな書き割り。裏は白い紙と木の枠
export function makeKakiwari() {
  const g = new THREE.Group(), roll = new THREE.Group(), tilt = new THREE.Group(); g.add(roll); roll.add(tilt); const plain = new THREE.MeshBasicMaterial({ vertexColors: true });
  const M = [[-2.8, 0], [-2.75, 1.3], [-2.1, 2.5], [-1.35, 3.7], [-.75, 4.75], [-.25, 5.15], [.3, 5.05], [.85, 4.6], [1.5, 3.5], [2.2, 2.4], [2.75, 1.25], [2.8, 0]], eye = s => [[disc(s * .8, 2.5, .52, 20, 1.05), '#fdfaf0'], [disc(s * .7, 2.44, .25, 16), '#1d1a16'], [disc(s * .62, 2.54, .08, 10), '#fdfaf0'], [[[s * .1, 2.9], [s * 1.5, 3.42], [s * 1.45, 3.12], [s * .18, 2.66]].slice()[s > 0 ? 'slice' : 'reverse'](), '#1f2a44']];
  const yama = [[M, '#3f7fb5'], [[[-1.35, 3.7], [-.75, 4.75], [-.25, 5.15], [.3, 5.05], [.85, 4.6], [1.5, 3.5], [1, 3.75], [.72, 3.3], [.3, 3.85], [-.1, 3.4], [-.5, 3.9], [-.9, 3.4]], '#fdfaf0'], [[[-2.8, 0], [-2.75, 1.3], [-2, 1.05], [-1.2, .62], [0, .5], [1.2, .62], [2, 1.05], [2.75, 1.25], [2.8, 0]], '#5f9f4b'], ...[-1, 1].flatMap(eye), [[[-1.15, 1.7], [-.6, 1.9], [0, 1.82], [.6, 1.9], [1.15, 1.7], [.75, 1.06], [0, .86], [-.75, 1.06]], '#b8301f'], ...[-.72, -.24, .24, .72].map(x => [[[x - .2, 1.83], [x + .2, 1.83], [x, 1.5]], '#fdfaf0']), ...[-1, 1].map(s => [disc(s * 1.62, 1.95, .28, 14, 1.2), '#ef8f86']), ...[-2.2, -1.5, 1.6, 2.3].flatMap((x, i) => [[[[x - .06, .1], [x + .06, .1], [x + .06, .6], [x - .06, .6]], '#6b4a31'], [disc(x, .82, .36, 12, 1.1), i % 2 ? '#f0a9ba' : '#3f7d3a']])];
  const face = mesh(card(yama), plain), still = mesh(card(yama.filter((_, i) => i < 3 || i > 17)), plain); face.visible = false; tilt.add(face, still); const rim = []; M.forEach(([x, y], i) => { const [p, q] = M[(i + 1) % M.length], l = Math.hypot(p - x, q - y); rim.push(part(box(l + .1, .13, .2), '#d9b27a', { p: [(x + p) / 2, (y + q) / 2, -.07], r: [0, 0, Math.atan2(q - y, p - x)] })); });
  rim.push(part(box(.16, 4.6, .12), '#b58a58', { p: [0, 2.3, -.1] }), part(box(5, .16, .12), '#b58a58', { p: [0, 1.25, -.1] }), part(box(3.2, .16, .12), '#b58a58', { p: [0, 3, -.1] }), ...[-1, 1].flatMap(s => [part(box(.14, 3.2, .14), '#a97a48', { p: [s * 1.3, 1.5, -.72], r: [.4, 0, 0] }), part(box(.5, .3, .9), '#8f6640', { p: [s * 1.7, .12, 0] })])); tilt.add(mesh(bake(merge(rim)), plain)); const w = makeWord('たぶん', 1.3); w.position.set(-1.1, 2, -.05); tilt.add(w);
  const core = coreOf(g, .4, 1.7); return { group: g, roll, tilt, core, look: v => { face.visible = v; still.visible = !v; }, r: 1.5 };
}
export const makeWave = () => { const L = [], S = []; for (let i = 0; i <= 10; i++) S.push([-2.6 + i * .52, .75 + (i % 2) * .5]); L.push([[[-2.6, 0], ...S, [2.6, 0]].reverse(), '#fdfaf0'], [[[-2.6, 0], ...S.map(([x, y]) => [x, y - .16]), [2.6, 0]].reverse(), '#2f78a8'], [[[-2.6, 0], ...S.map(([x, y], i) => [x, y * .5 - .02 * (i % 3)]), [2.6, 0]].reverse(), '#69b3cc']); return mesh(merge([card(L), card([L[0]]).rotateY(Math.PI)]), new THREE.MeshBasicMaterial({ vertexColors: true })); };
export const makeInk = () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#232734', transparent: true, opacity: .85, depthWrite: false })); m.visible = false; m.renderOrder = 2; return m; };
export const makeDrop = () => mk([part(sph(.26, 10, 8), '#2c3140', { s: [1, 1.15, 1] })]);

// ---- 谷の知らせ ----
export const makeFuda = () => { const g = new THREE.Group(); g.add(solid([...[-1, 1].map(s => part(cyl(.07, .08, 2.3, 7), '#7d5a3d', { p: [s * .85, 1.1, 0] })), part(box(2.2, 1.1, .09), '#ead8ae', { p: [0, 1.6, .06] }), part(box(2.5, .12, .3), '#8f6640', { p: [0, 2.24, .04] })], [0, 0, 0])); const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.textAlign = 'center'; x.fillStyle = '#b8301f'; x.font = '700 46px "Klee One","Hiragino Mincho ProN",serif'; x.fillText('はし なし', 128, 56); x.fillStyle = '#26231d'; x.font = '600 30px "Klee One","Hiragino Mincho ProN",serif'; x.fillText('← 下の道へ', 128, 102); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.02), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(0, 1.6, .112); g.add(m); return g; };
export const makeRope = () => solid([...[-2.4, -.8, .8, 2.4].map(x => part(cyl(.07, .08, 1.2, 7), '#7d5a3d', { p: [x, .55, 0] })), ...[.55, .95].map(y => part(cyl(.045, .045, 5, 6), '#d5402a', { p: [0, y, 0], r: [0, 0, 1.57] })), ...[-1.6, 0, 1.6].map(x => part(box(.24, .42, .02), '#fdfaf0', { p: [x, .74, .05] }))], [0, 0, 0]);
export const makeCairn = () => solid([part(new THREE.DodecahedronGeometry(.42), '#8f867a', { p: [0, .25, 0], s: [1.2, .7, 1] }), part(new THREE.DodecahedronGeometry(.32), '#a59b8c', { p: [.03, .66, 0], s: [1.15, .7, 1] }), part(new THREE.DodecahedronGeometry(.23), '#b8b0a0', { p: [-.02, .98, 0], s: [1.1, .7, 1] }), part(sph(.13, 8, 6), '#d5402a', { p: [0, 1.2, 0] })], [0, 0, 0]);
