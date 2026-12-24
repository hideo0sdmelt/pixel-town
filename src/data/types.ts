/*
 * データの形。中身は town.ts・inn.ts・music.ts などにある。
 */
import type { Dir } from '../logic/dir';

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

/** 持ち物の種類。名前と説明は data/items.ts */
export type ItemId = 'brooch';

/** 効果音の種類 */
export type SfxId = 'cursor' | 'ok' | 'cancel' | 'text' | 'bump' | 'door' | 'get' | 'save';

/** 進行の条件。書いたものが全部当てはまるときだけ true */
export interface Check {
  /** このフラグが立っている */
  flag?: string;
  /** このフラグが立っていない */
  not?: string;
  /** この物を持っている */
  has?: ItemId;
  /** この物を持っていない */
  lacks?: ItemId;
}

/**
 * イベントの 1 手。上から順に実行する。
 * 「話しかけた相手」は、そのイベントを持っている町の人
 */
export type Step =
  /** 話す（name を省くと相手の名前、'' なら名前なし） */
  | { say: string[]; name?: string }
  /** 「はい・いいえ」で聞いて、答えで分かれる */
  | { ask: string[]; name?: string; yes: Step[]; no: Step[] }
  /** フラグを立てる */
  | { set: string }
  /** 物をもらう・渡す */
  | { give: ItemId }
  | { take: ItemId }
  /** 効果音を鳴らす */
  | { sound: SfxId }
  /** 相手がその場で向きを順に変える（くるっと回るなど） */
  | { turn: Dir[] }
  /** 相手が歩く（ふさがっていたら、少し待ってその 1 歩はあきらめる） */
  | { walk: Dir[] }
  /** 相手が主人公のほうを向く */
  | { faceHero: true }
  /** 秒数だけ待つ */
  | { wait: number }
  /** 条件で分かれる */
  | { if: Check; then: Step[]; else?: Step[] };

/** 町の人のイベント。上から順に、if が当てはまる最初のものを実行する。どれも当てはまらなければ、ふつうのセリフ（lines） */
export interface NpcEvent {
  if?: Check;
  steps: Step[];
}

/** 地面に落ちている物。flag が立つまで置いてあり、調べると拾える */
export interface Pickup {
  x: number;
  y: number;
  item: ItemId;
  flag: string;
}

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
  lines?: string[][];
  /** 条件つきのイベント。当てはまるものがあれば lines より先に使う */
  events?: NpcEvent[];
}

export interface Building {
  x: number;
  y: number;
  w: number;
  /** 高さ（マス）。5 以上なら 2 階建てで、扉の上にも窓が並ぶ */
  h: number;
  /** 屋根の色（基本・影・光） */
  roof: [string, string, string];
  /** 扉のある列（x 座標） */
  door: number;
  /** 扉の上の看板の絵 */
  icon?: 'bed' | 'pot' | 'ham';
  /** 煙突があるか */
  chim?: boolean;
  /** 壁にツタがはっているか */
  ivy?: boolean;
  /** 窓の下に花箱があるか */
  flowerbox?: boolean;
  /** 屋根の上に風見鶏があるか */
  vane?: boolean;
  /** 扉を調べたときのメッセージ（中に入れる建物にはない） */
  msg?: string[];
  /** 窓（壁のいちばん下の段の、扉以外の列）を調べたときのメッセージ */
  window?: string[];
}

export type SceneId = 'town' | 'inn' | 'riverside' | 'vaneHouse1f' | 'vaneHouse2f' | 'cave';
export type SongId = 'title' | 'town' | 'inn' | 'cave';

/** そのマスに入ろうとすると、別の場面へ移る（地図の外のマスでもよい。端から外へ出ようとしたときに移る） */
export interface Warp {
  x: number;
  y: number;
  to: SceneId;
  /** 移った先での主人公の位置と向き */
  tx: number;
  ty: number;
  dir: Dir;
  /** この向きに進もうとしたときだけ移る（階段を手すりの横から使えないように）。書かなければどの向きからでも */
  from?: Dir;
}

export interface SceneDef {
  id: SceneId;
  /** どの絵の組で背景を描くか */
  tileset: 'town' | 'inn' | 'cave';
  map: string[];
  /** 地図の上に置く物（記号, x, y） */
  placements?: [string, number, number][];
  buildings?: Building[];
  /** 通れない記号 */
  solid: string;
  /** 上下にしか出入りできない記号（手すりのある階段の段など） */
  upDownOnly?: string;
  /** その向こうにいる人に話しかけられる記号（カウンターなど） */
  talkOver?: string;
  /** 看板の文字（"x,y" ごと） */
  signs?: Record<string, string[]>;
  /** 地図の記号ごとの、調べたときのメッセージ（書いていない記号は調べられない） */
  examine: Record<string, string[]>;
  /**
   * 決まったマス（"x,y"）だけの、調べたときのメッセージ。記号や建物よりも優先する。
   * 建物の壁の落書きや、隠れた物など
   */
  spots?: Record<string, string[]>;
  /** 地面に落ちている物 */
  pickups?: Pickup[];
  npcs: EntityDef[];
  warps: Warp[];
  music: SongId;
  /** 噴水の左上のマス */
  fountain?: { x: number; y: number };
}
