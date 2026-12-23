/*
 * 設定（BGM のオン・オフと音量）。ブラウザに保存し、次に開いたときも引き継ぐ。
 */

export interface Settings {
  bgm: boolean;
  /** 0〜10 */
  volume: number;
}

export const VOLUME_MAX = 10;
const KEY = 'pixel-town:settings';
const DEFAULTS: Settings = { bgm: true, volume: 5 };

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      bgm: typeof raw.bgm === 'boolean' ? raw.bgm : DEFAULTS.bgm,
      volume: Number.isInteger(raw.volume) ? clampVolume(raw.volume!) : DEFAULTS.volume,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

const clampVolume = (v: number) => Math.max(0, Math.min(VOLUME_MAX, v));

export const settings: Settings = load();

const listeners: (() => void)[] = [];

export function onSettingsChange(f: () => void) {
  listeners.push(f);
}

export function updateSettings(p: Partial<Settings>) {
  Object.assign(settings, p);
  settings.volume = clampVolume(settings.volume);
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // 保存できない環境でも、その場では効くようにする
  }
  for (const f of listeners) f();
}
