/*
 * セーブとロード。場面・位置・向き・フラグ・持ち物と、記録した日時をブラウザに保存する。
 * 町の人の位置や、セリフが何番目かは保存しない（読み込むと最初に戻る）。
 *
 * 記録は 2 つ。
 *   セーブ    ：プレイヤーがメニューで押したときだけ書く（1 つだけ）。ゲームが黙って書き換えることはない
 *   中断データ：遊ぶのをやめたとき（ブラウザを閉じる・裏に回る・タイトルへ戻る）に書く。
 *              続きから遊ぶための 1 回きりの記録で、再開したら消える。セーブには触れない
 */
import { isItemId } from '../data/items';
import type { SceneId } from '../data/types';
import { HERO, START_SCENE } from '../data/scenes';
import { DIRS, type Dir } from './dir';
import { progress, resetProgress } from './progress';
import { enterScene, hero, isSceneId, scene, solid } from './world';

export type Slot = 'save' | 'suspend';

const KEYS: Record<Slot, string> = { save: 'pixel-town:save', suspend: 'pixel-town:suspend' };

interface SaveData {
  v: 1;
  scene: string;
  x: number;
  y: number;
  dir: Dir;
  flags: string[];
  items: string[];
  /** 記録した日時（ミリ秒）。古いセーブにはない */
  at?: number;
}

/** 記録の中身のうち、タイトルやセーブの確認に出すもの */
export interface SlotInfo {
  scene: SceneId | null;
  /** 記録した日時（ミリ秒）。分からなければ null */
  at: number | null;
}

function write(slot: Slot): boolean {
  const data: SaveData = {
    v: 1,
    scene: scene().def.id,
    x: hero.x,
    y: hero.y,
    dir: hero.dir,
    flags: [...progress.flags],
    items: [...progress.items],
    at: Date.now(),
  };
  try {
    localStorage.setItem(KEYS[slot], JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

function read(slot: Slot): SaveData | null {
  try {
    const d = JSON.parse(localStorage.getItem(KEYS[slot]) ?? 'null') as SaveData | null;
    if (!d || d.v !== 1 || !Number.isInteger(d.x) || !Number.isInteger(d.y)) return null;
    return d;
  } catch {
    return null;
  }
}

function remove(slot: Slot) {
  try {
    localStorage.removeItem(KEYS[slot]);
  } catch {
    // 保存できない環境なら、もともと何もない
  }
}

/**
 * セーブする（メニューから）。
 * セーブのほうが新しくなるので、前に残っていた中断データは消す
 */
export function saveGame(): boolean {
  if (!write('save')) return false;
  remove('suspend');
  return true;
}

/** 中断データを書く（遊ぶのをやめたとき） */
export const suspendGame = () => write('suspend');

export const hasSave = () => !!read('save');
export const hasSuspend = () => !!read('suspend');

/** 記録の場面と日時。記録がないか読めなければ null */
export function slotInfo(slot: Slot): SlotInfo | null {
  const d = read(slot);
  if (!d) return null;
  return { scene: isSceneId(d.scene) ? d.scene : null, at: typeof d.at === 'number' ? d.at : null };
}

/** セーブを消す（デバッグメニューから使う） */
export const deleteSave = () => remove('save');
/** 中断データを消す（デバッグメニューから使う） */
export const deleteSuspend = () => remove('suspend');

/** この環境で記録できるか（シークレットモードや、ブラウザの設定で止められていると false） */
export function storageWorks(): boolean {
  try {
    const k = 'pixel-town:test';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

/** 日時を「12/28 14:05」の形に */
export function formatAt(at: number): string {
  const d = new Date(at);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** はじめから。セーブは残す（セーブを押すまで上書きされない）。中断データは、続きではなくなるので消す */
export function newGame() {
  remove('suspend');
  resetProgress();
  enterScene(START_SCENE, HERO.x, HERO.y, HERO.dir ?? 'down');
}

/** つづきから。記録がなければ false。中断データから再開したら、中断データは消す */
export function loadGame(slot: Slot = 'save'): boolean {
  const d = read(slot);
  if (!d) return false;
  resetProgress(
    (d.flags ?? []).filter((f) => typeof f === 'string'),
    (d.items ?? []).filter(isItemId),
  );
  const dir = d.dir && DIRS[d.dir] ? d.dir : 'down';
  enterScene(isSceneId(d.scene) ? d.scene : START_SCENE, d.x, d.y, dir);
  // 地図が変わって入れない場所になっていたら、始まりの場所へ
  if (solid(d.x, d.y)) enterScene(START_SCENE, HERO.x, HERO.y, HERO.dir ?? 'down');
  if (slot === 'suspend') remove('suspend');
  return true;
}
