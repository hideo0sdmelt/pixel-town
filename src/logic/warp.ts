/*
 * 場面の切り替え。暗くなる → 場面を移る → 明るくなる。
 */
import type { Warp } from '../data/types';
import { enterScene } from './world';

/** 暗くなるまで（明るくなるまで）の秒数 */
const HALF = 0.25;

let fade: { warp: Warp; t: number; switched: boolean } | null = null;

export const warping = () => !!fade;

export function startWarp(w: Warp) {
  if (!fade) fade = { warp: w, t: 0, switched: false };
}

/** 進める。場面を移ったフレームだけ true を返す */
export function updateWarp(dt: number): boolean {
  if (!fade) return false;
  fade.t += dt;
  let switched = false;
  if (!fade.switched && fade.t >= HALF) {
    const w = fade.warp;
    enterScene(w.to, w.tx, w.ty, w.dir);
    fade.switched = true;
    switched = true;
  }
  if (fade.t >= HALF * 2) fade = null;
  return switched;
}

/** 画面を覆う黒の濃さ（0〜1） */
export function fadeAlpha(): number {
  if (!fade) return 0;
  return fade.t < HALF ? fade.t / HALF : Math.max(0, 1 - (fade.t - HALF) / HALF);
}
