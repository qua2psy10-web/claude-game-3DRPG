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
    const p = $('ask'); let armed = false; p.onpointerdown = () => { armed = true; }; p.replaceChildren();   // 「話す」を押した指を離しただけで、下に出た選択肢まで押されないようにする
    if (title) p.append(el('p', 'q', title));
    options.forEach(([v, label, note]) => { const b = el('button', '', label); b.dataset.v = v; if (note) b.append(el('small', '', note)); b.onclick = e => { if (e.detail && !armed) return; sfx('ok'); p.hidden = true; res(v); }; p.append(b); });
    p.hidden = false; p.querySelector('button').focus({ preventScroll: true });
  });
}
let toastT;
export function toast(text) { const t = $('toast'); t.textContent = fill(text); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
export async function banner(title, sub = '', ms = 2400) { if (!$('boss').hidden) ui.how = sub; $('bt').textContent = title; $('bs').textContent = sub; $('banner').classList.add('on'); await wait(ui.fast ? 1 : ms); $('banner').classList.remove('on'); }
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

// ---- 高さの印: 上下する赤い札を、言われた高さで止める。物差しは町(青)と島(赤)で48cmずれている ----
export const mark = { on: false, t: 0, v: 4, freeze: 0, done: null, miss: 0 };
export const MKOFF = .48;
// q: {zero:'town'|'isle', v:言われた高さ, show:['town','isle']}。戻り値は {mm, miss}
export function startMark(name, q) {
  Object.assign(mark, { on: true, t: Math.random() * 6, q, goal: q.zero === 'town' ? q.v : q.v + MKOFF, freeze: 0, miss: 0, ok: 0, view: (Math.random() - .5) * .3 }); $('mkname').textContent = name; const b = el('b', q.zero === 'isle' ? 'r' : '', `${q.zero === 'isle' ? '島' : '町'}の ${q.v.toFixed(3)}`); $('mkq').replaceChildren(b, ' の高さで止める'); const li = $('mkreads').firstElementChild; li.textContent = '青は町の目盛り、赤は島の目盛り'; li.className = ''; $('mk').hidden = false; mark.v = 4.24; drawMark(); $('mkbtn').focus({ preventScroll: true });
  return new Promise(r => mark.done = r);
}
function drawMark() {
  const c = $('mkcv'), g = c.getContext('2d'), W = c.width, H = c.height, k = 300, mid = 4.24 + mark.view, y = v => H / 2 - (v - mid) * k; const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#cfdfe0'); s.addColorStop(1, '#a9bfb9'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  g.fillStyle = '#c3ae84'; for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { g.beginPath(); g.ellipse(j * 104 + (i % 2) * 52 - 20, H + 8 - i * 26, 50, 13, 0, 0, 7); g.fillStyle = ['#c9b68c', '#bda97e', '#d3c39b'][(i + j) % 3]; g.fill(); }
  const staff = (x, off, col, label) => { g.fillStyle = '#fffdf4'; g.fillRect(x - 62, 0, 124, H); g.strokeStyle = '#26231d'; g.lineWidth = 3; g.strokeRect(x - 62, -4, 124, H + 8); g.fillStyle = col; for (let i = 26; i <= 56; i++) { const v = i / 10, yy = y(v + off); if (yy < -30 || yy > H + 30) continue; const big = i % 5 === 0; g.fillRect(x - 62, yy - 2.5, big ? 58 : 34, 5); if (i % 5 === 0) { g.font = `800 ${i % 10 ? 28 : 38}px sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(v.toFixed(1), x + 2, yy); } } g.fillRect(x - 62, 0, 124, 40); g.fillStyle = '#fff'; g.font = '800 27px sans-serif'; g.textAlign = 'center'; g.fillText(label, x, 21); };
  const both = mark.q.show.length > 1; if (mark.q.show.includes('town')) staff(both ? 300 : 420, 0, '#1f6f9a', '町'); if (mark.q.show.includes('isle')) staff(both ? 540 : 420, MKOFF, '#c8402c', '島');
  const yy = y(mark.v); g.fillStyle = mark.freeze > 0 ? mark.ok ? '#174a39' : '#777' : '#d5301f'; g.fillRect(150, yy - 4, W - 300, 8); for (const [x, d] of [[150, 1], [W - 150, -1]]) { g.beginPath(); g.moveTo(x + d * 34, yy); g.lineTo(x - d * 12, yy - 24); g.lineTo(x - d * 12, yy + 24); g.closePath(); g.fill(); }
}
export function tickMark(dt) {
  if (!mark.on) return;
  if (mark.freeze > 0) { mark.freeze -= dt; if (mark.freeze <= 0 && mark.ok) { mark.on = false; $('mk').hidden = true; mark.done({ mm: mark.ok, miss: mark.miss }); } return; }
  mark.t += dt; mark.v = 4.24 + Math.sin(mark.t * .95) * .5 + Math.sin(mark.t * .41 + 1) * .05; drawMark();
}
export function hitMark() {
  if (!mark.on || mark.freeze > 0) return; const e = mark.v - mark.goal, mm = Math.max(1, Math.round(Math.abs(e) * 1000)), li = $('mkreads').firstElementChild, other = Math.abs(Math.abs(e) - MKOFF) < .09;
  if (mm <= 80) { mark.ok = mm; li.textContent = `誤差 ${mm}mm　${mm <= 15 ? '見事な精度だ' : mm <= 40 ? '十分な精度だ' : '粗いが、使える'}`; li.className = mm <= 15 ? 'g' : mm <= 40 ? 'm' : 'b'; sfx(mm <= 40 ? 'good' : 'ok'); mark.freeze = .9; }
  else { mark.miss++; li.textContent = other ? '48cm違う。もう片方のゼロで読んでいる' : `${Math.round(mm / 10)}cm ${e > 0 ? '高い' : '低い'}。もう一度`; li.className = 'b'; sfx('hurt'); mark.freeze = .8; }
  drawMark();
}
// ---- 割れ目を測る: 印の間が一寸になった瞬間に押す。同じ一寸でも、回を追うごとに早くひらく ----
export const gauge = { on: false, gap: 0, freeze: 0, done: null, miss: 0, ok: false };
export function startGauge(name, r) {   // r: {t, end, h: 一寸にかかった時間, sec: 画面での秒数}
  Object.assign(gauge, { on: true, gap: -.18, r, freeze: 0, miss: 0, ok: false }); $('ggname').textContent = name; const li = $('ggreads').firstElementChild; li.textContent = `${r.t}、早まわし`; li.className = ''; $('gg').hidden = false; drawGauge(); $('ggbtn').focus({ preventScroll: true }); return new Promise(d => gauge.done = d);
}
function drawGauge() {
  const c = $('ggcv'), g = c.getContext('2d'), W = c.width, H = c.height, k = 330, x0 = 190, v = Math.max(0, gauge.gap), x1 = x0 + v * k, jag = (x, s) => { g.beginPath(); g.moveTo(s < 0 ? 0 : W, 0); g.lineTo(x, 0); for (let y = 0; y <= H; y += 25) g.lineTo(x + Math.sin(y * .31) * 9 + Math.sin(y * .13) * 7, y); g.lineTo(s < 0 ? 0 : W, H); g.closePath(); g.fill(); };
  g.fillStyle = '#1c130c'; g.fillRect(0, 0, W, H); g.fillStyle = '#a0805a'; jag(x0, -1); g.fillStyle = '#93744f'; jag(x1, 1); g.fillStyle = '#7f9a5644'; for (let i = 0; i < 26; i++) { const x = (i * 137) % W; if (x < x0 - 30 || x > x1 + 30) g.fillRect(x, (i * 89) % H, 22, 7); }
  g.fillStyle = '#fbf6e8'; g.fillRect(x0 - 40, 26, W - x0 - 60, 74); g.fillStyle = '#26231d'; for (let i = 0; i <= 14; i++) { const x = x0 + i * k / 10; g.fillRect(x - 1.5, 26, 3, i % 5 ? 26 : 42); } g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0', x0, 84); g.fillText('五分', x0 + k / 2, 84);
  g.fillStyle = '#d5301f'; g.fillRect(x0 + k - 3, 26, 6, H - 60); g.fillRect(x0 + k - 44, 100, 88, 38); g.fillStyle = '#fff'; g.fillText('一寸', x0 + k, 120);
  for (const [x, s] of [[x0, -1], [x1, 1]]) { g.fillStyle = '#26231d'; g.beginPath(); g.moveTo(x, 236); g.lineTo(x + s * 62, 208); g.lineTo(x + s * 62, 264); g.closePath(); g.fill(); g.fillRect(x + s * 31 - 31, 228, 62, 16); }
  g.fillStyle = '#26231dcc'; g.fillRect(W - 268, H - 82, 252, 66); g.fillStyle = gauge.ok ? '#ffd45e' : '#fff'; g.font = '800 38px sans-serif'; const h = gauge.ok ? gauge.r.h : v * gauge.r.h; g.fillText(`${h >= 1 ? Math.floor(h + .001) : 0}時間${gauge.ok ? '' : String(Math.floor(h % 1 * 6) * 10).padStart(2, '0') + '分'}`, W - 142, H - 48);
}
export function tickGauge(dt) {
  if (!gauge.on) return; if (gauge.freeze > 0) { gauge.freeze -= dt; if (gauge.freeze <= 0) { if (gauge.ok) { gauge.on = false; $('gg').hidden = true; gauge.done({ miss: gauge.miss }); } else gauge.gap = -.18; } return; }
  gauge.gap += dt / gauge.r.sec; if (gauge.gap > 1.42) { gauge.gap = -.18; } drawGauge();
}
export function hitGauge() {
  if (!gauge.on || gauge.freeze > 0) return; const e = gauge.gap - 1, li = $('ggreads').firstElementChild; gauge.ok = Math.abs(e) <= .13; if (gauge.ok) { li.textContent = `${gauge.r.end}で、一寸。${gauge.r.h}時間かかった`; li.className = 'g'; sfx('good'); gauge.freeze = 1.3; } else { gauge.miss++; li.textContent = e < 0 ? 'まだ一寸に足りない。もう一度' : '一寸を通りすぎた。もう一度'; li.className = 'b'; sfx('hurt'); gauge.freeze = .9; } drawGauge();
}
$('ggbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitGauge(); });

// ---- 潮を読む: 波で水ぎわが上下する。赤い線が、上と下のまん中に来たら押す ----
export const shio = { on: false, t: 0, y: 0, freeze: 0, done: null, mm: 0, miss: 0 };
export function startShio(name, o = {}) {   // o: {v: 目盛りのまん中の値, night: 夜の色, amp: 波の大きさ(m), faded: 目盛りの塗りがはげている}
  Object.assign(shio, { on: true, t: Math.random() * 3, freeze: 0, mm: 0, miss: 0, o: { v: 0, amp: .16, ...o }, hi: 0, lo: 0 }); $('shname').textContent = name; const li = $('shreads').firstElementChild; li.textContent = '波が上と下で折りかえすのを見る'; li.className = ''; $('sh').hidden = false; drawShio(); $('shbtn').focus({ preventScroll: true }); return new Promise(d => shio.done = d);
}
const swell = t => Math.sin(t) * .86 + Math.sin(t * 2.3 + 1) * .14;
function drawShio() {
  const c = $('shcv'), g = c.getContext('2d'), W = c.width, H = c.height, k = 700, mid = H * .52, { v, night, faded, amp } = shio.o, y0 = mid - shio.y * k; const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, night ? '#101c30' : '#cfe3e6'); s.addColorStop(1, night ? '#22384f' : '#f0e6cf'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  if (night) { g.fillStyle = '#f7efcf'; g.beginPath(); g.arc(W - 110, 74, 34, 0, 7); g.fill(); g.fillStyle = '#ffd27a'; for (let i = 0; i < 9; i++) g.fillRect(40 + i * 27 + (i % 3) * 7, 108 + (i % 2) * 9, 7, 7); }
  g.fillStyle = '#6b4a31'; g.fillRect(W / 2 - 76, 0, 152, H); g.fillStyle = '#fffdf4'; g.fillRect(W / 2 - 66, 0, 132, H);
  g.textBaseline = 'middle'; g.textAlign = 'left'; for (let i = -14; i <= 14; i++) { const q = Math.round((v + i * .02) * 50) / 50, yy = mid - (q - v) * k, big = Math.round(q * 50) % 5 === 0; if (yy < -20 || yy > H + 20) continue; g.fillStyle = i % 2 ? '#1f6f9a' : '#26231d'; g.globalAlpha = faded && (i * 7 + 21) % 5 < 2 ? .22 : 1; g.fillRect(W / 2 - 66, yy - 3, big ? 62 : 36, 6); if (big) { g.font = '800 30px sans-serif'; g.fillText(q.toFixed(1), W / 2 + 8, yy); } g.globalAlpha = 1; }
  const wave = (dy, col, al) => { g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, y0 + dy + Math.sin(x * .021 + shio.t * 1.7 + dy) * 5 * (Math.abs(x - W / 2) > 70 ? 1 : .15)); g.lineTo(W, H); g.fill(); g.globalAlpha = 1; }; wave(0, night ? '#2a6486' : '#4f9fb0', .82); wave(26, night ? '#1b4a68' : '#3b87a0', .55);
  const line = (yy, col, w, x0) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, yy); g.lineTo(W - x0, yy); g.stroke(); }; for (const e of [1, -1]) { const yy = mid - e * amp * k; g.setLineDash([14, 10]); line(yy, night ? '#dfe9f3aa' : '#26231d88', 3, 120); g.setLineDash([]); g.fillStyle = night ? '#dfe9f3' : '#26231d'; g.font = '700 24px sans-serif'; g.textAlign = 'right'; g.fillText(e > 0 ? '上' : '下', 104, yy); }
  line(y0, shio.freeze > 0 ? (shio.mm <= 40 ? '#ffd45e' : '#999') : '#ff4a2c', 7, 130); g.fillStyle = '#ff4a2c'; for (const x of [130, W - 130]) { g.beginPath(); g.arc(x, y0, 11, 0, 7); g.fill(); }
}
export function tickShio(dt) {
  if (!shio.on) return; if (shio.freeze > 0) { shio.freeze -= dt; if (shio.freeze <= 0 && shio.mm <= 60) { shio.on = false; $('sh').hidden = true; shio.done(shio.mm); } return; }
  shio.t += dt * 2.1; shio.y = swell(shio.t) * shio.o.amp; drawShio();
}
export function hitShio() {
  if (!shio.on || shio.freeze > 0) return; const e = shio.y, li = $('shreads').firstElementChild; shio.mm = Math.max(1, Math.round(Math.abs(e) * 1000 * .75)); const ok = shio.mm <= 60; if (ok) { li.textContent = `ずれ ${shio.mm}mm　${shio.mm <= 12 ? '見事な読みだ' : shio.mm <= 32 ? '十分な読みだ' : '粗いが、使える'}`; li.className = shio.mm <= 12 ? 'g' : shio.mm <= 32 ? 'm' : 'b'; } else { shio.miss++; li.textContent = e > 0 ? '波の山だった。もう一度' : '波の谷だった。もう一度'; li.className = 'b'; }
  sfx(ok ? shio.mm <= 32 ? 'good' : 'ok' : 'hurt'); shio.freeze = ok ? .9 : .7; drawShio();
}
$('shbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitShio(); });

// ---- ゆらぎごしに読む: ゆらぎがおさまった瞬間に押す ----
export const kage = { on: false, t: 0, amp: 1, reads: [], base: [1, 1], freeze: 0, done: null, miss: 0 };
let kgStaff = null;
function staffArt(q, v, k, mid, r) {   // ポルの目盛り。mid の高さに v が来るように描く
  q.fillStyle = '#fffdf4'; q.fillRect(60, 0, 150, q.canvas.height); q.textAlign = 'left'; q.textBaseline = 'middle'; const lo = Math.floor((v - r) * 100), hi = Math.ceil((v + r) * 100);
  for (let j = lo; j <= hi; j++) { const y = mid + (v - j / 100) * k; q.fillStyle = Math.floor(j / 100) % 2 ? '#c42a1b' : '#1d1a16'; if (((j % 2) + 2) % 2 === 0) q.fillRect(60 + (j % 10 < 5 ? 0 : 28), y - k / 100, 40, k / 100); if (j % 10 === 0) { q.font = '800 48px sans-serif'; q.fillText((j / 100).toFixed(1), 122, y - 26); q.fillRect(60, y - 1.5, 150, 3); } }
}
export function startKage(name, base, tags) {   // base: 目盛りの読み tags: その見出し
  Object.assign(kage, { on: true, t: Math.random() * 6, reads: [], base, freeze: 0, miss: 0, o: { tags } }); $('kgname').textContent = name; $('kgreads').replaceChildren(...kage.o.tags.map(t => el('li', '', t))); $('kg').hidden = false; drawKage(); $('kgbtn').focus({ preventScroll: true }); return new Promise(d => kage.done = d);
}
const kgAmp = t => Math.min(1, Math.max(0, .5 + .62 * Math.sin(t * 1.05) + .16 * Math.sin(t * 2.3 + 1)));
function drawKage() {
  const c = $('kgcv'), g = c.getContext('2d'), W = c.width, H = c.height, i = Math.min(kage.reads.length, kage.base.length - 1), v = kage.base[i], k = 1500, a = kage.amp; kgStaff ||= document.createElement('canvas');
  if (kgStaff.v !== v) { kgStaff.v = v; kgStaff.width = 300; kgStaff.height = H + 120; staffArt(kgStaff.getContext('2d'), v, k, (H + 120) / 2, .2); }
  g.fillStyle = '#12201c'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.arc(W / 2, H / 2, H * .49, 0, 7); g.clip(); const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#dfe6da'); s.addColorStop(.62, '#e8d9b2'); s.addColorStop(1, '#cdb78c'); g.fillStyle = s; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 5) { const dx = Math.sin(y * .05 + kage.t * 7) * 30 * a * a + Math.sin(y * .13 - kage.t * 9) * 12 * a, dy = Math.sin(y * .024 + kage.t * 5) * 34 * a; g.drawImage(kgStaff, 0, Math.max(0, 60 + y + dy), 300, 6, W / 2 - 135 + dx, y, 300, 6); }
  g.globalAlpha = .3 * a; g.fillStyle = '#fff3cf'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; g.restore();
  g.strokeStyle = '#14100c'; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - H * .49, H / 2); g.lineTo(W / 2 + H * .49, H / 2); g.moveTo(W / 2, 12); g.lineTo(W / 2, H - 12); g.stroke(); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f6f3e8'; g.font = '700 26px sans-serif'; g.fillText(kage.o.tags[i], 26, 60); g.fillText('ゆらぎ', 660, 118); g.fillText('読み', 660, 268); g.font = '700 46px sans-serif'; g.fillText(a < .3 ? v.toFixed(3) : '?.???', 640, 318);
  g.fillStyle = '#3a4a44'; g.fillRect(660, 136, 130, 24); g.fillStyle = a < .3 ? '#7fd08a' : a < .55 ? '#e0bd62' : '#e8683a'; g.fillRect(660, 136, Math.max(6, 130 * a), 24); g.strokeStyle = '#f6f3e8'; g.lineWidth = 2; g.strokeRect(660, 136, 130, 24); g.beginPath(); g.moveTo(660 + 39, 130); g.lineTo(660 + 39, 166); g.stroke();
}
export function tickKage(dt) {
  if (!kage.on) return; if (kage.freeze > 0) { kage.freeze -= dt; if (kage.freeze <= 0 && kage.reads.length >= kage.base.length) { kage.on = false; $('kg').hidden = true; kage.done(Math.max(1, Math.round(kage.reads.reduce((a, b) => a + b, 0) / kage.reads.length))); } return; }
  kage.t += dt * (1.5 + kage.reads.length * .2); kage.amp = kgAmp(kage.t); drawKage();
}
export function hitKage() {
  if (!kage.on || kage.freeze > 0) return; const i = kage.reads.length, li = $('kgreads').children[i], mm = Math.max(1, Math.round(kage.amp * 22)), ok = kage.amp < .55;
  if (ok) { li.textContent = `${kage.o.tags[i]} ${kage.base[i].toFixed(3)}　ずれ${mm}mm`; li.className = mm <= 4 ? 'g' : mm <= 8 ? 'm' : 'b'; kage.reads.push(mm); } else { kage.miss++; li.textContent = 'ゆれて読めない。おさまるのを待つ'; li.className = 'b'; } sfx(ok ? mm <= 4 ? 'good' : 'ok' : 'hurt'); kage.freeze = ok ? .8 : .5;
}
$('kgbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitKage(); });

// ---- 野帳の余白: 三つの点を通る線を下まで延ばし、くずれる時刻を読む。横は朝四時からの時間、縦は一寸にかかった時間 ----
export const margin = { on: false, end: 30, freeze: 0, done: null, miss: 0, ok: false };
const MGP = [[0, 24], [12, 12], [18, 6]], mgx = t => 92 + t * 21.6, mgy = h => 46 + (24 - h) * 12.6, mgAt = t => 24 * (1 - t / margin.end), mgHit = ([t, h]) => Math.abs(mgAt(t) - h) < .45;
const clockAt = t => { const m = Math.round((t + 4) * 6) * 10, h = Math.floor(m / 60) % 24; return `${h < 4 ? '夜中' : h < 10 ? '朝' : h < 12 ? '昼まえ' : h < 16 ? '昼' : h < 19 ? '夕方' : '夜'}の${h > 12 ? h - 12 : h}時${m % 60 ? m % 60 + '分' : ''}`; };
export function startMargin() { Object.assign(margin, { on: true, end: 31, freeze: 0, miss: 0, ok: false, drag: false }); const li = $('mgreads').firstElementChild; li.textContent = '赤い丸をつまんで動かす'; li.className = ''; $('mg').hidden = false; drawMargin(); $('mgbtn').focus({ preventScroll: true }); return new Promise(d => margin.done = d); }
export function moveMargin(t) { if (!margin.on || margin.freeze > 0) return; margin.end = Math.min(33, Math.max(19.5, t)); drawMargin(); }
function drawMargin() {
  const c = $('mgcv'), g = c.getContext('2d'), W = c.width, H = c.height, y0 = mgy(0); g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a9c6cc88'; g.lineWidth = 1.5; g.beginPath(); for (let t = 0; t <= 33; t += 2) { g.moveTo(mgx(t), 24); g.lineTo(mgx(t), y0); } for (let h = 0; h <= 24; h += 3) { g.moveTo(92, mgy(h)); g.lineTo(W - 20, mgy(h)); } g.stroke();
  g.strokeStyle = '#26231d'; g.lineWidth = 4; g.beginPath(); g.moveTo(92, 20); g.lineTo(92, y0); g.lineTo(W - 16, y0); g.stroke(); g.fillStyle = '#26231d'; g.font = '700 24px sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'right'; for (const h of [24, 12, 6]) g.fillText(h, 72, mgy(h)); g.textAlign = 'center'; for (const [t, s] of [[0, '朝4時'], [12, '夕4時'], [18, '夜10時']]) g.fillText(s, mgx(t) + (t ? 0 : 6), y0 + 26);
  g.fillStyle = '#6b655a'; g.font = '600 22px sans-serif'; g.textAlign = 'right'; g.fillText('たて: 一寸ひらくのに、かかった時間', W - 22, 42);
  const [x1, y1] = [mgx(margin.end), y0]; g.strokeStyle = margin.ok ? '#174a39' : '#d5301f'; g.lineWidth = 6; g.setLineDash([]); g.beginPath(); g.moveTo(mgx(0), mgy(24)); g.lineTo(mgx(18), mgy(mgAt(18))); g.stroke(); g.setLineDash([16, 11]); g.beginPath(); g.moveTo(mgx(18), mgy(mgAt(18))); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]);
  for (const p of MGP) { const on = mgHit(p); g.beginPath(); g.arc(mgx(p[0]), mgy(p[1]), 13, 0, 7); g.fillStyle = on ? '#ffd45e' : '#fff'; g.fill(); g.strokeStyle = '#26231d'; g.lineWidth = 5; g.stroke(); }
  g.beginPath(); g.arc(x1, y1, 19, 0, 7); g.fillStyle = margin.ok ? '#174a39' : '#d5301f'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); const s = clockAt(margin.end); g.font = '800 30px sans-serif'; const w = g.measureText(s).width + 28, bx = Math.min(W - w - 6, x1 - w / 2); g.fillStyle = '#26231d'; g.fillRect(bx, y1 + 34, w, 46); g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(s, bx + w / 2, y1 + 58);
}
export function tickMargin(dt) { if (margin.on && margin.freeze > 0) { margin.freeze -= dt; if (margin.freeze <= 0 && margin.ok) { margin.on = false; $('mg').hidden = true; margin.done({ miss: margin.miss }); } } }
export function hitMargin() {
  if (!margin.on || margin.freeze > 0) return; const e = margin.end - 24, li = $('mgreads').firstElementChild; margin.ok = Math.abs(e) <= .75; if (margin.ok) { margin.end = 24; li.textContent = '三つの点を通った。朝の四時に、行き当たる'; li.className = 'g'; sfx('settle'); margin.freeze = 1.6; } else { margin.miss++; li.textContent = e > 0 ? '線が、点の上を通っている。もう少し左へ' : '線が、点の下を通っている。もう少し右へ'; li.className = 'b'; sfx('hurt'); margin.freeze = .5; } drawMargin();
}
$('mgbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitMargin(); });
{ const c = $('mgcv'), to = e => { const r = c.getBoundingClientRect(); moveMargin(((e.clientX - r.left) / r.width * c.width - 92) / 21.6); }; c.addEventListener('pointerdown', e => { e.preventDefault(); margin.drag = true; c.setPointerCapture?.(e.pointerId); to(e); }); c.addEventListener('pointermove', e => { if (margin.drag) to(e); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { margin.drag = false; }); }
$('mkbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitMark(); });

// ---- 町の絵地図と、赤鉛筆 ----
export const red = { on: false, pen: false, k: 0, draw: null, done: null };
const redView = (name, text, draw) => { red.on = true; red.draw = draw; $('rdname').textContent = name; $('rdtext').textContent = fill(text); $('rd').hidden = false; document.body.classList.add('cut'); draw($('rdcv').getContext('2d'), 840, 440, red.k); };
const redBtns = (list, fn) => $('rdbtns').replaceChildren(...list.map(([v, label, cls]) => { const b = el('button', cls || '', label); b.dataset.v = v; b.onclick = () => fn(v); return b; }));
export const closeRed = () => { red.on = red.pen = false; $('rd').hidden = true; $('rdcv').classList.remove('pen'); };
// 地図を見て、選ぶ。opts: [[値, 見出し, 見た目]]
export function redAsk(name, text, draw, opts) { red.k = 0; return new Promise(res => { redView(name, text, draw); redBtns(opts, v => { sfx('ok'); closeRed(); res(v); }); $('rdbtns').firstElementChild.focus({ preventScroll: true }); }); }
// 赤い線を引く。指で左から右へなぞる。ボタンでも引ける
export function redLine(name, text, draw) {
  red.k = 0; return new Promise(res => {
    redView(name, text, draw); red.pen = true; $('rdcv').classList.add('pen'); let end = false; const to = k => { if (end || k <= red.k) return; red.k = Math.min(1, k); draw($('rdcv').getContext('2d'), 840, 440, red.k); if (Math.random() < .3) sfx('tick'); if (red.k >= 1) { end = true; red.pen = false; sfx('good'); setTimeout(() => { closeRed(); res(); }, ui.fast ? 1 : 650); } }; red.to = to;
    redBtns([['line', '赤い線を引く', 'r']], () => { if (ui.fast) return to(1); let k = red.k; const iv = setInterval(() => { k += .07; to(k); if (k >= 1 || end) clearInterval(iv); }, 25); });
  });
}
{ const c = $('rdcv'); let x0 = null, k0 = 0; const X = e => { const r = c.getBoundingClientRect(); return (e.clientX - r.left) / r.width; }; c.addEventListener('pointerdown', e => { if (!red.pen) return; e.preventDefault(); x0 = X(e); k0 = red.k; try { c.setPointerCapture(e.pointerId); } catch { /* 無視してよい */ } }); c.addEventListener('pointermove', e => { if (red.pen && x0 != null) red.to(k0 + (X(e) - x0) / .34); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { x0 = null; }); }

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

// ---- 自分で目盛りを読む: 十字線の所の数を三つから選ぶ ----
export const yomu = { on: false, t: 0, v: 1, miss: 0, done: null, dark: false };
export function startYomu(name, v, opts, dark = false) {
  Object.assign(yomu, { on: true, t: 0, v, miss: 0, dark }); $('ymname').textContent = name; const u = $('ymopts'); u.replaceChildren(...opts.map(o => { const b = el('button', '', o.toFixed(2)); b.dataset.v = o; b.onclick = () => pickYomu(o, b); return b; })); $('ymsay').textContent = '数字の下の線から上へ、一目が一センチ'; $('ym').hidden = false; drawYomu(); u.firstElementChild.focus({ preventScroll: true }); return new Promise(d => yomu.done = d);
}
function pickYomu(o, b) {
  if (!yomu.on || b.disabled || yomu.t < .35) return; if (Math.abs(o - yomu.v) < .001) { yomu.on = false; $('ym').hidden = true; sfx('good'); yomu.done(yomu.miss); return; } yomu.miss++; b.disabled = true; sfx('hurt'); $('ymsay').textContent = o > yomu.v ? 'もっと下だ。十字線の所を、もう一度' : 'もっと上だ。十字線の所を、もう一度';
}
function scope(g, W, H, dark, fn, tag) {   // 望遠鏡の丸い窓
  g.fillStyle = '#12201c'; g.fillRect(0, 0, W, H); const cx = tag ? W * .36 : W / 2, r = H * .49; g.save(); g.beginPath(); g.arc(cx, H / 2, r, 0, 7); g.clip(); const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, dark ? '#0f1a2a' : '#e9dcae'); s.addColorStop(1, dark ? '#1d2c3c' : '#b9b48a'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.save(); fn(cx); g.restore(); if (dark) { const q = g.createRadialGradient(cx, H / 2, 40, cx, H / 2, r); q.addColorStop(0, 'rgba(255,190,90,.12)'); q.addColorStop(1, 'rgba(6,12,24,.72)'); g.fillStyle = q; g.fillRect(0, 0, W, H); } g.restore(); g.strokeStyle = dark ? '#ffd27a' : '#14100c'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - r, H / 2); g.lineTo(cx + r, H / 2); g.moveTo(cx, 10); g.lineTo(cx, H - 10); g.stroke(); return cx + r;
}
function strip(g, cx, H, v, k, r) { let c = strip.c ||= document.createElement('canvas'); if (c.width !== 300 || c.height !== H) { c.width = 300; c.height = H; } const q = c.getContext('2d'); q.clearRect(0, 0, 300, H); staffArt(q, v, k, H / 2, r); g.drawImage(c, cx - 135, 0); }
function drawYomu() {
  const c = $('ymcv'), g = c.getContext('2d'), W = c.width, H = c.height; scope(g, W, H, yomu.dark, cx => { g.translate(Math.sin(yomu.t * 1.7) * 7 + Math.sin(yomu.t * 4.1) * 2, 0); strip(g, cx, H, yomu.v, 1750, .14); });
}
export function tickYomu(dt) { if (!yomu.on) return; yomu.t += dt; drawYomu(); }

// ---- 「そこ！」: ポルが上下する。十字線が、いる読みに来たら声をかける ----
export const soko = { on: false, t: 0, v: 1, aim: 1, freeze: 0, mm: 0, miss: 0, done: null, dark: false };
const sokoAt = t => Math.sin(t * .9) * .062 + Math.sin(t * 2.1 + 1) * .018;
export function startSoko(name, aim, dark = false) {
  Object.assign(soko, { on: true, t: Math.random() * 6, aim, freeze: 0, mm: 0, miss: 0, dark }); soko.v = aim + sokoAt(soko.t); $('skname').textContent = name; const li = $('skreads').firstElementChild; li.textContent = `いる読みは ${aim.toFixed(2)}`; li.className = ''; $('sk').hidden = false; drawSoko(); $('skbtn').focus({ preventScroll: true }); return new Promise(d => soko.done = d);
}
function drawSoko() {
  const c = $('skcv'), g = c.getContext('2d'), W = c.width, H = c.height, off = Math.abs(soko.v - soko.aim), x = scope(g, W, H, soko.dark, cx => strip(g, cx, H, soko.v, 1750, .14), 1) + 40; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f6f3e8'; g.font = '700 28px sans-serif'; g.fillText('いる読み', x, 80); g.fillText('いまの読み', x, 220); g.font = '800 58px sans-serif'; g.fillStyle = '#ffd45e'; g.fillText(soko.aim.toFixed(2), x, 142); g.fillStyle = off < .006 ? '#7fd08a' : off < .02 ? '#e0bd62' : '#f6f3e8'; g.fillText(soko.v.toFixed(3), x, 282); g.font = '700 26px sans-serif'; g.fillStyle = '#c8d2cc'; g.fillText(off < .006 ? 'いまだ' : soko.v > soko.aim ? 'もっと上げる' : 'もっと下げる', x, 330);
}
export function tickSoko(dt) {
  if (!soko.on) return; if (soko.freeze > 0) { soko.freeze -= dt; if (soko.freeze <= 0 && soko.mm) { soko.on = false; $('sk').hidden = true; soko.done(soko.mm); } return; } soko.t += dt; soko.v = soko.aim + sokoAt(soko.t); drawSoko();
}
export function hitSoko() {
  if (!soko.on || soko.freeze > 0) return; const mm = Math.max(1, Math.round(Math.abs(soko.v - soko.aim) * 1000)), li = $('skreads').firstElementChild; if (mm <= 12) { soko.mm = mm; li.textContent = `そこ！　ずれ${mm}mm`; li.className = mm <= 4 ? 'g' : 'm'; sfx(mm <= 4 ? 'good' : 'ok'); soko.freeze = .9; } else { soko.miss++; li.textContent = `ずれ${mm}mm。${soko.aim.toFixed(2)}に来るのを待つ`; li.className = 'b'; sfx('hurt'); soko.freeze = .5; }
}
$('skbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitSoko(); });

// ---- 下げ振り: 左右の綱を引いて、柱をまっすぐにする ----
export const sage = { on: false, t: 0, L: 0, v: 0, pull: 0, hold: 0, freeze: 0, mm: 0, done: null, dir: '' };
export function startSage(name, dir) {
  Object.assign(sage, { on: true, t: 0, L: (Math.random() < .5 ? -1 : 1) * (22 + Math.random() * 12), v: 0, pull: 0, hold: 0, freeze: 0, mm: 0, dir }); $('sgname').textContent = `${name}　${dir}`; $('sg').hidden = false; drawSage(); return new Promise(d => sage.done = d);
}
export const pullSage = v => { if (sage.on) sage.pull = v; };
function drawSage() {
  const c = $('sgcv'), g = c.getContext('2d'), W = c.width, H = c.height, { L, t } = sage, ok = Math.abs(L) <= 2.2, k = 3.1, b = 366, x0 = 250, top = x0 + L * k, y0 = 52; g.fillStyle = '#dfe9e2'; g.fillRect(0, 0, W, H); g.fillStyle = '#b9c79a'; g.fillRect(0, b, W, H - b); g.lineCap = 'round';
  // 綱
  for (const s of [-1, 1]) { const on = sage.pull === s; g.strokeStyle = on ? '#d5301f' : '#a8925f'; g.lineWidth = on ? 9 : 5; g.beginPath(); g.moveTo(top + s * 24, y0 + 34); g.lineTo(x0 + s * 226, b - 6); g.stroke(); }
  g.fillStyle = '#c39a66'; g.strokeStyle = '#26231d'; g.lineWidth = 4; g.beginPath(); g.moveTo(top - 24, y0); g.lineTo(top + 24, y0); g.lineTo(x0 + 24, b); g.lineTo(x0 - 24, b); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#9a9184'; g.fillRect(x0 - 46, b, 92, 26); g.strokeRect(x0 - 46, b, 92, 26);
  // 腕木と、おもりの糸
  const px = top + 100, sw = Math.sin(t * 2.3) * 3 / (1 + t * .2); g.fillStyle = '#6b4a31'; g.fillRect(top + 20, y0 + 10, 84, 12); g.strokeStyle = ok ? '#1f7a45' : '#d5301f'; g.lineWidth = 3; g.beginPath(); g.moveTo(px, y0 + 20); g.lineTo(px + sw, b - 40); g.stroke(); g.fillStyle = '#3a4a52'; g.beginPath(); g.moveTo(px + sw - 13, b - 42); g.lineTo(px + sw + 13, b - 42); g.lineTo(px + sw, b - 8); g.fill();
  const u = 100, d = u + L, X = 520; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#26231d'; g.font = '700 28px sans-serif'; g.fillText('上のすき間', X, 74); g.fillText('下のすき間', X, 188); g.font = '800 54px sans-serif'; g.fillText((u / 10).toFixed(1) + 'cm', X, 128); g.fillStyle = ok ? '#1f7a45' : '#b3240f'; g.fillText((d / 10).toFixed(1) + 'cm', X, 242); g.font = '700 28px sans-serif'; g.fillText(ok ? 'そのまま、動かすな' : L > 0 ? '← 左の綱を引く' : '右の綱を引く →', X, 296);
  g.fillStyle = '#c9d4c4'; g.fillRect(X, 318, 270, 20); g.fillStyle = '#1f7a45'; g.fillRect(X, 318, 270 * Math.min(1, sage.hold / .8), 20); g.strokeStyle = '#26231d'; g.lineWidth = 3; g.strokeRect(X, 318, 270, 20); document.querySelectorAll('#sgbtns button').forEach(q => q.classList.toggle('on', +q.dataset.v === sage.pull));
}
export function tickSage(dt) {
  if (!sage.on) return; if (sage.freeze > 0) { sage.freeze -= dt; if (sage.freeze <= 0) { sage.on = false; $('sg').hidden = true; sage.done(sage.mm); } return; }
  sage.t += dt; sage.v += sage.pull * 62 * dt; sage.v *= Math.exp(-dt * (sage.pull ? 2 : 5)); sage.L = Math.max(-46, Math.min(46, sage.L + sage.v * dt)); sage.hold = Math.abs(sage.L) <= 2.2 && Math.abs(sage.v) < 5 && !sage.pull ? sage.hold + dt : 0; drawSage(); if (sage.hold >= .8) { sage.mm = Math.max(1, Math.round(Math.abs(sage.L))); sage.pull = 0; sage.freeze = .7; sfx('good'); }
}
for (const b of document.querySelectorAll('#sgbtns button')) { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); pullSage(+b.dataset.v); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, () => pullSage(0)); b.addEventListener('contextmenu', e => e.preventDefault()); }
const SGK = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }; addEventListener('keydown', e => { if (sage.on && SGK[e.code]) { e.preventDefault(); pullSage(SGK[e.code]); } }); addEventListener('keyup', e => { if (SGK[e.code] === sage.pull) pullSage(0); }); addEventListener('blur', () => pullSage(0));

// ---- せーの: 輪が重なる「の！」で、綱を引く ----
export const seno = { on: false, t: 0, h: 0, need: 6, n: 0, miss: 0, pressed: false, msg: '', freeze: 0, done: null, up: null };
const SNT = 1.9, SNA = 1.42;   // 一回りの秒数と、「の！」の時刻
const SNW = { msg: '輪が重なったら、引く', next: 'つぎの「の！」で引く', early: '早い。綱がすべった', late: 'おそい。綱がすべった', ok: 'そろった！', near: '引けた。もうすこし合わせて', fin: '上がった！', a: 'せー', b: 'の！', btn: '引く', how: '赤い輪が、まん中の輪に重なる「の！」で押す。', title: 'せーの' };
export function startSeno(name, need, unit, up, words) { const w = seno.w = { ...SNW, ...words }; $('snbtn').textContent = w.btn; $('snhow').textContent = w.how; $('sn').querySelector('h2').firstChild.nodeValue = w.title; Object.assign(seno, { on: true, unit, t: 0, h: 0, need, n: 0, miss: 0, pressed: false, msg: w.msg, freeze: 0, up }); $('snname').textContent = name; $('sn').hidden = false; drawSeno(); $('snbtn').focus({ preventScroll: true }); return new Promise(d => seno.done = d); }
function drawSeno() {
  const c = $('sncv'), g = c.getContext('2d'), W = c.width, H = c.height, d = seno.t - SNA, x = 200, y = H / 2, go = Math.abs(d) < .13; g.fillStyle = '#f3e3c4'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeStyle = '#26231d'; g.beginPath(); g.arc(x, y, 62, 0, 7); g.stroke(); g.fillStyle = go ? '#d5301f' : '#fbf6e6'; g.beginPath(); g.arc(x, y, 56, 0, 7); g.fill();
  if (d < .3) { g.strokeStyle = '#d5301f'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 62 + Math.max(-18, -d * 92), 0, 7); g.stroke(); } g.font = '800 46px sans-serif'; g.fillStyle = go ? '#fff' : '#26231d'; g.fillText(d < -.28 ? seno.w.a : seno.w.b, x, y + 2);
  const X = 420, k = Math.min(1, seno.h / seno.need); g.fillStyle = '#d6c39c'; g.fillRect(X, 40, 44, H - 80); g.fillStyle = '#c23b2a'; g.fillRect(X, 40 + (H - 80) * (1 - k), 44, (H - 80) * k); g.strokeStyle = '#26231d'; g.lineWidth = 4; g.strokeRect(X, 40, 44, H - 80); g.textAlign = 'left'; g.fillStyle = '#26231d'; g.font = '700 28px sans-serif'; g.fillText(seno.unit, X + 66, 66); g.font = '800 54px sans-serif'; g.fillText(Math.round(k * 100) + '%', X + 66, 122); g.font = '700 27px sans-serif'; g.fillText(seno.msg, X + 66, 206, 340);
}
export function tickSeno(dt) {
  if (!seno.on) return; if (seno.freeze > 0) { seno.freeze -= dt; if (seno.freeze <= 0) { seno.on = false; $('sn').hidden = true; seno.done({ n: seno.n, miss: seno.miss }); } return; }
  seno.t += dt; if (seno.t >= SNT) { seno.t -= SNT; if (!seno.pressed) seno.msg = seno.w.next; seno.pressed = false; sfx('tick'); } drawSeno();
}
export function hitSeno() {
  if (!seno.on || seno.freeze > 0 || seno.pressed) return; const d = Math.abs(seno.t - SNA); if (seno.t < .5) return; seno.pressed = true; seno.n++; const v = d < .12 ? 1 : d < .27 ? .6 : 0; seno.h = Math.max(0, seno.h + (v || -.3)); if (!v) seno.miss++; seno.msg = v === 1 ? seno.w.ok : v ? seno.w.near : seno.t < SNA ? seno.w.early : seno.w.late; sfx(v ? 'build' : 'hurt'); if (v === 1) sfx('knock'); seno.up?.(Math.min(1, seno.h / seno.need), v); if (seno.h >= seno.need - .01) { seno.msg = seno.w.fin; seno.freeze = .8; sfx('good'); } drawSeno();
}
$('snbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitSeno(); });

// ---- 望遠鏡をのぞく: むこうの人を右へ左へ歩かせ、重なったら「そこ！」 ----
export const nozo = { on: false, dir: 0, ok: null, done: null };
export function startNozo(who, name, text, ok, me) { $('nz').className = me === '合った' || me === '息をとめる' ? 'furi' : me ? 'me' : ''; $('nzok').textContent = me || 'そこ！'; Object.assign(nozo, { on: true, dir: 0, ok }); $('nzwho').textContent = who; $('nzname').textContent = name; sayNozo(text); $('nz').hidden = false; return new Promise(d => nozo.done = d); }
// 目盛り盤。下がうしろの点の向き、赤い針がいま見ている向き
export function drawDial(back, now) {
  const c = $('nzdial'), g = c.getContext('2d'), R = c.width / 2, r = R - 6, T = Math.PI * 2, b = back ?? now, a = Math.PI / 2 + (b - now), P = (w, q) => [R + Math.cos(w) * q, R + Math.sin(w) * q]; g.clearRect(0, 0, R * 2, R * 2); g.fillStyle = '#fbf6e6'; g.strokeStyle = '#26231d'; g.lineWidth = 5; g.beginPath(); g.arc(R, R, r, 0, T); g.fill(); g.stroke();
  const deg = ((b - now) % T + T) % T; if (back != null) { g.fillStyle = '#e8321c33'; g.beginPath(); g.moveTo(R, R); g.arc(R, R, r - 14, Math.PI / 2, Math.PI / 2 + deg); g.fill(); } for (let i = 0; i < 36; i++) { const w = i / 36 * T; g.lineWidth = i % 9 ? 2 : 5; g.beginPath(); g.moveTo(...P(w, r)); g.lineTo(...P(w, r - (i % 9 ? 10 : 18))); g.stroke(); }
  if (back != null) { g.lineWidth = 6; g.strokeStyle = '#1f5c78'; g.beginPath(); g.moveTo(R, R); g.lineTo(...P(Math.PI / 2, r - 22)); g.stroke(); } g.lineWidth = 7; g.strokeStyle = '#e8321c'; g.beginPath(); g.moveTo(R, R); g.lineTo(...P(a, r - 14)); g.stroke(); g.fillStyle = '#26231d'; g.beginPath(); g.arc(R, R, 9, 0, T); g.fill(); $('nzdeg').textContent = back == null ? '' : `${Math.round(deg / T * 360) % 360}度`;
}
// 丸い水準器。棒がたおれると、泡は反対へ逃げる。まわりの輪は、まっすぐでいられた長さ
export function drawAwa(x, y, r0, hold, ok) {
  const c = $('nzdial'), g = c.getContext('2d'), R = c.width / 2, r = R - 20, T = Math.PI * 2, l = Math.min(1, 1 / (Math.hypot(x, y) || 1)); g.clearRect(0, 0, R * 2, R * 2); g.lineWidth = 15; g.strokeStyle = '#d9cfb4'; g.beginPath(); g.arc(R, R, R - 9, 0, T); g.stroke(); g.strokeStyle = '#2f8f5a'; g.beginPath(); g.arc(R, R, R - 9, -T / 4, -T / 4 + T * hold); if (hold > .003) g.stroke();
  g.fillStyle = '#cfe39a'; g.strokeStyle = '#26231d'; g.lineWidth = 4; g.beginPath(); g.arc(R, R, r, 0, T); g.fill(); g.stroke(); g.strokeStyle = ok ? '#2f8f5a' : '#e8321c'; g.lineWidth = 5; g.beginPath(); g.arc(R, R, (r - 15) * r0 + 15, 0, T); g.stroke(); const q = r - 15; g.fillStyle = '#fdfff2'; g.strokeStyle = '#4d6b2a'; g.lineWidth = 3; g.beginPath(); g.arc(R + x * l * q, R + y * l * q, 14, 0, T); g.fill(); g.stroke(); $('nzdeg').textContent = `${Math.round(hold * 100)}%`;
}
export const sayNozo = t => { if ($('nzsay').textContent !== t) $('nzsay').textContent = t; };
export function dirNozo(v) { if (!nozo.on) return; nozo.dir = v; document.querySelectorAll('#nzbtns button[data-v]').forEach(q => q.classList.toggle('on', +q.dataset.v === v)); }
export function endNozo() { if (!nozo.on) return; dirNozo(0); nozo.on = false; $('nz').hidden = true; nozo.done(); }
export function hitNozo() { if (!nozo.on) return; dirNozo(0); nozo.ok?.(); }
$('nzok').addEventListener('pointerdown', e => { e.preventDefault(); hitNozo(); }); $('nzok').addEventListener('keydown', e => e.preventDefault());
for (const b of document.querySelectorAll('#nzbtns button[data-v]')) { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); dirNozo(+b.dataset.v); }); for (const q of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(q, () => { if (nozo.dir === +b.dataset.v) dirNozo(0); }); b.addEventListener('contextmenu', e => e.preventDefault()); }
addEventListener('keydown', e => { if (nozo.on && SGK[e.code] && !e.repeat) { e.preventDefault(); dirNozo(SGK[e.code]); } }); addEventListener('keyup', e => { if (nozo.on && SGK[e.code] === nozo.dir) dirNozo(0); }); addEventListener('blur', () => dirNozo(0));

// ---- 桶で、百かぞえる: 十かぞえるごとに、しずくが落ちる。六十から先は、数字が消える ----
export const oke = { on: false, n: 0, v: 0, freeze: 0, miss: 0, w: {}, done: null };
const OKR = 17;   // 一秒にかぞえる数
export function startOke(name, w) { Object.assign(oke, { on: true, n: 0, freeze: 0, miss: 0, w }); $('okname').textContent = name; $('okhow').textContent = w.how; $('okbtn').textContent = w.stop; $('oksay').textContent = w.wait; $('oke').hidden = false; drawOke(); $('okbtn').focus({ preventScroll: true }); return new Promise(d => oke.done = d); }
function drawOke() {
  const c = $('okcv'), g = c.getContext('2d'), W = c.width, H = c.height, n = oke.n, k = (n % 10) / 10, x = 250, y0 = 300, up = Math.min(1.12, n / 100) * 150; g.fillStyle = '#2b2620'; g.fillRect(0, 0, W, H); g.fillStyle = '#5a5046'; g.fillRect(0, 0, W, 26); g.fillStyle = '#8fc4d4'; g.beginPath(); g.arc(x, 28 + (k < .55 ? 0 : (k - .55) / .45) ** 2 * (y0 - up - 40), k < .55 ? 5 + k * 12 : 10, 0, 7); g.fill();
  g.fillStyle = '#5f9db3'; g.fillRect(x - 92, y0 - up, 184, up); if (k < .3 && n >= 10) { g.strokeStyle = '#dff3f8'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y0 - up, 20 + k * 200, 5 + k * 20, 0, 0, 7); g.stroke(); } g.strokeStyle = '#b58a5a'; g.lineWidth = 16; g.beginPath(); g.moveTo(x - 104, 110); g.lineTo(x - 96, y0 + 4); g.lineTo(x + 96, y0 + 4); g.lineTo(x + 104, 110); g.stroke();
  const t = oke.freeze > 0 || n < 60 ? String(Math.floor(n)) : '……'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f6f3e8'; g.font = '800 120px sans-serif'; g.fillText(t, 610, 160); g.font = '700 28px sans-serif'; g.fillStyle = '#c8bda6'; g.fillText('しずく', 610, 252); for (let i = 0; i < 10; i++) { g.fillStyle = i < Math.floor(n / 10) ? '#8fc4d4' : '#4a4239'; g.beginPath(); g.arc(610 + (i - 4.5) * 34, 296, 11, 0, 7); g.fill(); }
}
export function tickOke(dt) {
  if (!oke.on) return; if (oke.freeze > 0) { oke.freeze -= dt; if (oke.freeze <= 0) { if (oke.good) { oke.on = false; $('oke').hidden = true; oke.done(Math.round(Math.abs(oke.n - 100)) + oke.miss * 3); } else { oke.n = 0; $('oksay').textContent = oke.w.wait; } } return; }
  const a = Math.floor(oke.n / 10); oke.n += dt * OKR; if (Math.floor(oke.n / 10) > a) sfx('tick'); if (a < 6 && oke.n >= 60) $('oksay').textContent = oke.w.hide; if (oke.n > 125) hitOke(); else drawOke();
}
export function hitOke() {
  if (!oke.on || oke.freeze > 0 || oke.n < 5) return; const e = oke.n - 100; oke.good = Math.abs(e) <= 8; oke.freeze = oke.good ? .9 : 1.5; if (!oke.good) oke.miss++; $('oksay').textContent = oke.good ? oke.w.ok : oke.w[e < 0 ? 'early' : 'late'].replace('{v}', Math.floor(oke.n)); sfx(oke.good ? 'good' : 'hurt'); drawOke();
}
$('okbtn').addEventListener('pointerdown', e => { e.preventDefault(); hitOke(); });

// ---- 槌の音を聞く: 大きい「ごん」が十、小さい「こん」が一。聞いたとおりに打って返す。noise は、まざるしずくの数 ----
export const oto = { on: false, st: '', t: 0, seq: [], i: 0, n: 0, gon: 0, kon: 0, miss: 0, freeze: 0, waves: [], w: {}, done: null };
const OTS = .62;   // 一打の間(秒)
export function startOto(name, n, w, noise = 0) { Object.assign(oto, { on: true, n, w, noise, miss: 0, waves: [] }); $('otname').textContent = name; $('othow').textContent = w.how + (noise ? w.shizuku : ''); $('otg').textContent = `${w.gon}(十)`; $('otk').textContent = `${w.kon}(一)`; $('otc').textContent = w.kesu; $('ots').textContent = w.okuru; $('otm').textContent = w.mou; $('oto').hidden = false; kikuOto(); return new Promise(d => oto.done = d); }
export function kikuOto() {
  if (!oto.on || oto.freeze > 0) return; const q = [...Array(Math.floor(oto.n / 10)).fill('gon'), ...Array(oto.n % 10).fill('kon')]; for (let i = 0; i < oto.noise; i++) q.splice(1 + Math.floor(Math.random() * (q.length - 1)), 0, 'pota');
  Object.assign(oto, { st: 'kiku', t: -.5, seq: q, i: 0, gon: 0, kon: 0, waves: [] }); $('otsay').textContent = oto.w.wait; otoBtns(); drawOto();
}
const otoBtns = () => { for (const k of ['otg', 'otk', 'otc', 'ots', 'otm']) $(k).disabled = oto.st !== 'kaesu'; };
function drawOto() {
  const c = $('otcv'), g = c.getContext('2d'), W = c.width, H = c.height, x = 250, y = H / 2; g.fillStyle = '#3a342d'; g.fillRect(0, 0, W, H); g.fillStyle = '#4b443b'; for (let i = 0; i < 26; i++) { const a = i * 97 % W, b = i * 61 % H, r = 22 + i % 5 * 9; g.beginPath(); g.moveTo(a, b - r); g.lineTo(a + r, b); g.lineTo(a + r * .3, b + r * .8); g.lineTo(a - r * .9, b + r * .3); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle'; for (const q of oto.waves) { const k = q.t / (q.k === 'gon' ? .95 : .7), a = Math.max(0, 1 - k), R = q.k === 'gon' ? 40 + k * 210 : q.k === 'kon' ? 18 + k * 74 : 8 + k * 40, X = q.k === 'pota' ? 610 : x, Y = q.k === 'pota' ? 96 : y; g.globalAlpha = a; g.strokeStyle = q.k === 'pota' ? '#8fc4d4' : q.me ? '#f3d27a' : '#f0583c'; g.lineWidth = q.k === 'gon' ? 20 : 9; g.beginPath(); g.arc(X, Y, R, 0, 7); g.stroke(); g.fillStyle = q.k === 'pota' ? '#bfe3ec' : '#fff8e6'; g.font = `800 ${q.k === 'gon' ? 74 : q.k === 'kon' ? 42 : 24}px sans-serif`; g.fillText(q.k === 'pota' ? 'ぽた' : oto.w[q.k], X, Y); g.globalAlpha = 1; }
  if (oto.st === 'kiku') { g.fillStyle = '#c8bda6'; g.font = '700 28px sans-serif'; g.fillText('むこうの音', 610, 230); } else { g.fillStyle = '#fff8e6'; g.font = '800 92px sans-serif'; g.fillText(String(oto.gon * 10 + oto.kon), 610, 96); g.font = '700 26px sans-serif'; g.fillStyle = '#c8bda6'; g.fillText(`${oto.w.gon} ${oto.gon}　${oto.w.kon} ${oto.kon}`, 610, 178); for (let i = 0; i < oto.gon; i++) { g.fillStyle = '#f3d27a'; g.beginPath(); g.arc(470 + i * 40, 226, 15, 0, 7); g.fill(); } for (let i = 0; i < oto.kon; i++) { g.fillStyle = '#f3d27a'; g.beginPath(); g.arc(470 + i * 32, 264, 9, 0, 7); g.fill(); } }
}
const naru = (k, me) => { oto.waves.push({ k, t: 0, me }); sfx(k); };
export function tickOto(dt) {
  if (!oto.on) return; for (const q of oto.waves) q.t += dt; oto.waves = oto.waves.filter(q => q.t < 1); if (oto.freeze > 0) { oto.freeze -= dt; if (oto.freeze <= 0) { oto.freeze = 0; if (oto.good) { oto.on = false; $('oto').hidden = true; return void oto.done(oto.miss); } kikuOto(); } return drawOto(); }
  if (oto.st === 'kiku') { oto.t += dt; if (oto.t >= OTS) { oto.t -= OTS; if (oto.i < oto.seq.length) naru(oto.seq[oto.i++]); else { oto.st = 'kaesu'; $('otsay').textContent = oto.w.kaesu; otoBtns(); $('otk').focus({ preventScroll: true }); } } } drawOto();
}
export function hitOto(k) {   // k: gon, kon, kesu, okuru, mou
  if (!oto.on || oto.st !== 'kaesu' || oto.freeze > 0) return; if (k === 'mou') return kikuOto(); if (k === 'kesu') { oto.gon = oto.kon = 0; sfx('tick'); } else if (k === 'okuru') { if (!oto.gon && !oto.kon) return; oto.good = oto.gon * 10 + oto.kon === oto.n; if (!oto.good) oto.miss++; oto.freeze = oto.good ? 1 : 1.5; $('otsay').textContent = oto.good ? oto.w.ok : oto.w.ng; sfx(oto.good ? 'good' : 'hurt'); oto.st = 'owari'; otoBtns(); oto.st = 'kaesu'; } else if (oto[k] < 9) { oto[k]++; naru(k, true); } drawOto();
}
for (const [id, k] of [['otg', 'gon'], ['otk', 'kon'], ['otc', 'kesu'], ['ots', 'okuru'], ['otm', 'mou']]) $(id).addEventListener('pointerdown', e => { e.preventDefault(); hitOto(k); });
addEventListener('keydown', e => { if (!oto.on || e.repeat) return; const k = { ArrowUp: 'gon', KeyW: 'gon', ArrowDown: 'kon', KeyS: 'kon', Space: 'kon', Enter: 'okuru', Backspace: 'kesu', KeyR: 'mou' }[e.code]; if (k) { e.preventDefault(); hitOto(k); } });
