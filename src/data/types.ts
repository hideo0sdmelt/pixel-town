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

/** scarf：なびくマフラーの [色, 影の色]。主人公の目印なので、町の人には使わない */
export type Look = { kind: 'human'; pal: Palette; scarf?: [color: string, shade: string] } | { kind: 'cat' } | { kind: 'dog' };

/** 持ち物の種類。名前と説明は data/items.ts */
export type ItemId = 'brooch' | 'storeroomKey';

/** 効果音の種類 */
export type SfxId = 'cursor' | 'ok' | 'cancel' | 'text' | 'bump' | 'door' | 'get' | 'save' | 'switch' | 'rumble';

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

/** 誰か：主人公（'hero'）か、町の人の key。今の場面にいなければ、その手は飛ばす */
export type Who = string;

/**
 * イベントの 1 手。上から順に実行する。
 * who を省くと「相手」（そのイベントを持っている町の人）。調べる・踏む・入るで始まるイベントには相手がいないので、who を書く
 */
export type Step =
  /** 話す（name を省くと who か相手の名前、'' なら名前なし） */
  | { say: string[]; name?: string; who?: Who }
  /** 「はい・いいえ」で聞いて、答えで分かれる */
  | { ask: string[]; name?: string; who?: Who; yes: Step[]; no: Step[] }
  /** フラグを立てる・下ろす */
  | { set: string }
  | { unset: string }
  /** 物をもらう・渡す */
  | { give: ItemId }
  | { take: ItemId }
  /** 効果音を鳴らす */
  | { sound: SfxId }
  /** その場で向きを順に変える（くるっと回るなど） */
  | { turn: Dir[]; who?: Who }
  /** 決まった向きに歩く（ふさがっていたら、少し待ってその 1 歩はあきらめる） */
  | { walk: Dir[]; who?: Who }
  /**
   * 道を探して歩く。'hero' なら主人公の隣まで来てそちらを向き、'home' なら元の場所に戻って元の向きになる。
   * 行けなければ、少し待ってあきらめる。speed は歩く速さの倍率（駆けつけるなら 2 など。省くと 1）
   */
  | { goto: 'hero' | 'home' | [x: number, y: number]; speed?: number; who?: Who }
  /** 戻るのを待たずに次へ進む。イベントが終わったあとも、自分で歩いて戻る */
  | { goto: 'home'; nowait: true; who?: Who }
  /** 主人公のほうを向く */
  | { faceHero: true; who?: Who }
  /** face の人のほうを向く（主人公を向かせるなら who: 'hero'） */
  | { face: Who; who?: Who }
  /** 秒数だけ待つ */
  | { wait: number }
  /** 画面を color（省くと黒）で覆う（out）・元に戻す（in）。time は秒数。終わるまで待つ */
  | { fade: 'out' | 'in'; color?: string; time?: number }
  /** 画面を秒数だけ揺らす（待たずに次へ進む） */
  | { shake: number }
  /** 画面全体に色を重ねる（'rgba(…)'）。null で元に戻す */
  | { tint: string | null }
  /** 曲を変える。'none' で止め、'scene' で場面の曲に戻す */
  | { music: SongId | 'none' | 'scene' }
  /** 別の場面へ移る */
  | { warp: SceneId; tx: number; ty: number; dir: Dir }
  /** 条件で分かれる */
  | { if: Check; then: Step[]; else?: Step[] };

/** 条件つきのイベント。並べて書き、上から順に、if が当てはまる最初のものを実行する */
export interface EventDef {
  if?: Check;
  steps: Step[];
}

/** 調べたときに起きること。文（ページの配列）か、条件つきのイベントの並び */
export type Reaction = string[] | EventDef[];

/** 話しかけなくても始まるイベント。上から順に、当てはまる最初のものを実行する。1 回だけにするなら、フラグを立てて not で止める */
export type Trigger = EventDef &
  (
    | /** この場面に入ったとき（ロードして始めたときも） */ { on: 'enter' }
    | /** 主人公がこのどれかのマスを踏んだとき */ { on: 'step'; at: [x: number, y: number][] }
  );

/** 条件が当てはまる間だけ、見た目・動き・元の場所・セリフを変える */
export interface Form {
  if: Check;
  look?: Look;
  r?: number;
  spd?: number;
  /** 元の場所と向き。その場では動かないので、イベントの { goto: 'home' } で歩かせる（場面に入り直すと、もうそこにいる） */
  home?: { x: number; y: number; dir: Dir };
  lines?: string[][];
}

/** 条件が当てはまる間だけ、地図のマスを置き換える（記号, x, y） */
export interface MapChange {
  if: Check;
  put: [string, number, number][];
}

/** 地面に落ちている物。flag が立つまで置いてあり、調べると拾える */
export interface Pickup {
  x: number;
  y: number;
  item: ItemId;
  flag: string;
}

export interface EntityDef {
  /** イベントの who で指すときの名前（場面の中で重ならないように） */
  key?: string;
  /** 条件が当てはまる間だけ、その場所にいる */
  if?: Check;
  /** 条件つきの見た目・動き・元の場所・セリフ。上から順に、当てはまる最初のものを使う */
  forms?: Form[];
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
  events?: EventDef[];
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
  msg?: Reaction;
  /** 窓（壁のいちばん下の段の、扉以外の列）を調べたときのメッセージ */
  window?: Reaction;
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
  /** 条件が当てはまる間だけ使える（鍵のかかった扉など） */
  if?: Check;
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
  /** 条件つきの地図の変化（扉が開く、道ができるなど）。placements の後に、上から順に全部重ねる */
  changes?: MapChange[];
  buildings?: Building[];
  /** 通れない記号 */
  solid: string;
  /** 上下にしか出入りできない記号（手すりのある階段の段など） */
  upDownOnly?: string;
  /** その向こうにいる人に話しかけられる記号（カウンターなど） */
  talkOver?: string;
  /** 看板の文字（"x,y" ごと） */
  signs?: Record<string, Reaction>;
  /** 地図の記号ごとの、調べたときのメッセージ（書いていない記号は調べられない） */
  examine: Record<string, Reaction>;
  /**
   * 決まったマス（"x,y"）だけの、調べたときのメッセージ。記号や建物よりも優先する。
   * 建物の壁の落書きや、隠れた物など
   */
  spots?: Record<string, Reaction>;
  /** 地面に落ちている物 */
  pickups?: Pickup[];
  npcs: EntityDef[];
  warps: Warp[];
  /** 入ったとき・踏んだときに始まるイベント */
  triggers?: Trigger[];
  music: SongId;
  /** 噴水の左上のマス */
  fountain?: { x: number; y: number };
}
