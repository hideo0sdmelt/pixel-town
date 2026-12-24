/*
 * 場面の名前。場面に入ったときに画面の左上に出す（デバッグメニューのワープでも使う）。
 */
import type { SceneId } from './types';

export const SCENE_NAMES: Record<SceneId, string> = {
  town: '風見の町',
  inn: '宿屋「やすらぎ亭」',
  riverside: '川べり',
};
