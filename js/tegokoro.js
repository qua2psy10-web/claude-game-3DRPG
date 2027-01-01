// 主との戦いの強さ。数字を変えると、手ごたえが変わる
//   hurt: くらう痛さ  pace: 主と、まわりのものの速さ  power: 打つ力  inv: 当たったあと、つぎに当たるまでの間(秒)  dodge: かわしている間の、当たらない時間(秒)  hiro: 「点に立つ」が効く広さ
export const TEKI = {
  yasashi: { name: 'やさしい', note: '主がゆっくり動き、打たれても痛くない', hurt: .35, pace: .68, power: 1.4, inv: 1.7, dodge: .62, hiro: 1.9 },
  futsu: { name: 'ふつう', note: '印を見てから、よけても間に合う', hurt: .65, pace: .84, power: 1.15, inv: 1.3, dodge: .5, hiro: 1.45 },
  tegowai: { name: '手ごわい', note: '主が速く、打たれると痛い', hurt: 1, pace: 1, power: 1, inv: .9, dodge: .38, hiro: 1 },
};
const MOTO = TEKI.tegowai, HAJIME = ['crow', 'mina', 'yosu'], NARE = { hurt: -.07, pace: -.04, power: .12 };   // HAJIME: 第一部の主。「ふつう」なら元の強さ。NARE: 一回負けるたびに、これだけ楽になる(三回まで)
export const NAREMAX = 3;
// いま戦っている主に合わせた強さ。主がいなければ null
export function teki(S, kind) {
  if (!kind) return null; const first = HAJIME.includes(kind), q = first && S.teki !== 'yasashi' ? MOTO : TEKI[S.teki] || TEKI.futsu, n = S.teki === 'tegowai' ? 0 : Math.min(NAREMAX, S.make?.[kind] || 0);
  return n ? { ...q, hurt: Math.max(.2, q.hurt + NARE.hurt * n), pace: Math.max(.6, q.pace + NARE.pace * n), power: q.power + NARE.power * n } : q;
}
