// 会話・測量・野帳などの画面
import { NAMES, ITEM, BRIDGES } from './story.js';
import { sfx } from './audio.js';
export const $ = id => document.getElementById(id);
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const ui = { faces: {}, name: 'ハル', fast: false };
const fill = s => s.replaceAll('{n}', ui.name);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

let advance = null;
export const tapTalk = () => advance?.();
$('talk').addEventListener('click', tapTalk);
// 台詞を順に出す
export async function say(lines) {
  const box = $('talk'); box.hidden = false; document.body.classList.add('talking');
  for (const [who, raw] of lines) {
    const text = fill(raw); box.classList.toggle('narr', who === 'me');
    $('who').textContent = fill(NAMES[who] ?? ''); const f = ui.faces[who]; $('face').style.backgroundImage = f ? `url(${f})` : 'none'; $('face').hidden = !f;
    const t = $('line'); t.textContent = ''; let done = false, i = 0;
    await new Promise(res => {
      const end = () => { t.textContent = text; done = true; box.classList.add('ready'); clearInterval(iv); };
      const iv = setInterval(() => { i++; t.textContent = text.slice(0, i); if (i % 3 === 0) sfx('talk'); if (i >= text.length) end(); }, 28);
      advance = () => { if (!done) end(); else { box.classList.remove('ready'); advance = null; res(); } };
      if (ui.fast) { end(); setTimeout(() => advance?.(), 0); }
    });
  }
  box.hidden = true; document.body.classList.remove('talking');
}
// 選択肢。[[値, 見出し, 補足]]
export function ask(options, title) {
  return new Promise(res => {
    const p = $('ask'); p.replaceChildren(); if (title) p.append(el('p', 'q', title));
    options.forEach(([v, label, note]) => { const b = el('button', '', label); b.dataset.v = v; if (note) b.append(el('small', '', note)); b.onclick = () => { sfx('ok'); p.hidden = true; res(v); }; p.append(b); });
    p.hidden = false; p.querySelector('button').focus({ preventScroll: true });
  });
}
let toastT;
export function toast(text) { const t = $('toast'); t.textContent = fill(text); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
export async function banner(title, sub = '', ms = 2400) { $('bt').textContent = title; $('bs').textContent = sub; $('banner').classList.add('on'); await wait(ui.fast ? 1 : ms); $('banner').classList.remove('on'); }
export async function fade(on) { $('fade').classList.toggle('on', on); await wait(ui.fast ? 1 : 480); }

// ---- 気泡管: 泡が真ん中に来たときに止める。3回測って平均をとる ----
export const level = { on: false, x: 0, t: 0, reads: [], done: null, freeze: 0 };
export function startLevel(name) {
  Object.assign(level, { on: true, t: Math.random() * 6, reads: [], freeze: 0 });
  $('lvname').textContent = name; $('reads').replaceChildren(...[1, 2, 3].map(i => el('li', '', `${i}回目`))); $('level').hidden = false; $('lvbtn').focus({ preventScroll: true });
  return new Promise(r => level.done = r);
}
export function tickLevel(dt) {
  if (!level.on) return;
  if (level.freeze > 0) { level.freeze -= dt; if (level.freeze <= 0 && level.reads.length >= 3) { level.on = false; $('level').hidden = true; level.done(Math.max(1, Math.round(level.reads.reduce((a, b) => a + b, 0) / 3))); } return; }
  const n = level.reads.length; level.t += dt * (1.7 + n * .55);
  level.x = Math.sin(level.t) * .78 + Math.sin(level.t * 2.3 + 1) * .2; $('bubble').style.left = 50 + level.x * 43 + '%';
}
export function hitLevel() {
  if (!level.on || level.freeze > 0) return;
  const mm = Math.max(1, Math.round(Math.abs(level.x) * 30)), li = $('reads').children[level.reads.length];
  level.reads.push(mm); li.textContent = `誤差 ${mm}mm`; li.className = mm <= 4 ? 'g' : mm <= 10 ? 'm' : 'b'; sfx(mm <= 4 ? 'good' : 'ok'); level.freeze = .5;
}
$('lvbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitLevel(); });

// ---- 標尺の読み: 揺れる標尺の、いちばん小さい読みを取る(後視と前視の2回) ----
export const rod = { on: false, t: 0, tilt: 0, base: [1, 1], reads: [], freeze: 0, done: null };
export function startRod(name, bs, fs) {
  Object.assign(rod, { on: true, t: Math.random() * 6, base: [bs, fs], reads: [], freeze: 0 });
  $('rodname').textContent = name; $('rreads').replaceChildren(el('li', '', '後視(基準のほう)'), el('li', '', '前視(測る点)')); $('rod').hidden = false; $('rodbtn').focus({ preventScroll: true });
  return new Promise(r => rod.done = r);
}
const reading = () => rod.base[Math.min(rod.reads.length, 1)] + rod.tilt ** 2 * .06;
function drawRod(v) {
  const c = $('rodcv'), g = c.getContext('2d'), W = c.width, H = c.height, k = 1500; g.fillStyle = '#12201c'; g.fillRect(0, 0, W, H);
  g.save(); g.beginPath(); g.arc(W / 2, H / 2, H * .49, 0, 7); g.clip(); const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#d6e6e4'); sky.addColorStop(1, '#a8c48a'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.translate(W / 2, H / 2); g.rotate(rod.tilt * .09); g.fillStyle = '#fffdf4'; g.fillRect(-62, -H, 124, H * 2);   // 1cm目盛の標尺
  const lo = Math.floor((v - .2) * 100), hi = Math.ceil((v + .2) * 100); g.textAlign = 'left'; g.textBaseline = 'middle';
  for (let i = lo; i <= hi; i++) { const y = (v - i / 100) * k, dm = Math.floor(i / 10), red = Math.floor(i / 100) % 2; g.fillStyle = red ? '#c42a1b' : '#1d1a16'; if (((i % 2) + 2) % 2 === 0) g.fillRect(-62 + (i % 10 < 5 ? 0 : 26), y - k / 100, i % 10 === 0 ? 56 : 36, k / 100); if (i % 10 === 0) { g.font = '700 44px sans-serif'; g.fillText((dm / 10).toFixed(1), -2, y - 26); g.fillRect(-62, y - 1.5, 124, 3); } }
  g.restore(); g.strokeStyle = '#14100c'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - H * .49, H / 2); g.lineTo(W / 2 + H * .49, H / 2); g.moveTo(W / 2, 12); g.lineTo(W / 2, H - 12); for (const y of [-80, 80]) { g.moveTo(W / 2 - 34, H / 2 + y); g.lineTo(W / 2 + 34, H / 2 + y); } g.stroke();
  g.fillStyle = '#f6f3e8'; g.font = '700 26px sans-serif'; g.textAlign = 'left'; g.fillText('読み', 636, 170); g.font = '700 50px sans-serif'; g.fillText(v.toFixed(3), 636, 218); g.font = '700 26px sans-serif'; g.fillText(rod.reads.length ? '前視' : '後視', 40, 200);
}
export function tickRod(dt) {
  if (!rod.on) return;
  if (rod.freeze > 0) { rod.freeze -= dt; if (rod.freeze <= 0 && rod.reads.length >= 2) { rod.on = false; $('rod').hidden = true; rod.done(Math.max(1, Math.round((rod.reads[0] + rod.reads[1]) / 2))); } return; }
  rod.t += dt * (1.55 + rod.reads.length * .35); rod.tilt = Math.sin(rod.t) * .85 + Math.sin(rod.t * .43 + 1) * .15; drawRod(reading());
}
export function hitRod() {
  if (!rod.on || rod.freeze > 0) return; const i = rod.reads.length, mm = Math.round(rod.tilt ** 2 * 60), li = $('rreads').children[i];
  li.textContent = `${i ? '前視' : '後視'} ${reading().toFixed(3)}　誤差${mm}mm`; li.className = mm <= 3 ? 'g' : mm <= 8 ? 'm' : 'b'; rod.reads.push(mm); sfx(mm <= 3 ? 'good' : 'ok'); rod.freeze = .7;
}
$('rodbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitRod(); });

// ---- 杭を抜く: いちばん傾いた瞬間に押すと、よくゆるむ ----
export const tug = { on: false, t: 0, lean: 0, loose: 0, n: 0, freeze: 0, done: null };
export function startTug(name) {
  Object.assign(tug, { on: true, t: Math.random() * 6, loose: 0, n: 0, freeze: 0 });
  $('tugname').textContent = name; $('treads').replaceChildren(el('li', '', 'ゆるみ 0%'), el('li', '', '0回')); $('tug').hidden = false; $('tugbtn').focus({ preventScroll: true });
  return new Promise(r => tug.done = r);
}
function drawTug() {
  const c = $('tugcv'), g = c.getContext('2d'), W = c.width, H = c.height, gy = H * .72, a = tug.lean * (.2 + tug.loose * .3), q = tug.lean ** 2; g.fillStyle = '#234f82'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(214,232,255,.22)'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x <= W; x += 40) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 40) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  for (const s of [-1, 1]) { g.strokeStyle = q > .7 && Math.sign(tug.lean) === s ? '#ffd45e' : 'rgba(255,212,94,.4)'; g.lineWidth = 20; g.beginPath(); g.arc(W / 2, gy, 236, -Math.PI / 2 + s * ((.2 + tug.loose * .3) * .82), -Math.PI / 2 + s * ((.2 + tug.loose * .3) * 1.05 + .06), s < 0); g.stroke(); }
  g.save(); g.translate(W / 2, gy + tug.loose * -14); g.rotate(a); g.fillStyle = '#a27c54'; g.fillRect(-34, -210, 68, 300); g.fillStyle = '#d5301f'; g.fillRect(-36, -210, 72, 58); g.fillStyle = '#4a4a4a'; g.fillRect(-36, -66, 72, 14); g.fillStyle = '#7d5c3b'; g.fillRect(14, -152, 20, 86); g.fillRect(14, -52, 20, 142); g.restore();
  g.fillStyle = '#7fae48'; g.fillRect(0, gy, W / 2 - 46 - tug.loose * 26, H); g.fillRect(W / 2 + 46 + tug.loose * 26, gy, W, H); g.fillStyle = '#7a5a3c'; g.fillRect(0, gy + 18, W / 2 - 46 - tug.loose * 20, H); g.fillRect(W / 2 + 46 + tug.loose * 20, gy + 18, W, H); g.fillStyle = '#5b4029'; g.fillRect(0, H - 26, W, 26);
}
export function tickTug(dt) {
  if (!tug.on) return;
  if (tug.freeze > 0) { tug.freeze -= dt; if (tug.freeze <= 0 && tug.loose >= 1) { tug.on = false; $('tug').hidden = true; tug.done(tug.n); } return; }
  tug.t += dt * (2 + tug.loose * 1.1); tug.lean = Math.sin(tug.t) * .92 + Math.sin(tug.t * .47 + 1) * .08; drawTug();
}
export function hitTug() {
  if (!tug.on || tug.freeze > 0) return; const q = tug.lean ** 2, [a, b] = $('treads').children; tug.loose = Math.min(1, tug.loose + .04 + q * .38); tug.n++;
  a.textContent = `ゆるみ ${Math.round(tug.loose * 100)}%`; b.textContent = `${tug.n}回`; a.className = q > .7 ? 'g' : q > .35 ? 'm' : 'b'; sfx(q > .7 ? 'good' : 'build'); tug.freeze = .3; drawTug();
}
$('tugbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitTug(); });

// ---- 橋の設計台 ----
export function design(S, span, depth) {
  return new Promise(res => {
    const p = $('design'), list = $('cards'); $('span').textContent = span.toFixed(1); $('depth').textContent = depth;
    list.replaceChildren(...Object.entries(BRIDGES).map(([k, b]) => {
      const c = el('article'), ok = Object.entries(b.need).every(([i, n]) => S[i] >= n);
      c.innerHTML = `<svg viewBox="0 0 200 84" aria-hidden="true"><path class="rock" d="M0 26H28L46 84H0ZM200 26H172L154 84H200Z"/><path class="river" d="M43 76H157L154 84H46Z"/>${{ girder: '<path class="st" d="M26 25H174M76 25L70 82M76 25L82 82M124 25L118 82M124 25L130 82M73 52H79M121 52H127"/>', arch: '<path class="fl" d="M26 24Q100 14 174 24L165 52Q100 -2 35 52Z"/>', rope: '<path class="st" d="M34 26V4M166 26V4M8 26L34 5Q100 38 166 5L192 26M34 26Q100 40 166 26"/><path class="th" d="M50 11V29M67 17V31M84 21V32M100 22V33M116 21V32M133 17V31M150 11V29"/>' }[k]}</svg>`;
      c.append(el('h3', '', b.name), el('p', '', b.look));
      const u = el('ul'); u.append(el('li', 'up', b.good), el('li', 'dn', b.bad), el('li', 'gf', `架けると${b.gift}`)); c.append(u);
      const need = el('div', 'need'); for (const [i, n] of Object.entries(b.need)) need.append(el('span', S[i] >= n ? 'ok' : 'ng', `${ITEM[i]} ${S[i]}/${n}`)); c.append(need);
      const bt = el('button', '', ok ? 'この橋を架ける' : '材料が足りない'); bt.disabled = !ok; bt.dataset.v = k; bt.onclick = () => { p.hidden = true; res(k); }; c.append(bt); return c;
    }));
    p.hidden = false; $('dsclose').onclick = () => { p.hidden = true; res(null); };
  });
}
