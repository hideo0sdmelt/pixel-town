/*
 * BGM の楽譜。音は audio/bgm.ts が Web Audio で鳴らす。
 *
 * どの曲をどこで流すか（場面の曲は各場面データの music で選ぶ。変えたらここも直す）
 *   title … タイトル画面（main.ts の start で流す）
 *   town  … 町（town.ts）、川べり（riverside.ts）
 *   inn   … 宿屋（inn.ts）、風見鶏の家 1 階・2 階（vaneHouse.ts）
 *   cave  … 洞窟（cave.ts）
 * 環境音（川のせせらぎなど）は曲とは別に、data/ambience.ts で場面ごとに選ぶ。
 *
 * 書き方：1 つの記号が 1 ステップ（stepsPerBeat で 1 拍を何ステップに分けるか決める）
 *   C4, F#3, Bb2 … その高さの音を鳴らし始める
 *   -             … 前の音を伸ばす
 *   .             … 休み
 *   C4+E4+G4      … 和音（いくつかの音を同時に鳴らす）
 *   x s k         … （noise のみ）x ハイハット、s スネア、k キック
 *   |             … 小節の区切り（読みやすさのためだけで、無視される）
 */
import type { SongId } from './types';

export type Wave = 'square' | 'triangle' | 'sawtooth' | 'sine' | 'noise';

export interface Channel {
  wave: Wave;
  /** 音量（0〜1） */
  vol: number;
  notes: string;
  /** square の幅（0.125・0.25・0.5）。細いほど硬く明るい、昔のゲーム機らしい音になる。省くと 0.5 */
  duty?: number;
  /** 長い音を少し遅れてゆらす深さ（セント。100 で半音）。省くとゆらさない */
  vibrato?: number;
  /** 同じ音を steps ステップ遅れて、vol 倍の音量でもう一度鳴らす（やまびこ） */
  echo?: { steps: number; vol: number };
  /** 音の長さのうち、実際に鳴らす割合（0〜1）。小さいほど歯切れよく切れる。省くと 0.92 */
  gate?: number;
  /** 鳴らし始めのあと、どこまで小さくして伸ばすか（0〜1）。省くと 0.7 */
  sustain?: number;
}

export interface Song {
  bpm: number;
  stepsPerBeat: number;
  channels: Channel[];
}

export const SONGS: Record<SongId, Song> = {
  // タイトル：ト長調、4 拍子。これから歩き出す前の、明るく少し晴れやかな 8 小節。
  // G → Em → C → D を 2 回、最後は Am → D → G で落ち着かせる
  title: {
    bpm: 96,
    stepsPerBeat: 4,
    channels: [
      // メロディ：町より少し太い矩形波で、のびやかに
      {
        wave: 'square',
        duty: 0.25,
        vol: 0.11,
        vibrato: 20,
        echo: { steps: 4, vol: 0.25 },
        notes: `
          D4 -  G4 -  B4 -  -  -  D5 -  -  -  B4 -  G4 - |
          E5 -  -  -  D5 -  B4 -  G4 -  -  -  -  -  .  . |
          C5 -  -  -  E5 -  C5 -  G4 -  -  -  A4 -  B4 - |
          A4 -  -  -  -  -  -  -  F#4 - -  -  A4 -  .  . |
          D5 -  -  -  G5 -  -  -  F#5 - E5 -  D5 -  B4 - |
          E5 -  -  -  G5 -  E5 -  B4 -  -  -  -  -  .  . |
          C5 -  B4 -  A4 -  -  -  D5 -  C5 -  A4 -  F#4 - |
          G4 -  -  -  -  -  -  -  -  -  -  -  .  .  .  . |`,
      },
      // 和音の分散：細い矩形波で小さくきらきらと刻む
      {
        wave: 'square',
        duty: 0.125,
        vol: 0.04,
        gate: 0.55,
        sustain: 0.4,
        notes: `
          G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 |
          G3 B3 E4 B3 G3 B3 E4 B3 G3 B3 E4 B3 G3 B3 E4 B3 |
          G3 C4 E4 C4 G3 C4 E4 C4 G3 C4 E4 C4 G3 C4 E4 C4 |
          F#3 A3 D4 A3 F#3 A3 D4 A3 F#3 A3 D4 A3 F#3 A3 D4 A3 |
          G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 |
          G3 B3 E4 B3 G3 B3 E4 B3 G3 B3 E4 B3 G3 B3 E4 B3 |
          A3 C4 E4 C4 A3 C4 E4 C4 F#3 A3 D4 A3 F#3 A3 D4 A3 |
          G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 .  .  .  .  |`,
      },
      // ベース：三角波で、1 小節を大きく 2 つ・3 つに歩く
      {
        wave: 'triangle',
        vol: 0.3,
        gate: 0.8,
        notes: `
          G2 -  -  -  -  -  -  -  D3 -  -  -  B2 -  -  - |
          E2 -  -  -  -  -  -  -  B2 -  -  -  G2 -  -  - |
          C3 -  -  -  -  -  -  -  G2 -  -  -  E2 -  -  - |
          D2 -  -  -  -  -  -  -  A2 -  -  -  F#2 - -  - |
          G2 -  -  -  -  -  -  -  D3 -  -  -  B2 -  -  - |
          E2 -  -  -  -  -  -  -  B2 -  -  -  G2 -  -  - |
          A2 -  -  -  E3 -  -  -  D3 -  -  -  A2 -  -  - |
          G2 -  -  -  -  -  -  -  -  -  -  -  .  .  .  . |`,
      },
      // 打楽器：控えめに。4 小節目の終わりで小さな「おかず」
      {
        wave: 'noise',
        vol: 0.04,
        notes: `
          k . . . x . . . k . . . x . . . | k . . . x . . . k . . . x . . . |
          k . . . x . . . k . . . x . . . | k . . . x . . . k . s . s s s s |
          k . . . x . . . k . . . x . . . | k . . . x . . . k . . . x . . . |
          k . . . x . . . k . . . x . . . | k . . . . . . . . . . . . . . . |`,
      },
    ],
  },
  // 洞窟：イ短調、4 拍子。ゆっくり、音少なめに。やまびこで広さを出す 8 小節
  cave: {
    bpm: 76,
    stepsPerBeat: 4,
    channels: [
      {
        wave: 'square',
        duty: 0.125,
        vol: 0.07,
        vibrato: 12,
        echo: { steps: 6, vol: 0.4 },
        notes: `
          A4 -  -  -  .  .  .  .  E4 -  -  -  .  .  .  . |
          C5 -  -  -  B4 -  -  -  A4 -  -  -  -  -  -  - |
          G4 -  -  -  .  .  .  .  D4 -  -  -  .  .  .  . |
          F4 -  -  -  E4 -  -  -  D4 -  -  -  -  -  -  - |
          A4 -  -  -  .  .  .  .  E5 -  -  -  .  .  .  . |
          D5 -  -  -  C5 -  -  -  B4 -  -  -  -  -  -  - |
          C5 -  -  -  B4 -  -  -  G#4 - -  -  -  -  -  - |
          A4 -  -  -  -  -  -  -  .  .  .  .  .  .  .  . |
        `,
      },
      {
        wave: 'triangle',
        vol: 0.16,
        notes: `
          A2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
          A2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
          G2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
          D2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
          F2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
          G2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
          E2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
          A2 -  -  -  -  -  -  -  -  -  -  -  -  -  -  - |
        `,
      },
    ],
  },
  // 町：ハ長調、4 拍子。のんびり明るく。A → A' → B（少し高く広がる）→ A'' の 16 小節
  town: {
    bpm: 112,
    stepsPerBeat: 4,
    channels: [
      // メロディ：細めの矩形波に、長い音だけ軽いゆれ
      {
        wave: 'square',
        duty: 0.25,
        vol: 0.11,
        vibrato: 18,
        notes: `
          E4 -  .  .  G4 -  E4 -  C5 -  -  -  B4 -  A4 - |
          C5 -  -  -  A4 -  -  -  E4 -  -  -  -  -  .  . |
          F4 -  .  .  A4 -  F4 -  C5 -  -  -  A4 -  F4 - |
          G4 -  -  -  -  -  -  -  D4 -  -  -  G4 -  .  . |
          E4 -  .  .  G4 -  E4 -  B4 C5 -  -  D5 -  C5 - |
          B4 -  -  -  A4 -  -  -  E4 -  -  -  G4 -  .  . |
          F4 -  E4 -  D4 -  -  -  G4 -  F4 -  D4 -  B3 - |
          C4 -  -  -  -  -  -  -  -  -  -  -  .  .  .  . |
          G4 A4 -  -  C5 -  -  -  F5 -  -  -  E5 -  D5 - |
          D5 -  -  -  -  -  -  -  B4 -  -  -  G4 -  .  . |
          G4 -  -  -  B4 -  -  -  E5 -  -  -  D5 -  C5 - |
          B4 -  -  -  A4 -  -  -  B4 -  -  -  D5 -  .  . |
          E4 -  .  .  G4 -  E4 -  C5 -  -  -  B4 -  A4 - |
          C5 -  -  -  A4 -  -  -  E4 -  -  -  G4 -  A4 - |
          F4 -  A4 -  C5 -  A4 -  G4 -  B4 -  D5 -  B4 - |
          C5 -  -  -  -  -  -  -  G4 -  -  -  C5 -  .  . |`,
      },
      // 和音の分散（アルペジオ）：とても細い矩形波で、短く小さく刻む
      {
        wave: 'square',
        duty: 0.125,
        vol: 0.045,
        gate: 0.55,
        sustain: 0.4,
        notes: `
          C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 |
          A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 |
          A3 C4 F4 C4 A3 C4 F4 C4 A3 C4 F4 C4 A3 C4 F4 C4 |
          G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 G3 B3 D4 B3 |
          C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 |
          A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 |
          D4 F4 A4 F4 D4 F4 A4 F4 G3 B3 D4 B3 G3 B3 D4 B3 |
          C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 |
          A3 C4 F4 C4 A3 C4 F4 C4 A3 C4 F4 C4 A3 C4 F4 C4 |
          B3 D4 G4 D4 B3 D4 G4 D4 B3 D4 G4 D4 B3 D4 G4 D4 |
          B3 E4 G4 E4 B3 E4 G4 E4 B3 E4 G4 E4 B3 E4 G4 E4 |
          B3 D4 F4 D4 B3 D4 F4 D4 B3 D4 F4 D4 B3 D4 F4 D4 |
          C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 |
          A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 A3 C4 E4 C4 |
          A3 C4 F4 C4 A3 C4 F4 C4 B3 D4 G4 D4 B3 D4 G4 D4 |
          C4 E4 G4 E4 C4 E4 G4 E4 C4 E4 G4 E4 .  .  .  . |`,
      },
      // ベース：三角波で、オクターブを行き来して動く
      {
        wave: 'triangle',
        vol: 0.3,
        gate: 0.8,
        notes: `
          C3 -  .  .  C3 -  G2 -  C3 -  .  .  E3 -  .  . |
          A2 -  .  .  A2 -  E3 -  A2 -  .  .  C3 -  .  . |
          F2 -  .  .  F2 -  C3 -  F2 -  .  .  A2 -  .  . |
          G2 -  .  .  G2 -  D3 -  G2 -  .  .  B2 -  .  . |
          C3 -  .  .  C3 -  G2 -  C3 -  .  .  E3 -  .  . |
          A2 -  .  .  A2 -  E3 -  A2 -  .  .  G2 -  .  . |
          D3 -  .  .  F3 -  .  .  G2 -  .  .  B2 -  .  . |
          C3 -  .  .  G2 -  .  .  C3 -  .  .  .  .  .  . |
          F2 -  .  .  C3 -  .  .  F3 -  .  .  C3 -  .  . |
          G2 -  .  .  D3 -  .  .  G3 -  .  .  D3 -  .  . |
          E2 -  .  .  B2 -  .  .  E3 -  .  .  B2 -  .  . |
          G2 -  .  .  .  .  .  .  B2 -  .  .  D3 -  .  . |
          C3 -  .  .  C3 -  G2 -  C3 -  .  .  E3 -  .  . |
          A2 -  .  .  A2 -  E3 -  A2 -  .  .  C3 -  .  . |
          F2 -  .  .  A2 -  .  .  G2 -  .  .  B2 -  .  . |
          C3 -  .  .  G2 -  .  .  C3 -  -  -  -  -  .  . |`,
      },
      // 打楽器：B の部分は軽く、区切りの小節で小さな「おかず」
      {
        wave: 'noise',
        vol: 0.05,
        notes: `
          k . x . s . x . k . x k s . x . | k . x . s . x . k . x k s . x . |
          k . x . s . x . k . x k s . x . | k . x . s . x . k . x k s . x . |
          k . x . s . x . k . x k s . x . | k . x . s . x . k . x k s . x . |
          k . x . s . x . k . x k s . x . | k . x . s . x . k . s . s s s s |
          k . x . x . x . k . x . x . x . | k . x . x . x . k . x . x . x . |
          k . x . x . x . k . x . x . x . | k . x . x . x . k . x . x . x . |
          k . x . s . x . k . x k s . x . | k . x . s . x . k . x k s . x . |
          k . x . s . x . k . x k s . x . | k . x . s . x . k . s . s s s s |`,
      },
    ],
  },

  // 宿屋：ヘ長調、3 拍子のワルツ。静かに落ち着いて。「ブン・チャッ・チャッ」の伴奏に、やまびこのかかったメロディ
  inn: {
    bpm: 92,
    stepsPerBeat: 2,
    channels: [
      {
        wave: 'square',
        duty: 0.5,
        vol: 0.09,
        vibrato: 22,
        echo: { steps: 3, vol: 0.3 },
        notes: `
          A4 -  -  C5 F5 -  | E5 -  -  D5 C5 - |
          D5 -  -  F5 A5 -  | G5 -  F5 -  D5 - |
          C5 -  A4 -  C5 F5 | E5 -  G5 -  E5 C5 |
          D5 -  F5 E5 -  C5 | F5 -  -  -  -  . |`,
      },
      {
        wave: 'square',
        duty: 0.25,
        vol: 0.04,
        gate: 0.6,
        sustain: 0.5,
        notes: `
          .      .      A3+C4  .      A3+C4  .      | .      .      G3+C4  .      G3+C4  . |
          .      .      A3+D4  .      A3+D4  .      | .      .      Bb3+D4 .      Bb3+D4 . |
          .      .      A3+C4  .      A3+C4  .      | .      .      G3+C4  .      G3+C4  . |
          .      .      Bb3+D4 .      Bb3+D4 .      | .      .      A3+C4  .      .      . |`,
      },
      {
        wave: 'triangle',
        vol: 0.3,
        notes: `
          F2  -   .   .   C3  .   | C3  -   .   .   G2  . |
          D3  -   .   .   A2  .   | Bb2 -   .   .   F2  . |
          F2  -   .   .   C3  .   | C3  -   .   .   G2  . |
          Bb2 -   .   .   F2  .   | F2  -   .   .   .   . |`,
      },
    ],
  },
};
