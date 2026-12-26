// 音はすべてその場で合成する。物語が進むと曲の楽器が増える。
let ac, master, musicBus, sfxBus, noiseBuf, timer, step = 0, next = 0; const beds = {};
export const audio = { theme: 0, layers: 1, battle: false, muted: false, rain: 0, roar: 0, brook: 0, pan: 0, hush: 0 };   // hush: 曲を遠ざける(0から1)
const midi = n => 440 * 2 ** ((n - 69) / 12);

export function startAudio() {
  if (ac) { ac.resume?.(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = audio.muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .5; sfxBus = ac.createGain(); sfxBus.gain.value = .7;
    const d = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); d.delayTime.value = .34; fb.gain.value = .32; wet.gain.value = .28;
    musicBus.connect(master); musicBus.connect(d); d.connect(fb).connect(d); d.connect(wet).connect(master); sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noiseBuf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    for (const [k, f, type, v] of [['rain', 2600, 'highpass', .1], ['roar', 240, 'lowpass', .75], ['brook', 1150, 'bandpass', .55]]) { const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; l.type = type; l.frequency.value = f; g.gain.value = 0; const pan = k === 'brook' && ac.createStereoPanner ? ac.createStereoPanner() : null; s.connect(l).connect(g); if (pan) g.connect(pan).connect(master); else g.connect(master); s.start(); beds[k] = [g, v, pan]; }   // 雨と川と沢の音
    next = ac.currentTime + .1; timer = setInterval(schedule, 60);
    document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
  } catch { ac = null; }
}
export function setMute(m) { audio.muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .05); }

function tone(bus, f, t, dur, vol, type = 'triangle', { a = .005, slide = 0, lp = 0 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  if (lp) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = lp; o.connect(l).connect(g); } else o.connect(g);
  g.connect(bus); o.start(t); o.stop(t + dur + .05);
}
function hiss(bus, t, dur, vol, f = 1200, q = 1, type = 'bandpass') {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b).connect(g).connect(bus); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
}
// 8分音符 32個で一回り(レ・ミ・ソ・ラ・シの五音)
const PLUCK = [62, 0, 0, 69, 0, 0, 67, 0, 64, 0, 0, 71, 0, 0, 69, 0, 59, 0, 0, 67, 0, 0, 66, 0, 57, 0, 0, 64, 0, 69, 0, 0];
const BASS = [38, 0, 0, 0, 45, 0, 0, 0, 40, 0, 0, 0, 47, 0, 0, 0, 43, 0, 0, 0, 38, 0, 0, 0, 45, 0, 0, 0, 45, 0, 40, 0];
const FLUTE = [74, 0, 0, 76, 78, 0, 81, 0, 0, 0, 83, 0, 81, 0, 78, 0, 79, 0, 0, 78, 74, 0, 71, 0, 73, 0, 0, 0, 76, 0, 0, 0];
const HARP = [62, 66, 69, 74, 69, 66, 62, 66, 64, 67, 71, 76, 71, 67, 64, 67, 59, 62, 67, 71, 67, 62, 59, 62, 57, 61, 64, 69, 64, 61, 57, 61];
// 川上の曲(ミ・ソ・ラ・シ・レ)
const SONGS = [[PLUCK, BASS, FLUTE, HARP], [
  [64, 0, 67, 0, 0, 71, 0, 0, 69, 0, 67, 0, 0, 64, 0, 0, 62, 0, 67, 0, 0, 69, 0, 0, 71, 0, 0, 74, 0, 0, 71, 0],
  [40, 0, 0, 0, 0, 0, 47, 0, 45, 0, 0, 0, 0, 0, 40, 0, 43, 0, 0, 0, 0, 0, 38, 0, 47, 0, 0, 0, 0, 0, 35, 0],
  [76, 0, 0, 0, 79, 0, 83, 0, 81, 0, 0, 79, 76, 0, 0, 0, 74, 0, 0, 0, 79, 0, 81, 0, 83, 0, 0, 0, 0, 0, 0, 0],
  [64, 71, 76, 71, 67, 71, 76, 71, 69, 72, 76, 72, 69, 64, 69, 72, 67, 71, 74, 71, 62, 67, 71, 67, 59, 66, 71, 66, 62, 66, 71, 74]], [   // 千杭の曲。同じ間隔で刻む
  [62, 0, 62, 0, 65, 0, 62, 0, 67, 0, 62, 0, 65, 0, 62, 0, 60, 0, 60, 0, 64, 0, 60, 0, 69, 0, 67, 0, 65, 0, 64, 0],
  [38, 0, 0, 0, 38, 0, 0, 0, 43, 0, 0, 0, 43, 0, 0, 0, 36, 0, 0, 0, 36, 0, 0, 0, 41, 0, 0, 0, 45, 0, 0, 0],
  [74, 0, 0, 0, 77, 0, 0, 79, 81, 0, 0, 0, 79, 0, 77, 0, 76, 0, 0, 0, 72, 0, 0, 76, 77, 0, 0, 74, 0, 0, 0, 0],
  [62, 65, 69, 65, 62, 65, 69, 65, 67, 71, 74, 71, 67, 71, 74, 71, 60, 64, 67, 64, 60, 64, 67, 64, 65, 69, 72, 69, 57, 61, 64, 61]], [   // 大水の夜の曲。足音のように刻む
  [57, 0, 0, 57, 0, 0, 60, 0, 57, 0, 0, 57, 0, 0, 64, 0, 55, 0, 0, 55, 0, 0, 60, 0, 53, 0, 0, 53, 0, 52, 0, 0],
  [33, 0, 0, 33, 0, 0, 33, 0, 33, 0, 0, 33, 0, 0, 33, 0, 31, 0, 0, 31, 0, 0, 31, 0, 29, 0, 0, 29, 0, 28, 0, 0],
  [69, 0, 0, 0, 72, 0, 71, 0, 69, 0, 0, 0, 0, 0, 64, 0, 67, 0, 0, 0, 72, 0, 71, 0, 69, 0, 0, 0, 68, 0, 0, 0],
  [45, 52, 57, 52, 45, 52, 57, 52, 45, 52, 60, 52, 45, 52, 60, 52, 43, 50, 55, 50, 43, 50, 55, 50, 41, 48, 53, 48, 40, 47, 52, 47]], [   // 港町の曲。寄せて返す
  [65, 0, 0, 69, 72, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0, 0, 67, 0, 0, 70, 74, 0, 0, 0, 72, 0, 69, 0, 65, 0, 0, 0],
  [41, 0, 0, 0, 48, 0, 0, 0, 41, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0, 50, 0, 0, 0, 36, 0, 0, 0, 48, 0, 0, 0],
  [77, 0, 0, 0, 0, 0, 79, 81, 84, 0, 0, 0, 81, 0, 79, 0, 77, 0, 0, 79, 74, 0, 0, 0, 72, 0, 0, 0, 0, 0, 74, 76],
  [53, 60, 65, 69, 72, 69, 65, 60, 53, 60, 65, 69, 72, 69, 65, 60, 55, 62, 67, 70, 74, 70, 67, 62, 48, 55, 60, 64, 67, 64, 60, 55]], [   // 海の底の曲。月の下で、遠くに響く
  [69, 0, 0, 0, 76, 0, 0, 0, 72, 0, 0, 74, 0, 0, 0, 0, 67, 0, 0, 0, 74, 0, 0, 0, 71, 0, 0, 72, 0, 0, 0, 0],
  [45, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 48, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 40, 0],
  [0, 0, 81, 0, 0, 0, 0, 0, 79, 0, 0, 0, 76, 0, 0, 0, 0, 0, 79, 0, 0, 0, 0, 0, 74, 0, 0, 76, 0, 0, 0, 0],
  [57, 64, 69, 72, 69, 64, 60, 64, 53, 60, 65, 69, 65, 60, 57, 60, 55, 60, 64, 67, 64, 60, 55, 60, 55, 59, 62, 67, 62, 59, 52, 56]], [   // 名なしの里の曲。間が多く、ときどき鳥が鳴く
  [62, 0, 0, 0, 0, 63, 0, 67, 0, 0, 0, 0, 69, 0, 0, 0, 70, 0, 69, 0, 0, 0, 67, 0, 63, 0, 0, 0, 62, 0, 0, 0],
  [38, 0, 0, 0, 0, 0, 0, 0, 43, 0, 0, 0, 0, 0, 0, 0, 46, 0, 0, 0, 0, 0, 0, 0, 39, 0, 0, 0, 38, 0, 0, 0],
  [0, 0, 0, 0, 86, 0, 87, 86, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 82, 0, 81, 0, 0, 0, 0, 0, 0, 0, 79, 0, 81, 0],
  [50, 57, 62, 57, 50, 57, 63, 57, 55, 62, 67, 62, 55, 62, 69, 62, 58, 62, 70, 62, 58, 62, 69, 62, 51, 58, 63, 58, 50, 57, 62, 57]], [   // ひとえ峠の曲。絵のように明るく、ときどき足りない音がある
  [67, 0, 71, 74, 0, 0, 76, 0, 74, 0, 71, 0, 0, 0, 69, 0, 67, 0, 69, 71, 0, 0, 0, 0, 72, 0, 71, 0, 69, 0, 0, 0],
  [43, 0, 0, 0, 50, 0, 0, 0, 40, 0, 0, 0, 47, 0, 0, 0, 36, 0, 0, 0, 43, 0, 0, 0, 38, 0, 0, 0, 45, 0, 0, 0],
  [79, 0, 0, 0, 83, 0, 0, 0, 0, 0, 88, 0, 86, 0, 0, 0, 84, 0, 83, 0, 0, 0, 79, 0, 0, 0, 81, 0, 0, 0, 0, 0],
  [55, 62, 67, 71, 67, 62, 59, 62, 52, 59, 64, 67, 64, 59, 55, 59, 48, 55, 60, 64, 60, 55, 52, 55, 50, 57, 62, 66, 62, 57, 54, 57]], [   // かさねの曲。紙をすく手の、行ったり来たり
  [69, 0, 72, 0, 69, 0, 67, 0, 69, 0, 72, 0, 74, 0, 72, 0, 67, 0, 70, 0, 67, 0, 65, 0, 67, 0, 69, 0, 65, 0, 0, 0],
  [41, 0, 0, 53, 0, 0, 41, 0, 38, 0, 0, 50, 0, 0, 38, 0, 43, 0, 0, 55, 0, 0, 43, 0, 36, 0, 0, 48, 0, 0, 41, 0],
  [81, 0, 0, 0, 0, 0, 84, 0, 82, 0, 81, 0, 77, 0, 0, 0, 79, 0, 0, 0, 0, 0, 82, 0, 81, 0, 79, 0, 77, 0, 0, 0],
  [53, 57, 60, 65, 60, 57, 53, 57, 50, 57, 62, 65, 62, 57, 50, 57, 55, 58, 62, 67, 62, 58, 55, 58, 48, 55, 60, 64, 60, 55, 53, 57]], [   // 絵の里の曲。夕方の終わらないオルゴール
  [77, 0, 76, 0, 72, 0, 0, 0, 74, 0, 72, 0, 69, 0, 0, 0, 77, 0, 76, 0, 72, 0, 0, 0, 74, 0, 76, 0, 72, 0, 0, 0],
  [41, 0, 0, 0, 0, 0, 0, 0, 46, 0, 0, 0, 0, 0, 0, 0, 41, 0, 0, 0, 0, 0, 0, 0, 48, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 89, 0, 0, 0, 0, 0, 0, 0, 86, 0, 0, 0, 0, 0, 0, 0, 89, 0, 0, 0, 0, 0, 88, 0, 84, 0],
  [65, 0, 72, 0, 69, 0, 72, 0, 70, 0, 74, 0, 72, 0, 74, 0, 65, 0, 72, 0, 69, 0, 72, 0, 67, 0, 72, 0, 70, 0, 72, 0]], [   // 千人の原の曲。一歩ずつ、足あとが増えていく
  [62, 0, 0, 0, 67, 0, 0, 0, 69, 0, 0, 0, 67, 0, 71, 0, 62, 0, 0, 0, 67, 0, 0, 0, 74, 0, 71, 0, 69, 0, 0, 0],
  [43, 0, 43, 0, 50, 0, 43, 0, 43, 0, 43, 0, 50, 0, 43, 0, 40, 0, 40, 0, 47, 0, 40, 0, 45, 0, 45, 0, 38, 0, 38, 0],
  [0, 0, 0, 0, 79, 0, 0, 78, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 83, 0, 0, 81, 79, 0, 0, 0, 78, 0, 74, 0],
  [55, 59, 62, 67, 62, 59, 55, 59, 55, 60, 64, 69, 64, 60, 55, 60, 52, 59, 64, 67, 64, 59, 52, 59, 57, 60, 64, 69, 62, 66, 69, 66]], [   // 夏祭りの曲。リラの、赤い線の歌
  [74, 0, 74, 76, 78, 0, 74, 0, 71, 0, 74, 0, 69, 0, 0, 0, 74, 0, 74, 76, 78, 0, 81, 0, 78, 76, 74, 0, 76, 0, 0, 0],
  [38, 0, 50, 0, 38, 0, 50, 38, 43, 0, 55, 0, 38, 0, 50, 0, 38, 0, 50, 0, 38, 0, 50, 38, 43, 0, 45, 0, 45, 0, 57, 45],
  [0, 0, 0, 0, 86, 0, 0, 0, 0, 0, 0, 0, 81, 83, 81, 0, 0, 0, 0, 0, 90, 0, 0, 0, 86, 0, 0, 0, 88, 86, 83, 81],
  [62, 66, 69, 66, 62, 66, 69, 66, 59, 62, 67, 62, 62, 66, 69, 66, 62, 66, 69, 66, 62, 66, 69, 74, 59, 62, 67, 71, 61, 64, 69, 64]], [   // 十二年後の港の曲。港町の曲を、低くゆっくり思い出す
  [60, 0, 0, 0, 65, 0, 0, 67, 69, 0, 0, 0, 67, 0, 65, 0, 62, 0, 0, 0, 65, 0, 0, 69, 67, 0, 0, 0, 64, 0, 60, 0],
  [41, 0, 0, 0, 0, 0, 48, 0, 45, 0, 0, 0, 0, 0, 40, 0, 38, 0, 0, 0, 0, 0, 45, 0, 36, 0, 0, 0, 43, 0, 40, 0],
  [72, 0, 0, 0, 0, 0, 0, 0, 77, 0, 0, 76, 72, 0, 0, 0, 74, 0, 0, 0, 0, 0, 77, 0, 79, 0, 0, 0, 0, 0, 76, 0],
  [53, 57, 60, 65, 60, 57, 53, 57, 57, 60, 65, 69, 64, 60, 55, 60, 50, 53, 57, 62, 57, 53, 57, 62, 48, 52, 55, 60, 55, 52, 48, 52]], [   // 川すじの曲。のぼる音と、下る音が、同じ道を行き来する
  [62, 0, 64, 0, 66, 0, 69, 0, 71, 0, 0, 0, 74, 0, 0, 0, 74, 0, 71, 0, 69, 0, 66, 0, 64, 0, 0, 0, 62, 0, 0, 0],
  [38, 0, 0, 0, 45, 0, 0, 0, 43, 0, 0, 0, 50, 0, 0, 0, 47, 0, 0, 0, 42, 0, 0, 0, 40, 0, 0, 0, 38, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 78, 0, 81, 0, 0, 0, 0, 0, 83, 0, 0, 0, 81, 0, 0, 0, 78, 0, 76, 0, 0, 0, 0, 0, 74, 0],
  [50, 57, 62, 66, 69, 66, 62, 57, 55, 59, 62, 67, 71, 67, 62, 59, 59, 62, 66, 71, 66, 62, 57, 54, 52, 57, 61, 64, 62, 57, 54, 50]]];
function schedule() {
  if (!ac || ac.state !== 'running') return;
  for (const k in beds) { beds[k][0].gain.setTargetAtTime(audio[k] * beds[k][1], ac.currentTime, .4); beds[k][2]?.pan.setTargetAtTime(audio.pan, ac.currentTime, .15); }
  musicBus.gain.setTargetAtTime(.5 * (1 - audio.hush), ac.currentTime, .25); if (next < ac.currentTime - .5) next = ac.currentTime + .05;
  while (next < ac.currentTime + .2) {
    const i = step % 32, t = next, L = audio.layers, m = musicBus, [PLUCK, BASS, FLUTE, HARP] = SONGS[audio.theme];
    if (PLUCK[i]) { tone(m, midi(PLUCK[i]), t, 1.3, .2, 'triangle'); tone(m, midi(PLUCK[i]) * 2, t, .35, .05, 'square', { lp: 2400 }); }
    if (L >= 2 && BASS[i]) tone(m, midi(BASS[i]), t, 1.4, .3, 'sine', { a: .02 });
    if (L >= 3) { tone(m, midi(HARP[i]) * 2, t, .6, .05); if (i % 4 === 2) hiss(m, t, .06, .06, 6000, .8); if (i % 8 === 0) tone(m, 95, t, .22, .28, 'sine', { slide: 48 }); }
    if (L >= 4 && FLUTE[i]) tone(m, midi(FLUTE[i]), t, .75, .11, 'sine', { a: .07 });
    if (audio.battle) { if (i % 4 === 0) tone(m, 120, t, .16, .42, 'sine', { slide: 50 }); if (i % 4 === 3) hiss(m, t, .07, .14, 1800); if (i % 2 === 0) tone(m, midi(BASS[i - i % 4] || 38), t, .18, .12, 'sawtooth', { lp: 500 }); }
    next += audio.battle ? .2 : .29; step++;
  }
}
export function sfx(n) {
  if (!ac || ac.state !== 'running' || audio.muted) return;
  const t = ac.currentTime, b = sfxBus;
  ({
    swing: () => hiss(b, t, .13, .3, 1500, 1.2),
    hit: () => { tone(b, 260, t, .12, .4, 'square', { slide: 90, lp: 1500 }); hiss(b, t, .08, .35, 900); },
    crit: () => { tone(b, 520, t, .2, .4, 'square', { slide: 120, lp: 2600 }); tone(b, 1175, t + .02, .35, .22); hiss(b, t, .1, .4, 1200); },
    hurt: () => { tone(b, 190, t, .25, .45, 'sawtooth', { slide: 70, lp: 900 }); },
    dodge: () => hiss(b, t, .2, .22, 700, .7),
    pick: () => { tone(b, 784, t, .12, .22); tone(b, 1175, t + .07, .18, .22); },
    tick: () => tone(b, 1250, t, .05, .09, 'square', { lp: 3000 }),
    talk: () => tone(b, 420 + Math.random() * 90, t, .045, .06, 'triangle'),
    good: () => [659, 880, 1319].forEach((f, i) => tone(b, f, t + i * .07, .4, .22)),
    ok: () => [587, 784].forEach((f, i) => tone(b, f, t + i * .08, .3, .2)),
    level: () => [587, 740, 880, 1175, 1480].forEach((f, i) => tone(b, f, t + i * .09, .5, .2)),
    settle: () => { [294, 440, 587, 740, 880].forEach((f, i) => tone(b, f, t + i * .12, 1.6, .15, 'sine', { a: .05 })); hiss(b, t, 1.6, .1, 500, .4); },
    build: () => { tone(b, 150 + Math.random() * 60, t, .1, .3, 'square', { slide: 80, lp: 800 }); hiss(b, t, .05, .22, 2200); },
    down: () => { tone(b, 330, t, .5, .2, 'sine', { slide: 700 }); hiss(b, t, .4, .14, 2600, .5); },
    warn: () => tone(b, 880, t, .1, .14, 'square', { lp: 2000 }),
    slam: () => { tone(b, 90, t, .5, .7, 'sine', { slide: 32 }); hiss(b, t, .35, .4, 300, .5); },
    splash: () => { hiss(b, t, .4, .32, 900, .5); tone(b, 180, t, .3, .2, 'sine', { slide: 420 }); },
    listen: () => [1, .72, .5].forEach((v, i) => tone(b, 392, t + i * .22, .9, .12 * v, 'sine', { a: .04 })),
    echo: () => [523, 494, 466].forEach((f, i) => tone(b, f, t + i * .1, .35, .16, 'triangle', { lp: 1600 })),
    paper: () => { hiss(b, t, .16, .3, 3200, .8); hiss(b, t + .09, .22, .24, 1900, .7); tone(b, 240, t, .1, .12, 'triangle', { slide: 130 }); },
    pencil: () => [0, .11, .21].forEach(d => hiss(b, t + d, .09, .2, 4200, 1.6)),
    knock: () => [0, .16].forEach(d => tone(b, 620, t + d, .07, .2, 'square', { slide: 380, lp: 1400 })),
    poke: () => { tone(b, 140, t, .16, .4, 'sine', { slide: 60 }); hiss(b, t, .09, .2, 700); },
    steam: () => { hiss(b, t, .7, .34, 4200, .6); hiss(b, t + .05, .5, .2, 1800, .7); },
    fire: () => { hiss(b, t, .4, .4, 620, .7); tone(b, 130, t, .3, .3, 'sine', { slide: 60 }); },
    gulp: () => { tone(b, 210, t, 1.1, .3, 'sine', { slide: 52, a: .2 }); hiss(b, t, 1.1, .16, 380, .8); },
    slide: () => { hiss(b, t, .7, .4, 420, .5); tone(b, 130, t, .6, .3, 'sawtooth', { slide: 45, lp: 300 }); },
    eat: () => { hiss(b, t, .06, .2, 1500); hiss(b, t + .12, .06, .2, 1500); tone(b, 660, t + .25, .25, .18); },
  })[n]?.();
}
