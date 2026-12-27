/*
 * 主人公と町の人たちの状態と、1 マス分の移動。
 * 「どこへ歩けるか」は world.ts が決める。
 */
import { DASH, T } from '../config';
import type { Check, EntityDef, EventDef, Form, Look } from '../data/types';
import { cheats } from './cheats';
import type { Dir } from './dir';

interface Home {
  x: number;
  y: number;
  dir: Dir;
}

export interface Entity {
  /** 場面の中で人を区別する名前（"town:3" など。主人公は空） */
  id: string;
  /** イベントの who で指す名前（主人公は 'hero'） */
  key: string;
  /** いる条件（なければいつもいる） */
  cond?: Check;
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
  /** イベントで急いでいるときの、歩く速さの倍率（ふだんは 1） */
  rush: number;
  /** ダッシュ中か */
  dash: boolean;
  home: Home;
  /** 元の場所が forms で変わったか。次に場面に入ったとき、新しい場所に置き直す */
  homeMoved: boolean;
  look: Look;
  forms: Form[];
  /** どの forms にも当てはまらないときの見た目・動き・元の場所・セリフ */
  base: { look: Look; r: number; spd: number; home: Home; lines: string[][] };
  hero: boolean;
  talking: boolean;
  /** イベントのあと、自分で元の場所へ戻っている途中か */
  goingHome: boolean;
  name: string;
  lines: string[][];
  events: EventDef[];
}

export function makeEntity(o: EntityDef & { hero?: boolean }): Entity {
  const { x, y, look, dir = 'down', r = 0, spd = 3, lines = [] } = o;
  const home = { x, y, dir };
  return {
    x,
    y,
    dir,
    r,
    spd,
    look,
    base: { look, r, spd, home, lines },
    forms: o.forms ?? [],
    cond: o.if,
    key: o.hero ? 'hero' : (o.key ?? ''),
    tx: o.x,
    ty: o.y,
    px: o.x * T,
    py: o.y * T,
    moving: false,
    t: 0,
    step: 0,
    li: 0,
    timer: 1 + Math.random() * 2,
    rush: 1,
    dash: false,
    home,
    homeMoved: false,
    hero: !!o.hero,
    talking: false,
    goingHome: false,
    name: o.name ?? '',
    lines,
    events: o.events ?? [],
    id: '',
  };
}

/** その場に置き直す（歩いている途中なら止める） */
export function place(e: Entity, x: number, y: number, dir: Dir) {
  e.x = e.tx = x;
  e.y = e.ty = y;
  e.px = x * T;
  e.py = y * T;
  e.moving = false;
  e.t = 0;
  e.dir = dir;
}

export function move(e: Entity, dt: number) {
  if (!e.moving) return;
  e.t += dt * e.spd * e.rush * (e.dash ? DASH : 1) * (e.hero && cheats.fast ? 3 : 1);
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
