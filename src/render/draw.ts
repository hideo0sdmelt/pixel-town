/*
 * 毎フレームの描画。状態は読むだけで、書き換えない。
 */
import { K, T, VH, VW } from '../config';
import { ITEMS } from '../data/items';
import { cheats } from '../logic/cheats';
import { fx } from '../logic/effects';
import { talkTarget } from '../logic/interact';
import { hasFlag, talkedFlag } from '../logic/progress';
import { fadeAlpha } from '../logic/warp';
import type { Entity } from '../logic/entities';
import { hero, scene, type Scene } from '../logic/world';
import { backgroundOf, piecesOf } from './background';
import { fill } from './canvas';
import { drawMinimap } from './minimap';
import { spritesOf } from './sprites';

let ctx: CanvasRenderingContext2D;
/** カメラの位置（地図の左上からのピクセル） */
let cx = 0, cy = 0;

const R = (x: number, y: number, w: number, h: number, c: string) => fill(ctx, x, y, w, h, c);

export function initRenderer(canvas: HTMLCanvasElement) {
  ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
}

/** 主人公を真ん中に。地図が画面より小さければ、地図を真ん中に置く */
function camera(size: number, view: number, p: number) {
  if (size <= view) return Math.round((size - view) / 2);
  return Math.round(Math.max(0, Math.min(size - view, p + 8 - view / 2)));
}

/** 角を落とした四角 */
function chamfer(x: number, y: number, w: number, h: number, c: string) {
  R(x + 2, y, w - 4, h, c); R(x, y + 2, w, h - 4, c); R(x + 1, y + 1, w - 2, h - 2, c);
}

/** 噴水（水が動くので毎フレーム描く） */
function fountain(fx: number, fy: number, clock: number) {
  const X = fx * T - cx, Y = fy * T - cy;
  chamfer(X + 1, Y + 2, 30, 29, K); chamfer(X + 2, Y + 3, 28, 27, '#94b0c2'); R(X + 4, Y + 3, 24, 1, '#c2d3df');
  chamfer(X + 5, Y + 6, 22, 21, '#5f7a92'); chamfer(X + 6, Y + 7, 20, 19, '#41a6f6');
  // 水面の波紋
  const ph = (clock * 1.5) % 1, rr = Math.round(3 + ph * 7);
  R(X + 16 - rr, Y + 17, rr * 2, 1, '#9fe4ff'); R(X + 16 - rr + 2, Y + 21, (rr - 2) * 2, 1, '#73c5f2');
  // 柱と皿
  R(X + 13, Y + 10, 6, 10, K); R(X + 14, Y + 11, 4, 9, '#c2d3df'); R(X + 14, Y + 11, 1, 9, '#e6eef4'); R(X + 10, Y + 8, 12, 4, K); R(X + 11, Y + 9, 10, 2, '#c2d3df');
  // しぶき
  for (let i = 0; i < 6; i++) {
    const p = (clock * 1.2 + i / 6) % 1, side = i % 2 ? 1 : -1, dx = Math.round(side * (2 + p * 7)), dy = Math.round(-4 + p * p * 14 - p * 6);
    R(X + 16 + dx, Y + 8 + dy, 1, 1, '#bfeeff');
  }
  R(X + 15, Y + 5 + Math.round(Math.sin(clock * 8)), 2, 3, '#bfeeff');
}

/** 話しかけられる相手の吹き出し。まだ話していない人は黄色に「！」、話したことのある人は白に「…」 */
function talkBubble(clock: number) {
  const n = talkTarget(hero);
  if (!n) return;
  const x = Math.round(n.px) - cx + 9, y = Math.round(n.py) - cy - 9 + (Math.floor(clock * 2) % 2);
  const talked = hasFlag(talkedFlag(n.id));
  R(x, y, 9, 7, K); R(x + 1, y + 1, 7, 5, talked ? '#f4f4f4' : '#ffe36e'); R(x + 2, y + 7, 2, 1, K);
  if (talked) { R(x + 2, y + 3, 1, 1, K); R(x + 4, y + 3, 1, 1, K); R(x + 6, y + 3, 1, 1, K); }
  else { R(x + 4, y + 1, 1, 3, K); R(x + 4, y + 5, 1, 1, K); }
}

/** 地面に落ちている物（金の縁に色つきの石。ときどき光る） */
function pickups(clock: number) {
  for (const p of scene().def.pickups ?? []) {
    if (hasFlag(p.flag)) continue;
    const x = p.x * T - cx + 5, y = p.y * T - cy + 6;
    const { color, shape } = ITEMS[p.item];
    if (shape === 'key') {
      R(x - 2, y, 5, 5, K); R(x + 3, y + 1, 6, 3, K); R(x + 5, y + 3, 4, 3, K);
      R(x - 1, y + 1, 3, 3, color); R(x, y + 2, 1, 1, K); R(x + 2, y + 2, 6, 1, color); R(x + 6, y + 3, 1, 2, color);
    } else {
      R(x + 1, y, 4, 6, K); R(x, y + 1, 6, 4, K);
      R(x + 1, y + 1, 4, 4, '#ffcd75'); R(x + 2, y + 2, 2, 2, color);
      R(x + 2, y + 2, 1, 1, '#f4f4f4');
    }
    // 2 秒に 1 回、少しだけきらっとする
    if (clock % 2 < 0.25) { R(x + 6, y - 3, 1, 3, '#f4f4f4'); R(x + 5, y - 2, 3, 1, '#f4f4f4'); }
  }
}

/** 開発用：マス目と、主人公の座標（デバッグメニューの「マス目と座標」） */
function grid(W: number, H: number) {
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  for (let x = 0; x <= W; x++) ctx.fillRect(x * T - cx, 0, 1, VH);
  for (let y = 0; y <= H; y++) ctx.fillRect(0, y * T - cy, VW, 1);
  const label = `${scene().def.id} ${hero.x},${hero.y} ${hero.dir}`;
  ctx.font = '8px monospace';
  ctx.textBaseline = 'top';
  R(2, VH - 12, ctx.measureText(label).width + 4, 10, 'rgba(0,0,0,.7)');
  ctx.fillStyle = '#9fe4ff';
  ctx.fillText(label, 4, VH - 11);
}

/** 今の歩きの絵 */
function frameOf(e: Entity) {
  const f = e.moving ? (e.t < 0.5 ? (e.step % 2 ? 1 : 2) : 0) : 0;
  return spritesOf(e)[e.dir][f];
}

/** 人を 1 人描く（影と、歩きの絵） */
function drawEntity(e: Entity) {
  const x = Math.round(e.px) - cx, y = Math.round(e.py) - cy;
  ctx.fillStyle = 'rgba(20,40,20,.28)';
  ctx.fillRect(x + 4, y + 13, 8, 2);
  ctx.fillRect(x + 3, y + 14, 10, 1);
  ctx.drawImage(frameOf(e), x, y - 2);
}

/** 屋根の向こうからのぞかせる、頭の高さ（絵の上からのピクセル） */
const HEAD = 9;

/**
 * 建物の裏にいる人は、頭だけ屋根の上に出す（体は建物に隠れたまま）。
 * 頭を出すのは、いちばん上の段に立ったときの頭の下端（top + HEAD - 2）より上の部分だけ。
 * 2 階建ての家の 2 段目のように奥まで入ると、頭も屋根に隠れる（歩いている途中は少しずつ隠れていく）
 */
function peekHeads(s: Scene) {
  for (const b of s.def.buildings ?? []) {
    const left = b.x * T, right = (b.x + b.w) * T, top = b.y * T, foot = (b.y + b.h) * T;
    for (const e of s.ents) {
      const behind = e.py + T < foot && e.py + T > top;
      const over = e.px + T > left && e.px < right;
      if (!behind || !over) continue;
      const py = Math.round(e.py);
      const h = Math.min(HEAD, top + HEAD - 2 - (py - 2));
      if (h <= 0) continue;
      ctx.drawImage(frameOf(e), 0, 0, T, h, Math.round(e.px) - cx, py - cy - 2, T, h);
    }
  }
}

/**
 * busy：会話やメニューの最中（吹き出しを出さない）
 * minimap：ミニマップを出すか
 */
export function draw(clock: number, busy: boolean, minimap: boolean) {
  const s = scene();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, VW, VH);
  cx = camera(s.W * T, VW, hero.px);
  cy = camera(s.H * T, VH, hero.py);
  if (fx.shake > 0) {
    cx += Math.round(Math.sin(clock * 70) * 2);
    cy += Math.round(Math.sin(clock * 53) * 1.5);
  }
  ctx.drawImage(backgroundOf(s), -cx, -cy);
  if (s.def.fountain) fountain(s.def.fountain.x, s.def.fountain.y, clock);

  pickups(clock);

  // 足もとが下（手前）にあるものほど後に描く。建物の裏にいる人は、建物に隠れる
  type Item = { foot: number; draw: () => void };
  const items: Item[] = s.ents.map((e) => ({ foot: e.py + T, draw: () => drawEntity(e) }));
  for (const p of piecesOf(s)) items.push({ foot: p.foot, draw: () => ctx.drawImage(p.img, p.x - cx, p.y - cy) });
  items.sort((a, b) => a.foot - b.foot);
  for (const it of items) it.draw();
  peekHeads(s);

  if (fx.tint) R(0, 0, VW, VH, fx.tint);
  if (!busy && !hero.moving) talkBubble(clock);
  if (cheats.grid) grid(s.W, s.H);
  if (minimap) drawMinimap(ctx, s, hero, VW);

  // イベントの暗転（白などでも覆える）と、場面を移るときの暗転
  if (fx.cover > 0) {
    ctx.globalAlpha = fx.cover;
    R(0, 0, VW, VH, fx.color);
    ctx.globalAlpha = 1;
  }
  const a = fadeAlpha();
  if (a > 0) {
    ctx.fillStyle = `rgba(0,0,0,${a})`;
    ctx.fillRect(0, 0, VW, VH);
  }
}
