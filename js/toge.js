// 第四部の土地「ひとえ峠」。測っていない白い山に、地図の絵だけが紙の景色になって立っている
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, GLSL, uniforms, colliders, fbm, noise, smooth, lerp, rng, makeGround, plant, flora, house, paperize, height } from './world.js';

export const TOGE = {
  start: { x: 0, z: 61 }, arena: { x: 1, z: -27, r: 9.8 }, bridge: { x: -14, z: -50, y: 9, end: -34.2 }, steps: { x: -21, z: -36 },
  path: [[0, 68], [0, 55], [-7, 48], [-11, 40], [-7, 31], [4, 27], [14, 25], [20, 17], [17, 8], [6, 6], [-8, 6], [-14, -2], [-9, -9], [2, -10], [14, -11], [21, -18], [17, -27], [1, -27], [-9, -31], [-14, -32.6]],
  // 地図に描かれた五つの場所。dir: 正面が向いている方(来た道の方)
  places: [{ id: 'shimizu', x: -16.4, z: 41.6, r: 6.6, dir: .92 }, { id: 'koya', x: 22, z: 27, r: 7.6, dir: -1.57, fake: true }, { id: 'jizo', x: -17.4, z: 8, r: 7, dir: 1.62 }, { id: 'matsu', x: 24.6, z: -9.4, r: 7, dir: -1.75 }, { id: 'hashi', x: -14, z: -34, r: 4.4, dir: 1.57, fake: true }],
  // つづきの道の絵。まっすぐ行くと、ぶつかる
  walls: [{ x: 1.5, z: 50.4, dir: 0 }, { x: 20.6, z: 4.4, dir: .1 }, { x: -16.6, z: -7.4, dir: .35 }],
  flats: { pine: [], sakura: [], maple: [], broad: [] }, peaks: [{ x: 33, z: 27, s: 1.25, dir: -1.57 }, { x: -31, z: 14, s: 1.05, dir: 1.57 }, { x: 36, z: -14, s: 1.1, dir: -1.6 }, { x: -4, z: 35, s: .62, dir: .3 }],
};
const { path: PATH, places: PL, arena: A, bridge: B } = TOGE, H = Math.hypot, WIDE = 4.8;
const seg = (x, z, l = PATH) => { let m = 99, k = 0; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = H(x - ax - dx * t, z - az - dz * t); if (d < m) { m = d; k = i; } } return [m, k]; };
// 歩ける範囲から、どれだけ外にいるか(m)
export const togeOuter = (x, z) => Math.max(Math.min(seg(x, z)[0] - WIDE, H(x - A.x, z - A.z) - 9.9, ...PL.slice(0, 4).map(p => H(x - p.x, z - p.z) - p.r), Math.max(Math.abs(x + 15) - 9, Math.abs(z + 33) - 3.4)), -36.5 - z, z - 64.5);
const BASE = [[-90, 9], [-18, 9], [-10, 8.6], [6, 6.6], [27, 3.6], [48, .8], [66, 0], [90, 0]];
const base = z => { for (let i = 1; i < BASE.length; i++) if (z <= BASE[i][0]) { const [a, p] = BASE[i - 1], [b, q] = BASE[i]; return p + (q - p) * (z - a) / (b - a); } return 0; };
export function togeHeight(x, z) {
  const o = togeOuter(x, z), n = fbm(x * .1 + 77, z * .1 + 13) - .5, flat = Math.max(1 - smooth(9, 15, H(x - A.x, z - A.z)), 1 - smooth(4, 10, H(x - B.x, z + 34)), 1 - smooth(5, 9, H(x - PL[1].x, z - PL[1].z)));
  let h = base(z) + n * lerp(1.5, .2, flat); if (o > 0 && z > -40) h += smooth(0, 4, o) * 2.1 * (.7 + fbm(x * .13, z * .13) * .6) + Math.min(25, Math.max(0, o - 5) * .8) * (.7 + fbm(x * .05 + 4, z * .05) * .7);
  const far = 9 + n * 1.2 + smooth(24, 46, Math.abs(x + 6)) * 13 * (.6 + fbm(x * .07, z * .07) * .8) + smooth(-76, -84, z) * 9; h = lerp(h, far, smooth(-40, -58, z));
  return lerp(-7 + noise(x * .3, z * .3) * 1.5, h, Math.pow(smooth(6.8, 12.3, Math.abs(z - B.z)), .8));
}
const C = n => new THREE.Color(n), COL = { g1: C('#5f9440'), g2: C('#86b04c'), dirt: C('#c9a676'), rock: C('#7f7b74'), rock2: C('#a39c8e'), bed: C('#6d7466') };
function togeColor(x, z, out) {
  const n = fbm(x * .12 + 9, z * .12 + 3), e = .6, sl = H(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e), [d] = seg(x, z);
  out.copy(COL.g1).lerp(COL.g2, smooth(.3, .7, n)).lerp(COL.dirt, 1 - smooth(1, 1.9, d + (noise(x * .8, z * .8) - .5))); out.lerp(n > .5 ? COL.rock : COL.rock2, smooth(.8, 1.3, sl)); if (height(x, z) < -4) out.lerp(COL.bed, .6); return out;
}

// ---- 絵の具で塗られた物 ----
// 光のあたり方を、はじめから色に焼きこむ。flat を渡すと、正面(+z)から見た姿のまま、紙の厚さにつぶす
const LIGHT = new THREE.Vector3(-.44, .72, .54).normalize(), PAPER = C('#efe8d6');
export function bake(geo, flat = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, c = g.attributes.color, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Color(), pos = new Float32Array(p.array), col = new Float32Array(p.count * 3), nor = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a); b.cross(d).normalize(); const back = flat && b.z < .01, k = back ? .86 + .1 * b.y : .56 + .56 * Math.max(0, b.dot(LIGHT)) + .1 * b.y;
    for (let j = 0; j < 3; j++) { if (back) q.copy(PAPER); else q.setRGB(c.array[(i + j) * 3], c.array[(i + j) * 3 + 1], c.array[(i + j) * 3 + 2]); col.set([q.r * k, q.g * k, q.b * k], (i + j) * 3); nor.set([b.x, b.y, b.z], (i + j) * 3); if (flat) pos[(i + j) * 3 + 2] *= flat; }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return o;
}
// 絵の具の材質。土地と一緒に揺れる。sweep: 測ると、ぱたんと倒れて消える
export const fold = { value: new THREE.Vector3(0, 0, -20) };   // x, z, r。この輪の中の絵がたたまれる
export function paint(sweep = false, extra = {}, see = true) {   // sweep が 'fold' なら、測量ではなく fold の輪で倒れる
  const gone = sweep === 'fold' ? '1.-smoothstep(uFold.z-7.,uFold.z,distance(anchor,uFold.xy))' : sweep ? 'smoothstep(.1,.7,surv(anchor))' : '0.';
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...extra });
  m.onBeforeCompile = sh => {
    for (const k of ['uS', 'uTime', 'uHero', 'uSee', 'uBlue', 'uNight', 'uStill', 'uInk', 'uWalk', 'uWalkOn']) sh.uniforms[k] = uniforms[k];
    sh.uniforms.uFold = fold; sh.vertexShader = 'varying vec3 vW; varying float vG; uniform vec3 uFold;\n' + GLSL + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 wq = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        vec2 anchor = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz; vG = ${gone}; wq.y *= 1.-vG; wq = instanceMatrix*wq;
      #else
        vec2 anchor = (modelMatrix*wq).xz; vG = ${gone};
      #endif
      wq = modelMatrix*wq; wq.y += (1.-surv(anchor))*wob(anchor); vW = wq.xyz; vec4 mvPosition = viewMatrix*wq; gl_Position = projectionMatrix*mvPosition;`);
    sh.fragmentShader = 'varying vec3 vW; varying float vG; uniform vec3 uHero; uniform float uSee;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      if(vG>.96) discard;
      if(${see ? 'uSee>.5' : 'false'}){ vec3 ab = uHero-cameraPosition; float tt = dot(vW-cameraPosition,ab)/dot(ab,ab); if(tt<.93){ float dd = length(vW-cameraPosition-ab*max(tt,0.)); float dither = fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584)))); if(smoothstep(.9,2.3,dd)<dither+.04) discard; } }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'paint' + sweep + see; return m;
}
// 平らな絵。list: [[点の並び], 色]。あとの物ほど手前。裏は白い紙
export function card(list, back = 0) {
  const L = [], sh = pts => new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))); list.forEach(([pts, c], i) => L.push(part(sh(pts), c, { p: [0, 0, .02 + i * .012] })));
  const b = sh(list[back][0]).toNonIndexed(), a = b.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) { const t = a[i + 3 + k]; a[i + 3 + k] = a[i + 6 + k]; a[i + 6 + k] = t; } L.push(part(b, '#ece5d3')); return merge(L);
}
export const disc = (x, y, r, n = 18, sx = 1) => [...Array(n)].map((_, i) => [x + Math.cos(i / n * 6.2832) * r * sx, y + Math.sin(i / n * 6.2832) * r]);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 7) => new THREE.CylinderGeometry(a, b, h, n), ico = r => new THREE.IcosahedronGeometry(r, 1);
export const brace = (h, d = .8) => part(box(.09, H(h, d), .09), '#a98255', { p: [0, h / 2, -d / 2 - .03], r: [-Math.atan2(-d, h), 0, 0] });

function buildToge(scene) {
  makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(3107), T = TOGE, spots = { conifer: [], broad: [], rock: [], tuft: [], flower: [] }, F = T.flats;
  const add = (g, x, z, ry = 0, r = 0, y) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y ?? height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  const far = (l, x, z, m) => l.every(c => H(c.x - x, c.z - z) > m), stay = [...PL.slice(0, 4), ...T.walls.map(w => ({ ...w, r: 4 })), { x: A.x, z: A.z, r: 15 }, ...PL.slice(0, 4).map(p => ({ x: p.x + Math.sin(p.dir) * 9 + Math.cos(p.dir) * 2, z: p.z + Math.cos(p.dir) * 9 - Math.sin(p.dir) * 2, r: 4.6 })), { x: B.x, z: -36, r: 7 }];
  // 絵の木。来る人のほうを、みんな向いている
  const all = [], kinds = ['sakura', 'maple', 'broad', 'pine', 'sakura', 'broad', 'maple'];
  for (let i = 1; i < PATH.length - 2; i++) { const [ax, az] = PATH[i - 1], [bx, bz] = PATH[i], l = H(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; for (let d = 1; d < l; d += 1.5) for (const s of [-1, 1]) { const o = 3.6 + R() * 4.4, x = ax + ux * d - uz * s * o, z = az + uz * d + ux * s * o, q = togeOuter(x, z); if (q < -1.5 || q > 5 || z < -25 || !far(all, x, z, 1.9) || stay.some(p => H(p.x - x, p.z - z) < p.r - (p.r > 6 ? 1.2 : 0))) continue; const p = { x, z, s: .85 + R() * .5, y: Math.atan2(-ux, -uz) + (R() - .5) * .3 }; all.push(p); F[kinds[Math.floor(R() * 7)]].push(p); colliders.push({ x, z, r: .3, flat: true }); } }
  // ほんとうの木と岩。測るまでは、白い
  for (let i = 0, n = 0; i < 9000 && n < 210; i++) { const x = (R() - .5) * 120, z = 66 - R() * 104, o = togeOuter(x, z); if (o < 1.4 || o > 26 || !far(colliders, x, z, 2.3) || (T.peaks.some(p => H(p.x - x, p.z - z) < 5))) continue; const s = .85 + R() * .6; spots[R() < .68 ? 'conifer' : 'broad'].push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: .42 * s }); n++; }
  for (let i = 0, n = 0; i < 700 && n < 40; i++) { const x = (R() - .5) * 90, z = 62 - R() * 98, o = togeOuter(x, z); if (o < .3 || o > 9 || !far(colliders, x, z, 1.7)) continue; const s = .55 + R() * .9; spots.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s * .9 }); n++; }
  for (let i = 0; i < 2200; i++) { const x = (R() - .5) * 74, z = 64 - R() * 101, o = togeOuter(x, z); if (o > 7 || seg(x, z)[0] < 1.6 || H(x - A.x, z - A.z) < 8) continue; spots[R() < .14 ? 'flower' : 'tuft'].push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
  for (let i = 0, n = 0; i < 900 && n < 60; i++) { const x = -6 + (R() - .5) * 100, z = -64 - R() * 18; if ((Math.abs(x + 8) < 24 && z > -78) || !far(colliders, x, z, 2.4)) continue; spots.conifer.push({ x, z, s: .9 + R() * .6, y: R() * 6 }); colliders.push({ x, z, r: .4 }); n++; }
  plant(scene, { conifer: flora.conifer(), broad: flora.round('#6f9f3c', '#86b04a', '#5e8c33'), rock: flora.rock(), tuft: flora.tuft(), flower: flora.flower() }, spots, mat, ['tuft', 'flower']);

  const river = new THREE.Mesh(new THREE.PlaneGeometry(170, 17, 60, 6).rotateX(-Math.PI / 2), paperize(new THREE.MeshLambertMaterial({ color: '#4f9fb0', emissive: '#12404a' }), false, true)); river.position.set(0, -4.9, B.z); scene.add(river);
  // 谷底へ下りる、古い石段。向こう岸へ上がる段もある
  const st = [], sx = T.steps.x; for (const s of [1, -1]) for (let i = 0; i < 40; i++) { const x = sx - i * .5, y = 9 - i * .36; let a = B.z + s * 7, b = B.z + s * 13; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (height(x, m) > y) b = m; else a = m; } st.push(part(box(.75, .3, 1.7), i % 3 ? '#a69f92' : '#8f887b', { p: [x, y - .02, a + s * .2], r: [0, (i % 5 - 2) * .03, 0] })); }
  const sm = new THREE.Mesh(merge(st, true), mat); sm.receiveShadow = true; scene.add(sm);
  // 向こう岸の、紙すきの町かさね
  const h1 = house('#eee5d2', '#5a6f86', 4.4), h2 = house('#e8dcc4', '#8c5a44', 3.8), h3 = house('#f0e8d8', '#6d7f5c', 5, 3.8); [[-22, -70, .2, h1], [-15.5, -72, 0, h3], [-8, -69.5, -.1, h2], [-1, -72, .1, h1], [6, -70, -.2, h3], [12.5, -72.6, -.3, h2], [-28, -73, .4, h2], [-11.5, -77, 0, h1], [2.5, -77.4, 0, h2]].forEach(([x, z, r, g]) => add(g, x, z, r));
  const rack = merge([...[-1, 0, 1].map(s => part(cyl(.05, .06, 2.1), '#7a5a3c', { p: [s * 1.6, 1, 0] })), part(cyl(.04, .04, 3.6), '#8a6a48', { p: [0, 2, 0], r: [0, 0, 1.57] }), ...[...Array(6)].map((_, i) => part(box(.46, 1.1, .02), i % 5 === 2 ? '#f0b9b0' : '#fffdf4', { p: [-1.4 + i * .56, 1.4, .02 * (i % 2)] }))], true); for (const [x, z] of [[-18.6, -65.6], [-12, -65.2], [-4.6, -65.8], [2.6, -65.4], [9, -66.2]]) add(rack, x, z, (x % 3) * .08);
  const kite = merge([part(box(1.5, 1.9, .05), '#e8553a', { p: [0, 0, 0] }), part(box(.9, .9, .07), '#fbf3da', { p: [0, .1, 0] }), part(ico(.28), '#26231d', { p: [0, .1, 0], s: [1, 1, .3] }), part(cyl(.02, .02, 2.4, 4), '#fbf3da', { p: [-.4, -2, 0], r: [0, 0, .12] }), part(cyl(.02, .02, 2.4, 4), '#fbf3da', { p: [.4, -2, 0], r: [0, 0, -.12] })], true), kites = [[-17, 19, -72], [-3, 22, -74], [9, 18.5, -71]].map(([x, y, z]) => add(kite, x, z, 0, 0, y));
  return { update(t) { kites.forEach((k, i) => { k.rotation.z = Math.sin(t * 1.3 + i * 2) * .22; k.position.y = 19 + (i % 2) * 3 + Math.sin(t * .9 + i) * .6; }); } };
}
AREAS.toge = { height: togeHeight, color: togeColor, build: buildToge, wet: (x, z) => togeHeight(x, z) < -5 };
