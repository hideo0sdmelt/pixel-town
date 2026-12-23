export type Dir = 'up' | 'down' | 'left' | 'right';

/** 向きごとの 1 マス分の移動量 */
export const DIRS: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export const DIR_LIST = Object.keys(DIRS) as Dir[];

/** 反対の向き */
export const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' };
