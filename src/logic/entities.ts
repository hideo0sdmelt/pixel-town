/*
 * 主人公と町の人たちの状態と、歩く処理。
 */
import { T } from '../config';
import { HERO, NPCS, type EntityDef, type Look } from '../data/npcs';
import { DIRS, DIR_LIST, type Dir } from './dir';
import { solid } from './world';

export interface Entity {
  /** 今いるマス */
  x: number;
  y: number;
  /** 歩いている先のマス */
  tx: number;
  ty: number;
  /** 描画用の位置（ピクセル） */
  px: number;
  py: number;
  dir: Dir;
  moving: boolean;
  /** 1 マス歩く途中の進み具合（0〜1） */
  t: number;
  /** 歩いた歩数（足の絵の切り替えに使う） */
  step: number;
  /** 次に話すセリフの番号 */
  li: number;
  /** 次に歩き出すまでの秒数 */
  timer: number;
  r: number;
  spd: number;
  home: { x: number; y: number };
  look: Look;
  hero: boolean;
  talking: boolean;
  name: string;
  lines: string[][];
}

export const ents: Entity[] = [];

function ent(o: EntityDef & { hero?: boolean }): Entity {
  const e: Entity = {
    dir: 'down',
    r: 0,
    spd: 3,
    ...o,
    tx: o.x,
    ty: o.y,
    px: o.x * T,
    py: o.y * T,
    moving: false,
    t: 0,
    step: 0,
    li: 0,
    timer: 1 + Math.random() * 2,
    home: { x: o.x, y: o.y },
    hero: !!o.hero,
    talking: false,
    name: o.name ?? '',
    lines: o.lines ?? [],
  };
  ents.push(e);
  return e;
}

export const hero = ent({ ...HERO, hero: true });
for (const n of NPCS) ent(n);

/** (x, y) にいる、または向かっている自分以外の誰か */
export const at = (x: number, y: number, self?: Entity) =>
  ents.find((e) => e !== self && ((e.x === x && e.y === y) || (e.moving && e.tx === x && e.ty === y)));

export const free = (x: number, y: number, self?: Entity) => !solid(x, y) && !at(x, y, self);

/** d の向きへ 1 マス歩き出す。歩けなければ false */
export function step(e: Entity, d: Dir): boolean {
  e.dir = d;
  const [dx, dy] = DIRS[d];
  const nx = e.x + dx;
  const ny = e.y + dy;
  if (!free(nx, ny, e)) return false;
  e.tx = nx;
  e.ty = ny;
  e.moving = true;
  e.t = 0;
  e.step++;
  return true;
}

export function move(e: Entity, dt: number) {
  if (!e.moving) return;
  e.t += dt * e.spd;
  if (e.t >= 1) {
    e.x = e.tx;
    e.y = e.ty;
    e.moving = false;
    e.t = 0;
  }
  e.px = (e.x + (e.tx - e.x) * e.t) * T;
  e.py = (e.y + (e.ty - e.y) * e.t) * T;
  if (!e.moving) {
    e.px = e.x * T;
    e.py = e.y * T;
  }
}

/** 町の人が家のまわりをうろうろする */
export function wander(e: Entity, dt: number) {
  if (!e.r || e.moving || e.talking) return;
  e.timer -= dt;
  if (e.timer > 0) return;
  e.timer = 1.2 + Math.random() * 2.6;
  const d = DIR_LIST[(Math.random() * 4) | 0];
  if (Math.random() < 0.35) {
    e.dir = d;
    return;
  }
  const [dx, dy] = DIRS[d];
  if (Math.abs(e.x + dx - e.home.x) > e.r || Math.abs(e.y + dy - e.home.y) > e.r) {
    e.dir = d;
    return;
  }
  step(e, d);
}
