/*
 * 主人公の目の前に何があるかを調べ、話す内容を決める。
 */
import { ITEMS } from '../data/items';
import type { Reaction, Step } from '../data/types';
import { DIRS, OPP } from './dir';
import type { Entity } from './entities';
import { check, hasFlag, setFlag, talkedFlag } from './progress';
import { at, inside, scene } from './world';

export interface Examined {
  name: string;
  pages: string[];
  npc: Entity | null;
  /** ふつうの会話の代わりに実行するイベント */
  script?: Step[];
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

/** ただの文か（そうでなければイベントの並び） */
export const isPages = (r: Reaction): r is string[] => typeof r[0] === 'string';

export function examine(hero: Entity): Examined | null {
  const npc = talkTarget(hero);
  if (npc) {
    npc.dir = OPP[hero.dir];
    npc.talking = true;
    // イベントを選んでから「話した」を記録する（初対面だけのイベントを not: 'talked:…' で書けるように）
    const ev = npc.events.find((e) => check(e.if));
    setFlag(talkedFlag(npc.id));
    if (ev) return { name: npc.name, pages: [], npc, script: ev.steps };
    const pages = npc.lines[npc.li % npc.lines.length];
    npc.li++;
    return { name: npc.name, pages, npc };
  }

  const s = scene();
  const [dx, dy] = DIRS[hero.dir];
  const fx = hero.x + dx;
  const fy = hero.y + dy;
  if (!inside(fx, fy)) return null;

  const found = (r: Reaction | undefined): Examined | null => {
    if (!r?.length) return null;
    if (isPages(r)) return { name: '', pages: r, npc: null };
    const ev = r.find((e) => check(e.if));
    return ev ? { name: '', pages: [], npc: null, script: ev.steps } : null;
  };

  // 落ちている物を拾う
  const pk = s.def.pickups?.find((p) => p.x === fx && p.y === fy && !hasFlag(p.flag));
  if (pk) {
    const script: Step[] = [{ sound: 'get' }, { give: pk.item }, { set: pk.flag }, { say: [`${ITEMS[pk.item].name}を拾った！`] }];
    return { name: '', pages: [], npc: null, script };
  }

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
