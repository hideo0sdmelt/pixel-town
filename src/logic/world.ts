/*
 * 地図の状態と、通れるかどうかの判定。
 */
import { BUILDINGS, MAP, PLACEMENTS, type Building } from '../data/map';

export const W = MAP[0].length;
export const H = MAP.length;

/** 地図の記号（map[y][x]） */
export const map: string[][] = MAP.map((r) => r.split(''));
for (const [c, x, y] of PLACEMENTS) map[y][x] = c;

/** そのマスを占めている建物（bmap[y][x]） */
export const bmap: (Building | null)[][] = map.map((r) => r.map(() => null));
for (const b of BUILDINGS) {
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) bmap[b.y + j][b.x + i] = b;
}

export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;

export const isPath = (x: number, y: number) => inside(x, y) && (map[y][x] === '=' || map[y][x] === 'W');

/** 地形や建物で通れないマスか */
export const solid = (x: number, y: number) => !inside(x, y) || 'TWosb'.includes(map[y][x]) || !!bmap[y][x];
