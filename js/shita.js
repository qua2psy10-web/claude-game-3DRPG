// 第七部 第三章の土地。蔵の下「書かなかった頁」と、丘の蔵(結び)。丘は第一章の地形をそのまま使い、見通しの線にかかる木だけを、はらう
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, smooth, lerp, makeGround, paperize, noise } from './world.js';
import { KURA, TEN7, HARAU, kuraOuter, inKura } from './kura.js';
import { makeEnpitsu, makeYama, makePeji } from './models23.js';
const H = Math.hypot, seg = (x, z, l) => { let m = 99; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); m = Math.min(m, H(x - ax - dx * t, z - az - dz * t)); } return m; };

// ---- 丘で棒を立てる四つの点と、測りに来る人の立つ所 ----
const mukou = (p, deg, d) => ({ x: p.x + Math.sin(deg * Math.PI / 180) * d, z: p.z + Math.cos(deg * Math.PI / 180) * d });
export const TATSU = [{ x: 6.6, z: 53, name: '蔵の東', r: 6.6 }, { x: 0, z: 58.9, name: '蔵のうら', r: 6.6 }, { x: -6.6, z: 53, name: '蔵の西', r: 6.6 }, { x: 0, z: 46, name: '戸口の石', r: 9 }];
export const MIRU = [[['tani', 105, 25], ['sato', 30, 28]], [['ana', 60, 28], ['kasane', 315, 28]], [['umi', 285, 28], ['sen', 225, 28]], [['kura', 150, 27], ['ito', 205, 24]]].map((l, i) => l.map(([k, a, d]) => ({ k, i, ...mukou(TATSU[i], a, d) })));
const SEN = MIRU.flatMap((l, i) => l.map(o => [[TATSU[i].x, TATSU[i].z], [o.x, o.z]])), harau = (x, z) => SEN.some(s => seg(x, z, s) < 2.9) || MIRU.flat().some(o => H(x - o.x, z - o.z) < 4.6);
AREAS.b_kura = { ...AREAS.kura, build(g) { HARAU.f = harau; const r = AREAS.kura.build(g); HARAU.f = null; return r; } };

// ---- 蔵の下 ----
export const MICHI = [[0, 42], [0, 27], [8, 17], [4, 5], [0, -5]], HIRO = { x: 0, z: -17, r: 12.6 }, PEJI = [{ x: 2.5, z: 29.5, ry: -2.3 }, { x: 10.2, z: 14.2, ry: -1.9 }, { x: -1.4, z: 2.2, ry: 1.4 }], HASHIGO = { x: 0, z: 42.6 };
export const shitaOuter = (x, z) => Math.min(seg(x, z, MICHI) - 3, H(x - HIRO.x, z - HIRO.z) - HIRO.r);
export const shitaHeight = (x, z) => smooth(30, 20, z) * 0 + smooth(24, 38, z) * 2.4 - smooth(0, 1.6, shitaOuter(x, z)) * 2.6;
const C = n => new THREE.Color(n), K = { kami: C('#fbf7ea'), kage: C('#e4e4de'), sora: C('#f2f4f0') };
function color(x, z, out) { const o = shitaOuter(x, z); out.copy(K.kami).lerp(K.kage, (noise(x * .6, z * .6)) * .18); if (o > .2) out.lerp(K.sora, smooth(.2, 2, o)); return out; }
function build(scene) {
  makeGround(scene); const mat = new THREE.MeshBasicMaterial({ vertexColors: true }), L = [], y = (x, z) => shitaHeight(x, z) + .03, one = .8;
  // 青います目と、左の赤い線。頁の紙の上だけに引く
  for (let z = -30; z < 44; z += 1.6) { let a = null; for (let x = -15; x <= 15.01; x += one) { const i = shitaOuter(x, z) < -.25; if (i && a == null) a = x; if ((!i || x > 14.5) && a != null) { if (x - a > .5) { const q = x - one; L.push(part(new THREE.BoxGeometry(q - a + .01, .012, .035), '#a9c6dc', { p: [(a + q) / 2, y((a + q) / 2, z), z] })); } a = null; } } }
  for (let x = -12.8; x <= 12.9; x += 1.6) { for (let z = -30; z < 43; z += one) if (shitaOuter(x, z) < -.25 && shitaOuter(x, z + one) < -.25) { const a = y(x, z), b = y(x, z + one); L.push(part(new THREE.BoxGeometry(.035, .012, H(one, b - a) + .02), '#a9c6dc', { p: [x, (a + b) / 2, z + one / 2], r: [-Math.atan2(b - a, one), 0, 0] })); } }
  scene.add(new THREE.Mesh(merge(L, true), mat));
  const put = (g, x, z, ry = 0, r = 0, dy = 0) => { g.position.set(x, shitaHeight(x, z) + dy, z); g.rotation.y = ry; scene.add(g); if (r) colliders.push({ x, z, r }); return g; };
  for (const [x, z, h, c] of [[-4.4, 34, 5], [4.5, 36.6, 3.6, '#5d8f6a'], [3.6, 21, 6], [13, 18.6, 4.4, '#c0563f'], [-1, 11, 5.4], [8.6, 3.4, 4], [-5.6, -2.4, 6, '#5d8f6a'], [6.4, -3, 5]]) put(makeEnpitsu(h, c), x, z, h, .4, -.6);
  for (const [x, z, n] of [[-3.9, 28.6, 5], [4.4, 24, 3], [12.6, 21.4, 6], [4.2, 12.4, 4], [8.2, 8.6, 5], [-3.6, 6.8, 3], [-12.8, -9, 6], [13, -11, 5], [-11.4, -25.6, 4], [11.6, -26, 7], [0, -31, 5]]) put(makeYama(n), x, z, n * 1.3, .9, -.4);
  // 宙にうく頁。ゆっくり、上下する
  const uku = []; for (let i = 0; i < 18; i++) { const a = i * 2.4, r = 17 + (i * 7 % 11), cz = i % 2 ? -14 : 18, g = makePeji(3 + i % 5, 2 + i % 3 * .5, 2.8 + i % 2); g.position.set(Math.sin(a) * r + (i % 2 ? 0 : 4), 1.5 + i % 4 * 1.7, cz + Math.cos(a) * r); g.rotation.set(Math.sin(i) * .3, a + Math.PI + Math.sin(i * 3) * .6, Math.cos(i * 2) * .25); if (Math.hypot(g.position.x - HIRO.x, g.position.z - HIRO.z) < 23 || Math.abs(g.position.x - 4) < 13 && g.position.z > -6) g.position.y += 8; scene.add(g); uku.push({ g, y: g.position.y, i }); }
  return { update(t) { for (const u of uku) { u.g.position.y = u.y + Math.sin(t * .5 + u.i) * .5; u.g.rotation.z = Math.cos(u.i * 2) * .25 + Math.sin(t * .4 + u.i * 2) * .08; } } };
}
AREAS.shita = { height: shitaHeight, color, build, still: true, wet: () => false };
export { KURA, TEN7, kuraOuter, inKura };
