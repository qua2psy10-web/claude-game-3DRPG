// 第七部 第二章でまわる土地。前の部の地形をそのまま使い、人と物だけを入れかえる(前の土地の進行とは、まざらない)
import * as THREE from '../vendor/three.module.min.js';
import * as M from './models.js';
import { AREAS, colliders, pickups, zc } from './world.js';
import { SATO, rawHeight, mudDepth, westOut } from './sato.js';
import { kumi3, nakaOuter } from './mannaka.js';
import { townDeck } from './town.js';
import { walkAt } from './shiome.js';
import { BX, DECK, tide, LOWT } from './port.js';
import { TEN7, KURA, kuraOuter } from './kura.js';
import './upper.js'; import './kasane.js';
const H = Math.hypot, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const seg = (x, z, l) => { let m = 99; for (let i = 1; i < l.length; i++) { const [ax, az] = l[i - 1], dx = l[i][0] - ax, dz = l[i][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, H(x - ax - dx * t, z - az - dz * t)); } return m; };
const BZ = -10, HF = 12.4;   // 谷の橋の、まん中と半分の長さ

// 順にまわる土地。b: うしろの点、s: 三脚をすえる点、f: 前の点。start: 着いた所。michi: 歩ける道 [点の列, 半幅]
export const TOCHI = {
  tani: { area: 'a_tani', name: '谷', iro: '#e8a23c', start: [1.4, 38, Math.PI], b: { x: 1.2, z: 29.6 }, s: { x: -3.6, z: 7.4 }, f: { x: 1, z: -31 }, michi: [[[[0, 42], [0, -40]], 6.4], [[[-3, 7.6], [3, 7.6]], 5]] },
  sato: { area: 'a_sato', name: '名なしの里', iro: '#7fae48', start: [-50.4, -16.4, 2.6], b: { x: -52.2, z: -22.6 }, s: { x: -42, z: -18 }, f: { x: -8, z: -30 }, michi: [[SATO.way.map(p => [...p]), 3.1], [[[-21, -28.6], [-8, -30]], 3.4]] },
  ana: { area: 'a_ana', name: '峠の穴', iro: '#ffb566', start: [0, 39, Math.PI], b: { x: .5, z: 23.6 }, s: { x: 0, z: 0 }, f: { x: -.5, z: -23.6 }, michi: [] },
  kasane: { area: 'a_kasane', name: 'かさね', iro: '#d5679a', start: [12.6, -8, .4], b: { x: 8.4, z: 1.2 }, s: { x: .4, z: 13.4 }, f: { x: .6, z: 46 }, michi: [[[[0, 52], [0, 12]], 4.6], [[[2, 9], [7, 3], [10, -3], [14, -11]], 4]] },
  umi: { area: 'a_umi', name: '海の町', iro: '#2f8fb0', start: [-24, 29.4, 1.2], b: { x: -22, z: 17.6 }, s: { x: BX, z: 20.6 }, f: { x: BX, z: -44.4 }, michi: [[[[-30, 26], [-20, 30], [-6, 31], [5, 29], [BX, 25], [BX, 21]], 3.4], [[[-24, 29], [-22, 17.8]], 2.6], [[[BX, 21], [BX, -43]], 1.35], [[[BX, -42], [BX, -46.4]], 3]] },
  sen: { area: 'a_sen', name: '千杭', iro: '#b59a6a', start: [40, 24, -1.57], b: { x: 22, z: 23.4 }, s: { x: 22, z: -12 }, f: { x: -30.4, z: -12 }, michi: [[[[39.4, 24], [22, 24]], 4.4], [[[22, 24], [22, -12]], 2.9], [[[22, -12], [-32, -12]], 4], [[[8, -12], [8, -30]], 4]], hiroba: { x: 8, z: -30, r: 12 } },
  kura: { area: 'a_kura', name: '先生の町', iro: '#e8321c', start: [15.4, 23.2, -1.9], b: { x: 22.4, z: 14.6 }, s: { x: 12, z: 22 }, f: { x: 0, z: 46 }, michi: [] },
};
export const JUN = ['tani', 'sato', 'ana', 'kasane', 'umi', 'sen', 'kura'], AREA8 = JUN.map(k => TOCHI[k].area), keyOf = a => JUN.find(k => TOCHI[k].area === a);
for (const k of JUN) for (const c of ['b', 's', 'f']) TOCHI[k][c].name = TOCHI[k].name;
const HR = TOCHI.sen.hiroba;

// ---- 土地をうつす。前の部が持っている物の控えは、作ったあとで元にもどす ----
const utsusu = (from, more = {}) => ({ ...AREAS[from], blue: false, ink: false, still: true, ...more });
AREAS.a_tani = utsusu('valley', { build(g) { const n = pickups.length, r = AREAS.valley.build(g); pickups.length = n; return r; } });
// 見通しの線にかかる木は、はらってある
const miru = (x, z) => { const { b, s, f } = TOCHI.sato; return seg(x, z, [[b.x, b.z], [s.x, s.z], [f.x, f.z]]) < 1.5 && H(x - s.x, z - s.z) > .5; };
// 里は、山がくずれたあとの姿。土の下になった家や田の道具は、出さない
AREAS.a_sato = utsusu('sato', { height: (x, z) => rawHeight(x, z) + mudDepth(x, z), wet: () => false, build(g) {
  const keep = { houses: SATO.houses.slice(), giants: SATO.giants.slice(), water: SATO.water, fall: SATO.fall }, r = AREAS.sato.build(g), hide = (x, z) => mudDepth(x, z) > .5 || miru(x, z);
  for (const m of g.children) if (m.isInstancedMesh) { const a = new THREE.Matrix4(), v = new THREE.Vector3(); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, a); v.setFromMatrixPosition(a); if (hide(v.x, v.z)) { a.makeScale(0, 0, 0).setPosition(v.x, v.y - 20, v.z); m.setMatrixAt(i, a); } } m.instanceMatrix.needsUpdate = true; } else if (m.isMesh && (m.position.x || m.position.z) && hide(m.position.x, m.position.z)) m.visible = false;
  for (let i = colliders.length - 1; i >= 0; i--) if (hide(colliders[i].x, colliders[i].z)) colliders.splice(i, 1);
  SATO.houses.length = 0; SATO.houses.push(...keep.houses); SATO.giants.length = 0; SATO.giants.push(...keep.giants); SATO.water = keep.water; SATO.fall = keep.fall; return r;
} });
// 穴は、つながったあと。壁も、くずれた土もない
AREAS.a_ana = utsusu('mannaka', { build(g) { const old = { ...kumi3 }, r = AREAS.mannaka.build(g); for (const k in kumi3) { kumi3[k].oku.visible = kumi3[k].man.visible = kumi3[k].hw.visible = true; } Object.assign(kumi3, old); return r; } });
AREAS.a_kasane = utsusu('kasane'); AREAS.a_umi = utsusu('shiome'); AREAS.a_sen = utsusu('town'); AREAS.a_kura = utsusu('kura');

// ---- 歩ける範囲と、床 ----
export const jotai = { hashi: null };   // 谷の橋の形。橋を外した谷では null
export function soto(k, x, z) {
  if (k === 'ana') return Math.max(nakaOuterA(x, z), Math.abs(z) - 41); if (k === 'kura') return Math.max(kuraOuter(x, z), -2 - z * 1.0 - (x > -20 ? 0 : 9));
  let m = 99; for (const [l, w] of TOCHI[k].michi) m = Math.min(m, seg(x, z, l) - w); if (k === 'sen') m = Math.min(m, H(x - HR.x, z - HR.z) - HR.r); if (k === 'sato') m = Math.min(m, H(x - SATO.ridge.x, z - SATO.ridge.z) - SATO.ridge.r); if (k === 'tani') { const d = Math.abs(z - zc(x)); if (d < HF + .4) m = Math.max(m, jotai.hashi ? Math.abs(x) - 1.35 : HF + .4 - d); }
  return m;
}
const nakaOuterA = (x, z) => { const s = Math.abs(z), r = nakaOuter(x, s < 9 ? Math.sign(z || 1) * 9 : z); return s < 9 ? Math.abs(x) - (s > 2.4 ? 2.6 : 1.9) : r; };
export function yuka8(k, x, z, e) {   // 地面でない床の高さ。なければ null
  if (k === 'tani' && jotai.hashi && Math.abs(x) < 1.9 && Math.abs(z - BZ) <= HF + .1) return M.deckY[jotai.hashi](clamp((BZ - z) / HF, -1, 1));
  if (k === 'sen') return townDeck(x, z); if (k === 'umi') { const { a, b, lo, hi, south, north, half } = DECK; if (Math.abs(x - BX) < half + .25 && z <= south && z >= north) return z >= a ? lo : z <= b ? hi : lo + (hi - lo) * Math.min(3, Math.floor(a - z) + 1) / 4; return walkAt(x, z); }
  if (k === 'kura') { if (Math.abs(x) < 1.7 && z > KURA.z - 3 && z < KURA.z) return AREAS.a_kura.height(x, z) + .38; } return null;
}
export { TEN7, KURA, tide, LOWT };
