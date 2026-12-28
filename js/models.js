// 人物・敵・橋・小物の形
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { HALF, DEPTH, valleyHeight as height } from './world.js';

const grad = new THREE.DataTexture(new Uint8Array([120, 120, 120, 255, 200, 200, 200, 255, 255, 255, 255, 255]), 3, 1);
grad.magFilter = grad.minFilter = THREE.NearestFilter; grad.needsUpdate = true;
export const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
export const ink = new THREE.MeshBasicMaterial({ color: '#2a2620', side: THREE.BackSide });
ink.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal)*.022;'); };

export const sph = (r, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n);
export const tor = (r, t, arc = 6.3) => new THREE.TorusGeometry(r, t, 6, 18, arc);
export function mk(list, p = [0, 0, 0], mat = toon) {
  const g = merge(list), m = new THREE.Mesh(g, mat); m.castShadow = true;
  if (mat === toon) m.add(new THREE.Mesh(g, ink));
  m.position.set(...p); return m;
}

// 紅白の測量ポール(ポル)。先端に顔がある
export function makePole() {
  const L = []; for (let i = 0; i < 6; i++) L.push(part(cyl(.045, .045, .34, 8), i % 2 ? '#f7f3ea' : '#d5301f', { p: [0, .3 + i * .34, 0] }));
  L.push(part(cone(.045, .16, 8), '#555', { p: [0, .06, 0], r: [Math.PI, 0, 0] }));
  L.push(part(sph(.15), '#f7f3ea', { p: [0, 2.3, 0] }), part(sph(.155, 14, 6), '#d5301f', { p: [0, 2.36, 0], s: [1, .75, 1] }));
  for (const s of [-1, 1]) L.push(part(sph(.026, 6, 6), '#1d1a16', { p: [s * .055, 2.27, .137] }));
  L.push(part(sph(.03, 6, 6), '#f0a08c', { p: [.1, 2.225, .105], s: [1, .6, .5] }), part(sph(.03, 6, 6), '#f0a08c', { p: [-.1, 2.225, .105], s: [1, .6, .5] }));
  return mk(L);
}

export function makeHuman(o) {
  const g = new THREE.Group(), k = o.skin || '#f3cba4', dark = '#1d1a16';
  const leg = s => { const m = mk([part(cyl(.1, .09, .42), o.legs, { p: [0, -.2, 0] }), part(box(.17, .13, .27), o.shoes || '#4b3526', { p: [0, -.44, .04] })], [s * .13, .5, 0]); return m; };
  const arm = s => mk([part(cyl(.085, .075, .4), o.sleeve || o.top, { p: [0, -.18, 0] }), part(sph(.085, 8, 8), k, { p: [0, -.41, 0] })], [s * .29, .99, 0]);
  const legL = leg(-1), legR = leg(1), armL = arm(-1), armR = arm(1);
  const body = new THREE.Group();
  const bl = [part(cyl(.2, .27, .56, 12), o.top, { p: [0, .77, 0] })];
  if (o.robe) bl.push(part(cyl(.24, .36, .5, 12), o.robe, { p: [0, .42, 0] }));
  if (o.belt) bl.push(part(cyl(.265, .27, .09, 12), o.belt, { p: [0, .62, 0] }));
  if (o.vest) bl.push(part(cyl(.215, .28, .42, 12, 1), o.vest, { p: [0, .82, 0] }), part(box(.045, .42, .03), '#f3ead0', { p: [-.12, .82, .235], r: [-.13, 0, 0] }), part(box(.045, .42, .03), '#f3ead0', { p: [.12, .82, .235], r: [-.13, 0, 0] }));
  if (o.scarf) bl.push(part(tor(.17, .07), o.scarf, { p: [0, 1.05, 0], r: [1.57, 0, 0] }), part(box(.12, .34, .05), o.scarf, { p: [.13, .92, -.26], r: [.35, 0, .2] }));
  if (o.pack) bl.push(part(box(.36, .4, .2), '#9a6b3e', { p: [0, .84, -.31] }), part(box(.38, .1, .22), '#7c5330', { p: [0, 1.0, -.31] }), part(cyl(.06, .06, .56, 8), '#f5f0e0', { p: [0, 1.12, -.31], r: [0, 0, 1.57] }));
  if (o.cloak) bl.push(part(new THREE.CylinderGeometry(.2, .52, 1.05, 12, 1, false), o.cloak, { p: [0, .62, -.05] }), part(tor(.2, .1), '#3b3f4a', { p: [0, 1.1, 0], r: [1.57, 0, 0] }));
  body.add(mk(bl)); if (o.stoop) body.rotation.x = .16;
  const hl = [part(sph(.32, 18, 14), k, { s: [1, .96, .95] })];
  for (const s of [-1, 1]) {
    hl.push(part(sph(.04, 8, 8), dark, { p: [s * .12, -.02, .29], s: [1, o.old ? .35 : 1.45, .5] }), part(sph(.05, 8, 8), '#ee9c86', { p: [s * .19, -.11, .245], s: [1, .6, .4] }));
    hl.push(part(box(.09, .018, .02), o.hair, { p: [s * .12, .085, .295], r: [-.2, 0, s * (o.brow ?? -.08)] }));
  }
  hl.push(part(box(.07, .014, .02), '#8a3b2c', { p: [0, -.14, .29] }));
  if (!o.bald) hl.push(part(sph(.345, 16, 12), o.hair, { p: [0, .06, -.05], s: [1, .94, .95] }), part(new THREE.SphereGeometry(.35, 14, 6, 0, 6.3, 0, .95), o.hair, { p: [0, .02, .02], r: [.18, 0, 0] }));
  if (o.bun) hl.push(part(sph(.14), o.hair, { p: [0, .36, -.14] }));
  if (o.long) hl.push(part(cyl(.2, .12, .6), o.hair, { p: [0, -.22, -.24], r: [.12, 0, 0] }));
  if (o.cap) hl.push(part(new THREE.SphereGeometry(.365, 16, 7, 0, 6.3, 0, 1.45), o.cap, { p: [0, .07, -.02] }), part(cyl(.25, .25, .035, 16), o.cap, { p: [0, .11, .24], s: [1, 1, .9] }), part(box(.13, .1, .02), '#d8b24a', { p: [0, .21, .325], r: [-.4, 0, 0] }));
  if (o.hat) hl.push(part(cone(.62, .3, 16), o.hat, { p: [0, .32, 0] }), part(tor(.36, .025), '#a3372a', { p: [0, .24, 0], r: [1.57, 0, 0] }));
  if (o.band) hl.push(part(tor(.335, .035), o.band, { p: [0, .13, -.01], r: [1.45, 0, 0] }));
  if (o.beak) hl.push(part(new THREE.SphereGeometry(.375, 14, 9, 0, 6.3, 0, 1.75), '#22252d', { p: [0, .04, -.03] }), part(cone(.12, .42, 8), '#d9d2bf', { p: [0, .1, .47], r: [1.75, 0, 0] }), part(cone(.09, .3, 6), '#22252d', { p: [-.18, .36, -.14], r: [-.6, 0, .4] }), part(cone(.09, .3, 6), '#22252d', { p: [.18, .36, -.14], r: [-.6, 0, -.4] }));
  const head = mk(hl, [0, 1.36, o.stoop ? .16 : 0]);
  g.add(legL, legR, armL, armR, body, head);
  if (o.cane) { const c = mk([part(cyl(.03, .03, 1), '#7a5636', { p: [0, .1, 0] })], [0, -.4, .1]); armR.add(c); }
  if (o.lute) { const l = mk([part(sph(.24), '#b5743a', { s: [1, 1.25, .4] }), part(cyl(.035, .035, .6), '#5b3f2a', { p: [0, .5, 0] }), part(cyl(.07, .07, .02), '#2a2018', { p: [0, .03, .095], r: [1.57, 0, 0] })], [.05, .78, .34]); l.rotation.z = -1.0; g.add(l); }
  if (o.apron) body.add(mk([part(box(.34, .5, .04), o.apron, { p: [0, .66, .27] })]));
  g.scale.setScalar(o.scale || 1);
  const h = { group: g, legL, legR, armL, armR, body, head, phase: Math.random() * 6 };
  // v: 歩く速さ 0〜1
  h.walk = (dt, v) => {
    h.phase += dt * (v > .05 ? 6 + v * 6 : 2); const s = Math.sin(h.phase) * v;
    legL.rotation.x = s * .9; legR.rotation.x = -s * .9;
    if (!h.both) armL.rotation.x = -s * .7 + (o.lute ? -1.0 : 0); if (!h.armBusy) armR.rotation.x = s * .5 + (o.lute ? -1.1 : o.cane ? -.5 : o.pole ? -.55 : 0);
    if (!h.both) { armL.rotation.z = -.14; armR.rotation.z = .14; }
    const b = v > .05 ? Math.abs(Math.cos(h.phase)) * .05 * v : Math.sin(h.phase) * .012; body.position.y = b; head.position.y = 1.36 + b * 1.2;
  };
  return h;
}

export const PEOPLE = {
  hero: { hair: '#4a3324', top: '#f0ead8', vest: '#d8492c', legs: '#3f5570', scarf: '#f2c14b', cap: '#1f5a45', pack: 1, pole: 1 },
  tome: { hair: '#d9d4c8', top: '#77618a', robe: '#66517a', belt: '#d8b24a', legs: '#54456a', old: 1, bun: 1, cane: 1, stoop: 1, scale: .88 },
  lira: { hair: '#2f3e63', top: '#2f6f8f', robe: '#3b86a5', belt: '#f0c35a', legs: '#2f4a66', long: 1, hat: '#e3c987', lute: 1, scale: 1.02 },
  gen: { hair: '#3a2a20', top: '#51708a', legs: '#4a4038', apron: '#c9a872', band: '#f3efe4', skin: '#dea87c', scale: 1.12, brow: .15 },
  sou: { hair: '#8a7a5a', top: '#dfe5d8', robe: '#b9c8b2', belt: '#7c9a86', legs: '#8a9a86', long: 1 },
  crow: { hair: '#5a606e', top: '#2d313c', legs: '#23262e', cloak: '#2a2e39', beak: 1, scale: 1.16, brow: .3, skin: '#e8c4a4' },
};
export function makeCrow() {
  const h = makeHuman(PEOPLE.crow);   // 断ち鋏
  const bl = s => part(new THREE.CylinderGeometry(.015, .11, 1.25, 4), '#c9ced6', { p: [s * .07, 1.0, 0], s: [1, 1, .3], r: [0, 0, s * -.07] });
  const sh = mk([bl(-1), bl(1), part(cyl(.06, .06, .1, 8), '#d8b24a', { p: [0, .38, 0], r: [1.57, 0, 0] }), part(tor(.12, .03), '#7d2a20', { p: [-.14, .14, 0] }), part(tor(.12, .03), '#7d2a20', { p: [.14, .14, 0] })], [0, -.42, .08]);
  sh.rotation.x = 1.5; h.armR.add(sh); h.shears = sh; return h;
}

// ユラギ: 定まらない土地のかたまり
export function makeYuragi() {
  const g = new THREE.Group(), pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(t, .8)) * .62 * (1 - t * .25) + (i ? 0 : .3), t * 1.15)); } pts[10].x = 0;
  const L = [part(new THREE.LatheGeometry(pts, 16), '#f4f0e4')];
  for (const [y, r] of [[.24, .6], [.5, .585], [.76, .43], [.96, .25]]) L.push(part(tor(r, .016), '#4a443a', { p: [0, y, 0], r: [1.57, 0, 0] }));
  for (const s of [-1, 1]) L.push(part(sph(.07, 8, 8), '#1d1a16', { p: [s * .17, .66, .47], s: [.8, 1.5, .5] }));
  const body = mk(L); body.children[0].material = ink; g.add(body);
  const core = mk([part(new THREE.OctahedronGeometry(.2), '#e8321c')], [0, 1.42, 0], new THREE.MeshBasicMaterial({ vertexColors: true })); core.visible = false; g.add(core);
  return { group: g, body, core, r: .6 };
}
// キリツノ: 角で突進する霧の獣
export function makeKiri() {
  const g = new THREE.Group(), a = '#c3cfd6', b = '#8fa3b0';
  const body = mk([part(sph(.62), a, { p: [0, .95, -.1], s: [.9, .85, 1.35] }), part(sph(.5), '#eef1ee', { p: [0, 1.25, -.25], s: [.95, .7, 1.2] }), part(sph(.36), a, { p: [0, 1.1, .85], s: [.95, .9, 1.1] }),
    part(cone(.13, .95, 8), '#f2e6c4', { p: [0, 1.55, 1.25], r: [.85, 0, 0] }), part(cone(.08, .4, 6), '#f2e6c4', { p: [-.24, 1.5, .85], r: [.1, 0, .5] }), part(cone(.08, .4, 6), '#f2e6c4', { p: [.24, 1.5, .85], r: [.1, 0, -.5] }),
    ...[-1, 1].map(s => part(sph(.055, 8, 8), '#1d1a16', { p: [s * .24, 1.18, 1.1], s: [.6, 1.3, .8] })), part(cone(.28, .9, 8), '#eef1ee', { p: [0, 1.15, -1.1], r: [-1.9, 0, 0] })]);
  g.add(body); const legs = [];
  for (const [x, z] of [[-.32, .4], [.32, .4], [-.32, -.55], [.32, -.55]]) { const l = mk([part(cyl(.14, .1, .6, 8), b, { p: [0, -.28, 0] })], [x, .6, z]); legs.push(l); g.add(l); }
  const core = mk([part(new THREE.OctahedronGeometry(.24), '#e8321c')], [0, 2.1, 0], new THREE.MeshBasicMaterial({ vertexColors: true })); core.visible = false; g.add(core);
  return { group: g, body, legs, core, r: .85 };
}

const lam = new THREE.MeshLambertMaterial({ vertexColors: true });
export const solid = (list, p, cast = true) => { const m = new THREE.Mesh(merge(list, true), lam); m.position.set(...p); m.castShadow = cast; m.receiveShadow = true; return m; };
export function makeItem(kind) {
  const g = new THREE.Group();
  if (kind === 'wood') g.add(solid([0, 1, 2].map(i => part(cyl(.12, .12, 1.1, 7), i % 2 ? '#b57f4b' : '#9a6a3d', { p: [i === 2 ? 0 : (i - .5) * .26, i === 2 ? .34 : .13, 0], r: [1.57, 0, 0] })), [0, 0, 0]));
  if (kind === 'stone') g.add(solid([part(box(.55, .36, .42), '#a9a093', { p: [0, .18, 0] }), part(box(.4, .28, .34), '#bdb4a5', { p: [.05, .5, .02], r: [0, .4, 0] })], [0, 0, 0]));
  if (kind === 'vine') g.add(solid([part(tor(.34, .05), '#5c8a3a', { p: [0, .4, 0] }), part(tor(.29, .05), '#76a548', { p: [.03, .4, .07], r: [0, .12, 0] }), part(tor(.36, .045), '#6b9a40', { p: [-.02, .4, -.08], r: [0, -.1, 0] }), part(box(.12, .2, .32), '#c9a872', { p: [0, .75, 0] }),
    ...[-1, 1].map(k => part(cone(.1, .34, 4), '#9ccb5e', { p: [k * .4, .62, .05], r: [0, 0, -k * 1.0], s: [1, 1, .35] }))], [0, 0, 0]));
  return g;
}
// 測量点の目印
export function makeMarker() {
  const g = new THREE.Group();
  g.add(solid([part(box(.5, .3, .5), '#cfc7b8', { p: [0, .12, 0] }), part(box(.24, .06, .05), '#d5301f', { p: [0, .29, 0] }), part(box(.05, .06, .24), '#d5301f', { p: [0, .29, 0] })], [0, 0, 0]));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 26, 10, 1, true).translate(0, 13, 0), new THREE.MeshBasicMaterial({ color: '#d5301f', transparent: true, opacity: .34, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  g.add(beam); g.beam = beam; return g;
}
export function makeStub() {   // 落ちた橋の跡
  const g = new THREE.Group();
  for (const s of [1, -1]) {
    const z = -10 + s * (HALF + .3);
    g.add(solid([part(box(.3, 1.9, .3), '#6b5a48', { p: [-1.7, .8, 0], r: [0, 0, .08] }), part(box(.3, 1.2, .3), '#5e4e3e', { p: [1.7, .45, 0], r: [.1, 0, -.12] }), part(box(3, .12, .5), '#7a6650', { p: [0, .06, -s * .4] }), part(box(1.4, .12, .5), '#6b5a48', { p: [-.7, -.05, -s * 1.1], r: [s * -.3, .1, 0] }), part(box(.9, .1, .4), '#7a6650', { p: [1, -.4, -s * 1.3], r: [s * -.9, 0, .2] })], [0, 0, z]));
  }
  return g;
}

// ---- 橋。u は谷の中心を0、両端を±1とした位置 ----
export const deckY = { girder: () => .16, arch: u => .16 + 1.0 * (1 - u * u), rope: u => .16 - .95 * (1 - u * u) };
export function makeBridge(type, ground = height) {   // ground: 橋脚の台を置く地面。谷の外に置くときに渡す
  const g = new THREE.Group(), parts = [], L = HALF, Y = deckY[type], W1 = '#9a6a3d', W2 = '#b07d4a', W3 = '#74502f', S1 = '#a79d8e', S2 = '#bcb2a2', S3 = '#8d8375';
  const add = (list, u, y) => { const m = solid(list, [0, y ?? 0, -10 - u * L]); m.userData.u = u; parts.push(m); g.add(m); return m; };   // u=-1 が南岸
  const slope = u => Math.atan2(Y(u + .01) - Y(u - .01), .02 * L);
  const rail = (n, col, ph) => { for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1; add([-1, 1].flatMap(s => [part(box(.12, ph, .12), col, { p: [s * 1.6, ph / 2, 0] }), ...(i < n ? [part(box(.08, .08, 2 * L / n + .05), W2, { p: [s * 1.6, ph - .08 + (Y(u + 1 / n) - Y(u)), -L / n], r: [slope(u + 1 / n), 0, 0] })] : [])]), u, Y(u)); } };
  if (type === 'girder') {
    for (const s of [-1, 0, 1]) add([-1, 0, 1].map(k => part(box(.34, .5, 2 * L / 3 + .2), W3, { p: [k * 1.15, 0, 0] })), s * .667, -.18);
    for (const s of [-1, 1]) {   // 木製の橋脚
      const M = [], H = DEPTH - .4, zz = -10 - s * .333 * L, foot = ground(0, zz);
      for (const k of [-1, 1]) { M.push(part(box(.36, H + .3, .36), W1, { p: [k * 1.75, -H / 2, 0], r: [0, 0, k * .075] })); }
      for (const y of [.15, .45, .75]) M.push(part(box(3 + y * 1.6, .28, .3), W3, { p: [0, -H * y, 0] }));
      for (const k of [-1, 1]) M.push(part(box(.18, 5.6, .16), W2, { p: [0, -H * .3, k * .22], r: [0, 0, k * .72] }), part(box(.18, 6, .16), W2, { p: [0, -H * .6, k * .22], r: [0, 0, k * .78] }));
      M.push(part(box(3.2, .4, .5), W3, { p: [0, 0, 0] }), part(box(5.4, 2.8, 2.2), S3, { p: [0, foot + 1.9, 0] }));
      add(M, s * .333, -.5);
    }
    for (let i = 0; i < 50; i++) { const u = (i + .5) / 25 - 1; add([part(box(3.5, .12, .44), i % 3 ? W2 : W1)], u, .1); }
    rail(12, W1, 1.05);
  }
  if (type === 'arch') {
    const A = u => -.75 - 7.4 * u * u, n = 21;
    for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, sl = Math.atan2(-14.8 * u, L), len = 2 * L / n / Math.cos(sl); add([part(box(3.7, .95, len * 1.02), i % 2 ? S1 : S2, { r: [sl, 0, 0] })], u, A(u)); }
    for (let i = 0; i < 26; i++) { const u = (i + .5) / 13 - 1, top = Y(u) - .15, bot = A(u) + .3; if (top - bot > .15) add([part(box(3.5, top - bot, 2 * L / 26 * 1.01), i % 2 ? S3 : S1, { p: [0, (top + bot) / 2, 0] })], u, 0); }
    for (let i = 0; i < 26; i++) { const u = (i + .5) / 13 - 1; add([part(box(3.7, .22, 2 * L / 26 * 1.02), i % 2 ? S2 : '#c8bfae', { r: [slope(u), 0, 0] }), ...[-1, 1].map(s => part(box(.3, .7, 2 * L / 26 * 1.03), i % 2 ? S1 : S2, { p: [s * 1.72, .4, 0], r: [slope(u), 0, 0] }))], u, Y(u) - .1); }
  }
  if (type === 'rope') {
    const T = 6.2, cab = u => 1.0 + (T - 1.0) * u * u;
    for (const s of [-1, 1]) {
      add([...[-1, 1].flatMap(k => [part(cyl(.17, .24, T + .8, 8), W3, { p: [k * 1.75, T / 2 - .2, 0] }), part(box(.8, .5, .8), S1, { p: [k * 1.75, .1, 0] })]), part(box(4.4, .28, .3), W1, { p: [0, T - .1, 0] }), part(box(4, .2, .22), W1, { p: [0, T - 1, 0] })], s, 0);
      add([-1, 1].flatMap(k => [part(box(1, 1.1, 1.2), S3, { p: [k * 2.3, .4, -s * 5.6] }), part(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(k * 1.75, T, 0), new THREE.Vector3(k * 2.3, .8, -s * 5.6)), 2, .06, 5), '#4f6b34')]), s, 0);
    }
    const n = 24; for (let i = 0; i < n; i++) {
      const u = i / 12 - 1, v = (i + 1) / 12 - 1, dz = -(v - u) * L;
      add([-1, 1].flatMap(k => [part(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(k * 1.7, cab(u), 0), new THREE.Vector3(k * 1.7, cab(v), dz)), 1, .07, 5), '#4f6b34'), part(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(k * 1.62, Y(u) + .9, 0), new THREE.Vector3(k * 1.62, Y(v) + .9, dz)), 1, .035, 5), '#76a548'), part(cyl(.025, .025, cab(u) - Y(u), 4), '#76a548', { p: [k * 1.66, (cab(u) + Y(u)) / 2, 0] })]), u, 0);
    }
    for (let i = 0; i < 46; i++) { const u = (i + .5) / 23 - 1; add([part(box(3.3, .1, .4), i % 3 ? W2 : W1, { r: [slope(u), 0, 0] })], u, Y(u) - .06); }
  }
  parts.sort((a, b) => a.userData.u - b.userData.u); parts.forEach(p => { p.userData.y = p.position.y; });
  return { group: g, parts, type };
}
export function makeGate() {
  const g = new THREE.Group();
  g.add(solid([...[-1, 1].flatMap(s => [part(box(.4, 3.2, .4), '#74502f', { p: [s * 2, 1.6, 0] }), part(box(1.7, 2.1, .12), '#b07d4a', { p: [s * 2.0, 1.15, s * .02 - .85], r: [0, s * 1.35, 0] })]), part(box(5.2, .3, .5), '#74502f', { p: [0, 3.2, 0] }), part(box(5.8, .2, 1.2), '#4f5a66', { p: [0, 3.5, 0] })], [0, 0, 0])); return g;
}
export function makeLamp() {
  const g = new THREE.Group();
  g.add(solid([part(box(.9, .3, .9), '#8d8375', { p: [0, .15, 0] }), part(box(.4, 1.3, .4), '#a79d8e', { p: [0, .9, 0] }), part(box(.9, .15, .9), '#8d8375', { p: [0, 1.6, 0] }), part(cone(.8, .5, 4), '#8d8375', { p: [0, 2.4, 0], r: [0, .785, 0] })], [0, 0, 0]));
  g.add(new THREE.Mesh(box(.5, .5, .5).translate(0, 1.92, 0), new THREE.MeshBasicMaterial({ color: '#ffcf5a' }))); return g;
}
