// 第三部 第三章の、山の主・くずれた土・尾根の石・逃げる人々
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, sph, cyl, box, cone, tor, toon } from './models.js';
import { fbm, hash, smooth, paperize } from './world.js';
import { rawHeight, mudDepth } from './sato.js';
const dode = r => new THREE.DodecahedronGeometry(r), coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });

// 里の人たち。逃げる列に並ぶ
export const FOLK = [
  { hair: '#4a3b30', top: '#8c6f8a', legs: '#4b4a5a', belt: '#e6c66a', scale: .95, bun: 1 }, { hair: '#6b5a48', top: '#5f7a86', legs: '#4a4438', hat: '#d8c08a', scale: 1.05 },
  { hair: '#9a948a', top: '#7d7a5c', legs: '#4f473c', old: 1, stoop: 1, cane: 1, scale: .92 }, { hair: '#33271f', top: '#c98a4a', legs: '#555a6a', apron: '#f0e6cf', bun: 1, scale: .93 }, { hair: '#51402f', top: '#6f8f7a', legs: '#5a4a3a', band: '#fbf4e2', scale: .74 },
];

// ヤマナリ: 山そのもの。三本の大杉を背中にのせた、岩と土の大きなけもの
export function makeYama() {
  const g = new THREE.Group(), back = new THREE.Group(), head = new THREE.Group(); g.add(back, head); const B = [], R = (i, k = 1) => (Math.sin(i * 12.9 + k * 4.1) * 43758.5 % 1 + 1) % 1;
  B.push(part(sph(1, 22, 14), '#6b6250', { p: [0, .6, -4.6], s: [11.6, 6.6, 6.2] }), part(sph(1, 18, 12), '#78705d', { p: [-6.4, .6, -2.8], s: [4.6, 4.3, 4.2] }), part(sph(1, 18, 12), '#78705d', { p: [6.6, .6, -2.8], s: [4.6, 4.5, 4.2] }));
  for (let i = 0; i < 46; i++) { const a = R(i) * Math.PI, t = .25 + R(i, 2) * 1.1, x = Math.cos(a) * 11 * Math.sin(t), y = .6 + Math.cos(t) * 6.2, z = -4.6 + Math.sin(a) * 5.8 * Math.sin(t); B.push(part(dode(.55 + R(i, 3) * .8), ['#8c8474', '#7a7263', '#a1998a', '#6f7d55', '#5f7048'][i % 5], { p: [x, y, z], s: [1.2, .7, 1], r: [R(i, 4) * 3, R(i, 5) * 3, 0] })); }
  for (let i = 0; i < 12; i++) B.push(part(sph(1, 9, 6), i % 2 ? '#6f8a52' : '#5d7a49', { p: [-8 + i * 1.45, 4.4 + Math.sin(i * 1.3) * .8 + Math.sin(i / 11 * Math.PI) * 1.4, -2.6 - (i % 3) * 1.1], s: [1.7, .55, 1.4] }));   // 背中の苔
  back.add(mk(B));
  // 顔。ふだんは引っこみ、弱ると前へ垂れる
  const H = [part(dode(2.5), '#857c6a', { p: [0, 0, 0], s: [1.35, 1, 1.05], r: [.2, .3, 0] }), part(dode(1.7), '#948b78', { p: [0, .95, .7], s: [1.5, .7, 1], r: [0, 1, 0] }), part(dode(1.5), '#766d5c', { p: [0, -1.05, 1], s: [1.55, .62, 1.1] }), part(box(3.4, .24, .5), '#241a12', { p: [0, -.42, 2.32], r: [.1, 0, 0] })];
  for (const s of [-1, 1]) { H.push(part(sph(1, 10, 6), '#6f8a52', { p: [s * 1.35, 1.6, 1.2], s: [1.25, .4, .9], r: [0, 0, -s * .3] }), part(box(1.5, .5, .6), '#6a6152', { p: [s * 1.25, .95, 2.05], r: [0, -s * .25, -s * .28] })); for (let i = 0; i < 4; i++) H.push(part(cone(.13, 1.2 + i * .2, 5), '#6f5037', { p: [s * (.7 + i * .55), -1.7, 1.7 - i * .2], r: [Math.PI, 0, s * .12] })); }   // 根のひげ
  for (let i = 0; i < 6; i++) H.push(part(cone(.2, .5, 5), '#cfc6b2', { p: [-1.25 + i * .5, i % 2 ? -.22 : -.6, 2.5], r: [i % 2 ? Math.PI : 0, 0, 0] }));
  const eyes = new THREE.Group(); for (const s of [-1, 1]) { const e = mk([part(sph(.3, 10, 8), '#ffce5c', { p: [s * 1.2, .52, 2.3], s: [1.35, .72, .6] }), part(sph(.12, 8, 6), '#2a1a0e', { p: [s * 1.12, .5, 2.5], s: [.7, 1.4, .5] })], [0, 0, 0], coreMat); eyes.add(e); }
  head.add(mk(H), eyes); const core = mk([part(new THREE.OctahedronGeometry(.55), '#e8321c')], [0, 2.3, 2], coreMat); core.visible = false; head.add(core);
  const paw = s => { const L = [part(dode(1.75), '#7d7463', { s: [1.15, .8, 1.25] }), part(dode(1.2), '#8f8673', { p: [0, .75, -.8], s: [1.1, .8, 1.1] }), part(sph(1, 9, 6), '#66804c', { p: [0, 1.15, -.3], s: [1.2, .35, 1.1] })]; for (let i = -1; i <= 1; i++) L.push(part(dode(.62), '#938a77', { p: [i * .95, -.35, 1.75], s: [1, .75, 1.1] }), part(cone(.24, .75, 6), '#d9d0bc', { p: [i * .95, -.42, 2.45], r: [1.57, 0, 0] })); const m = mk(L); g.add(m); return m; };
  return { group: g, back, head, eyes, core, paws: [paw(-1), paw(1)] };
}
// 水がしみ出している所
export function makeSeep() {
  const g = new THREE.Group(), wet = new THREE.Mesh(new THREE.CircleGeometry(1.55, 22).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#31454d', transparent: true, opacity: .82, depthWrite: false })), ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fe0f5', transparent: true, opacity: .9, depthWrite: false, fog: false, side: THREE.DoubleSide })), drops = mk([0, 1, 2, 3, 4].map(i => part(sph(.13 + (i % 2) * .06, 8, 6), i % 2 ? '#bfeaf5' : '#8cc6d8', { p: [Math.cos(i * 1.26) * .5, .1, Math.sin(i * 1.26) * .5] })), [0, 0, 0], coreMat);
  wet.position.y = .1; ring.position.y = .16; wet.renderOrder = 2; ring.renderOrder = 3; g.add(wet, ring, drops); return { group: g, wet, ring, drops };
}
// ぬけた水
export function makeJet() {
  const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(.34, .2, 3.2, 10, 4, true).translate(0, 1.6, 0), new THREE.MeshBasicMaterial({ color: '#c6ecf6', transparent: true, opacity: .72, side: THREE.DoubleSide, depthWrite: false })), top = mk([0, 1, 2, 3, 4, 5].map(i => part(sph(.26, 8, 6), i % 2 ? '#e8fafd' : '#b9e4f0', { p: [Math.cos(i * 1.05) * .5, 3.1 - (i % 2) * .3, Math.sin(i * 1.05) * .5] })), [0, 0, 0], coreMat);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fc6d6', transparent: true, opacity: .75, depthWrite: false })); pool.position.y = .13; pool.renderOrder = 2; g.add(c, top, pool); g.k = 1; g.tick = (t, low) => { g.k += ((low ? .16 : 1) - g.k) * .12; const y = g.k * (1 + Math.sin(t * 13) * .07), s = .45 + g.k * .55; c.scale.set(s + Math.sin(t * 19) * .12, y, s + Math.cos(t * 17) * .12); top.rotation.y = t * 5; top.scale.setScalar(s); top.position.y = 3.1 * (y - s); }; return g;
}
export const makeRock = () => mk([part(dode(.95), '#8b8271', { s: [1.1, .95, 1] }), part(dode(.5), '#a39a88', { p: [.4, .5, .2] })]);
// 押してくる土の波
export const makeSurge = () => { const L = []; for (let i = 0; i < 20; i++) L.push(part(dode(.72 + (i % 3) * .16), ['#7a5f42', '#8a6c4a', '#6a5138'][i % 3], { p: [-10.5 + i * 1.1, .1, Math.sin(i * 2) * .22], s: [1, 1.15, .8], r: [i, i * 2, 0] })); return mk(L); };
// 尾根への道をふさぐ、笹の垣(第三章で開く)
export const makeShiba = () => { const L = []; for (let i = 0; i < 17; i++) L.push(part(cyl(.05, .06, 1.5 + (i % 3) * .2, 6), i % 2 ? '#8c6f49' : '#75593a', { p: [(i % 2) * .1, .65, -4 + i * .5], r: [(i % 3 - 1) * .07, 0, 0] })); for (const y of [.5, 1.05]) L.push(part(cyl(.045, .045, 8.3, 6), '#a58455', { p: [.12, y, 0], r: [1.57, 0, 0] })); return mk(L); };
// 尾根の古い石
export function makeOldStone() {
  const g = new THREE.Group(), L = [part(box(.62, 1.5, .5), '#a8a294', { p: [0, .7, 0], r: [.02, 0, .03] }), part(box(.56, .24, .44), '#b5afa1', { p: [.02, 1.5, 0], r: [0, 0, .05] }), part(sph(.5, 9, 6), '#6f8a52', { p: [-.2, 1.56, -.08], s: [.8, .32, .6] }), part(sph(.4, 9, 6), '#7f9a5f', { p: [.28, .2, .2], s: [.8, .6, .5] })]; for (let i = 0; i < 6; i++) L.push(part(dode(.22), '#8f897c', { p: [Math.cos(i) * .62, .06, Math.sin(i) * .5] }));
  g.add(mk(L)); const c = document.createElement('canvas'); c.width = 64; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#3a352c'; x.font = '700 27px "Zen Antique","Hiragino Mincho ProN",serif'; x.textAlign = 'center'; [...'ここは'].forEach((ch, i) => x.fillText(ch, 47, 40 + i * 33)); [...'うごかず'].forEach((ch, i) => x.fillText(ch, 17, 70 + i * 33)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, 1.22), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(-.01, .76, .285); m.rotation.set(.02, 0, .03); g.add(m); return g;
}
export const makeStake = () => mk([part(cyl(.08, .06, 1.25, 7), '#a27c54', { p: [0, .5, 0] }), part(box(.2, .26, .2), '#d5301f', { p: [0, 1.1, 0] })]);

// くずれた土。front 0から1で、山から里へ流れこむ
export function makeMud() {
  const X0 = -30, X1 = 40, Z0 = -72, Z1 = -8, S = 1, nx = (X1 - X0) / S, nz = (Z1 - Z0) / S, geo = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz).rotateX(-Math.PI / 2).translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2).toNonIndexed(), pos = geo.attributes.position, N = pos.count, G = new Float32Array(N), D = new Float32Array(N), T = new Float32Array(N), col = new Float32Array(N * 3), c = new THREE.Color(), C = ['#7b5d3f', '#93714d', '#5f4831', '#a4835c'].map(v => new THREE.Color(v)), memo = new Map();
  const at = (x, z) => { const k = x * 1000 + z; let v = memo.get(k); if (!v) { const scar = smooth(-45, -52, z) * smooth(-76, -62, z) * smooth(-4, 6, x) * (1 - smooth(34, 40, x)) * (.55 + fbm(x * .3, z * .3) * .5), d = Math.max(mudDepth(x, z), scar); memo.set(k, v = [rawHeight(x, z), d]); } return v; };
  for (let i = 0; i < N; i++) { const x = pos.getX(i), z = pos.getZ(i), [g, d] = at(x, z); G[i] = g; D[i] = d; T[i] = Math.min(1, Math.max(0, (z - Z0) / (Z1 - Z0) * .9 + (hash(Math.round(x / 3), 7) - .5) * .12)); }
  for (let i = 0; i < N; i += 3) { const x = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, z = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3, n = fbm(x * .22 + 9, z * .22); c.copy(C[0]).lerp(n > .5 ? C[1] : C[2], Math.min(1, Math.abs(n - .5) * 4)); if (hash(x, z) > .93) c.copy(C[3]); for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const m = new THREE.Mesh(geo, paperize(new THREE.MeshLambertMaterial({ vertexColors: true }), true)); m.receiveShadow = true; m.frustumCulled = false; const g = new THREE.Group(); g.add(m);
  // 土の上に残った丸太・石・屋根の板
  const L = []; for (let i = 0, n = 0; i < 200 && n < 34; i++) { const x = -13 + hash(i, 1) * 28, z = -44 + hash(i, 2) * 30, d = mudDepth(x, z); if (d < 1.6) continue; n++; const y = rawHeight(x, z) + d, a = hash(i, 3) * 6.3; if (n % 3 === 0) L.push(part(cyl(.2, .26, 3 + hash(i, 4) * 2, 7), '#7d553b', { p: [x, y + .1, z], r: [1.45, 0, a] })); else if (n % 3 === 1) L.push(part(dode(.5 + hash(i, 5) * .6), '#8b8478', { p: [x, y + .1, z], r: [a, a, 0] })); else L.push(part(box(1.5, .1, .7), i % 2 ? '#b79a63' : '#6b5a48', { p: [x, y + .12, z], r: [hash(i, 6) * .5, a, .2] })); }
  const junk = mk(L); g.add(junk);
  g.flow = f => { for (let i = 0; i < N; i++) { const k = Math.min(1, Math.max(0, (f * 1.3 - T[i]) / .24)), d = D[i], e = d < .06 ? -.6 : -.6 + (d + .6) * (k * (1 + Math.sin(k * Math.PI) * .45)); pos.setY(i, G[i] + e); } pos.needsUpdate = true; geo.computeVertexNormals(); junk.visible = f >= 1; }; g.flow(1); return g;
}
