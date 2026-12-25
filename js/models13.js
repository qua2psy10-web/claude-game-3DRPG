// 第四部 第三章の人物、筆の主と墨の敵、赤い線、祭りの物
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, sph, cyl, box, cone, tor, solid, makeHuman, PEOPLE } from './models.js';
import { flora } from './world.js';
import { bake, card, disc, brace } from './toge.js';
import { kiteGeo } from './kasane.js';

Object.assign(PEOPLE, {
  isha: { hair: '#8d8a84', top: '#3f5a55', robe: '#35504b', belt: '#d8c79a', legs: '#35504b', bun: 1, scarf: '#efe6d2', pack: 1, skin: '#e8bd94', scale: 1.04, brow: .06 },
  maigo: { hair: '#33271f', top: '#e07a3c', legs: '#5a4a3a', belt: '#f3e7c8', band: '#fbf6e8', scale: .6, brow: -.04 },
});
const V = (x, y, z) => new THREE.Vector3(x, y, z), plain = new THREE.MeshBasicMaterial({ vertexColors: true }), lam = new THREE.MeshLambertMaterial({ vertexColors: true }), coreMat = new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, transparent: true });
const mesh = (g, mat = plain, cast = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; return m; }, coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };

// ---- 屋根をはずした、スズリの駕籠。担ぎ手は別に立つ。+x が前 ----
export function makeRide(suzuri) {
  const g = new THREE.Group(), box_ = solid([...[-1, 1].flatMap(s => [part(cyl(.055, .055, 4.5, 8), '#8a6a48', { p: [0, .62, s * .5], r: [0, 0, 1.57] }), part(cyl(.035, .035, .5, 6), '#5b3a22', { p: [-.6, .72, s * .42] }), part(cyl(.035, .035, .36, 6), '#5b3a22', { p: [.6, .6, s * .42] })]), part(box(1.32, .12, .96), '#5b3a22', { p: [0, .38, 0] }), part(box(1.1, .12, .78), '#b3423a', { p: [.03, .49, 0] }), part(box(.06, .62, .9), '#d6b06c', { p: [-.62, .78, 0] }), part(box(.09, .07, 1), '#7b4a2c', { p: [-.62, 1.1, 0] })], [0, 0, 0]); g.add(box_); const h = makeHuman(suzuri), legs = h.group.children.slice(0, 2); legs.forEach(l => l.visible = false); h.group.position.set(-.1, .22, 0); h.group.rotation.y = .5; h.armBusy = true; h.armL.rotation.x = h.armR.rotation.x = -.7; g.add(h.group); g.h = h; g.box = box_;
  g.sway = (t, k) => { box_.rotation.z = Math.sin(t * 7) * .03 * k; h.group.rotation.z = Math.sin(t * 7) * .03 * k; g.position.y += Math.abs(Math.sin(t * 7)) * .05 * k; }; return g;
}
// 地面にすわり、手のひらで測るスズリ
export function makeSuwari(suzuri) {
  const h = makeHuman(suzuri), g = new THREE.Group(); h.group.children.slice(0, 2).forEach(l => l.visible = false); h.group.position.y = -.28; h.armBusy = true; const skirt = mk([part(cyl(.3, .62, .3, 14), suzuri.robe, { p: [0, .15, -.1], s: [1, 1, 1.25] })]); g.add(h.group, skirt); g.h = h;
  g.reach = k => { h.body.rotation.x = .25 + k * .4; h.head.position.z = .08 + k * .34; h.head.position.y = 1.36 - k * .13; h.armR.position.z = .1 + k * .26; h.armL.position.z = .06 + k * .2; h.armR.position.y = .99 - k * .1; h.armL.position.y = .99 - k * .08; h.armR.rotation.x = -.35 - k * 1; h.armL.rotation.x = -.2 - (1 - k) * .5; }; g.reach(0); return g;
}

// ---- ニジミ: 地面ににじんだ墨。にじんでいるあいだは打てない。赤い線に触れると、かわいて固まる ----
export function makeNijimi() {
  const g = new THREE.Group(), body = new THREE.Group(), pool = new THREE.Group(); g.add(body, pool); const S = (n, r, a) => [...Array(n)].map((_, i) => { const t = i / n * 6.2832, q = r * (1 + Math.sin(i * 2.7) * a); return [Math.cos(t) * q, Math.sin(t) * q]; });
  const flat = mesh(card([[S(26, 1.02, .14), '#8d95b4'], [S(26, .9, .14), '#2a2f45'], [S(20, .56, .1), '#3b425f']]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .93, depthWrite: false }), false); flat.rotation.x = -Math.PI / 2; flat.position.y = .08; flat.renderOrder = 2; pool.add(flat);
  body.add(mk([part(sph(.62, 16, 12), '#2a2f45', { p: [0, .58, 0], s: [1, 1.05, 1] }), part(sph(.2, 10, 8), '#2a2f45', { p: [.05, 1.24, 0], s: [.8, 1.3, .8] }), part(sph(.09, 8, 6), '#3b425f', { p: [.16, 1.52, 0] }), ...[...Array(8)].map((_, i) => part(sph(.2, 8, 6), '#262b3f', { p: [Math.cos(i * .785) * .6, .12, Math.sin(i * .785) * .6], s: [1.2, .7, 1.2] })), ...[-1, 1].flatMap(s => [part(sph(.15, 10, 8), '#fdfaf0', { p: [s * .22, .72, .5], s: [1, 1.2, .5] }), part(sph(.07, 8, 6), '#14151d', { p: [s * .2, .7, .58], s: [1, 1.2, .5] })]), part(box(.24, .05, .06), '#fdfaf0', { p: [0, .44, .58] })]));
  return { group: g, body, pool, core: coreOf(g, .2, 1.9), r: .62 };
}
// ---- 絵の木。道をふさいで立つ。打つと、ぱたんと倒れる ----
export function makeEnoki(i = 0) {
  const g = new THREE.Group(), src = i % 3 === 0 ? flora.conifer() : i % 3 === 1 ? flora.round('#f0a9ba', '#f6c6d0', '#e08a9c') : flora.round('#e98a3a', '#f3b04c', '#d2602c'), m = mesh(merge([bake(src, .024), brace(1.7, .75)])); m.scale.setScalar(1.05); g.add(m); const core = coreOf(g, .01, -5); return { group: g, body: m, core, r: .75 };
}

// ---- ヒトフデ: 千人の「きっとある」が集まった大きな筆。毛先で立つ ----
export function makeFude(ghost) {
  const g = new THREE.Group(), tilt = new THREE.Group(); g.add(tilt); const flat = l => ghost ? bake(merge(l, true), .03) : merge(l, true), M = ghost ? plain : lam;
  // 毛先。根もとほど白く、先は墨を吸って黒い
  const tuft = new THREE.Group(); tilt.add(tuft); const H = [part(sph(1, 20, 14), '#efe4cd', { p: [0, 2.7, 0], s: [1.16, 1.1, 1.16] }), part(cone(1.13, 2.4, 18), '#8f94aa', { p: [0, 1.55, 0], r: [Math.PI, 0, 0] }), part(cone(.86, 1.86, 18), '#23273a', { p: [0, .92, 0], r: [Math.PI, 0, 0], s: [1.08, 1, 1.08] })]; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; H.push(part(cone(.13, 1.5, 5), i % 2 ? '#dccfb4' : '#c9bea6', { p: [Math.cos(a) * .98, 2.15, Math.sin(a) * .98], r: [Math.PI + Math.sin(a) * .22, 0, Math.cos(a) * .22] })); } tuft.add(mesh(flat(H), M));
  // 口金と、竹の軸
  const top = [part(cyl(.98, 1.1, .7, 18), '#b8862c', { p: [0, 3.7, 0] }), part(tor(1.02, .09), '#e0bd62', { p: [0, 4.02, 0], r: [1.57, 0, 0] }), part(tor(1.1, .08), '#e0bd62', { p: [0, 3.4, 0], r: [1.57, 0, 0] }), ...[0, 1, 2, 3].flatMap(i => [part(cyl(.62 - i * .03, .64 - i * .03, 1.3, 14), i % 2 ? '#c9a25a' : '#d6b36c', { p: [0, 4.7 + i * 1.34, 0] }), part(tor(.63 - i * .03, .055), '#8a6a34', { p: [0, 5.36 + i * 1.34, 0], r: [1.57, 0, 0] })]), part(sph(.55, 12, 8), '#d6b36c', { p: [0, 9.6, 0], s: [1, .5, 1] }), part(tor(.32, .06), '#c8321e', { p: [0, 10.1, 0] })];
  tilt.add(mesh(flat(top), M));
  // 顔。口金の上に、千の紙がより集まった目
  const face = new THREE.Group(); face.position.set(0, 2.86, 1.13); face.rotation.x = -.06; face.scale.setScalar(.86); tilt.add(face); face.add(mesh(card([...[-1, 1].flatMap(s => [[disc(s * .62, 0, .56, 20), '#fdfaf0'], [disc(s * .62, 0, .5, 20), '#fff4cf'], [disc(s * .56, -.04, .27, 16), '#23273a'], [disc(s * .5, .08, .09, 10), '#fdfaf0'], [[[s * .2, .5], [s * 1.12, .72], [s * 1.16, .86], [s * .18, .7]], '#23273a']]), [[[-.5, -.86], [-.2, -.72], [.1, -.86], [.4, -.72], [.56, -.88], [.4, -.98], [.1, -1.02], [-.2, -.98]], '#23273a']]), plain, false));
  // 袖のように下がる、千枚の地図
  const arms = [-1, 1].map(s => { const a = new THREE.Group(); a.position.set(s * .62, 6.6, 0); const L = [part(cyl(.05, .05, 2.5, 6), '#8a6a34', { p: [s * 1.2, 0, 0], r: [0, 0, 1.57] })]; for (let i = 0; i < 6; i++) { const x = s * (.45 + i * .38), l = 1.5 + (i % 3) * .5; L.push(part(box(.36, l, .03), i % 2 ? '#fbf3dc' : '#f1e3c0', { p: [x, -l / 2, (i % 2) * .08 - .04], r: [.05 * (i % 3 - 1), 0, s * .03] }), part(box(.2, .22, .04), ['#7db352', '#4f86b8', '#e98a3a'][i % 3], { p: [x, -l * .55, (i % 2) * .08 - .02] })); } a.add(mesh(flat(L), M)); tilt.add(a); return a; });
  const core = coreOf(tilt, .46, 3); core.position.set(0, 4.3, 1.5); g.scale.setScalar(1); if (ghost) { const w = brace(4, 1.4), m = mesh(w); m.position.z = -.1; tilt.add(m); } return { group: g, tilt, tuft, face, arms, core, r: 1.35 };
}
// 空を走る筆。地面を描き替える
export const makeSkyFude = () => { const f = makeFude(); f.face.visible = false; f.arms.forEach(a => a.visible = false); f.group.scale.setScalar(.62); f.group.visible = false; return f; };

// ---- 赤い線。歩いた所に残る ----
export function makeLine(max = 1600, color = '#e0341f', w = .26) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .05, 1), new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), max), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'); m.count = 0; m.frustumCulled = false; m.receiveShadow = false;
  m.put = (i, ax, ay, az, bx, by, bz, k = 1) => { const l = Math.hypot(bx - ax, by - ay, bz - az) || .01; e.set(-Math.asin((by - ay) / l), Math.atan2(bx - ax, bz - az), 0); m.setMatrixAt(i, M4.compose(V((ax + bx) / 2, (ay + by) / 2 + .1, (az + bz) / 2), q.setFromEuler(e), V(w * k, 1, l + .12))); m.count = Math.max(m.count, i + 1); m.instanceMatrix.needsUpdate = true; }; return m;
}
// ---- 祭りの人たち。地図と提灯を持つ ----
const CROWD = [['#6f8a58', '#4a3a2c', 1, '#dcbf82'], ['#c9766f', '#5a3a2a', .95], ['#4f7f9a', '#3a2c24', 1.05], ['#8f7da8', '#d9d4c8', .92], ['#e0a93c', '#33271f', .66], ['#5f7a86', '#6b5a48', 1.04, '#c9b27a'], ['#b9653c', '#2b2420', 1], ['#7a9a5a', '#51402f', .7]];
export function makeCrowdMan(i) {
  const [top, hair, s, hat] = CROWD[i % CROWD.length], g = new THREE.Group(), k = '#f3cba4', L = [part(cyl(.2, .34, .86, 10), top, { p: [0, .62, 0] }), part(cyl(.255, .27, .09, 10), '#f3e7c8', { p: [0, .68, 0] }), part(sph(.31, 12, 9), k, { p: [0, 1.36, 0] }), part(sph(.335, 12, 8), hair, { p: [0, 1.42, -.05], s: [1, .92, .95] }), ...[-1, 1].flatMap(d => [part(sph(.04, 6, 5), '#1d1a16', { p: [d * .12, 1.34, .28], s: [1, 1.4, .5] }), part(box(.15, .12, .24), '#4b3526', { p: [d * .13, .08, .03] }), part(cyl(.06, .075, .42, 7), top, { p: [d * .27, .86, .14], r: [-1.05, 0, 0] }), part(sph(.075, 6, 5), k, { p: [d * .25, .76, .34] })])];
  if (hat) L.push(part(cone(.56, .28, 14), hat, { p: [0, 1.72, 0] })); g.add(solid(L, [0, 0, 0])); const map = solid([part(box(.52, .36, .03), '#fbf3dc', { p: [0, 0, 0] }), part(box(.2, .2, .035), '#7db352', { p: [-.1, 0, .002] }), part(box(.16, .1, .035), '#4f86b8', { p: [.13, .06, .002] })], [0, .86, .42]); map.rotation.x = -.6; g.add(map); g.map = map;
  const lamp = new THREE.Group(); lamp.add(solid([part(cyl(.02, .02, .9, 5), '#7d5a3d', { p: [0, .4, 0], r: [.5, 0, 0] })], [0, 0, 0])); const ball = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({ color: ['#ffcf6a', '#ffb35a', '#ff9a6a'][i % 3] })); ball.scale.y = 1.25; ball.position.set(0, .66, .26); lamp.add(ball); lamp.position.set(.3, .8, .3); lamp.visible = false; g.add(lamp); g.lamp = lamp; g.scale.setScalar(s); g.userData.s = s; return g;
}
// 手もとの筆と、手の跡
export const makeHand = () => { const m = mesh(card([[disc(0, 0, .17, 14), '#e0341f'], ...[-.13, -.045, .045, .13].map((x, i) => [[[x - .035, .1], [x + .035, .1], [x * 1.25 + .03, .36 - Math.abs(i - 1.5) * .04], [x * 1.25 - .03, .36 - Math.abs(i - 1.5) * .04]], '#e0341f']), [[[.13, .02], [.17, -.06], [.32, .1], [.27, .14]], '#e0341f']], 0), new THREE.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), false); m.rotation.x = -Math.PI / 2; const g = new THREE.Group(); g.add(m); return g; };
// 帯。落ちてくる墨の印と、広がる墨の輪
export const makeRingWave = () => { const m = new THREE.Mesh(new THREE.RingGeometry(.9, 1, 64, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#23273a', transparent: true, opacity: .88, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 2; return m; };
export const makeStroke = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: '#23273a', transparent: true, opacity: .86, depthWrite: false })); m.visible = false; m.renderOrder = 2; return m; };
// ---- 夏祭りの、かさねの町。提灯の列と、やぐら ----
export function makeMatsuri(height) {
  const g = new THREE.Group(), glow = c => new THREE.MeshBasicMaterial({ color: c }), balls = [[], [], []], poles = [], rope = [], y = (x, z) => height(x, z);
  for (let z = 54; z >= 18; z -= 7.2) { for (const s of [-1, 1]) poles.push(part(cyl(.06, .08, 4.4, 6), '#7d5a3d', { p: [s * 4.9, y(s * 4.9, z) + 2.1, z] })); for (let i = 0; i <= 8; i++) { const k = i / 8, x = -4.9 + 9.8 * k, h = y(0, z) + 4.2 - Math.sin(k * Math.PI) * .9; balls[i % 3].push([x, h - .28, z]); if (i) { const k0 = (i - 1) / 8, h0 = y(0, z) + 4.2 - Math.sin(k0 * Math.PI) * .9; rope.push(part(box(1.26, .03, .03), '#5b3a22', { p: [x - .61, (h + h0) / 2, z], r: [0, 0, Math.atan2(h - h0, 1.225)] })); } } }
  const bx = 5.4, bz = 14.2, by = y(bx, bz); rope.push(part(box(3.2, .24, 3.2), '#8a5a3c', { p: [bx, by + 2, bz] }), ...[-1, 1].flatMap(a => [-1, 1].map(b => part(cyl(.1, .12, 4.6, 7), '#7d5a3d', { p: [bx + a * 1.4, by + 2.2, bz + b * 1.4] }))), ...[0, 1, 2, 3].map(i => part(box(3.1, .5, .05), i % 2 ? '#c8321e' : '#fdfaf0', { p: [bx + Math.sin(i * 1.571) * 1.5, by + 1.6, bz + Math.cos(i * 1.571) * 1.5], r: [0, i * 1.571, 0] })), part(new THREE.CylinderGeometry(.4, 2.6, .9, 4, 1).rotateY(Math.PI / 4), '#5a6f86', { p: [bx, by + 4.8, bz] }), part(cyl(.5, .5, .8, 14), '#a3372a', { p: [bx, by + 2.7, bz], r: [1.57, 0, 0] }), part(cyl(.47, .47, .86, 14), '#f3e7c8', { p: [bx, by + 2.7, bz], r: [1.57, 0, 0] }));
  for (const s of [-1, 1]) for (const t of [-1, 1]) balls[0].push([bx + s * 1.6, by + 4.2, bz + t * 1.6]); g.add(solid([...poles, ...rope], [0, 0, 0])); const geo = new THREE.SphereGeometry(.2, 10, 8), M4 = new THREE.Matrix4(); balls.forEach((l, i) => { const m = new THREE.InstancedMesh(geo, glow(['#ffcf6a', '#ff9a5a', '#fff0c0'][i]), l.length); l.forEach((p, j) => m.setMatrixAt(j, M4.makeTranslation(...p).multiply(new THREE.Matrix4().makeScale(1, 1.25, 1)))); g.add(m); });
  const kites = [['#e8553a', -13, 20, 30], ['#4f86b8', 12, 23, 36], ['#e0a93c', -6, 26, 44], ['#7db352', 10, 19, 22], ['#f0a9ba', -12, 22, 14], ['#fdfaf0', 3, 27, 28]].map(([c, x, h, z]) => { const k = new THREE.Mesh(kiteGeo(c), lam); k.position.set(x, h, z); k.rotation.y = .3; g.add(k); return k; }); g.tick = t => kites.forEach((k, i) => { k.rotation.z = Math.sin(t * 1.2 + i * 1.7) * .25; k.position.y += Math.sin(t * .9 + i) * .004; }); return g;
}
