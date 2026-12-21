/**
 * Study tracks: ordered, themed sequences of concepts (content/tracks.json). A track keeps no progress
 * of its own. What is learned is read from each concept's state (`concepts[id].learned`), the same
 * record a lesson sets, so progress on a track is always the learner's progress on its concepts.
 */
import { signal } from '@preact/signals';
import type { ContentIndex } from './contract';
import type { Concept, Track, UserState } from './types';

export interface TrackProgress {
  /** The track's concepts that are in the bundle, in order, each once. */
  concepts: Concept[];
  total: number;
  learned: number;
  /** The first concept in order that is not learned yet; null when every one is. */
  next: Concept | null;
  /** True when every concept is learned (and there is at least one). */
  done: boolean;
}

/** A lookup that only answers for real entries (a route id such as "constructor" finds nothing). */
export function trackFor(ix: ContentIndex, id: string | undefined): Track | undefined {
  return id && Object.prototype.hasOwnProperty.call(ix.trackById, id) ? ix.trackById[id] : undefined;
}

/** The track's concepts that exist, in order, each once. */
export function trackConcepts(ix: ContentIndex, track: Track): Concept[] {
  const out: Concept[] = [];
  for (const id of Array.isArray(track.concepts) ? track.concepts : []) {
    const c = ix.conceptById[id];
    if (c && !out.includes(c)) out.push(c);
  }
  return out;
}

export const isLearned = (s: UserState, conceptId: string): boolean => Boolean(s.concepts[conceptId]?.learned);

/** How far along a track the learner is, and which lesson comes next. Pure. */
export function trackProgress(ix: ContentIndex, s: UserState, track: Track): TrackProgress {
  const concepts = trackConcepts(ix, track);
  let learned = 0;
  let next: Concept | null = null;
  for (const c of concepts) {
    if (isLearned(s, c.id)) learned++;
    else if (!next) next = c;
  }
  return { concepts, total: concepts.length, learned, next, done: concepts.length > 0 && learned === concepts.length };
}

/** When the learner last finished a lesson in this track (ms epoch), or 0. */
function lastLearnedAt(s: UserState, concepts: readonly Concept[]): number {
  let at = 0;
  for (const c of concepts) {
    const t = s.concepts[c.id]?.learned;
    if (typeof t === 'number' && t > at) at = t;
  }
  return at;
}

/**
 * The track to offer as "Continue": started (at least one concept learned), not finished, and with the
 * most recent lesson among its concepts. Ties go to the earlier track in the list. null when none is under way.
 */
export function currentTrack(ix: ContentIndex, s: UserState): { track: Track; progress: TrackProgress } | null {
  let best: { track: Track; progress: TrackProgress; at: number } | null = null;
  for (const track of ix.tracks ?? []) {
    const progress = trackProgress(ix, s, track);
    if (progress.learned === 0 || progress.done) continue;
    const at = lastLearnedAt(s, progress.concepts);
    if (!best || at > best.at) best = { track, progress, at };
  }
  return best ? { track: best.track, progress: best.progress } : null;
}

/** The step a concept is in a track, counted from 1, or 0 when it is not in it. */
export function stepOf(ix: ContentIndex, track: Track, conceptId: string): number {
  return trackConcepts(ix, track).findIndex((c) => c.id === conceptId) + 1;
}

/**
 * The track whose page the learner last opened in this visit, so the end of a lesson can offer that
 * track's next step. Kept in memory only: nothing is stored, and a reload forgets it.
 */
export const followingTrack = signal<string | null>(null);

/**
 * For the end of a lesson: the track the learner came from, when it includes this concept, and the next
 * concept in it that is not learned. null when they did not come from a track or the track is finished.
 */
export function nextInFollowedTrack(
  ix: ContentIndex,
  s: UserState,
  conceptId: string,
  followed: string | null = followingTrack.peek(),
): { track: Track; next: Concept; progress: TrackProgress } | null {
  const track = trackFor(ix, followed ?? undefined);
  if (!track || !stepOf(ix, track, conceptId)) return null;
  const progress = trackProgress(ix, s, track);
  const next = progress.concepts.find((c) => c.id !== conceptId && !isLearned(s, c.id));
  return next ? { track, next, progress } : null;
}
