/** 1 マスの大きさ（ピクセル） */
export const T = 16;
/** 画面の幅（ピクセル） */
export const VW = 256;
/** 画面の高さ（ピクセル） */
export const VH = 192;
/**
 * 背景を地図の外へ描き足すマス数。主人公はいつも画面の真ん中なので、地図の端に立つと外側が画面の半分まで映る。
 * 画面が揺れても切れないように 1 マス多くとる
 */
export const PAD = Math.ceil(Math.max(VW, VH) / 2 / T) + 1;
/** 輪郭線の色 */
export const K = '#1a1c2c';
/** ダッシュ中は歩く速さを何倍にするか */
export const DASH = 1.8;
