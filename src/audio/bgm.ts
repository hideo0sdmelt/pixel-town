/*
 * BGM を Web Audio で鳴らす。楽譜は data/music.ts にある。
 * ブラウザは操作があるまで音を出せないので、最初のキーやタップで unlockAudio() を呼ぶ。
 */
import { SONGS, type Channel, type Song } from '../data/music';
import type { SongId } from '../data/types';

/** 何秒先まで音の予約をしておくか */
const LOOKAHEAD = 0.15;
/** 曲を切り替えるときに音を小さくしていく秒数 */
const FADE = 0.3;

interface NoteEvent {
  /** 周波数（noise では 0） */
  freq: number;
  /** 長さ（ステップ数） */
  len: number;
}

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
let noise: AudioBuffer;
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
      last = { freq: ch.wave === 'noise' ? 0 : freqOf(t), len: 1 };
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

function playTone(ch: Channel, ev: NoteEvent, t: number, dur: number, out: GainNode) {
  const a = ac!;
  const g = a.createGain();
  g.connect(out);
  if (ch.wave === 'noise') {
    const src = a.createBufferSource();
    src.buffer = noise;
    const hp = a.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    src.connect(hp).connect(g);
    g.gain.setValueAtTime(ch.vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    src.start(t);
    src.stop(t + 0.06);
    return;
  }
  const o = a.createOscillator();
  o.type = ch.wave;
  o.frequency.value = ev.freq;
  o.connect(g);
  const end = t + dur * 0.92;
  const decay = Math.min(t + 0.08, end - 0.01);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(ch.vol, t + 0.008);
  g.gain.linearRampToValueAtTime(ch.vol * 0.7, decay);
  g.gain.linearRampToValueAtTime(0, end);
  o.start(t);
  o.stop(end + 0.01);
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
      if (ev) playTone(ch, ev, p.nextTime, ev.len * p.stepDur, p.out);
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
    noise = ac.createBuffer(1, ac.sampleRate * 0.1, ac.sampleRate);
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

/** この曲を流す（音がまだ出せなければ、出せるようになったときに流す） */
export function playSong(id: SongId) {
  wanted = id;
  sync();
}

/** volume は 0〜1 */
export function setBgm(on: boolean, vol: number) {
  enabled = on;
  volume = vol * vol; // 耳で聞いた大きさが目盛りに比例するように
  if (ac) master.gain.setTargetAtTime(volume, ac.currentTime, 0.05);
  sync();
}
