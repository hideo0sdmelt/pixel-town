/*
 * ミニマップ。今いる場面の全体を、1 マス 2 ピクセルの色で簡単に描く。
 * 主人公の位置は向きの分かる赤い三角、入れる場所は黄色。
 */
import { K, T } from '../config';
import type { SceneId } from '../data/types';
import type { Dir } from '../logic/dir';
import type { Entity } from '../logic/entities';
import { check } from '../logic/progress';
import type { Scene } from '../logic/world';
import { fill, makeCanvas } from './canvas';

/** 1 マスを何ピクセルで描くか */
const PX = 2;

/** 地図の記号ごとの色（場面の絵の組ごと） */
const COLORS: Record<Scene['def']['tileset'], Record<string, string>> = {
  town: { T: '#2b6e36', Y: '#2b6e36', '.': '#5fb34a', f: '#5fb34a', '=': '#e3c48c', W: '#41a6f6', o: '#94b0c2', s: '#a8642c', b: '#a8642c', '~': '#41a6f6', k: '#a8642c', C: '#8f8f9c', E: '#1a1c2c' },
  inn: { X: '#2b2d42', w: '#e9d3a4', v: '#9fe4ff', F: '#e9d3a4', '.': '#c08552', r: '#b13e53', t: '#7a4a2a', c: '#8a4b22', Q: '#f4f4f4', q: '#41a6f6', p: '#38b764', m: '#5d4a3a', U: '#5d4a3a', D: '#5d4a3a', d: '#e0a040', e: '#c08552', B: '#a8642c', o: '#8f8f9c', h: '#8a4b22' },
  cave: { '#': '#231d29', l: '#ffcd75', '.': '#4a3c36', x: '#e9d3a4', r: '#6e6e7c', b: '#a8642c', k: '#4a3c36', s: '#ffcd75', L: '#c2c3c7', J: '#c2c3c7', a: '#ffcd75' },
};

const cache = new Map<SceneId, { rev: number; img: HTMLCanvasElement }>();

/** 場面の全体を、1 マス px ピクセルの色で描いた絵（デバッグメニューのワープ地図でも使う） */
export function mapImage(s: Scene, px = PX): HTMLCanvasElement {
  const c = makeCanvas(s.W * px, s.H * px);
  const g = c.getContext('2d')!;
  const colors = COLORS[s.def.tileset];
  for (let y = 0; y < s.H; y++) {
    for (let x = 0; x < s.W; x++) {
      const b = s.bmap[y][x];
      fill(g, x * px, y * px, px, px, b ? b.roof[0] : (colors[s.map[y][x]] ?? '#5fb34a'));
    }
  }
  // 地図の外にある入口（道の先へ出る所）は、いちばん近い端のマスに印をつける
  const clamp = (v: number, max: number) => Math.max(0, Math.min(max - 1, v));
  for (const w of s.def.warps) if (check(w.if)) fill(g, clamp(w.x, s.W) * px, clamp(w.y, s.H) * px, px, px, '#ffe36e');
  return c;
}

export function drawMinimap(ctx: CanvasRenderingContext2D, s: Scene, hero: Entity, view: number) {
  let c = cache.get(s.def.id);
  if (c?.rev !== s.rev) {
    c = { rev: s.rev, img: mapImage(s) };
    cache.set(s.def.id, c);
  }
  const m = c.img;
  const x = view - m.width - 6;
  const y = 6;
  fill(ctx, x - 2, y - 2, m.width + 4, m.height + 4, '#f3efe0');
  fill(ctx, x - 1, y - 1, m.width + 2, m.height + 2, K);
  ctx.globalAlpha = 0.92;
  ctx.drawImage(m, x, y);
  ctx.globalAlpha = 1;
  // 主人公（歩いている途中も、近いほうのマスに出す）
  const hx = Math.round(hero.px / T);
  const hy = Math.round(hero.py / T);
  drawArrow(ctx, x + hx * PX + PX / 2, y + hy * PX + PX / 2, hero.dir);
}

/** 主人公の印：向いている方を指す赤い三角（黒い縁取り）。r=赤 k=黒 */
const ARROW: Record<Dir, string[]> = {
  up: ['..kk..', '.krrk.', '.krrk.', 'krrrrk', 'kkkkkk'],
  down: ['kkkkkk', 'krrrrk', '.krrk.', '.krrk.', '..kk..'],
  left: ['...kk', '.kkrk', 'krrrk', 'krrrk', '.kkrk', '...kk'],
  right: ['kk...', 'krkk.', 'krrrk', 'krrrk', 'krkk.', 'kk...'],
};
const ARROW_COLORS: Record<string, string> = { r: '#e83b3b', k: K };

/** 矢印を、マスの中心 (cx, cy) に合わせて描く */
function drawArrow(ctx: CanvasRenderingContext2D, cx: number, cy: number, dir: Dir) {
  const rows = ARROW[dir];
  const ox = Math.round(cx - rows[0].length / 2);
  const oy = Math.round(cy - rows.length / 2);
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      const c = ARROW_COLORS[ch];
      if (c) fill(ctx, ox + i, oy + j, 1, 1, c);
    }),
  );
}
