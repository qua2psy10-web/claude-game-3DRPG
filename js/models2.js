// 第二章の敵・人物・分水のしくみ
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, toon, ink, solid, sph, box, tor, PEOPLE } from './models.js';
const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n);
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };

Object.assign(PEOPLE, {
  seki: { hair: '#2f2a28', top: '#3f6a66', robe: '#36595a', belt: '#c9a24a', legs: '#2f4544', band: '#d9d2bf', skin: '#e3b48a', scale: 1.08, brow: .12, apron: '#8a7a5c' },
  mio: { hair: '#6a3f2a', top: '#e08a4a', legs: '#5b6f8a', bun: 1, scale: .74 },
});

// ニゴリ: 濁り水のナマズ。倒すと一度だけ二つに分かれる
export function makeNigori(small) {
  const g = new THREE.Group(), k = small ? .62 : 1, a = '#5d7a78', b = '#3f5a5c', c = '#e6dcc0';
  const whisker = (s, y, l, t) => part(new THREE.CylinderGeometry(.012, .035, l, 5), b, { p: [s * (.42 + l * .36), y, .78], r: [.35, 0, s * t] });
  const body = mk([part(sph(.62), a, { p: [0, .52, .25], s: [1.15, .78, 1.05] }), part(sph(.5), c, { p: [0, .36, .4], s: [1.05, .6, 1.05] }), part(sph(.42), a, { p: [0, .56, -.45], s: [.9, .8, 1.5] }), part(cone(.42, .75, 4), b, { p: [0, .82, -1.25], r: [-1.9, 0, 0], s: [.35, 1, 1.3] }), part(cone(.3, .62, 4), b, { p: [0, 1.12, -.1], r: [-.5, 0, 0], s: [.3, 1, 1.2] }), ...[-1, 1].map(s => part(cone(.22, .55, 4), b, { p: [s * .75, .42, .0], r: [-.5, 0, s * -1.9], s: [1, 1, .35] })),
    ...[-1, 1].map(s => part(sph(.13, 10, 8), '#fffbe8', { p: [s * .34, .86, .66] })), ...[-1, 1].map(s => part(sph(.065, 8, 8), '#1d1a16', { p: [s * .36, .87, .775] })), part(box(.62, .045, .05), '#26383a', { p: [0, .44, .93] }), whisker(-1, .5, .75, 1.15), whisker(1, .5, .75, -1.15), whisker(-1, .34, .5, 1.75), whisker(1, .34, .5, -1.75)]);
  g.add(body); const core = coreOf(g, .2, 1.65); body.scale.setScalar(k); core.position.y *= small ? .75 : 1;
  return { group: g, body, core, r: .72 * k };
}
// サカナミ: 流れに逆らう波。離れて水柱を呼ぶ
export function makeSaka() {
  const g = new THREE.Group(), b = '#3f8ea6';
  const body = mk([part(tor(.62, .3, 4.1), b, { p: [0, .85, 0], r: [0, 1.57, .5], s: [1, 1, 1.5] }), part(sph(.5), '#58abc0', { p: [0, .45, 0], s: [1.15, .8, 1.2] }), part(sph(.2), '#f4fbfa', { p: [0, 1.52, .5] }), part(sph(.15), '#f4fbfa', { p: [.24, 1.4, .62] }), part(sph(.15), '#f4fbfa', { p: [-.24, 1.4, .62] }), part(sph(.12), '#f4fbfa', { p: [0, 1.25, .78] }),
    ...[-1, 1].map(s => part(sph(.075, 8, 8), '#1d1a16', { p: [s * .2, .62, .55], s: [.8, 1.4, .6] }))]);
  g.add(body); return { group: g, body, core: coreOf(g, .2, 2.1), r: .7 };
}
// ミナモト: 定まらない水源の主
export function makeMinamoto() {
  const g = new THREE.Group(), P = new THREE.SplineCurve([[0, 0], [1.9, .05], [2.6, .6], [2.75, 1.4], [2.35, 2.4], [1.6, 3.05], [.95, 3.5], [.5, 4.1], [.22, 4.8], [.02, 5.3]].map(p => new THREE.Vector2(...p))).getPoints(26);
  const pale = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon.gradientMap });
  const L = [part(new THREE.LatheGeometry(P, 28), '#ffffff')];
  const body = mk(L, [0, 0, 0], pale); body.add(new THREE.Mesh(body.geometry, ink));
  const trim = mk([...[[.6, 2.62], [2.95, 1.78], [3.55, .93], [4.2, .5]].map(([y, r]) => part(tor(r, .04), '#24556a', { p: [0, y, 0], r: [1.57, 0, 0] })), ...[-1, 1].map(s => part(sph(.27, 12, 10), '#14222a', { p: [s * .85, 1.95, 2.36], s: [.85, 1.5, .5], r: [-.25, s * .35, 0] })), ...[-1, 1].map(s => part(sph(.09, 8, 8), '#ffffff', { p: [s * .85 + .07, 2.12, 2.48] })), part(tor(.32, .05, 3.14), '#14222a', { p: [0, 1.35, 2.72], r: [0, 0, Math.PI] }), ...[-1, 1].flatMap(s => [part(cyl(.05, .13, 1.5, 7), '#dfeeee', { p: [s * 1.55, 3.5, 0], r: [0, 0, s * -.75] }), part(cyl(.03, .08, .8, 6), '#dfeeee', { p: [s * 1.75, 4.05, 0], r: [0, 0, s * .1] }), part(cyl(.03, .07, .7, 6), '#dfeeee', { p: [s * 2.35, 4.0, .1], r: [.3, 0, s * -.35] })])]);
  const crown = mk([...Array(7)].map((_, i) => part(cone(.28, .9), '#eaf6f5', { p: [Math.cos(i * .9) * 2.75, .4, Math.sin(i * .9) * 2.75], r: [Math.sin(i * .9) * .7, 0, -Math.cos(i * .9) * .7] })));
  g.add(body, trim, crown); const core = coreOf(g, .5, 6.1);
  const A = new THREE.Color('#e9e6da'), B = new THREE.Color('#3f97b0');
  return { group: g, body, crown, core, r: 2.3, tint: k => pale.color.copy(A).lerp(B, k) };
}
export function makePeg() {   // 高さを決める杭
  const g = new THREE.Group();
  g.add(solid([part(box(.16, 1.7, .16), '#f7f3ea', { p: [0, .8, 0] }), ...[.35, .85, 1.35].map(y => part(box(.17, .25, .17), '#d5301f', { p: [0, y, 0] })), part(box(.9, .12, .12), '#b07d4a', { p: [0, 1.62, 0] })], [0, 0, 0]));
  const halo = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d5301f', transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide })); halo.position.y = .14; g.add(halo); g.halo = halo;
  g.flag = solid([part(box(.7, .42, .04), '#1f7a5a', { p: [.36, 1.95, 0] }), part(box(.05, .8, .05), '#5b3f2a', { p: [0, 1.95, 0] })], [0, 0, 0]); g.flag.visible = false; g.add(g.flag); return g;
}
export function makeTag() { const g = new THREE.Group(); g.add(solid([part(box(.1, 1.0, .1), '#6b4a31', { p: [0, .5, 0] }), part(box(.44, .74, .07), '#d9b47c', { p: [0, .95, .06] }), part(box(.05, .46, .02), '#2a2018', { p: [.07, .96, .1] }), part(box(.05, .34, .02), '#2a2018', { p: [-.08, 1.0, .1] })], [0, 0, 0])); return g; }
export function makeLevelTool() {   // 三脚に載せた水準器
  const g = new THREE.Group(), legs = [0, 1, 2].map(i => part(cyl(.03, .04, 1.25, 5), '#b07d4a', { p: [Math.cos(i * 2.1) * .25, .58, Math.sin(i * 2.1) * .25], r: [Math.sin(i * 2.1) * -.4, 0, Math.cos(i * 2.1) * .4] }));
  g.add(solid([...legs, part(cyl(.15, .15, .08), '#d8b24a', { p: [0, 1.2, 0] }), part(cyl(.075, .09, .62), '#2f5f54', { p: [0, 1.36, 0], r: [1.57, 0, 0] }), part(cyl(.1, .1, .08), '#d8b24a', { p: [0, 1.36, .32], r: [1.57, 0, 0] })], [0, 0, 0])); return g;
}

// ---- 分水のしくみ ----
const S1 = '#a9a194', S2 = '#c4bcad', WT = '#4fa6b4', W1 = '#7a5636', W2 = '#b07d4a';
export function makeShare(kind) {
  const g = new THREE.Group(), wm = new THREE.MeshLambertMaterial({ color: WT, emissive: '#12404a' }), surf = (geo, x, y, z) => { const m = new THREE.Mesh(geo, wm); m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m; };
  if (kind === 'ento') {   // 円筒分水: 中央からあふれた水を、外の仕切りで割合どおりに分ける
    const ringWall = (r0, r1, h, c) => { const s = new THREE.Shape().absarc(0, 0, r1, 0, 6.2832, false); s.holes.push(new THREE.Path().absarc(0, 0, r0, 0, 6.2832, true)); return part(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 28 }).rotateX(-Math.PI / 2), c); };
    const cuts = [0, 2.6, 4.7];
    g.add(solid([ringWall(3.2, 3.6, .85, S1), ringWall(1.35, 1.65, 1.25, S2), part(cyl(3.3, 3.3, .1, 28), S1, { p: [0, .06, 0] }), ...cuts.map(a => part(box(1.65, .8, .22), S2, { p: [Math.cos(a) * 2.42, .42, Math.sin(a) * 2.42], r: [0, -a, 0] })), ...[1.3, 3.65, 5.5].flatMap(a => [-1, 1].map(s => part(box(4, .5, .2), S1, { p: [Math.cos(a) * 5.4 - Math.sin(a) * s * .55, .16, Math.sin(a) * 5.4 + Math.cos(a) * s * .55], r: [0, -a, 0] })))], [0, 0, 0]));
    surf(new THREE.RingGeometry(1.6, 3.25, 32).rotateX(-Math.PI / 2), 0, .55, 0); surf(new THREE.CircleGeometry(1.4, 24).rotateX(-Math.PI / 2), 0, 1.22, 0); surf(new THREE.CylinderGeometry(1.68, 1.78, .74, 28, 1, true), 0, .9, 0);
    for (const a of [1.3, 3.65, 5.5]) surf(new THREE.BoxGeometry(4.1, .1, .9).rotateY(-a), Math.cos(a) * 5.4, .22, Math.sin(a) * 5.4);
  }
  if (kind === 'ban') {   // 番水: 太鼓と札で順番を知らせ、板を差し替えて流す
    g.add(solid([...[[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].map(([x, z]) => part(box(.26, 4.2, .26), W1, { p: [x, 2.1, z] })), part(box(3.2, .2, 3.2), W2, { p: [0, 2.2, 0] }), part(cone(2.7, 1.3, 4), '#4a5f72', { p: [0, 4.8, 0], r: [0, .785, 0] }), part(cyl(.55, .55, 1.0, 14), '#a3372a', { p: [0, 3.1, 0], r: [1.57, 0, 0] }), part(cyl(.5, .5, 1.06, 14), '#f2ead6', { p: [0, 3.1, 0], r: [1.57, 0, 0] }), part(box(2.2, 1.2, .12), W2, { p: [0, 1.25, 1.42] }), ...[-.7, 0, .7].map((x, i) => part(box(.42, .8, .06), i === 1 ? '#d5301f' : '#f2ead6', { p: [x, 1.25, 1.52] }))], [0, 0, -1]));
    g.add(solid([-1, 1].flatMap(s => [part(box(8, .55, .25), S1, { p: [0, .16, 3 + s * .75] }), part(box(.9, 1.3, .16), W1, { p: [s * 2.4, .5, 3], r: [0, 1.57, 0] })]), [0, 0, 0])); surf(new THREE.BoxGeometry(8, .1, 1.3), 0, .26, 3);
  }
  if (kind === 'ike') for (const [x, z, r] of [[-2.6, -1.6, 2.1], [2.4, -.8, 2.4], [-.4, 3, 1.8]]) {   // ため池
    g.add(solid([...Array(13)].map((_, i) => part(new THREE.DodecahedronGeometry(.42), i % 2 ? S1 : S2, { p: [Math.cos(i * .4833) * r, .14, Math.sin(i * .4833) * r], r: [i, i * 2, 0], s: [1, .8, 1] })), [x, 0, z])); surf(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), x, .3, z);
  }
  return g;
}
