# 風見の町

ドット絵で描いた RPG 風の小さな町を、ブラウザで歩き回れるデモです。戦闘はなく、町の人や猫・犬に話しかけたり、看板や井戸を調べたり、宿屋の中に入ったりできます。BGM つきです。

## 動かし方

Node.js が必要です。

```sh
npm install
npm run dev       # 開発用サーバー（http://localhost:5173/）
npm run build     # 型チェックして dist/ に書き出す
npm run preview   # dist/ の中身を確認する
```

`dist/index.html` はファイルを直接開いても動きません。`npm run preview` などのサーバー経由で開いてください。

## 遊び方

- 矢印キーか WASD で歩く。Shift を押しながらでダッシュ
- Space・Enter・Z で話す・調べる
- X・Esc でメニュー（BGM のオン・オフと音量。設定はブラウザに保存される）
- スマホでは画面の下の十字キー、A ボタン（話す・調べる）、B ボタン（押している間ダッシュ）、MENU ボタンを使う
- 宿屋の扉に向かって歩くと中に入れる。下の出口から外に出る

BGM は、最初にキーを押すか画面をタップしたときに鳴り始めます（ブラウザの決まりで、操作があるまで音を出せないため）。

## 中身

TypeScript + Vite で作っています。絵は画像ファイルを使わず、コードの中で描いています。

```
index.html            画面の骨組み
src/
  main.ts             起動とゲームループ（各層をつなぐ）
  config.ts           マスの大きさなどの定数
  style.css
  data/               中身：場面ごとの地図・町の人とセリフ（town.ts・inn.ts）、BGM の楽譜（music.ts）
  logic/              処理：場面と通れるかの判定・歩く・調べる・会話・メニュー・設定・場面の切り替え（描画には触らない）
  render/             描画：場面ごとの背景・人や動物の絵・毎フレームの描画（状態は読むだけ）
  audio/              BGM を Web Audio で鳴らす
  ui/                 入力と、会話ボックス・メニュー画面の DOM
```

- 町の人やセリフを増やす：`src/data/town.ts`（宿屋の中は `src/data/inn.ts`）の `npcs`
- 新しい場面を足す：`src/data/` に場面のファイルを作って `scenes.ts` に登録し、行き来する場所を両方の `warps` に書く
- 曲を変える：`src/data/music.ts` の楽譜を書き換える
- 人・猫・犬の絵：`src/render/sprites.ts` の文字の並び（16×16、1 文字が 1 ピクセル）

`npm run dev` で動かしている間は、ブラウザのコンソールで `__game.hero` や `__game.scene()` を見られます。
