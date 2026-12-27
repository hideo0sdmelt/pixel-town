/*
 * 設定（BGM と効果音のオン・オフ、音量、ミニマップ、メッセージの速さ、いつもダッシュ）。ブラウザに保存し、次に開いたときも引き継ぐ。
 */

export interface Settings {
  bgm: boolean;
  /** 効果音 */
  se: boolean;
  /** 0〜10（BGM と効果音の両方） */
  volume: number;
  /** ミニマップを出すか */
  minimap: boolean;
  /** メッセージの文字を出す速さ */
  textSpeed: TextSpeed;
  /** いつもダッシュするか（オンなら、ダッシュのボタンを押している間だけ歩く） */
  autoDash: boolean;
}

export const TEXT_SPEEDS = ['slow', 'normal', 'fast', 'instant'] as const;
export type TextSpeed = (typeof TEXT_SPEEDS)[number];
export const TEXT_SPEED_LABELS: Record<TextSpeed, string> = { slow: 'おそい', normal: 'ふつう', fast: 'はやい', instant: 'いっしゅん' };
const isTextSpeed = (v: unknown): v is TextSpeed => TEXT_SPEEDS.includes(v as TextSpeed);

export const VOLUME_MAX = 10;
const KEY = 'pixel-town:settings';
const DEFAULTS: Settings = { bgm: true, se: true, volume: 5, minimap: true, textSpeed: 'normal', autoDash: false };

function load(): Settings {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
    return {
      bgm: typeof raw.bgm === 'boolean' ? raw.bgm : DEFAULTS.bgm,
      se: typeof raw.se === 'boolean' ? raw.se : DEFAULTS.se,
      volume: Number.isInteger(raw.volume) ? clampVolume(raw.volume!) : DEFAULTS.volume,
      minimap: typeof raw.minimap === 'boolean' ? raw.minimap : DEFAULTS.minimap,
      textSpeed: isTextSpeed(raw.textSpeed) ? raw.textSpeed : DEFAULTS.textSpeed,
      autoDash: typeof raw.autoDash === 'boolean' ? raw.autoDash : DEFAULTS.autoDash,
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
