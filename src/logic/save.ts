/*
 * セーブとロード。場面・位置・向き・フラグ・持ち物をブラウザに保存する。
 * 町の人の位置や、セリフが何番目かは保存しない（読み込むと最初に戻る）。
 */
import { isItemId } from '../data/items';
import type { SceneId } from '../data/types';
import { HERO, START_SCENE } from '../data/scenes';
import { DIRS, type Dir } from './dir';
import { progress, resetProgress } from './progress';
import { enterScene, hero, isSceneId, scene, solid } from './world';

const KEY = 'pixel-town:save';

interface SaveData {
  v: 1;
  scene: string;
  x: number;
  y: number;
  dir: Dir;
  flags: string[];
  items: string[];
}

export function saveGame(): boolean {
  const data: SaveData = {
    v: 1,
    scene: scene().def.id,
    x: hero.x,
    y: hero.y,
    dir: hero.dir,
    flags: [...progress.flags],
    items: [...progress.items],
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function readSave(): SaveData | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null') as SaveData | null;
    if (!d || d.v !== 1 || !Number.isInteger(d.x) || !Number.isInteger(d.y)) return null;
    return d;
  } catch {
    return null;
  }
}

export const hasSave = () => !!readSave();

/** セーブした場面（タイトルの「つづきから」に出す）。セーブがないか読めなければ null */
export function savedScene(): SceneId | null {
  const d = readSave();
  return d && isSceneId(d.scene) ? d.scene : null;
}

/** セーブを消す（デバッグメニューから使う） */
export function deleteSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // 保存できない環境なら、もともと何もない
  }
}

/** はじめから */
export function newGame() {
  resetProgress();
  enterScene(START_SCENE, HERO.x, HERO.y, HERO.dir ?? 'down');
}

/** つづきから。セーブがなければ false */
export function loadGame(): boolean {
  const d = readSave();
  if (!d) return false;
  resetProgress(
    (d.flags ?? []).filter((f) => typeof f === 'string'),
    (d.items ?? []).filter(isItemId),
  );
  const dir = d.dir && DIRS[d.dir] ? d.dir : 'down';
  enterScene(isSceneId(d.scene) ? d.scene : START_SCENE, d.x, d.y, dir);
  // 地図が変わって入れない場所になっていたら、始まりの場所へ
  if (solid(d.x, d.y)) enterScene(START_SCENE, HERO.x, HERO.y, HERO.dir ?? 'down');
  return true;
}
