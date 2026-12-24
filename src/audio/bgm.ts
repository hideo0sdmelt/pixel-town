/*
 * BGM を Web Audio で鳴らす。楽譜は data/music.ts にある。
 * 効果音（audio/sfx.ts）も、ここで作る音の出口（sfxOut）を使う。
 * ブラウザは操作があるまで音を出せないので、最初のキーやタップで unlockAudio() を呼ぶ。
 */
import { SONGS, type Channel, type Song } from '../data/music';
import type { SongId } from '../data/types';

/** 何秒先まで音の予約をしておくか */
const LOOKAHEAD = 0.15;
/** 曲を切り替えるときに音を小さくしていく秒数 */
const FADE = 0.3;

interface NoteEvent {
  /** 周波数（和音なら複数。noise では空） */
  freqs: number[];
  /** noise の打ち方（x ハイハット・s スネア・k キック） */
  drum: Drum;
  /** 長さ（ステップ数） */
  len: number;
}

type Drum = 'x' | 's' | 'k';

interface Playing {
  id: SongId;
  out: GainNode;
  /** チャンネルごとの、各ステップで鳴らし始める音 */
  events: (NoteEvent | null)[][];
  channels: Channel[];
  length: number;
  stepDur: number;
  step: number;
  nextTime: number;
}

let ac: AudioContext | null = null;
let master: GainNode;
/** 効果音の出口（オフのときは 0） */
let seBus: GainNode;
let seOn = true;
let noise: AudioBuffer;
/** 矩形波の幅（duty）ごとの波形 */
const pulses = new Map<number, PeriodicWave>();
let playing: Playing | null = null;
let wanted: SongId | null = null;
let enabled = true;
let volume = 0.25;

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

function freqOf(token: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(token);
  if (!m) throw new Error(`楽譜の記号が読めません: ${token}`);
  const midi = 12 * (Number(m[3]) + 1) + SEMITONE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

/** 楽譜を「各ステップで鳴らし始める音」の並びにする */
function parse(ch: Channel): (NoteEvent | null)[] {
  const tokens = ch.notes.split(/\s+/).filter((t) => t && t !== '|');
  const out: (NoteEvent | null)[] = tokens.map(() => null);
  let last: NoteEvent | null = null;
  tokens.forEach((t, i) => {
    if (t === '-') {
      if (last) last.len++;
    } else if (t === '.') {
      last = null;
    } else {
      const isNoise = ch.wave === 'noise';
      const drum: Drum = isNoise && (t === 's' || t === 'k') ? t : 'x';
      last = { freqs: isNoise ? [] : t.split('+').map(freqOf), drum, len: 1 };
      out[i] = last;
    }
  });
  return out;
}

function prepare(id: SongId, song: Song, out: GainNode, start: number): Playing {
  const events = song.channels.map(parse);
  return {
    id,
    out,
    events,
    channels: song.channels,
    length: Math.max(...events.map((e) => e.length)),
    stepDur: 60 / song.bpm / song.stepsPerBeat,
    step: 0,
    nextTime: start,
  };
}

/** 幅 duty（0〜1）の矩形波。0.5 がふつうの矩形波で、細いほど硬く明るい音になる */
export function pulseWave(duty: number): PeriodicWave {
  let w = pulses.get(duty);
  if (!w) {
    const n = 64;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) real[k] = (2 * Math.sin(k * Math.PI * duty)) / (k * Math.PI);
    w = ac!.createPeriodicWave(real, imag);
    pulses.set(duty, w);
  }
  return w;
}

/** 打楽器（noise チャンネル） */
function playDrum(drum: Drum, vol: number, t: number, out: GainNode) {
  const a = ac!;
  const g = a.createGain();
  g.connect(out);
  if (drum === 'k') {
    // キック：低い音を一気に下げる
    const o = a.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    o.connect(g);
    g.gain.setValueAtTime(vol * 4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.start(t);
    o.stop(t + 0.15);
    return;
  }
  const src = a.createBufferSource();
  src.buffer = noise;
  const f = a.createBiquadFilter();
  const len = drum === 's' ? 0.13 : 0.045;
  if (drum === 's') {
    f.type = 'bandpass';
    f.frequency.value = 1800;
    f.Q.value = 0.7;
  } else {
    f.type = 'highpass';
    f.frequency.value = 7000;
  }
  src.connect(f).connect(g);
  g.gain.setValueAtTime(drum === 's' ? vol * 2.2 : vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + len);
  src.start(t);
  src.stop(t + len + 0.01);
}

function playTone(ch: Channel, ev: NoteEvent, t: number, dur: number, out: GainNode, vol = ch.vol) {
  if (ch.wave === 'noise') {
    playDrum(ev.drum, vol, t, out);
    return;
  }
  const a = ac!;
  const g = a.createGain();
  g.connect(out);
  const end = t + dur * (ch.gate ?? 0.92);
  const decay = Math.min(t + 0.08, end - 0.01);
  // 和音は、音の数が増えても大きくなりすぎないようにする
  const v = vol / Math.sqrt(ev.freqs.length);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + 0.008);
  g.gain.linearRampToValueAtTime(v * (ch.sustain ?? 0.7), decay);
  g.gain.linearRampToValueAtTime(0, end);
  for (const freq of ev.freqs) {
    const o = a.createOscillator();
    if (ch.wave === 'square' && ch.duty && ch.duty !== 0.5) o.setPeriodicWave(pulseWave(ch.duty));
    else o.type = ch.wave;
    o.frequency.value = freq;
    o.connect(g);
    // 長い音は、少し遅れて音程をゆらす
    if (ch.vibrato && end - t > 0.3) {
      const lfo = a.createOscillator();
      const depth = a.createGain();
      lfo.frequency.value = 5.5;
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(0, t + 0.15);
      depth.gain.linearRampToValueAtTime(freq * (2 ** (ch.vibrato / 1200) - 1), t + 0.35);
      lfo.connect(depth).connect(o.frequency);
      lfo.start(t);
      lfo.stop(end + 0.01);
    }
    o.start(t);
    o.stop(end + 0.01);
  }
}

/** 先の分まで音を予約する */
function tick() {
  if (!ac || !playing) return;
  const p = playing;
  // タブが裏に回っていたなどで遅れていたら、今から鳴らし直す
  if (p.nextTime < ac.currentTime - 0.05) p.nextTime = ac.currentTime + 0.05;
  while (p.nextTime < ac.currentTime + LOOKAHEAD) {
    p.channels.forEach((ch, i) => {
      const ev = p.events[i][p.step];
      if (!ev) return;
      playTone(ch, ev, p.nextTime, ev.len * p.stepDur, p.out);
      // やまびこ：同じ音を少し遅れて小さく鳴らす
      if (ch.echo) playTone(ch, ev, p.nextTime + ch.echo.steps * p.stepDur, ev.len * p.stepDur, p.out, ch.vol * ch.echo.vol);
    });
    p.nextTime += p.stepDur;
    p.step = (p.step + 1) % p.length;
  }
}

function stopCurrent() {
  if (!ac || !playing) return;
  const out = playing.out;
  out.gain.setValueAtTime(out.gain.value, ac.currentTime);
  out.gain.linearRampToValueAtTime(0, ac.currentTime + FADE);
  setTimeout(() => out.disconnect(), (FADE + LOOKAHEAD + 1) * 1000);
  playing = null;
}

/** 今鳴らすべき曲に合わせる */
function sync() {
  if (!ac) return;
  const target = enabled ? wanted : null;
  if (playing?.id === target) return;
  stopCurrent();
  if (!target) return;
  const out = ac.createGain();
  out.connect(master);
  playing = prepare(target, SONGS[target], out, ac.currentTime + 0.1);
  tick();
}

/** 最初の操作のときに呼ぶ。以後は何度呼んでもよい */
export function unlockAudio() {
  if (!ac) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    ac = new Ctx();
    master = ac.createGain();
    master.gain.value = volume;
    master.connect(ac.destination);
    seBus = ac.createGain();
    seBus.gain.value = seOn ? 1 : 0;
    seBus.connect(master);
    noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(tick, 30);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void ac?.suspend();
      else void ac?.resume();
    });
  }
  if (ac.state === 'suspended' && !document.hidden) void ac.resume();
  sync();
}

/** この曲を流す（音がまだ出せなければ、出せるようになったときに流す）。null なら止める */
export function playSong(id: SongId | null) {
  wanted = id;
  sync();
}

/** BGM と効果音のオン・オフと、音量（0〜1） */
export function setAudio(bgm: boolean, se: boolean, vol: number) {
  enabled = bgm;
  seOn = se;
  volume = vol * vol; // 耳で聞いた大きさが目盛りに比例するように
  if (ac) {
    master.gain.setTargetAtTime(volume, ac.currentTime, 0.05);
    seBus.gain.setTargetAtTime(se ? 1 : 0, ac.currentTime, 0.02);
  }
  sync();
}

/** 効果音を鳴らす先。音が出せない・効果音がオフなら null */
export function sfxOut(): { ac: AudioContext; out: GainNode; noise: AudioBuffer } | null {
  if (!ac || !seOn || ac.state !== 'running') return null;
  return { ac, out: seBus, noise };
}

/** 環境音（川の音など）を鳴らす先。効果音のオン・オフに従う。音がまだ出せなければ null */
export function ambienceOut(): { ac: AudioContext; out: GainNode } | null {
  if (!ac) return null;
  return { ac, out: seBus };
}
