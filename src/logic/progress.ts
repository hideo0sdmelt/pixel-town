/*
 * 進行の記録（フラグと持ち物）。セーブするとこれがそのまま保存される。
 */
import type { Check, ItemId } from '../data/types';

export const progress = {
  /** 立っているフラグ。「誰と話したか」も talked:… で記録する */
  flags: new Set<string>(),
  /** 持っている物（手に入れた順） */
  items: [] as ItemId[],
};

export const hasFlag = (f: string) => progress.flags.has(f);
export const setFlag = (f: string) => void progress.flags.add(f);
export const clearFlag = (f: string) => void progress.flags.delete(f);

export const hasItem = (i: ItemId) => progress.items.includes(i);

export function giveItem(i: ItemId) {
  if (!hasItem(i)) progress.items.push(i);
}

export function takeItem(i: ItemId) {
  const k = progress.items.indexOf(i);
  if (k >= 0) progress.items.splice(k, 1);
}

/** 記録を消す（はじめから）か、読み込んだ中身に置き換える（つづきから） */
export function resetProgress(flags: string[] = [], items: ItemId[] = []) {
  progress.flags = new Set(flags);
  progress.items = [...items];
}

/** 条件が当てはまるか（条件がなければ true） */
export function check(c?: Check): boolean {
  if (!c) return true;
  return (
    (!c.flag || hasFlag(c.flag)) && (!c.not || !hasFlag(c.not)) && (!c.has || hasItem(c.has)) && (!c.lacks || !hasItem(c.lacks))
  );
}

/** 町の人と話したことを記録するフラグ */
export const talkedFlag = (entityId: string) => `talked:${entityId}`;
