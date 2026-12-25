// 第四部 第二章の人物、言葉で変わる絵、絵の里、敵と主の形
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, sph, cyl, box, cone, tor, solid, makeHuman, PEOPLE } from './models.js';
import { flora, house } from './world.js';
import { bake, paint, card, disc, brace } from './toge.js';
import { makeWord } from './models11.js';
import { ENO, kiteGeo } from './kasane.js';

Object.assign(PEOPLE, {
  suzuri: { hair: '#4b4f5e', top: '#33496b', robe: '#2b3d5b', belt: '#c9b27a', legs: '#2b3d5b', bun: 1, scarf: '#e8dcc0', skin: '#f2d8bc', brow: -.12, scale: .98 },
  harima: { hair: '#2b2420', top: '#6a4a86', robe: '#59407a', belt: '#e0a93c', legs: '#4a3a5c', cap: '#4a3560', skin: '#e2b48c', scale: 1.12, brow: .1 },
  nazuna: { hair: '#5a3a2a', top: '#d98a86', robe: '#c9766f', belt: '#f3e7c8', legs: '#a85f5c', bun: 1, apron: '#fbf6e8', scale: .98, brow: -.1 },
  fuki: { hair: '#5a3a2a', top: '#f0b43c', robe: '#e6a02c', belt: '#d8492c', legs: '#a06a2c', bun: 1, scale: .62, brow: -.06 },
  kozo: { hair: '#c9c4ba', top: '#5f7a6a', legs: '#4c5a50', band: '#fbf6e8', apron: '#d9ccb0', skin: '#cf9d74', stoop: 1, scale: 1.02, brow: .28 },
});
const still = paint(), sweep = paint(true), folded = paint('fold'), plain = new THREE.MeshBasicMaterial({ vertexColors: true }), coreMat = new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true });
const mesh = (g, mat = still, cast = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; return m; }, V = (x, y, z) => new THREE.Vector3(x, y, z), tube = (pts, r, n = 12) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, 7), dode = r => new THREE.DodecahedronGeometry(r);
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };

// ---- スズリの家。二階の窓があいている。+z が窓の側 ----
export function makeStudio() {
  const g = new THREE.Group(), W = '#ece0c8', B = '#6b4a31', L = [part(box(6.4, .3, 5.4), '#8d8271', { p: [0, .1, 0] }), part(box(6, 2.6, 5), W, { p: [0, 1.5, 0] }), part(box(6.6, .22, 5.8), '#4d5f78', { p: [0, 2.86, .1] }),
    // 二階。窓のまわりの壁
    part(box(5.4, 2.4, .16), W, { p: [0, 4.1, -2.1] }), ...[-1, 1].map(s => part(box(.16, 2.4, 4.3), W, { p: [s * 2.62, 4.1, 0] })), ...[-1, 1].map(s => part(box(1.0, 2.4, .16), W, { p: [s * 2.2, 4.1, 2.1] })), part(box(3.5, .62, .16), W, { p: [0, 3.2, 2.1] }), part(box(3.5, .4, .16), W, { p: [0, 5.1, 2.1] }), part(box(5.2, .1, 4.2), '#b98f5c', { p: [0, 2.98, 0] }),
    part(box(3.7, .12, .5), B, { p: [0, 3.52, 2.22] }), part(box(3.7, .1, .24), B, { p: [0, 4.92, 2.16] }), ...[-1, 1].map(s => part(box(.12, 1.5, .24), B, { p: [s * 1.76, 4.22, 2.16] })),
    part(new THREE.CylinderGeometry(.6, 4.5, 1.7, 4, 1).rotateY(Math.PI / 4), '#5a6f86', { p: [0, 6.1, 0], s: [1.02, 1, .86] }), part(box(1.4, .3, .6), B, { p: [0, 6.98, 0] }), ...[-1, 1].flatMap(s => [-1, 1].map(t => part(box(.18, 5.2, .18), B, { p: [s * 2.72, 2.7, t * 2.2] }))),
    part(box(1.1, 1.8, .1), '#5b3f2a', { p: [-1.5, 1.1, 2.53] }), part(box(1.5, .9, .1), '#f3dfae', { p: [1.2, 1.55, 2.53] }), part(box(.06, .9, .14), B, { p: [1.2, 1.55, 2.54] }), part(box(1.5, .06, .14), B, { p: [1.2, 1.55, 2.54] }),
    // 部屋の中。描きかけの絵が下がっている
    ...[[-1.9, '#7db352'], [-1.15, '#4f86b8'], [-.35, '#f0a9ba'], [.45, '#dcb26c'], [1.2, '#8cc3da'], [1.9, '#e98a3a']].flatMap(([x, c], i) => [part(box(.62, .86, .03), '#fbf6e8', { p: [x, 4.45 + (i % 2) * .12, -1.95] }), part(box(.48, .42, .03), c, { p: [x, 4.36 + (i % 2) * .12, -1.92] })]), part(cyl(.13, .1, .22, 8), '#33496b', { p: [1.15, 3.68, 2.2] }), ...[0, 1, 2].map(i => part(cyl(.018, .018, .5, 4), '#8a6646', { p: [1.12 + i * .05, 3.92, 2.2], r: [0, 0, (i - 1) * .22] })), part(box(.8, .03, .4), '#fffaf0', { p: [-.7, 3.6, 2.24], r: [0, .12, 0] })];
  g.add(solid(L, [0, 0, 0])); g.eye = { y: 2.86, z: 1.35 }; g.tie = V(1.5, 4.75, 2.45); return g;
}
// 凧の糸電話。窓から凧へ、凧から手もとの筒へ、糸がのびる
export function makePhone() {
  const g = new THREE.Group(), kite = new THREE.Mesh(kiteGeo('#d8492c'), new THREE.MeshLambertMaterial({ vertexColors: true })); kite.scale.setScalar(1.1); const cup = solid([part(cyl(.1, .075, .24, 10), '#c79c5f', { p: [0, 0, 0] }), part(cyl(.085, .085, .02, 10), '#fbf6e8', { p: [0, -.12, 0] })], [0, 0, 0]);
  const line = () => { const m = new THREE.Mesh(new THREE.BoxGeometry(.022, .022, 1), new THREE.MeshBasicMaterial({ color: '#c8321e' })); m.frustumCulled = false; return m; }, a = line(), b = line(), t = (m, p, q) => { m.position.copy(p).add(q).multiplyScalar(.5); m.scale.z = Math.max(.01, p.distanceTo(q)); m.lookAt(q); }; g.add(kite, cup, a, b);
  g.set = (win, k, hand, time) => { kite.position.copy(k); kite.position.y += Math.sin(time * 1.6) * .3; kite.rotation.set(.25, time * .1 % 6.28 * 0 + .4, Math.sin(time * 1.9) * .16); cup.position.copy(hand); cup.rotation.x = 1.2; t(a, win, kite.position); t(b, kite.position, hand); }; return g;
}
// ---- 町はずれに、ほんとうにある物。測るまでは白い ----
export const makeSugi = mat => { const t = new THREE.Group(), m = new THREE.Mesh(merge([part(cyl(.2, .34, 2), '#7a5636', { p: [0, .9, 0] }), ...[0, 1, 2, 3].map(i => part(cone(.14, .7, 5), '#6b4a31', { p: [Math.cos(i * 1.57) * .32, .12, Math.sin(i * 1.57) * .32], r: [Math.sin(i * 1.57) * -.8, 0, Math.cos(i * 1.57) * .8] })), part(cone(1.35, 2), '#2f6a45', { p: [0, 2.2, 0] }), part(cone(1.05, 1.8), '#38784d', { p: [0, 3.3, 0], r: [0, .5, 0] }), part(cone(.7, 1.6), '#448a58', { p: [0, 4.35, 0], r: [0, 1, 0] })], true), mat); m.castShadow = m.receiveShadow = true; m.rotation.x = -.15; t.add(m); return t; };
const boulder = (c = ['#8f8a80', '#a7a195', '#7d9a62']) => [part(dode(1.35), c[0], { p: [0, .62, 0], s: [1.5, .78, 1.15] }), part(dode(.7), c[1], { p: [.8, 1.1, .2], s: [1, .7, .9] }), part(dode(.55), c[1], { p: [-1.1, .5, .5] }), part(sph(.5, 7, 5), c[2], { p: [-.3, 1.52, .1], s: [1.5, .3, 1] })];
export const makeBoulders = (mat, off) => { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(merge(boulder(), true), mat); m.position.x = s * off; m.rotation.y = s > 0 ? 0 : 2.6; m.castShadow = m.receiveShadow = true; g.add(m); } return g; };
export const makeStones = (mat, zs, y) => { const g = new THREE.Group(); zs.forEach((z, i) => { const m = new THREE.Mesh(merge([part(dode(.78), i % 2 ? '#a7a195' : '#948e83', { p: [0, y - .28, 0], s: [1.05, .42, .98], r: [0, i * 1.3, 0] })], true), mat); m.position.set(Math.sin(i * 2.3) * .18, 0, z); m.castShadow = m.receiveShadow = true; g.add(m); }); return g; };

// ---- スズリが描いた絵。言い方しだいで形が変わる。+z が、話している人のほう ----
const flat = (list, b) => mesh(merge([bake(merge(list, true), .03), brace(...b)]), sweep), wave = (w, h, c = ['#2f78a8', '#69b3cc']) => { const S = [...Array(13)].map((_, i) => [-w / 2 + i * w / 12, h * (i % 2 ? 1 : .68)]), P = k => [[-w / 2, 0], ...S.map(([x, y]) => [x, y * k]), [w / 2, 0]].reverse(); return [[P(1.05), '#fdfaf0'], [P(.94), c[0]], [P(.55), c[1]]]; };
const fuji = card([[[[-9, 0], [-6, 1.8], [-3.4, 5], [-1.3, 9.2], [-.5, 9.7], [.4, 9.5], [1.2, 9.3], [3.3, 5.2], [6, 1.9], [9, 0]], '#4f86b8'], [[[-1.3, 9.2], [-.5, 9.7], [.4, 9.5], [1.2, 9.3], [2.5, 6.8], [1.7, 6.1], [1.1, 6.9], [.4, 5.6], [-.3, 6.8], [-1.1, 5.7], [-1.7, 6.7], [-2.6, 6.5]], '#fbf8ee'], [disc(-5, 7.6, .7, 14, 2), '#fdfaf0'], [disc(4.8, 8.4, .6, 14, 2.4), '#fdfaf0']]);
export function makePic(id, a, b) {
  const g = new THREE.Group(), put = (m, x = 0, y = 0, z = 0, s = 1) => { m.position.set(x, y, z); m.scale.setScalar(s); g.add(m); return m; };
  if (id === 'ki') {
    const s = { big: 3.3, rippa: 1.9 }[a] || 1, t = new THREE.Group(), cone_ = [part(cyl(.2, .36, 2), '#8a5a3c', { p: [0, .9, 0] }), part(cone(1.45, 2), '#2f7a45', { p: [0, 2.2, 0] }), part(cone(1.15, 1.8), '#3a8c50', { p: [0, 3.3, 0] }), part(cone(.75, 1.6), '#4ca062', { p: [0, 4.35, 0] })], deco = [part(tor(.36, .07), '#f3e3b8', { p: [0, 1, 0], r: [1.57, 0, 0] }), ...[-1, 0, 1].map(i => part(box(.16, .4, .03), '#fdfaf0', { p: [i * .24, .7, .34] })), ...[[-1.5, 3.4], [1.6, 4.2], [-1.2, 5.3], [1.3, 2.4]].map(([x, y]) => part(sph(.42, 9, 6), '#e9c65a', { p: [x, y, .4], s: [1.7, .5, .5] })), part(sph(.35, 10, 8), '#e8553a', { p: [0, 5.5, 0] })];
    if (b === 'magari') { const m = merge([part(tube([[0, -.1, 0], [.2, .7, 0], [1.2, 1.2, 0], [1.7, 2, 0], [.8, 2.7, 0], [-.3, 3.1, 0], [-.6, 3.9, 0]], .27, 26), '#8a5a3c'), part(cone(1.35, 1.9), '#2f7a45', { p: [-.7, 4.6, 0], r: [0, 0, .5] }), part(cone(1, 1.6), '#4ca062', { p: [-1.15, 5.5, 0], r: [0, 0, .8] }), ...(a === 'rippa' ? deco : [])], true); t.add(mesh(merge([bake(m, .03), brace(3, 1.2)]), sweep)); }
    else { t.add(flat([...cone_, ...(a === 'rippa' ? deco : [])], [2.6, 1])); if (b) t.rotation.z = b === 'migi' ? -.62 : .15; } put(t, 0, 0, 0, s); g.r = s > 1 ? .5 * s : .5;
  }
  if (id === 'iwa') {
    const n = a === 'row' ? [-6, -3, 0, 3, 6] : [-1, 1].map(s => s * (b === 'near' ? 1.75 : b === 'open' ? 6.4 : 3.1)), s = a === 'big' ? 2.5 : 1; n.forEach((x, i) => put(flat(boulder(['#9a8fb0', '#c3b9d2', '#7fb04a']), [1.4, .8]), x * (a === 'big' ? 1.35 : 1), 0, i * .06, s)); g.block = a === 'row' || a === 'big' || b === 'near';
  }
  if (id === 'ishi') {
    const n = { some: 13, four: 4 }[a] || 5; for (let i = 0; i < n; i++) { const c = mesh(card([[disc(0, 0, a === 'some' ? .34 : .74, 12, 1.1), '#fdfaf0'], [disc(0, 0, a === 'some' ? .29 : .66, 12, 1.1), '#8f86a6'], [disc(-.1, .08, a === 'some' ? .12 : .3, 10, 1.2), '#c3b9d2']]), sweep, false); c.rotation.x = -Math.PI / 2; put(c, a === 'some' ? Math.sin(i * 2.4) * 3.4 : 0, .42, a === 'some' ? -4.4 + i * .72 : 3.4 - i * 1.7); }
    if (b === 'asai') { const c = mesh(card([[disc(0, 0, 2.4, 20, 1.5), '#fdfaf0'], [disc(0, 0, 2.2, 20, 1.5), '#9fdbe6'], [disc(.5, .3, .9, 14, 1.6), '#d8f3f4']]), sweep, false); c.rotation.x = -Math.PI / 2; put(c, 2.4, .36, 0); }
    if (b === 'fukai') for (let i = 0; i < 4; i++) { const w = mesh(merge([card(wave(15, 2.5 - i * .1)), brace(1.8, .8)]), sweep); put(w, (i % 2) * .9 - .4, -.1, 3.2 - i * 2.1); } g.block = b === 'fukai';
  }
  if (id === 'oka') {
    if (a === 'high') put(mesh(merge([fuji, brace(6, 2.4)]), sweep, false), 0, -2, -3, 1.9); if (a === 'near') put(mesh(merge([card([[disc(0, 0, 2.6, 24, 1.5).filter(([, y]) => y > -.3), '#fdfaf0'], [disc(0, 0, 2.4, 24, 1.5).filter(([, y]) => y > -.3), '#8fc45a'], [disc(-1.4, .6, .5, 12), '#f0a9ba'], [disc(1.5, .5, .4, 12), '#e2662c']]), brace(1.6, .7)]), sweep), 0, 0, -1);
    if (b === 'view') { const s = (x, y, w, h, c) => [[[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]], c], t = (x, y, w, h, c) => [[[x - w / 2, y], [x + w / 2, y], [x + w * .34, y + h], [x - w * .34, y + h]], c]; put(mesh(merge([card([s(0, 0, 11, 6.4, '#bfe6ee'), s(0, 0, 11, 2.2, '#3f8fb5'), [disc(3.8, 5, .7, 18), '#e8553a'], s(-2.6, 1.4, 2.6, 1, '#d9d2c2'), ...[0, 1, 2].flatMap(i => [s(-2.6, 2.4 + i * .95, 1.9 - i * .45, .7, '#fbf8ee'), t(-2.6, 3 + i * .95, 2.7 - i * .5, .42, '#33496b')]), [[[1, 1.2], [3, 1.2], [2.6, .7], [1.4, .7]], '#8a5a3c'], [[[2, 1.3], [2, 3], [3, 1.4]], '#fdfaf0']]), brace(4, 1.6)]), sweep), 0, .1, -3.4); }
    if (b === 'none') put(mesh(merge([card([[[[-5, 0], [5, 0], [5, 5], [-5, 5]], '#fdfaf0']]), brace(3.4, 1.4)]), sweep), 0, .1, -3.4);
  }
  return g;
}

// ---- 絵の里。トビの思い出の大きさで描かれている ----
const kakiGeo = () => merge([...[-1, 1].map(s => part(cyl(.05, .06, 2.4), '#7d5a3d', { p: [s * 1.6, 1.1, 0] })), part(cyl(.04, .04, 3.5), '#7d5a3d', { p: [0, 2.3, 0], r: [0, 0, 1.57] }), ...[...Array(9)].flatMap((_, i) => [0, 1, 2, 3].map(j => part(sph(.13, 8, 6), i % 2 ? '#f08a2c' : '#e2662c', { p: [-1.36 + i * .34, 2 - j * .3, 0] })))], true);
const homeGeo = (w = '#f0dcae', r = '#c08a4a') => merge([house(w, '#8a5a38', 5.2, 3.8), part(new THREE.CylinderGeometry(.001, 3.7, 2.4, 4, 1).rotateY(Math.PI / 4), r, { p: [0, 3.3, 0], s: [1.45, 1, 1.05] }), part(box(2.6, .3, .5), '#8c6a3a', { p: [0, 4.4, 0] }), part(box(1.9, 2.1, .1), '#ffcf6a', { p: [-.7, 1.25, 1.95] }), part(box(.09, 2.1, .14), '#7a4f2c', { p: [-.7, 1.25, 1.97] }), part(box(1.2, .9, .1), '#ffcf6a', { p: [1.5, 1.45, 1.95] })], true);
export function folkCard(robe = '#7a9a5a', hair = '#5a4232', { beard, hat, smile = 1 } = {}) {   // いつも同じ顔で笑っている、絵の人
  const L = [[[[-.62, -.06], [.62, -.06], [.42, 1.2], [-.42, 1.2]], '#fdfaf0'], [disc(0, 1.5, .52, 20), '#fdfaf0'], [[[-.55, 0], [.55, 0], [.36, 1.16], [-.36, 1.16]], robe], [[[-.42, .62], [.42, .62], [.4, .74], [-.4, .74]], '#f0c35a'], [disc(0, 1.56, .45, 20), hair], [disc(0, 1.47, .38, 20, 1.02), '#f6d2a8'], ...[-1, 1].map(s => [[[s * .22 - .08, 1.5], [s * .22, 1.57], [s * .22 + .08, 1.5], [s * .22, 1.535]].reverse(), '#1d1a16']), ...[-1, 1].map(s => [disc(s * .27, 1.37, .07, 10, 1.2), '#ef9c86']), [smile ? [[-.15, 1.36], [-.08, 1.25], [.08, 1.25], [.15, 1.36], [0, 1.32]] : [[-.13, 1.27], [.13, 1.27], [.13, 1.3], [-.13, 1.3]], '#b8301f'], ...[-1, 1].map(s => [disc(s * .5, .72, .1, 10), '#f6d2a8'])];
  if (beard) L.push([[[-.3, 1.28], [-.16, 1.2], [.16, 1.2], [.3, 1.28], [.14, .98], [-.14, .98]], '#8d8a84']); if (hat) L.push([[[-.68, 1.66], [.68, 1.66], [0, 2.1]], '#dcbf82']); return card(L, 0);
}
export const patch = (cx, cz, rx, rz, color, height, y = .07, n = 44) => {   // 地面に描かれた色
  const v = [], ix = [], R = 13; for (let j = 0; j <= R; j++) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, k = j / R * (1 + Math.sin(i * 2.7) * .045), x = cx + Math.cos(a) * rx * k, z = cz + Math.sin(a) * rz * k; v.push(x, height(x, z) + y, z); if (j) { const p = j * n + i, q = j * n + (i + 1) % n; ix.push(p - n, q, p, p - n, q - n, q); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const c = new THREE.Color(color); g.setAttribute('color', new THREE.Float32BufferAttribute(v.map((_, i) => [c.r, c.g, c.b][i % 3]), 3)); const m = mesh(g, paint('fold', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 - y * 30, polygonOffsetUnits: -2 }, false), false); m.renderOrder = 1; return m;
};
export function makeEmura(height) {
  const g = new THREE.Group(), put = (o, x, z, r = 0, s = 1) => { o.position.set(x, height(x, z) - .05, z); o.rotation.y = r; o.scale.setScalar(s); g.add(o); return o; }, F = (geo, b = [2.6, 1]) => mesh(merge([bake(geo, .05), brace(...b)]), folded), fg = (c, h, o) => mesh(merge([folkCard(c, h, o), brace(1.3, .6)]), folded), [t, br] = [ENO.town, ENO.brook];
  g.add(patch(t.x, t.z, 16.4, 14.6, '#a9b84e', height, .13), patch(-9.4, -3, 5.6, 4.6, '#e9b93c', height, .18), patch(0, -26, 10.4, 10.4, '#b7b04c', height, .13));
  const h1 = homeGeo(), h2 = homeGeo('#ecd3a2', '#a9713e'), big = put(F(homeGeo('#f4e2b8', '#c89550'), [4, 1.6]), ENO.home.x, ENO.home.z, 0, 2.1); g.home = big;
  g.door = put(F(h1, [3, 1.2]), ENO.door.x - 1.6, ENO.door.z - .4, .55, 1.75); put(F(h2), 12.6, 17.6, -.5, 1.45); put(F(h2), -14.4, 18, .7, 1.4); put(F(h1), 16, -3.6, -.6, 1.6); put(F(h2), -9.2, -10.6, .35, 1.5);
  const kaki = kakiGeo(); put(F(kaki, [2, .8]), -4.6, 13.6, .3, 1.5); put(F(kaki, [2, .8]), 6.6, 12.4, -.25, 1.5); put(F(kaki, [2, .8]), -4.4, -13.4, .3, 1.35);
  const tree = merge([part(cyl(.22, .34, 2.4), '#7a4f36', { p: [0, 1.1, 0] }), part(sph(1.5, 9, 7), '#e08a34', { p: [0, 3, 0] }), part(sph(1, 8, 6), '#ee9f42', { p: [1, 2.5, .3] }), part(sph(.95, 8, 6), '#c9702a', { p: [-1, 2.7, -.2] }), ...[...Array(9)].map((_, i) => part(sph(.17, 8, 6), '#d8401c', { p: [Math.sin(i * 2.4) * 1.3, 2.1 + (i % 4) * .5, 1.25] }))], true); put(F(tree), 6.2, -9.6, -.3, 1.7); put(F(tree), -15.4, 7.4, .6, 1.3); put(F(tree), 15.4, 11, -.6, 1.4);
  // まねき岩、かかし、稲
  put(F(merge([part(dode(1.5), '#9b8fae', { p: [0, .9, 0], s: [1.1, .95, 1] }), part(dode(.85), '#b8adc9', { p: [.35, 2.35, 0], s: [.8, 1.25, .8], r: [0, 0, -.25] }), part(dode(.55), '#cfc5dc', { p: [-.15, 3.35, .1], s: [1.5, .6, .8], r: [0, 0, .5] })], true)), 13.8, 24.6, -.5, 1.25);
  const rice = merge([0, 1, 2, 3, 4].map(i => part(cone(.09, .95, 3), i % 2 ? '#f2cf5a' : '#e0b03a', { p: [(i - 2) * .2, .45, 0], r: [0, 0, (2 - i) * .12] })), true), im = new THREE.InstancedMesh(bake(rice, .1), folded, 42), M4 = new THREE.Matrix4(); let n = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 6; j++) { const x = -13 + i * 1.2 + (j % 2) * .5, z = -6 + j * 1.15; im.setMatrixAt(n++, M4.makeTranslation(x, height(x, z), z)); } g.add(im);
  // 止まった沢。描いた青い帯
  { const v = [], c = [], ix = [], P = new THREE.CatmullRomCurve3(ENO.sawa.map(([x, z]) => V(x, 0, z))).getPoints(40), K = ['#fdfaf0', '#3f9fc4', '#9fdcea', '#3f9fc4', '#fdfaf0'].map(k => new THREE.Color(k)); P.forEach((p, i) => { const q = P[Math.min(i + 1, 40)], o = P[Math.max(i - 1, 0)], a = Math.atan2(q.x - o.x, q.z - o.z), w = 1.35 + Math.sin(i * .9) * .16; [-1, -.86, -.1, .86, 1].forEach((s, j) => { const x = p.x + Math.cos(a) * w * s, z = p.z - Math.sin(a) * w * s; v.push(x, height(x, z) + .24, z); c.push(K[j].r, K[j].g, K[j].b); if (i && j) { const k = i * 5 + j; ix.push(k - 6, k - 1, k, k - 6, k, k - 5); } }); }); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.setIndex(ix); const m = mesh(b, paint('fold', { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -2 }, false), false); m.renderOrder = 2; g.add(m); }
  // 笑っている里の人たち
  g.muro = put(fg('#5c5348', '#8d8a84', { beard: 1 }), ENO.muro.x, ENO.muro.z, 0, 1.45); put(fg('#8f7da8', '#efece4'), -6.6, 4, .5, 1.2); put(fg('#6f8a58', '#4a3a2c', { hat: 1 }), -5.8, -5.2, .3, 1.35); put(fg('#c9766f', '#5a3a2a'), 5.4, 20, -.2, 1.25); put(fg('#4f7f9a', '#3a2c24'), -7.4, 20.4, .3, 1.25);
  // 門がわりの幕と、糸でつった夕日
  const arch = card([[[[-5, 0], [-4.3, 0], [-4.3, 4.6], [4.3, 4.6], [4.3, 0], [5, 0], [5, 5.6], [-5, 5.6]], '#b9713a'], [[[-3.4, 4.75], [3.4, 4.75], [3.4, 5.45], [-3.4, 5.45]], '#fbf3dc']]); put(mesh(merge([arch, brace(4, 1.4)]), folded), ENO.gate.x, ENO.gate.z); const w = makeWord('おかえり', 3); w.rotation.y = 0; w.position.set(ENO.gate.x, height(0, ENO.gate.z) + 5.03, ENO.gate.z + .12); g.add(w); g.word = w;
  const sun = g.sun = new THREE.Group(), s = mesh(card([[disc(0, 0, 8.4, 40), '#fdf0c8'], [disc(0, 0, 7.9, 40), '#f2602c'], [disc(-.8, .8, 6.2, 36), '#f98a3c'], [disc(-1.4, 1.6, 4, 30), '#ffb35a']]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false), st = x => { const m = new THREE.Mesh(new THREE.BoxGeometry(.12, 60, .12), new THREE.MeshBasicMaterial({ color: '#8a6a4c', fog: false })); m.position.set(x, 37, 0); return m; }; sun.add(s, st(-4), st(4)); sun.position.set(-6, 21, -78); g.add(sun); return g;
}
// 遠くに見える絵の里。昼なのに、そこだけ夕方
export function makeGlow() {
  const R = (x, y, w, h) => [[x - w / 2, y], [x + w / 2, y], [x + w / 2, y + h], [x - w / 2, y + h]], hs = (x, y, s) => [[R(x, y, 2.2 * s, 1.3 * s), '#f0dcae'], [R(x - .3 * s, y, .7 * s, .9 * s), '#ffcf6a'], [[[x - 1.6 * s, y + 1.2 * s], [x + 1.6 * s, y + 1.2 * s], [x, y + 2.6 * s]], '#c08a4a']];
  const m = mesh(card([[disc(0, 4, 9, 30, 1.7), '#ffb469'], [disc(0, 3.4, 7, 30, 1.7), '#f98a3c'], [disc(3.5, 6, 2.2, 24), '#fff0b8'], [disc(0, -1.6, 5, 30, 2.6), '#b7a04c'], ...hs(-5.4, 2, 1.1), ...hs(-.6, 2.9, 1.5), ...hs(4.6, 1.8, 1.1), ...hs(-9, .8, .8), ...hs(8.6, .7, .8)]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), false); return m;
}

// ---- 敵 ----
// モヤリ: あいまいな言葉から生まれた、ぼやけた落書き。形が定まらないうちは、打っても抜ける
export function makeMoyari() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const blob = k => [...Array(16)].map((_, i) => { const a = i / 16 * 6.2832, r = .72 + Math.sin(i * 2.6 + k) * .14; return [Math.cos(a) * r, .85 + Math.sin(a) * r * .95]; });
  const face = [[disc(-.24, .98, .15, 14), '#fdfaf0'], [disc(.27, .94, .2, 14), '#fdfaf0'], [disc(-.21, .97, .07, 10), '#1d1a16'], [disc(.24, .92, .09, 10), '#1d1a16'], [[[-.2, .58], [-.08, .66], [.04, .58], [.16, .66], [.28, .58], [.16, .54], [.04, .48], [-.08, .54]], '#1d1a16']], side = L => merge([card(L), card(L).rotateY(Math.PI)]);
  const main = mesh(side([[blob(0), '#6d6a86'], [blob(0).map(([x, y]) => [x * .86, .85 + (y - .85) * .86]), '#a9a5c4'], ...face]), plain); body.add(main); const ghost = [1, 2, 3].map(k => { const m = mesh(side([[blob(k * 1.7), ['', '#8f9bc4', '#c49bb8', '#9bc4ae'][k]], ...face]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false }), false); body.add(m); return m; });
  return { group: g, body, main, ghost, core: coreOf(g, .18, 1.85), r: .65 };
}
// カゲボシ: 夕日に長くのびた影。地面にいるあいだは打てない。立ち上がったところを打つ
export function makeKage() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const P = [[-.3, 0], [.3, 0], [.36, 1.3], [.92, 1.9], [.8, 2.08], [.3, 1.72], [.24, 1.86], [.3, 2.2], [.16, 2.52], [-.16, 2.52], [-.3, 2.2], [-.24, 1.86], [-.3, 1.72], [-.8, 2.08], [-.92, 1.9], [-.36, 1.3]], L = [[P, '#2a2234'], [disc(-.1, 2.24, .055, 10), '#ffb35a'], [disc(.1, 2.24, .055, 10), '#ffb35a']];
  body.add(mesh(merge([card(L), card(L).rotateY(Math.PI)]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .93 }))); return { group: g, body, core: coreOf(g, .18, 2.8), r: .55 };
}
// オモカゲ: 里の家々が寄り集まった姿。胸の戸口に、トビがいる
export function makeOmokage() {
  const g = new THREE.Group(), roll = new THREE.Group(), torso = new THREE.Group(); g.add(roll); roll.add(torso); const P = (list, x = 0, y = 0, z = 0) => { const m = mesh(bake(merge(list, true)), plain); m.position.set(x, y, z); return m; }, W = '#f0dcae', B = '#7a4f2c', TH = '#c08a4a';
  const legs = [-1, 1].map(s => { const l = P([part(cyl(.42, .56, 1.9, 9), '#8a5a3c', { p: [0, -.75, 0] }), part(box(1.3, .4, 1.6), '#9b8fae', { p: [0, -1.7, .2] })], s * 1.15, 1.9, 0); roll.add(l); return l; });
  torso.add(P([part(box(4.2, 2.9, 2.6), W, { p: [0, 3.3, 0] }), ...[-1, 1].flatMap(s => [part(box(.22, 2.9, .22), B, { p: [s * 2.1, 3.3, 1.3] }), part(box(.9, .8, .1), '#ffcf6a', { p: [s * 1.62, 3.5, 1.32] })]), part(box(4.6, .3, 3), B, { p: [0, 1.85, 0] }), part(box(1.7, 2.1, .08), '#4a2f22', { p: [0, 2.95, 1.3] }), part(new THREE.CylinderGeometry(.5, 3.7, 1.7, 4, 1).rotateY(Math.PI / 4), TH, { p: [0, 5.5, 0], s: [1.16, 1, .8] })]));
  // 頭: かやぶきの家。二つの窓が目
  const head = new THREE.Group(); head.position.set(0, 6.3, .1); torso.add(head); head.add(P([part(box(1.9, 1.15, 1.5), W, { p: [0, .5, 0] }), part(new THREE.CylinderGeometry(.001, 1.75, 1.5, 4, 1).rotateY(Math.PI / 4), '#a9713e', { p: [0, 1.75, 0], s: [1.2, 1, .95] }), ...[-1, 1].map(s => part(box(.46, .4, .08), '#ffcf6a', { p: [s * .46, .6, .77] })), ...[-1, 1].flatMap(s => [part(box(.06, .4, .1), B, { p: [s * .46, .6, .78] }), part(box(.46, .05, .1), B, { p: [s * .46, .6, .78] })]), part(box(.7, .14, .08), '#b8301f', { p: [0, .16, .77] })]));
  // 腕: 小さな家と柿すだれ
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * 2.45, 4.5, 0); const hs = (y, k) => [part(box(1 * k, .75 * k, .95 * k), W, { p: [0, y, 0] }), part(new THREE.CylinderGeometry(.001, .95 * k, .7 * k, 4, 1).rotateY(Math.PI / 4), y > -1 ? '#8a5a38' : TH, { p: [0, y + .7 * k, 0] }), part(box(.3 * k, .4 * k, .05), '#ffcf6a', { p: [0, y - .08, .49 * k] })]; a.add(P([part(cyl(.14, .16, 2.7, 6), '#8a5a3c', { p: [0, -1.2, 0] }), ...hs(-.35, 1.1), ...hs(-1.6, 1.2), ...hs(-2.8, 1.35), ...[...Array(5)].flatMap((_, i) => [0, 1].map(j => part(sph(.13, 7, 5), '#ee7a2c', { p: [s * .75, -.3 - i * .34, -.2 + j * .4] })))])); torso.add(a); return a; });
  // ちがう所。言い当てると、はがれる
  const door = P([part(box(2.3, .34, .3), '#d8492c', { p: [0, 4.22, 1.42] }), ...[-1, 1].map(s => part(box(.34, 2.5, .3), '#d8492c', { p: [s * 1, 2.95, 1.42] })), part(box(2.7, .22, .36), '#f0c35a', { p: [0, 4.48, 1.42] })]), sash = P([...[...Array(16)].map((_, i) => { const a = i / 16 * 6.2832; return part(box(1.1, .5 + (i % 2) * .12, .16), i % 2 ? '#3f9fc4' : '#9fdcea', { p: [Math.cos(a) * 2.42, 1.95, Math.sin(a) * 1.62], r: [0, -a + 1.57, 0] }); }), part(box(.6, 1.5, .14), '#3f9fc4', { p: [1.7, 1.2, 1.7], r: [0, .3, .1] }), part(box(.5, 1.2, .14), '#9fdcea', { p: [2.1, 1.35, 1.55], r: [0, .5, -.12] })]), folk = new THREE.Group(); [['#5c5348', '#8d8a84', { beard: 1 }], ['#8f7da8', '#efece4'], ['#6f8a58', '#4a3a2c', { hat: 1 }], ['#c9766f', '#5a3a2a']].forEach((a, i) => { const m = mesh(folkCard(...a), plain); m.position.set([-1.75, 1.75, -2.5, 2.5][i], [5.2, 5.2, 4.8, 4.8][i], [.9, .9, .5, .5][i]); m.scale.setScalar(.95); folk.add(m); }); torso.add(door, sash, folk);
  const kid = makeHuman(PEOPLE.tobi); kid.group.position.set(0, 1.98, 1.38); kid.group.scale.setScalar(.74); torso.add(kid.group); const core = coreOf(g, .42, 3); core.position.z = 2.1;
  return { group: g, roll, torso, head, arms, legs, parts: [door, sash, folk], kid, core, r: 2 };
}
export const makeFallHouse = () => { const m = mesh(bake(merge([house('#f0dcae', '#8a5a38', 2.6, 2.2)], true)), plain); m.scale.setScalar(.8); return m; };
export const makeShade = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: '#2a1c30', transparent: true, opacity: .62, depthWrite: false })); m.visible = false; m.renderOrder = 2; return m; };
export const makeSlip = () => { const m = new THREE.Group(), a = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5a4632', transparent: true, opacity: .95, depthWrite: false })), b = new THREE.Mesh(new THREE.RingGeometry(.92, 1.06, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d5211a', transparent: true, depthWrite: false })); a.renderOrder = 2; b.renderOrder = 3; b.position.y = .02; m.add(a, b); m.hole = a; m.ring = b; m.visible = false; return m; };   // 絵の下で動く土。輪の中の足場が抜ける
// トビが持つ、小さな一枚の絵
export const makeLittle = () => { const m = mesh(card([[[[-.3, 0], [.3, 0], [.3, .42], [-.3, .42]], '#fdfaf0'], [[[-.26, .04], [.26, .04], [.26, .38], [-.26, .38]], '#f9a85c'], [[[-.26, .04], [.26, .04], [.26, .14], [-.26, .14]], '#a9b84e'], [[[-.12, .1], [.08, .1], [.08, .2], [-.12, .2]], '#f0dcae'], [[[-.17, .2], [.13, .2], [-.02, .31]], '#c08a4a'], [disc(.17, .29, .045, 12), '#e8553a']]), plain); return m; };
// 町の駕籠。スズリの家の下に、立てかけてある
export const makeKago = () => solid([part(cyl(.07, .07, 3.6, 8), '#8a6a48', { p: [0, 1.62, 0], r: [0, 0, 1.57] }), part(box(1.25, .12, .86), '#5b3a22', { p: [0, .34, 0] }), part(box(1.3, .5, .05), '#c9a25f', { p: [0, .62, -.42] }), part(box(.05, 1.05, .86), '#d6b06c', { p: [-.62, .88, 0] }), part(box(1.45, .07, 1.02), '#7b4a2c', { p: [0, 1.44, 0] }), part(box(1, .1, .66), '#b3423a', { p: [.05, .45, 0] }), ...[-.6, .6].map(x => part(cyl(.035, .035, 1.2, 6), '#5b3a22', { p: [x, .95, .4] }))], [0, 0, 0]);
