/*
 * 話しかけなくても始まるイベント（場面に入ったとき・マスを踏んだとき）を探して始める。
 */
import type { Trigger } from '../data/types';
import { check } from './progress';
import { runScript } from './script';
import { hero, scene } from './world';

function fire(match: (t: Trigger) => boolean): boolean {
  const t = scene().def.triggers?.find((v) => match(v) && check(v.if));
  if (t) runScript(t.steps, null);
  return !!t;
}

/** 場面に入ったとき。イベントが始まったら true */
export const fireEnter = () => fire((t) => t.on === 'enter');

/** 主人公が 1 マス歩き終わったとき。イベントが始まったら true */
export const fireStep = () => fire((t) => t.on === 'step' && t.at.some(([x, y]) => x === hero.x && y === hero.y));
