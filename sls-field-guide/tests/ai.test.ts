import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const host = vi.hoisted(() => ({
  sample: null as null | (((...args: unknown[]) => Promise<unknown>) & { json: (...args: unknown[]) => Promise<unknown> }),
  disabled: 0,
}));

vi.mock('../src/lib/platform', () => ({
  getSample: () => host.sample,
  disableAi: () => {
    host.disabled += 1;
    host.sample = null;
  },
}));

import * as ai from '../src/lib/ai';
import { setContent } from '../src/lib/content';
import type { AiError } from '../src/lib/contract';
import { fixtureBundle, fixtureIndex } from './helpers/fixture';

const ix = fixtureIndex();
const concept = ix.conceptById['noticing-hypothesis'];
const EM = '—';

function install(text: unknown = 'An answer.', json: unknown = {}) {
  const fn = vi.fn(async (_input: unknown, opts?: { onText?: (u: { text: string; delta: string }) => void }) => {
    if (typeof text === 'string') {
      opts?.onText?.({ text: text.slice(0, 3), delta: text.slice(0, 3) });
      opts?.onText?.({ text, delta: text.slice(3) });
      return { text, truncated: false };
    }
    throw text;
  });
  const j = vi.fn(async () => {
    if (json instanceof Error || (typeof json === 'object' && json !== null && 'code' in json)) throw json;
    return json;
  });
  host.sample = Object.assign(fn, { json: j }) as never;
  return { fn, json: j };
}

const fails = async (p: Promise<unknown>): Promise<AiError> => {
  try {
    await p;
  } catch (e) {
    expect(ai.isAiError(e)).toBe(true);
    return e as AiError;
  }
  throw new Error('expected a rejection');
};

beforeEach(() => {
  host.sample = null;
  host.disabled = 0;
  setContent(fixtureBundle());
});
afterEach(() => setContent(null));

describe('ai: prompts', () => {
  it('sends the rules, the entry, the learner text and the exact output format every time', async () => {
    const { json } = install('', { level: 3, got: ['a'], missing: [], fix: '', next: 'n' });
    await ai.reviewTeachBack(concept, 'You have to notice a form before you can learn it.');
    expect(json).toHaveBeenCalledTimes(1);
    const prompt = json.mock.calls[0][0 as never] as unknown as string;
    for (const part of [
      'academic advisor', 'plain language', 'specific and kind', 'well-established knowledge', 'unsure',
      'Never invent citations, statistics or quotations', 'Never use an em dash',
      concept.title, concept.gist, concept.explain[0], concept.example,
      'You have to notice a form before you can learn it.',
      'Reply with only one JSON object', '"level"', '"got"', '"missing"', '"fix"', '"next"',
    ]) expect(prompt, part).toContain(part);
    expect(prompt).not.toContain(EM);
  });

  it('judges a desk answer against the points of the scenario', async () => {
    const { json } = install('', { level: 2, got: [], missing: ['x'], next: 'n' });
    const scenario = ix.scenarios[0];
    await ai.reviewDeskAnswer(scenario, 'My practised answer.');
    const prompt = json.mock.calls[0][0 as never] as unknown as string;
    for (const part of [scenario.ask, scenario.underneath, scenario.avoid, ...scenario.points, 'My practised answer.', 'Never use an em dash']) {
      expect(prompt).toContain(part);
    }
  });

  it('asks about a concept with a standing instructions turn, the entry, and the gists around it', async () => {
    const { fn } = install('Because attention matters.');
    const seen: string[] = [];
    const out = await ai.askAbout(
      concept,
      [{ role: 'user', content: 'Why?' }, { role: 'assistant', content: 'Because.' }, { role: 'user', content: ' Say more. ' }, { role: 'assistant', content: 'dangling' }],
      { onText: (t) => seen.push(t) },
    );
    expect(out).toBe('Because attention matters.');
    expect(seen).toEqual(['Bec', 'Because attention matters.']);
    const [turns, opts] = fn.mock.calls[0] as unknown as [{ role: string; content: string }[], { cache: boolean }];
    expect(opts.cache).toBe(false);
    expect(turns.map((t) => t.role)).toEqual(['user', 'user', 'assistant', 'user']);
    expect(turns[0].content).toContain('Never invent citations');
    expect(turns[0].content).toContain(concept.gist);
    for (const id of [...(concept.prereqs ?? []), ...(concept.related ?? [])]) expect(turns[0].content).toContain(ix.conceptById[id].gist);
    expect(turns[3].content).toBe('Say more.');
    expect((await fails(ai.askAbout(concept, []))).kind).toBe('failed');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('keeps the instructions and drops the oldest turns of a long chat', async () => {
    const { fn } = install('ok');
    const long = Array.from({ length: 40 }, (_, i) => ({ role: i % 2 ? 'assistant' as const : 'user' as const, content: `turn ${i}` })).slice(0, 39);
    await ai.askAbout(concept, long);
    const turns = fn.mock.calls[0][0 as never] as unknown as { role: string; content: string }[];
    expect(turns.length).toBeLessThanOrEqual(13);
    expect(turns[0].content).toContain(concept.title);
    expect(turns[1].role).toBe('user');
    expect(turns[turns.length - 1].content).toBe('turn 38');
  });
});

describe('ai: reading answers', () => {
  it('coerces every field of feedback', async () => {
    install('', {
      level: 9,
      got: ['  the core claim  ', 7, null, `input ${EM} intake`, 'the core claim', 'c', 'd', 'e', 'f'],
      missing: 'nothing',
      fix: 'none',
      next: 42,
      extra: '<script>',
    });
    const fb = await ai.reviewTeachBack(concept, 'text');
    expect(fb.level).toBe(4);
    expect(fb.got).toEqual(['the core claim', 'input, intake', 'c', 'd']);
    expect(fb.missing).toEqual([]);
    expect('fix' in fb).toBe(false);
    expect(fb.next.length).toBeGreaterThan(10);
    expect(Object.keys(fb).sort()).toEqual(['got', 'level', 'missing', 'next']);
  });

  it('clamps and rounds the level', async () => {
    const level = async (v: unknown) => {
      install('', { level: v, got: [], missing: [], next: 'n' });
      return (await ai.reviewTeachBack(concept, 'text')).level;
    };
    expect(await level(0)).toBe(1);
    expect(await level(-5)).toBe(1);
    expect(await level('3')).toBe(3);
    expect(await level(2.6)).toBe(3);
    expect(await level(Number.NaN)).toBe(2);
    expect(await level(undefined)).toBe(2);
    expect(await level({})).toBe(2);
  });

  it('keeps a real correction', async () => {
    install('', { level: 2, got: [], missing: [], fix: `Schmidt ${EM} not Krashen ${EM} proposed it.`, next: 'Try again.' });
    expect((await ai.reviewTeachBack(concept, 't')).fix).toBe('Schmidt, not Krashen, proposed it.');
  });

  it('rejects an answer that is not an object at all', async () => {
    for (const junk of [null, 'text', 5, ['a']]) {
      install('', junk);
      expect((await fails(ai.reviewTeachBack(concept, 't'))).kind).toBe('failed');
    }
  });

  it('keeps only concept ids that exist, best first, six at most', async () => {
    const { json } = install('', ['validity', 'made-up', 'washback', 'validity', 7, null, 'reliability', 'input-hypothesis', 'focus-on-form', 'hawaii-creole', 'world-englishes']);
    expect(await ai.suggestConcepts('A talk about test fairness.')).toEqual(['validity', 'washback', 'reliability', 'input-hypothesis', 'focus-on-form', 'hawaii-creole']);
    const prompt = json.mock.calls[0][0 as never] as unknown as string;
    for (const c of ix.concepts) expect(prompt).toContain(`${c.id}: ${c.title}`);
    expect(prompt).toContain('A talk about test fairness.');
    install('', { ids: ['washback', '__proto__', 'constructor'] });
    expect(await ai.suggestConcepts('x')).toEqual(['washback']);
    install('', 'validity');
    expect(await ai.suggestConcepts('x')).toEqual([]);
  });

  it('validates a fresh question and never reuses a cached one', async () => {
    const { json } = install('', { prompt: ' A student says... ', answer: 'Because...', points: ['one', 2, 'two', 'three', 'four', 'five'] });
    expect(await ai.freshQuestion(concept)).toEqual({ prompt: 'A student says...', answer: 'Because...', points: ['one', 'two', 'three', 'four'] });
    expect((json.mock.calls[0] as unknown[])[1]).toMatchObject({ cache: false });
    install('', { prompt: '', answer: 'x' });
    expect((await fails(ai.freshQuestion(concept))).kind).toBe('failed');
  });
});

describe('ai: failures', () => {
  it('is unavailable without the host, and says so calmly', async () => {
    for (const call of [
      () => ai.reviewTeachBack(concept, 't'), () => ai.reviewDeskAnswer(ix.scenarios[0], 't'),
      () => ai.askAbout(concept, [{ role: 'user', content: 'q' }]), () => ai.freshQuestion(concept), () => ai.suggestConcepts('n'),
    ]) {
      const e = await fails(call());
      expect(e.kind).toBe('unavailable');
      expect(e.message).not.toMatch(/[!—]/);
    }
  });

  it('maps every host failure to a kind and a sentence, and never retries', async () => {
    const cases: [unknown, AiError['kind'], RegExp][] = [
      [{ code: 'not_granted' }, 'declined', /Permissions menu/],
      [{ code: 'rate_limited' }, 'busy', /busy/],
      [{ code: 'rate_limited', reason: 'usage_limit' }, 'busy', /usage limit/],
      [{ code: 'cancelled' }, 'stopped', /Stopped/],
      [{ code: 'sampling_disabled' }, 'unavailable', /not available/],
      [{ code: 'refused' }, 'failed', /declined to answer/],
      [{ code: 'invalid_json', text: '{oops' }, 'failed', /try again/],
      [{ code: 'upstream_error' }, 'failed', /try again/],
      [{ code: 'something_new' }, 'failed', /try again/],
      [new Error('boom'), 'failed', /try again/],
    ];
    for (const [thrown, kind, message] of cases) {
      const { fn, json } = install(thrown, thrown);
      const a = await fails(ai.reviewTeachBack(concept, 't'));
      expect(a.kind, JSON.stringify(thrown)).toBe(kind);
      expect(a.message).toMatch(message);
      expect(a.message).not.toMatch(/[!—]/);
      expect(json).toHaveBeenCalledTimes(1);
      host.sample = Object.assign(fn, { json }) as never;
      const b = await fails(ai.askAbout(concept, [{ role: 'user', content: 'q' }]));
      expect(b.kind).toBe(kind);
      expect(fn).toHaveBeenCalledTimes(1);
    }
  });

  it('hides the feature for the visit once the person declines', async () => {
    install('', { code: 'not_granted' });
    await fails(ai.suggestConcepts('note'));
    expect(host.disabled).toBe(1);
    expect((await fails(ai.suggestConcepts('note'))).kind).toBe('unavailable');
  });

  it('passes the stop signal through', async () => {
    const { fn, json } = install('ok', { level: 2 });
    const ctl = new AbortController();
    await ai.askAbout(concept, [{ role: 'user', content: 'q' }], { signal: ctl.signal });
    await ai.reviewTeachBack(concept, 't', { signal: ctl.signal });
    expect((fn.mock.calls[0] as unknown[])[1]).toMatchObject({ signal: ctl.signal });
    expect((json.mock.calls[0] as unknown[])[1]).toMatchObject({ signal: ctl.signal });
  });
});
