// 第二部の敵・人物・橋
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, toon, ink, solid, sph, box, tor, PEOPLE } from './models.js';
import { DECK } from './port.js';
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
Object.assign(PEOPLE, {
  yodo: { hair: '#3d352c', top: '#2f6d7c', legs: '#3f4a50', vest: '#8a5a3b', band: '#f3ead0', scale: 1.14, brow: .22, skin: '#e2b48a' },
  hama: { hair: '#8d8578', top: '#d9896a', robe: '#a3553f', belt: '#f3ead0', legs: '#5b4632', bun: 1, apron: '#f6f0de' },
  saza: { hair: '#2f2620', top: '#f0c65a', legs: '#4f7f8f', band: '#2f6d7c', scale: .74, skin: '#e2b48a' },
  nami: { hair: '#1f3140', top: '#f3f0e6', robe: '#24506b', belt: '#e8a23c', legs: '#22384a', long: 1, scarf: '#e8a23c', scale: 1.03, brow: .2, pack: 1, skin: '#e9bd94' },
  oki: { hair: '#d8d4c8', top: '#5d7480', robe: '#4a5c66', belt: '#c9b27a', legs: '#4b4238', old: 1, stoop: 1, cane: 1, hat: '#d9bf84', scale: .94, skin: '#d8a67c' },
});
const legs = (n, r, l, c, y) => [...Array(n)].flatMap((_, i) => [-1, 1].map(s => part(cyl(.05 * l, .03 * l, .8 * l, 5), c, { p: [s * (r + .2 * l), y, (i - (n - 1) / 2) * .34 * l], r: [0, 0, s * .85] })));
// ハサミコ: 横に走る蟹。体は正面を向き、進むのは横
export function makeKani() {
  const g = new THREE.Group(), c = '#e9b48a', d = '#c96f4a';
  const body = mk([part(sph(.5), c, { p: [0, .55, 0], s: [1.2, .62, .9] }), part(sph(.42), d, { p: [0, .68, -.06], s: [1.15, .5, .85] }), ...legs(3, .5, .9, d, .32), ...[-1, 1].flatMap(s => [part(cyl(.035, .035, .34, 5), c, { p: [s * .2, .95, .28] }), part(sph(.09, 8, 8), '#1d1a16', { p: [s * .2, 1.14, .29] }), part(sph(.22, 10, 8), d, { p: [s * .62, .62, .5], s: [1, .8, 1.2] }), part(cone(.12, .34, 5), '#fff3df', { p: [s * .56, .7, .82], r: [1.4, 0, 0] })])]);
  g.add(body); return { group: g, body, core: coreOf(g, .19, 1.55), r: .62 };
}
// ウキクラゲ: 水の柱を呼ぶくらげ
export function makeKurage() {
  const g = new THREE.Group(), c = '#cfe5ee';
  const body = mk([part(new THREE.SphereGeometry(.62, 14, 8, 0, 6.3, 0, 1.75), c, { p: [0, 1.1, 0], s: [1, .85, 1] }), part(tor(.58, .06), '#7fb2c6', { p: [0, 1.0, 0], r: [1.57, 0, 0] }), ...[...Array(7)].map((_, i) => part(cyl(.045, .02, .8, 5), i % 2 ? '#7fb2c6' : '#e8f3f6', { p: [Math.cos(i * .9) * .36, .62, Math.sin(i * .9) * .36], r: [Math.sin(i) * .2, 0, Math.cos(i) * .2] })), ...[-1, 1].map(s => part(sph(.07, 8, 8), '#1d1a16', { p: [s * .2, 1.12, .57], s: [.8, 1.4, .5] })), part(sph(.13), '#e58b6f', { p: [0, 1.62, 0] })]);
  g.add(body); return { group: g, body, core: coreOf(g, .19, 2.0), r: .65 };
}
// シオマネキ: 大ばさみで潮を招く、干潟の主
export function makeShio() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const shell = '#35687a', pale = '#f0dcbf', red = '#d9502f';
  body.add(mk([part(sph(1.7, 20, 14), shell, { p: [0, 1.75, 0], s: [1.28, .72, .95] }), part(sph(1.6, 18, 12), pale, { p: [0, 1.45, .12], s: [1.2, .6, .95] }), ...legs(4, 1.55, 2.4, '#4d8293', 1.0), ...[-1, 1].flatMap(s => [part(cyl(.1, .13, 1.2, 7), pale, { p: [s * .5, 3.05, .75] }), part(sph(.27, 12, 10), '#101c2a', { p: [s * .5, 3.7, .77] }), part(sph(.09, 8, 8), '#ffffff', { p: [s * .5 + .08, 3.8, .98] })]), ...[[-.9, 2.75, -.3], [.3, 2.9, -.5], [1.1, 2.6, 0]].map(p => part(cone(.26, .34, 7), '#e5ddc8', { p })), part(tor(.55, .06, 3.14), '#8a4a35', { p: [0, 1.25, 1.62], r: [0, 0, Math.PI] })]));
  const claw = new THREE.Group(); claw.position.set(-1.9, 1.7, .7); claw.add(mk([part(cyl(.3, .4, 1.5, 8), red, { p: [-.35, .5, .1], r: [0, 0, .6] }), part(sph(.95, 16, 12), red, { p: [-1.0, 1.75, .3], s: [.85, 1.15, .6] }), part(cone(.42, 2.0, 7), '#f6ead2', { p: [-1.45, 3.35, .3], r: [0, 0, .18] }), part(cone(.34, 1.7, 7), '#f0b08a', { p: [-.55, 3.2, .3], r: [0, 0, -.22] }), part(tor(.72, .08), '#fbf6e8', { p: [-1.0, 1.9, .3], r: [1.4, 0, 0] })])); body.add(claw);
  const small = new THREE.Group(); small.position.set(1.95, 1.4, .8); small.add(mk([part(cyl(.14, .18, .9, 7), red, { p: [.25, .1, .2], r: [.5, 0, -.7] }), part(sph(.34), red, { p: [.55, .4, .5] }), part(cone(.12, .5, 5), '#f6ead2', { p: [.5, .65, .85], r: [1, 0, 0] })])); body.add(small);
  return { group: g, body, claw, small, core: coreOf(g, .5, 5.3), r: 2.1 };
}
// 標石。top は石の頭の高さ
export function makeStone(c = '#d5301f') {
  const g = new THREE.Group(); g.add(solid([part(box(1.5, .25, 1.5), '#a59d8f', { p: [0, .06, 0] }), part(box(.44, .9, .44), '#d8d2c2', { p: [0, .5, 0] }), part(sph(.1, 8, 6), c, { p: [0, .96, 0], s: [1, .6, 1] }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => part(box(.12, .8, .12), '#7a5636', { p: [x * 1.15, .4, z * 1.15] })), ...[-1, 1].flatMap(s => [part(box(2.3, .08, .08), '#a27c54', { p: [0, .62, s * 1.15] })]), part(box(.08, .08, 2.3), '#a27c54', { p: [-1.15, .62, 0] })], [0, 0, 0])); return g;
}
// 石の台。左右で目盛りがずれている
export function makePedestal() {
  const g = new THREE.Group(), t = (s, y0, c) => [0, 1, 2, 3].map(i => part(box(.34, .045, .05), c, { p: [s * .42, y0 + i * .22, .78] })); g.add(solid([part(box(2.1, .4, 2.0), '#7f8a86', { p: [0, .1, 0] }), part(box(1.5, 1.25, 1.5), '#98a29c', { p: [0, .8, 0] }), part(box(.62, .06, .62), '#4a5450', { p: [0, 1.44, 0] }), ...t(-1, .4, '#1f5c78'), ...t(1, .52, '#a3372a'), part(sph(.24, 7, 5), '#5f8a5a', { p: [-.7, .35, .7], s: [1, .5, 1] }), part(sph(.18, 7, 5), '#5f8a5a', { p: [.8, .32, -.5], s: [1, .5, 1] })], [0, 0, 0])); return g;
}
// 造りかけの橋。両側から延びて、まん中で合わない
export function makeSpan() {
  const { south, a, b, north, lo, hi } = DECK, P = [], g = new THREE.Group(), run = (z0, z1, y, c1, c2, rail) => {
    const n = Math.round(Math.abs(z0 - z1)), s = Math.sign(z1 - z0); for (let i = 0; i < n; i++) P.push(part(box(3.5, .16, .92), i % 2 ? c1 : c2, { p: [0, y - .08, z0 + s * (i + .5)] }));
    for (const x of [-1.3, 1.3]) P.push(part(box(.3, .42, n), '#6b4a31', { p: [x, y - .38, (z0 + z1) / 2] })); for (let i = 0; i <= n; i += 3) for (const x of [-1.68, 1.68]) P.push(part(box(.13, .95, .13), rail, { p: [x, y + .42, z0 + s * Math.min(i, n - .1)] })); for (const x of [-1.68, 1.68]) P.push(part(box(.1, .1, n), rail, { p: [x, y + .85, (z0 + z1) / 2] }));
  };
  run(south, a, lo, '#b98d5c', '#a27c54', '#2f6d7c'); run(north, b, hi, '#d0b48c', '#bfa078', '#b5563a');
  for (const [z, y] of [[14, lo], [5, lo], [-4, lo], [-17, hi], [-26, hi], [-34, hi]]) { for (const x of [-1.2, 1.2]) P.push(part(cyl(.26, .32, 6.4, 8), '#75583b', { p: [x, y - 3.75, z] }), part(cyl(.36, .36, .5, 8), '#5d6f66', { p: [x, -1.0, z] })); P.push(part(box(3.3, .34, .5), '#6b4a31', { p: [0, y - .72, z] }), part(box(3.2, .16, .16), '#8a6a48', { p: [0, y - 2.2, z], r: [0, 0, .5] })); }
  const m = solid(P, [0, 0, 0]); g.add(m); return g;
}
// つなぎ。床の高さは port の joinY と合わせる
export function makeJoint(kind) {
  const { a, b, lo, hi } = DECK, g = new THREE.Group(), P = [], st = '#a59d8f', s2 = '#c4bcad', mid = (a + b) / 2, d = hi - lo;
  if (kind === 'dan') { P.push(part(box(3.3, .5, 3.2), '#6b4a31', { p: [0, lo - .42, mid] })); for (let i = 0; i < 3; i++) P.push(part(box(3.3, .34 + d * (i + 1) / 4, .98), i % 2 ? st : s2, { p: [0, lo - .17 + d * (i + 1) / 8, a - .5 - i] })); for (const x of [-1.68, 1.68]) P.push(part(box(.13, 1.3, .13), '#e8a23c', { p: [x, lo + .5, mid] })); }
  if (kind === 'saka') { const L = 15, z0 = b + L, n = 15; for (let i = 0; i < n; i++) P.push(part(box(3.3, .14, .93), i % 2 ? '#e0c79c' : '#d3b78a', { p: [0, lo + d * (i + .5) / n - .03, z0 - i - .5], r: [Math.atan2(d, L), 0, 0] })); P.push(part(box(3.1, .4, 3.2), '#6b4a31', { p: [0, lo - .2, mid] })); }
  if (kind === 'ita') { const z0 = a + .9, z1 = b - .6, L = z0 - z1, y = u => lo + .1 + (d) * u; P.push(part(box(2.9, .14, Math.hypot(L, d)), '#e8a23c', { p: [0, y(.5), (z0 + z1) / 2], r: [Math.atan2(d, L), 0, 0] }), ...[0, 1, 2, 3, 4].map(i => part(box(2.92, .05, .16), '#6b4a31', { p: [0, y((i + .5) / 5) + .09, z0 - L * (i + .5) / 5], r: [Math.atan2(d, L), 0, 0] })), part(cyl(.11, .11, 3.1, 8), '#4a525a', { p: [0, y(1) + .02, z1 + .05], r: [0, 0, 1.57] }), ...[-1, 1].map(s => part(cyl(.05, .05, 1.1, 6), '#6b4a31', { p: [s * 1.4, y(.5) + .5, (z0 + z1) / 2] }))); }
  g.add(solid(P, [0, 0, 0])); return g;
}
