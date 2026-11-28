import {Easing} from 'remotion';

export const FPS = 30;
/** Reading speed used to size every text beat: about 3 words per second. */
export const WORDS_PER_SECOND = 3.2;
/** A short pause after a text has been read. */
export const BEAT = 15;

export const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
export const read = (s: string) => Math.round((words(s) / WORDS_PER_SECOND) * FPS);

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** Parse "We talk{ed} for an hour." into its parts. */
export const splitTarget = (s: string) => {
  const m = s.match(/^(.*)\{(.+?)\}(.*)$/);
  if (!m) return {before: s, target: '', after: ''};
  return {before: m[1], target: m[2], after: m[3]};
};
export const stripMarks = (s: string) => s.replace(/[{}]/g, '');
