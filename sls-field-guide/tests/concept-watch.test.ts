import { describe, expect, it } from 'vitest';
// @ts-ignore A plain .mjs module with no type declarations.
import { validate, nameHash, isWatchUrl as isWatchUrlScript, watchKey } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';
import { sanitizeContent } from '../src/lib/content';
import { isWatchUrl } from '../src/lib/sanitize';
import { watchSite } from '../src/ui/domain';
import { fixtureBundle } from './helpers/fixture';

/** "Zorblatt" stands in for anyone who teaches an SLS course, so no real name appears in the tests. */
const FAKE = new Set([nameHash('Zorblatt')]);

const yt = (id: string, extra: Record<string, unknown> = {}) => ({ title: `Video ${id}`, url: `https://www.youtube.com/watch?v=${id}`, by: 'A Channel', ...extra });
const ted = { title: 'The linguistic genius of babies', url: 'https://www.ted.com/talks/patricia_kuhl_the_linguistic_genius_of_babies', by: 'Patricia Kuhl' };

/** Validate the fixture set with `watch` on input-hypothesis set to `v` (and on others if given); return the watch messages. */
function check(v: unknown, others: Record<string, unknown> = {}) {
  const c = loadFixture();
  const concept = c.concepts.find((x: { id: string }) => x.id === 'input-hypothesis');
  if (v === undefined) delete concept.watch;
  else concept.watch = v;
  for (const [id, w] of Object.entries(others)) c.concepts.find((x: { id: string }) => x.id === id).watch = w;
  const { errors, warnings } = validate(c, { strict: true, nameHashes: FAKE });
  const mine = (x: string) => /\.watch\b/.test(x);
  return { errors: errors.filter(mine), warnings: warnings.filter(mine) };
}

describe('concept watch (outside videos)', () => {
  it('accepts up to three YouTube or TED links, and a concept without any', () => {
    expect(check(undefined)).toEqual({ errors: [], warnings: [] });
    expect(check([yt('a'), ted, { ...yt('b'), url: 'https://youtu.be/b', minutes: 12 }])).toEqual({ errors: [], warnings: [] });
  });

  it('keeps titles as published: " - ", Hawaii without an ʻokina and a double space are not errors', () => {
    expect(check([yt('a', { title: 'Pidgin the voice of Hawaii - New Day Films' })])).toEqual({ errors: [], warnings: [] });
    expect(check([yt('a', { title: 'Motivating L2 learners and  teachers through vision' })])).toEqual({ errors: [], warnings: [] });
  });

  it('holds the list to 1 to 3 links, each once', () => {
    expect(check([yt('a'), yt('b'), yt('c'), yt('d')]).errors.join()).toMatch(/at most 3/);
    expect(check([]).errors.join()).toMatch(/at least 1/);
    expect(check([yt('a'), yt('a')]).errors.join()).toMatch(/duplicate/);
    expect(check('one link').errors.join()).toMatch(/expected a list/);
  });

  it('allows only https addresses on youtube.com, youtu.be and ted.com', () => {
    for (const url of [
      'http://www.youtube.com/watch?v=a',
      'https://vimeo.com/1',
      'https://youtube.com.example.com/watch?v=a',
      'https://notyoutube.com/watch?v=a',
      'javascript:alert(1)',
      'https://user:pass@www.youtube.com/watch?v=a',
      'https://www.youtube.com:8443/watch?v=a',
    ]) {
      expect(check([yt('a', { url })]).errors.join(), url).toMatch(/https address on youtube\.com, youtu\.be, ted\.com/);
    }
    for (const url of ['https://youtube.com/watch?v=a', 'https://m.youtube.com/watch?v=a', 'https://youtu.be/a', 'https://ted.com/talks/x']) {
      expect(check([yt('a', { url })]).errors, url).toEqual([]);
    }
  });

  it('checks the shape: title and by as text, minutes a whole number, no other fields', () => {
    expect(check([{ url: yt('a').url, by: 'X' }]).errors.join()).toMatch(/title: expected text/);
    expect(check([yt('a', { by: ' ' })]).errors.join()).toMatch(/by: is empty/);
    expect(check([yt('a', { minutes: 2.5 })]).errors.join()).toMatch(/whole number/);
    expect(check([yt('a', { minutes: 0 })]).errors.join()).toMatch(/whole number/);
    expect(check([yt('a', { thumbnail: 'https://i.ytimg.com/x.jpg' })]).errors.join()).toMatch(/unknown field "thumbnail"/);
    expect(check([null]).errors.join()).toMatch(/expected \{ title, url, by, minutes\? \}/);
  });

  it('refuses em dashes and the name of someone who teaches an SLS course', () => {
    expect(check([yt('a', { title: 'Input\u2014and output' })]).errors.join()).toMatch(/em dash/);
    expect(check([yt('a', { by: 'Professor Zorblatt' })]).errors.join()).toMatch(/"Zorblatt"/);
  });

  it('lets one video sit on two concepts but not three, whichever way the address is written', () => {
    const a = yt('shared');
    const ids = loadFixture().concepts.map((x: { id: string }) => x.id).filter((id: string) => id !== 'input-hypothesis').slice(0, 2);
    expect(check([a], { [ids[0]]: [a] }).errors).toEqual([]);
    const r = check([a], { [ids[0]]: [a], [ids[1]]: [{ ...a, url: 'https://youtu.be/shared' }] });
    expect(r.errors.join()).toMatch(/youtube:shared is on 3 concepts.*limit is 2/);
    expect(watchKey('https://www.youtube.com/watch?v=x&t=10')).toBe(watchKey('https://youtu.be/x'));
  });

  it('agrees between the validator and the app on what counts as a Watch address', () => {
    for (const url of ['https://www.youtube.com/watch?v=a', 'https://www.ted.com/talks/x', 'http://ted.com/x', 'https://evil.com', 'ftp://youtu.be/a', 'https://tedx.com/a', '']) {
      expect(isWatchUrl(url), url).toBe(isWatchUrlScript(url));
    }
  });

  it('names the site for the reader', () => {
    expect(watchSite('https://www.youtube.com/watch?v=a')).toBe('YouTube');
    expect(watchSite('https://youtu.be/a')).toBe('YouTube');
    expect(watchSite('https://www.ted.com/talks/x')).toBe('TED');
  });

  it('sanitizes: keeps good links, drops bad ones, caps at three, removes a bad running time', () => {
    const raw: any = JSON.parse(JSON.stringify(fixtureBundle()));
    const target = raw.concepts.find((c: any) => c.id === 'input-hypothesis');
    target.watch = [
      null,
      'text',
      { title: 'No address', by: 'X' },
      yt('http', { url: 'http://www.youtube.com/watch?v=a' }),
      yt('script', { url: 'javascript:alert(1)' }),
      yt('other', { url: 'https://example.com/v' }),
      yt('one', { minutes: 'ten' }),
      ted,
      yt('three', { minutes: 9 }),
      yt('four'),
    ];
    const c: any = sanitizeContent(raw).content.concepts.find((x) => x.id === 'input-hypothesis');
    expect(c.watch.map((v: any) => v.url)).toEqual([yt('one').url, ted.url, yt('three').url]);
    expect('minutes' in c.watch[0]).toBe(false);
    expect(c.watch[2].minutes).toBe(9);
  });

  it('drops a watch field that is not a list or has nothing usable, without losing the concept', () => {
    for (const bad of ['a string', { not: 'a list' }, [], [{ title: 'x', url: 'https://example.com', by: 'y' }]]) {
      const raw: any = JSON.parse(JSON.stringify(fixtureBundle()));
      raw.concepts.find((c: any) => c.id === 'input-hypothesis').watch = bad;
      const c = sanitizeContent(raw).content.concepts.find((x) => x.id === 'input-hypothesis');
      expect(c).toBeDefined();
      expect(c && 'watch' in c).toBe(false);
    }
  });
});
