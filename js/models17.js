// 後日談の人と物: 年をかさねた谷の人たち、荷車、筏、七本柱の小屋、餅、花びら
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, sph, cyl, box, cone, tor, PEOPLE } from './models.js';
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
Object.assign(PEOPLE, {
  gen2: { ...PEOPLE.gen, hair: '#8f877c', brow: .08 }, tome3: { ...PEOPLE.tome, hair: '#f3efe6', scale: .85 }, lira2: { ...PEOPLE.lira, hair: '#5a6684', robe: '#2f6d86' },
  crow2: { hair: '#e2e0da', top: '#3a4150', legs: '#2c313b', cloak: '#46505f', scale: 1.12, brow: .05, skin: '#e0bb99', old: 1, cane: 1 },
  kaname2: { ...PEOPLE.kaname, hair: '#c8c9cc', brow: .02, hat: '#d9bf84', bun: 0 }, tsugumi2: { ...PEOPLE.tsugumi, scale: 1.02, long: 1, robe: '#8f7146' }, suzuri2: { ...PEOPLE.suzuri, hair: '#6b6f7c', scarf: '#d5301f', brow: -.08 }, seki2: { ...PEOPLE.seki, hair: '#b5b0a6', brow: -.04, hat: '#d9bf84' },
});
// スズリの車椅子。体の後ろと下につける
export const makeKuruma = () => mk([...[-1, 1].flatMap(s => [part(tor(.36, .035), '#5b3f2a', { p: [s * .36, .36, -.02], r: [0, 1.57, 0] }), ...[0, 1, 2].map(i => part(cyl(.014, .014, .68, 4), '#8a6a48', { p: [s * .36, .36, -.02], r: [i * 1.047, 0, 0] })), part(cyl(.025, .025, .5, 6), '#8a6a48', { p: [s * .27, .74, -.3], r: [.12, 0, 0] })]), part(box(.62, .06, .56), '#b98d5c', { p: [0, .4, .02] }), part(box(.6, .44, .05), '#b98d5c', { p: [0, .72, -.27], r: [-.1, 0, 0] }), part(box(.44, .05, .24), '#8a6a48', { p: [0, .12, .46] })]);

// 七本の柱。土地ごとに、色も太さもちがう。x まわりに倒せるよう、下端を原点にする
const RED = '#d5301f';
export function woodOf(k, h, v) {
  const L = [], C = (r0, r1, len, c, y, o) => part(cyl(r0, r1, len, 9), c, { p: [0, y, 0], ...o });
  if (k === 'kuchi') { const c = v === 'kaesu' ? '#6e4d35' : '#c9b48c'; L.push(C(.125, .15, h, c, h / 2)); for (let i = 0; i < 3; i++) L.push(C(.16, .16, .05, v === 'kaesu' ? '#3f2c1f' : '#e9ddbb', h * .3 + i * .07)); if (v === 'tomeru') L.push(C(.17, .17, .1, '#2f7fb0', h * .8)); if (v === 'ban' || v === 'tsumu') L.push(C(.155, .155, .1, v === 'ban' ? '#2f6d7c' : RED, h * .8)); }
  if (k === 'sen') { L.push(C(.15, .17, h, v === 'hiroba' ? '#a67a4e' : '#b58a5a', h / 2)); if (v === 'tachiai') L.push(C(.19, .19, .5, '#c9a06c', h * .32)); else L.push(C(.175, .175, .09, '#2f4f7a', h * .72), C(.175, .175, .09, '#f1eee4', h * .72 - .09)); }
  if (k === 'tani') { L.push(part(box(.27, h, .27), v === 'rope' ? '#8a5a3b' : v === 'arch' ? '#9a7550' : '#7a5636', { p: [0, h / 2, 0] })); for (const y of [.28, .7]) L.push(part(box(.3, .07, .3), '#4b3526', { p: [0, h * y, 0] })); }
  if (k === 'sato') { const n = 7; let x = .42, y = 0; const px = i => .42 * (1 - i / n) ** 2.2; for (let i = 0; i < n; i++) { const x0 = px(i), x1 = px(i + 1), d = h / n; L.push(part(cyl(.13, .15, Math.hypot(d, x1 - x0) + .05, 9), i % 2 ? '#8c5f3f' : '#94674a', { p: [0, i * d + d / 2, (x0 + x1) / 2], r: [Math.atan2(x1 - x0, d), 0, 0] })); } }
  if (k === 'kasane') { L.push(part(box(.22, h, .22), '#d9c9a4', { p: [0, h / 2, 0] })); [['#c23b2a', .4], ['#3f8f8a', .46], ['#e0a93c', .52], ['#33496b', .58]].forEach(([c, y], i) => L.push(part(box(.09, .05, .02), c, { p: [i % 2 ? .04 : -.03, h * y, .115] }))); L.push(part(box(.26, .06, .3), '#6b4a31', { p: [0, h * .34, .03] })); }
  if (k === 'seki') { L.push(C(.17, .19, h, '#5a5046', h / 2)); L.push(C(.195, .2, h * .4, '#4c5c58', h * .2)); for (const y of [.55, .85]) L.push(C(.182, .182, .06, v === 'ban' ? '#b98a2e' : '#8b9490', h * y)); }
  if (k === 'haru') { L.push(C(.125, .15, h, '#f3efe4', h / 2)); for (let i = 0; i < 11; i++) L.push(part(box(.1, .025, .02), '#6a6258', { p: [Math.sin(i * 2.4) * .135, h * (.05 + i * .087), Math.cos(i * 2.4) * .135], r: [0, i * 2.4, 0] })); }
  return mk(L);
}
// 荷車。荷台に木を積む
export function makeGuruma() {
  const g = new THREE.Group(), body = mk([part(box(.95, .08, 1.9), '#b98d5c', { p: [0, .62, 0] }), ...[-1, 1].flatMap(s => [part(box(.06, .2, 1.9), '#8a6a48', { p: [s * .47, .72, 0] }), part(cyl(.035, .035, 1.5, 6), '#8a6a48', { p: [s * .3, .7, 1.6], r: [1.5, 0, 0] })]), part(cyl(.035, .035, .66, 6), '#8a6a48', { p: [0, .75, 2.3], r: [0, 0, 1.57] })]), w = [-1, 1].map(s => { const m = mk([part(tor(.42, .05), '#4b3526', { r: [0, 1.57, 0] }), ...[0, 1, 2].map(i => part(cyl(.022, .022, .8, 5), '#7a5636', { r: [i * 1.047, 0, 0] })), part(cyl(.08, .08, .1, 8), '#4b3526', { r: [0, 0, 1.57] })]); m.position.set(s * .58, .46, -.1); g.add(m); return m; });
  g.add(body); g.wheels = w; g.load = new THREE.Group(); g.load.position.set(0, .84, -.2); g.add(g.load); return g;
}
// 川を下る筏。三本の木を縄で結んだもの
export function makeIkada(v) { const g = new THREE.Group(); [['sato', -.42], ['kasane', 0], ['seki', .42]].forEach(([k, x]) => { const m = woodOf(k, 2.9, v); m.rotation.x = Math.PI / 2; m.position.set(x, 0, -1.45); if (k === 'sato') m.rotation.z = 1.57; g.add(m); }); g.add(mk([part(box(1.2, .08, .1), '#d8c08a', { p: [0, .17, -.8] }), part(box(1.2, .08, .1), '#d8c08a', { p: [0, .17, .8] }), part(cyl(.025, .025, 1, 5), '#6b4a31', { p: [.42, .6, -1.1] }), part(box(.02, .3, .42), RED, { p: [.42, .95, -.88] })])); return g; }
export const makeIwa = s => mk([part(new THREE.DodecahedronGeometry(.8 * s), '#7d7873', { s: [1.15, .8, 1] }), part(new THREE.DodecahedronGeometry(.45 * s), '#938b80', { p: [.75 * s, -.1, .35 * s] }), part(new THREE.DodecahedronGeometry(.35 * s), '#8a8279', { p: [-.7 * s, -.1, -.3 * s] })]);

// 小屋。柱の頭は 2.9m、棟は 4.3m。石の頭は .3m
const SL = .62, TAN = Math.tan(SL);
export const IS = .3, PH = 2.6, MUNE = 4.3, STONE = [['kuchi', -2.7, 1.9], ['sen', 0, 1.9], ['tani', 2.7, 1.9], ['sato', -2.7, -1.9], ['kasane', 0, -1.9], ['seki', 2.7, -1.9], ['haru', 0, 0]];
export function makeKoya(kinds) {   // kinds: 土地ごとの、木の種類
  const g = new THREE.Group(), add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; }, wood = '#c39a66', wood2 = '#b1875a';
  g.stones = STONE.map(([k, x, z], i) => add(mk([part(cyl(.36, .44, .74, 9), i === 6 ? '#b3aa9b' : '#9a9184', { p: [0, -.37, 0] }), part(cyl(.3, .34, .05, 9), '#aca394', { p: [0, .005, 0] })]), x, IS, z));
  g.posts = {}; for (const [k, x, z] of STONE) { const h = k === 'haru' ? MUNE - IS - .12 : PH, m = add(new THREE.Group(), x, IS, z), w = woodOf(k, h, kinds[k]); if (k === 'sato') w.rotation.y = Math.PI / 2; m.add(w); m.visible = false; m.wood = w; g.posts[k] = m; }
  // 糸
  { const L = [], c = '#e8503a', X = 3.3, Z = 2.5; for (const s of [-1, 1]) { L.push(part(box(X * 2, .025, .025), c, { p: [0, IS + .02, s * 1.9] }), part(box(.025, .025, Z * 2), c, { p: [s * 2.7, IS + .02, 0] })); for (const t of [-1, 1]) L.push(part(box(.07, .7, .07), '#e9d9ae', { p: [s * X, .3, t * 1.9] }), part(box(.07, .7, .07), '#e9d9ae', { p: [s * 2.7, .3, t * Z] })); } L.push(part(box(.025, .025, Z * 2), c, { p: [0, IS + .02, 0] })); g.ito = add(mk(L)); }
  const top = IS + PH;
  g.keta = add(mk([...[-1, 1].flatMap(s => [part(box(6.5, .22, .2), wood, { p: [0, top + .11, s * 1.9] }), part(box(.2, .2, 4.5), wood2, { p: [s * 2.7, top + .3, 0] }), part(box(.2, .2, 1.95), wood2, { p: [0, top + .3, s * 1.27] }), part(box(.14, 1.12, .14), wood2, { p: [s * 2.7, top + .92, 0] })]), ...[-1, 1].flatMap(s => [-1, 1].map(t => part(box(.09, .8, .09), wood2, { p: [s * 2.36, top - .25, t * 1.9], r: [0, 0, s * .8] })))]));
  g.mune = add(mk([part(box(7, .26, .24), '#d8b483', { p: [0, 0, 0] }), part(box(.5, .16, .02), '#3a2f26', { p: [-.4, 0, .13] }), part(box(.34, .12, .02), '#3a2f26', { p: [.35, 0, .13] })]), 0, top + .55, 0);
  g.kari = add(mk([-1, 1].map(s => part(cyl(.07, .08, 4.1, 7), '#8f7a5c', { p: [s * .5, 2.1, .3], r: [0, 0, s * .24] })).concat([part(box(.7, .08, .1), '#d8c08a', { p: [0, 3.9, .3] })])));
  const roof = [-1, 1].flatMap(s => [-3.2, -2.13, -1.07, 0, 1.07, 2.13, 3.2].map(x => part(box(.1, .12, 3.45), wood, { p: [x, MUNE + .16 - 1.4 * TAN, s * 1.4], r: [s * SL, 0, 0] }))); g.taruki = add(mk(roof));
  const kaya = (s, i) => part(box(7.4, .24, 1.3), i % 2 ? '#b99a5e' : '#c9ab6c', { p: [0, MUNE + .36 + i * .03 - (2.4 - i * .95) * TAN, s * (2.4 - i * .95)], r: [s * SL, 0, 0] }); g.yane = add(mk([...[-1, 1].flatMap(s => [0, 1, 2].map(i => kaya(s, i))), part(box(7.5, .26, .7), '#8a6a48', { p: [0, MUNE + .34, 0] }), ...[-2.6, -1.3, 0, 1.3, 2.6].map(x => part(box(.12, .34, .9), '#6b4a31', { p: [x, MUNE + .4, 0] }))]));
  g.yuka = add(mk([part(box(5.2, .1, 1.5), '#cda574', { p: [0, .5, -1.1] }), ...[-2, -.7, .7, 2].map(x => part(box(.12, .46, .12), '#7a5636', { p: [x, .24, -.5] })), part(box(5.3, 1.7, .08), '#e6dcc0', { p: [0, 1.5, -1.92] }), part(box(5.3, .08, .12), wood2, { p: [0, 2.36, -1.92] }), part(box(.9, .06, .5), '#8a6a48', { p: [1.6, .82, -1.2] }), part(box(.4, .05, .3), '#1f5a45', { p: [1.5, .87, -1.2] })]));
  g.fuki = add(mk([part(cyl(.03, .03, 1.6, 6), '#e9d9ae', { p: [0, .8, 0] }), ...['#d5301f', '#f2c14b', '#f7f3ea', '#2f8f6a', '#2f6fa0'].map((c, i) => part(box(.02, .9, .09), c, { p: [.03, 1.08 - .06 * (i % 2), -.24 + i * .12], r: [0, 0, .32 + i * .04] }))]), 3.1, MUNE + .1, 0);
  g.andon = [-1.6, 1.6].map(x => { const m = add(new THREE.Group(), x, top - .1, 0); m.add(mk([part(cyl(.012, .012, .5, 4), '#4b3526', { p: [0, .1, 0] })]), new THREE.Mesh(merge([part(sph(.2, 12, 9), '#ffd98a', { p: [0, -.3, 0], s: [1, 1.2, 1] }), part(cyl(.1, .1, .06, 8), '#6b4a31', { p: [0, -.07, 0] })]), glow)); return m; });
  // 夕日で、白い柱にならぶ赤い帯
  g.obi = add(new THREE.Mesh(merge([0, 1, 2, 3, 4].map(i => part(new THREE.CylinderGeometry(.158, .16, .34, 12, 1, true), RED, { p: [0, .55 + i * .68, 0] }))), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0 })), 0, IS, 0);
  g.show = o => { for (const k of ['ito', 'keta', 'mune', 'kari', 'taruki', 'yane', 'yuka', 'fuki']) g[k].visible = !!o[k]; g.andon.forEach(a => { a.visible = !!o.andon; }); g.obi.visible = !!o.obi; }; return g;
}
// 餅と、落ちる所の影
export function makeMochi() { const g = new THREE.Group(), m = mk([part(sph(.2, 12, 8), '#fbf8ef', { s: [1, .62, 1] }), part(sph(.13, 10, 6), '#f3b9c4', { p: [0, .1, 0], s: [1, .6, 1] })]), s = new THREE.Mesh(new THREE.CircleGeometry(.42, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d5301f', transparent: true, opacity: .4, depthWrite: false })); s.renderOrder = 3; g.add(m, s); g.m = m; g.s = s; g.visible = false; return g; }
// 花びら。主人公のまわりだけに降らせる
export function makeHana(n = 90) {
  const m = new THREE.InstancedMesh(new THREE.CircleGeometry(.07, 5), new THREE.MeshBasicMaterial({ color: '#f9cdd8', side: THREE.DoubleSide }), n), D = [...Array(n)].map((_, i) => [Math.random(), Math.random(), Math.random(), 1 + Math.random()]), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), O = new THREE.Vector3(1, .7, 1); m.frustumCulled = false;
  const w = (v, c, s) => c + ((v - c) % s + s * 1.5) % s - s / 2;
  m.tick = (t, p) => { D.forEach(([a, b, c, v], i) => { const y = 7 - ((t * .55 * v + b * 9) % 9); V.set(w(a * 24 + t * .5 + Math.sin(t * v + i) * .5, p.x, 24), p.y + y, w(c * 24 + Math.cos(t * .8 * v + i) * .5, p.z, 24)); m.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set(t * v + i, t * .7 + i, i)), O)); }); m.instanceMatrix.needsUpdate = true; }; return m;
}
// 綱
export function makeTsuna() { const m = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 1, 6).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#d8c08a' })), a = new THREE.Vector3(), b = new THREE.Vector3(); m.set = (x0, y0, z0, x1, y1, z1) => { a.set(x0, y0, z0); b.set(x1, y1, z1); m.position.copy(a).lerp(b, .5); m.scale.z = a.distanceTo(b); m.lookAt(b); }; m.castShadow = true; return m; }
