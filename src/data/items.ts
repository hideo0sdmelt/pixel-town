/*
 * 持ち物の名前と説明。
 */
import type { ItemId } from './types';

export interface ItemDef {
  name: string;
  desc: string;
  /** 地面に落ちているときの色（宝石なら石の色） */
  color: string;
  /** 地面に落ちているときの形（省くと宝石） */
  shape?: 'key';
}

export const ITEMS: Record<ItemId, ItemDef> = {
  brooch: { name: 'ブローチ', desc: '青い石のついた、小さなブローチ。よく磨かれている。', color: '#41a6f6' },
  storeroomKey: { name: '物置の鍵', desc: '風見鶏の飾りがついた、古い鍵。', color: '#ffcd75', shape: 'key' },
};

export const isItemId = (v: unknown): v is ItemId => typeof v === 'string' && v in ITEMS;
