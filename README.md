# 白地図の測量士

歩いて測ると土地に色が戻り、谷に橋を架けられる3DアクションRPG。ブラウザで動く。第一章、第二章「水の分かれ目」、第三章「測りすぎた町」の全三章で第一部が完結する。第一部を終えると、外伝「七月二日の使い」が遊べる。第二部「海のゼロ」は第一章「合わない橋」、第二章「二つのゼロ」、第三章「はじまりの点」の三章で完結する。第三部「白い所」は第一章「測らないでください」、第二章「言い伝えの線」、第三章「野帳の余白」の三章で完結する。第四部「歩かない地図」は第一章「白い所のない地図」、第二章「たぶんの絵師」、第三章「歩いた線、たぶんの線」の三章で完結する。第五部「動くゼロ」は十二年後の海の町から始まり、第一章「合わない九センチ」、川をさかのぼる第二章「動かない石」、嵐の一晩をすごす第三章「当番」の三章で完結する。第五部を終えると、半年後の春の後日談「春の棟上げ」が遊べる。第六部「むこうの槌」は、谷とかさねの町のあいだの峠を両側から掘る話で、二人を入れかえながら進む。第一章「見えない一本の線」、第二章「暗い道」、第三章「壁一枚」の三章で完結する。第七部「先生の蔵」は、ハルが地図を持って歩きだした町へ戻る話で、第一章「返しに来い」、第二章「ひとまわり」、第三章「閉じない輪」の三章で完結する。物語は、ここで終わる。第二部から第七部は、第一部を遊んでいなくてもタイトル画面から始められる。

## 遊び方

| | スマホ・タブレット | パソコン |
|---|---|---|
| 移動 | 画面の左をなぞる | WASD / 矢印キー |
| 見まわす | 画面の右をなぞる | ドラッグ |
| 打つ | 「打」 | J / クリック |
| かわす | 「避」 | Space |
| 話す・測る | 中央に出るボタン | E |
| もう一人に入れかわる(第六部) | 「替」 | Q / Tab |
| 望遠鏡をまわす(第七部) | 「左へ」「右へ」を押しつづける | ← → |
| 望遠鏡を合わせる(第七部) | 「合った」 | Enter / Space |
| 棒をまっすぐ立てる(第七部 第三章) | 「左へ」「右へ」、「息をとめる」 | ← →、Enter / Space |
| むすびを食べる | 「食」 | R |
| 野帳 | 右上の地図 | M |

記録は、遊んでいるブラウザの中に自動で残る。別の端末には引き継がれない。

`Output files` フォルダのHTMLは1ファイル版で、ダウンロードして開くだけで遊べる。

### 主がむずかしい時

- 野帳の「主の強さ」で、やさしい、ふつう、手ごわいを選べる。はじめは「ふつう」
- 主に負けると、倒し方がもう一度出る。その場で「やさしい」にもできる
- 同じ主に負けるたび、三回まで、すこしずつ楽になる(「手ごわい」のほか)

## 直したいとき

| 変えたいもの | ファイル |
|---|---|
| 第一章の台詞、橋の説明、結末の文章 | `js/story.js` |
| 第二章の台詞、水の分け方、木札、結末の文章 | `js/story2.js` |
| 第三章の台詞、境の決め方、刻印、結末の文章 | `js/story3.js` |
| 外伝の台詞、助ける人、選択、結末の文章 | `js/story4.js` |
| 第二部 第一章の台詞、橋のつなぎ方、水の印、結末の文章 | `js/story5.js` |
| 第二部 第二章の台詞、高さの伝え方、結末の文章 | `js/story6.js` |
| 第二部 第三章の台詞、ゼロの決め方、先生の杭の文字、結末の文章 | `js/story7.js` |
| 第三部 第一章の台詞、場所の名前と言い伝え、割れ目の見守り方、結末の文章 | `js/story8.js` |
| 第三部 第二章の台詞、縄を見せる相手、結末の文章 | `js/story9.js` |
| 第三部 第三章の台詞、里の言葉、地図の選び方、結末の文章 | `js/story10.js` |
| 第四部 第一章の台詞、赤で書く文字、谷の知らせ方、結末の文章 | `js/story11.js` |
| 第四部 第二章の台詞、スズリに伝える言葉、里とちがう所、結末の文章 | `js/story12.js` |
| 第四部 第三章の台詞、手のひらの数え方、千枚の地図の行き先、結末の文章 | `js/story13.js` |
| 第五部 第一章の台詞、ずれている所の説明、結末の文章 | `js/story14.js` |
| 第五部 第二章の台詞、測らずに書いた一行の始末、結末の文章 | `js/story15.js` |
| 第五部 第三章の台詞、堤の高さと段の数、これからの町、ポルを渡す相手、結末の文章 | `js/story16.js` |
| 後日談の台詞、七本の柱、棟木に書く言葉、結びの文章 | `js/story17.js` |
| 第六部 第一章の台詞、毎日の知らせ方、前の部で選んだものの台詞(`mae`)、結末の文章 | `js/story18.js` |
| 第六部 第二章の台詞、水の道の直し方、四つの水の数字、結末の文章 | `js/story19.js` |
| 第六部 第三章の台詞、槌で返ってくる数(`HYOU`)、最初に通る人(`TORU`)、結末の文章 | `js/story20.js` |
| 第七部 第一章の台詞、点に残すもの(`NOKOSU`)、結末の文章 | `js/story21.js` |
| 第七部 第二章の台詞、棒を持つ人と揺れ方(`MOCHI`)、土地ごとのふたり(`FUTARI`)、消えかけた数字の直し方(`NAOSU`)、結末の文章 | `js/story22.js` |
| 第七部 第三章の台詞、ずれの扱い(`ZURE`)、見習いに渡すもの(`WATASU`)、測ってくれる人の言葉(`HAKARU`)、棒をゆらすもの(`KAZE`)、結末の文章 | `js/story23.js` |
| 地形、木や家の配置、測量点の場所 | 谷は `js/world.js`、川上は `js/upper.js`、千杭の町は `js/town.js`、外伝の川沿いの道は `js/night.js`、第二部の海辺は `js/port.js`(潮の高さと速さもここ)、海の底は `js/ebb.js`、第三部の里は `js/sato.js`、第四部の峠は `js/toge.js`、紙すきの町と絵の里は `js/kasane.js`、千人の原は `js/hara.js`、第五部の海の町は `js/shiome.js`、川口から堰までの川すじは `js/kawasuji.js`(秋と春の二つ。後日談の小屋の場所は `SITE`)、町の下と最後の白い所は `js/machinoshita.js`、第六部のひとえ峠は `js/mukou.js`、峠の下の穴と水の道の洞は `js/yokoana.js`(掘り進む長さは `FACES`、灯りの場所は `TOMOSHI`)、穴のまん中は `js/mannaka.js`、第七部の先生の町は `js/kura.js`(測る点の場所は `TEN7`、選ぶとだめな点は `DAME`)、第二章で回る七つの土地の点と道は `js/meguru.js`(`TOCHI`)、第三章の蔵の下と、測ってもらう点は `js/shita.js`(点は `TATSU`、むこうの三脚は `MIRU`、頁は `PEJI`) |
| 人物、敵、橋の形と色 | `js/models.js`、第二章は `js/models2.js`、第三章は `js/models3.js`、外伝は `js/models4.js`、第二部は `js/models5.js` から `js/models7.js`、第三部は `js/models8.js` から `js/models10.js`、第四部は `js/models11.js` から `js/models13.js`(町の絵地図は `js/zu.js`)、第五部は `js/models14.js` から `js/models16.js`、後日談は `js/models17.js`、第六部は `js/models18.js` から `js/models20.js`、第七部は `js/models21.js` から `js/models23.js` |
| 主の強さ(やさしい、ふつう、手ごわい)、負けるたびに楽になる分 | `js/tegokoro.js` |
| 戦いの強さ、物語の進行、操作 | `js/main.js`、第二章は `js/chapter2.js`、第三章は `js/chapter3.js`、外伝は `js/side.js`(水の速さもここ)、第二部は `js/sea1.js` から `js/sea3.js`(潮が戻るまでの時間は `js/sea3.js` の `TIME` と `RUN`)、第三部は `js/white1.js` から `js/white3.js`(主の体力は `BHP`、見通しの竹の場所は `SIGHT`、尾根道の杭の場所は `js/sato.js` の `STAKES`)、第四部は `js/map1.js`(主の体力は `BHP`、横と見なす角度は `SIDE`)、`js/map2.js`(主の体力は `BHP`、ゆらぐまでに打つ数は `need`)、`js/map3.js`(描き替わる場所は `ROWS`、主の体力は `BHP`、赤い線が残る秒数は `LIFE`)、第五部は `js/zero1.js`(主の体力は `BHP`、ずれを何倍に見せるかは `GX`、ずれている所は `js/shiome.js` の `SPOTS`)、`js/zero2.js`(測る区間と読みの数字は `LEGS`、前と後ろの差をどこまで許すかは `OK`、主の体力は `BHP`、ゆらぎの長さは `HT`、五つの石の場所は `js/kawasuji.js` の `STONES`)、`js/zero3.js`(主の体力は `BHP`、氷がとける秒数は `MELT`、望遠鏡をすえる所は `TOOL`、主を落とす床は `js/machinoshita.js` の `WARE`)、後日談は `js/zero4.js`(石をたたく回数は `KNOCK`、やわらかい石は `SOFT`、筏が引っかかる所とたたく回数は `SNAG`、餅まきの秒数は `MOCHI`)、第六部は `js/tunnel1.js`(主の体力は `BHP`、灯りのとどく広さは `REACH`、影が見えている秒数は `OPEN`、灯りがねらわれるまでの秒数は `LT`、敵の場所は `SPAWN`) 、`js/tunnel2.js`(主の体力は `BHP`、かみついて動けない秒数は `OPEN`、むこうの水がもどるまでの秒数は `WAIT`、桶の場所は `OKE`、敵の場所は `SPAWN`)、`js/tunnel3.js`(主の体力は `BHP`、手が柱にのっている秒数は `OPEN`、「こん」の間かくは `HAKU`、柱の場所は `TATE`、まん中のずれの計算は `zurecm`、敵の場所は `SPAWN`)、第七部は `js/kura1.js`(主の体力は `BHP`、影がはがれている秒数は `OPEN`、はがすのに必要な長さは `NUKE`、望遠鏡の合わせるはばは `tol`、敵の場所は `SPAWN`)、`js/kura2.js`(主の体力は `BHP`、点が消えるまでの秒数は `KESU`、敵の場所は `SPAWN`)、`js/kura3.js`(主の体力は `BHP`、ひらいた輪の大きさは `RO`、棒のかたむきをどこまで許すかは `tolOf`、まっすぐにしている秒数は `NEED`、敵の場所は `SPAWN`)。百かぞえる速さは `js/ui.js` の `OKR` |
| 会話、測量、野帳などの画面 | `js/ui.js`、野帳は `js/yacho.js`、`css/style.css` |
| 音楽と効果音 | `js/audio.js` |

## 開発用

```bash
npx serve .                                      # 手元で動かす
node tools/playthrough.mjs arch gate             # 自動の通しプレイ検査
node tools/playthrough.mjs ch2 ento open          # 第二章だけの検査
node tools/playthrough.mjs ch3 haba open           # 第三章の前半(三か所の杭を抜くまで)
node tools/playthrough.mjs ch3b haba open          # 第三章の後半(主との戦いから結末まで)
node tools/sideplay.mjs mix meet                   # 外伝の検査
node tools/seaplay.mjs dan boat                   # 第二部の検査(はじまりから最初の点まで)
node tools/seaplay.mjs dan boss                   # 第二部の検査(主との戦い)
node tools/seaplay.mjs dan last                   # 第二部の検査(残りの点から結末まで)
node tools/seaplay2.mjs narabe day               # 第二部 第二章の検査(ほかに mark boss last)
node tools/seaplay3.mjs atara day                # 第二部 第三章の検査(ほかに sea boss last)
node tools/whiteplay.mjs eda wood                # 第三部 第一章の検査(ほかに slope boss last)
node tools/whiteplay2.mjs minna sight            # 第三部 第二章の検査(ほかに line boss last)
node tools/whiteplay3.mjs noseru measure         # 第三部 第三章の検査(ほかに path boss last)
node tools/mapplay.mjs fuda open                 # 第四部 第一章の検査(ほかに walk boss last)
node tools/mapplay2.mjs kesu open                # 第四部 第二章の検査(ほかに walk eno boss last)
node tools/mapplay3.mjs yaku open                # 第四部 第三章の検査(ほかに walk river boss last)
node tools/zeroplay.mjs atara open               # 第五部 第一章の検査(ほかに kura shima boss last)
node tools/zeroplay2.mjs arch machi              # 第五部 第二章の検査(ほかに iki kaeri boss yoru)
node tools/zeroplay3.mjs hiru                    # 第五部 第三章の検査(ほかに yoru boss)
node tools/zeroplay3.mjs asa - ban kiku          # 第五部 第三章の検査(夜明けから結末まで)
node tools/zeroplay4.mjs fuda                    # 後日談の検査(ほかに ishi hashira yube)
node tools/zeroplay4.mjs yube - hito mio 1        # 後日談の検査(棟木の言葉、ポルのいる所、前の部の選び方)
node tools/tunnelplay.mjs sao                    # 第六部 第一章の検査(ほかに miru kiri hori)
node tools/tunnelplay.mjs kiri - irekae koma      # 第六部 第一章の検査(毎日の知らせ方、ポルの行き先)
node tools/tunnelplay2.mjs hori                   # 第六部 第二章の検査(ほかに kumu mizu)
node tools/tunnelplay2.mjs mizu - mayoi saza mata # 第六部 第二章の検査(毎日の知らせ方、ポルの行き先、水の道)
node tools/tunnelplay3.mjs fuyu                   # 第六部 第三章の検査(ほかに kiku omo)
node tools/tunnelplay3.mjs omo - mayoi saza mata hakobi # 第六部 第三章の検査(最初に通る人までつける)
node tools/kuraplay.mjs agaru                    # 第七部 第一章の検査(ほかに hakaru kage)
node tools/kuraplay.mjs kage - hito mio          # 第七部 第一章の検査(点に残すもの、ポルの持ち主)
node tools/kuraplay2.mjs hajime                  # 第七部 第二章の検査(ほかに sato ana kasane umi sen nushi kura)
node tools/kuraplay2.mjs nushi - 1 hito kasane   # 第七部 第二章の検査(棒を持つ人、点に残したもの、数字の直し方)
node tools/kuraplay3.mjs shita                   # 第七部 第三章の検査(ほかに hajime nushi yu hakaru saigo)
node tools/kuraplay3.mjs saigo - 0 minna pol     # 第七部 第三章の検査(棒を持った人、ずれの扱い、渡すもの)
node tools/tekicheck.mjs                         # 主の強さの検査(三つの強さ、負けたあと、野帳での切りかえ)
node tools/yachocheck.mjs                        # 野帳の検査(第一部の各場面、四つの画面の大きさ)
node tools/build-single.mjs "Output files/日付_白地図の測量士.html"
```

検査の引数は、橋が `girder` `arch` `rope`、結末が `open` `gate` `cut`、水の分け方が `ento` `ban` `ike`、境の決め方が `haba` `hiroba` `tachiai`。外伝は、道が `main`(本道だけ) `short`(近道だけ) `mix`、最後の選択が `meet` `letter` `cross`。第二部は、橋のつなぎ方が `dan` `saka` `ita`、部分が `boat` `new`(第二部だけを新しく始める) `boss` `last`。第二部 第三章は、ゼロの場所が `machi` `shima` `atara` `ryo`。第三部 第一章は、割れ目の見守り方が `eda` `naru` `muro`。第三部 第二章は、縄を見せる相手が `minna` `tsugumi` `matsu`。第三部 第三章は、地図の選び方が `noseru` `shiro` `sato` `abunai`。第四部 第一章は、谷の知らせ方が `fuda` `nawa` `michi`。第四部 第二章は、絵の里の始末が `kesu` `tobi` `chiisaku`。第四部 第三章は、千枚の地図の行き先が `yaku` `naosu` `iro` `issho`。第五部 第一章は、前に決めたゼロの場所が `machi` `shima` `atara` `ryo` `none`。第五部 第二章は、谷の橋が `girder` `arch` `rope` `cut`(外したまま)。第五部 第三章は、これからの町が `tomeru` `ban` `tsumu` `kaesu`、ポルを渡す相手が `saza` `mio` `ban` `kiku`。後日談は、棟木の言葉が `hito` `dare` `mina` `hi`。第六部 第一章は、毎日の知らせ方が `suuji` `mayoi` `irekae`、ポルの行き先が `koma` `saza`。第二章は、そのうしろに水の道の直し方 `toi` `mage` `mata` `wake` をつける。第三章は、さらに最初に通る人 `suzuri` `tome` `hakobi` `futari` をつける。第七部 第一章は、点に残すものが `ishi` `ki` `hito`、ポルの持ち主が `saza` `mio` `ban` `kiku`。第七部 第二章は、棒を持つ人が `0` `1`、点に残したものが `ishi` `ki` `hito`、数字の直し方が `sen` `kasane` `hito`、最後に谷の橋(外した谷は `cut`)。第七部 第三章は、棒を持った人が `0` `1`、ずれの扱いが `minna` `kura` `kaku` `hakaru`、見習いに渡すものが `kami` `nocho` `pol`。Playwright が必要。

3D描画には [Three.js](https://threejs.org/) r180(MITライセンス)を `vendor` に同梱して使っている。
