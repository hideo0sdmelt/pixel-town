/*
 * 場面ごとの環境音。BGM に重ねて小さく流す（効果音の設定でオン・オフ）。
 */
import type { SceneId } from './types';

export type AmbienceId = 'stream';

export const AMBIENCE: Partial<Record<SceneId, AmbienceId>> = {
  riverside: 'stream',
};
