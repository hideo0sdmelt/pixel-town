/*
 * データの形。中身は town.ts・inn.ts・music.ts などにある。
 */
import type { Dir } from '../logic/dir';

/** 朝（明るい時間）か夜か */
export type TimeOfDay = 'day' | 'night';

/**
 * 朝と夜で変わる値。そのまま書けば常に同じ値。
 * 配列で書くと、上から順に when が今に当てはまる最初のものを使う（when を書かなければ常に当てはまる）
 */
export type Cond<T> = T | { when?: TimeOfDay; then: T }[];

/** 人の絵の色（h 髪・s 肌・e 目・c 服・d 服の影・p ズボン） */
export interface Palette {
  h: string;
  s: string;
  e: string;
  c: string;
  d: string;
  p: string;
}

export type Look = { kind: 'human'; pal: Palette } | { kind: 'cat' } | { kind: 'dog' };

export interface EntityDef {
  x: number;
  y: number;
  dir?: Dir;
  name?: string;
  /** 家から歩き回る範囲（マス）。0 なら動かない */
  r?: number;
  /** 歩く速さ（マス/秒） */
  spd?: number;
  look: Look;
  /** 話しかけるたびに順に返すセリフ。1 つの要素が 1 回の会話（ページの配列） */
  lines?: Cond<string[][]>;
  /** このときだけ町にいる（書かなければ常にいる） */
  present?: TimeOfDay;
}

export interface Building {
  x: number;
  y: number;
  w: number;
  h: number;
  /** 屋根の色（基本・影・光） */
  roof: [string, string, string];
  /** 扉のある列（x 座標） */
  door: number;
  /** 扉の上の看板の絵 */
  icon?: 'bed' | 'pot' | 'ham';
  /** 煙突があるか */
  chim?: boolean;
  /** 扉を調べたときのメッセージ（中に入れる建物にはない） */
  msg?: Cond<string[]>;
}

export type SceneId = 'town' | 'inn';
export type SongId = 'town' | 'inn';

/** そのマスに入ろうとすると、別の場面へ移る */
export interface Warp {
  x: number;
  y: number;
  to: SceneId;
  /** 移った先での主人公の位置と向き */
  tx: number;
  ty: number;
  dir: Dir;
  /** このときだけ入れる（書かなければ常に入れる） */
  open?: TimeOfDay;
  /** 入れないときに調べたときのメッセージ */
  closed?: Cond<string[]>;
}

export interface SceneDef {
  id: SceneId;
  /** どの絵の組で背景を描くか */
  tileset: 'town' | 'inn';
  map: string[];
  /** 地図の上に置く物（記号, x, y） */
  placements?: [string, number, number][];
  buildings?: Building[];
  /** 通れない記号 */
  solid: string;
  /** その向こうにいる人に話しかけられる記号（カウンターなど） */
  talkOver?: string;
  /** 看板の文字（"x,y" ごと） */
  signs?: Record<string, Cond<string[]>>;
  /** 地図の記号ごとの、調べたときのメッセージ */
  examine: Record<string, Cond<string[]>>;
  npcs: EntityDef[];
  warps: Warp[];
  music: SongId;
  /** 屋外なら、夜は画面が暗くなる */
  outdoor?: boolean;
  /** 噴水の左上のマス */
  fountain?: { x: number; y: number };
}
