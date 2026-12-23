/*
 * 人と猫のドット絵を作る。向きごとに 3 コマ（止まっている・右足・左足）。
 */
import { K } from '../config';
import type { Look, Palette } from '../data/npcs';
import type { Dir } from '../logic/dir';
import type { Entity } from '../logic/entities';
import { fill, flipped, makeCanvas } from './canvas';

export type SpriteSet = Record<Dir, HTMLCanvasElement[]>;

/* 人の上半身（記号は Palette のキー、k は輪郭） */
const HT = {
  down: ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khsssssshk...', '...ksessssesk...', '...kssssssssk...', '....kssssssk....', '...kccddddcck...', '..ksccccccccsk..', '..ksccccccccsk..', '...kddddddddk...'],
  up: ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhhhhhhhk...', '...kshhhhhhsk...', '....kssssssk....', '...kcccccccck...', '..ksccccccccsk..', '..ksccccccccsk..', '...kddddddddk...'],
  side: ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhhhssssk...', '...khhhsssesk...', '...khhssssssk...', '....kssssssk....', '....kccccdck....', '....kccsscck....', '....kccsscck....', '....kddddddk....'],
};
/* 足（前後向き・横向き、3 コマずつ） */
const LD = [['....kppkkppk....', '....kppkkppk....', '....kkkkkkkk....'], ['....kppkkppk....', '....kkkkkppk....', '........kkkk....'], ['....kppkkppk....', '....kppkkkkk....', '....kkkk........']];
const LS = [['.....kppppk.....', '.....kppppk.....', '.....kkkkkk.....'], ['....kpppkppk....', '...kppk.kppk....', '...kkk...kkk....'], ['....kppkpppk....', '....kppk.kppk...', '....kkk...kkk...']];

function mk(rows: string[], pal: Palette, flip: boolean) {
  const c = makeCanvas(16, 16);
  const x = c.getContext('2d')!;
  rows.forEach((r, j) => {
    for (let i = 0; i < 16; i++) {
      const ch = r[i];
      if (!ch || ch === '.') continue;
      const col = ch === 'k' ? K : pal[ch as keyof Palette];
      if (col) fill(x, flip ? 15 - i : i, j, 1, 1, col);
    }
  });
  return c;
}

function human(pal: Palette): SpriteSet {
  const s = {} as SpriteSet;
  for (const d of ['down', 'up', 'right', 'left'] as Dir[]) {
    const top = d === 'down' ? HT.down : d === 'up' ? HT.up : HT.side;
    const L = d === 'down' || d === 'up' ? LD : LS;
    s[d] = L.map((l) => mk(top.concat(l), pal, d === 'left'));
  }
  return s;
}

function cat(): SpriteSet {
  const O = '#ef9d4a', D = '#c4743a', Wt = '#f4f4f4', P = '#f29bb0';
  const one = (d: Dir, f: number) => {
    const c = makeCanvas(16, 16);
    const x = c.getContext('2d')!;
    const r = (a: number, b: number, w: number, h: number, col: string) => fill(x, a, b, w, h, col);
    if (d === 'down' || d === 'up') {
      r(4, 9, 8, 6, K); r(5, 10, 6, 4, O); r(4, 3, 8, 7, K); r(5, 4, 6, 5, O); r(4, 2, 2, 2, K); r(10, 2, 2, 2, K); r(12, 9, 1, 1, K); r(12, 8, 2, 1, K);
      if (d === 'down') { r(6, 6, 1, 1, K); r(9, 6, 1, 1, K); r(7, 7, 2, 1, P); r(5, 8, 6, 1, '#f7c08a'); r(5, 14, 2, 1, f === 1 ? O : Wt); r(9, 14, 2, 1, f === 2 ? O : Wt); }
      else { r(6, 5, 4, 1, D); r(5, 14, 2, 1, Wt); r(9, 14, 2, 1, Wt); }
    } else {
      r(2, 9, 10, 5, K); r(3, 10, 8, 3, O); r(4, 10, 5, 1, D); r(9, 5, 6, 6, K); r(10, 6, 4, 4, O); r(9, 4, 1, 1, K); r(13, 4, 1, 1, K); r(12, 7, 1, 1, K); r(14, 8, 1, 1, P);
      r(1, 5, 1, 5, K); r(2, 9, 1, 1, K);
      const lg = f === 0 ? [3, 9] : f === 1 ? [2, 10] : [4, 8];
      r(lg[0], 14, 2, 2, K); r(lg[1], 14, 2, 2, K); r(lg[0], 14, 1, 1, Wt); r(lg[1], 14, 1, 1, Wt);
    }
    return c;
  };
  const s = {} as SpriteSet;
  for (const d of ['down', 'up', 'right'] as Dir[]) s[d] = [0, 1, 2].map((f) => one(d, f));
  s.left = [0, 1, 2].map((f) => flipped(one('right', f)));
  return s;
}

function makeSprites(look: Look): SpriteSet {
  return look.kind === 'cat' ? cat() : human(look.pal);
}

const cache = new WeakMap<Entity, SpriteSet>();

/** そのキャラの絵（初めて使うときに作る） */
export function spritesOf(e: Entity): SpriteSet {
  let s = cache.get(e);
  if (!s) {
    s = makeSprites(e.look);
    cache.set(e, s);
  }
  return s;
}
