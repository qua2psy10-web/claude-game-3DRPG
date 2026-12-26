// 第五部 第二章の人物・敵・主・小物。二十代になったミオ、コマ、トビもここ
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { mk, solid, sph, cyl, box, cone, tor, PEOPLE, toon } from './models.js';
import { glowTex } from './models7.js';
const coreMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const coreOf = (g, r, y) => { const c = mk([part(new THREE.OctahedronGeometry(r), '#e8321c')], [0, y, 0], coreMat); c.visible = false; g.add(c); return c; };
Object.assign(PEOPLE, {
  mio2: { hair: '#6a3f2a', top: '#e08a4a', robe: '#3f6a66', belt: '#f3ead0', legs: '#4b5f7a', bun: 1, scale: 1, brow: .02, skin: '#eebf96', shoes: '#4b3526' },
  koma2: { hair: '#2f2620', top: '#4f8fb0', legs: '#5a4636', vest: '#f1eee4', band: '#d5301f', scale: 1.04, brow: .04, skin: '#e2b184' },
  tobi2: { hair: '#3a2c24', top: '#d8663a', legs: '#4c6478', apron: '#8a6a48', band: '#fbf4e2', scale: 1.07, skin: '#dca97c' },
});
// 五つの石に刻んだ印
export function makeKoku(rock = false) {
  const g = new THREE.Group(); g.add(solid([...(rock ? [] : [part(box(.62, .5, .62), '#a59d8f', { p: [0, .16, 0] }), part(box(.72, .16, .72), '#8f897d', { p: [0, .02, 0] })]), part(cyl(.16, .2, .1, 10), '#d8b24a', { p: [0, rock ? .05 : .45, 0] }), part(box(.34, .02, .05), '#d5301f', { p: [0, rock ? .11 : .515, 0] }), part(box(.05, .02, .34), '#d5301f', { p: [0, rock ? .11 : .515, 0] })], [0, 0, 0])); return g;
}
// 川原のゆらぎ。立てた薄い板に、のぼっていく波を描く
export function makeYuragi5(list) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 1 } },
    vertexShader: 'varying vec2 v; varying float s; void main(){ v=uv; vec4 c=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); s=c.x*1.7+c.z; vec3 r=normalize(cross(vec3(0.,1.,0.),cameraPosition-c.xyz)); float w=length(instanceMatrix[0].xyz), h=length(instanceMatrix[1].xyz); gl_Position=projectionMatrix*viewMatrix*vec4(c.xyz+r*position.x*w+vec3(0.,position.y*h,0.),1.); }',
    fragmentShader: 'varying vec2 v; varying float s; uniform float t,k; void main(){ float x=v.x+sin(v.y*9.-t*2.6+s)*.05; float a=sin(x*26.+sin(v.y*7.-t*3.+s)*1.6)*.5+.5; float e=smoothstep(0.,.28,v.x)*smoothstep(1.,.72,v.x)*smoothstep(0.,.12,v.y)*smoothstep(1.,.35,v.y); gl_FragColor=vec4(1.,.95,.82,a*a*e*.34*k); }' });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), mat, list.length), M = new THREE.Matrix4(); list.forEach(([x, y, z, w, h], i) => m.setMatrixAt(i, M.makeScale(w, h, 1).setPosition(x, y, z))); m.frustumCulled = false; m.renderOrder = 3; return m;
}
export function makeTakibi() {
  const g = new THREE.Group(); g.add(solid([...[...Array(9)].map((_, i) => part(new THREE.DodecahedronGeometry(.17), i % 2 ? '#8f897d' : '#77716c', { p: [Math.cos(i * .7) * .55, .08, Math.sin(i * .7) * .55] })), ...[0, 1, 2].map(i => part(cyl(.06, .07, .85, 6), '#5b3f2a', { p: [0, .16, 0], r: [1.35, i * 2.1, 0] }))], [0, 0, 0]));
  const fl = new THREE.Group(); [['#ff8a2a', .3, .8, 0, 0], ['#ffc24a', .2, .6, .1, .06], ['#fff0a8', .11, .4, -.05, .04]].forEach(([c, r, h, x, z]) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7).translate(x, h / 2 + .12, z), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .92, fog: false })); fl.add(m); }); g.add(fl);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffa64a', transparent: true, opacity: .34, depthWrite: false, fog: false })); halo.position.y = .5; halo.scale.setScalar(3.4); g.add(halo); g.flame = fl; g.halo = halo; return g;
}
// ---- 敵 ----
// ニゲミズ: 近づくと逃げる、水たまりの影。立ちどまると、寄ってくる
export function makeNige() {
  const g = new THREE.Group(), body = new THREE.Group(), pud = new THREE.Mesh(new THREE.CircleGeometry(.95, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fd0e6', transparent: true, opacity: .78, depthWrite: false })), rim = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .85, depthWrite: false })); pud.position.y = .06; rim.position.y = .08; pud.renderOrder = 2; rim.renderOrder = 3;
  body.add(mk([part(sph(.44, 14, 10), '#7cc4de', { p: [0, .3, 0], s: [1.1, .8, 1.1] }), part(sph(.26, 12, 8), '#a8dcec', { p: [0, .66, 0] }), part(cone(.13, .34, 8), '#d8f2f8', { p: [0, .98, 0] }), ...[-1, 1].flatMap(s => [part(sph(.1, 10, 8), '#ffffff', { p: [s * .17, .42, .36] }), part(sph(.052, 8, 6), '#1d1a16', { p: [s * .17, .41, .445] })]), part(sph(.07, 8, 6), '#2f6f90', { p: [0, .24, .46], s: [1.5, .7, .5] })])); g.add(pud, rim, body); return { group: g, body, pud, core: coreOf(g, .16, 1.5), r: .55 };
}
// ヤケイシ: 焼けた川原の石。熱いあいだは打てない。水に入ると冷える
export function makeYake() {
  const g = new THREE.Group(), body = new THREE.Group(), hot = new THREE.MeshBasicMaterial({ color: '#ff6a2a', transparent: true, opacity: .75 }); body.add(mk([part(new THREE.DodecahedronGeometry(.56), '#6b625d', { p: [0, .56, 0], s: [1.1, .98, 1] }), part(new THREE.DodecahedronGeometry(.2), '#847a73', { p: [.36, .98, -.1] }), ...[-1, 1].flatMap(s => [part(sph(.11, 10, 8), '#fff2cf', { p: [s * .2, .66, .46] }), part(sph(.055, 8, 6), '#1d1a16', { p: [s * .19, .65, .555] }), part(box(.24, .06, .06), '#4b423d', { p: [s * .2, .82, .5], r: [0, 0, s * -.35] })]), part(box(.26, .05, .06), '#2a1d18', { p: [0, .4, .52] })]));
  const crack = new THREE.Mesh(merge([[.3, .5, .42, .7], [-.34, .4, .38, -.5], [.52, .7, .05, .2], [-.5, .66, .1, 1.1], [0, 1.08, .1, .4], [.1, .9, -.4, .9]].map(([x, y, z, a]) => part(box(.07, .34, .07), '#fff', { p: [x, y, z], r: [a * .4, 0, a] }))), hot); crack.scale.setScalar(1.04); body.add(crack); g.add(body); return { group: g, body, crack, hot, core: coreOf(g, .16, 1.65), r: .58 };
}
// カゲロウ: ゆらぎの主。陽炎と、羽のある虫の蜉蝣
export function makeKagerou() {
  const g = new THREE.Group(), body = new THREE.Group(), seg = [], S = (l, y, z) => { const p = new THREE.Group(); p.position.set(0, y, z); p.add(mk(l)); p.base = p.position.clone(); body.add(p); seg.push(p); return p; };
  const head = S([part(sph(.44, 16, 12), '#e9b85a', { s: [1.05, .9, .95] }), ...[-1, 1].flatMap(s => [part(sph(.3, 14, 10), '#7a2f4f', { p: [s * .33, .13, .16], s: [.9, 1, .95] }), part(sph(.09, 8, 6), '#ffe9c0', { p: [s * .37, .24, .39] }), part(cyl(.015, .03, .75, 5), '#5b3f2a', { p: [s * .2, .55, .26], r: [.6, 0, s * -.4] })]), part(tor(.13, .035, 3.14), '#7a3b2a', { p: [0, -.18, .39], r: [.25, 0, Math.PI] })], 2.6, 1.05);
  S([part(sph(.62, 16, 12), '#d99a3f', { s: [.92, .95, 1.25] }), part(sph(.4, 12, 8), '#f1cf85', { p: [0, -.3, .1], s: [.9, .6, 1.5] })], 2.65, .1); for (let i = 0; i < 6; i++) S([part(cyl(.36 - i * .042, .32 - i * .042, .5, 12), i % 2 ? '#f3dba0' : '#c9813a', { r: [1.57 + i * .13, 0, 0] }), part(tor(.34 - i * .042, .035), '#8a4a2a', { r: [i * .13, 0, 0] })], 2.66 + i * i * .062, -.75 - i * .42);
  S([-1, 0, 1].map(s => part(cyl(.012, .035, 3, 5), '#7a4a2a', { p: [s * .55, .85, -1.1], r: [-.95, 0, s * -.36] })), 4.3, -3.1);
  const legs = [-1, 1].flatMap(s => [0, 1, 2].map(i => part(cyl(.035, .05, 1.5, 6), '#8a4a2a', { p: [s * (.6 + i * .12), 1.85, .7 - i * .5], r: [(i - 1) * -.35, 0, s * .45] }))); body.add(mk(legs));
  const wing = (s, k, w, h) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(w * .1, h * .5, w * .35, h * .95, w * .8, h); sh.bezierCurveTo(w * 1.25, h * .85, w * .95, h * .2, 0, 0); const p = new THREE.Group(), q = new THREE.Mesh(new THREE.ShapeGeometry(sh, 14), new THREE.MeshBasicMaterial({ color: k ? '#ffd9a0' : '#fff1cd', transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false })), pts = []; for (let i = 0; i <= 7; i++) { const a = i / 7; pts.push(0, 0, 0, w * (.25 + a * .78), h * (.98 - a * .42), 0); } for (const r of [.4, .65, .85]) for (let i = 0; i < 7; i++) for (const j of [i, i + 1]) { const a = j / 7; pts.push(w * (.25 + a * .78) * r, h * (.98 - a * .42) * r, 0); }
    const o = sh.getPoints(18); for (let i = 1; i < o.length; i++) pts.push(o[i - 1].x, o[i - 1].y, 0, o[i].x, o[i].y, 0); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#b5653a' })); q.renderOrder = 2; l.renderOrder = 3; p.add(q, l); p.scale.x = s; p.position.set(s * .3, 3, k ? -.35 : .1); p.side = s; p.k = k; body.add(p); return p; };
  const wings = [-1, 1].flatMap(s => [wing(s, 0, 2.9, 3.4), wing(s, 1, 1.7, 1.5)]); g.add(body); const core = coreOf(body, .42, 4.1); return { group: g, body, seg, head, wings, core, r: 1.3 };
}
// 風の帯(カゲロウの羽から)と、ふき上がる熱
export const makeKaze = () => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#fff0c8', transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }); for (let i = 0; i < 3; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(1.35 - i * .3, .07, 5, 18, 3.14).rotateX(-.5), m); a.position.z = -i * .55; g.add(a); } g.visible = false; return g; };
export const makeNetsu = () => { const g = new THREE.Group(), r = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false })), c = new THREE.Mesh(new THREE.CylinderGeometry(.8, 1, 1, 20, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#ffb35a', transparent: true, opacity: .6, side: THREE.DoubleSide, depthWrite: false })); r.position.y = .14; r.renderOrder = c.renderOrder = 4; g.add(r, c); g.ring = r; g.col = c; g.visible = false; return g; };
// はさむ線のまん中の輪
export const makeNaka = () => { const m = new THREE.Mesh(new THREE.RingGeometry(.78, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d5301f', transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false, depthTest: false })), f = new THREE.Mesh(new THREE.CircleGeometry(.78, 32, 0, 6.2832).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, opacity: .75, depthWrite: false, depthTest: false })); m.renderOrder = 6; f.renderOrder = 5; const g = new THREE.Group(); g.add(m, f); g.ring = m; g.fill = f; g.visible = false; return g; };
export const makeNagare = () => solid([part(box(1.6, .1, .5), '#8a6a48', { p: [0, .42, 0] }), ...[-.6, .6].map(x => part(cyl(.13, .15, .42, 8), '#6b4a31', { p: [x, .2, 0] }))], [0, 0, 0]);   // たき火の腰かけ
