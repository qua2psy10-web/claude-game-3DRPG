// 小さな部品を色つきで一つの形にまとめる道具
import * as THREE from '../vendor/three.module.min.js';
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), P = new THREE.Vector3(), S = new THREE.Vector3();
export function part(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(M.compose(P.set(...p), Q.setFromEuler(E.set(...r)), S.set(...s)));
  const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function merge(list, flat = false) {
  const out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) {
    const n = list.reduce((t, g) => t + g.attributes[k].array.length, 0), a = new Float32Array(n); let o = 0;
    for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; }
    out.setAttribute(k, new THREE.BufferAttribute(a, 3));
  }
  if (flat) out.computeVertexNormals();
  return out;
}
