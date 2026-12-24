/*
 * 宿屋「やすらぎ亭」の中。
 *
 * 地図の記号
 *   X 壁の上（天井）  w 壁        v 窓のある壁   F 地図が貼ってある壁
 *   . 床              r じゅうたん  c カウンター   Q ベッドの頭   q ベッドの足
 *   t テーブル        p 鉢植え      m 出口
 */
import { human } from './looks';
import type { SceneDef } from './types';

export const INN: SceneDef = {
  id: 'inn',
  tileset: 'inn',
  music: 'inn',
  map: [
    'XXXXXXXXXXXXXX',
    'XwwvwwwFwwvwwX',
    'Xp...........X',
    'Xccccc...Q.Q.X',
    'X........q.q.X',
    'X............X',
    'X..rrrr......X',
    'X..rtrr......X',
    'X..rrrr......X',
    'XXXXXXmXXXXXXX',
  ],
  solid: 'XwvFcQqtpm',
  talkOver: 'c',

  warps: [
    // 出口
    { x: 6, y: 9, to: 'town', tx: 5, ty: 12, dir: 'down' },
  ],

  examine: {
    c: ['よく磨かれたカウンターだ。', '宿帳が開いたまま置いてある。'],
    Q: ['ふかふかのベッドだ。', 'お日さまのにおいがする。'],
    q: ['ふかふかのベッドだ。', 'お日さまのにおいがする。'],
    t: ['テーブルの上で、お茶が湯気を立てている。'],
    p: ['大きな鉢植えだ。葉がつやつやしている。'],
    v: ['窓の外に、広場の噴水が見える。'],
    F: [
      // 初めて調べると、行商人が近づいてきて説明する
      {
        if: { not: 'heard_map' },
        steps: [
          { say: ['壁に町の古い地図が貼ってある。', '北の森のあたりだけ、何も描かれていない。'] },
          { say: ['おや、その地図が気になるかい？'], who: 'peddler' },
          { goto: 'hero', speed: 1.5, who: 'peddler' },
          { face: 'peddler', who: 'hero' },
          { say: ['北の森はな、入った者がみんな、気づくと入り口に戻っているそうだ。', 'だから、誰にも地図が描けないのさ。'], who: 'peddler' },
          { set: 'heard_map' },
          { goto: 'home', nowait: true, who: 'peddler' },
        ],
      },
      { steps: [{ say: ['壁に町の古い地図が貼ってある。', '北の森のあたりだけ、何も描かれていない。'] }] },
    ],
  },

  npcs: [
    {
      x: 3, y: 2, name: '宿屋のおかみ', look: human('#7a3a28', '#f4f4f4', '#c2c3c7', '#5d4a3a'),
      // 初めて話しかけたときだけのあいさつ
      events: [{ if: { not: 'talked:inn:0' }, steps: [{ say: ['いらっしゃい。やすらぎ亭へようこそ。', '素泊まり一泊 10G だよ。……おや、お財布を持っていないのかい。'] }] }],
      lines: [
        ['表で娘に会ったかい？ 掃除をはりきってくれてね、助かってるよ。'],
        ['うちのシチューは町いちばんさ。夕方になったら食べにおいで。'],
      ],
    },
    {
      key: 'peddler', x: 5, y: 7, dir: 'left', name: '行商人', look: human('#4a3a2a', '#a8642c', '#6b4420', '#3a2a1e'),
      lines: [
        ['わしは峠の向こうから来た行商人さ。', 'この宿のシチューは、旅の疲れが吹き飛ぶ味だよ。'],
        ['帰ろうにも、門番さんが「外の道はまだ危ない」と言って通してくれんのだ。'],
      ],
    },
  ],
};
