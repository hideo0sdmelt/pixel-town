/*
 * 主人公の目の前に何があるかを調べ、話す内容を決める。
 */
import { DIRS, OPP } from './dir';
import type { Entity } from './entities';
import { at, inside, scene } from './world';

export interface Examined {
  name: string;
  pages: string[];
  npc: Entity | null;
}

/** 話しかけられる相手（目の前、またはカウンター越し）。歩いている人には話しかけられない */
export function talkTarget(hero: Entity): Entity | null {
  const s = scene();
  const [dx, dy] = DIRS[hero.dir];
  const fx = hero.x + dx;
  const fy = hero.y + dy;
  let npc = at(fx, fy, hero);
  if (!npc && inside(fx, fy) && s.def.talkOver?.includes(s.map[fy][fx])) npc = at(fx + dx, fy + dy, hero);
  return npc && !npc.moving ? npc : null;
}

export function examine(hero: Entity): Examined | null {
  const npc = talkTarget(hero);
  if (npc) {
    npc.dir = OPP[hero.dir];
    npc.talking = true;
    const pages = npc.lines[npc.li % npc.lines.length];
    npc.li++;
    return { name: npc.name, pages, npc };
  }

  const s = scene();
  const [dx, dy] = DIRS[hero.dir];
  const fx = hero.x + dx;
  const fy = hero.y + dy;
  if (!inside(fx, fy)) return null;

  const found = (pages: string[] | undefined) => (pages ? { name: '', pages, npc: null } : null);

  // 決まったマスの落書きや隠れた物
  const spot = s.def.spots?.[`${fx},${fy}`];
  if (spot) return found(spot);

  // 建物は扉と窓だけ。壁そのものは調べられない
  const b = s.bmap[fy][fx];
  if (b) {
    if (fy !== b.y + b.h - 1) return null;
    if (fx === b.door) return found(b.msg);
    const isWindow = fx > b.x && fx < b.x + b.w - 1;
    return isWindow ? found(b.window) : null;
  }

  const c = s.map[fy][fx];
  return found(c === 's' ? s.def.signs?.[`${fx},${fy}`] : s.def.examine[c]);
}
