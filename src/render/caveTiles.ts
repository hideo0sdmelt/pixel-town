/*
 * 洞窟の中の背景（岩壁・地面・置いてある物）を一度だけ描く。
 */
import { K, PAD, T } from '../config';
import type { Scene } from '../logic/world';
import { fill, makeBackground, rnd } from './canvas';

let g: CanvasRenderingContext2D;
let sc: Scene;
const R = (x: number, y: number, w: number, h: number, c: string) => fill(g, x, y, w, h, c);

/** 地図の外は岩壁として扱う */
const ch = (x: number, y: number) => (x >= 0 && y >= 0 && x < sc.W && y < sc.H ? sc.map[y][x] : '#');
const isWall = (c: string) => '#la'.includes(c);

function ground(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#4a3c36');
  for (let i = 0; i < 5; i++) R(X + ((rnd(x, y, i) * 14) | 0), Y + ((rnd(x, y, i + 7) * 14) | 0), 2, 1, i % 2 ? '#3a2e2a' : '#6a564a');
  // 岩壁の根もとの影
  if (isWall(ch(x, y - 1))) { R(X, Y, T, 3, '#2e2420'); R(X, Y + 3, T, 1, '#3a2e2a'); }
  if (isWall(ch(x - 1, y))) R(X, Y, 2, T, '#3a2e2a');
  if (isWall(ch(x + 1, y))) R(X + 14, Y, 2, T, '#3a2e2a');
}

/** 岩壁。下が地面なら、こちらを向いた岩肌を描く */
function wall(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#231d29');
  if (isWall(ch(x, y + 1))) {
    if (rnd(x, y, 20) < 0.4) R(X + ((rnd(x, y, 21) * 12) | 0), Y + ((rnd(x, y, 22) * 12) | 0), 3, 1, '#2f2836');
    return;
  }
  R(X, Y + 4, T, 12, '#5a4a5e');
  R(X, Y + 4, T, 2, '#7a6a7e');
  for (let i = 0; i < 3; i++) { const px = X + ((rnd(x, y, i + 30) * 12) | 0), py = Y + 7 + i * 3; R(px, py, 4, 1, '#463a4a'); R(px, py - 1, 2, 1, '#8a7a8e'); }
  R(X, Y + 15, T, 1, '#2e2420');
}

/** ランプのかかった岩壁 */
function lamp(x: number, y: number) {
  wall(x, y);
  const X = x * T, Y = y * T;
  R(X + 7, Y + 3, 2, 3, K);
  R(X + 5, Y + 6, 6, 8, K); R(X + 6, Y + 7, 4, 6, '#ffcd75'); R(X + 7, Y + 9, 2, 3, '#ef7d57'); R(X + 6, Y + 7, 4, 1, '#ffe9b0');
  // 灯りが岩肌に映る
  R(X + 3, Y + 8, 1, 4, '#9a7a6a'); R(X + 12, Y + 8, 1, 4, '#9a7a6a');
}

/** 出口。外の光が差しこんでいる */
function exit(x: number, y: number) {
  const X = x * T, Y = y * T;
  const shades = ['#6a5a4a', '#8a7a62', '#b8a47e', '#e9d3a4'];
  shades.forEach((c, i) => R(X, Y + i * 4, T, 4, c));
  R(X, Y, 1, T, '#2e2420'); R(X + 15, Y, 1, T, '#2e2420');
}

function rubble(x: number, y: number) {
  ground(x, y);
  const X = x * T, Y = y * T;
  const rock = (rx: number, ry: number, w: number, h: number) => { R(rx, ry + 1, w, h - 2, K); R(rx + 1, ry, w - 2, h, K); R(rx + 1, ry + 1, w - 2, h - 2, '#6e6e7c'); R(rx + 1, ry + 1, w - 3, 1, '#a0a0ae'); };
  rock(X + 1, Y + 7, 8, 8); rock(X + 7, Y + 8, 8, 7); rock(X + 4, Y + 2, 8, 7);
}

function crate(x: number, y: number) {
  ground(x, y);
  const X = x * T, Y = y * T;
  R(X + 1, Y + 3, 14, 12, K); R(X + 2, Y + 4, 12, 10, '#a8642c'); R(X + 2, Y + 4, 12, 2, '#c98a4b');
  R(X + 2, Y + 8, 12, 1, '#6b4420'); R(X + 7, Y + 4, 1, 10, '#6b4420');
  R(X + 3, Y + 1, 2, 3, '#c98a4b'); R(X + 6, Y + 2, 2, 2, '#c98a4b'); // はみ出した柄
}

function pickaxe(x: number, y: number) {
  ground(x, y);
  const X = x * T, Y = y * T;
  for (let i = 0; i < 10; i++) R(X + 4 + i, Y + 14 - i, 2, 1, i < 9 ? '#8a5a2b' : K);
  R(X + 9, Y + 2, 8, 2, K); R(X + 8, Y + 3, 3, 2, K); R(X + 10, Y + 3, 6, 1, '#c2c3c7'); R(X + 8, Y + 4, 2, 1, '#8f8f9c');
}

/** 工事中の看板（黄色と黒のしま） */
function sign(x: number, y: number) {
  ground(x, y);
  const X = x * T, Y = y * T;
  R(X + 3, Y + 9, 2, 6, K); R(X + 11, Y + 9, 2, 6, K);
  R(X + 1, Y + 2, 14, 8, K); R(X + 2, Y + 3, 12, 6, '#ffcd75');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) R(X + 2 + ((i * 4 + j) % 12), Y + 3 + j, 2, 1, '#1a1c2c');
}

/** 地面に立つ古いレバー。right なら右に倒れている */
function lever(x: number, y: number, right: boolean) {
  ground(x, y);
  const X = x * T, Y = y * T;
  R(X + 3, Y + 10, 10, 5, K); R(X + 4, Y + 11, 8, 3, '#8f8f9c'); R(X + 4, Y + 11, 8, 1, '#c2c3c7');
  for (let i = 0; i < 7; i++) R(X + (right ? 7 + Math.round(i * 0.7) : 7 - Math.round(i * 0.7)), Y + 10 - i, 2, 1, '#c2c3c7');
  const kx = X + (right ? 11 : 1);
  R(kx, Y + 1, 4, 4, K); R(kx + 1, Y + 2, 2, 2, '#e83b3b');
}

const MURAL = ['....y.......', '...yyy..y...', '..y.yyyyy...', '....yyyy....', '.....yy.....', '.w...y...w..', 'w.www.www.ww'];

/** 風見鶏の壁画がある岩壁 */
function mural(x: number, y: number) {
  wall(x, y);
  const X = x * T, Y = y * T;
  R(X + 1, Y + 5, 14, 10, '#463a4a');
  MURAL.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') R(X + 2 + i, Y + 6 + j, 1, 1, c === 'y' ? '#ffcd75' : '#9fe4ff'); }));
}

const TILES: Record<string, (x: number, y: number) => void> = {
  '#': wall,
  l: lamp,
  x: exit,
  r: rubble,
  b: crate,
  k: pickaxe,
  s: sign,
  L: (x, y) => lever(x, y, false),
  J: (x, y) => lever(x, y, true),
  a: mural,
};

export function buildCave(s: Scene): HTMLCanvasElement {
  sc = s;
  const bg = makeBackground(s.W, s.H);
  g = bg.getContext('2d')!;
  for (let y = -PAD; y < s.H + PAD; y++) for (let x = -PAD; x < s.W + PAD; x++) (TILES[ch(x, y)] ?? ground)(x, y);
  return bg;
}
