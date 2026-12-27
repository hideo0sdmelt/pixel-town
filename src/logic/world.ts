/*
 * 場面（町・宿屋の中）の状態と、通れるかどうかの判定、歩く処理。
 */
import { HERO, SCENES, START_SCENE } from '../data/scenes';
import type { Building, SceneDef, SceneId, Warp } from '../data/types';
import { DIRS, DIR_LIST, type Dir } from './dir';
import { cheats } from './cheats';
import { makeEntity, place, type Entity } from './entities';
import { check, hasFlag } from './progress';

export interface Scene {
  def: SceneDef;
  W: number;
  H: number;
  /** 地図の記号（map[y][x]）。条件つきの変化（changes）を重ねたあと */
  map: string[][];
  /** そのマスを占めている建物（bmap[y][x]） */
  bmap: (Building | null)[][];
  /** その場面にいる全員（先頭が主人公）。条件でいない人は入らない */
  ents: Entity[];
  /** 条件でいない人も含めた、町の人の全員 */
  npcs: Entity[];
  /** 地図か出入り口が変わるたびに増える番号（描画が背景を描き直す合図） */
  rev: number;
  /** 今どの changes と warps が当てはまっているか */
  state: string;
}

export const hero = makeEntity({ ...HERO, hero: true });

function buildMap(def: SceneDef) {
  const map = def.map.map((r) => r.split(''));
  for (const [c, x, y] of def.placements ?? []) map[y][x] = c;
  for (const ch of def.changes ?? []) if (check(ch.if)) for (const [c, x, y] of ch.put) map[y][x] = c;
  return map;
}

function buildScene(def: SceneDef): Scene {
  const map = buildMap(def);
  const bmap: (Building | null)[][] = map.map((r) => r.map(() => null));
  for (const b of def.buildings ?? []) {
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) bmap[b.y + j][b.x + i] = b;
  }
  const npcs = def.npcs.map((n, i) => {
    const e = makeEntity(n);
    e.id = `${def.id}:${i}`;
    return e;
  });
  const s: Scene = { def, W: map[0].length, H: map.length, map, bmap, npcs, ents: [hero], rev: 0, state: '' };
  syncScene(s);
  return s;
}

/**
 * フラグや持ち物に合わせて、場面の地図・いる人・人の様子（forms）を直す。
 * 場面に入ったとき、イベントでフラグや持ち物が変わったとき、毎フレームに呼ぶ
 */
export function syncScene(s: Scene) {
  const state = [...(s.def.changes ?? []), ...s.def.warps].map((c) => (check(c.if) ? 1 : 0)).join('');
  if (state !== s.state) {
    s.state = state;
    s.map = buildMap(s.def);
    s.rev++;
  }
  for (const e of s.npcs) {
    const f = e.forms.find((v) => check(v.if));
    e.look = f?.look ?? e.base.look;
    e.r = f?.r ?? e.base.r;
    e.spd = f?.spd ?? e.base.spd;
    e.lines = f?.lines ?? e.base.lines;
    const home = f?.home ?? e.base.home;
    if (home !== e.home) e.homeMoved = true;
    e.home = home;
  }
  const here = new Set(s.ents);
  s.ents = [
    hero,
    ...s.npcs.filter((e) => {
      if (!check(e.cond)) return false;
      if (here.has(e)) return true;
      // 新しく現れる人は元の場所から。主人公がそこにいたら、どくまで待つ
      place(e, e.home.x, e.home.y, e.home.dir);
      return !(s === current && [[hero.x, hero.y], [hero.tx, hero.ty]].some(([x, y]) => x === e.x && y === e.y));
    }),
  ];
}

/** 今の場面（全場面を作り終えたら入れる） */
let current: Scene;

const scenes = Object.fromEntries(Object.values(SCENES).map((d) => [d.id, buildScene(d)])) as Record<SceneId, Scene>;

current = scenes[START_SCENE];

/** 今の場面 */
export const scene = () => current;

/** 場面の状態を id で取り出す（デバッグメニューのワープで使う） */
export const sceneById = (id: SceneId) => scenes[id];

export const isSceneId = (id: unknown): id is SceneId => typeof id === 'string' && id in scenes;

/** 場面を移り、主人公を (x, y) に置く */
export function enterScene(id: SceneId, x: number, y: number, dir: Dir) {
  current = scenes[id];
  place(hero, x, y, dir);
  syncScene(current);
  // 戻る途中で場面を出ていた人は、もう戻ったことにする。元の場所が変わった人も、新しい場所に置く
  for (const e of current.npcs) {
    if (!e.goingHome && !e.homeMoved) continue;
    place(e, e.home.x, e.home.y, e.home.dir);
    e.goingHome = e.homeMoved = false;
  }
  // 主人公と同じマスにいる人は隣へよける（その人の元の場所でセーブして読み込んだとき）。主人公がどいたら元の場所へ戻る
  for (const e of current.ents) {
    if (e.hero || e.x !== x || e.y !== y) continue;
    const d = DIR_LIST.find((v) => canStep(e, x, y, v));
    if (!d) continue;
    place(e, x + DIRS[d][0], y + DIRS[d][1], e.dir);
    e.goingHome = true;
  }
}

export const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < current.W && y < current.H;

/** 建物の壁として通れない段の数（下から数える）。これより上の段は、裏に回り込めるように通れる */
const WALL_ROWS = 3;

/** 建物で通れないマスか。下の WALL_ROWS 段だけが壁（高さ 4 の家は上 1 段、2 階建ての高さ 5 の家は上 2 段が通れる） */
const blockedByBuilding = (s: Scene, x: number, y: number) => {
  const b = s.bmap[y][x];
  return !!b && y >= b.y + b.h - WALL_ROWS;
};

/** 場面 s の (x, y) が、地形や建物、落ちている物で通れないマスか（デバッグメニューのワープでも使う） */
export const solidIn = (s: Scene, x: number, y: number) =>
  x < 0 || y < 0 || x >= s.W || y >= s.H ||
  s.def.solid.includes(s.map[y][x]) ||
  blockedByBuilding(s, x, y) ||
  !!s.def.pickups?.some((p) => p.x === x && p.y === y && !hasFlag(p.flag));

/** 今の場面で、地形や建物、落ちている物で通れないマスか */
export const solid = (x: number, y: number) => solidIn(current, x, y);

/** (x, y) にいる、または向かっている自分以外の誰か */
export const at = (x: number, y: number, self?: Entity) =>
  current.ents.find((e) => e !== self && ((e.x === x && e.y === y) || (e.moving && e.tx === x && e.ty === y)));

export const free = (x: number, y: number, self?: Entity) => !solid(x, y) && !at(x, y, self);

/** d の向きに進んでそのマスに入ると別の場面へ移るなら、その行き先 */
export const warpAt = (x: number, y: number, d: Dir): Warp | undefined =>
  current.def.warps.find((w) => w.x === x && w.y === y && (!w.from || w.from === d) && check(w.if));

/** 上下にしか出入りできないマスか */
const upDownOnly = (x: number, y: number) => inside(x, y) && !!current.def.upDownOnly?.includes(current.map[y][x]);

/** e が (x, y) から d の向きの隣のマスへ入れるか */
export function canStep(e: Entity, x: number, y: number, d: Dir): boolean {
  const [dx, dy] = DIRS[d];
  if (e.hero && cheats.noclip) return inside(x + dx, y + dy);
  return free(x + dx, y + dy, e) && !(dx && (upDownOnly(x, y) || upDownOnly(x + dx, y + dy)));
}

/** d の向きへ 1 マス歩き出す。歩けなければ false */
export function step(e: Entity, d: Dir): boolean {
  e.dir = d;
  if (!canStep(e, e.x, e.y, d)) return false;
  const [dx, dy] = DIRS[d];
  e.tx = e.x + dx;
  e.ty = e.y + dy;
  e.moving = true;
  e.t = 0;
  e.step++;
  return true;
}

/** 町の人が家のまわりをうろうろする */
export function wander(e: Entity, dt: number) {
  if (!e.r || e.moving || e.talking) return;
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
