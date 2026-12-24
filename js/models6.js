// 第二部 第二章の敵・堤・渡り石・小物
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid, sph, cyl, box, cone, tor } from './models.js';
import { paperize } from './world.js';
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
export const BLUE = '#1f6f9a', RED = '#c8402c';
const fogMat = o => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: o, emissive: '#5a6a70', emissiveIntensity: .35 });
// 霧の体。面(おもて)の色だけが違う
function ghost(s, c, body, mask) {
  const g = new THREE.Group(), f = '#eef3f2', f2 = '#cfdcdf'; g.add(mk([part(sph(.62, 12, 9), f, { p: [0, 1.25, 0] }), part(cyl(.5, .95, 1.1, 12), f, { p: [0, .72, 0] }), ...[0, 1, 2, 3, 4, 5].map(i => part(sph(.34, 8, 6), i % 2 ? f2 : f, { p: [Math.cos(i * 1.05) * .74, .2, Math.sin(i * 1.05) * .74] })), ...[-1, 1].map(k => part(cone(.3, 1.1, 8), f2, { p: [k * .82, .95, .1], r: [0, 0, k * 2.3] }))], [0, 0, 0], body));
  g.add(mk([part(sph(.42, 14, 10), c, { p: [0, 1.36, .44], s: [1, 1.18, .42] }), part(sph(.34, 14, 10), '#f7f1e2', { p: [0, 1.34, .55], s: [1, 1.14, .3] }), ...[-1, 1].map(k => part(box(.17, .045, .05), '#1d1a16', { p: [k * .13, 1.42, .66], r: [0, 0, k * -.18] })), part(sph(.05, 8, 6), c, { p: [0, 1.17, .65], s: [1.3, .8, .5] }), ...[-1, 1].map(k => part(sph(.035, 6, 6), c, { p: [k * .13, 1.56, .63], s: [1.5, .7, .5] }))], [0, 0, 0], mask)); g.scale.setScalar(s); return g;
}
// ウツシ: 影のある本物と、ずれて見える写し
export function makeUtsu() {
  const g = new THREE.Group(), body = ghost(.78, BLUE, fogMat(.95), undefined), twin = ghost(.78, RED, fogMat(.42), fogMat(.55)); twin.traverse(o => { o.castShadow = false; });
  const shade = new THREE.Mesh(new THREE.CircleGeometry(.72, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#26231d', transparent: true, opacity: .42, depthWrite: false })); shade.position.y = .07; g.add(body, twin, shade); return { group: g, body, twin, shade, core: coreOf(g, .19, 1.95), r: .62 };
}
// フタエ: 青い面と赤い面が48cmずれて重なる霧の主
export function makeFutae() {
  const g = new THREE.Group(), blue = ghost(2.3, BLUE, fogMat(.9)), red = ghost(2.3, RED, fogMat(.72)); g.add(blue, red); return { group: g, blue, red, core: coreOf(g, .5, 5.2), r: 1.9 };
}
// 文字の札
export function makeLabel(lines, color = '#1d1a16', bg = '#fbf6e6', w = 256, h = 128) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), rows = [].concat(lines); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = '#26231d'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; const s = Math.min(h / rows.length * .72, w / Math.max(...rows.map(r => r.length)) * 1.45); x.font = `900 ${s}px "Zen Kaku Gothic New",sans-serif`; rows.forEach((r, i) => { x.fillStyle = r[0] === '島' ? RED : r[0] === '町' ? BLUE : color; x.fillText(r, w / 2, h * (i + .5) / rows.length + 3); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 渡り石。頭の高さが彫ってある
export function makeStep(h, text) {
  const g = new THREE.Group(), P = []; for (let y = 0, i = 0; y < h; i++) { const t = Math.min(.5, h - y), k = 1 - y / Math.max(h, 1.4); P.push(part(new THREE.CylinderGeometry(1.45 + k * 1.05, 1.62 + k * 1.15, t, 9), i % 2 ? '#8c877c' : '#9c968a', { p: [0, y + t / 2, 0], r: [0, i * .5, 0] })); y += t; } P.push(part(new THREE.CylinderGeometry(1.4, 1.4, .05, 18), '#b9b3a4', { p: [0, h + .01, 0] })); g.add(solid(P, [0, 0, 0]));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: makeLabel(text, BLUE), fog: false })); s.scale.set(1.7, .85, 1); s.position.y = h + 2.5; g.add(s);
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.7, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false })); halo.position.y = h + .1; halo.renderOrder = 4; halo.visible = false; g.add(halo); return { group: g, halo, sign: s };
}
// 土のうの堤。stations: [{x,z,a,y0,sec}] a は堤の向き。section ごとに上の二段をあとから積む
export function makeSacks(stations, top, add) {
  const geo = part(sph(1, 7, 4), '#ffffff', { s: [.5, .15, .32] }), mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), LH = .25, low = [], ups = { m1: [], m2: [], m3: [], m4: [] }, r = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  const put = (list, s, i, y, off, k) => list.push([s.x + Math.cos(s.a) * off, y, s.z - Math.sin(s.a) * off, s.a + Math.PI / 2 + (r(i, k) - .5) * .3, k]);
  stations.forEach((s, i) => { const n = Math.max(1, Math.ceil((top - s.y0) / LH)); for (let j = 0; j < n; j++) { const y = top - LH * (j + .5), w = .3 + j * .23; put(low, s, i, y, w, j * 3); put(low, s, i, y, -w, j * 3 + 1); if (!j) put(low, s, i, y + .02, 0, 2); } for (let j = 0; j < add; j++) for (const o of j ? [-.18, .2] : [-.36, 0, .36]) put(ups[s.sec], s, i, top + LH * (j + .5), o, 40 + j * 5 + o); });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color(), g = new THREE.Group(), tones = ['#cdbb93', '#c0ac82', '#d8c8a2', '#b7a57e'];
  const inst = list => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z, a, k], i) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromAxisAngle(U, a), S)); m.setColorAt(i, C.set(tones[Math.floor(r(i, k) * 4)])); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
  inst(low); const up = {}; for (const k in ups) { up[k] = inst(ups[k]); up[k].visible = false; up[k].full = ups[k].length; } return { group: g, up };
}
// 高さの印。伝え方で見た目が変わる
export function makeBoard(kind, lines) {
  const g = new THREE.Group(), P = [part(box(.12, 1.9, .12), '#6b4a31', { p: [0, .95, 0] })]; if (kind === 'sen') P.push(part(box(1.9, .12, .1), '#d5301f', { p: [0, 1.5, 0] }), part(box(.12, 1.9, .12), '#6b4a31', { p: [1, .95, 0] }), part(box(.12, 1.9, .12), '#6b4a31', { p: [-1, .95, 0] })); g.add(solid(P, [0, 0, 0]));
  if (kind !== 'sen') { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .75), new THREE.MeshBasicMaterial({ map: makeLabel(lines), side: THREE.DoubleSide })); b.position.set(0, 1.55, .08); const b2 = b.clone(); b2.rotation.y = Math.PI; b2.position.z = -.08; g.add(b, b2); } return g;
}
// 小物: 灯り、石を引いた溝、縄、下げ振り
export const makeTorch = () => { const g = new THREE.Group(); g.add(solid([part(cyl(.04, .05, 1.7, 6), '#5b4632', { p: [0, .85, 0] })], [0, 0, 0])); const l = new THREE.Mesh(new THREE.BoxGeometry(.28, .36, .28), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: '#ffb04a', transparent: true, opacity: .55, depthWrite: false, fog: false })); l.position.y = h.position.y = 1.85; h.scale.setScalar(2.6); g.add(l, h); return g; };
let gl; const glow = () => { if (gl) return gl; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); return gl = new THREE.CanvasTexture(c); };
export function makeGroove(pts, height) {   // 地面に沿う帯
  const v = [], col = [], c1 = new THREE.Color('#7d6847'), c2 = new THREE.Color('#e0cda0'), q = (x, z, o) => [x, height(x, z) + o, z]; const L = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .5); for (let j = 0; j < n; j++) L.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } L.push(pts.at(-1));
  const N = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (.85 + .22 * Math.sin(i * .9)) * Math.min(1, (L.length - i) / 5 + .1); return [-(b[1] - a[1]) / d * w, (b[0] - a[0]) / d * w]; });
  for (let i = 1; i < L.length; i++) for (const [o0, o1, c, y0, y1] of [[-.42, .42, c1, .04, .04], [-.8, -.42, c2, .03, .13], [.42, .8, c2, .13, .03]]) { const at = (k, o, y) => q(L[k][0] + N[k][0] * o, L[k][1] + N[k][1] * o, y), A = at(i - 1, o0, y0), B = at(i - 1, o1, y1), C = at(i, o0, y0), D = at(i, o1, y1); v.push(...A, ...B, ...C, ...B, ...D, ...C); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}
export const makeRope = () => solid([...[...Array(9)].map((_, i) => part(tor(.2, .055, 3.4), i % 2 ? '#a8905f' : '#8f7a50', { p: [Math.sin(i * 1.1) * .2, .07 + (i % 3) * .05, i * .2 - .8], r: [1.4, 0, i * .8] })), ...[0, 1, 2, 3].map(i => part(sph(.09, 6, 5), '#e8e2d2', { p: [Math.sin(i * 2) * .24, .16, i * .38 - .6] }))], [0, 0, 0]);
export const makePlumb = () => solid([part(cone(.15, .5, 10), '#d9a83e', { p: [0, .3, 0], r: [Math.PI, 0, 0] }), part(cyl(.15, .15, .14, 10), '#c08f2c', { p: [0, .61, 0] }), part(cyl(.05, .05, .12, 8), '#8a6420', { p: [0, .74, 0] }), part(cyl(.012, .012, .8, 4), '#f3ead0', { p: [.16, .96, 0], r: [0, 0, -.8] })], [0, 0, 0]);
