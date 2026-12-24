/*
 * 開発用のスイッチ。デバッグメニュー（src/debug/）から切り替える。
 * ふつうに遊んでいるときは全部 false のまま。
 */
export const cheats = {
  /** 主人公が壁や人をすり抜けて歩ける（地図の外には出ない） */
  noclip: false,
  /** 主人公の歩く速さを 3 倍にする */
  fast: false,
  /** 画面にマス目と座標を出す */
  grid: false,
};
