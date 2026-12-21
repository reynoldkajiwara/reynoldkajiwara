import { describe, expect, it } from 'vitest';
// @ts-ignore A plain .mjs module with no type declarations.
import { nameHash, TRACK_LIMITS, validate } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';
import { indexContent, sanitizeContent } from '../src/lib/content';
import { search } from '../src/lib/search';
import {
  currentTrack, nextInFollowedTrack, stepOf, trackConcepts, trackFor, trackProgress,
} from '../src/lib/tracks';
import type { Content, Track } from '../src/lib/types';
import { fixtureBundle, fixtureIndex, NOW, stateWith } from './helpers/fixture';

/** "Zorblatt" stands in for anyone who teaches an SLS course, so no real name appears in the tests. */
const FAKE = new Set([nameHash('Zorblatt')]);

/** Validate the fixture set after changing its tracks; return only the track messages. */
function check(mutate: (tracks: any[]) => void) {
  const c = loadFixture();
  mutate(c.tracks);
  const { errors, warnings } = validate(c, { strict: true, nameHashes: FAKE });
  const mine = (x: string) => x.startsWith('track');
  return { errors: errors.filter(mine), warnings: warnings.filter(mine) };
}

describe('validate: study tracks', () => {
  it('accepts the fixture tracks', () => {
    expect(check(() => {})).toEqual({ errors: [], warnings: [] });
  });

  it('needs a list', () => {
    const c = loadFixture();
    c.tracks = { id: 'x' };
    expect(validate(c, { strict: true }).errors.join()).toMatch(/tracks\.json must be a list/);
  });

  it('rejects a duplicate track id, a bad id and a missing title', () => {
    expect(check((t) => t.push({ ...t[0] })).errors.join()).toMatch(/duplicate "how-learning-happens"/);
    expect(check((t) => (t[0].id = 'Not An Id')).errors.join()).toMatch(/kebab-case/);
    expect(check((t) => delete t[0].title).errors.join()).toMatch(/title: expected text/);
  });

  it('rejects unknown and repeated concept ids', () => {
    expect(check((t) => t[0].concepts.push('no-such-concept')).errors.join()).toMatch(/unknown concept "no-such-concept"/);
    expect(check((t) => t[0].concepts.push('input-hypothesis')).errors.join()).toMatch(/duplicate "input-hypothesis"/);
  });

  it('puts a prerequisite before the concept that builds on it', () => {
    const r = check((t) => (t[0].concepts = ['interaction-hypothesis', 'input-hypothesis', 'noticing-hypothesis', 'output-hypothesis', 'focus-on-form', 'communicative-language-teaching']));
    expect(r.errors.join()).toMatch(/"interaction-hypothesis" comes before its prerequisite "input-hypothesis"/);
    // Only listed prerequisites count: focus-on-form builds on noticing (earlier here), so its place is fine.
    expect(r.errors).toHaveLength(1);
  });

  it('holds the length limits: concepts, title and description', () => {
    expect(check((t) => (t[0].concepts = t[0].concepts.slice(0, TRACK_LIMITS.minConcepts - 1))).errors.join()).toMatch(/at least 3/);
    expect(check((t) => (t[1].concepts = t[1].concepts.slice(0, 4))).warnings.join()).toMatch(/4 concepts; a focused track has 6 to 16/);
    const long = Array.from({ length: 70 }, (_, i) => `word${i}`).join(' ');
    expect(check((t) => (t[0].description = `${long}.`)).errors.join()).toMatch(/description: 70 words; the limit is 45/);
    expect(check((t) => (t[0].title = 'One two three four five six seven eight nine ten eleven')).warnings.join()).toMatch(/title: 11 words/);
  });

  it('rejects an em dash, Laulima and the name of someone who teaches a course', () => {
    expect(check((t) => (t[0].description = 'Input first \u2014 then output.')).errors.join()).toMatch(/em dash/);
    expect(check((t) => (t[0].description = 'Readings are on Laulima.')).errors.join()).toMatch(/Lamakū/);
    expect(check((t) => (t[0].title = 'Testing with Zorblatt')).errors.join()).toMatch(/"Zorblatt".*never say who teaches a course/);
    expect(check((t) => (t[0].description = 'As taught by ZÖRBLATT in SLS 302.')).errors.join()).toMatch(/"ZÖRBLATT"/);
  });

  it('checks Hawaiian spelling like any other text', () => {
    expect(check((t) => (t[0].title = 'Pidgin in Hawaii')).errors.join()).toMatch(/ʻokina/);
  });
});

describe('sanitizeContent: study tracks', () => {
  const fresh = (): any => JSON.parse(JSON.stringify(fixtureBundle()));

  it('passes good tracks through untouched', () => {
    const raw = fresh();
    const r = sanitizeContent(raw);
    expect(r.dropped).toEqual([]);
    expect(r.repaired).toBe(0);
    r.content.tracks.forEach((t, i) => expect(t).toBe(raw.tracks[i]));
  });

  it('reads a bundle from before tracks as having none', () => {
    const raw = fresh();
    delete raw.tracks;
    const r = sanitizeContent(raw);
    expect(r.content.tracks).toEqual([]);
    expect(r.dropped).toEqual([]);
  });

  it('reports a tracks field that is not a list, and keeps the rest of the bundle', () => {
    const raw = fresh();
    raw.tracks = 5;
    const r = sanitizeContent(raw);
    expect(r.content.tracks).toEqual([]);
    expect(r.dropped).toContain('tracks: not a list');
    expect(r.content.concepts.length).toBe(raw.concepts.length);
  });

  it('drops a track with no id, no title, a reserved id or no known concepts', () => {
    const raw = fresh();
    raw.tracks = [
      null,
      { title: 'No id', concepts: ['validity'] },
      { id: 'no-title', concepts: ['validity'] },
      { id: 'constructor', title: 'Reserved', concepts: ['validity'] },
      { id: 'gone', title: 'All gone', concepts: ['no-such-concept', 7] },
      { id: 'kept', title: 'Kept', description: 'Fine.', concepts: ['validity'] },
    ];
    const r = sanitizeContent(raw);
    expect(r.content.tracks.map((t) => t.id)).toEqual(['kept']);
    expect(r.dropped).toEqual([
      'track #0: not a record',
      'track #1: no id',
      'track no-title: no title',
      'track constructor: reserved id',
      'track gone: no known concepts',
    ]);
  });

  it('keeps known concept ids once each, in order, and gives a missing description an empty one', () => {
    const raw = fresh();
    raw.tracks = [{ id: 't', title: 'T', concepts: ['validity', 'gone', 'reliability', 'validity', null, 'washback'] }];
    const r = sanitizeContent(raw);
    expect(r.content.tracks[0].concepts).toEqual(['validity', 'reliability', 'washback']);
    expect(r.content.tracks[0].description).toBe('');
    expect(r.repaired).toBe(1);
  });

  it('drops a track whose only concept was itself dropped', () => {
    const raw = fresh();
    const i = raw.concepts.findIndex((c: any) => c.id === 'washback');
    delete raw.concepts[i].title;
    raw.tracks = [{ id: 'only-washback', title: 'Only washback', description: '', concepts: ['washback'] }];
    const r = sanitizeContent(raw);
    expect(r.content.tracks).toEqual([]);
    expect(r.dropped).toContain('track only-washback: no known concepts');
  });
});

describe('index and search: study tracks', () => {
  const ix = fixtureIndex();

  it('looks tracks up by id, and lists each concept\u2019s tracks in track order', () => {
    expect(trackFor(ix, 'how-learning-happens')?.title).toBe('How a second language is learned');
    expect(trackFor(ix, 'constructor')).toBeUndefined();
    expect(trackFor(ix, undefined)).toBeUndefined();
    expect(ix.tracksByConcept['validity'].map((t) => t.id)).toEqual(['language-fairness-testing']);
    expect(ix.tracksByConcept['input-hypothesis'].map((t) => t.id)).toEqual(['how-learning-happens']);
    expect(ix.tracksByConcept['hawaii-creole']).toBeUndefined();
  });

  it('finds a track by its title', () => {
    const hits = search(ix, 'fairness and testing');
    expect(hits[0]).toMatchObject({ kind: 'track', title: 'Language, fairness and testing', href: '#track-language-fairness-testing' });
    expect(search(ix, 'how a second language').some((h) => h.kind === 'track')).toBe(true);
  });

  it('indexes a bundle with no tracks', () => {
    const c = fixtureBundle() as Partial<Content>;
    delete c.tracks;
    const bare = indexContent(c as Content);
    expect(bare.tracks).toEqual([]);
    expect(Object.keys(bare.trackById)).toEqual([]);
  });
});

describe('track progress', () => {
  const ix = fixtureIndex();
  const learning = ix.trackById['how-learning-happens'];
  const testing = ix.trackById['language-fairness-testing'];
  const DAY = 86_400_000;

  it('counts nothing learned on a fresh start, and offers the first concept', () => {
    const p = trackProgress(ix, stateWith(), learning);
    expect(p).toMatchObject({ total: 7, learned: 0, done: false });
    expect(p.next?.id).toBe('input-hypothesis');
  });

  it('reads learned state from the concepts, the same record a lesson sets', () => {
    const s = stateWith(['input-hypothesis', 'noticing-hypothesis']);
    const p = trackProgress(ix, s, learning);
    expect(p.learned).toBe(2);
    // The next one is the first unlearned in order, not the one after the last learned.
    expect(p.next?.id).toBe('interaction-hypothesis');
  });

  it('does not count a concept that was only opened', () => {
    const s = stateWith();
    s.concepts['input-hypothesis'] = { seen: NOW.getTime(), at: NOW.getTime() };
    expect(trackProgress(ix, s, learning).learned).toBe(0);
  });

  it('is done when every concept is learned, with no next lesson', () => {
    const p = trackProgress(ix, stateWith(testing.concepts), testing);
    expect(p).toMatchObject({ total: 7, learned: 7, done: true, next: null });
  });

  it('skips ids the bundle does not have and counts a repeated id once', () => {
    const odd: Track = { id: 'odd', title: 'Odd', description: '', concepts: ['validity', 'gone', 'validity', 'washback'] };
    expect(trackConcepts(ix, odd).map((c) => c.id)).toEqual(['validity', 'washback']);
    expect(trackProgress(ix, stateWith(['validity']), odd)).toMatchObject({ total: 2, learned: 1 });
    expect(stepOf(ix, odd, 'washback')).toBe(2);
    expect(stepOf(ix, odd, 'gone')).toBe(0);
  });

  it('works with saved progress from before tracks existed, and with damaged entries', () => {
    const s = stateWith(['validity']);
    (s.concepts as any)['no-longer-in-the-guide'] = { learned: 1, at: 1 };
    (s.concepts as any)['reliability'] = { learned: 'yes?', at: 1 };
    const p = trackProgress(ix, s, testing);
    expect(p.total).toBe(7);
    expect(p.learned).toBe(2);
  });

  it('offers the started, unfinished track with the latest lesson as the one to continue', () => {
    expect(currentTrack(ix, stateWith())).toBeNull();
    const t0 = NOW.getTime() - 5 * DAY;
    const s = stateWith(['validity'], t0);
    s.concepts['input-hypothesis'] = { seen: t0 + DAY, learned: t0 + DAY, at: t0 + DAY };
    expect(currentTrack(ix, s)?.track.id).toBe('how-learning-happens');
    s.concepts['reliability'] = { seen: t0 + 2 * DAY, learned: t0 + 2 * DAY, at: t0 + 2 * DAY };
    expect(currentTrack(ix, s)?.track.id).toBe('language-fairness-testing');
    // A finished track is never offered.
    const done = stateWith(testing.concepts, t0 + 3 * DAY);
    expect(currentTrack(ix, done)).toBeNull();
  });

  it('at the end of a lesson, offers the next step only in the track the learner came from', () => {
    const s = stateWith(['input-hypothesis']);
    expect(nextInFollowedTrack(ix, s, 'input-hypothesis', null)).toBeNull();
    expect(nextInFollowedTrack(ix, s, 'input-hypothesis', 'no-such-track')).toBeNull();
    // A track that does not include this concept is not offered.
    expect(nextInFollowedTrack(ix, s, 'input-hypothesis', 'language-fairness-testing')).toBeNull();
    expect(nextInFollowedTrack(ix, s, 'input-hypothesis', 'how-learning-happens')?.next.id).toBe('interaction-hypothesis');
    // The concept just finished is never its own next step, even before it is marked learned.
    expect(nextInFollowedTrack(ix, stateWith(), 'input-hypothesis', 'how-learning-happens')?.next.id).toBe('interaction-hypothesis');
    expect(nextInFollowedTrack(ix, stateWith(testing.concepts), 'washback', 'language-fairness-testing')).toBeNull();
  });
});
