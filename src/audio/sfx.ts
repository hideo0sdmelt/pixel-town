/*
 * 効果音。BGM と同じ、昔のゲーム機らしい矩形波とノイズで作る。
 */
import type { SfxId } from '../data/types';
import { pulseWave, sfxOut } from './bgm';

/** [MIDI の音の高さ, 長さ（秒）] の並び */
type Notes = [number, number][];

interface ToneSfx {
  notes: Notes;
  duty: number;
  vol: number;
}

const TONES: Partial<Record<SfxId, ToneSfx>> = {
  cursor: { notes: [[84, 0.035]], duty: 0.25, vol: 0.09 },
  ok: { notes: [[79, 0.045], [86, 0.08]], duty: 0.25, vol: 0.09 },
  cancel: { notes: [[74, 0.045], [67, 0.08]], duty: 0.25, vol: 0.08 },
  text: { notes: [[86, 0.018]], duty: 0.5, vol: 0.035 },
  get: { notes: [[72, 0.08], [76, 0.08], [79, 0.08], [84, 0.28]], duty: 0.25, vol: 0.1 },
  switch: { notes: [[48, 0.04], [60, 0.07]], duty: 0.5, vol: 0.11 },
  save: { notes: [[79, 0.07], [84, 0.07], [88, 0.07], [91, 0.07], [96, 0.26]], duty: 0.125, vol: 0.09 },
};

/** 続けて鳴らしすぎないための、最短の間（秒） */
const COOLDOWN: Partial<Record<SfxId, number>> = { text: 0.045, bump: 0.3, cursor: 0.03 };
const lastAt = new Map<SfxId, number>();

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export function playSfx(id: SfxId) {
  const o = sfxOut();
  if (!o) return;
  const { ac, out } = o;
  const now = ac.currentTime;
  const cd = COOLDOWN[id];
  if (cd && now - (lastAt.get(id) ?? -1) < cd) return;
  lastAt.set(id, now);

  if (id === 'bump') return bump(ac, out, now);
  if (id === 'door') return door(ac, out, now, o.noise);
  if (id === 'rumble') return rumble(ac, out, now, o.noise);
  const def = TONES[id];
  if (!def) return;
  let t = now + 0.005;
  for (const [midi, dur] of def.notes) {
    const osc = ac.createOscillator();
    osc.setPeriodicWave(pulseWave(def.duty));
    osc.frequency.value = hz(midi);
    const g = ac.createGain();
    g.gain.setValueAtTime(def.vol, t);
    g.gain.setValueAtTime(def.vol, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.01);
    t += dur;
  }
}

/** ぶつかった音：低い「ボッ」 */
function bump(ac: AudioContext, out: GainNode, t: number) {
  const osc = ac.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(110, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.08);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.35, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 0.11);
}

/** 扉の音：ノイズの「ガチャ」と、低い音 */
function door(ac: AudioContext, out: GainNode, t: number, noise: AudioBuffer) {
  const src = ac.createBufferSource();
  src.buffer = noise;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(2400, t);
  f.frequency.exponentialRampToValueAtTime(600, t + 0.15);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + 0.2);
  const osc = ac.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(140, t + 0.02);
  osc.frequency.exponentialRampToValueAtTime(70, t + 0.14);
  const g2 = ac.createGain();
  g2.gain.setValueAtTime(0.2, t + 0.02);
  g2.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(g2).connect(out);
  osc.start(t + 0.02);
  osc.stop(t + 0.17);
}

/** 地響き：低く絞ったノイズを、ゆっくり消す */
function rumble(ac: AudioContext, out: GainNode, t: number, noise: AudioBuffer) {
  const src = ac.createBufferSource();
  src.buffer = noise;
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.setValueAtTime(260, t);
  f.frequency.exponentialRampToValueAtTime(90, t + 1.4);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.7, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
  src.connect(f).connect(g).connect(out);
  src.start(t);
  src.stop(t + 1.55);
}
