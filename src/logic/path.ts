/*
 * 道を探す。人が主人公の隣まで歩いてくる・元の場所に戻る、に使う。
 */
import { DIRS, DIR_LIST, type Dir } from './dir';
import type { Entity } from './entities';
import { canStep } from './world';

/** goal に当てはまるいちばん近いマスへの、最初の 1 歩の向き。もう着いていれば 'here'、行けなければ null */
export function firstStep(e: Entity, goal: (x: number, y: number) => boolean): Dir | 'here' | null {
  if (goal(e.x, e.y)) return 'here';
  const seen = new Set([`${e.x},${e.y}`]);
  const queue: { x: number; y: number; first: Dir | null }[] = [{ x: e.x, y: e.y, first: null }];
  for (let i = 0; i < queue.length; i++) {
    const { x, y, first } = queue[i];
    for (const d of DIR_LIST) {
      const nx = x + DIRS[d][0];
      const ny = y + DIRS[d][1];
      const k = `${nx},${ny}`;
      if (seen.has(k) || !canStep(e, x, y, d)) continue;
      if (goal(nx, ny)) return first ?? d;
      seen.add(k);
      queue.push({ x: nx, y: ny, first: first ?? d });
    }
  }
  return null;
}
