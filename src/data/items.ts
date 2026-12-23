/*
 * 持ち物の名前と説明。
 */
import type { ItemId } from './types';

export interface ItemDef {
  name: string;
  desc: string;
  /** 地面に落ちているときの、石の色 */
  color: string;
}

export const ITEMS: Record<ItemId, ItemDef> = {
  brooch: { name: 'ブローチ', desc: '青い石のついた、小さなブローチ。よく磨かれている。', color: '#41a6f6' },
};

export const isItemId = (v: unknown): v is ItemId => typeof v === 'string' && v in ITEMS;
