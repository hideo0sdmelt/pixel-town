/*
 * 場面ごとの背景。初めて使うときに描いて、あとは使い回す。
 */
import type { SceneId } from '../data/types';
import type { Scene } from '../logic/world';
import { buildInn } from './innTiles';
import { buildTown } from './townTiles';

const BUILDERS = { town: buildTown, inn: buildInn };
const cache = new Map<SceneId, HTMLCanvasElement>();

export function backgroundOf(s: Scene): HTMLCanvasElement {
  let bg = cache.get(s.def.id);
  if (!bg) {
    bg = BUILDERS[s.def.tileset](s);
    cache.set(s.def.id, bg);
  }
  return bg;
}
