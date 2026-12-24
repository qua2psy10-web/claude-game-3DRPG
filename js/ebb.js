// 第二部 第三章の土地。大潮の夜にだけ現れる海の底と、沖の岩
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, paperize, height, uniforms } from './world.js';
import { tide } from './port.js';

export const EBB = {
  gate: { x: -6, z: 60 }, q1: { x: -17, z: 39 }, q2: { x: 13, z: 25 }, q3: { x: -10, z: 5 }, q4: { x: 4, z: -22 },
  arena: { x: 4, z: -22, r: 11.4, y: -5.6 }, rock: { x: -2, z: -60 }, hut: { x: -4.6, z: -63.4 }, lamp: { x: 1.6, z: -63 }, sensei: { x: -.4, z: -58.6 },
  kui: [[-13.4, 52.6], [-24.5, 31.5], [5.6, 33.5], [21.8, 17], [-18.6, 1.5], [3.4, -48.4], [-6.6, -57]],
  plates: [0, 1, 2, 3, 4, 5].map(i => ({ x: 4 + Math.cos(i * Math.PI / 3 + .52) * 6.5, z: -22 + Math.sin(i * Math.PI / 3 + .52) * 6.5 })), plateR: 2.3,
};
// 歩ける道の背。[x, z, 高さ]
const SPINE = [[-6, 66, -2], [-6, 58, -2.7], [-14, 48, -3.4], [-17, 38, -3.8], [-6, 31, -4.2], [6, 28, -4.4], [15, 22, -4.5], [10, 13, -4.6], [-2, 8, -4.3], [-11, 3, -4.0], [-5, -7, -4.6], [4, -22, -5.4], [8, -36, -4.9], [2, -46, -4.3], [-2, -60, -3.4]];
export const spine = (x, z) => { let m = 99, w = 0, y = 0; for (let i = 1; i < SPINE.length; i++) { const [ax, az, ah] = SPINE[i - 1], [bx, bz, bh] = SPINE[i], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t), k = 1 / (d * d + 1.5) ** 2; m = Math.min(m, d); w += k; y += k * (ah + (bh - ah) * t); } return [m, y / w]; };
const { arena: A, rock: R } = EBB;
const POOLS = [[-6.5, 41.5, 2.3], [-22, 44, 1.8], [1.5, 21.5, 2.4], [18.5, 30, 1.9], [-15.8, 9.4, 2.6], [-4, 11.6, 2.1], [-13.5, -3.4, 1.8], [11.8, -39.4, 2.2]];
function ebbHeight(x, z) {
  const [d, y] = spine(x, z), n = fbm(x * .11 + 13, z * .11 + 2) - .5; let h = y + n * 1.5 * smooth(1, 6, d) + noise(x * .8, z * .8) * .07;
  for (const [px, pz, r] of POOLS) h -= .62 * (1 - smooth(r * .55, r * 1.15, Math.hypot(x - px, z - pz)));
  h = lerp(h, -11, smooth(12.5, 20, d + n * 4)); const da = Math.hypot(x - A.x, z - A.z); h = lerp(A.y, h, smooth(A.r + .2, A.r + 5, da));
  const dr = Math.hypot(x - R.x, (z - R.z) * .95); return lerp(2.4 + n * .5, h, smooth(7.6, 14.5, dr + n * 1.6));
}
const C = n => new THREE.Color(n), COL = { sand: C('#c9bfa0'), sand2: C('#a9a98f'), weed: C('#5f8f78'), rock: C('#7d858c'), rock2: C('#a2a8a6'), hollow: C('#8c8a9c'), deep: C('#24566b'), coral: C('#c98f82') };
function ebbColor(x, z, out) {
  const h = height(x, z), n = fbm(x * .14 + 3, z * .14 + 8), e = .6, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), da = Math.hypot(x - A.x, z - A.z), dr = Math.hypot(x - R.x, z - R.z);
  out.copy(COL.sand).lerp(COL.sand2, smooth(.35, .7, n)); out.lerp(COL.weed, smooth(.56, .7, fbm(x * .09 + 40, z * .09)) * .85); out.lerp(COL.coral, smooth(.64, .74, fbm(x * .17 + 70, z * .17)) * .6); out.lerp(COL.hollow, (1 - smooth(A.r - 2, A.r + 4, da)) * .75); out.lerp(n > .5 ? COL.rock : COL.rock2, Math.max(smooth(.6, 1, sl), 1 - smooth(9, 15, dr))); out.lerp(COL.deep, smooth(-6.4, -8, h)); return out;
}
export const deepAt = (x, z) => ebbHeight(x, z) < -6.7 || z > 65.5 || Math.abs(x) > 60 || z < -72;

function buildEbb(scene) {
  makeGround(scene);
  const N = 120, geo = new THREE.PlaneGeometry(170, 170, N, N).rotateX(-Math.PI / 2), pos = geo.attributes.position, aH = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); aH[i] = ebbHeight(x, z); if (Math.abs(x) > 84.9) { pos.setX(i, Math.sign(x) * 300); aH[i] = -11; } if (Math.abs(z) > 84.9) { pos.setZ(i, Math.sign(z) * 300); aH[i] = -11; } }
  geo.setAttribute('aH', new THREE.BufferAttribute(aH, 1)); const seaMat = paperize(new THREE.MeshLambertMaterial({ color: '#3f8fb0', emissive: '#0f3f56', transparent: true }), false, 'sea'), sea = new THREE.Mesh(geo, seaMat); sea.frustumCulled = false; sea.renderOrder = 1; scene.add(sea);
  // 潮だまり
  const pm = new THREE.MeshLambertMaterial({ color: '#5fb0c4', emissive: '#1d5f7a', transparent: true, opacity: .72 }); for (const [x, z, r] of POOLS) { const m = new THREE.Mesh(new THREE.CircleGeometry(r * 1.1, 22).rotateX(-Math.PI / 2), pm); m.position.set(x, ebbHeight(x, z) + .36, z); m.receiveShadow = true; scene.add(m); }

  const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n), ico = r => new THREE.IcosahedronGeometry(r, 1), dode = r => new THREE.DodecahedronGeometry(r);
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  // 海藻。水がないのに立ったまま揺れる
  const weedMat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })), base = weedMat.onBeforeCompile;
  weedMat.onBeforeCompile = sh => { base(sh); sh.vertexShader = sh.vertexShader.replace('vec4 wq = vec4(transformed,1.);', 'vec4 wq = vec4(transformed,1.); { vec3 o = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float k = max(transformed.y,0.); wq.x += sin(uTime*.9+o.x*.35+k*.7)*k*k*.028; wq.z += cos(uTime*.7+o.z*.4+k*.6)*k*k*.02; }'); }; weedMat.customProgramCacheKey = () => 'weed';
  const strand = (x, z, h, c, tw) => [...Array(6)].map((_, i) => part(box(.34 - i * .03, h / 6 + .04, .05), i % 2 ? c[0] : c[1], { p: [x + Math.sin(i * .8 + tw) * .13, h / 6 * (i + .5), z + Math.cos(i * .7 + tw) * .13], r: [0, i * .5 + tw, 0] })), kelpG = merge([...strand(0, 0, 4.6, ['#4c8a5c', '#3d7550'], 0), ...strand(.55, .3, 3.6, ['#6a9a4e', '#578642'], 2), ...strand(-.4, .45, 4.1, ['#4f8f74', '#407a62'], 4), part(dode(.4), '#6f7a78', { p: [.1, .05, .2], s: [1.4, .6, 1.2] })], true), low = merge([0, 1, 2, 3, 4].map(i => part(cone(.09, .95, 4), i % 2 ? '#7f9a52' : '#8c5a62', { p: [Math.cos(i * 1.3) * .2, .4, Math.sin(i * 1.3) * .2], r: [Math.sin(i * 1.3) * .5, 0, -Math.cos(i * 1.3) * .5] })), true);
  const coral = merge([...[[0, 0, 0, 1.3], [.3, .1, -.5, .95], [-.32, -.05, .5, 1.0], [.05, .3, .2, .8]].map(([x, z, r, h], i) => part(cyl(.07, .13, h, 6), i % 2 ? '#e58f7c' : '#f0b08a', { p: [x, h / 2, z], r: [0, 0, r] })), ...[[0, 1.35, 0], [.52, .95, .1], [-.56, .95, -.05], [-.05, .85, .3]].map(p => part(ico(.17), '#f7d9c2', { p })), part(dode(.36), '#8a8f94', { s: [1.4, .5, 1.2] })], true);
  const stack = merge([part(dode(1.5), '#6d767d', { p: [0, .7, 0], s: [1.15, .85, 1.1] }), part(dode(1.15), '#7f888d', { p: [.2, 2.1, .1], s: [1.1, .8, 1], r: [.3, 1, 0] }), part(dode(.8), '#949c9e', { p: [-.1, 3.2, 0], s: [1.1, .75, 1], r: [0, 2, .2] }), part(sph0(.4), '#5f8f78', { p: [.9, 1.4, .8], s: [1, .4, 1] })], true), rock = merge([part(dode(.8), '#7a838a', { s: [1.2, .8, 1] }), part(dode(.45), '#959d9f', { p: [.8, -.1, .4] }), part(sph0(.3), '#6f9a8c', { p: [-.4, .5, .2], s: [1, .4, 1] })], true);
  const star = merge([0, 1, 2, 3, 4].map(i => part(cone(.12, .5, 4), '#e58b6f', { p: [Math.cos(i * 1.2566) * .22, .07, Math.sin(i * 1.2566) * .22], r: [0, -i * 1.2566, -1.57] })), true), shell = merge([part(cone(.2, .24, 9), '#f3e7d2', { p: [0, .1, 0] }), part(cone(.14, .2, 9), '#d9b8a2', { p: [.4, .08, .2], r: [.4, 0, .3] })], true);
  function sph0(r) { return new THREE.SphereGeometry(r, 8, 6); }
  const G = rng(7719), sp = { kelp: [], low: [] }, sq = { coral: [], stack: [], rock: [], star: [], shell: [] }, keep = [EBB.gate, EBB.q1, EBB.q2, EBB.q3, ...EBB.kui.map(([x, z]) => ({ x, z }))], clear = (x, z, m) => keep.every(k => Math.hypot(x - k.x, z - k.z) > m) && Math.hypot(x - A.x, z - A.z) > A.r + 1.8 + m * .2 && Math.hypot(x - R.x, z - R.z) > 14 && POOLS.every(p => Math.hypot(x - p[0], z - p[1]) > p[2] + .6) && Math.hypot(x - 20, z - 25.6) > 6;
  for (let i = 0; i < 6000 && sp.kelp.length < 96; i++) { const x = (G() - .5) * 74, z = 62 - G() * 116, [d] = spine(x, z), h = ebbHeight(x, z), wood = Math.hypot(x + 18, z - 38) < 14; if (h < -7.4 || d < (wood ? 2.6 : 5.6) || !clear(x, z, wood ? 2.7 : 3.6) || G() > (wood ? .8 : .2) || sp.kelp.some(o => Math.hypot(o.x - x, o.z - z) < 1.7)) continue; const s = .7 + G() * .55; sp.kelp.push({ x, z, s, y: G() * 6 }); if (d < 9) colliders.push({ x, z, r: .38 }); }
  for (let i = 0; i < 2600 && sq.stack.length < 26; i++) { const x = (G() - .5) * 76, z = 62 - G() * 112, [d] = spine(x, z); if (d < 9 || d > 16 || !clear(x, z, 5) || sq.stack.some(o => Math.hypot(o.x - x, o.z - z) < 7)) continue; const s = .8 + G() * .8; sq.stack.push({ x, z, s, y: G() * 6 }); colliders.push({ x, z, r: 1.7 * s }); }
  for (let i = 0; i < 900 && sq.rock.length < 44; i++) { const x = (G() - .5) * 60, z = 62 - G() * 112, [d] = spine(x, z); if (d < 3.4 || d > 13 || !clear(x, z, 3.2)) continue; const s = .4 + G() * .6; sq.rock.push({ x, z, s, y: G() * 6 }); colliders.push({ x, z, r: s }); }
  for (let i = 0; i < 1500; i++) { const x = (G() - .5) * 60, z = 62 - G() * 112, [d] = spine(x, z); if (d > 12 || !clear(x, z, 1.6)) continue; const k = G(); if (k < .1 && d > 3 && sq.coral.length < 46) { sq.coral.push({ x, z, s: .7 + G() * .7, y: G() * 6 }); colliders.push({ x, z, r: .4 }); } else if (k < .16) sq.star.push({ x, z, s: .7 + G() * .6, y: G() * 6 }); else if (k < .3) sq.shell.push({ x, z, s: .6 + G() * .8, y: G() * 6 }); else if (k < .62) sp.low.push({ x, z, s: .6 + G() * .8, y: G() * 6 }); }
  plant(scene, { kelp: kelpG, low }, sp, weedMat, ['low']); plant(scene, { coral, stack, rock, star, shell }, sq, mat, ['star', 'shell']);
  // 沈んだ荷舟
  const wood = '#6f5a48', w2 = '#87705a', ribs = [...Array(8)].flatMap((_, i) => { const z = -4.2 + i * 1.2, w = 1.9 * Math.sin((i + 1.2) / 9.4 * Math.PI) + .35; return [-1, 1].map(s => part(box(.2, 2.6, .2), wood, { p: [s * (w + .1), 1.05, z], r: [0, 0, s * -.42] })); }), planks = [0, 1, 2].flatMap(j => [...Array(6)].map((_, i) => { const z = -3.8 + i * 1.5, w = 1.9 * Math.sin((i + 1) / 7.6 * Math.PI) + .3; return part(box(.12, .5, 1.56), (i + j) % 2 ? wood : w2, { p: [-(w - .15 + j * .24), .45 + j * .52, z], r: [0, 0, .42] }); }));
  const wreck = add(merge([...ribs, ...planks, part(box(.3, .34, 10.4), wood, { p: [0, .1, 0] }), part(box(.28, 2.9, .3), w2, { p: [0, 1.3, 5.2], r: [.45, 0, 0] }), part(cyl(.13, .17, 5.2), w2, { p: [.6, 1.9, .3], r: [0, 0, -.72] }), ...[-2, -.6, 1.4].map((z, i) => part(cyl(.42, .42, .8, 10), ['#a08a63', '#8f7a58', '#b39c72'][i], { p: [.7 - i * .3, .5, z], r: [1.3, 0, i] })), part(sph0(.5), '#5f8f78', { p: [-1.6, 1.7, -1], s: [.5, .5, 1.6] })], true), 20.4, 26, .5, 0, height(19, 25) - .5); wreck.rotation.z = -.24;
  for (const [x, z] of [[20.4, 26], [18.6, 22.8], [22.2, 29.2], [19.4, 24.3], [21.4, 27.6]]) colliders.push({ x, z, r: 1.9 });
  return { sea, POOLS, update(t) { sea.position.y = tide.y + Math.sin(t * .8) * .04; pm.opacity = .7 + Math.sin(t * 1.3) * .06; } };
}
AREAS.ebb = { height: ebbHeight, color: ebbColor, build: buildEbb, still: true, wet: (x, z) => ebbHeight(x, z) < -6.7 };
