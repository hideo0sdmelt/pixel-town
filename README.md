# 風見の町

ドット絵で描いた RPG 風の小さな町を、ブラウザで歩き回れるデモです。戦闘はなく、町の人に話しかけたり、看板や井戸を調べたりできます。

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

- 矢印キーか WASD で歩く
- Space・Enter・Z で話す・調べる
- スマホでは画面の下の十字キーと A ボタンを使う

## 中身

TypeScript + Vite で作っています。絵は画像ファイルを使わず、コードの中で描いています。

```
index.html            画面の骨組み
src/
  main.ts             起動とゲームループ（各層をつなぐ）
  config.ts           マスの大きさなどの定数
  style.css
  data/               中身：地図・建物・看板・町の人の色とセリフ
  logic/              処理：地図の判定・歩く・調べる・会話の状態（描画には触らない）
  render/             描画：背景・人の絵・毎フレームの描画（状態は読むだけ）
  ui/                 入力と会話ボックスの DOM
```

町の人やセリフを増やすときは `src/data/npcs.ts`、地図や調べたときのメッセージは `src/data/map.ts` を書き換えます。
