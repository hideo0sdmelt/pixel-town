/*
 * ゲーム内の時計。画面には出さず、朝と夜の切り替えにだけ使う。
 * 6〜18 時が朝（明るい時間）、18〜6 時が夜。
 */
import { MINUTES_PER_SECOND, START_HOUR } from '../config';
import type { Cond, TimeOfDay } from '../data/types';

const DAY = 24 * 60;
const MORNING = 6;
const EVENING = 18;
/** 明るさが切り替わるのにかける時間（時） */
const FADE_HOURS = 1;

/** 0 時からの分 */
export const clock = { minutes: START_HOUR * 60 };

export function advanceClock(dt: number) {
  clock.minutes = (clock.minutes + dt * MINUTES_PER_SECOND) % DAY;
}

/** 時刻を合わせる（時） */
export function setClock(hour: number) {
  clock.minutes = (((hour * 60) % DAY) + DAY) % DAY;
}

const hour = () => clock.minutes / 60;

export const timeOfDay = (): TimeOfDay => (hour() >= MORNING && hour() < EVENING ? 'day' : 'night');

export const matches = (w?: TimeOfDay) => !w || w === timeOfDay();

function isVariants<T>(v: Cond<T>): v is { when?: TimeOfDay; then: T }[] {
  return Array.isArray(v) && v.length > 0 && typeof v[0] === 'object' && v[0] !== null && !Array.isArray(v[0]) && 'then' in v[0];
}

/** 今（朝か夜か）に当てはまる値 */
export function pick<T>(v: Cond<T> | undefined): T | undefined {
  if (v === undefined) return undefined;
  if (!isVariants(v)) return v;
  return v.find((x) => matches(x.when))?.then;
}

/** 夜の暗さ（0 朝 〜 1 夜）。切り替わりの前後 1 時間で少しずつ変わる */
export function darkness(): number {
  const h = hour();
  const toNight = (h - (EVENING - FADE_HOURS / 2)) / FADE_HOURS;
  const toDay = (h - (MORNING - FADE_HOURS / 2)) / FADE_HOURS;
  if (h >= MORNING - FADE_HOURS / 2 && h < MORNING + FADE_HOURS / 2) return 1 - toDay;
  if (h >= EVENING - FADE_HOURS / 2 && h < EVENING + FADE_HOURS / 2) return toNight;
  return timeOfDay() === 'day' ? 0 : 1;
}
