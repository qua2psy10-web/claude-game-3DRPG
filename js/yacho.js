// 野帳の見開き。左に地図、右に「つぎにすること」「持ちもの」「記録」「操作」を並べる
const $ = i => document.getElementById(i), INK = '#26231d', RED = '#d5301f', GREEN = '#174a39', N = 800, RANGE = 140, FONT = '"Zen Kaku Gothic New","Hiragino Sans",sans-serif';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const mapAt = (x, z) => { const s = N / RANGE; return [N / 2 + x * s, N / 2 + (z + 2) * s]; };

// 地図に字を置く。ほかの字や印と重ならない所を、上、下、右、左、ななめの順にさがす
function oku(g, size, busy) {
  const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  return (text, x, y, { c = INK, r = 12, s = 1, naka = false, hoka = [] } = {}) => {
    const h = size * s; g.font = `700 ${h}px ${FONT}`; const w = g.measureText(text).width, d = r + h * .62, e = r + w / 2 + 6; let best = null, cost = 1e9;
    for (const [i, [dx, dy]] of (naka ? [[0, 0], [0, -h], [0, h], [0, -2 * h], [0, 2 * h], ...hoka] : [[0, -d], [0, d], [e, 0], [-e, 0], [e, -d * .8], [-e, -d * .8], [e, d * .8], [-e, d * .8], [0, -d - h], [0, d + h]]).entries()) {
      const cx = clamp(x + dx, w / 2 + 8, N - w / 2 - 8), cy = clamp(y + dy, h * .6 + 4, N - h * .6 - 4), box = [cx - w / 2 - 3, cy - h * .55, cx + w / 2 + 3, cy + h * .55], k = busy.reduce((a, b) => a + hit(box, b), 0) + i * 2 + Math.hypot(cx - x - dx, cy - y - dy) * 3; if (k < cost) { cost = k; best = [cx, cy, box]; }
    }
    const [cx, cy, box] = best; busy.push(box); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = h * .3; g.strokeStyle = '#fffdf5'; g.strokeText(text, cx, cy); g.fillStyle = c; g.fillText(text, cx, cy); g.textBaseline = 'alphabetic';
  };
}
const maru = (g, x, y, c, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); };
const yajiri = (g, x, y, yaw, k) => { g.save(); g.translate(x, y); g.rotate(Math.PI - yaw); g.beginPath(); g.moveTo(0, -17 * k); g.lineTo(12 * k, 13 * k); g.lineTo(0, 6 * k); g.lineTo(-12 * k, 13 * k); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 7 * k; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = GREEN; g.fill(); g.restore(); };
const hata = (g, x, y, k) => { g.lineWidth = 4 * k; g.strokeStyle = RED; g.beginPath(); g.ellipse(x, y, 17 * k, 17 * k, 0, 0, 7); g.stroke(); g.lineCap = 'round'; g.lineWidth = 8 * k; g.strokeStyle = '#fffdf5'; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 40 * k); g.stroke(); g.lineWidth = 4 * k; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.moveTo(x, y - 42 * k); g.lineTo(x + 28 * k, y - 32 * k); g.lineTo(x, y - 21 * k); g.closePath(); g.lineWidth = 6 * k; g.strokeStyle = '#fffdf5'; g.stroke(); g.fillStyle = RED; g.fill(); g.lineCap = 'butt'; };

// o: { base(地図の絵), baseSize, blank, hero{x,z,yaw,name}, goal[文,x,z], pins[{x,z,name,done,note}], lines[{a,b,text}], items[{x,z,color}], names[[字,x,z]], bridge }
export function drawBigMap(cv, o) {
  const wide = cv.clientWidth || 480, K = Math.min(2, Math.max(1, wide * Math.min(2, devicePixelRatio || 1) / N)); cv.width = cv.height = Math.round(N * K); const g = cv.getContext('2d'); g.setTransform(K, 0, 0, K, 0, 0);
  const u = N / wide, size = clamp(16 * u, 19, 34), k = clamp(u * .8, .9, 1.5), q = o.base.width / o.baseSize, w = RANGE * q; g.fillStyle = o.blank; g.fillRect(0, 0, N, N); g.drawImage(o.base, o.base.width / 2 - w / 2, o.base.height / 2 - w / 2 - 2 * q, w, w, 0, 0, N, N);
  if (o.bridge) { const [x, y] = mapAt(0, o.bridge.z), h = o.bridge.half * N / RANGE; g.fillStyle = '#74502f'; g.fillRect(x - 9, y - h, 18, h * 2); }
  const busy = [], ji = oku(g, size, busy), ten = (x, y, r) => busy.push([x - r, y - r, x + r, y + r]), [hx, hy] = mapAt(o.hero.x, o.hero.z), go = o.goal[1] != null ? mapAt(o.goal[1], o.goal[2]).map(v => clamp(v, 26 * k, N - 26 * k)) : null; if (go) go[1] = Math.max(go[1], 48 * k);
  for (const l of o.lines) { const a = mapAt(l.a.x, l.a.z), b = mapAt(l.b.x, l.b.z); g.lineWidth = 4; g.strokeStyle = RED; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
  for (const i of o.items) { const [x, y] = mapAt(i.x, i.z); g.fillStyle = i.color; g.strokeStyle = '#fffdf5'; g.lineWidth = 2; g.beginPath(); g.rect(x - 6 * k, y - 6 * k, 12 * k, 12 * k); g.stroke(); g.fill(); }
  const P = o.pins.map(p => ({ ...p, at: mapAt(p.x, p.z) })); for (const p of P) { maru(g, ...p.at, p.done ? RED : '#fff', 9 * k); ten(...p.at, 11 * k); }
  if (go) { hata(g, ...go, k); busy.push([go[0] - 18 * k, go[1] - 44 * k, go[0] + 30 * k, go[1] + 18 * k]); } yajiri(g, hx, hy, o.hero.yaw, k); ten(hx, hy, 17 * k);
  if (go) ji('目的', ...go, { c: RED, r: 20 * k, s: 1.1 }); ji(o.hero.name, hx, hy, { c: GREEN, r: 18 * k, s: 1.05 }); for (const p of P) { ji(p.name, ...p.at, { r: 11 * k }); if (p.note) ji(p.note, ...p.at, { c: '#a3210f', r: 11 * k, s: .9 }); }
  for (const [t, x, z] of o.names) ji(t, ...mapAt(x, z), { naka: true }); for (const l of o.lines) { const a = mapAt(l.a.x, l.a.z), b = mapAt(l.b.x, l.b.z); const dx = b[0] - a[0], dy = b[1] - a[1]; ji(l.text, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { c: '#a3210f', s: .88, naka: true, hoka: [-.12, .12, -.22, .22].map(t => [dx * t, dy * t]) }); }
}
const svg = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">${d}</svg>`, rei = { goal: svg(`<circle cx="9" cy="19" r="3.6" fill="none" stroke="${RED}" stroke-width="1.8"/><path d="M9 19V3" stroke="${INK}" stroke-width="2"/><path d="M9 3l12 4.5L9 12z" fill="${RED}"/>`), hero: svg(`<path d="M12 2l7 19-7-4-7 4z" fill="${GREEN}"/>`), done: svg(`<circle cx="12" cy="12" r="7" fill="${RED}" stroke="${INK}" stroke-width="2"/>`), yet: svg(`<circle cx="12" cy="12" r="7" fill="#fff" stroke="${INK}" stroke-width="2"/>`), box: c => svg(`<rect x="5" y="5" width="14" height="14" fill="${c}"/>`), iro: c => svg(`<rect x="2" y="4" width="20" height="16" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`) };
// 地図の見かた。いま地図に出ているものだけを並べる
export function legend(box, o) {
  const l = [[rei.hero, 'いまいる所']]; if (o.goal[1] != null) l.unshift([rei.goal, 'つぎに行く所']); if (o.pins.some(p => p.done)) l.push([rei.done, o.doneWord]); if (o.pins.some(p => !p.done)) l.push([rei.yet, o.yetWord]); for (const [c, t] of o.itemWords) l.push([rei.box(c), t]); if (o.white) l.push([rei.iro(o.blank), o.white]);
  box.replaceChildren(...l.map(([i, t]) => { const e = el('span'); e.innerHTML = i; e.append(t); return e; }));
}

const dl = rows => { const d = el('dl'); for (const [a, b, c] of rows) { d.append(el('dt', c, a), el('dd', c, b)); } return d; };
// o: { goal文, metre, how, bag[[名,数]], needs[{name,rows:[[名,ある,いる]]}], now[[見出し,行,ひとこと]], old[[見出し,行]], keys[[キー[],すること]], teki(主の強さの表), tekiNow, onTeki, muted, onMute }
export function writeNotes(n, o) {
  n.replaceChildren(); const h = (t, to = n) => to.append(el('h3', '', t)), q = el('section', 'tsugi'); h('つぎにすること', q); q.append(el('p', 'mokuteki', o.goal)); if (o.metre != null) q.append(el('p', 'kyori', o.metre > 4 ? `ここから ${o.metre}m。地図の赤い旗の所` : 'もう、すぐそば')); if (o.how) q.append(el('p', 'how', o.how)); n.append(q);
  if (o.needs.length) { h('橋の材料'); n.append(el('p', 'hito', 'どれかひとつの橋の分が、そろえばいい')); const t = el('div', 'needs'); for (const b of o.needs) { const ok = b.rows.every(([, a, c]) => a >= c), e = el('div', ok ? 'ok' : ''); e.append(el('b', '', b.name)); for (const [m, a, c] of b.rows) e.append(el('span', a >= c ? 'ok' : '', `${m} ${a}/${c}`)); e.append(el('i', '', ok ? 'そろった' : 'まだ')); t.append(e); } n.append(t); }
  h('持ちもの'); n.append(dl(o.bag)); for (const [t, r, w] of o.now) { h(t); if (w) n.append(el('p', 'hito', w)); n.append(dl(r)); }
  if (o.old.length) { const d = el('details'); d.append(el('summary', '', 'これまでの記録')); for (const [t, r, w] of o.old) { h(t, d); if (w) d.append(el('p', 'hito', w)); d.append(dl(r)); } n.append(d); }
  h('主の強さ'); { const b = el('div', 'teki'), p = el('p', 'hito'), e = {}, lab = () => { for (const k in e) e[k].setAttribute('aria-pressed', k === o.tekiNow()); p.textContent = `${o.teki[o.tekiNow()].name}：${o.teki[o.tekiNow()].note}`; }; for (const k in o.teki) { e[k] = el('button', '', o.teki[k].name); e[k].onclick = () => { o.onTeki(k); lab(); }; b.append(e[k]); } lab(); n.append(b, p); }
  h('操作'); const k = el('div', 'keys'); for (const [ks, t] of o.keys) { const a = el('span'); for (const c of ks) a.append(el('kbd', '', c)); k.append(a, el('span', '', t)); } n.append(k);
  const s = el('button'), lab = () => { s.textContent = o.muted() ? '音を出す' : '音を消す'; }; lab(); s.onclick = () => { o.onMute(); lab(); }; n.append(s);
}
