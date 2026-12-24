/*
 * 風見鶏の家（町の北東の紫の屋根の家）の中。1 階と 2 階。
 * 宿屋の中と同じ絵の組を使う。
 *
 * 地図の記号（宿屋の中と同じもの以外）
 *   U 上り階段の上の端（壁の段にあいた口。段を上りきって向かうと 2 階へ）
 *   u 上り階段の段（床の上。上下にしか出入りできない）
 *   D 下り階段（床にあいた穴。手前から向かうと 1 階へ）
 *   o かまど    h 本棚
 *   d 物置の扉（閉まっている）  e 開いた扉  B 木箱
 */
import { cat, human } from './looks';
import type { SceneDef } from './types';

/**
 * 1 階：居間と台所。右に、鍵のかかった物置がある。
 * イベントの見本：入ると家の人が話しかけてくる → 2 階で鍵を拾う → 物置の扉が開く → ねこが居間へ移る
 */
export const VANE_HOUSE_1F: SceneDef = {
  id: 'vaneHouse1f',
  tileset: 'inn',
  music: 'inn',
  map: [
    'XXXXXXXXXXXXXXXX',
    'XwvwowwvwwUXXXXX',
    'X.........uXXXXX',
    'X.........uXhwhX',
    'X.rrr......X..BX',
    'X.rtr....p.d...X',
    'X.rrr......X...X',
    'X..........XB..X',
    'XXXXXmXXXXXXXXXX',
  ],
  solid: 'XwvoUtpmdhB',
  // 物置の鍵を開けると、扉が開く
  changes: [{ if: { flag: 'storeroom_open' }, put: [['e', 11, 5]] }],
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
    h: ['棚に、ジャムのびんがずらりと並んでいる。'],
    B: ['木箱の中に、古い風車の羽根がしまってある。'],
    d: [
      {
        if: { has: 'storeroomKey' },
        steps: [
          { say: ['物置の鍵を使った。'] },
          { sound: 'switch' },
          { wait: 0.4 },
          { take: 'storeroomKey' },
          { set: 'storeroom_open' },
          { sound: 'door' },
          { wait: 0.3 },
          { say: ['扉が開いた！'] },
        ],
      },
      { steps: [{ sound: 'bump' }, { say: ['物置の扉だ。鍵がかかっている。', '……中から、カリカリと音がする。'] }] },
    ],
  },

  triggers: [
    // 初めて入ったとき、家の人が近づいてきて話しかける
    {
      on: 'enter',
      if: { not: 'met_madam' },
      steps: [
        { wait: 0.3 },
        { turn: ['down'], who: 'madam' },
        { say: ['あら、お客さん？'], who: 'madam' },
        { goto: 'hero', speed: 1.5, who: 'madam' },
        { face: 'madam', who: 'hero' },
        { say: ['いらっしゃい。ゆっくりしていってね。', 'そうそう、物置の鍵を見かけなかった？ 2 階のどこかに落としたみたいなの。', 'うちのねこのトラも、朝から見あたらないのよ。'], who: 'madam' },
        { set: 'met_madam' },
        { goto: 'home', nowait: true, who: 'madam' },
      ],
    },
    // 物置に足を踏み入れたとき、奥のねこが気づく
    {
      on: 'step',
      at: [[12, 5]],
      if: { flag: 'storeroom_open', not: 'cat_out' },
      steps: [
        { say: ['……ガサッ。'] },
        { faceHero: true, who: 'storeCat' },
        { wait: 0.4 },
        { say: ['ニャッ！'], who: 'storeCat' },
        // 暗くしている間に、ねこを居間へ移す（物置のねこが消え、居間のねこが現れる）
        { fade: 'out' },
        { set: 'cat_out' },
        { wait: 0.4 },
        { fade: 'in' },
        { say: ['ねこは足もとをすりぬけて、居間へ走っていった。'] },
      ],
    },
  ],

  npcs: [
    {
      key: 'madam', x: 6, y: 2, dir: 'up', name: '風見鶏の家のおばさん', look: human('#6b3a2a', '#8a5aa8', '#553a73', '#553a73'),
      events: [
        {
          if: { flag: 'cat_out', not: 'cat_thanked' },
          steps: [
            { say: ['まあ、トラ！ 物置に閉じこめちゃってたのね。', '見つけてくれて、ありがとう。'] },
            { set: 'cat_thanked' },
          ],
        },
        { if: { flag: 'storeroom_open', not: 'cat_out' }, steps: [{ say: ['物置、開いたのね。中の様子を見てきてくれる？'] }] },
        { if: { has: 'storeroomKey' }, steps: [{ say: ['それ、物置の鍵だわ！', '物置は、この部屋の右の扉よ。開けてみてくれる？'] }] },
        { if: { not: 'storeroom_open' }, steps: [{ say: ['物置の鍵、2 階のどこかにあると思うんだけど……'] }] },
      ],
      lines: [
        ['トラったら、すっかりご機嫌ね。'],
        ['パイが焼けたら、また寄ってちょうだい。'],
      ],
    },
    { key: 'storeCat', x: 13, y: 4, name: 'ねこ', look: cat, if: { not: 'cat_out' }, lines: [['ニャー。']] },
    { key: 'cat', x: 2, y: 3, r: 2, spd: 2.5, name: 'トラ', look: cat, if: { flag: 'cat_out' }, lines: [['ニャー！'], ['（足もとに体をすりよせてくる）']] },
  ],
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

  pickups: [{ x: 5, y: 6, item: 'storeroomKey', flag: 'got_storeroom_key' }],

  npcs: [],
};
