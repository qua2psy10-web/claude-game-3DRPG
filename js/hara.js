// 第四部 第三章の土地「千人の原」。筆が地面を描き替えつづける谷底。{n} の歩いた所だけ、ほんとうの色が残る
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, walk, uniforms, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, house, paperize, height } from './world.js';

const H = Math.hypot, C = n => new THREE.Color(n), box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const HARA = {
  start: { x: 0, z: 55 }, half: 11.6, arena: { x: 0, z: -54, r: 12 }, bridge: { x: -18.5, z: -23, y: 4.55 }, river: { z: -12, half: 3.4, water: -.34 }, belt: { z: -62.6, half: 2.6 },
  // 石の印。二つ目は三つ並び、ほんものは一つ
  marks: [{ x: 1.5, z: 28 }, { x: 0, z: 4 }, { x: 0, z: -26 }], trio: [-7.6, 0, 7.6], shore: [-7.4, 0, 7.4], top: 4.6,
};
const { arena: A, river: RV, marks: MK } = HARA;
export const riverZ3 = x => RV.z + Math.sin(x * .24 + .6) * .7;
// 歩ける範囲から、どれだけ外にいるか(m)
export const haraOuter = (x, z) => Math.max(Math.min(Math.max(Math.abs(x) - HARA.half, -31 - z), Math.max(Math.abs(x) - 7.6, -46 - z), H(x - A.x, z - A.z) - A.r - .4, Math.max(Math.abs(x + 3) - 13, Math.abs(z + 67) - 4)), z - 57);
export function haraHeight(x, z) {
  const n = fbm(x * .11 + 31, z * .11 + 17) - .5, up = smooth(-28.5, -42, z), a = Math.abs(x); let h = n * lerp(.5, .3, up) + HARA.top * up;
  const plain = 1 - smooth(-36, -42, z); if (x > 12.4) h += (smooth(12.4, 17, x) * 2 + Math.max(0, x - 17) * .55 * (.7 + n)) * (plain * .7 + .3);
  if (x < -12.4) h += (smooth(12.4, 14, a) * .8 - smooth(14, 18, a) * 4.6 + smooth(22, 30, a) * 8 + Math.max(0, a - 30) * .5) * plain + (1 - plain) * Math.max(0, a - 27) * .5;
  h += smooth(57.5, 72, z) * 7.4 + Math.max(0, z - 74) * .12; h += smooth(-73, -84, z) * (3 + a * .1);
  const d = Math.abs(z - riverZ3(x)); return plain > .5 && x > -14 ? lerp(-1.3 + noise(x * .5, z * .5) * .1, h, smooth(RV.half - .5, RV.half + 1.3, d)) : h;
}
const COL = { g1: C('#639a45'), g2: C('#98bb58'), sand: C('#cdbb94'), rock: C('#8b857a'), rock2: C('#aaa294'), bed: C('#8d8a78') };
function haraColor(x, z, out) {
  const n = fbm(x * .12 + 14, z * .12 + 9), e = .6, sl = H(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), d = Math.abs(z - riverZ3(x));
  out.copy(COL.g1).lerp(COL.g2, smooth(.3, .7, n)).lerp(COL.sand, smooth(.56, .72, fbm(x * .21 + 3, z * .21 + 40)) * .8).lerp(COL.sand, 1 - smooth(4, 7, d)); out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.8, 1.3, sl)); if (d < 4.4 && z > -30) out.lerp(COL.bed, .7); return out;
}

// ---- 歩いた跡 ----  seen: 画面の色  dry: 墨の者が入れない所(足もとのすぐ後ろは、まだ乾いていない)
const K = 4, GW = walk.W * K, GH = walk.H * K, seen = new Uint8Array(GW * GH), dry = new Uint8Array(GW * GH), tex = new THREE.DataTexture(seen, GW, GH, THREE.RedFormat); tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.unpackAlignment = 1; tex.needsUpdate = true;
const read = (a, x, z) => { const i = Math.floor((x - walk.X) * K), j = Math.floor((z - walk.Z) * K); return i < 0 || j < 0 || i >= GW || j >= GH ? 0 : a[j * GW + i] / 255; };
export const seenAt = (x, z) => read(seen, x, z), dryAt = (x, z) => read(dry, x, z);
export function stamp(x, z, r = 1.35, wet = false, block = null) {   // wet: まだ乾いていない。block(x,z): 水や穴の上には、跡がつかない
  const a = wet ? seen : dry, i0 = Math.floor((x - r - walk.X) * K), i1 = Math.ceil((x + r - walk.X) * K), j0 = Math.floor((z - r - walk.Z) * K), j1 = Math.ceil((z + r - walk.Z) * K);
  for (let j = Math.max(0, j0); j <= Math.min(GH - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GW - 1, i1); i++) { const px = (i + .5) / K + walk.X, pz = (j + .5) / K + walk.Z, v = Math.round(255 * Math.min(1, Math.max(0, (r - H(px - x, pz - z)) / .7))), o = j * GW + i; if (v > a[o] && !block?.(px, pz)) a[o] = v; } if (wet) tex.needsUpdate = true;
}
export function clearWalk() { seen.fill(0); dry.fill(0); tex.needsUpdate = true; }

// ---- 筆で描かれた地面 ----
const Q = 13, cv = document.createElement('canvas'); cv.width = walk.PW * Q; cv.height = walk.PH * Q; const cx = cv.getContext('2d'), ptex = new THREE.CanvasTexture(cv); ptex.colorSpace = THREE.SRGBColorSpace; ptex.flipY = false; ptex.generateMipmaps = false; ptex.minFilter = THREE.LinearFilter;
const X = x => (x - walk.PX) * Q, Z = z => (z - walk.PZ) * Q;
let under = null;
function base() {   // 下絵。地図のような、きれいな野原
  under = document.createElement('canvas'); under.width = cv.width; under.height = cv.height; const g = under.getContext('2d'), R = rng(5150); g.lineCap = g.lineJoin = 'round';
  const dab = (x, z, w, h, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); for (let i = 0; i < 14; i++) { const t = i / 14 * 6.283, r = .82 + R() * .3; g.lineTo(X(x + Math.cos(t) * w * r), Z(z + Math.sin(t) * h * r)); } g.closePath(); g.fill(); };
  for (let i = 0; i < 46; i++) { const z = 58 - R() * 88; dab((R() - .5) * 26, z, 2 + R() * 3, .8 + R() * 1.2, ['#bcd68e', '#a9cc86', '#cfe0a0', '#f3d9b0'][i % 4], .5); }
  for (let i = 0; i < 30; i++) { const x = (R() - .5) * 25, z = 57 - R() * 86, c = ['#f0a9ba', '#f3c94f', '#ffffff', '#e8785a'][i % 4]; for (let k = 0; k < 11; k++) dab(x + (R() - .5) * 3, z + (R() - .5) * 1.8, .1 + R() * .08, .1 + R() * .08, c, .95); }
  for (let i = 0; i < 9; i++) dab((R() - .5) * 20, -45 - R() * 18, 3 + R() * 2, 1 + R(), ['#cfe0a0', '#f3d9b0'][i % 2], .4); g.globalAlpha = 1;
}
// 川の帯の、中心の線
export const bandZ = (r, x) => r.z + Math.sin(x * .5 + r.z) * .35;
const HALFW = 1.45;
const path = (r, a, b) => { cx.beginPath(); for (let x = a; ; x = Math.min(b, x + .8)) { cx[x === a ? 'moveTo' : 'lineTo'](X(x), Z(bandZ(r, x))); if (x >= b) break; } };
function river(r, gap, k = 1, ghost = false) {   // k: どこまで描けたか(0〜1)
  const L = -15, W = 30, e = L + W * k, g = 1.75 + HALFW; for (const [a, b] of [[L, Math.min(e, gap - g)], [gap + g, e]]) { if (b - a < .3) continue;
    if (ghost) { cx.strokeStyle = '#c8321e'; cx.lineWidth = 2.4; cx.setLineDash([7, 6]); for (const s of [-1, 1]) { cx.beginPath(); for (let x = a; ; x = Math.min(b, x + .8)) { cx[x === a ? 'moveTo' : 'lineTo'](X(x), Z(bandZ(r, x) + s * HALFW)); if (x >= b) break; } cx.stroke(); } cx.setLineDash([]); continue; }
    for (const [w, c, o] of [[HALFW * 2 + .5, '#fdfaf0', 0], [HALFW * 2, '#2f6f9f', 0], [HALFW * 1.5, '#4f97c0', 0], [.16, '#d8eef2', -.7], [.12, '#d8eef2', .55], [.3, '#275f8c', .1]]) { cx.save(); cx.translate(0, o * Q); cx.strokeStyle = c; cx.lineWidth = w * Q; path(r, a, b); cx.stroke(); cx.restore(); } }
}
export const holeX = (shift, i) => -13.5 + i * 4.5 + shift;   // 穴の並び
export const HOLE = 1.5;
function holes(r, shift, k = 1, ghost = false) {
  for (let i = 0; i < 7; i++) { const x = holeX(shift, i), z = r.z + (i % 2 ? .7 : -.7), q = Math.min(1, Math.max(0, k * 7 - i)); if (Math.abs(x) > 14 || !q) continue;
    const blob = (s, c) => { cx.fillStyle = c; cx.beginPath(); for (let j = 0; j < 16; j++) { const t = j / 16 * 6.283, w = HOLE * s * q * (1 + Math.sin(j * 2.7 + i) * .07); cx.lineTo(X(x + Math.cos(t) * w), Z(z + Math.sin(t) * w)); } cx.closePath(); };
    if (ghost) { blob(1, ''); cx.strokeStyle = '#c8321e'; cx.lineWidth = 2.4; cx.setLineDash([7, 6]); cx.stroke(); cx.setLineDash([]); continue; } blob(1.24, '#fdfaf0'); cx.fill(); blob(1.06, '#4a5270'); cx.fill(); blob(.82, '#1a1c2a'); cx.fill(); cx.strokeStyle = '#8e98b8'; cx.lineWidth = 2; cx.beginPath(); cx.arc(X(x), Z(z), HOLE * .5 * q * Q, .4, 2.2); cx.stroke(); }
}
export function drawPaint(rows, belt = 0) {   // belt: ヒトフデが最後に引いた墨の帯(0〜1)
  if (!under) base(); cx.globalAlpha = 1; cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(under, 0, 0); cx.lineCap = cx.lineJoin = 'round';
  for (const r of rows) { const f = r.kind === 'kawa' ? river : r.kind === 'ana' ? holes : null; if (!f) continue; if (r.draw < 1) { cx.globalAlpha = 1 - r.draw; f(r, r.old, 1); cx.globalAlpha = 1; f(r, r.at, r.draw); } else f(r, r.at, 1); if (r.warn) f(r, r.next, 1, true); }
  if (belt) { const z = HARA.belt.z, w = HARA.belt.half; for (const [k, c] of [[1.14, '#fdfaf0'], [1, '#23273a'], [.6, '#2f3550']]) { cx.fillStyle = c; cx.beginPath(); for (let i = 0; i <= 40; i++) { const x = -15 + i * .75 * belt; cx.lineTo(X(x), Z(z - w * k + Math.sin(x * 1.7) * .22)); } for (let i = 40; i >= 0; i--) { const x = -15 + i * .75 * belt; cx.lineTo(X(x), Z(z + w * k + Math.sin(x * 1.3 + 2) * .22)); } cx.closePath(); cx.fill(); } cx.strokeStyle = '#5a6488'; cx.lineWidth = 3; for (const o of [-1.4, .3, 1.5]) { cx.beginPath(); cx.moveTo(X(-13), Z(z + o)); cx.quadraticCurveTo(X(0), Z(z + o + .5), X(-13 + 26 * belt), Z(z + o)); cx.stroke(); } }
  ptex.needsUpdate = true;
}

function buildHara(scene) {
  uniforms.uWalk.value = tex; uniforms.uPaint.value = ptex; makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), live = paperize(new THREE.MeshLambertMaterial({ vertexColors: true }), false, false, true), R = rng(7707), spots = { conifer: [], broad: [], rock: [] }, low = { tuft: [], flower: [] };
  const add = (g, x, z, ry = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); return m; }, far = (x, z, m) => colliders.every(c => H(c.x - x, c.z - z) > m);
  for (let i = 0, n = 0; i < 9000 && n < 190; i++) { const x = (R() - .5) * 120, z = 82 - R() * 164, o = haraOuter(x, z); if (o < 2.4 || o > 34 || (x < -12 && x > -28 && z > -46 && z < 34) || (z < -70 && Math.abs(x) < 24 && z > -84) || (Math.abs(x) < 5 && z > 50) || (Math.abs(x) < 24 && z > 70) || !far(x, z, 2.6)) continue; const s = .85 + R() * .6; spots[R() < .5 ? 'conifer' : 'broad'].push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: .42 * s }); n++; }
  for (let i = 0, n = 0; i < 900 && n < 50; i++) { const x = (R() - .5) * 50, z = 56 - R() * 120, o = haraOuter(x, z); if (o < .5 || o > 5 || Math.abs(z - RV.z) < 5 || !far(x, z, 1.7)) continue; const s = .45 + R() * .8; spots.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s * .9 }); n++; }
  for (let i = 0; i < 3000; i++) { const x = (R() - .5) * 27, z = 56 - R() * 130; if (Math.abs(z - riverZ3(x)) < 4.4) continue; low[R() < .3 ? 'flower' : 'tuft'].push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  plant(scene, { conifer: flora.conifer(), broad: flora.round('#74a544', '#8fb552', '#628c36'), rock: flora.rock() }, spots, mat); plant(scene, { tuft: flora.tuft(), flower: flora.flower() }, low, live, ['tuft', 'flower']);
  // かさねへ上がる石段と、町の屋根
  const st = []; for (let i = 0; i < 26; i++) { const z = 57.4 + i * .58; st.push(part(box(4.2, .34, .8), i % 3 ? '#a69f92' : '#8f887b', { p: [Math.sin(i * .3) * .3, height(0, z) - .02, z], r: [0, (i % 5 - 2) * .02, 0] })); } const sm = new THREE.Mesh(merge(st, true), mat); sm.receiveShadow = true; scene.add(sm);
  const h1 = house('#eee5d2', '#5a6f86', 4.4), h2 = house('#e8dcc4', '#8c5a44', 3.8), h3 = house('#f0e8d8', '#6d7f5c', 5, 3.8); for (const [x, z, r, g] of [[-14, 76, 2.9, h1], [-7, 78, 3.1, h2], [7, 77.5, 3.2, h3], [14, 75.6, 3.4, h1], [21, 78, 3, h2], [-21, 78.5, 3.3, h3]]) add(g, x, z, r);
  // ほんものの川
  const v = [], ix = []; for (let i = 0; i <= 40; i++) { const x = -14.5 + i * 40 / 40, z = riverZ3(x); for (const s of [-1, -.33, .33, 1]) v.push(x, RV.water, z + s * (RV.half + 1.2)); if (i) { const k = i * 4; for (let j = 0; j < 3; j++) ix.push(k - 4 + j, k - 3 + j, k + j, k - 3 + j, k + 1 + j, k + j); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); const water = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: '#5fb0c2', emissive: '#1b5560', transparent: true, opacity: .8, side: THREE.DoubleSide })); scene.add(water);
  const w2 = [...Array(16)].map((_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .07).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#eefafa', transparent: true, opacity: .75, depthWrite: false })); m.userData = { x: -13 + i * 2.3, o: (i * 7 % 5 - 2) * 1.2 }; scene.add(m); return m; });
  return { update(t) { w2.forEach((m, i) => { const u = m.userData, x = ((u.x + t * 1.7 + 14) % 38 + 38) % 38 - 14; m.position.set(x, RV.water + .03, riverZ3(x) + u.o); m.material.opacity = .4 + Math.sin(t * 2 + i) * .3; }); } };
}
AREAS.hara = { height: haraHeight, color: haraColor, build: buildHara, still: true, walk: dryAt, wet: (x, z) => z > -30 && Math.abs(z - riverZ3(x)) < 3.6 && x > -14 };
