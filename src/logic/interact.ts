/*
 * 主人公の目の前に何があるかを調べ、話す内容を決める。
 */
import { pick } from './clock';
import { DIRS, OPP } from './dir';
import type { Entity } from './entities';
import { at, inside, scene } from './world';

export interface Examined {
  name: string;
  pages: string[];
  npc: Entity | null;
  /** 遊び方の案内を消すきっかけになるか（壁を調べただけなら false） */
  found: boolean;
}

const WALL_MESSAGE = ['建物の壁だ。'];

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
    const lines = pick(npc.lines) ?? [];
    if (!lines.length) return null;
    const pages = lines[npc.li % lines.length];
    npc.li++;
    return { name: npc.name, pages, npc, found: true };
  }

  const s = scene();
  const [dx, dy] = DIRS[hero.dir];
  const fx = hero.x + dx;
  const fy = hero.y + dy;
  if (!inside(fx, fy)) return null;

  const b = s.bmap[fy][fx];
  const doorMsg = pick(b?.msg);
  if (b && doorMsg && fx === b.door && fy === b.y + b.h - 1) return { name: '', pages: doorMsg, npc: null, found: true };
  if (b) return { name: '', pages: WALL_MESSAGE, npc: null, found: false };

  const c = s.map[fy][fx];
  const pages = pick(c === 's' ? s.def.signs?.[`${fx},${fy}`] : s.def.examine[c]);
  return pages ? { name: '', pages, npc: null, found: true } : null;
}
