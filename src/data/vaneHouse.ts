/*
 * 風見鶏の家（町の北東の紫の屋根の家）の中。1 階と 2 階。
 * 宿屋の中と同じ絵の組を使う。
 *
 * 地図の記号（宿屋の中と同じもの以外）
 *   U 上り階段の上の端（壁の段にあいた口。段を上りきって向かうと 2 階へ）
 *   u 上り階段の段（床の上。上下にしか出入りできない）
 *   D 下り階段（床にあいた穴。手前から向かうと 1 階へ）
 *   o かまど    h 本棚
 */
import type { SceneDef } from './types';

/** 1 階：居間と台所 */
export const VANE_HOUSE_1F: SceneDef = {
  id: 'vaneHouse1f',
  tileset: 'inn',
  music: 'inn',
  map: [
    'XXXXXXXXXXXX',
    'XwvwowwvwwUX',
    'X.........uX',
    'X.........uX',
    'X.rrr......X',
    'X.rtr....p.X',
    'X.rrr......X',
    'X..........X',
    'XXXXXmXXXXXX',
  ],
  solid: 'XwvoUtpm',
  upDownOnly: 'u',

  warps: [
    // 出口
    { x: 5, y: 8, to: 'town', tx: 19, ty: 7, dir: 'down' },
    // 2 階へ
    { x: 10, y: 1, from: 'up', to: 'vaneHouse2f', tx: 10, ty: 4, dir: 'down' },
  ],

  examine: {
    o: ['かまどの上で、鍋がことこと煮えている。', 'いいにおいだ。'],
    t: ['テーブルの上で、お茶が湯気を立てている。', 'となりの皿のパイは、ひと切れだけもう食べられている。'],
    p: ['大きな鉢植えだ。葉がつやつやしている。'],
    v: ['窓の外に、町の通りが見える。'],
    U: ['2 階へ続く階段だ。'],
    u: ['2 階へ続く階段だ。'],
  },

  npcs: [],
};

/** 2 階：寝室 */
export const VANE_HOUSE_2F: SceneDef = {
  id: 'vaneHouse2f',
  tileset: 'inn',
  music: 'inn',
  map: [
    'XXXXXXXXXXXX',
    'XwvwhhwvwwwX',
    'X.Q.Q.....DX',
    'X.q.q.....DX',
    'X..........X',
    'X......rrr.X',
    'Xp.....rrr.X',
    'XXXXXXXXXXXX',
  ],
  solid: 'XwvhDQqp',

  warps: [
    // 1 階へ
    { x: 10, y: 3, from: 'up', to: 'vaneHouse1f', tx: 10, ty: 4, dir: 'down' },
  ],

  examine: {
    Q: ['ベッドが 2 つ並んでいる。', '片方の枕もとに、木彫りのにわとりが置いてある。'],
    q: ['ベッドが 2 つ並んでいる。', '片方の枕もとに、木彫りのにわとりが置いてある。'],
    h: ['本棚に、料理の本と絵本がぎっしり並んでいる。', '『かぜみどりの　ぼうけん』という絵本が、いちばんくたびれている。'],
    p: ['大きな鉢植えだ。葉がつやつやしている。'],
    v: ['窓から、屋根の上の風見鶏の足もとが見える。'],
    D: ['1 階へ続く階段だ。'],
  },

  npcs: [],
};
