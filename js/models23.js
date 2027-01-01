// 第七部 第三章の人と物: 若いイト、見習い、床下の頁と机、マルメ、ツジツマ、主マドカと輪、盤の泡、鳥
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid as solid0, sph, cyl, box, cone, tor, PEOPLE } from './models.js';
Object.assign(PEOPLE, { ito0: { hair: '#2f2a2c', top: '#6f86a8', robe: '#5d7396', belt: '#c98f3d', legs: '#3b465a', bun: 1, scale: .96, scarf: '#d9c38a' }, minarai: { hair: '#6a4a38', top: '#e9e2cd', vest: '#3f7f6a', legs: '#5a4d6a', scarf: '#e8825a', pack: 1, scale: .78 } });
const solid = (l, p = [0, 0, 0]) => solid0(l, p), flat = (color, opacity = 1, o = {}) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || !!o.transparent, opacity, depthWrite: opacity >= 1 && !o.transparent, side: THREE.DoubleSide, ...o });
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true }), coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
const sumi = '#3a3a44', kami = '#fbf7ea', ao = '#8fb3cf';
// 立てた、大きな頁。n は書いてある行の数。yabure は、さいごの行の下があいている
export function makePeji(n = 6, w = 2.2, h = 3) {
  const L = [part(box(w, h, .06), kami, { p: [0, h / 2 + .1, 0] }), part(box(w + .5, .16, .5), '#8a4a34', { p: [0, .06, 0] })]; for (let i = 0; i < 9; i++) L.push(part(box(w - .16, .018, .075), ao, { p: [0, h - .2 - i * (h - .5) / 9, 0] })); for (let i = 0; i < n; i++) L.push(part(box((w - .5) * (.62 + (i * 37 % 10) / 26), .07, .08), sumi, { p: [-(w - .5) * (.19 - (i * 37 % 10) / 52), h - .32 - i * (h - .5) / 9, 0] })); L.push(part(box(.03, h - .2, .078), '#d98a7a', { p: [-w / 2 + .22, h / 2 + .1, 0] })); return solid(L);
}
// 道のわきに立つ、えんぴつの柱と、野帳の山
export const makeEnpitsu = (h, c = '#e0a93a') => solid([part(cyl(.34, .34, h, 6), c, { p: [0, h / 2, 0] }), part(cone(.34, .8, 6), '#e9cfa2', { p: [0, h + .4, 0] }), part(cone(.12, .28, 6), sumi, { p: [0, h + .68, 0] }), part(cyl(.345, .345, .3, 6), '#b9bdc2', { p: [0, .3, 0] })]);
export const makeYama = n => { const c = ['#a5473a', '#4d6b86', '#c9a24e', '#6f7f58', '#8a6d8c'], L = []; for (let i = 0; i < n; i++) L.push(part(box(1.5, .26, 1.1), c[(i * 3 + n) % 5], { p: [Math.sin(i * 2.3) * .12, .13 + i * .3, Math.cos(i * 1.7) * .1], r: [0, Math.sin(i * 1.9) * .3, 0] }), part(box(1.44, .2, 1.06), kami, { p: [Math.sin(i * 2.3) * .12 + .05, .13 + i * .3, Math.cos(i * 1.7) * .1 + .04], r: [0, Math.sin(i * 1.9) * .3, 0] })); return solid(L); };
export const makeTsukue = () => solid([part(box(1.9, .1, .9), '#8a6a48', { p: [0, .82, 0] }), ...[-1, 1].flatMap(s => [-1, 1].map(q => part(box(.1, .8, .1), '#6b5238', { p: [s * .84, .4, q * .36] }))), part(box(.46, .03, .6), '#8a4a34', { p: [-.2, .88, 0] }), part(box(.42, .035, .56), kami, { p: [-.2, .895, 0] }), part(cyl(.11, .11, .07, 16), '#f1ede1', { p: [.42, .9, .1] }), part(cyl(.113, .113, .02, 16), '#2f5f8a', { p: [.42, .9, .1] }), part(cyl(.02, .02, .36, 6), '#e0a93a', { p: [.2, .89, -.16], r: [1.57, 0, .6] })]);
// 床下への口と、はしご
export const makeKuchi = () => mk([part(box(.94, .03, .94), '#2c2622', { p: [0, .015, 0] }), part(box(.8, .035, .8), '#fdfbf4', { p: [0, .018, 0] }), ...[-1, 1].map(s => part(box(.07, .5, .07), '#a67a4e', { p: [s * .24, .2, .2], r: [-.3, 0, 0] })), part(box(.5, .06, .06), '#a67a4e', { p: [0, .3, .17] }), part(box(.9, .05, .5), '#9a7a52', { p: [0, .2, .62], r: [-1.1, 0, 0] })]);
export const makeHashigo = () => solid([...[-1, 1].map(s => part(cyl(.05, .05, 9, 7), '#a67a4e', { p: [s * .34, 4.4, 0], r: [.12, 0, 0] })), ...Array.from({ length: 17 }, (_, i) => part(cyl(.035, .035, .7, 6), '#94693f', { p: [0, .3 + i * .52, -.49 + i * .0626], r: [0, 0, 1.57] }))]);
// まるくして、なかったことにする マルメ
export function makeMarume() {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.y = .62; g.add(body); body.add(mk([part(sph(.6, 16, 12), '#f3e9d2', { s: [1, .95, 1] }), part(tor(.58, .055), '#d5301f', { p: [0, 0, 0], r: [1.57, 0, 0] }), ...[-1, 1].map(s => part(tor(.1, .025), sumi, { p: [s * .21, .17, .52], s: [1, .6, 1] })), part(tor(.12, .025), sumi, { p: [0, -.16, .55], s: [1, .5, 1] }), ...[-1, 1].map(s => part(sph(.09, 8, 6), '#efa58c', { p: [s * .38, 0, .44], s: [1, .7, .5] })), part(cone(.1, .2, 6), '#5f8f4e', { p: [0, .62, 0] })])); return { group: g, body, core: coreOf(g, .18, 1.7), r: .6 };
}
// ふたつの身を、糸でつないだ ツジツマ
export function makeTsujitsuma() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const han = (c, s) => mk([part(cone(.42, 1.2, 7), c, { p: [0, .62, 0] }), part(sph(.26, 12, 9), '#f0e2c6', { p: [0, 1.26, 0] }), ...[-1, 1].map(q => part(sph(.045, 8, 8), '#26231d', { p: [q * .1, 1.3, .22], s: [1, 1.5, .5] })), part(box(.16, .03, .03), '#8a3a2a', { p: [0, 1.17, .24], r: [0, 0, s * .2] }), part(box(.34, .34, .05), s > 0 ? '#d8b24a' : '#4d8a86', { p: [0, .62, .3], r: [-.34, 0, .78] })]);
  const a = han('#a5573f', 1), b = han('#4d6b86', -1); a.position.x = -.34; b.position.x = .34; const ito = new THREE.Mesh(box(1, .05, .05), flat('#e8321c')); ito.position.y = .74; body.add(a, b, ito); return { group: g, body, a, b, ito, core: coreOf(g, .18, 1.95), r: .6 };
}
// 平らに置いた輪。切れ目のまん中は +x。half は切れ目の半分の角度
const waGeo = (half, r0, r1, seg = 72) => new THREE.RingGeometry(r0, r1, seg, 1, half, Math.PI * 2 - half * 2).rotateX(-Math.PI / 2);
export const makeWa = (half, w = .1, color = '#e8321c', op = .9) => { const m = new THREE.Mesh(waGeo(half, 1 - w, 1), flat(color, op, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.renderOrder = 1; return m; };
// 切れ目のしるし。輪の切れ目に置く矢じり
export const makeKireme = () => { const s = new THREE.Shape(); s.moveTo(0, -.5); s.lineTo(.8, 0); s.lineTo(0, .5); s.lineTo(.22, 0); s.closePath(); const m = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), flat('#1f7f8a', .95, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 2; return m; };
// 広場の線。点と点のあいだの、八分の一の弧
export const makeKo = (r, a, b) => { const g = new THREE.RingGeometry(r - .07, r + .07, 14, 1, a, b - a).rotateX(-Math.PI / 2); return new THREE.Mesh(g, flat('#e8321c', .95, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); };
// 広場の点。kui が抜けると、線がひらく
export function makeTen8() { const g = new THREE.Group(), kui = new THREE.Group(), r = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.36, 36).rotateX(-Math.PI / 2), flat('#e8321c', .7)), f = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32).rotateX(-Math.PI / 2), flat('#ffb08a', .5)); r.position.y = .05; f.position.y = .045; f.scale.setScalar(.01); kui.add(solid([part(box(.22, 1.1, .22), '#f3efe4', { p: [0, .5, 0] }), part(box(.23, .22, .23), '#d5301f', { p: [0, .96, 0] }), part(box(.23, .1, .23), '#d5301f', { p: [0, .6, 0] })])); g.add(kui, r, f); g.kui = kui; g.r = r; g.f = f; return g; }
// 主マドカ。すきまのない輪と、まん中のおだやかな面
export function makeMadoka() {
  const g = new THREE.Group(), wa = new THREE.Group(), mawari = new THREE.Group(), men = new THREE.Group(), H = .42, torus = half => { const t = new THREE.TorusGeometry(1, .135, 12, 72, Math.PI * 2 - half * 2); t.rotateZ(half); t.rotateX(-Math.PI / 2); return t; };
  const kin = Array.from({ length: 12 }, (_, i) => { const a = (i + .5) / 12 * Math.PI * 2; return part(box(.05, .3, .12), i % 3 ? '#c9a24e' : '#d5301f', { p: [Math.cos(a), 0, -Math.sin(a)], r: [0, a, 0] }); }); const full = mk([part(torus(0), '#f6f0dd'), ...kin]), hira = mk([part(torus(H), '#f6f0dd'), ...kin.slice(1, 11), ...[-1, 1].map(s => part(sph(.15, 10, 8), '#d5301f', { p: [Math.cos(H), 0, s * Math.sin(H)] }))]); hira.visible = false; mawari.add(full, hira); wa.add(mawari); g.add(wa);
  const maku = new THREE.Mesh(new THREE.CircleGeometry(.95, 48).rotateX(-Math.PI / 2), flat('#fffdf3', .42)); wa.add(maku);
  const kao = s => mk([part(cyl(.56, .56, .1, 32), '#fffaf0', { r: [1.57, 0, 0], p: [0, 0, s * .02] }), ...[-1, 1].map(q => part(tor(.11, .022), sumi, { p: [q * .2, .1, s * .09], s: [1, .45, .6] })), ...[-1, 1].map(q => part(box(.25, .05, .04), '#fffaf0', { p: [q * .2, .06, s * .1] })), part(tor(.17, .022), '#a5473a', { p: [0, -.13, s * .09], s: [1, .5, .6] }), part(box(.4, .09, .04), '#fffaf0', { p: [0, -.08, s * .1] }), ...[-1, 1].map(q => part(sph(.07, 8, 6), '#efa58c', { p: [q * .36, -.06, s * .06], s: [1, .7, .5] }))]);
  men.add(kao(1), kao(-1)); g.add(men); const core = coreOf(g, .36, 1.1); return { group: g, wa, mawari, full, hira, maku, men, core, half: H, r: .9 };
}
// 床に残る、先生の線。両はしのあいだに四十一センチ
export const makeSen41 = () => { const g = new THREE.Group(), h = .41 / 2 / 3; g.add(new THREE.Mesh(new THREE.RingGeometry(2.95, 3.05, 90, 1, h, Math.PI * 2 - h * 2).rotateX(-Math.PI / 2), flat('#e8321c', 1, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), mk([part(box(.09, .03, .41), '#f0d27a', { p: [3.2, .02, 0] }), ...Array.from({ length: 9 }, (_, i) => part(box(i % 4 ? .035 : .06, .034, .008), sumi, { p: [3.17, .022, -.2 + i * .05] }))])); return g; };
// 棒の先にとまる鳥
export const makeTori = () => { const g = new THREE.Group(); g.add(mk([part(sph(.13, 10, 8), '#4d86b0', { p: [0, .12, 0], s: [1, .9, 1.3] }), part(sph(.085, 10, 8), '#5b96bf', { p: [0, .24, .1] }), part(cone(.03, .1, 6), '#e8a23c', { p: [0, .24, .21], r: [1.57, 0, 0] }), part(box(.1, .02, .22), '#3a6a8c', { p: [0, .13, -.22], r: [.3, 0, 0] }), ...[-1, 1].map(s => part(sph(.014, 6, 6), '#1d1a16', { p: [s * .06, .27, .15] })), part(sph(.09, 8, 6), '#f3e6cf', { p: [0, .1, .08] })])); return g; };
// 風に舞う紙
export const makeKamiF = () => new THREE.Mesh(new THREE.PlaneGeometry(.42, .56), flat('#fffdf5', 1, { fog: false }));
