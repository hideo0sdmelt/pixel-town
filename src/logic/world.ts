/*
 * 場面（町・宿屋の中）の状態と、通れるかどうかの判定、歩く処理。
 */
import { HERO, SCENES, START_SCENE } from '../data/scenes';
import type { Building, SceneDef, SceneId, Warp } from '../data/types';
import { matches } from './clock';
import { DIRS, DIR_LIST, type Dir } from './dir';
import { makeEntity, place, type Entity } from './entities';

export interface Scene {
  def: SceneDef;
  W: number;
  H: number;
  /** 地図の記号（map[y][x]） */
  map: string[][];
  /** そのマスを占めている建物（bmap[y][x]） */
  bmap: (Building | null)[][];
  /** その場面にいる全員（先頭が主人公） */
  ents: Entity[];
}

export const hero = makeEntity({ ...HERO, hero: true });

function buildScene(def: SceneDef): Scene {
  const map = def.map.map((r) => r.split(''));
  for (const [c, x, y] of def.placements ?? []) map[y][x] = c;
  const bmap: (Building | null)[][] = map.map((r) => r.map(() => null));
  for (const b of def.buildings ?? []) {
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) bmap[b.y + j][b.x + i] = b;
  }
  return { def, W: map[0].length, H: map.length, map, bmap, ents: [hero, ...def.npcs.map((n) => makeEntity(n))] };
}

const scenes = Object.fromEntries(Object.values(SCENES).map((d) => [d.id, buildScene(d)])) as Record<SceneId, Scene>;

let current = scenes[START_SCENE];

/** 今の場面 */
export const scene = () => current;

export const isSceneId = (id: unknown): id is SceneId => typeof id === 'string' && id in scenes;

/** 場面を移り、主人公を (x, y) に置く */
export function enterScene(id: SceneId, x: number, y: number, dir: Dir) {
  current = scenes[id];
  place(hero, x, y, dir);
}

export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < current.W && y < current.H;

/** 地形や建物で通れないマスか */
export const solid = (x: number, y: number) =>
  !inside(x, y) || current.def.solid.includes(current.map[y][x]) || !!current.bmap[y][x];

/** (x, y) にいる、または向かっている自分以外の誰か */
export const at = (x: number, y: number, self?: Entity) =>
  current.ents.find((e) => e !== self && e.visible && ((e.x === x && e.y === y) || (e.moving && e.tx === x && e.ty === y)));

/**
 * 時刻に合わせて、町の人を出したり帰したりする。
 * 帰った人は次に出てくるとき家（最初の場所）から。家に誰かいれば、空くまで待つ
 */
export function updatePresence() {
  for (const e of current.ents) {
    if (e.hero) continue;
    const should = matches(e.present);
    if (should && !e.visible && !at(e.home.x, e.home.y, e)) {
      place(e, e.home.x, e.home.y, e.dir);
      e.visible = true;
    } else if (!should && e.visible && !e.talking && !e.moving) {
      e.visible = false;
    }
  }
}

/** 場面を作ったときや時刻を読み込み直したときに、町の人の有無をすぐ合わせる */
export function syncPresence() {
  for (const s of Object.values(scenes)) {
    for (const e of s.ents) if (!e.hero) e.visible = matches(e.present);
  }
}

export const free = (x: number, y: number, self?: Entity) => !solid(x, y) && !at(x, y, self);

/** そのマスに入ると別の場面へ移るなら、その行き先 */
export const warpAt = (x: number, y: number): Warp | undefined => current.def.warps.find((w) => w.x === x && w.y === y);

/** d の向きへ 1 マス歩き出す。歩けなければ false */
export function step(e: Entity, d: Dir): boolean {
  e.dir = d;
  const [dx, dy] = DIRS[d];
  const nx = e.x + dx;
  const ny = e.y + dy;
  if (!free(nx, ny, e)) return false;
  e.tx = nx;
  e.ty = ny;
  e.moving = true;
  e.t = 0;
  e.step++;
  return true;
}

/** 町の人が家のまわりをうろうろする */
export function wander(e: Entity, dt: number) {
  if (!e.r || e.moving || e.talking || !e.visible) return;
  e.timer -= dt;
  if (e.timer > 0) return;
  e.timer = 1.2 + Math.random() * 2.6;
  const d = DIR_LIST[(Math.random() * 4) | 0];
  if (Math.random() < 0.35) {
    e.dir = d;
    return;
  }
  const [dx, dy] = DIRS[d];
  if (Math.abs(e.x + dx - e.home.x) > e.r || Math.abs(e.y + dy - e.home.y) > e.r) {
    e.dir = d;
    return;
  }
  step(e, d);
}
