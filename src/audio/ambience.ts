/*
 * 環境音。今は川のせせらぎだけ。
 * さらさらした水の音（ノイズを帯域で絞り、ゆっくり揺らす）に、ときどき小さな「ぽこっ」を混ぜる。
 */
import type { AmbienceId } from '../data/ambience';
import { ambienceOut } from './bgm';

/** 鳴っている環境音（止めるときに使う） */
interface Playing {
  id: AmbienceId;
  gain: GainNode;
  stop: () => void;
}

let wanted: AmbienceId | null = null;
let playing: Playing | null = null;

/** 環境音を切り替える（null で止める）。音がまだ出せなければ、出せるようになったときに鳴らす */
export function setAmbience(id: AmbienceId | null) {
  wanted = id;
  syncAmbience();
}

/** 今鳴らすべき環境音に合わせる。音が出せるようになったときにも呼ぶ */
export function syncAmbience() {
  const o = ambienceOut();
  if (!o || playing?.id === wanted) return;
  if (playing) fadeOut(o.ac, playing);
  playing = wanted ? stream(o.ac, o.out) : null;
}

function fadeOut(ac: AudioContext, p: Playing) {
  p.gain.gain.setTargetAtTime(0, ac.currentTime, 0.15);
  setTimeout(p.stop, 1200);
}

/** 川のせせらぎ */
function stream(ac: AudioContext, out: GainNode): Playing {
  const gain = ac.createGain();
  gain.gain.value = 0;
  gain.gain.setTargetAtTime(1, ac.currentTime, 0.4);
  gain.connect(out);

  // 2 秒の茶色っぽいノイズ（高い音を少し落として、柔らかくする）をくり返す
  const len = ac.sampleRate * 2;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.08 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 4;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;

  const band = ac.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 900;
  band.Q.value = 0.6;
  // 水の流れのゆらぎ
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.27;
  const depth = ac.createGain();
  depth.gain.value = 260;
  lfo.connect(depth).connect(band.frequency);

  const level = ac.createGain();
  level.gain.value = 0.05;
  src.connect(band).connect(level).connect(gain);
  src.start();
  lfo.start();

  // ときどき、小さな泡の音
  let timer = 0;
  const bubble = () => {
    const t = ac.currentTime;
    const o = ac.createOscillator();
    const v = ac.createGain();
    o.type = 'sine';
    const f = 500 + Math.random() * 500;
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.05);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(0.025, t + 0.008);
    v.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(v).connect(gain);
    o.start(t);
    o.stop(t + 0.08);
    timer = window.setTimeout(bubble, 250 + Math.random() * 1400);
  };
  timer = window.setTimeout(bubble, 600);

  return {
    id: 'stream',
    gain,
    stop: () => {
      clearTimeout(timer);
      src.stop();
      lfo.stop();
      gain.disconnect();
    },
  };
}
