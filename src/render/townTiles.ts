/*
 * 町の背景（地面・建物・木など、動かないもの）を一度だけ描く。
 */
import { K, T } from '../config';
import type { Building } from '../data/types';
import type { Scene } from '../logic/world';
import { fill, makeCanvas, rnd } from './canvas';

let g: CanvasRenderingContext2D;
let sc: Scene;
const R = (x: number, y: number, w: number, h: number, c: string) => fill(g, x, y, w, h, c);

const isPath = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < sc.W && y < sc.H && (sc.map[y][x] === '=' || sc.map[y][x] === 'W');

function grass(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#5fb34a');
  for (let i = 0; i < 4; i++) { const px = X + ((rnd(x, y, i) * 13) | 0), py = Y + ((rnd(x, y, i + 9) * 13) | 0); R(px, py, 1, 2, '#4a9a3c'); R(px + 2, py + 1, 1, 1, '#4a9a3c'); }
  if (rnd(x, y, 30) < 0.35) R(X + ((rnd(x, y, 31) * 13) | 0), Y + ((rnd(x, y, 32) * 13) | 0), 2, 1, '#7cc95c');
}

function path(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#e3c48c');
  for (let i = 0; i < 3; i++) R(X + 1 + ((rnd(x, y, i) * 13) | 0), Y + 1 + ((rnd(x, y, i + 5) * 13) | 0), 2, 1, '#c9a56c');
  for (let i = 0; i < 2; i++) R(X + 1 + ((rnd(x, y, i + 20) * 13) | 0), Y + 1 + ((rnd(x, y, i + 25) * 13) | 0), 1, 1, '#f2dcae');
  // 道のふち
  if (!isPath(x, y - 1)) R(X, Y, T, 1, '#b8955e');
  if (!isPath(x, y + 1)) R(X, Y + 15, T, 1, '#b8955e');
  if (!isPath(x - 1, y)) R(X, Y, 1, T, '#b8955e');
  if (!isPath(x + 1, y)) R(X + 15, Y, 1, T, '#b8955e');
}

function flowers(x: number, y: number) {
  grass(x, y);
  const cols = ['#f4f4f4', '#ffcd75', '#ef7d57', '#e47ab4'];
  for (let i = 0; i < 3; i++) {
    const px = x * T + 2 + ((rnd(x, y, i + 40) * 10) | 0), py = y * T + 2 + ((rnd(x, y, i + 50) * 10) | 0), c = cols[(rnd(x, y, i + 60) * 4) | 0];
    R(px, py - 1, 1, 1, c); R(px - 1, py, 1, 1, c); R(px + 1, py, 1, 1, c); R(px, py + 1, 1, 1, c); R(px, py, 1, 1, '#ffe36e'); R(px, py + 2, 1, 2, '#3f8f3a');
  }
}

const TREE = ['....kkkkkkkk....', '..kkllllgggggk..', '.klllggggggggGk.', '.kllggggggggGGk.', 'kllgggggggggGGGk', 'klgggggggggGGGGk', 'kgggggggggGGGGGk', 'kggggggggGGGGGGk', '.kgggggGGGGGGGk.', '.kGGgGGGGGGGGGk.', '..kkGGGGGGGGkk..', '....kkkttkkk....', '......kttk......', '......kttk......', '.....kttttk.....', '.....kkkkkk.....'];
const TPAL: Record<string, string> = { l: '#7cc95c', g: '#3f9a3f', G: '#2b6e36', t: '#8a5a2b' };

function tree(x: number, y: number) {
  grass(x, y);
  R(x * T + 3, y * T + 14, 10, 2, '#3d8a33');
  TREE.forEach((r, j) => { for (let i = 0; i < 16; i++) { const c = r[i]; if (c !== '.') R(x * T + i, y * T + j, 1, 1, c === 'k' ? K : TPAL[c]); } });
}

const TOWN_TREE = ['................', '.....kkkkkk.....', '...kkllllggkk...', '..klllgggggggk..', '..kllgogggoggk..', '.klggggggggGGGk.', '.kgggoggggGoGGk.', '.kgggggggGGGGGk.', '..kgGgGGGoGGGk..', '..kkGGGGGGGGkk..', '....kkkttkkk....', '......kttk......', '...kkkkttkkkk...', '..kssssssssssk..', '..kSSSSSSSSSSk..', '...kkkkkkkkkk...'];
const YPAL: Record<string, string> = { ...TPAL, o: '#ef7d57', s: '#c2c3c7', S: '#8f8f9c' };

/** 町の中の木（まわりの森の木とは見た目を変える。実がなっていて、石の植え込みがある） */
function townTree(x: number, y: number) {
  grass(x, y);
  TOWN_TREE.forEach((r, j) => { for (let i = 0; i < 16; i++) { const c = r[i]; if (c !== '.') R(x * T + i, y * T + j, 1, 1, c === 'k' ? K : YPAL[c]); } });
}

function well(x: number, y: number) {
  grass(x, y);
  const X = x * T, Y = y * T;
  R(X + 2, Y + 7, 12, 9, K); R(X + 3, Y + 8, 10, 7, '#94b0c2'); R(X + 3, Y + 11, 10, 1, '#6f8aa0'); R(X + 7, Y + 13, 1, 2, '#6f8aa0'); R(X + 4, Y + 8, 8, 2, '#1d3a5a');
  R(X + 3, Y + 2, 2, 6, K); R(X + 11, Y + 2, 2, 6, K); R(X + 3, Y + 3, 1, 5, '#8a5a2b'); R(X + 11, Y + 3, 1, 5, '#8a5a2b');
  R(X + 1, Y, 14, 4, K); R(X + 2, Y + 1, 12, 2, '#b0503a'); R(X + 2, Y + 1, 12, 1, '#d06a50'); R(X + 7, Y + 4, 2, 3, '#5a3a1e');
}

function barrel(x: number, y: number) {
  grass(x, y);
  const X = x * T, Y = y * T;
  R(X + 3, Y + 2, 10, 13, K); R(X + 2, Y + 4, 12, 9, K); R(X + 4, Y + 3, 8, 11, '#a8642c'); R(X + 3, Y + 5, 10, 7, '#a8642c');
  R(X + 4, Y + 3, 8, 2, '#c98a4b'); R(X + 3, Y + 6, 10, 1, '#5d3a1e'); R(X + 3, Y + 11, 10, 1, '#5d3a1e'); R(X + 5, Y + 7, 1, 3, '#c98a4b'); R(X + 4, Y + 15, 8, 1, '#3d8a33');
}

function sign(x: number, y: number) {
  grass(x, y);
  const X = x * T, Y = y * T;
  R(X + 7, Y + 9, 2, 6, K); R(X + 7, Y + 9, 1, 6, '#6b4420'); R(X + 2, Y + 2, 12, 8, K); R(X + 3, Y + 3, 10, 6, '#c98a4b'); R(X + 3, Y + 3, 10, 1, '#e0a866');
  R(X + 5, Y + 5, 6, 1, '#6b4420'); R(X + 5, Y + 7, 4, 1, '#6b4420'); R(X + 6, Y + 15, 4, 1, '#3d8a33');
}

/** 扉の上の看板 */
function icon(type: NonNullable<Building['icon']>, x: number, y: number) {
  R(x, y, 14, 10, K); R(x + 1, y + 1, 12, 8, '#e9d3a4');
  if (type === 'bed') { R(x + 3, y + 3, 3, 2, '#f4f4f4'); R(x + 3, y + 5, 8, 2, '#c0444f'); R(x + 2, y + 3, 1, 5, '#6b4420'); R(x + 11, y + 5, 1, 3, '#6b4420'); }
  if (type === 'pot') { R(x + 6, y + 2, 2, 1, '#6b4420'); R(x + 6, y + 3, 2, 1, '#94b0c2'); R(x + 5, y + 4, 4, 4, '#41a6f6'); R(x + 5, y + 4, 1, 1, '#bfe9ff'); }
  if (type === 'ham') { R(x + 3, y + 2, 6, 3, '#566c86'); R(x + 3, y + 2, 6, 1, '#94b0c2'); R(x + 7, y + 5, 2, 3, '#8a5a2b'); }
}

const LEAF = ['#2b6e36', '#3f9a3f', '#7cc95c'];

/** 壁のツタ。両はしの柱から、内側へ少しずつ薄くなる。軒からも少し垂れ下がる */
function ivy(X: number, Y: number, PW: number, PH: number) {
  const leaf = (x: number, y: number) => { R(x, y, 2, 2, LEAF[1]); R(x + (rnd(x, y, 72) < 0.5 ? 0 : 1), y, 1, 1, LEAF[2]); R(x + 1, y + 1, 1, 1, LEAF[0]); };
  for (const [k, sx] of [X + 1, X + PW - 15].entries()) {
    for (let y = Y + 24; y < Y + PH - 1; y += 2) {
      const low = (y - Y - 24) / (PH - 24);
      for (let i = 0; i < 14; i += 2) {
        const edge = k === 0 ? i : 12 - i;
        if (rnd(sx + i, y, 70) < 1 - edge * 0.11 + low * 0.35) leaf(sx + i, y);
      }
    }
  }
  for (let x = X + 10; x < X + PW - 10; x += 3) {
    const len = (rnd(x, Y, 73) * 5) | 0;
    for (let j = 0; j < len; j++) R(x, Y + 30 + j, 1, 1, LEAF[(j + ((rnd(x, j, 74) * 2) | 0)) % 3]);
  }
}

/** 窓の下の花箱（窓台の代わり） */
function flowerbox(wx: number, wy: number) {
  R(wx - 1, wy + 10, 12, 4, K); R(wx, wy + 11, 10, 2, '#a8642c'); R(wx, wy + 11, 10, 1, '#c98a4b');
  ['#ef7d57', '#e47ab4', '#ffcd75'].forEach((c, i) => { const px = wx + 1 + i * 3; R(px, wy + 9, 2, 1, '#3f9a3f'); R(px, wy + 7, 2, 2, c); });
}

const VANE = ['..kk....', '.kgk..k.', 'kggk.kgk', '.kgggggk', '..kgggk.', '...kkk..'];

/** 風見鶏の柱の高さ。真裏に立った人の頭が矢に隠れないよう、矢が頭より上に来る長さにしてある */
const POLE = 15;

/** 屋根のてっぺんの風見鶏（cx は屋根の真ん中、Y は屋根の上端） */
function vane(cx: number, Y: number) {
  // 柱と矢は明るい金属色にして、後ろの木や屋根にまぎれないようにする
  const M = '#e6eef4';
  R(cx - 1, Y - POLE, 3, POLE, K); R(cx, Y - POLE, 1, POLE - 1, M);
  // 矢と鶏は、柱の先に合わせて描く
  const A = Y - POLE + 10;
  R(cx - 6, A - 6, 13, 3, K); R(cx - 5, A - 5, 11, 1, M); R(cx - 7, A - 7, 3, 5, K); R(cx - 6, A - 6, 1, 3, M); R(cx + 5, A - 6, 2, 1, M); R(cx + 5, A - 4, 2, 1, M);
  VANE.forEach((r, j) => { for (let i = 0; i < 8; i++) { const c = r[i]; if (c !== '.') R(cx - 4 + i, A - 16 + j, 1, 1, c === 'k' ? K : '#ffcd75'); } });
}

/**
 * 屋根のてっぺんを、建物のマスの上端から何ピクセル下げるか。
 * 裏（いちばん上の段）に立った人の、目から上だけが屋根の向こうに見える高さにしてある
 */
const ROOF_DROP = 6;

function building(b: Building) {
  const X = b.x * T, Y = b.y * T, PW = b.w * T, PH = b.h * T, [rc, rd, rl] = b.roof;
  R(X + 3, Y + PH - 1, PW - 4, 2, '#3d8a33');
  // 壁
  R(X + 2, Y + 27, PW - 4, PH - 27, K); R(X + 3, Y + 28, PW - 6, PH - 29, '#f1e3c6');
  R(X + 3, Y + 28, PW - 6, 3, '#7a4a2a'); R(X + 3, Y + 28, 3, PH - 29, '#7a4a2a'); R(X + PW - 6, Y + 28, 3, PH - 29, '#7a4a2a');
  R(X + 3, Y + PH - 5, PW - 6, 4, '#8f8f9c'); for (let i = X + 5; i < X + PW - 4; i += 6) R(i, Y + PH - 5, 1, 4, '#6e6e7c');
  // 1 階の窓・扉・看板は、家の下端から測った位置に描く（B は高さ 4 マスの家なら Y と同じ）
  const B = Y + PH - 4 * T;
  const win = (wx: number, wy: number) => {
    R(wx, wy, 10, 11, K); R(wx + 1, wy + 1, 8, 9, '#41a6f6'); R(wx + 1, wy + 1, 3, 3, '#9fe4ff'); R(wx + 5, wy + 1, 1, 9, '#5d3a1e'); R(wx + 1, wy + 5, 8, 1, '#5d3a1e'); R(wx - 1, wy + 11, 12, 2, '#7a4a2a');
    if (b.flowerbox) flowerbox(wx, wy);
  };
  // 2 階建て（高さ 5 マス以上）なら、扉の上も含めて 2 階の窓を並べ、階の境目に梁を渡す
  if (b.h >= 5) {
    R(X + 3, B + 34, PW - 6, 2, '#7a4a2a'); R(X + 3, B + 34, PW - 6, 1, '#9a6236');
    for (let i = 1; i <= b.w - 2; i++) win(X + i * T + 3, B + 21);
  }
  const d = b.door - b.x;
  for (let i = 1; i <= b.w - 2; i++) if (i !== d) win(X + i * T + 3, B + 37);
  // 扉
  const dx = b.door * T, DH = Y + PH - (B + 41);
  R(dx + 1, B + 41, 14, DH - 1, K); R(dx + 2, B + 42, 12, DH - 2, '#8a4b22'); R(dx + 5, B + 42, 1, DH - 2, '#6b3a1a'); R(dx + 9, B + 42, 1, DH - 2, '#6b3a1a'); R(dx + 11, B + 53, 2, 2, '#ffcd75');
  if (b.icon) icon(b.icon, dx + 1, B + 31);
  // 屋根
  const RY = Y + ROOF_DROP, rows = 30 - ROOF_DROP;
  for (let r = -1; r <= rows; r++) { const ins = Math.round(((rows - 1 - Math.max(0, Math.min(rows - 1, r))) * 7) / (rows - 1)); R(X + ins - 1, RY + r, PW - 2 * ins + 2, 1, K); }
  for (let r = 0; r < rows; r++) {
    const ins = Math.round(((rows - 1 - r) * 7) / (rows - 1));
    const w = PW - 2 * ins;
    R(X + ins, RY + r, w, 1, r < 3 ? rd : rc);
    if (r >= 3 && r % 5 === 2) R(X + ins, RY + r, w, 1, rd);
    if (r >= 3 && r % 5 !== 2) { const off = (Math.floor((r - 3) / 5) % 2) * 4; for (let i = X + ins + off; i < X + ins + w; i += 8) R(i, RY + r, 1, 1, rd); }
    if (r >= 3 && r % 5 === 3) R(X + ins + 1, RY + r, w - 2, 1, rl);
  }
  R(X, RY + rows - 1, PW, 2, rd);
  if (b.ivy) ivy(X, Y, PW, PH);
  // 煙突
  if (b.chim) { const cx = X + PW - 22; R(cx, RY - 6, 9, 14, K); R(cx + 1, RY - 5, 7, 12, '#a0523a'); R(cx + 1, RY - 1, 7, 1, '#7a3a28'); R(cx + 1, RY + 3, 7, 1, '#7a3a28'); R(cx, RY - 6, 9, 2, '#333c57'); }
  if (b.vane) vane(X + PW / 2, RY);
}

const isWater = (x: number, y: number) =>
  x < 0 || y < 0 || x >= sc.W || y >= sc.H || sc.map[y][x] === '~' || sc.map[y][x] === 'k';

/** 川。岸に接する側は、土と濃い水の縁どりをつける */
function water(x: number, y: number) {
  const X = x * T, Y = y * T;
  R(X, Y, T, T, '#41a6f6');
  for (let i = 0; i < 3; i++) { const px = X + ((rnd(x, y, i + 80) * 11) | 0), py = Y + 2 + i * 5 + ((rnd(x, y, i + 83) * 2) | 0); R(px, py, 4, 1, '#2f7fcf'); R(px + 1, py - 1, 2, 1, '#9fe4ff'); }
  if (!isWater(x - 1, y)) { R(X, Y, 2, T, '#8a6a3a'); R(X + 2, Y, 1, T, '#2f7fcf'); }
  if (!isWater(x + 1, y)) { R(X + 14, Y, 2, T, '#8a6a3a'); R(X + 13, Y, 1, T, '#2f7fcf'); }
  if (!isWater(x, y - 1)) { R(X, Y, T, 2, '#8a6a3a'); R(X, Y + 2, T, 1, '#2f7fcf'); }
  if (!isWater(x, y + 1)) { R(X, Y + 14, T, 2, '#8a6a3a'); R(X, Y + 13, T, 1, '#2f7fcf'); }
}

/** 桟橋。川の上に板を渡してある */
function dock(x: number, y: number) {
  water(x, y);
  const X = x * T, Y = y * T;
  R(X, Y + 2, T, 12, K);
  for (let i = 0; i < 4; i++) { R(X + i * 4, Y + 3, 3, 10, '#c98a4b'); R(X + i * 4, Y + 3, 3, 1, '#e0a866'); R(X + i * 4 + 3, Y + 3, 1, 10, '#6b4420'); }
  if (isWater(x - 1, y) && sc.map[y][x - 1] !== 'k') { R(X, Y + 13, 2, 3, '#5d3a1e'); R(X, Y, 2, 3, '#5d3a1e'); }
}

/** 崖のマスか。地図の横の外は、崖が続いているものとして扱う */
const isRock = (x: number, y: number) => {
  if (y < 0 || y >= sc.H) return false;
  return 'CE'.includes(sc.map[y][Math.max(0, Math.min(sc.W - 1, x))]);
};

/** 切り立った崖。上のふちに草がかぶさり、下へ行くほど暗くなる */
function rock(x: number, y: number) {
  const X = x * T, Y = y * T;
  const up = isRock(x, y - 1), dn = isRock(x, y + 1), lf = isRock(x - 1, y), rt = isRock(x + 1, y);
  R(X, Y, T, T, dn ? '#8f8f9c' : '#7d7d8b');
  // 縦に割れた岩肌：明るい面と、その右の影
  for (let i = 0; i < 3; i++) {
    const px = X + i * 5 + ((rnd(x, y, i + 90) * 3) | 0), py = Y + ((rnd(x, y, i + 94) * 6) | 0), h = 6 + ((rnd(x, y, i + 97) * 5) | 0);
    R(px, py, 2, h, dn ? '#a9a9b6' : '#9696a4'); R(px + 2, py + 1, 1, h, '#5f5f6e');
  }
  // 横に走る地層
  const ly = Y + 11 + ((x + y) % 2);
  R(X, ly, T, 1, '#6e6e7c'); R(X + ((rnd(x, y, 88) * 9) | 0), ly + 1, 5, 1, '#c2c3c7');
  if (!up) {
    // 上のふちの草。ところどころ垂れ下がる
    R(X, Y, T, 4, '#5fb34a'); R(X, Y + 4, T, 1, '#3d8a33'); R(X, Y + 5, T, 1, K);
    for (let i = 0; i < T; i += 3) if (rnd(x, i, 86) < 0.5) { R(X + i, Y + 4, 2, 3, '#4a9a3c'); R(X + i, Y + 7, 2, 1, K); }
  }
  if (!dn) {
    // 根もとの影と、転がった石
    R(X, Y + 13, T, 2, '#5f5f6e'); R(X, Y + 15, T, 1, K);
    const sx = X + 2 + ((rnd(x, y, 87) * 9) | 0);
    R(sx - 1, Y + 11, 5, 4, K); R(sx, Y + 12, 3, 2, '#a9a9b6');
  }
  if (!lf) R(X, Y, 1, T, K);
  if (!rt) R(X + 15, Y, 1, T, K);
}

/** 洞窟の口の形。上の段ほどせまい、でこぼこの丸い穴（1 段ごとの左右の余白） */
const MOUTH = [6, 4, 3, 2, 2, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];

/**
 * 洞窟の口。崖を掘り抜いた穴で、上のマスに少しはみ出す。
 * 中に、トンネル工事の木の支えが影になって見える
 */
function caveMouth(x: number, y: number) {
  rock(x, y);
  const X = x * T, top = (y + 1) * T - MOUTH.length;
  MOUTH.forEach((m, j) => {
    const Y = top + j, w = T - 2 * m;
    R(X + m, Y, w, 1, K);
    // ふちの岩の厚み（左は光が当たり、右は影）
    if (j > 1 && w > 4) { R(X + m + 1, Y, 1, 1, '#a9a9b6'); R(X + T - m - 2, Y, 1, 1, '#5f5f6e'); }
  });
  R(X + 6, top + 1, 4, 1, '#c2c3c7');
  // 奥の支え
  R(X + 4, top + 7, 8, 2, '#6b4420'); R(X + 4, top + 7, 8, 1, '#8a5a2b');
  R(X + 4, top + 9, 1, 11, '#5d3a1e'); R(X + 11, top + 9, 1, 11, '#5d3a1e');
  // 入り口に差しこむ光の届く地面
  R(X + 2, top + 20, 12, 2, '#8a7256'); R(X + 3, top + 19, 10, 1, '#4a3c36');
}

const TILES: Record<string, (x: number, y: number) => void> = {
  C: rock,
  E: caveMouth,
  '~': water,
  k: dock,
  '=': path,
  W: path,
  T: tree,
  Y: townTree,
  f: flowers,
  o: well,
  b: barrel,
  s: sign,
};

export function buildTown(s: Scene): HTMLCanvasElement {
  sc = s;
  const bg = makeCanvas(s.W * T, s.H * T);
  g = bg.getContext('2d')!;
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) (TILES[s.map[y][x]] ?? grass)(x, y);
  (s.def.buildings ?? []).forEach(building);
  return bg;
}

/** 建物 1 軒ぶんの絵。人と一緒に、足もとの高さの順で描く */
export interface Piece {
  img: HTMLCanvasElement;
  /** 絵の左上（地図の左上からのピクセル） */
  x: number;
  y: number;
  /** 建物の下端。これより足もとが上にいる人（家の裏にいる人）は、建物に隠れる */
  foot: number;
}

/**
 * 建物を 1 軒ずつ切り出した絵。上のマスにはみ出す煙突や風見鶏も含む。
 * 背景にも同じ建物が描いてあるので、誰も裏にいなければ見た目は変わらない
 */
export function buildTownPieces(s: Scene): Piece[] {
  sc = s;
  return (s.def.buildings ?? []).map((b) => {
    const x = (b.x - 1) * T, y = (b.y - 2) * T;
    const img = makeCanvas((b.w + 2) * T, (b.h + 2) * T);
    g = img.getContext('2d')!;
    g.translate(-x, -y);
    building(b);
    return { img, x, y, foot: (b.y + b.h) * T };
  });
}
