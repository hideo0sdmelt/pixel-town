/*
 * 主人公と町の人たち。見た目の色とセリフはここで決める。
 */
import { K } from '../config';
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

export type Look = { kind: 'human'; pal: Palette } | { kind: 'cat' };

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
}

const SKIN = '#f5c8a0';
const human = (h: string, c: string, d: string, p: string, s = SKIN): Look => ({ kind: 'human', pal: { h, s, c, d, p, e: K } });
const cat: Look = { kind: 'cat' };

export const HERO: EntityDef = { x: 11, y: 12, spd: 5, look: human('#6b3d22', '#3b5dc9', '#29366f', '#5d4a3a') };

export const NPCS: EntityDef[] = [
  {
    x: 6, y: 7, name: '宿屋の娘', look: human('#a0522d', '#e47ab4', '#b04f86', '#e47ab4'),
    lines: [
      ['いらっしゃいませ！ 宿屋「やすらぎ亭」へようこそ。', '……と言いたいんですけど、今日はお掃除の日で、扉を閉めているんです。'],
      ['広場の向こうの道具屋さん、品ぞろえがいいって評判ですよ。'],
    ],
  },
  {
    x: 19, y: 7, name: '道具屋の主人', look: human('#3a2a1e', '#38b764', '#257179', '#5d4a3a'),
    lines: [
      ['よう、旅の人！ うちは薬草から地図まで、なんでもそろう道具屋だ。', 'ただ、今日は棚卸しでな。また今度寄ってくれ。'],
      ['北の森か？ あそこは木が深くてな。誰も奥まで入ったことがないんだ。'],
    ],
  },
  {
    x: 6, y: 9, dir: 'left', name: 'おじいさん', look: human('#d8d8e0', '#8a6f9e', '#5d4a73', '#5d4a73'),
    lines: [
      ['ここは風見の町。', '丘から吹きおろす風で、昔は風車がたくさん回っておったんじゃ。'],
      ['この井戸の水はな、どんな日照りの夏でも涸れたことがないんじゃよ。'],
    ],
  },
  {
    x: 10, y: 10, name: '女の子', r: 3, look: human('#e0a030', '#ef7d57', '#b13e53', '#ef7d57'),
    lines: [
      ['ねえねえ、噴水の水ってすっごく冷たいんだよ！'],
      ['あたし、町じゅうの人の名前、ぜーんぶ言えるんだ。'],
      ['ネコさん見なかった？ いつも門のほうでお昼寝してるの。'],
    ],
  },
  {
    x: 14, y: 13, name: '男の子', r: 3, look: human('#2b2b3a', '#41a6f6', '#29366f', '#5d4a3a'),
    lines: [
      ['ぼく、大きくなったら冒険者になるんだ！', 'そのときは、門番さんも通してくれるよね？'],
      ['木の枝で剣のけいこしてるんだ。えいっ、やあっ！'],
    ],
  },
  {
    x: 21, y: 15, dir: 'left', name: '鍛冶屋', look: human('#1f1f1f', '#8f8f9c', '#566c86', '#3a2a1e', '#e0a878'),
    lines: [
      ['カン、カン……おう、見ない顔だな。', 'いま蹄鉄を打ってるところだ。この町の馬は働き者だからな。'],
      ['刃物の手入れなら任せとけ。今日は炉の火の機嫌もいい。'],
    ],
  },
  {
    x: 11, y: 17, dir: 'up', name: '門番', look: human('#5d4a3a', '#b13e53', '#5d275d', '#333c57'),
    lines: [['ここから先は町の外だ。', '外の道はまだ整っていない。すまんが、通すわけにはいかん。']],
  },
  {
    x: 12, y: 17, dir: 'up', name: '門番', look: human('#2b2b3a', '#b13e53', '#5d275d', '#333c57'),
    lines: [['異常なし！', '……ふあ。いや、居眠りなどしておらんぞ。']],
  },
  {
    x: 9, y: 16, name: 'ねこ', r: 3, spd: 2.5, look: cat,
    lines: [['ニャー。'], ['（ゴロゴロと、のどを鳴らしている）']],
  },
];
