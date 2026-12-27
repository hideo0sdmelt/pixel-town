/*
 * 宿屋の中の背景（床・壁・家具）を一度だけ描く。
 */
import { K, T } from '../config';
import type { Scene } from '../logic/world';
import { fill, makeBackground, rnd } from './canvas';

let g: CanvasRenderingContext2D;
let sc: Scene;
const R = (x: number, y: number, w: number, h: number, c: string) => fill(g, x, y, w, h, c);

/** 地図の外は壁として扱う */
const ch = (x: number, y: number) => (x >= 0 && y >= 0 && x < sc.W && y < sc.H ? sc.map[y][x] : 'X');
const isWall = (c: string) => 'XwvFohU'.includes(c);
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

/* ---- 階段。何マスかにまたがるので、ほかのマスを描き終えてから上に重ねる ---- */

const WOOD = '#7a4a2a', WOOD_L = '#9a6236', WOOD_D = '#4a2e14';
const SLAB = '#5d3a1e', SLAB_D = '#3a2414', LIP = '#e0a866';

/** 2 色を t（0〜1）で混ぜる */
function mix(a: string, b: string, t: number) {
  const p = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [A, B] = [p(a), p(b)];
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

/** 縦の手すり（上から見た細い板） */
function railV(x: number, y: number, h: number) {
  R(x, y, 3, h, WOOD);
  R(x + 1, y, 1, h, WOOD_L);
  for (let py = y + 3; py < y + h - 1; py += 6) R(x, py, 3, 1, WOOD_D);
}

/** 親柱（手すりの端の太い柱） */
function post(x: number, y: number, h: number) {
  R(x - 1, y - 1, 5, h + 2, K);
  R(x, y, 3, h, WOOD);
  R(x, y, 1, h, WOOD_L);
  R(x - 1, y - 2, 5, 2, WOOD_L);
}

/** 縦に続く記号 c の、(x, y) から下の段数 */
const runDown = (x: number, y: number, c: string) => { let n = 0; while (ch(x, y + n) === c) n++; return n; };

/**
 * 上り階段。U（壁の段の暗い口）の下に u（床の上の段）が続く。
 * 段は奥へ上っていき、上の段ほど天井の影で暗くなって口に吸いこまれる。横が壁でなければ手すりをつける
 */
function stairsUp(x: number, y: number) {
  const n = runDown(x, y + 1, 'u');
  const X = x * T, Y = y * T, bottom = (y + 1 + n) * T;
  const lf = !isWall(ch(x - 1, y + 1)), rt = !isWall(ch(x + 1, y + 1));
  const x0 = X + (lf ? 3 : 0), w = T - (lf ? 3 : 0) - (rt ? 3 : 0);
  // 壁の段の口
  R(X, Y, T, T, K);
  R(X, Y, T, 2, WOOD);
  // 段々
  const steps = 3 * (n + 1), top = Y + 2, sh = (bottom - top) / steps;
  for (let i = 0; i < steps; i++) {
    const sy = Math.round(bottom - (i + 1) * sh), hh = Math.round(bottom - i * sh) - sy;
    const t = Math.max(0, (i / (steps - 1) - 0.35) / 0.65) * 0.9;
    R(x0, sy, w, hh, mix('#d49a63', K, t));
    R(x0, sy, w, 1, mix('#e0b07a', K, t));
    R(x0, sy + hh - 2, w, 2, mix('#8a5a2b', K, t));
  }
  // 手すりと、下の端の親柱
  if (lf) { railV(X, top, bottom - top); post(X, bottom - 10, 9); }
  if (rt) { railV(X + 13, top, bottom - top); post(X + 13, bottom - 10, 9); }
  // 段の下の床に落ちる影
  R(X, bottom, T, 1, '#8f5e36');
}

/**
 * 下り階段。D が縦に続くところが床にあいた黒い穴になる。
 * 奥と左右のふちに床の切り口（厚み）、まわりに明るい角の線。段は手前の 3 段だけ見えて、奥はまっ暗
 */
function stairsDown(x: number, y: number) {
  const n = runDown(x, y, 'D');
  const X = x * T, Y = y * T, h = n * T;
  const lf = !isWall(ch(x - 1, y)), rt = !isWall(ch(x + 1, y));
  const x0 = X + (lf ? 3 : 0), w = T - (lf ? 3 : 0) - (rt ? 3 : 0);
  R(x0, Y, w, h, K);
  // ふちの切り口（奥と、手すりのある横）
  R(x0, Y, w, 4, SLAB); R(x0, Y + 3, w, 1, SLAB_D);
  if (lf) { R(x0, Y, 2, h, SLAB); R(x0 + 1, Y, 1, h, SLAB_D); }
  if (rt) { R(x0 + w - 2, Y, 2, h, SLAB); R(x0 + w - 2, Y, 1, h, SLAB_D); }
  // 手前の 3 段
  const sx = x0 + (lf ? 2 : 0), sw = w - (lf ? 2 : 0) - (rt ? 2 : 0);
  for (let i = 0; i < 3; i++) {
    const sy = Y + h - (i + 1) * 5, t = 0.15 + (i / 3) * 0.6;
    R(sx, sy, sw, 4, mix('#d49a63', K, t));
    R(sx, sy, sw, 1, mix('#e0b07a', K, t));
  }
  // 穴のまわりの明るい角
  R(x0, Y - 1, w, 1, LIP);
  if (lf) R(x0 - 1, Y, 1, h, LIP);
  if (rt) R(x0 + w, Y, 1, h, LIP);
  // 手すりと、手前の端の親柱
  if (lf) { railV(X, Y - 2, h + 2); post(X, Y + h - 6, 6); }
  if (rt) { railV(X + 13, Y - 2, h + 2); post(X + 13, Y + h - 6, 6); }
}

/** 何マスかにまたがる物を、いちばん上のマスから重ねて描く */
function overlays() {
  for (let y = 0; y < sc.H; y++) for (let x = 0; x < sc.W; x++) {
    const c = ch(x, y);
    if (c === 'U') stairsUp(x, y);
    else if (c === 'D' && ch(x, y - 1) !== 'D') stairsDown(x, y);
  }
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

/** 横向きの扉（左右の部屋を仕切る壁の途中）。閉まっている */
function sideDoor(x: number, y: number) {
  doorway(x, y);
  const X = x * T, Y = y * T;
  R(X + 4, Y + 1, 8, 14, K); R(X + 5, Y + 2, 6, 12, '#a8642c'); R(X + 5, Y + 2, 2, 12, '#c98a4b');
  R(X + 5, Y + 5, 6, 1, '#6b3a1a'); R(X + 5, Y + 10, 6, 1, '#6b3a1a');
  R(X + 6, Y + 7, 3, 2, '#ffcd75');
}

/** 扉のない通り口（壁の厚みのぶんの床と、上下の柱） */
function doorway(x: number, y: number) {
  floor(x, y);
  const X = x * T, Y = y * T;
  R(X, Y, T, 1, '#4a2e14'); R(X, Y + 1, T, 2, '#8f5e36');
  R(X, Y + 14, T, 2, '#7a4a2a'); R(X, Y + 14, T, 1, '#9a6236');
}

/** 開いた扉（奥へ開いて、上の柱に寄せてある） */
function openDoor(x: number, y: number) {
  doorway(x, y);
  const X = x * T, Y = y * T;
  R(X + 2, Y, 13, 5, K); R(X + 3, Y + 1, 11, 3, '#a8642c'); R(X + 3, Y + 1, 11, 1, '#c98a4b'); R(X + 11, Y + 2, 2, 1, '#ffcd75');
}

/** 木箱 */
function box(x: number, y: number) {
  floor(x, y);
  const X = x * T, Y = y * T;
  R(X + 1, Y + 2, 14, 13, K); R(X + 2, Y + 3, 12, 11, '#a8642c'); R(X + 2, Y + 3, 12, 3, '#c98a4b');
  R(X + 2, Y + 6, 12, 1, '#6b4420'); R(X + 2, Y + 10, 12, 1, '#6b4420'); R(X + 7, Y + 7, 2, 7, '#8a5a2b');
}

const TILES: Record<string, (x: number, y: number) => void> = {
  U: wallFace,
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
  d: sideDoor,
  e: openDoor,
  B: box,
};

/** 建物の中。部屋の外は描かない（画面では黒になる） */
export function buildInn(s: Scene): HTMLCanvasElement {
  sc = s;
  const bg = makeBackground(s.W, s.H);
  g = bg.getContext('2d')!;
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) (TILES[s.map[y][x]] ?? floor)(x, y);
  overlays();
  return bg;
}
