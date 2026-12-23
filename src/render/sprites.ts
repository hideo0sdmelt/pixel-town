/*
 * 人・猫・犬のドット絵を作る。向きごとに 3 コマ（止まっている・右足・左足）。
 * 絵は 16×16 の文字の並びで書き、記号ごとに色を決める（k は輪郭、. は透明）。
 */
import { K } from '../config';
import type { Look } from '../data/types';
import type { Dir } from '../logic/dir';
import type { Entity } from '../logic/entities';
import { fill, makeCanvas } from './canvas';

export type SpriteSet = Record<Dir, HTMLCanvasElement[]>;
type Colors = Record<string, string>;

/** 文字の並びから 16×16 の絵を作る */
function mk(rows: string[], pal: Colors, flip = false) {
  const c = makeCanvas(16, 16);
  const x = c.getContext('2d')!;
  rows.forEach((r, j) => {
    for (let i = 0; i < 16; i++) {
      const ch = r[i];
      if (!ch || ch === '.') continue;
      const col = ch === 'k' ? K : pal[ch];
      if (col) fill(x, flip ? 15 - i : i, j, 1, 1, col);
    }
  });
  return c;
}

/** 上半分（3 コマ共通）と足（コマごと）から、向き 1 つ分の 3 コマを作る */
const frames = (top: string[], legs: string[][], pal: Colors, flip = false) => legs.map((l) => mk(top.concat(l), pal, flip));

/** 上・下・右の絵から、左は右を反転して作る */
function set(down: string[], downLegs: string[][], up: string[], upLegs: string[][], side: string[], sideLegs: string[][], pal: Colors): SpriteSet {
  return {
    down: frames(down, downLegs, pal),
    up: frames(up, upLegs, pal),
    right: frames(side, sideLegs, pal),
    left: frames(side, sideLegs, pal, true),
  };
}

/* ---------- 人（h 髪・s 肌・e 目・c 服・d 服の影・p ズボン） ---------- */
const HUMAN_DOWN = ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khsssssshk...', '...ksessssesk...', '...kssssssssk...', '....kssssssk....', '...kccddddcck...', '..ksccccccccsk..', '..ksccccccccsk..', '...kddddddddk...'];
const HUMAN_UP = ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhhhhhhhk...', '...kshhhhhhsk...', '....kssssssk....', '...kcccccccck...', '..ksccccccccsk..', '..ksccccccccsk..', '...kddddddddk...'];
const HUMAN_SIDE = ['................', '.....kkkkkk.....', '....khhhhhhk....', '...khhhhhhhhk...', '...khhhhhhhhk...', '...khhhhssssk...', '...khhhsssesk...', '...khhssssssk...', '....kssssssk....', '....kccccdck....', '....kccsscck....', '....kccsscck....', '....kddddddk....'];
const HUMAN_LEGS_FB = [['....kppkkppk....', '....kppkkppk....', '....kkkkkkkk....'], ['....kppkkppk....', '....kkkkkppk....', '........kkkk....'], ['....kppkkppk....', '....kppkkkkk....', '....kkkk........']];
const HUMAN_LEGS_SIDE = [['.....kppppk.....', '.....kppppk.....', '.....kkkkkk.....'], ['....kpppkppk....', '...kppk.kppk....', '...kkk...kkk....'], ['....kppkpppk....', '....kppk.kppk...', '....kkk...kkk...']];

/* ---------- 猫（o 毛・d しま・w 白・p 桃色・g 目） ----------
 * とがった耳・ひげ・細く立てたしっぽ・縦長の目で、犬と見分けがつくようにする */
const CAT_PAL: Colors = { o: '#ef9d4a', d: '#c4743a', w: '#f4f4f4', p: '#f29bb0', g: '#8fd16a' };
const CAT_DOWN = [
  '................',
  '...k........k...',
  '..kpk......kpk..',
  '..kppk....kppk..',
  '..koookkkkoook..',
  '..koododdodook..',
  '.kooooooooooook.',
  '.koogkooookgook.',
  'wkoogkooookgookw',
  '.koooooppoooook.',
  'wkoowwwkkwwwookw',
  '..kkoowwwwookk..',
  '...koowwwwook...',
  '...koowwwwook...',
];
const CAT_UP = [
  '................',
  '...k........k...',
  '..kok......kok..',
  '..kook....kook..',
  '..koookkkkoook..',
  '..koododdodook..',
  '.kooooooooooook.',
  '.koodooddoodook.',
  '.kooooooooooook.',
  '.kooooooooooook.',
  '.kooooooooooook.',
  '..kkooooooookkk.',
  '...kododdodokkok',
  '...kooooooooook.',
];
const CAT_FB_LEGS = [
  ['...kwwoooowwk...', '...kkkkkkkkkk...'],
  ['...kwwoooookk...', '...kkkkkkk......'],
  ['...kkooooowwk...', '......kkkkkkk...'],
];
const CAT_UP_LEGS = [
  ['...kooooooook...', '...kkkkkkkkkk...'],
  ['...koooooookk...', '...kkkkkkk......'],
  ['...kkoooooook...', '......kkkkkkk...'],
];
const CAT_SIDE = [
  '.........k..k...',
  '.k......kpkkpk..',
  'kok.....kooooook',
  'kok....koooooook',
  'kok....koooogkok',
  'kok....koooogkpk',
  '.kok...koooowwkw',
  '..kok..kkowwwkk.',
  '...kkkkkkoowwk..',
  '..koodooodowwk..',
  '..kooooooooook..',
  '..koowwwwwoook..',
  '...kkkkkkkkkk...',
];
const CAT_SIDE_LEGS = [
  ['...kok....kok...', '...kok....kok...', '...kwk....kwk...'],
  ['...kok....kok...', '..kok......kok..', '..kwk......kwk..'],
  ['...kok....kok...', '....kok..kok....', '....kwk..kwk....'],
];

/* ---------- 犬（o 毛・d 耳・w 白・p 舌・r 首輪・n 鼻） ----------
 * たれた耳・つき出た鼻先・出した舌・首輪 */
const DOG_PAL: Colors = { o: '#d9a066', d: '#8f563b', w: '#f4ecd8', p: '#e86a8a', r: '#d0443e', n: '#1a1c2c' };
const DOG_DOWN = [
  '................',
  '....kkkkkkkk....',
  '...kooooooook...',
  '.kkdoooooooodkk.',
  'kdddoooooooodddk',
  'kddkokooookokddk',
  'kddkoowwwwookddk',
  '.kdkowwnnwwokdk.',
  '..kkowwwwwwokk..',
  '...kkwwppwwkk...',
  '...krrrrrrrrk.k.',
  '..kooooooooookok',
  '..kooowwwwoookk.',
  '..kooooooooook..',
];
const DOG_UP = [
  '................',
  '....kkkkkkkk....',
  '...kooooooook...',
  '.kkdoooooooodkk.',
  'kdddoooooooodddk',
  'kdddoooooooodddk',
  'kdddoooooooodddk',
  '.kdkooooooookdk.',
  '..kkooooooookk..',
  '...kkoooooookk..',
  '...krrrrrrrrk...',
  '..kooooooooook..',
  '..kooooooooook..',
  '..kooooooooook..',
];
const DOG_FB_LEGS = [
  ['...kwwkkkkwwk...', '...kkkk..kkkk...'],
  ['...kwwkkkkook...', '...kkkk..kwwk...'],
  ['...kookkkkwwk...', '...kwwk..kkkk...'],
];
const DOG_UP_LEGS = [
  ['...kookkkkook...', '...kkkk..kkkk...'],
  ['...kookkkkook...', '...kkkk..kook...'],
  ['...kookkkkook...', '...kook..kkkk...'],
];
const DOG_SIDE = [
  '................',
  '........kkkkk...',
  '.......koooookk.',
  '.k.....kdoookwkk',
  'kok...kddookowwk',
  'kok...kddooowwnn',
  '.kok..kddkowwwk.',
  '..kok.krrrkppk..',
  '...kokkooooook..',
  '..kooooooooook..',
  '..kooooooooook..',
  '..koooowwwwook..',
  '..kkooooooookk..',
];
const DOG_SIDE_LEGS = [
  ['...kok....kok...', '...kok....kok...', '...kwk....kwk...'],
  ['...kok....kok...', '..kok......kok..', '..kwk......kwk..'],
  ['...kok....kok...', '....kok..kok....', '....kwk..kwk....'],
];

function human(pal: Colors): SpriteSet {
  return set(HUMAN_DOWN, HUMAN_LEGS_FB, HUMAN_UP, HUMAN_LEGS_FB, HUMAN_SIDE, HUMAN_LEGS_SIDE, pal);
}

const cat = () => set(CAT_DOWN, CAT_FB_LEGS, CAT_UP, CAT_UP_LEGS, CAT_SIDE, CAT_SIDE_LEGS, CAT_PAL);
const dog = () => set(DOG_DOWN, DOG_FB_LEGS, DOG_UP, DOG_UP_LEGS, DOG_SIDE, DOG_SIDE_LEGS, DOG_PAL);

function makeSprites(look: Look): SpriteSet {
  if (look.kind === 'cat') return cat();
  if (look.kind === 'dog') return dog();
  return human({ ...look.pal });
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

/** 絵の確認用（開発中にコンソールから使う） */
export const GRIDS = { CAT_DOWN, CAT_UP, CAT_SIDE, DOG_DOWN, DOG_UP, DOG_SIDE };
