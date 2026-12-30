// 第六部 第三章の土地「まん中」。二つの穴の、いちばん奥。南が谷、北がかさね。水の道の洞、荷車の広場、壁一枚までが入る
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, fbm, noise, smooth, lerp, rng, makeGround, paperize } from './world.js';
import { tsutsu, heya, shell, waku, IWA, HOR, COL } from './yokoana.js';
export const HORA3 = { x: 3, s: 30, r: 8 }, HIRO = { s: 11.5, w: 5.2 }, FACE3 = [8, 1.5], KUZU = [6.4, 15.6], MADO = 45;   // 水の道の洞、荷車の広場、つきあたりの壁、くずれた土のはしからはし、口の光
export const naka = { koma: 8, saza: 8, kuzure: false, nuketa: false, ita: false };   // 壁の場所、かさね側の天井が落ちたか、通りぬけられるか、洞に板を張ったか(曲げてよけたとき)
const hyp = Math.hypot;
export const haba3 = s => 2.35 + (HIRO.w - 2.35) * smooth(5, 2.6, Math.abs(s - HIRO.s)) + 1.5 * smooth(4, 2, Math.abs(s - 41));
export function nakaOuter(x, z) {
  const s = Math.abs(z), k = z > 0 ? 'koma' : 'saza', w = Math.abs(x) - haba3(s) + .5, hora = hyp(x - HORA3.x, s - HORA3.s) - 7.1, ue = s - 43.4;
  let q = Math.max(w, ue); if (!naka.nuketa) q = Math.max(q, naka[k] + .75 - s); q = Math.min(q, hora); if (naka.kuzure && k === 'saza') q = Math.max(q, Math.min(s - KUZU[0], KUZU[1] - s)); return q;
}
export function nakaHeight(x, z) { const s = Math.abs(z), d = hyp(x - HORA3.x, s - HORA3.s); return .2 - Math.min(43, s) * .004 - .42 * smooth(7.4, 3, d) + (noise(x * .9 + 5, z * .9) - .5) * .05; }
function color(x, z, out) {
  const s = Math.abs(z), k = Math.min(Math.abs(x) - haba3(s) - .1, hyp(x - HORA3.x, s - HORA3.s) - 7.4); out.copy(COL.a).lerp(COL.b, smooth(.3, .7, fbm(x * .5, z * .5)));
  if (Math.abs(x) < 1.35 && Math.abs(x) > .95) out.lerp(COL.b, .7); return out.lerp(COL.k, smooth(-.1, .3, Math.max(k, s - 45)));
}
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), dode = r => new THREE.DodecahedronGeometry(r);
export let mat3 = null; export const kumi3 = {};
function build(scene) {
  makeGround(scene); const mat = mat3 = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), kuro = new THREE.MeshBasicMaterial({ color: '#050709' });
  for (const k of [1, -1]) {
    const g = new THREE.Group(), add = (q, m = mat, to = g) => { const o = new THREE.Mesh(q, m); o.receiveShadow = true; to.add(o); return o; }, sx = k, id = k > 0 ? 'koma' : 'saza'; g.rotation.y = k > 0 ? 0 : Math.PI; scene.add(g);   // 北は、南を半回転させたもの
    add(tsutsu(MADO, HORA3.s + 6.6, 51 + k, .2, haba3)); add(tsutsu(HORA3.s - 6.6, 16.6, 53 + k, .2, haba3)); add(tsutsu(16.6, FACE3[0], 55 + k, .2, haba3, .62)); add(heya(HORA3.x * sx, HORA3.s, HORA3.r, 7.4, 61 + k, HOR, (x, y, s) => Math.abs(x) < 2.3 && y < 3));
    const day = new THREE.MeshBasicMaterial({ color: '#dff0f2', fog: false }), d = add(new THREE.PlaneGeometry(7.6, 4), day); d.position.set(0, 1.6, MADO + .3); d.rotation.y = Math.PI;
    const P = []; for (const s of [43.6, 40, 37.4]) P.push(...waku(s, haba3)); for (const s of [22.6, 19.6]) P.push(...waku(s, haba3)); const hiro = merge([16.2, 13.4, 9.6, 7.4].flatMap(s => waku(s, haba3, haba3(s) > 4 ? 3.6 : 2.6)), true), hw = add(hiro); hw.castShadow = true;
    // 洞の床と岩
    const ring = [], rc = []; for (let i = 0; i < 40; i++) for (let j = 0; j < 8; j++) { const v = (a, b) => { const t = a / 40 * 6.2832, r = b * 1.02, x = HORA3.x * sx + Math.cos(t) * r, s = HORA3.s + Math.sin(t) * r; return [x, nakaHeight(x * k, s * k) + .03, s]; }, a = v(i, j), b = v(i + 1, j), c = v(i, j + 1), e = v(i + 1, j + 1), q = HOR[Math.floor(noise(i * .7, j * .9) * 4.99)]; ring.push(...a, ...b, ...c, ...b, ...e, ...c); for (let n = 0; n < 6; n++) rc.push(q.r * .8, q.g * .8, q.b * .8); } add(shell(ring, rc));
    const R = rng(70 + k); for (let i = 0; i < 26; i++) { const a = R() * 6.28, r = 6.9 + R() * .9, x = HORA3.x * sx + Math.cos(a) * r, s = HORA3.s + Math.sin(a) * r; if (Math.abs(x) < 2.7) continue; P.push(part(dode(.3 + R() * .5), ['#6d7a80', '#59666e', '#7f8a8c'][i % 3], { p: [x, .1, s], r: [i, i * 2, 0] })); if (i % 3 === 0) P.push(part(new THREE.ConeGeometry(.2 + R() * .2, 1.4 + R() * 1.6, 6), '#7f8a8c', { p: [HORA3.x * sx + Math.cos(a) * r * .72, 5.6, HORA3.s + Math.sin(a) * r * .72], r: [Math.PI, 0, 0] })); }
    for (const a of [0, Math.PI]) { const o = add(new THREE.CircleGeometry(1.3, 18), kuro); o.scale.set(1.4, 1.3, 1); o.position.set(HORA3.x * sx + Math.cos(a) * 7.5, .9, HORA3.s); o.rotation.set(0, Math.atan2(-Math.cos(a), 0), 0); }
    // わら、道具、柱の置き場、荷車、岩くず
    P.push(part(box(2, .22, 1.1), '#d8c07a', { p: [-2.7, .16, 41.6], r: [0, .3, 0] })); if (k > 0) P.push(...[0, 1, 2].map(i => part(cyl(.13, .14, 2.5, 9), '#a67a4e', { p: [-1.5 + (i % 2) * .3, .28 + Math.floor(i / 2) * .26 + (i % 2) * .02, 21.2], r: [1.57, 0, .02 * i] })));
    P.push(part(box(1.1, .5, 1.7), '#8a6a48', { p: [4, .78, 14.4], r: [0, .5, 0] }), ...[-1, 1].map(q => part(cyl(.42, .42, .1, 14), '#5b4632', { p: [4 + q * .55, .48, 14.4 - q * .3], r: [0, .5, 1.57] })), ...[0, 1, 2, 3].map(i => part(dode(.28), '#8a7f73', { p: [4 + (i % 2 - .5) * .4, 1.12, 14.2 + (i > 1 ? .4 : -.1)], r: [i, i, 0] })));
    for (let i = 0; i < 14; i++) P.push(part(dode(.16 + (i % 4) * .08), ['#8a7f73', '#756b61', '#9a8d7c'][i % 3], { p: [-4.2 + (i % 5) * .3, .2 + (i % 3) * .1, 9.4 + (i % 4) * .34], r: [i, i * 2, 0] })); add(merge(P, true)).castShadow = true;
    // 掘り進んだ分と、まん中
    const yuka = (a, b, w, x) => { const f = new THREE.PlaneGeometry(w, a - b, 8, Math.max(1, Math.round(a - b))).rotateX(-Math.PI / 2).toNonIndexed(), n = f.attributes.position.count, cc = new Float32Array(n * 3), c = new THREE.Color(), p = f.attributes.position; for (let j = 0; j < n; j++) { p.setY(j, nakaHeight(p.getX(j) * k, (p.getZ(j) + (a + b) / 2) * k) + .035); c.copy(COL.a).lerp(COL.b, noise(p.getX(j) * 1.3 + 7, p.getZ(j) * 2)); if (Math.abs(p.getX(j)) > w / 2 - .1) c.copy(COL.k); cc.set([c.r, c.g, c.b], j * 3); } f.setAttribute('color', new THREE.BufferAttribute(cc, 3)); f.computeVertexNormals(); const m = new THREE.Mesh(f, mat); m.position.set(0, 0, (a + b) / 2); m.receiveShadow = true; return m; };
    const oku = new THREE.Group(), man = new THREE.Group(); oku.add(new THREE.Mesh(tsutsu(FACE3[0], FACE3[1], 57 + k, .4, haba3), mat), yuka(FACE3[0], FACE3[1], 5, 0)); { const w = new THREE.Mesh(merge([5.6, 3].flatMap(s => waku(s, haba3)), true), mat); w.castShadow = true; oku.add(w); }
    man.add(new THREE.Mesh(tsutsu(FACE3[1], 0, 59 + k, .2, haba3), mat), yuka(FACE3[1], 0, 5, 0)); { const w = new THREE.Mesh(merge(waku(.7, haba3), true), mat); w.castShadow = true; man.add(w); } g.add(oku, man);
    kumi3[id] = { oku, man, day, hw };
  }
  return { update() { } };
}
AREAS.mannaka = { height: nakaHeight, color, build, still: true, wet: () => false };
