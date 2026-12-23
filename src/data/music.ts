/*
 * BGM の楽譜。音は audio/bgm.ts が Web Audio で鳴らす。
 *
 * 書き方：1 つの記号が 1 ステップ（stepsPerBeat で 1 拍を何ステップに分けるか決める）
 *   C4, F#3, Bb2 … その高さの音を鳴らし始める
 *   -             … 前の音を伸ばす
 *   .             … 休み
 *   x             … （noise のみ）打つ
 *   |             … 小節の区切り（読みやすさのためだけで、無視される）
 */
import type { SongId } from './types';

export type Wave = 'square' | 'triangle' | 'sawtooth' | 'sine' | 'noise';

export interface Channel {
  wave: Wave;
  /** 音量（0〜1） */
  vol: number;
  notes: string;
}

export interface Song {
  bpm: number;
  stepsPerBeat: number;
  channels: Channel[];
}

export const SONGS: Record<SongId, Song> = {
  // 町：ハ長調、4 拍子。のんびり明るく
  town: {
    bpm: 116,
    stepsPerBeat: 2,
    channels: [
      {
        wave: 'square',
        vol: 0.13,
        notes: `
          E4 .  G4 E4 C5 -  B4 A4 | G4 -  E4 -  A3 -  -  .  |
          F4 .  A4 F4 C5 -  A4 F4 | G4 -  -  -  D4 -  G3 .  |
          E4 .  G4 E4 C5 -  D5 C5 | B4 -  A4 -  E4 -  G4 .  |
          F4 E4 D4 -  G4 F4 D4 B3 | C4 -  -  -  -  -  .  .  |`,
      },
      {
        wave: 'triangle',
        vol: 0.3,
        notes: `
          C3 .  G3 .  C3 .  G3 .  | A2 .  E3 .  A2 .  E3 .  |
          F2 .  C3 .  F2 .  C3 .  | G2 .  D3 .  G2 .  B2 .  |
          C3 .  G3 .  C3 .  G3 .  | A2 .  E3 .  A2 .  E3 .  |
          D3 .  A2 .  G2 .  B2 .  | C3 .  G2 .  C3 -  -  .  |`,
      },
      {
        wave: 'noise',
        vol: 0.05,
        notes: `
          . x . x . x . x | . x . x . x . x |
          . x . x . x . x | . x . x . x x x |
          . x . x . x . x | . x . x . x . x |
          . x . x . x . x | . x . x . . . . |`,
      },
    ],
  },

  // 宿屋：ヘ長調、3 拍子のワルツ。静かに落ち着いて
  inn: {
    bpm: 92,
    stepsPerBeat: 2,
    channels: [
      {
        wave: 'triangle',
        vol: 0.32,
        notes: `
          A4 -  -  C5 F5 -  | E5 -  -  D5 C5 -  |
          D5 -  -  F5 A5 -  | G5 -  F5 -  D5 -  |
          C5 -  A4 -  C5 F5 | E5 -  G5 -  E5 C5 |
          D5 -  F5 E5 -  C5 | F5 -  -  -  -  .  |`,
      },
      {
        wave: 'square',
        vol: 0.045,
        notes: `
          F3 .  A3 .  C4 .  | C3 .  E3 .  G3 .  |
          D3 .  F3 .  A3 .  | Bb2 . D3 .  F3 .  |
          F3 .  A3 .  C4 .  | C3 .  E3 .  G3 .  |
          Bb2 . D3 .  C3 .  | F3 .  C3 .  F3 .  |`,
      },
    ],
  },
};
