/*
 * 主人公の目の前に何があるかを調べ、話す内容を決める。
 */
import { EXAMINE, SIGNS, WALL_MESSAGE } from '../data/map';
import { DIRS, OPP } from './dir';
import { at, type Entity } from './entities';
import { bmap, inside, map } from './world';

export interface Examined {
  name: string;
  pages: string[];
  npc: Entity | null;
  /** 遊び方の案内を消すきっかけになるか（壁を調べただけなら false） */
  found: boolean;
}

export function examine(hero: Entity): Examined | null {
  const [dx, dy] = DIRS[hero.dir];
  const fx = hero.x + dx;
  const fy = hero.y + dy;

  const npc = at(fx, fy, hero);
  if (npc && !npc.moving) {
    npc.dir = OPP[hero.dir];
    npc.talking = true;
    const pages = npc.lines[npc.li % npc.lines.length];
    npc.li++;
    return { name: npc.name, pages, npc, found: true };
  }
  if (!inside(fx, fy)) return null;

  const b = bmap[fy][fx];
  if (b && fx === b.door && fy === b.y + b.h - 1) return { name: '', pages: b.msg, npc: null, found: true };
  if (b) return { name: '', pages: WALL_MESSAGE, npc: null, found: false };

  const c = map[fy][fx];
  const pages = c === 's' ? SIGNS[`${fx},${fy}`] : EXAMINE[c];
  return pages ? { name: '', pages, npc: null, found: true } : null;
}
