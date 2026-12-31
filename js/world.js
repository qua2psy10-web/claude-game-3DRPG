// 地形・空・木や家などの「世界」。未測量の土地は白い紙と等高線で描き、測量すると色がつく。
import * as THREE from '../vendor/three.module.min.js';
import { part, merge } from './geo.js';

export const HALF = 12.5;        // 谷の中心から崖の縁までの距離(m)
export const DEPTH = 16;         // 谷の深さ(m)
export const SIZE = 170;         // 地形の一辺(m)
export const zc = x => -10 + 4 * (Math.cos(x * 0.055) - 1);   // 谷の中心線

// 測量する三つの点
export const POINTS = {
  a: { x: -38, z: 32, name: '見晴らし丘' },
  b: { x: 26, z: 52, name: 'ひのき林' },
  c: { x: 38, z: 8, name: '崖の鼻' },
};
export const VILLAGE = { x: 0, z: 30 };
export const FIRE = { x: -5, z: 25 };
export const ARENA = { x: 0, z: -35 };
export const HAMLET = { x: 0, z: -52 };

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;

export const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
export const fbm = (x, z) => noise(x, z) * 0.6 + noise(x * 2.1 + 9, z * 2.1 + 4) * 0.28 + noise(x * 4.3, z * 4.3) * 0.12;

export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

// 平らに均す場所: x, z, 高さ, 内側半径, 外側半径
const FLATS = [
  [0, 30, 0, 13, 24], [0, 7, 0, 5, 13], [0, -27, 0, 5, 12],
  [ARENA.x, ARENA.z, 0, 12, 19], [HAMLET.x, HAMLET.z, 0.6, 7, 13],
  [26, 52, 1.2, 4, 10], [38, 8, 2.2, 4, 10],
];
// 土地ごとの地形。main.js が register で上流の土地を足す
export const AREAS = {};
export let area = 'valley';
export const height = (x, z) => AREAS[area].height(x, z);
export const groundColor = (x, z, out = new THREE.Color()) => AREAS[area].color(x, z, out);
export function valleyHeight(x, z) {
  let h = fbm(x * 0.045 + 20, z * 0.045 + 11) * 7 - 2.6;
  for (const [fx, fz, fh, r0, r1] of FLATS) h = lerp(fh, h, smooth(r0, r1, Math.hypot(x - fx, z - fz)));
  const da = Math.hypot(x + 38, z - 32);
  h += 6.5 * Math.exp(-(Math.max(0, da - 3) ** 2) / 130);
  h += smooth(0.88, 1.25, Math.hypot(x / 64, z / 72)) * 20 * (0.5 + fbm(x * 0.09, z * 0.09));
  const d = Math.abs(z - zc(x));
  const t = Math.pow(smooth(6.8, HALF - 0.2, d), 0.8);
  return lerp(-DEPTH + noise(x * 0.3, z * 0.3) * 1.6, h, t);
}

// ---- 測量済みの範囲 (x, z, 半径, 岸: +1 南 / -1 北) ----
export const survey = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0));
const goals = survey.map(() => 0);
const still = () => !!AREAS[area].still || blue();   // 測っていなくても揺れない土地
const blue = () => !!AREAS[area].blue;   // 青図の町
const ink = () => !!AREAS[area].ink;   // 墨絵で染まる、名なしの里
export function setSurvey(i, x, z, r, side, instant) {
  survey[i].set(x, z, instant ? r : Math.min(survey[i].z, r), side); goals[i] = r;
}
export function clearSurvey() { survey.forEach((s, i) => { s.set(0, 0, 0, 0); goals[i] = 0; }); }
export function growSurvey(dt) {
  let moving = false;
  survey.forEach((s, i) => { if (s.z < goals[i]) { s.z = Math.min(goals[i], s.z + dt * Math.max(7, goals[i] * 0.34)); moving = true; } });
  return moving;
}
export function surveyed(x, z) {
  let s = walk.at ? walk.at(x, z) : 0;
  for (const c of survey) {
    if (c.z <= 0) continue;
    let k = 1 - smooth(c.z - 2.5, c.z, Math.hypot(x - c.x, z - c.y));
    if (c.w) k *= smooth(-1, 1, (z - zc(x)) * c.w);
    s = Math.max(s, k);
  }
  return s;
}
// 歩いた所だけ色が残る土地(第四部 第三章)。uWalk は足あとの帯、uPaint は筆で描かれた地面の絵
export const walk = { at: null, X: -20, Z: -80, W: 40, H: 150, PX: -16, PZ: -70, PW: 32, PH: 132 };
const blankTex = new THREE.DataTexture(new Uint8Array(4), 1, 1); blankTex.needsUpdate = true;
export const uniforms = { uWalk: { value: blankTex }, uPaint: { value: blankTex }, uWalkOn: { value: 0 }, uS: { value: survey }, uTime: { value: 0 }, uHero: { value: new THREE.Vector3() }, uSee: { value: 0 }, uBlue: { value: 0 }, uNight: { value: 0 }, uStill: { value: 0 }, uInk: { value: 0 } };
const wobbleAt = (x, z, t) => (Math.sin(x * 0.35 + t * 1.1) * Math.cos(z * 0.3 + t * 0.8)) * 0.5 * smooth(4, 14, Math.hypot(x, z + 24));
export function groundY(x, z) { return still() ? height(x, z) : height(x, z) + (1 - surveyed(x, z)) * wobbleAt(x, z, uniforms.uTime.value); }

export const GLSL = `
uniform vec4 uS[8]; uniform float uTime, uBlue, uNight, uStill, uInk, uWalkOn; uniform sampler2D uWalk;
float zcf(float x){ return -10. + 4.*(cos(x*.055)-1.); }
float surv(vec2 p){ float s=0.; if(uWalkOn>.5) s=texture2D(uWalk,vec2((p.x+20.)/40.,(p.y+80.)/150.)).r;
  for(int i=0;i<8;i++){ vec4 c=uS[i]; if(c.z<=0.) continue;
    float k=1.-smoothstep(c.z-2.5,c.z,distance(p,c.xy));
    if(c.w!=0.) k*=smoothstep(-1.,1.,(p.y-zcf(p.x))*c.w);
    s=max(s,k); }
  return s; }
float wob(vec2 p){ return (1.-uStill)*sin(p.x*.35+uTime*1.1)*cos(p.y*.3+uTime*.8)*.5*smoothstep(4.,14.,distance(p,vec2(0.,-24.))); }
`;
// 既存の材質に「未測量なら紙になる」処理を足す
export function paperize(mat, terrain = false, wet = false, live = false) {   // live: 土地がゆるむと伸びる草木
  mat.onBeforeCompile = sh => {
    sh.uniforms.uS = uniforms.uS; sh.uniforms.uTime = uniforms.uTime; sh.uniforms.uHero = uniforms.uHero; sh.uniforms.uSee = uniforms.uSee; sh.uniforms.uBlue = uniforms.uBlue; sh.uniforms.uNight = uniforms.uNight; sh.uniforms.uStill = uniforms.uStill; sh.uniforms.uInk = uniforms.uInk; sh.uniforms.uWalk = uniforms.uWalk; sh.uniforms.uWalkOn = uniforms.uWalkOn; if (terrain) sh.uniforms.uPaint = uniforms.uPaint; const sea = wet === 'sea';
    sh.vertexShader = (sea ? 'attribute float aH; varying float vH;\n' : '') + 'varying vec3 vW;\n' + GLSL + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 wq = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wq = instanceMatrix*wq; vec2 anchor = (modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz;
        ${live ? 'wq = instanceMatrix*vec4(transformed*surv(anchor),1.);' : ''}
      #else
        vec2 anchor = (modelMatrix*wq).xz;
      #endif
      wq = modelMatrix*wq;
      wq.y += (1.-surv(anchor))*wob(anchor);
      vW = wq.xyz; ${sea ? 'vH = aH;' : ''}
      vec4 mvPosition = viewMatrix*wq;
      gl_Position = projectionMatrix*mvPosition;`);
    sh.fragmentShader = (sea ? 'varying float vH;\n' : '') + `varying vec3 vW; uniform vec3 uHero; uniform float uSee; ${terrain ? 'uniform sampler2D uPaint;' : ''}\n` + GLSL + sh.fragmentShader.replace('#include <opaque_fragment>', `
      ${terrain || wet ? '' : `if(uSee>.5){   // カメラと主人公の間にある木や家を網目状に透かす
        vec3 ab = uHero-cameraPosition; float tt = dot(vW-cameraPosition,ab)/dot(ab,ab);
        if(tt<.93){ float dd = length(vW-cameraPosition-ab*max(tt,0.));
          float dither = fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))));
          if(smoothstep(.9,2.3,dd)<dither+.04) discard; } }`}
      float sv = surv(vW.xz);
      float lum = clamp(dot(outgoingLight, vec3(.3,.59,.11)),0.,1.);
      vec3 pc = vec3(.90,.885,.83);
      ${terrain ? `
      float hh = vW.y; float fw = fwidth(hh);
      float l1 = 1.-smoothstep(0.,1.4,abs(fract(hh+.5)-.5)/max(fw,1e-4));
      float h5 = hh/5.; float l5 = 1.-smoothstep(0.,2.2,abs(fract(h5+.5)-.5)/max(fwidth(h5),1e-4));
      vec2 g = vW.xz/5.; vec2 gf = abs(fract(g+.5)-.5)/max(fwidth(g),vec2(1e-4));
      float gr = 1.-smoothstep(0.,1.2,min(gf.x,gf.y));
      float far = 1.-smoothstep(30.,75.,length(vViewPosition));
      pc = mix(pc, vec3(.52,.68,.74), gr*.38*far*(1.-uInk));
      pc = mix(pc, vec3(.30,.27,.22), max(l1*.42*far, l5*.75)*(1.-smoothstep(.7,2.2,fw)));
      if(uWalkOn>.5){ vec2 pq = vec2((vW.x+16.)/32.,(vW.z+70.)/132.); if(pq.x>0.&&pq.x<1.&&pq.y>0.&&pq.y<1.){ vec4 pt = texture2D(uPaint,pq); pc = mix(pc, pt.rgb, pt.a); } }   // 筆で描かれた地面
      if(uBlue>.5){ vec2 m = vW.xz; vec2 m1 = abs(fract(m+.5)-.5)/max(fwidth(m),vec2(1e-4)), m9 = abs(fract(m/9.+.5)-.5)/max(fwidth(m/9.),vec2(1e-4));   // 青図
        float a1 = 1.-smoothstep(0.,1.1,min(m1.x,m1.y)), a9 = 1.-smoothstep(.6,2.2,min(m9.x,m9.y)), near = 1.-smoothstep(10.,38.,length(vViewPosition));
        pc = mix(vec3(.024,.105,.29), vec3(.05,.17,.40), smoothstep(.1,.55,lum)); pc = mix(pc, vec3(.62,.80,1.), max(a1*.22*near, a9*.75*(1.-smoothstep(40.,95.,length(vViewPosition))))); }
      ` : `pc = uBlue>.5 ? mix(vec3(.035,.13,.34), vec3(.34,.55,.85), smoothstep(.02,.55,lum)) : pc*(.62 + .42*smoothstep(.03,.5,lum));`}
      ${wet ? `vec2 q = vW.xz + vec2(sin(vW.z*.9+uTime)*.35, sin(vW.x*.7-uTime*.8)*.35);   // さざ波
        float rp = sin(q.y*1.7+sin(q.x*.8+uTime*.7)*1.3-uTime*1.4)*sin(q.x*1.1+sin(q.y*.5)*1.6+uTime*.5);
        outgoingLight = mix(outgoingLight, outgoingLight*.82, smoothstep(-.2,-.75,rp)); outgoingLight = mix(outgoingLight, vec3(.86,.96,.95)*(1.-uNight*.8), smoothstep(.78,.86,rp)*.75);` : ''}
      ${sea ? `if(vH>6.) discard; float dp = vW.y-vH; pc = mix(vec3(.50,.71,.82), vec3(.86,.94,.96), smoothstep(.78,.86,rp)*.8); outgoingLight = mix(outgoingLight*1.12, outgoingLight*.8, smoothstep(.4,3.5,dp)); diffuseColor.a = mix(.42,.9,smoothstep(.05,1.5,dp));   // 浅い所は透け、波打ち際は白く泡立つ
        float ed = 1.-smoothstep(.0,.16+.07*sin(uTime*1.6+vW.x*.6+sin(vW.z*.7)*1.5),dp); outgoingLight = mix(outgoingLight, vec3(.96,.99,.98), ed*.85); pc = mix(pc, vec3(.98), ed*.85); diffuseColor.a = max(diffuseColor.a, ed*.85); outgoingLight *= mix(vec3(1.), vec3(.42,.5,.66), uNight*uNight);` : ''}
      pc *= mix(vec3(1.), vec3(.24,.32,.50), uNight*uNight);   // 夜は、測っていない紙も暗い
      if(uInk>.5){   // 測っていないが、名前を聞いた場所。墨絵のように薄く染まる。夜は、色の戻った所だけが灯りに照らされたように明るい
        float nn = uNight*uNight; pc *= 1.-nn*.6; outgoingLight *= mix(vec3(1.), vec3(1.75,1.42,.98), nn); float bl = .5+.5*sin(vW.x*.9+sin(vW.z*.7)*1.6)*sin(vW.z*.8+sin(vW.x*.6)*1.3), l2 = clamp(dot(outgoingLight, vec3(.3,.59,.11)),0.,1.);
        vec3 wash = mix(vec3(l2)*vec3(1.02,1.02,1.05)+.05, outgoingLight*1.08, .62); outgoingLight = mix(pc, wash, .74+.2*bl); }
      outgoingLight = mix(pc, outgoingLight, mix(smoothstep(.45,.55,sv), smoothstep(.02,.98,sv), uInk));
      ${terrain ? `outgoingLight = mix(outgoingLight, uBlue>.5 ? vec3(1.,.72,.25) : vec3(.72,.10,.05), (1.-smoothstep(.0,.09,abs(sv-.5)))*.9*(1.-uInk));` : ''}
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'paper' + terrain + wet + live;
  return mat;
}

const PATHS = [
  [[0, 40], [0, 30], [0, 18], [0, 3]], [[0, 30], [-14, 33], [-26, 30], [-38, 32]],
  [[0, 34], [12, 42], [26, 52]], [[38, 8], [45, 13], [51, 16]], [[2, 22], [16, 16], [28, 13], [38, 8]], [[0, -23], [0, -35], [0, -52]],
];
export function pathDist(x, z, paths = PATHS) {
  let m = 99;
  for (const p of paths) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return m + (noise(x * 0.8, z * 0.8) - 0.5) * 0.9;
}
const C = n => new THREE.Color(n);
const COL = { g1: C('#6f9a3c'), g2: C('#8fb04a'), n1: C('#b08a3a'), n2: C('#8f9a48'), dirt: C('#cda873'), rock: C('#85796a'), rock2: C('#a3937c'), bed: C('#6d7466') };
export const WEST = [[[-38, 32], [-45, 29.5], [-50, 25]]];   // 川下へ下りる西の道
function valleyColor(x, z, out) {
  const n = fbm(x * 0.12 + 3, z * 0.12), south = z > zc(x);
  out.copy(south ? COL.g1 : COL.n1).lerp(south ? COL.g2 : COL.n2, smooth(0.3, 0.7, n));
  const e = 0.6, sl = Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e);
  out.lerp(COL.dirt, 1 - smooth(0.9, 1.7, Math.min(pathDist(x, z), pathDist(x, z, WEST))));
  out.lerp(n > 0.5 ? COL.rock : COL.rock2, smooth(0.75, 1.3, sl));
  if (height(x, z) < -DEPTH + 3) out.lerp(COL.bed, 0.7);
  return out;
}

export const colliders = [];     // {x,z,r}
export const pickups = [];       // 素材の置き場所 {id,kind,x,z}

// 地面の網を作る(どの土地でも共通)
export function makeGround(scene) {
  const N = 200, geo = new THREE.PlaneGeometry(SIZE, SIZE, N, N).rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
  const flat = geo.toNonIndexed(), fp = flat.attributes.position, col = new Float32Array(fp.count * 3), c = new THREE.Color();
  for (let i = 0; i < fp.count; i += 3) {
    const x = (fp.getX(i) + fp.getX(i + 1) + fp.getX(i + 2)) / 3, z = (fp.getZ(i) + fp.getZ(i + 1) + fp.getZ(i + 2)) / 3;
    groundColor(x, z, c); const j = (hash(x, z) - 0.5) * 0.05; c.r += j; c.g += j; c.b += j * 0.5;
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  flat.setAttribute('color', new THREE.BufferAttribute(col, 3)); flat.computeVertexNormals();
  const ground = new THREE.Mesh(flat, paperize(new THREE.MeshLambertMaterial({ vertexColors: true }), true));
  ground.receiveShadow = true; scene.add(ground);
}
// 木や草をまとめて植える spots: {名前: [{x,z,s,y}]}
export function plant(scene, geos, spots, mat, noShadow = []) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), W = new THREE.Vector3();
  for (const k in geos) {
    const im = new THREE.InstancedMesh(geos[k], mat, spots[k].length);
    spots[k].forEach((o, i) => im.setMatrixAt(i, M.compose(V.set(o.x, height(o.x, o.z) - .06, o.z), Q.setFromAxisAngle(UP, o.y), W.setScalar(o.s))));
    im.castShadow = !noShadow.includes(k); im.receiveShadow = true; scene.add(im);
  }
}
const cone = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n), cyl = (a, b, h, n = 6) => new THREE.CylinderGeometry(a, b, h, n), ico = r => new THREE.IcosahedronGeometry(r, 1);
// 家
export const house = (wall, roof, w = 4, d = 3.4) => {
  const h = 2.1, g = new THREE.CylinderGeometry(.001, d * .82, 1.7, 4, 1).rotateY(Math.PI / 4);
  return merge([
    part(new THREE.BoxGeometry(w + .3, .3, d + .3), '#8d8271', { p: [0, .1, 0] }),
    part(new THREE.BoxGeometry(w, h, d), wall, { p: [0, h / 2 + .2, 0] }),
    part(g, roof, { p: [0, h + 1.02, 0], s: [w / d * 1.02, 1, 1.02] }),
    part(new THREE.BoxGeometry(w * .42, .28, .4), '#6b4a31', { p: [0, h + 1.72, 0] }),
    part(new THREE.BoxGeometry(.95, 1.5, .1), '#5b3f2a', { p: [-.6, .95, d / 2 + .03] }),
    part(new THREE.BoxGeometry(.9, .7, .1), '#f3dfae', { p: [1, 1.35, d / 2 + .03] }),
    part(new THREE.BoxGeometry(.06, .7, .14), '#5b3f2a', { p: [1, 1.35, d / 2 + .04] }),
    part(new THREE.BoxGeometry(.9, .06, .14), '#5b3f2a', { p: [1, 1.35, d / 2 + .04] }),
    ...[-1, 1].map(s => part(new THREE.BoxGeometry(.16, h, .16), '#6b4a31', { p: [s * w / 2, h / 2 + .2, d / 2] })),
  ], true);
};
// 植物と石
export const flora = {
  conifer: () => merge([part(cyl(.16, .24, 1.6), '#7a5636', { p: [0, .8, 0] }), part(cone(1.5, 2.2), '#2f6a45', { p: [0, 2.2, 0] }), part(cone(1.2, 2), '#38784d', { p: [0, 3.4, 0], r: [0, .5, 0] }), part(cone(.8, 1.8), '#448a58', { p: [0, 4.6, 0], r: [0, 1, 0] })], true),
  round: (a, b, d) => merge([part(cyl(.14, .24, 2), '#6b4a31', { p: [0, 1, 0] }), part(ico(1.25), a, { p: [0, 2.9, 0] }), part(ico(.9), b, { p: [.8, 2.4, .3] }), part(ico(.85), d, { p: [-.75, 2.6, -.2] })], true),
  rock: () => merge([part(new THREE.DodecahedronGeometry(.8), '#8f867a', { s: [1.2, .8, 1] }), part(new THREE.DodecahedronGeometry(.45), '#a59b8c', { p: [.8, -.1, .4] })], true),
  tuft: () => merge([0, 1, 2, 3].map(i => part(cone(.05, .5, 3), i % 2 ? '#86ab45' : '#6b9438', { p: [Math.cos(i * 1.7) * .12, .2, Math.sin(i * 1.7) * .12], r: [Math.sin(i * 1.7) * .35, 0, -Math.cos(i * 1.7) * .35] })), true),
  flower: () => merge([part(cone(.03, .4, 3), '#6b9438', { p: [0, .18, 0] }), part(ico(.1), '#fff3d6', { p: [0, .42, 0] }), part(cone(.03, .3, 3), '#6b9438', { p: [.18, .14, .1] }), part(ico(.08), '#f0b43c', { p: [.18, .32, .1] })], true),
};
function buildValley(scene) {
  makeGround(scene);

  // 川
  const water = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, 34, 60, 8).rotateX(-Math.PI / 2), paperize(new THREE.MeshLambertMaterial({ color: '#4f9fb0', emissive: '#12404a' }), false, true));
  water.position.set(0, -DEPTH + 2.2, -13); scene.add(water);

  const mat = paperize(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const { round } = flora, conifer = flora.conifer(), rock = flora.rock(), tuft = flora.tuft(), flower = flora.flower();
  const broad = round('#7fa83f', '#93b94a', '#6f9738'), maple = round('#d9622b', '#e88a35', '#c74a25'), sakura = round('#eeb0bd', '#f6c8d0', '#e59bad');

  const R = rng(4242);
  const spots = { conifer: [], broad: [], maple: [], sakura: [], rock: [], tuft: [], flower: [] };
  const clear = (x, z, m) => {
    if (Math.abs(z - zc(x)) < HALF + 2.2 || pathDist(x, z) < 1.6 + m) return false;
    if (Math.hypot(x, z - 30) < 15 + m || Math.hypot(x, z - 7) < 7 || Math.hypot(x - ARENA.x, z - ARENA.z) < 13 + m || Math.hypot(x - HAMLET.x, z - HAMLET.z) < 9 + m) return false;
    return Object.values(POINTS).every(p => Math.hypot(x - p.x, z - p.z) > 4 + m);
  };
  const far = (list, x, z, m) => list.every(o => Math.hypot(o.x - x, o.z - z) > m);
  for (let i = 0, n = 0; i < 6000 && n < 330; i++) {
    const x = (R() - .5) * 150, z = (R() - .5) * 156;
    if (!clear(x, z, .6) || !far(colliders, x, z, 2.3)) continue;
    const wood = Math.hypot(x - 26, z - 48), dense = wood < 22 ? .95 : fbm(x * .07 + 40, z * .07) > .5 ? .6 : .12;
    if (R() > dense) continue;
    const south = z > zc(x), kind = south ? (wood < 22 || R() < .55 ? 'conifer' : 'broad') : (R() < .62 ? 'maple' : 'conifer');
    const s = .8 + R() * .55; spots[kind].push({ x, z, s, y: R() * 6.28 }); colliders.push({ x, z, r: .45 * s }); n++;
  }
  for (const [x, z] of [[-9, 38], [10, 35], [-12, 21]]) { spots.sakura.push({ x, z, s: 1.15, y: x }); colliders.push({ x, z, r: .5 }); }
  for (let i = 0, n = 0; i < 900 && n < 46; i++) {
    const x = (R() - .5) * 130, z = (R() - .5) * 136; if (!clear(x, z, .8) || !far(colliders, x, z, 2)) continue;
    const s = .6 + R() * .9; spots.rock.push({ x, z, s, y: R() * 6 }); colliders.push({ x, z, r: s }); n++;
  }
  for (let i = 0; i < 2600; i++) {
    const x = (R() - .5) * 128, z = (R() - .5) * 138; if (Math.abs(z - zc(x)) < HALF + .6 || pathDist(x, z) < 1.5) continue;
    (R() < .13 ? spots.flower : spots.tuft).push({ x, z, s: .7 + R() * .8, y: R() * 6 });
  }
  const free = o => pathDist(o.x, o.z, WEST) > 2.1; for (const k in spots) spots[k] = spots[k].filter(free); { const keep = colliders.filter(free); colliders.length = 0; colliders.push(...keep); }
  plant(scene, { conifer, broad, maple, sakura, rock, tuft, flower }, spots, mat, ['tuft', 'flower']);

  const put = (g, x, z, ry, r) => { const m = new THREE.Mesh(g, mat); m.position.set(x, height(x, z), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); if (r) colliders.push({ x, z, r }); return m; };
  const h1 = house('#eadfc8', '#8a5a3b'), h2 = house('#dfd0b2', '#5e6b63', 4.6), h3 = house('#e6d9c4', '#a4552f', 3.6);
  put(h1, -11, 30, 1.45, 2.8); put(h2, 11.5, 28.5, -1.4, 3); put(h3, -7.5, 41, .7 + Math.PI * .8, 2.6); put(h2, 7.5, 42, Math.PI, 3); put(h3, 9.5, 19, -1.0, 2.6);
  const q1 = house('#e9e3d6', '#4f5a66'), q2 = house('#e3dac8', '#6e5f73', 3.6);
  put(q1, -7.5, -54, .9, 2.8); put(q2, 7.5, -53, -.9, 2.7); put(q1, 1, -60, 0, 2.8);
  // 井戸・焚き火・柵
  put(merge([part(cyl(.9, .95, .9, 10), '#998e7f', { p: [0, .45, 0] }), part(cyl(.7, .7, .1, 10), '#31525a', { p: [0, .86, 0] }), ...[-1, 1].map(s => part(cyl(.07, .07, 2.2), '#6b4a31', { p: [s * .8, 1.2, 0] })), part(cone(1.3, .8, 4), '#8a5a3b', { p: [0, 2.6, 0], r: [0, .785, 0] })], true), 4.5, 33, .3, 1.1);
  put(merge([...Array(8)].map((_, i) => part(new THREE.DodecahedronGeometry(.2), '#8f867a', { p: [Math.cos(i * .785) * .75, .08, Math.sin(i * .785) * .75] })).concat([0, 1, 2].map(i => part(cyl(.08, .1, 1), '#5b3f2a', { p: [0, .15, 0], r: [1.35, i * 1.05, 0] })), [part(cyl(.22, .22, 1.7, 8), '#8a6a48', { p: [-1.9, .22, 0], r: [1.57, 0, 0] })]), true), FIRE.x, FIRE.z, 0, .8);
  const post = merge([part(cyl(.07, .08, 1), '#7a5a3c', { p: [0, .45, 0] }), part(cyl(.04, .04, 2), '#8a6a48', { p: [1, .7, 0], r: [0, 0, 1.57] }), part(cyl(.04, .04, 2), '#8a6a48', { p: [1, .38, 0], r: [0, 0, 1.57] })], true);
  for (let i = 0; i < 5; i++) { put(post, 4.5 + i * 2, 3.6 + (zc(4.5 + i * 2) + 10), 0); put(post, -14 + i * 2, 3.6 + (zc(-14 + i * 2) + 10), 0); }

  // 素材の配置
  const kinds = [['wood', 17, [[14, 44], [22, 40], [32, 46], [-20, 36], [18, 18]]], ['stone', 15, [[30, 14], [42, 14], [-30, 26], [22, 20], [-24, 16]]], ['vine', 13, [[20, 54], [34, 54], [-18, 24], [-32, 40], [26, 30]]]];
  const RP = rng(99);
  for (const [kind, n, cs] of kinds) for (let i = 0, k = 0; k < n && i < 900; i++) {
    const [cx, cz] = cs[k % cs.length], x = cx + (RP() - .5) * 13, z = cz + (RP() - .5) * 13;
    if (Math.abs(z - zc(x)) < HALF + 2 || Math.hypot(x, z - 30) < 12 || Math.hypot(x / 54, z / 60) > 1 || !far(colliders, x, z, 1.7) || !far(pickups, x, z, 2)) continue;
    pickups.push({ id: kind + k, kind, x, z }); k++;
  }

  // 炎(測量済みの村にあるので紙化は不要)
  const flame = new THREE.Mesh(merge([part(cone(.34, 1, 6), '#f08a2c', { p: [0, .6, 0] }), part(cone(.2, .7, 6), '#ffd66b', { p: [0, .5, .05] })]), new THREE.MeshBasicMaterial({ vertexColors: true }));
  flame.position.set(FIRE.x, 0, FIRE.z); scene.add(flame);

  return { water, update(t) { flame.scale.set(1 + Math.sin(t * 9) * .12, 1 + Math.sin(t * 13) * .2, 1 + Math.cos(t * 8) * .12); } };
}
AREAS.valley = { height: valleyHeight, color: valleyColor, build: buildValley };

// ---- 土地の出入り。一度作った土地は取っておく ----
export const dark = { night: 0, dawn: 0, far: 0, mist: 0, moon: 0, haze: 0, dusk: 0, ana: 0 };   // 外伝の夜と明け方、far は遠くまで見せる場面、moon は月明かり、haze は昼の霧
const built = {};
export const place = () => built[area];
export function enter(scene, name) {
  if (built[area]) { built[area].group.visible = false; built[area].colliders = [...colliders]; }
  area = name; colliders.length = 0; uniforms.uBlue.value = blue() ? 1 : 0; uniforms.uStill.value = still() ? 1 : 0; uniforms.uInk.value = ink() ? 1 : 0; uniforms.uWalkOn.value = AREAS[name].walk ? 1 : 0; walk.at = AREAS[name].walk || null;
  if (!built[name]) { const group = new THREE.Group(); scene.add(group); built[name] = { group, ...AREAS[name].build(group) }; }
  else colliders.push(...built[name].colliders);
  built[name].group.visible = true; return built[name];
}
export function buildWorld(scene) {
  enter(scene, 'valley');
  // 空
  const sky = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C('#ece8dc') }, b: { value: C('#ece8dc') } },
    vertexShader: 'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float h; uniform vec3 a,b; void main(){ gl_FragColor=vec4(mix(a,b,smoothstep(.02,.55,h)),1.);\n#include <colorspace_fragment>\n}',
  }));
  sky.renderOrder = -1; scene.add(sky);
  scene.fog = new THREE.Fog('#ece8dc', 34, 104);
  const cloudG = merge([part(ico(3), '#ffffff', { s: [1.6, .5, 1] }), part(ico(2.2), '#ffffff', { p: [3.6, -.2, .5], s: [1.4, .5, 1] }), part(ico(2), '#ffffff', { p: [-3.8, -.3, 0], s: [1.4, .45, 1] })], true);
  const clouds = new THREE.Group();
  for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(cloudG, new THREE.MeshBasicMaterial({ color: '#fffdf6', fog: false, transparent: true, opacity: .9 })); const a = i * .571 * 1.1; m.position.set(Math.cos(a) * 112, 34 + (i * 37 % 26), Math.sin(a) * 112); m.rotation.y = -a + 1.57; m.scale.setScalar(1.1 + (i % 3) * .5); clouds.add(m); }
  scene.add(clouds);

  const skyA = [C('#ece8dc'), C('#dbe9e6')], skyB = [C('#dcdccf'), C('#6fb1cf')];
  const nightA = [C('#141d2c'), C('#c9bfb4')], nightB = [C('#070b14'), C('#8d9cab')];
  const duskA = C('#ffbf82'), duskB = C('#c56a66'), anaA = C('#0b0908'), inkA = C('#8fb0d2'), inkB = C('#1f4a7d'); let mood = 0, tint = 0;
  return {
    update(dt, target, p, inked = 0) {   // inked: 青図の空
      uniforms.uTime.value += dt; mood += (target - mood) * Math.min(1, dt * .5); tint += (inked - tint) * Math.min(1, dt * (blue() ? .8 : 9));
      sky.material.uniforms.a.value.copy(skyA[0]).lerp(skyA[1], mood); sky.material.uniforms.b.value.copy(skyB[0]).lerp(skyB[1], mood); sky.material.uniforms.a.value.lerp(inkA, tint); sky.material.uniforms.b.value.lerp(inkB, tint);
      if (dark.dusk) { sky.material.uniforms.a.value.lerp(duskA, dark.dusk); sky.material.uniforms.b.value.lerp(duskB, dark.dusk); } if (dark.night) { sky.material.uniforms.a.value.copy(nightA[dark.dawn]); sky.material.uniforms.b.value.copy(nightB[dark.dawn]); } if (dark.ana) { sky.material.uniforms.a.value.copy(anaA); sky.material.uniforms.b.value.copy(anaA); } clouds.visible = !dark.night && !dark.ana; uniforms.uNight.value = dark.night ? dark.dawn ? .45 : 1 : 0; scene.fog.near = dark.ana ? 16 : dark.night ? dark.mist ? 11 : dark.dawn ? 28 : dark.far ? 36 : 12 : lerp(34, 5, dark.haze) + dark.far * 70; scene.fog.far = dark.ana ? 46 : dark.night ? dark.mist ? 50 : dark.dawn ? 108 : dark.far ? 125 : 58 : lerp(104, 27, dark.haze) + dark.far * 100;
      scene.fog.color.copy(sky.material.uniforms.a.value); sky.position.set(p.x, 0, p.z); clouds.position.set(p.x * .8, 0, p.z * .8); clouds.rotation.y += dt * .004;
      built[area].update?.(uniforms.uTime.value, dt);
    },
  };
}

// ---- 地図の画像(小地図と野帳で共用) ----
const MP = 300, mapBases = {};
export const mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = MP;
export const toMap = (x, z) => [(x / SIZE + .5) * MP, (z / SIZE + .5) * MP];
export const blank = () => blue() ? '#2b5b92' : '#f7f5ed';
export function drawMap() {
  const g = mapCanvas.getContext('2d');
  let mapBase = mapBases[area];
  if (!mapBase) {
    mapBase = mapBases[area] = { col: new Uint8ClampedArray(MP * MP * 3), line: new Uint8Array(MP * MP) };
    const H = new Float32Array((MP + 1) ** 2), at = i => (i / MP - .5) * SIZE, c = new THREE.Color();
    for (let j = 0; j <= MP; j++) for (let i = 0; i <= MP; i++) H[j * (MP + 1) + i] = height(at(i), at(j));
    for (let j = 0; j < MP; j++) for (let i = 0; i < MP; i++) {
      const k = j * MP + i, h = H[j * (MP + 1) + i], l = s => Math.floor(h / s) !== Math.floor(H[j * (MP + 1) + i + 1] / s) || Math.floor(h / s) !== Math.floor(H[(j + 1) * (MP + 1) + i] / s);
      mapBase.line[k] = l(5) ? 2 : l(1.5) ? 1 : 0;
      groundColor(at(i), at(j), c); if (AREAS[area].wet ? AREAS[area].wet(at(i), at(j)) : h < -DEPTH + 2.2) c.set('#5aa6b5'); const s = c.getStyle().match(/\d+/g); mapBase.col.set(s.map(v => +v * .72 + 70), k * 3);
    }
  }
  const im = g.createImageData(MP, MP), d = im.data, B = mapBase;
  for (let j = 0; j < MP; j++) for (let i = 0; i < MP; i++) {
    const k = j * MP + i, s = surveyed((i / MP - .5) * SIZE, (j / MP - .5) * SIZE), o = k * 4;
    if (ink()) { const e = Math.min(1, s * 1.3) * .6, f = B.line[k] === 2 ? .8 : 1; for (let q = 0; q < 3; q++) d[o + q] = lerp([247, 245, 237][q] * (B.line[k] === 2 ? .9 : 1), B.col[k * 3 + q] * f, e); }   // 名前を聞いた場所だけ、薄く染まる
    else if (s > .5) { const f = B.line[k] === 2 ? .7 : B.line[k] ? .9 : 1; d[o] = B.col[k * 3] * f; d[o + 1] = B.col[k * 3 + 1] * f; d[o + 2] = B.col[k * 3 + 2] * f; }
    else if (blue()) { const e = s > .08, gd = i % 16 === 0 || j % 16 === 0; d[o] = e ? 240 : gd ? 110 : 43; d[o + 1] = e ? 200 : gd ? 150 : 91; d[o + 2] = e ? 110 : gd ? 195 : 146; }
    else { const e = s > .08, gd = i % 12 === 0 || j % 12 === 0; d[o] = e ? 200 : gd ? 222 : 247; d[o + 1] = e ? 60 : gd ? 233 : 245; d[o + 2] = e ? 40 : gd ? 234 : 237; }
    d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}
