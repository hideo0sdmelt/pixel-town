/*
 * 宿屋の中の背景（床・壁・家具）を一度だけ描く。
 */
import { K, T } from '../config';
import type { Scene } from '../logic/world';
import { fill, makeCanvas, rnd } from './canvas';

let g: CanvasRenderingContext2D;
let sc: Scene;
const R = (x: number, y: number, w: number, h: number, c: string) => fill(g, x, y, w, h, c);

/** 地図の外は壁として扱う */
const ch = (x: number, y: number) => (x >= 0 && y >= 0 && x < sc.W && y < sc.H ? sc.map[y][x] : 'X');
const isWall = (c: string) => 'XwvFoh'.includes(c);
const isRug = (c: string) => c === 'r' || c === 't';

function floor(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#c08552');
  // 板の継ぎ目（段ごとにずらす）
  for (let i = 0; i < 4; i++) {
    R(X, Y + i * 4 + 3, T, 1, '#a0693e');
    const sx = (x * 7 + i * 5 + y * 3) % 16;
    R(X + sx, Y + i * 4, 1, 3, '#a0693e');
    if (rnd(x, y, i) < 0.5) R(X + ((rnd(x, y, i + 8) * 14) | 0), Y + i * 4 + 1, 2, 1, '#d49a63');
  }
  // 壁ぎわの影
  if (isWall(ch(x, y - 1))) { R(X, Y, T, 2, '#8f5e36'); R(X, Y + 2, T, 1, '#a46e42'); }
}

function wallTop(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#2b2d42');
  if (ch(x, y + 1) !== 'X') R(X, Y + 14, T, 2, '#45475f');
}

function wallFace(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#e9d3a4');
  for (let i = 1; i < T; i += 4) R(X + i, Y + 2, 1, 11, '#dcc28e');
  R(X, Y, T, 2, '#7a4a2a');
  R(X, Y + 13, T, 3, '#7a4a2a');
  R(X, Y + 13, T, 1, '#9a6236');
}

function windowWall(x: number, y: number) {
  wallFace(x, y);
  const X = x * T, Y = y * T;
  R(X + 2, Y + 3, 12, 9, K); R(X + 3, Y + 4, 10, 7, '#9fe4ff'); R(X + 3, Y + 8, 10, 3, '#41a6f6');
  R(X + 7, Y + 4, 1, 7, '#7a4a2a'); R(X + 3, Y + 7, 10, 1, '#7a4a2a'); R(X + 4, Y + 5, 2, 1, '#f4f4f4');
  R(X + 1, Y + 12, 14, 1, '#9a6236');
}

function mapWall(x: number, y: number) {
  wallFace(x, y);
  const X = x * T, Y = y * T;
  R(X + 1, Y + 3, 14, 9, '#8a5a2b'); R(X + 2, Y + 4, 12, 7, '#f4ecd0');
  R(X + 3, Y + 5, 4, 2, '#38b764'); R(X + 9, Y + 8, 3, 2, '#38b764'); R(X + 10, Y + 5, 2, 2, '#41a6f6');
  R(X + 3, Y + 9, 6, 1, '#c4743a'); R(X + 8, Y + 6, 1, 4, '#c4743a');
}

function rug(x: number, y: number) {
  floor(x, y);
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#b13e53');
  const up = !isRug(ch(x, y - 1)), dn = !isRug(ch(x, y + 1)), lf = !isRug(ch(x - 1, y)), rt = !isRug(ch(x + 1, y));
  // ふちと、内側の金の線
  if (up) { R(X, Y, T, 2, '#7a2a3c'); R(X, Y + 3, T, 1, '#e0a040'); }
  if (dn) { R(X, Y + 14, T, 2, '#7a2a3c'); R(X, Y + 12, T, 1, '#e0a040'); }
  if (lf) { R(X, Y, 2, T, '#7a2a3c'); R(X + 3, Y + (up ? 3 : 0), 1, T - (up ? 3 : 0) - (dn ? 3 : 0), '#e0a040'); }
  if (rt) { R(X + 14, Y, 2, T, '#7a2a3c'); R(X + 12, Y + (up ? 3 : 0), 1, T - (up ? 3 : 0) - (dn ? 3 : 0), '#e0a040'); }
  if (!up && !dn && !lf && !rt) { R(X + 7, Y + 5, 2, 6, '#c95b6c'); R(X + 5, Y + 7, 6, 2, '#c95b6c'); }
}

function table(x: number, y: number) {
  rug(x, y);
  const X = x * T, Y = y * T;
  R(X + 3, Y + 12, 2, 3, '#4a2e14'); R(X + 11, Y + 12, 2, 3, '#4a2e14');
  R(X + 2, Y + 3, 12, 10, K); R(X + 1, Y + 4, 14, 8, K);
  R(X + 2, Y + 4, 12, 8, '#a8642c'); R(X + 3, Y + 4, 10, 2, '#c98a4b'); R(X + 2, Y + 10, 12, 2, '#7a4a2a');
  // お茶
  R(X + 6, Y + 5, 4, 4, K); R(X + 7, Y + 6, 2, 2, '#f4f4f4'); R(X + 10, Y + 6, 1, 2, K);
  R(X + 7, Y + 2, 1, 2, '#f4f4f4'); R(X + 8, Y + 1, 1, 2, '#f4f4f4');
}

function counter(x: number, y: number) {
  floor(x, y);
  const X = x * T, Y = y * T;
  const lf = ch(x - 1, y) !== 'c', rt = ch(x + 1, y) !== 'c';
  R(X, Y + 1, T, 15, K);
  const x0 = X + (lf ? 1 : 0), w = T - (lf ? 1 : 0) - (rt ? 1 : 0);
  R(x0, Y + 2, w, 5, '#c98a4b'); R(x0, Y + 2, w, 1, '#e0a866');
  R(x0, Y + 7, w, 8, '#8a4b22');
  for (let i = X + 3; i < X + T; i += 6) R(i, Y + 8, 1, 6, '#6b3a1a');
  if (x === 3) { R(X + 4, Y + 3, 7, 3, '#f4f4f4'); R(X + 7, Y + 3, 1, 3, '#c2c3c7'); } // 宿帳
}

function bedHead(x: number, y: number) {
  floor(x, y);
  const X = x * T, Y = y * T;
  R(X + 1, Y, 14, T, K);
  R(X + 2, Y + 1, 12, 3, '#8a4b22'); R(X + 2, Y + 1, 12, 1, '#a8642c');
  R(X + 2, Y + 4, 12, 12, '#f4f4f4');
  R(X + 3, Y + 5, 10, 5, '#c2c3c7'); R(X + 4, Y + 5, 8, 4, '#ffffff');
  R(X + 2, Y + 11, 12, 2, '#e6eef4'); R(X + 2, Y + 13, 12, 3, '#41a6f6');
}

function bedFoot(x: number, y: number) {
  floor(x, y);
  const X = x * T, Y = y * T;
  R(X + 1, Y, 14, 15, K);
  R(X + 2, Y, 12, 11, '#41a6f6'); R(X + 2, Y + 4, 12, 1, '#3b5dc9'); R(X + 4, Y + 1, 1, 9, '#73c5f2');
  R(X + 2, Y + 11, 12, 3, '#8a4b22'); R(X + 2, Y + 11, 12, 1, '#a8642c');
}

function plant(x: number, y: number) {
  floor(x, y);
  const X = x * T, Y = y * T;
  R(X + 4, Y + 10, 8, 6, K); R(X + 5, Y + 11, 6, 4, '#c4743a'); R(X + 5, Y + 11, 6, 1, '#dd935a');
  R(X + 3, Y + 2, 10, 9, K); R(X + 1, Y + 4, 14, 5, K);
  R(X + 4, Y + 3, 8, 7, '#38b764'); R(X + 2, Y + 5, 12, 3, '#38b764');
  R(X + 5, Y + 4, 2, 2, '#7cc95c'); R(X + 10, Y + 6, 2, 1, '#7cc95c'); R(X + 7, Y + 7, 3, 2, '#257179'); R(X + 3, Y + 6, 2, 1, '#257179');
}

function exitMat(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#c08552');
  R(X + 2, Y + 1, 12, 11, '#5d4a3a');
  for (let i = Y + 3; i < Y + 11; i += 3) R(X + 3, i, 10, 1, '#7a6450');
  R(X, Y + 12, T, 4, '#2b2d42');
}

/** 上り階段（壁の段に、奥へ上っていく段々） */
function stairsUp(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#2b2d42');
  R(X, Y, 2, T, '#7a4a2a'); R(X + 14, Y, 2, T, '#7a4a2a');
  const step = ['#8a5a2b', '#a46e42', '#c08552', '#d49a63'];
  for (let i = 0; i < 4; i++) { const sy = Y + 1 + i * 4; R(X + 2, sy, 12, 4, step[i]); R(X + 2, sy, 12, 1, '#e0b07a'); }
}

/** 下り階段（壁の段に、手すりと、下へ続く暗い段々） */
function stairsDown(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#1a1c2c');
  const step = ['#c08552', '#8a5a2b', '#5d3a1e', '#3a2414'];
  for (let i = 0; i < 4; i++) { const sy = Y + 2 + i * 3; R(X + 2, sy, 12, 3, step[i]); R(X + 2, sy, 12, 1, i === 0 ? '#e0b07a' : '#7a4a2a'); }
  R(X, Y, 2, T, '#7a4a2a'); R(X + 14, Y, 2, T, '#7a4a2a'); R(X + 2, Y, 12, 2, '#7a4a2a');
  R(X + 2, Y + 2, 1, 12, '#e0b07a');
  R(X, Y + 14, T, 2, '#c08552');
}

/** かまど（壁ぎわの石のかまど。上に鍋） */
function stove(x: number, y: number) {
  wallFace(x, y);
  const X = x * T, Y = y * T;
  R(X + 2, Y + 4, 12, 12, K); R(X + 3, Y + 5, 10, 10, '#8f8f9c'); R(X + 3, Y + 5, 10, 1, '#c2c3c7');
  R(X + 5, Y + 9, 6, 6, K); R(X + 6, Y + 11, 4, 4, '#ef7d57'); R(X + 7, Y + 12, 2, 3, '#ffcd75');
  R(X + 4, Y + 1, 8, 4, K); R(X + 5, Y + 2, 6, 2, '#333c57'); R(X + 6, Y, 1, 1, '#f4f4f4'); R(X + 9, Y - 1, 1, 2, '#f4f4f4');
}

/** 本棚 */
function shelf(x: number, y: number) {
  wallFace(x, y);
  const X = x * T, Y = y * T;
  R(X + 1, Y + 1, 14, 15, K); R(X + 2, Y + 2, 12, 13, '#5d3a1e');
  const cols = ['#b13e53', '#41a6f6', '#38b764', '#ffcd75', '#8a6f9e', '#ef7d57'];
  for (const sy of [Y + 2, Y + 8]) {
    for (let i = 0; i < 6; i++) { const h = 4 + ((rnd(x, sy, i) * 2) | 0); R(X + 2 + i * 2, sy + 6 - h - 1, 2, h, cols[(rnd(x, sy, i + 9) * 6) | 0]); }
    R(X + 2, sy + 5, 12, 1, '#8a4b22');
  }
}

const TILES: Record<string, (x: number, y: number) => void> = {
  U: stairsUp,
  D: stairsDown,
  o: stove,
  h: shelf,
  X: wallTop,
  w: wallFace,
  v: windowWall,
  F: mapWall,
  r: rug,
  t: table,
  c: counter,
  Q: bedHead,
  q: bedFoot,
  p: plant,
  m: exitMat,
};

export function buildInn(s: Scene): HTMLCanvasElement {
  sc = s;
  const bg = makeCanvas(s.W * T, s.H * T);
  g = bg.getContext('2d')!;
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) (TILES[s.map[y][x]] ?? floor)(x, y);
  return bg;
}
