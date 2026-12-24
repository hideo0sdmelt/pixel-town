/*
 * イベントの画面効果（覆う・揺らす・色を重ねる）の状態。描くのは render/draw.ts。
 * 場面を移るときの暗転は warp.ts が別に持つ。
 */
export const fx = {
  /** 画面を覆う濃さ（0〜1）と色 */
  cover: 0,
  color: '#000',
  /** 揺れが終わるまでの秒数 */
  shake: 0,
  /** 画面全体に重ねる色（なければ null） */
  tint: null as string | null,
};

/** 覆う濃さの行き先と、変わる速さ（毎秒） */
let target = 0;
let speed = 0;

export const fading = () => fx.cover !== target;

/** time 秒で画面を覆う・元に戻す。色を省くと、覆うときは黒、戻すときは今の色のまま */
export function startFade(dir: 'out' | 'in', time = 0.4, color?: string) {
  target = dir === 'out' ? 1 : 0;
  if (color || dir === 'out') fx.color = color ?? '#000';
  speed = 1 / Math.max(time, 0.001);
}

export function updateEffects(dt: number) {
  fx.shake = Math.max(0, fx.shake - dt);
  const d = speed * dt;
  fx.cover = fx.cover < target ? Math.min(target, fx.cover + d) : Math.max(target, fx.cover - d);
}

/** イベントが終わったとき、覆いや色が残っていたら元に戻す（戻し忘れで画面が見えないままにならないように） */
export function endEffects() {
  fx.tint = null;
  if (target > 0) startFade('in');
}
