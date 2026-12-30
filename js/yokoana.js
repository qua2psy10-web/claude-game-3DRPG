// 第六部 第二章の土地「ひとえ峠の下」。南が谷の穴、北がかさねの穴。二つの穴の奥に、水の道の洞がある
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, fbm, noise, smooth, lerp, rng, makeGround, paperize } from './world.js';
export const KUCHI = 60, MAE = 58, FACES = [31, 28, 25, 21.2];           // 口の広場の中心、穴の始まり、掘り進んだ所(中心からの距離)
export const HORA = { x: 3, s: 14, r: 8 }, TOMOSHI = [52, 42];             // 水の道の洞、線の上に下げた二つの灯り
export const ana = { koma: { face: 31, open: false }, saza: { face: 31, open: false } };
const hyp = Math.hypot, C = n => new THREE.Color(n);
const habaY = s => 2.35 + 1.6 * smooth(4.4, 1.6, Math.abs(s - 46)) + .5 * smooth(2.2, .4, Math.abs(s - 34.6));   // 穴の幅の半分。46メートルの所は、荷車のすれちがう広い所
export const haba = habaY;
// 歩ける範囲から、どれだけ外にいるか(m)
export function yokoOuter(x, z) {
  const s = Math.abs(z), a = ana[z > 0 ? 'koma' : 'saza'], kuchi = Math.max(hyp(x, s - KUCHI) - 5.5, s - 64.6), michi = Math.max(Math.abs(x) - haba(s) + .5, (a.open ? 18 : a.face + .75) - s, s - KUCHI), hora = a.open ? hyp(x - HORA.x, s - HORA.s) - 7.1 : 99;
  return Math.min(kuchi, michi, hora);
}
export function yokoHeight(x, z) { const s = Math.abs(z), d = hyp(x - HORA.x, s - HORA.s); return Math.max(0, MAE - Math.max(21, Math.min(MAE, s))) * .005 - .42 * smooth(7.4, 3, d) + (noise(x * .9, z * .9) - .5) * .06; }
export const COL = { a: C('#8b7a63'), b: C('#6f6254'), w: C('#4c4a48'), k: C('#0c0907') };
function color(x, z, out) {
  const s = Math.abs(z), k = Math.min(Math.max(hyp(x, s - KUCHI) - 6.1, s - 66), Math.max(Math.abs(x) - haba(s) - .1, FACES[0] - s, s - KUCHI)); out.copy(COL.a).lerp(COL.b, smooth(.3, .7, fbm(x * .5, z * .5)));
  if (Math.abs(x) < 1.35 && Math.abs(x) > .95) out.lerp(COL.b, .7); return out.lerp(COL.k, smooth(-.1, .3, k));   // 荷車のわだち
}
export const IWA = ['#8a7f73', '#756b61', '#9a8d7c', '#6b6560', '#83776a', '#5f5a57'].map(C) , HOR = ['#6d7a80', '#59666e', '#7f8a8c', '#4f5a62', '#667379'].map(C);
// 内がわだけが見える、岩の筒。外に出たカメラの前は、ふさがない
export function tsutsu(a, b, seed = 1, wet = 0, haba = habaY, up = .22) {   // haba: 穴の幅の半分 up: 広い所で、天井がどれだけ高くなるか
  const n = Math.max(2, Math.round((a - b) / .8)), P = [[-1, -.05], [-1.04, .9], [-1, 1.8], [-.72, 2.65], [-.25, 3.12], [.25, 3.16], [.74, 2.62], [1, 1.75], [1.03, .85], [1, -.05]], pos = [], col = [], c = new THREE.Color(), R = rng(seed * 97 + 5);
  const at = (i, j) => { const s = lerp(a, b, i / n), [u, y] = P[j], e = j && j < P.length - 1 && i && i < n ? (noise(s * 1.7 + j * 3.1, j * 2.3 + seed) - .5) * .44 : 0, w = haba(s); return [u * w * (1 + e * .28), y + e * .7 * (y > 1 ? 1 : .4) + Math.max(0, w - 2.6) * up * (y > 2 ? 1 : 0), s]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < P.length - 1; j++) { const p = at(i, j), q = at(i + 1, j), r = at(i, j + 1), t = at(i + 1, j + 1); c.copy(IWA[Math.floor(noise(i * .6 + seed, j * .9) * 5.99)]).multiplyScalar(.82 + R() * .22); if (wet && R() < wet) c.lerp(COL.w, .55); pos.push(...p, ...r, ...q, ...r, ...t, ...q); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
  return shell(pos, col);
}
// 岩のとびらのない部屋。gap(x, y, s) が真の所は、あけておく
export function heya(cx, cs, r, h, seed, tone, gap) {
  const N = 44, K = 9, pos = [], col = [], c = new THREE.Color(), R = rng(seed), at = (i, j) => { const a = (i % N) / N * 6.2832, v = j / K, y = h * Math.sin(v * 1.5708), q = r * Math.cos(Math.max(0, v - .34) / .66 * 1.5708) * (1 + (noise(Math.cos(a) * 3 + seed, v * 5 + Math.sin(a) * 3) - .5) * (j > K - 2 ? 0 : .12)); return [cx + Math.cos(a) * q, y - .15, cs + Math.sin(a) * q]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const p = at(i, j), q = at(i + 1, j), t = at(i, j + 1), u = at(i + 1, j + 1); if (gap((p[0] + u[0]) / 2, (p[1] + u[1]) / 2, (p[2] + u[2]) / 2)) continue; c.copy(tone[Math.floor(noise(i * .4 + seed, j * .8) * tone.length * .999)]).multiplyScalar(.84 + R() * .2 - j * .02); pos.push(...p, ...q, ...t, ...q, ...u, ...t); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b); }
  return shell(pos, col);
}
export function shell(pos, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; }
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), dode = r => new THREE.DodecahedronGeometry(r);
// 山をささえる木の枠
export const waku = (s, haba = habaY, h = 2.6) => { const w = haba(s) - .12; return [...[-1, 1].map(q => part(box(.2, h - .05, .24), '#8a6242', { p: [q * w, h / 2 - .03, s], r: [0, 0, q * .05] })), part(box(w * 2 + .1, .22, .26), '#7a5636', { p: [0, h, s] })]; };
export let mat = null;
function build(scene) {
  makeGround(scene); mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })); const day = new THREE.MeshBasicMaterial({ color: '#dff0f2', fog: false });
  for (const k of [1, -1]) {
    const g = new THREE.Group(), add = (q, m = mat) => { const o = new THREE.Mesh(q, m); o.receiveShadow = true; g.add(o); return o; }; g.rotation.y = k > 0 ? 0 : Math.PI; scene.add(g);   // 北の穴は、南の穴を半回転させたもの
    add(heya(0, KUCHI, 6.2, 5, 11 + k, IWA, (x, y, s) => (s < KUCHI && Math.abs(x) < 2.3 && y < 3) || (s > KUCHI && Math.abs(x) < 2.6 && y < 3.4))); add(tsutsu(MAE - 2.6, FACES[0], 3 + k)); const P = []; for (let s = 53.6; s > 32; s -= 3) P.push(...waku(s));
    // 口。外の光
    const d = add(new THREE.PlaneGeometry(6, 4), day); d.position.set(0, 1.6, 66.4); d.rotation.y = Math.PI; for (const q of [-1, 1]) P.push(part(box(.34, 3.4, .4), '#8a6242', { p: [q * 2.55, 1.6, 65.6] })); P.push(part(box(5.7, .36, .42), '#7a5636', { p: [0, 3.4, 65.6] }));
    // 荷車、岩くずの山、道具、わら
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .2 + (i % 6) * .22; P.push(part(dode(.2 + (i % 4) * .09), ['#8a7f73', '#756b61', '#9a8d7c'][i % 3], { p: [4.4 + Math.cos(a) * r, .1 + (1.3 - r) * .5 * ((i % 3) / 2), 61.6 + Math.sin(a) * r], r: [i, i * 2, 0] })); }
    P.push(part(box(1.1, .5, 1.7), '#8a6a48', { p: [-3.3, .72, 46.2] }), ...[-1, 1].flatMap(q => [part(cyl(.42, .42, .1, 14), '#5b4632', { p: [-3.3 + q * .62, .42, 46.4], r: [0, 0, 1.57] }), part(box(.08, .08, 1.5), '#7a5636', { p: [-3.3 + q * .42, .6, 44.8] })]), ...[0, 1, 2, 3, 4].map(i => part(dode(.28), '#8a7f73', { p: [-3.3 + (i % 3 - 1) * .3, 1.02 + (i > 2 ? .2 : 0), 45.7 + (i % 2) * .6], r: [i, i, 0] })));
    P.push(...[0, 1, 2].map(i => part(cyl(.03, .03, 1.5, 6), '#a67a4e', { p: [-4.6 + i * .24, .74, 58.4 - i * .1], r: [.2, 0, .12 - i * .1] })), ...[0, 1, 2].map(i => part(box(.36, .1, .1), '#555a5e', { p: [-4.6 + i * .24, 1.46, 58.55 - i * .1] })), part(box(2, .22, 1.1), '#d8c07a', { p: [-3.9, .1, 62.6], r: [0, .5, 0] })); add(merge(P, true)).castShadow = true;
    // 洞は、壁があいてから見せる
    const h = new THREE.Group(), Q = []; h.visible = false; g.add(h); const fl = (q, m = mat) => { const o = new THREE.Mesh(q, m); o.receiveShadow = true; h.add(o); return o; }, sx = k; fl(heya(HORA.x * sx, HORA.s, HORA.r, 7.4, 31 + k, HOR, (x, y, s) => s > HORA.s && Math.abs(x) < 2.3 && y < 3));
    const disc = new THREE.CircleGeometry(8.1, 40, 0).rotateX(-Math.PI / 2).toNonIndexed(), dc = new Float32Array(disc.attributes.position.count * 3); { const c = new THREE.Color(), p = disc.attributes.position; for (let i = 0; i < p.count; i++) { c.copy(HOR[1]).lerp(HOR[3], fbm(p.getX(i) * .5, p.getZ(i) * .5)); dc.set([c.r, c.g, c.b], i * 3); } } const ring = [], rc = []; for (let i = 0; i < 40; i++) for (let j = 0; j < 8; j++) { const v = (a, b) => { const t = a / 40 * 6.2832, r = b * 1.02, x = HORA.x * sx + Math.cos(t) * r, s = HORA.s + Math.sin(t) * r; return [x, yokoHeight(x * k, s * k) + .03, s]; }, a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), e = v(i + 1, j + 1), q = HOR[Math.floor(noise(i * .7, j * .9) * 4.99)]; ring.push(...a, ...b, ...c, ...b, ...e, ...c); for (let n = 0; n < 6; n++) rc.push(q.r * .8, q.g * .8, q.b * .8); } fl(shell(ring, rc));
    const R = rng(40 + k), kuro = new THREE.MeshBasicMaterial({ color: '#050709' }); for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = 6.9 + R() * .9, x = HORA.x * sx + Math.cos(a) * r, s = HORA.s + Math.sin(a) * r; if (s > HORA.s + 3 && Math.abs(x) < 2.6) continue; Q.push(part(dode(.3 + R() * .5), ['#6d7a80', '#59666e', '#7f8a8c'][i % 3], { p: [x, .1, s], r: [i, i * 2, 0] })); if (i % 3 === 0) Q.push(part(new THREE.ConeGeometry(.2 + R() * .2, 1.4 + R() * 1.6, 6), '#7f8a8c', { p: [HORA.x * sx + Math.cos(a) * r * .72, 5.6, HORA.s + Math.sin(a) * r * .72], r: [Math.PI, 0, 0] })); } fl(merge(Q, true));
    for (const [a, w] of [[0, 1.5], [Math.PI, 1.3], [-1.57, .55]]) { const o = fl(new THREE.CircleGeometry(1.3, 18), kuro); o.scale.set(w, 1.3, 1); o.position.set(HORA.x * sx + Math.cos(a) * 7.5, .9, HORA.s + Math.sin(a) * 7.5); o.lookAt(HORA.x * sx, .9, HORA.s); if (k < 0) { o.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)), 0); } else o.rotation.set(0, Math.atan2(-Math.cos(a), -Math.sin(a)), 0); }   // 水の来る所、行く所、むこうの洞への割れ目
    // 掘り進んだ分
    const sec = [0, 1, 2].map(i => { const q = new THREE.Group(), o = new THREE.Mesh(tsutsu(FACES[i], FACES[i + 1], 20 + i + k, .5), mat), f = new THREE.PlaneGeometry(5.2, FACES[i] - FACES[i + 1], 8, 4).rotateX(-Math.PI / 2).toNonIndexed(), n = f.attributes.position.count, cc = new Float32Array(n * 3), c = new THREE.Color(); for (let j = 0; j < n; j++) { c.copy(COL.a).lerp(COL.b, noise(f.attributes.position.getX(j) + i * 7, f.attributes.position.getZ(j) * 2)); if (Math.abs(f.attributes.position.getX(j)) > 2.5) c.copy(COL.k); cc.set([c.r, c.g, c.b], j * 3); } f.setAttribute('color', new THREE.BufferAttribute(cc, 3)); const m = new THREE.Mesh(f, mat); m.position.set(0, .17, (FACES[i] + FACES[i + 1]) / 2); o.receiveShadow = m.receiveShadow = true; const w = new THREE.Mesh(merge(waku(FACES[i] - 1), true), mat); w.castShadow = true; q.add(o, m, w); q.visible = false; g.add(q); return q; });
    gumi[k > 0 ? 'koma' : 'saza'] = { hora: h, sec };
  }
  return { update() { } };
}
export const gumi = {};
AREAS.yokoana = { height: yokoHeight, color, build, still: true, wet: () => false };
