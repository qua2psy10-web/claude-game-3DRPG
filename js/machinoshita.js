// 第五部 第三章の二つの土地。町の下にあいた、水の抜けたすき間「soko」と、地図の最後の白い所「shiro」
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, paperize, height, groundY } from './world.js';
const C = n => new THREE.Color(n), hyp = Math.hypot, box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n);

// ---- 町の下 ----
export const ARENA7 = { x: 0, z: 0, r: 10.6 };
export const KUCHI = [[-7.6, -7.6], [8.8, -6.2], [2.2, 10.4]];                                      // 三つの井戸の口の真下
export const WARE = [...Array(6)].map((_, i) => ({ x: Math.cos(i * 1.047 + .4) * 6.2, z: Math.sin(i * 1.047 + .4) * 6.2 }));   // 床の割れた所
const sokoHeight = (x, z) => (noise(x * .5, z * .5) - .5) * .16 * (1 - smooth(10, 12, hyp(x, z)));
const SO = ['#5a5248', '#8a7a60', '#c9ae7a', '#6f7d86', '#b89a68', '#4f5a62', '#a58a5e', '#7b8890'].map(C), DK = C('#0b0806'), FL = C('#8c7452'), FL2 = C('#74603f');
function sokoColor(x, z, out) { return out.copy(FL).lerp(FL2, smooth(.3, .7, fbm(x * .2, z * .2))).lerp(DK, smooth(13, 15, hyp(x, z))); }
function buildSoko(scene) {
  makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(77), P = [], add = (g, r) => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  // 土の壁。砂と粘土のしま模様。内側の面だけを描くので、外に出たカメラの前をふさがない
  { const N = 84, K = 15, pos = [], col = [], rad = (i, y) => { const a = i / N * 6.2832; return 13.1 + (fbm(Math.cos(a) * 2.4 + 9, Math.sin(a) * 2.4) - .5) * 2.4 + Math.sin(y * 2.3 + a * 2) * .22 - y * .05; }, at = (i, j) => { const a = i / N * 6.2832, y = j / K * 10.8, r = rad(i % N, y); return [Math.cos(a) * r, y - .1, Math.sin(a) * r]; }, c = new THREE.Color();
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const a = at(i, j), b = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1), q = i / N * 6.2832; c.copy(SO[Math.floor(j + 1.6 * Math.sin(q * 1.5) * Math.sin(q * .5) + 40) % SO.length]).multiplyScalar(.86 + R() * .2 - j * .018); pos.push(...a, ...b, ...d, ...b, ...e, ...d); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); const t = new THREE.Mesh(new THREE.CircleGeometry(16, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#17120e' })); t.position.y = 10.65; scene.add(t); }
  for (let i = 0; i < 9; i++) { const a = i * .698 + .2, r = 12 + R() * .4, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 4 + R() * 3; if (KUCHI.some(k => hyp(k[0] - x, k[1] - z) < 2.4)) continue; for (let j = 0; j < 6; j++) P.push(part(cyl(.5 + Math.abs(j - 2.5) * .16, .5 + Math.abs(j - 3) * .16, h / 6 + .02, 8), ['#c9ae7a', '#6f7d86', '#8a7a60', '#b89a68', '#4f5a62', '#a58a5e'][j], { p: [x, h / 12 + j * h / 6, z] })); colliders.push({ x, z, r: .9 }); }   // 土の柱
  for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = 10.8 + R() * 2.2, s = .16 + R() * .36, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(part(new THREE.DodecahedronGeometry(s), ['#8f7a58', '#6f7d86', '#a58a5e'][i % 3], { p: [x, sokoHeight(x, z) + s * .3, z], r: [i, i * 2, 0] })); }
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 11.6 + R() * 1.4, y = 7.4 + R() * 2.4; P.push(part(cyl(.02, .07, 2.4 + R() * 1.6, 5), '#5b4632', { p: [Math.cos(a) * r, y, Math.sin(a) * r], r: [R() * .5 - .25, 0, R() * .5 - .25] })); }   // 木の根
  P.push(...[0, 1, 2, 3, 4, 5].map(i => part(box(.7, .5, .5), i % 2 ? '#9a9184' : '#857d72', { p: [KUCHI[2][0] - 1.6 + (i % 3) * .5, .2 + (i > 2 ? .42 : 0), KUCHI[2][1] + 1 + i * .12], r: [0, i * .8, 0] })), part(cyl(.05, .05, 13, 6), '#d8c08a', { p: [KUCHI[2][0] + .5, 6.5, KUCHI[2][1] + .3] })); add(merge(P, true)); return { update() { } };
}
AREAS.soko = { height: sokoHeight, color: sokoColor, build: buildSoko, still: true, wet: () => false };

// ---- 白い所 ----
export const HAJIME = { x: 0, z: 34 }, OKA = { x: 3, z: -30 };                                       // 歩きはじめる所と、丘の上
const mid = z => 3 * Math.sin((34 - z) * .06);
function shiroHeight(x, z) { const d = Math.abs(x - mid(z)); return 1.2 + (34 - z) * .055 + (fbm(x * .045 + 21, z * .045 + 8) - .5) * 6 * smooth(4, 16, d) + smooth(14, 40, d) * 7 + 2.4 * (1 - smooth(4, 17, hyp(x - OKA.x, z - OKA.z))) + smooth(40, 58, z) * 5; }
export const outShiro = (x, z) => Math.abs(x - mid(z)) > 13 || z > 41 || z < -36;
const SH = { a: C('#b9ad62'), b: C('#d8c888'), d: C('#cfae80') };
function shiroColor(x, z, out) { out.copy(SH.a).lerp(SH.b, smooth(.3, .7, fbm(x * .12, z * .12))); return out.lerp(SH.d, 1 - smooth(.9, 1.7, Math.abs(x - mid(z)) + (noise(x, z) - .5) * .6)); }
function buildShiro(scene) {
  makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(909), sp = { conifer: [], round: [], rock: [], tuft: [] }; for (let i = 0; i < 900 && sp.conifer.length + sp.round.length < 80; i++) { const x = (R() - .5) * 110, z = (R() - .5) * 120, d = Math.abs(x - mid(z)); if (d < 6 || hyp(x - OKA.x, z - OKA.z) < 9 || [...sp.conifer, ...sp.round].some(o => hyp(o.x - x, o.z - z) < 4)) continue; sp[R() < .6 ? 'conifer' : 'round'].push({ x, z, s: .8 + R() * .5, y: R() * 6 }); colliders.push({ x, z, r: .5 }); }
  for (let i = 0; i < 26; i++) { const z = 38 - R() * 66, x = mid(z) + (R() < .5 ? -1 : 1) * (3.4 + R() * 8); sp.rock.push({ x, z, s: .3 + R() * .5, y: R() * 6 }); } for (let i = 0; i < 520; i++) { const z = 40 - R() * 76, x = mid(z) + (R() - .5) * 28; if (Math.abs(x - mid(z)) > 1.6) sp.tuft.push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { conifer: flora.conifer(), round: flora.round('#c9813a', '#dba556', '#a9602c'), rock: flora.rock(), tuft: flora.tuft() }, sp, mat, ['tuft']);
  const m = new THREE.Mesh(merge([part(cyl(.07, .08, 1.9, 7), '#6b4a31', { p: [0, .95, 0] }), part(box(1.3, .42, .08), '#e9d9ae', { p: [.1, 1.55, .06] }), part(box(.9, .06, .02), '#3a352c', { p: [.1, 1.6, .11] }), part(box(.6, .06, .02), '#3a352c', { p: [.0, 1.48, .11] })], true), mat); m.position.set(-2.3, height(-2.3, 31), 31); m.castShadow = true; scene.add(m); return { update() { } };
}
AREAS.shiro = { height: shiroHeight, color: shiroColor, build: buildShiro, wet: () => false };
export { groundY };
