import { K } from '../config';
import type { Look } from './types';

const SKIN = '#f5c8a0';

/** 人の見た目（髪・服・服の影・ズボン・肌） */
export const human = (h: string, c: string, d: string, p: string, s = SKIN): Extract<Look, { kind: 'human' }> => ({ kind: 'human', pal: { h, s, c, d, p, e: K } });

export const cat: Look = { kind: 'cat' };
export const dog: Look = { kind: 'dog' };
