// 外伝の土地。大水の夜の川沿いの道(前半 night1、後半 night2)
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';
import { AREAS, colliders, fbm, smooth, lerp, rng, noise, makeGround, plant, flora, house, paperize, height } from './world.js';

const K = .075, WIDE = 2.7, DECK = 1.25, E = 6.4;       // 川の曲がり、道の半幅、橋の半幅、橋の半分の長さ
export const LOW = -1.7, HIGH = 2.1;                    // ふだんの水面と、大水の水面
const line = (pts, tag) => pts.slice(1).map((b, i) => ({ a: pts[i], b, w: WIDE, tag }));
const span = (x, n) => ({ a: [x + E, 0], b: [x - E, 0], w: DECK, bridge: n });
const B0 = Math.PI / K;                                 // 41.9: 川を渡る場所の間隔
export const NIGHT = {
  night1: {
    rz: x => 22 * Math.sin(K * x), dz: x => 22 * K * Math.cos(K * x), bridges: [[B0, 2], [0, 3], [-B0, 4]],
    segs: [...line([[56, 7], [52, 1], [B0 + E, 0]]), span(B0, 2), ...line([[B0 - E, 0], [33, -14], [23, -20], [26, -35], [13, -45], [2, -35], [10, -22], [8, -9], [E, 0]]), ...line([[B0 - E, 0], [25, 5], [15, 7], [E, 0]], 'mud'), span(0, 3),
      ...line([[-E, 0], [-7, 15], [-3, 29], [-14, 41], [-28, 37], [-23, 24], [-35, 15], [-B0 + E, 0]]), ...line([[-E, 0], [-16, -3], [-27, -2], [-B0 + E, 0]], 'logs'), span(-B0, 4), ...line([[-B0 - E, 0], [-56, -5]])],
    mud: [[27, 3.6, 3.4], [20.5, 6.2, 4], [14, 5.6, 3.4]], logs: [[-12, -3.4, 1.2, 1.5], [-17, -1.2, 1.7, 1.4], [-22.5, -4.4, 1.3, 1.6], [-28, -.2, 1.5, 1.5], [22.6, -26, .2, 1.1], [-9.5, 35, .8, 1.2]],
    help: { gen: [9.2, -46.6], gaku: [-30.4, 39.4] }, town: false,
  },
  night2: {
    rz: x => -22 * Math.sin(K * x), dz: x => -22 * K * Math.cos(K * x), bridges: [[0, 5], [-B0, 6]],
    segs: [...line([[37, 56], [25, 50], [12, 55], [2, 45], [13, 35], [29, 38], [33, 25], [21, 17], [10, 13], [E, 0]]), ...line([[2, 45], [-1, 31], [3, 18], [E, 0]], 'mud'), span(0, 5),
      ...line([[-E, 0], [-9, -15], [-22, -19], [-19, -33], [-33, -40], [-45, -31], [-36, -17], [-B0 + E, 0]]), ...line([[-E, 0], [-17, 4], [-27, 2], [-B0 + E, 0]], 'logs'), span(-B0, 6), ...line([[-33, -40], [-25, -54]], 'hill')],
    mud: [[.2, 38, 3.2], [-.6, 30.5, 3.6], [1.6, 22.5, 3.4]], logs: [[-12, .6, 1.8, 1.5], [-16.5, 5.2, 1.4, 1.5], [-22.5, 1.6, 1.6, 1.5], [-28, 3.8, 1.2, 1.4], [27, 20, .5, 1.2], [-39.6, -35.6, .9, 1.2]],
    help: { kusu: [35.6, 27.4], iwa: [-47.4, -32.6] }, town: true, hut: [-24, -57],
  },
};
export const HOUSES = [[-54, 2, 0], [-61, -4, 1], [-66, 5, 2], [-55, 12, 1], [-62, 14, 0], [-70, 13, 1], [-57, 22, 2], [-65, 24, 0], [-72, 25, 2], [-58, 33, 1], [-67, 35, 2]];
const near = (s, x, z) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], t = Math.min(1, Math.max(0, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz))), px = s.a[0] + dx * t, pz = s.a[1] + dz * t; return [Math.hypot(x - px, z - pz) - s.w, px, pz]; };
const C = n => new THREE.Color(n), COL = { g: C('#5f8248'), g2: C('#7a9a52'), dirt: C('#b99b74'), mud: C('#4d3b2a'), rock: C('#7c7468'), bed: C('#5b5a4c') };

function register(name) {
  const D = NIGHT[name], live = () => D.segs.filter(s => !s.gone);
  const river = (x, z) => Math.abs(z - D.rz(x)) / Math.sqrt(1 + D.dz(x) ** 2);
  const gap = (x, z, l = D.segs) => { let m = 99; for (const s of l) { if (s.bridge) continue; const g = near(s, x, z)[0]; if (g < m) m = g; } return m; };
  const inTown = (x, z) => D.town && x < -47 && z > D.rz(x) + 5;
  const deck = (x, z) => { for (const s of D.segs) if (s.bridge && !s.gone) { const c = (s.a[0] + s.b[0]) / 2, u = (x - c) / (E + .4); if (Math.abs(u) <= 1 && Math.abs(z) < DECK + .25) return .52 + .5 * (1 - u * u); } return null; };
  Object.assign(D, { river, deck, half: E, muddy: (x, z) => D.mud.some(m => Math.hypot(x - m[0], z - m[1]) < m[2]),
    drop(n) { const s = D.segs.find(s => s.bridge === n); s.gone = true; }, restore(list) { D.segs.forEach(s => { if (s.bridge) s.gone = list.includes(s.bridge); }); } });
  // 道の外へは出られない。いちばん近い道の縁に戻す
  const clamp = (x, z) => { let best = null; for (const s of live()) { const n = near(s, x, z); if (n[0] <= 0) return [x, z]; if (!best || n[0] < best[0]) best = [...n, s.w]; } const d = best[0] + best[3]; return [best[1] + (x - best[1]) / d * best[3], best[2] + (z - best[2]) / d * best[3]]; };
  AREAS[name] = {
    night: true, clamp, deck, wet: (x, z) => river(x, z) < 4.8,
    height(x, z) {
      const r = river(x, z), g = gap(x, z); let h = fbm(x * .09 + 3, z * .09 + 8) * 1.1 + .3;
      h = lerp(h, .5, smooth(4, 1, Math.min(...D.bridges.map(b => Math.hypot(Math.abs(x - b[0]) - E - 1, z)))));
      if (inTown(x, z)) h = lerp(h, .45, .9); else h += smooth(.3, 6, g) * smooth(6, 12, r) * (2.4 + fbm(x * .05, z * .05) * 5);
      if (D.hut) h += 9 * Math.exp(-(Math.max(0, Math.hypot(x - D.hut[0], z - D.hut[1]) - 4) ** 2) / 90);
      return lerp(-3.1 + noise(x * .4, z * .4), h, smooth(4, 5.7, r));
    },
    color(x, z, out) {
      out.copy(COL.g).lerp(COL.g2, fbm(x * .15, z * .15)); const s = Math.hypot(height(x + .5, z) - height(x - .5, z), height(x, z + .5) - height(x, z - .5)); out.lerp(COL.rock, smooth(.9, 1.5, s));
      out.lerp(COL.dirt, 1 - smooth(-1.2, -.1, gap(x, z) + (noise(x, z) - .5) * .7)); if (D.muddy(x, z) && gap(x, z) < .4) out.lerp(COL.mud, .85); if (river(x, z) < 5.6) out.lerp(COL.bed, .8); return out;
    },
    build(scene) {
      makeGround(scene); const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true })), R = rng(name === 'night1' ? 72 : 73), sp = { conifer: [], round: [], tuft: [], rock: [] };
      for (let i = 0; i < 5200; i++) { const x = (R() - .5) * 150, z = (R() - .5) * 150, g = gap(x, z), r = river(x, z); if (r < 6.2 || g < .5 || inTown(x, z) || (D.hut && Math.hypot(x - D.hut[0], z - D.hut[1]) < 8)) continue; if (g > 1.3 && sp.conifer.length + sp.round.length < 330 && [...sp.conifer, ...sp.round].every(o => Math.hypot(o.x - x, o.z - z) > 3)) sp[R() < .7 ? 'conifer' : 'round'].push({ x, z, s: .75 + R() * .5, y: R() * 6 }); else if (R() < .35) sp[R() < .05 ? 'rock' : 'tuft'].push({ x, z, s: .7 + R() * .8, y: R() * 6 }); }
      plant(scene, { conifer: flora.conifer(), round: flora.round('#5f8a3f', '#6f9a4a', '#557c38'), tuft: flora.tuft(), rock: flora.rock() }, sp, mat, ['tuft', 'rock', 'conifer', 'round']);
      const add = (g, x, z, y = height(x, z)) => { const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
      for (const [x, z, a, l] of D.logs) { const m = add(merge([part(new THREE.CylinderGeometry(.34, .42, l * 2, 8), '#6d4d33', { r: [Math.PI / 2, 0, 0] }), part(new THREE.CylinderGeometry(.33, .33, .05, 8), '#c39a68', { p: [0, 0, l], r: [Math.PI / 2, 0, 0] }), part(new THREE.CylinderGeometry(.08, .12, .9, 5), '#6d4d33', { p: [.1, .5, -l * .3], r: [.3, 0, .4] })], true), x, z, height(x, z) + .32); m.rotation.y = a; for (let i = -2; i <= 2; i++) colliders.push({ x: x + Math.sin(a) * l * i * .42, z: z + Math.cos(a) * l * i * .42, r: .42 }); }
      // 川。大水の先端(front)より上流だけ水面が上がる
      const wg = new THREE.PlaneGeometry(172, 172, 130, 1).rotateX(-Math.PI / 2), water = new THREE.Mesh(wg, paperize(new THREE.MeshLambertMaterial({ color: '#6f7c74', emissive: '#0b1113' }), false, true)); water.frustumCulled = false; scene.add(water);
      const N = 150, foam = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: '#e6efec', emissive: '#2c3a42', transparent: true, opacity: .8 }), N), wood = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, .35, .35), new THREE.MeshLambertMaterial({ color: '#6d4d33' }), 9); foam.frustumCulled = wood.frustumCulled = false; scene.add(foam, wood);
      const homes = [], lamps = []; if (D.town) { const gs = [house('#e0d6c2', '#7a5b45', 4.4), house('#d8ccb4', '#5a6470', 4), house('#e6dcc8', '#6b5a48', 4.8)]; HOUSES.forEach(([x, z, k], i) => { const m = add(gs[k], x, z); m.rotation.y = Math.PI + (i % 3 - 1) * .25; homes.push(m); const l = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, .2), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false })); l.position.set(-.1, 1.3, 1.95); l.visible = false; m.add(l); lamps.push(l); }); }
      const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Euler(), flood = { front: 95, high: HIGH }, place = { flood, homes, lamps, water };
      let hut = null; if (D.hut) { const [x, z] = D.hut; hut = add(house('#8d7355', '#4e4238', 4.2), x, z); hut.rotation.y = .3; colliders.push({ x, z, r: 2.7 }); add(merge([0, 1, 2, 3, 4].map(i => part(new THREE.CylinderGeometry(.3, .3, 1.3, 7), i % 2 ? '#2b2926' : '#3a3733', { p: [i % 3 * .62, .3 + Math.floor(i / 3) * .52, 0], r: [Math.PI / 2, 0, 0] })), true), x + 3.4, z + 1.4); place.hut = hut; }
      const level = x => { const k = smooth(0, 9, x - flood.front); return LOW + (flood.high - LOW) * k + Math.exp(-((x - flood.front - 7) ** 2) / 14) * .9 * smooth(-1, 2, flood.high); }; place.level = level;
      place.update = t => {
        const p = wg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, level(p.getX(i))); p.needsUpdate = true;
        for (let i = 0; i < N; i++) { const s = i / (N - 1) * 2 - 1, x = flood.front + 4 + Math.sin(i * 7.3 + t * 3.4) * 1.6 + Math.sin(i * 12.9) * 2.6, z = D.rz(x) + s * 19, k = 1 - Math.abs(s) * .5, on = flood.front < 84 && flood.front > -84; foam.setMatrixAt(i, M.compose(V.set(x, level(x) - .2 + Math.abs(Math.sin(t * 6 + i * 2.1)) * .5 * k, z), Q.setFromEuler(U.set(0, Math.sin(i * 3.1) * .5, 0)), on ? S.set(.2 + (i % 7) * .085, .12 + k * .12, .55 + (i % 5) * .28) : S.setScalar(0))); }
        foam.instanceMatrix.needsUpdate = true; for (let i = 0; i < 9; i++) { const x = flood.front + 7 + (i * 5.1 % 13), z = D.rz(x) + Math.sin(i * 2.4) * 6; wood.setMatrixAt(i, M.compose(V.set(x, level(x) + .1 + Math.sin(t * 3 + i) * .15, z), Q.setFromEuler(U.set(Math.sin(t * 2 + i) * .2, i * 1.3 + t * .4, .1)), S.setScalar(1))); } wood.instanceMatrix.needsUpdate = true;
      };
      return place;
    },
  };
}
register('night1'); register('night2');
