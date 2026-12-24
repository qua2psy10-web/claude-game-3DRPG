// 外伝の人物と小物
import * as THREE from '../vendor/three.module.min.js';
import { part } from './geo.js';
import { solid, box, mk, PEOPLE } from './models.js';
const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
Object.assign(PEOPLE, {
  nagi: { hair: '#5a4636', top: '#4f7a8a', legs: '#4a4038', band: '#e8e2d0', belt: '#d8b24a' },
  nagi2: { hair: '#cfc9bd', top: '#4a6470', robe: '#40565f', belt: '#d8b24a', legs: '#3c444a', old: 1, stoop: 1, scale: .98 },
  tome2: { hair: '#6f6470', top: '#77618a', robe: '#66517a', belt: '#d8b24a', legs: '#54456a', bun: 1, scale: .94 },
  genk: { hair: '#3a2a20', top: '#c9a872', legs: '#4a4038', band: '#f3efe4', skin: '#dea87c', scale: .68, brow: .15 },
  gaku: { hair: '#2f3e63', top: '#8a4f6a', robe: '#9d5f7a', belt: '#f0c35a', legs: '#4a3346', long: 1, hat: '#e3c987', scale: 1 },
  kusu: { hair: '#4a3f36', top: '#5f7a52', legs: '#4a4a3c', apron: '#d9cfb4', pack: 1, scale: 1.02 },
  iwa: { hair: '#8f8a82', top: '#4e4843', robe: '#3f3a36', belt: '#8a6a48', legs: '#332f2c', old: 1, stoop: 1, band: '#6b6259', scale: .96 },
  vill: { hair: '#4a3b30', top: '#8a7452', legs: '#4f463a', hat: '#d9bf84' },
  vill2: { hair: '#5e5048', top: '#6a7f8a', robe: '#5a6e78', belt: '#c9b27a', legs: '#4a4a4a', bun: 1, scale: .95 },
});
export function makeLantern() {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffdf9a' })), mk([part(cyl(.11, .11, .05), '#3a2a1c', { p: [0, .17, 0] }), part(cyl(.11, .11, .05), '#3a2a1c', { p: [0, -.17, 0] }), part(cyl(.015, .015, .3), '#3a2a1c', { p: [0, .32, 0] })])); return g;
}
// 流される前の木の橋。二番橋の欄干には背くらべの線がある
export function makeOldBridge(E, n) {
  const g = new THREE.Group(), L = E + .4, Y = u => .52 + .5 * (1 - u * u), P = [], tone = ['#8a6a48', '#a27c54', '#75583b'];
  for (let i = 0; i < 26; i++) { const u = (i + .5) / 13 - 1; P.push(part(box(2 * L / 26 * .9, .14, 2.9), tone[i % 3], { p: [u * L, Y(u) - .08, 0], r: [0, 0, -u / L] })); }
  for (const s of [-1, 1]) { P.push(part(box(2 * L, .4, .3), '#6b4f35', { p: [0, .5, s * 1.1] })); for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; P.push(part(box(.16, 1.0, .16), '#75583b', { p: [u * L, Y(u) + .42, s * 1.42] })); if (i < 6) { const v = u + 1 / 3; P.push(part(box(L / 3 + .05, .11, .11), '#a27c54', { p: [(u + 1 / 6) * L, (Y(u) + Y(v)) / 2 + .78, s * 1.42], r: [0, 0, Math.atan2(Y(v) - Y(u), L / 3)] })); } } }
  for (const x of [-L * .35, L * .35]) for (const s of [-1, 1]) P.push(part(cyl(.17, .2, 4), '#5e4632', { p: [x, -1.6, s * 1.0], r: [s * .06, 0, 0] }));
  if (n === 2) for (const y of [.1, .24, .4, .52]) P.push(part(box(.2, .025, .02), '#f0e2c0', { p: [L, Y(1) + y, 1.32] }));
  g.add(solid(P, [0, 0, 0])); return g;
}
export function makeCart() { return solid([part(box(2.2, .14, 1.2), '#8a6a48', { p: [0, .75, 0], r: [.9, 0, 0] }), ...[-1, 1].map(s => part(new THREE.TorusGeometry(.5, .07, 6, 14), '#5e4632', { p: [s * .7, .55, .55], r: [.9, 0, 0] })), ...[0, 1, 2].map(i => part(box(.5, .4, .4), ['#c9a872', '#b98f5a', '#d9c49a'][i], { p: [-.8 + i * .75, .2, -.9 + i % 2 * .3], r: [0, i, 0] }))], [0, 0, 0]); }
// 燃える小屋の炎
export function makeFire() {
  const g = new THREE.Group(), geo = new THREE.ConeGeometry(.8, 2.6, 7).translate(0, 1.3, 0), mats = ['#ff7d28', '#ffb23c', '#ffe594'].map(c => new THREE.MeshBasicMaterial({ color: c, fog: false })), fl = [];
  for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(geo, mats[i % 3]), a = i * 2.4, r = [1.5, 2.0, 2.35][i % 3]; m.position.set(Math.cos(a) * r, .3 + i % 4 * .75, Math.sin(a) * r * .8); m.userData.s = 1.35 - i % 3 * .28; fl.push(m); g.add(m); }
  const n = 40, sp = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.1), new THREE.MeshBasicMaterial({ color: '#ffc45e', fog: false }), n), M = new THREE.Matrix4(); sp.frustumCulled = false; g.add(sp);
  g.tick = t => { fl.forEach((m, i) => { m.scale.set(m.userData.s * (1 + Math.sin(t * 7 + i) * .12), m.userData.s * (1 + Math.sin(t * 9 + i * 1.7) * .28), m.userData.s); m.rotation.z = Math.sin(t * 5 + i) * .12; }); for (let i = 0; i < n; i++) { const k = (t * .35 + i * .618) % 1; sp.setMatrixAt(i, M.makeTranslation(Math.sin(i * 7 + t) * (1 + k * 2.4), 2 + k * 9, Math.cos(i * 5 + t * .8) * (1 + k * 2))); } sp.instanceMatrix.needsUpdate = true; };
  return g;
}
// 雨。見ている場所のまわりだけに降らせる
export function makeRain(n = 620) {
  const p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * 30, y = Math.random() * 16, z = Math.random() * 30; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const u = { t: { value: 0 }, c: { value: new THREE.Vector3() } }, m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: 'attribute float e; uniform float t; uniform vec3 c; varying float a; void main(){ vec3 q=position; q.xz=c.xz+mod(q.xz-c.xz,30.)-15.; q.y=c.y-3.+mod(q.y-t*21.,16.); q+=e*vec3(.05,.62,.02); a=1.-smoothstep(8.,15.,distance(q.xz,c.xz)); gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }',
    fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(.72,.8,.9,a*.34); }' })); m.frustumCulled = false; m.renderOrder = 5; m.tick = (t, c) => { u.t.value = t; u.c.value.copy(c); }; return m;
}
