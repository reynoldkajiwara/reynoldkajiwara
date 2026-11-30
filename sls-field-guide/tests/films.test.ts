import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
// @ts-ignore A plain .mjs module with no type declarations.
import { bundleFilms, parseVtt, validate } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { FIXTURE_MEDIA, putFile, putGoodFilm, removeMedia, scratchMedia } from './helpers/film-files.mjs';
import { indexContent, sanitizeContent } from '../src/lib/content';
import { applyCueSettings, attachCues, captionAt, captionsFromCues, clock, cueText, filmFor, fullscreenRoute, filmLeadIn, filmLength, pathwaysWithFilms, setFilmStamps } from '../src/lib/films';
import type { Content, Film, FilmCue } from '../src/lib/types';
import { fixtureBundle } from './helpers/fixture';


const film = (over: Partial<Film> = {}): Film => ({
  id: 'teach-abroad-programs',
  kind: 'pathway',
  ref: 'teach-abroad-programs',
  title: 'Teaching abroad, in brief',
  seconds: 45,
  look: 'explainer short',
  src: 'films/teach-abroad-programs.mp4',
  captions: 'films/teach-abroad-programs.vtt',
  poster: 'films/teach-abroad-programs.jpg',
  ...over,
});

/** The fixture content set with these films, validated against a media folder. */
function check(films: unknown, mediaRoot = FIXTURE_MEDIA) {
  const c = loadFixture();
  c.films = films;
  const { errors, warnings } = validate(c, { strict: true, mediaRoot });
  return { errors: errors.filter((e: string) => e.startsWith('film')), warnings: warnings.filter((w: string) => w.startsWith('film')) };
}

describe('validate: films', () => {
  it('accepts a good film whose files are there', () => {
    const r = check([film()]);
    expect(r.errors).toEqual([]);
  });

  it('accepts an empty list and a missing films.json', () => {
    expect(check([]).errors).toEqual([]);
    expect(check(undefined).errors).toEqual([]);
  });

  it('accepts a concept film', () => {
    const r = check([film({ id: 'validity', kind: 'concept', ref: 'validity' })]);
    expect(r.errors).toEqual([]);
    // Its files are named after another film: a warning, not an error.
    expect(r.warnings.some((w: string) => /name the file after the film/.test(w))).toBe(true);
  });

  it('accepts a course film, whose ref is the slug of the course code', () => {
    const r = check([film({ id: 'course-sls-302', kind: 'course', ref: 'sls-302' })]);
    expect(r.errors).toEqual([]);
  });

  it('rejects a course film whose ref is not a course id', () => {
    expect(check([film({ id: 'course-sls-999', kind: 'course', ref: 'sls-999' })]).errors.join()).toMatch(/not a known course/);
    // The code itself is not the id: the id is its slug.
    expect(check([film({ kind: 'course', ref: 'SLS 302' })]).errors.join()).toMatch(/not a known course.*sls-302/);
    expect(check([film({ kind: 'course', ref: 'teach-abroad-programs' })]).errors.join()).toMatch(/not a known course/);
  });

  it('rejects a ref that does not resolve, or resolves to the wrong kind', () => {
    expect(check([film({ ref: 'no-such-pathway' })]).errors.join()).toMatch(/not a known pathway/);
    expect(check([film({ kind: 'concept', ref: 'teach-abroad-programs' })]).errors.join()).toMatch(/not a known concept/);
  });

  it('rejects bad ids, kinds, duplicates, titles and running times', () => {
    expect(check([film({ id: 'Teach Abroad' })]).errors.join()).toMatch(/kebab-case/);
    expect(check([film({ kind: 'video' as Film['kind'] })]).errors.join()).toMatch(/kind must be one of/);
    expect(check([film(), film()]).errors.join()).toMatch(/duplicate/);
    expect(check([film({ title: 'Teaching abroad — in brief' })]).errors.join()).toMatch(/em dash/);
    expect(check([film({ title: 'Teaching in Hawaii' })]).errors.join()).toMatch(/ʻokina/);
    expect(check([film({ seconds: 4 })]).errors.join()).toMatch(/seconds/);
    expect(check([film({ seconds: '45' as unknown as number })]).errors.join()).toMatch(/seconds/);
    expect(check([film({ seconds: 75 })]).warnings.join()).toMatch(/35 to 50/);
    expect(check(['not a film']).errors.join()).toMatch(/expected an object/);
    expect(check({ films: true }).errors.join()).toMatch(/must be a list/);
  });

  it('rejects paths outside films/ or of the wrong type', () => {
    expect(check([film({ src: '../secret.mp4' })]).errors.join()).toMatch(/src: must look like/);
    expect(check([film({ src: 'https://example.com/a.mp4' })]).errors.join()).toMatch(/src: must look like/);
    expect(check([film({ captions: 'films/teach-abroad-programs.srt' })]).errors.join()).toMatch(/captions: must look like/);
    expect(check([film({ poster: 'films/teach-abroad-programs.png' })]).errors.join()).toMatch(/poster: must look like/);
  });

  it('rejects missing files', () => {
    const r = check([film({ id: 'efl-career-abroad', ref: 'teach-abroad-programs', src: 'films/efl-career-abroad.mp4' })]);
    expect(r.errors.join()).toMatch(/films\/efl-career-abroad\.mp4 is not in/);
  });

  describe('file checks', () => {
    let root = '';
    beforeAll(() => {
      root = scratchMedia();
    });
    afterAll(() => removeMedia(root));
    const put = (name: string, spec: string | { size: number; head?: string | number[]; at?: number }) => putFile(root, name, spec);
    const good = () => putGoodFilm(root);
    afterEach(good);

    it('passes the copied fixture files', () => {
      good();
      expect(check([film()], root).errors).toEqual([]);
    });

    it('rejects a file that is not what its name says', () => {
      put('teach-abroad-programs.mp4', 'not a video at all, just text');
      put('teach-abroad-programs.vtt', '1\n00:00:00,000 --> 00:00:01,000\nAn SRT file renamed\n');
      put('teach-abroad-programs.jpg', { size: 8, head: [0x89, 0x50, 0x4e, 0x47] });
      const e = check([film()], root).errors.join('\n');
      expect(e).toMatch(/not an MP4 file/);
      expect(e).toMatch(/must start with WEBVTT/);
      expect(e).toMatch(/not a JPEG image/);
    });

    it('rejects files over the size limits, and empty files', () => {
      put('teach-abroad-programs.mp4', { size: 10 * 1024 * 1024 + 1, head: 'ftyp', at: 4 });
      put('teach-abroad-programs.jpg', { size: 300 * 1024 + 1, head: [0xff, 0xd8, 0xff] });
      put('teach-abroad-programs.vtt', '');
      const e = check([film()], root).errors.join('\n');
      expect(e).toMatch(/mp4: .*the limit is 10 MB/);
      expect(e).toMatch(/jpg: .*the limit is 0\.29 MB/);
      expect(e).toMatch(/vtt: .*empty/);
    });

    it('accepts a WebVTT file with a byte order mark', () => {
      put('teach-abroad-programs.vtt', '﻿WEBVTT\n\n00:00.000 --> 00:01.000\nHi\n');
      expect(check([film()], root).errors).toEqual([]);
    });

    it('rejects a WebVTT file that gives no cues', () => {
      put('teach-abroad-programs.vtt', 'WEBVTT\n\nNOTE nothing timed here\n');
      expect(check([film()], root).errors.join('\n')).toMatch(/captions: films\/teach-abroad-programs\.vtt: no caption cues/);
      put('teach-abroad-programs.vtt', 'WEBVTT\n\n00:00:01.000 --> 00:00:01.000\nNo time at all\n');
      expect(check([film()], root).errors.join('\n')).toMatch(/no caption cues/);
    });
  });
});

describe('parseVtt', () => {
  it('reads plain cues', () => {
    expect(parseVtt('WEBVTT\n\n00:00:00.000 --> 00:00:01.000\nA test clip for the film player.\n\n00:00:01.000 --> 00:00:02.000\nCaptions are on by default.\n')).toEqual([
      [0, 1, 'A test clip for the film player.'],
      [1, 2, 'Captions are on by default.'],
    ]);
  });

  it('takes hours or none, identifiers, CRLF, a byte order mark and text on several lines', () => {
    const text = '\uFEFFWEBVTT - English\r\n\r\n1\r\n01:02:03.450 --> 01:02:04.001\r\nfirst line\r\nsecond line\r\n\r\nintro\r\n00:09.270 --> 00:10.770\r\nshort form\r\n';
    expect(parseVtt(text)).toEqual([
      [3723.45, 3724.001, 'first line\nsecond line'],
      [9.27, 10.77, 'short form'],
    ]);
  });

  it('keeps cue settings and leaves out NOTE, STYLE and REGION blocks, empty cues and backward times', () => {
    const text = [
      'WEBVTT',
      'NOTE a comment\n00:00:00.000 --> 00:00:01.000 is not a cue',
      'STYLE\n::cue { color: yellow }',
      'REGION\nid:low',
      '00:00:00.000 --> 00:00:01.500 line:90% position:50%,center align:start\nPlaced',
      '00:00:02.000 --> 00:00:03.000\n   ',
      '00:00:04.000 --> 00:00:03.000\nBackwards',
      '00:00:05,000 --> 00:00:06,000\nSRT commas',
      '00:00:07.000 --> 00:00:08.000\n<i>Kept</i> as written',
    ].join('\n\n');
    expect(parseVtt(text)).toEqual([
      [0, 1.5, 'Placed', 'line:90% position:50%,center align:start'],
      [7, 8, '<i>Kept</i> as written'],
    ]);
  });

  it('reads nothing from a file that is not WebVTT', () => {
    expect(parseVtt('1\n00:00:00,000 --> 00:00:01,000\nAn SRT file\n')).toEqual([]);
    expect(parseVtt('')).toEqual([]);
    expect(parseVtt(undefined)).toEqual([]);
  });
});

describe('bundleFilms', () => {
  const ids = { pathwayIds: new Set(['teach-abroad-programs']), conceptIds: new Set(['validity']), mediaRoot: FIXTURE_MEDIA };

  it('stamps each path with a hash of its file', () => {
    const [f] = bundleFilms([film()], ids);
    expect(f.src).toMatch(/^films\/teach-abroad-programs\.mp4\?v=[0-9a-f]{10}$/);
    expect(f.captions).toMatch(/^films\/teach-abroad-programs\.vtt\?v=[0-9a-f]{10}$/);
    expect(f.poster).toMatch(/^films\/teach-abroad-programs\.jpg\?v=[0-9a-f]{10}$/);
    expect(f.src.split('?v=')[1]).not.toBe(f.poster.split('?v=')[1]);
    expect(f.title).toBe(film().title);
    // The same file gives the same stamp, so an unchanged film keeps its URL across builds.
    expect(bundleFilms([film()], ids)[0].src).toBe(f.src);
  });

  it('carries the captions as cues, for the artifact page', () => {
    const [f] = bundleFilms([film()], ids);
    expect(f.cues).toEqual([
      [0, 1, 'A test clip for the film player.'],
      [1, 2, 'Captions are on by default.'],
    ]);
  });

  it('keeps a course film only when its course is in the bundle', () => {
    const withCourses = { ...ids, courseIds: new Set(['sls-302']) };
    expect(bundleFilms([film({ kind: 'course', ref: 'sls-302' })], withCourses).map((f: Film) => f.ref)).toEqual(['sls-302']);
    expect(bundleFilms([film({ kind: 'course', ref: 'sls-303' })], withCourses)).toEqual([]);
    // Without a course list (an older caller), no course film is kept.
    expect(bundleFilms([film({ kind: 'course', ref: 'sls-302' })], ids)).toEqual([]);
  });

  it('leaves out films whose ref is gone, whose kind is unknown, or whose files are missing', () => {
    const out = bundleFilms(
      [
        film({ ref: 'gone' }),
        film({ kind: 'concept', ref: 'validity' }),
        film({ kind: 'clip' as Film['kind'] }),
        film({ src: 'films/efl-career-abroad.mp4' }),
        film({ poster: '/etc/passwd' }),
        null,
      ],
      ids,
    );
    expect(out.map((f: Film) => `${f.kind}:${f.ref}`)).toEqual(['concept:validity']);
    expect(bundleFilms(undefined, ids)).toEqual([]);
  });
});

describe('sanitizeContent: films', () => {
  const withFilms = (films: unknown): any => ({ ...JSON.parse(JSON.stringify(fixtureBundle())), films });

  it('keeps good films as they are, including a ?v= stamp', () => {
    const f = film({ src: 'films/teach-abroad-programs.mp4?v=0123abcd' });
    const raw = withFilms([f, film({ id: 'v', kind: 'concept', ref: 'validity' })]);
    const r = sanitizeContent(raw);
    expect(r.dropped).toEqual([]);
    expect(r.content.films).toHaveLength(2);
    expect(r.content.films[0]).toBe(raw.films[0]);
  });

  it('treats a missing or malformed films list as no films', () => {
    expect(sanitizeContent(withFilms(undefined)).content.films).toEqual([]);
    expect(sanitizeContent(withFilms(undefined)).dropped).toEqual([]);
    expect(sanitizeContent(withFilms(5)).dropped).toEqual(['films: not a list']);
    expect(sanitizeContent(withFilms(5)).content.films).toEqual([]);
    expect(sanitizeContent(withFilms({ a: 1 })).content.films).toEqual([]);
  });

  it('drops malformed films with a reason', () => {
    const r = sanitizeContent(
      withFilms([
        film({ id: 'a', ref: 'gone' }),
        film({ id: 'b', kind: 'concept', ref: 'teach-abroad-programs' }),
        film({ id: 'c', kind: 'clip' as Film['kind'] }),
        film({ id: 'd', src: 'javascript:alert(1)' }),
        film({ id: 'e', src: 'films/../index.mp4' }),
        film({ id: 'f', captions: 'films/x.srt' }),
        film({ id: 'g', poster: 'https://example.com/p.jpg' }),
        film({ id: 'h', seconds: -3 }),
        film({ id: 'i', title: '  ' }),
        { ...film({ id: 'j' }), ref: 7 },
        film({ id: 'k' }),
        film({ id: 'k' }),
        'film',
      ]),
    );
    expect(r.content.films.map((f) => f.id)).toEqual(['k']);
    const why = r.dropped.join('\n');
    for (const re of [/film a: no such pathway/, /film b: no such concept/, /film c: unknown kind/, /film d: no usable src/, /film e: no usable src/, /film f: no usable captions/, /film g: no usable poster/, /film h: no running time/, /film i: no title/, /film j: no ref/, /film k: duplicate id/, /film #12: not a record/]) {
      expect(why).toMatch(re);
    }
  });

  it('keeps a course film whose ref is a course slug, and drops one whose course is not there', () => {
    const r = sanitizeContent(
      withFilms([
        film({ id: 'course-sls-302', kind: 'course', ref: 'sls-302' }),
        film({ id: 'course-sls-999', kind: 'course', ref: 'sls-999' }),
        film({ id: 'by-code', kind: 'course', ref: 'SLS 302' }),
      ]),
    );
    expect(r.content.films.map((f) => f.id)).toEqual(['course-sls-302']);
    expect(r.dropped.join('\n')).toMatch(/film course-sls-999: no such course/);
    expect(r.dropped.join('\n')).toMatch(/film by-code: no such course/);
  });

  it('drops a film whose pathway was itself dropped', () => {
    const raw = withFilms([film()]);
    raw.pathways[0].title = '';
    const r = sanitizeContent(raw);
    expect(r.content.films).toEqual([]);
    expect(r.dropped.join()).toMatch(/film teach-abroad-programs: no such pathway/);
  });

  it('keeps good cues as they are and drops bad ones, never the film', () => {
    const good: FilmCue[] = [[0, 1, 'One'], [1, 2.5, 'Two', 'line:90%']];
    const raw = withFilms([film({ id: 'a', cues: good }), { ...film({ id: 'b' }), cues: [[0, 1, 'Fine'], [2, 1, 'Backwards'], [0, 1, ' '], ['0', 1, 'x'], [0, 1, 'x', 5], 'cue'] }, { ...film({ id: 'c' }), cues: 'all of them' }, { ...film({ id: 'd' }), cues: [[NaN, 1, 'x']] }]);
    const r = sanitizeContent(raw);
    expect(r.content.films.map((f) => f.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(r.content.films[0]).toBe(raw.films[0]);
    expect(r.content.films[1].cues).toEqual([[0, 1, 'Fine']]);
    expect(r.content.films[2].cues).toBeUndefined();
    expect(r.content.films[3].cues).toBeUndefined();
    expect('cues' in r.content.films[3]).toBe(false);
  });

  it('repairs a running time given as text and drops a look that is not text', () => {
    const r = sanitizeContent(withFilms([{ ...film(), seconds: '45', look: 3 }]));
    expect(r.content.films[0].seconds).toBe(45);
    expect(r.content.films[0].look).toBeUndefined();
    expect(r.repaired).toBe(1);
  });
});

describe('indexContent: filmsByRef', () => {
  const bundle = (films: Film[]): Content => ({ ...fixtureBundle(), films });

  it('files films under their pathway or concept, shortest first', () => {
    const ix = indexContent(bundle([film({ id: 'long', seconds: 50 }), film({ id: 'short', seconds: 35 }), film({ id: 'v', kind: 'concept', ref: 'validity' })]));
    expect(ix.filmsByRef.pathway['teach-abroad-programs'].map((f) => f.id)).toEqual(['short', 'long']);
    expect(ix.filmsByRef.concept.validity.map((f) => f.id)).toEqual(['v']);
    expect(ix.filmsByRef.concept['teach-abroad-programs']).toBeUndefined();
    expect(ix.filmsByRef.pathway.constructor).toBeUndefined();
    expect(ix.films).toHaveLength(3);
  });

  it('files course films under the course slug, and finds them with filmFor', () => {
    const ix = indexContent(bundle([film({ id: 'course-sls-302', kind: 'course', ref: 'sls-302' }), film({ id: 'gone', kind: 'course', ref: 'sls-999' })]));
    expect(ix.filmsByRef.course['sls-302'].map((f) => f.id)).toEqual(['course-sls-302']);
    expect(ix.filmsByRef.course['sls-999']).toBeUndefined();
    expect(filmFor(ix, 'course', 'sls-302')?.id).toBe('course-sls-302');
    expect(filmFor(ix, 'course', 'sls-303')).toBeUndefined();
    // A course film is not a pathway's or a concept's.
    expect(filmFor(ix, 'pathway', 'sls-302')).toBeUndefined();
    expect(pathwaysWithFilms(ix)).toEqual([]);
  });

  it('leaves out a film whose ref is not in the bundle, and copes with no films list', () => {
    const ix = indexContent(bundle([film({ ref: 'gone' })]));
    expect(Object.keys(ix.filmsByRef.pathway)).toEqual([]);
    const none = indexContent({ ...fixtureBundle(), films: undefined } as unknown as Content);
    expect(none.films).toEqual([]);
    expect(Object.keys(none.filmsByRef.concept)).toEqual([]);
  });

  describe('filmFor and pathwaysWithFilms', () => {
    afterEach(() => setFilmStamps(null));
    const stamped = film({ src: 'films/teach-abroad-programs.mp4?v=0123abcd45', captions: 'films/teach-abroad-programs.vtt?v=1111111111', poster: 'films/teach-abroad-programs.jpg?v=2222222222' });
    const ix = indexContent(bundle([stamped, film({ id: 'v', kind: 'concept', ref: 'validity' })]));

    it('finds the film on the plain site, with its ?v= stamps', () => {
      setFilmStamps(true);
      const f = filmFor(ix, 'pathway', 'teach-abroad-programs');
      expect(f?.id).toBe('teach-abroad-programs');
      expect(f?.src).toBe('films/teach-abroad-programs.mp4?v=0123abcd45');
      expect(f?.poster).toBe('films/teach-abroad-programs.jpg?v=2222222222');
      expect(filmFor(ix, 'concept', 'validity')?.id).toBe('v');
      expect(filmFor(ix, 'pathway', 'language-assessment')).toBeUndefined();
      expect(filmFor(ix, 'pathway', undefined)).toBeUndefined();
      expect(filmFor(null, 'pathway', 'teach-abroad-programs')).toBeUndefined();
      expect(pathwaysWithFilms(ix)).toEqual(['teach-abroad-programs']);
    });

    it('finds the film on the artifact page too, with bare paths beside the page', () => {
      setFilmStamps(false);
      const f = filmFor(ix, 'pathway', 'teach-abroad-programs');
      expect(f).toMatchObject({
        id: 'teach-abroad-programs',
        title: stamped.title,
        seconds: stamped.seconds,
        src: 'films/teach-abroad-programs.mp4',
        captions: 'films/teach-abroad-programs.vtt',
        poster: 'films/teach-abroad-programs.jpg',
      });
      // The same object each time, and the bundle's own film is left as it was.
      expect(filmFor(ix, 'pathway', 'teach-abroad-programs')).toBe(f);
      expect(ix.filmsByRef.pathway['teach-abroad-programs'][0].src).toBe(stamped.src);
      expect(filmFor(ix, 'concept', 'validity')?.src).toBe('films/teach-abroad-programs.mp4');
      expect(pathwaysWithFilms(ix)).toEqual(['teach-abroad-programs']);
      // Under Node there is no plain-site marker, so detection gives bare paths.
      setFilmStamps(null);
      expect(filmFor(ix, 'pathway', 'teach-abroad-programs')?.src).toBe('films/teach-abroad-programs.mp4');
    });
  });
});

describe('the captions track', () => {
  class FakeCue {
    line: number | 'auto' = 'auto';
    snapToLines = true;
    lineAlign = 'start';
    position: number | 'auto' = 'auto';
    positionAlign = 'auto';
    size = 100;
    align = 'center';
    vertical = '';
    constructor(readonly startTime: number, readonly endTime: number, readonly text: string) {
      if (text === 'boom') throw new Error('bad cue');
    }
  }
  const fakeVideo = () => {
    const tracks: { kind: string; label: string; language: string; mode: string; cues: FakeCue[]; addCue(c: FakeCue): void }[] = [];
    const v = {
      tracks,
      addTextTrack(kind: string, label: string, language: string) {
        const t = { kind, label, language, mode: 'hidden', cues: [] as FakeCue[], addCue(c: FakeCue) { this.cues.push(c); } };
        tracks.push(t);
        return t;
      },
    };
    return v as unknown as HTMLVideoElement & { tracks: typeof tracks };
  };
  const g = globalThis as { VTTCue?: unknown };
  afterEach(() => {
    delete g.VTTCue;
    setFilmStamps(null);
  });

  it('never asks for a captions file anywhere but the plain site', () => {
    setFilmStamps(true);
    expect(captionsFromCues()).toBe(false);
    setFilmStamps(false);
    expect(captionsFromCues()).toBe(true);
  });

  it('adds one English captions track with every cue, and no file', () => {
    g.VTTCue = FakeCue;
    const v = fakeVideo();
    const t = attachCues(v, [[0, 1, 'One'], [1, 2, 'boom'], [2, 3, 'Three', 'line:90% position:40%,line-left size:80% align:start vertical:rl']]);
    expect(t).toBe(v.tracks[0]);
    expect(v.tracks).toHaveLength(1);
    expect(v.tracks[0]).toMatchObject({ kind: 'captions', label: 'English', language: 'en', mode: 'hidden' });
    // The cue the browser refused is skipped; the rest are there, the placed one placed.
    expect(v.tracks[0].cues.map((c) => [c.startTime, c.endTime, c.text])).toEqual([[0, 1, 'One'], [2, 3, 'Three']]);
    expect(v.tracks[0].cues[0]).toMatchObject({ line: 'auto', snapToLines: true, align: 'center' });
    expect(v.tracks[0].cues[1]).toMatchObject({ line: 90, snapToLines: false, position: 40, positionAlign: 'line-left', size: 80, align: 'start', vertical: 'rl' });
  });

  it('reads line numbers, line alignment, and skips settings it does not know or the browser refuses', () => {
    const c = new FakeCue(0, 1, 'x');
    Object.defineProperty(c, 'align', { set() { throw new Error('nope'); }, get: () => 'center' });
    applyCueSettings(c as unknown as TextTrackCue, 'line:-2,end align:middle size:wide region:low position:auto');
    expect(c).toMatchObject({ line: -2, snapToLines: true, lineAlign: 'end', size: 100, position: 'auto', align: 'center' });
  });

  it('plays on without captions where the browser has no addTextTrack or VTTCue, or there are no cues', () => {
    expect(attachCues(fakeVideo(), [[0, 1, 'One']])).toBeNull();
    g.VTTCue = FakeCue;
    expect(attachCues({} as HTMLVideoElement, [[0, 1, 'One']])).toBeNull();
    const throws = { addTextTrack() { throw new Error('not here'); } } as unknown as HTMLVideoElement;
    expect(attachCues(throws, [[0, 1, 'One']])).toBeNull();
    const v = fakeVideo();
    expect(attachCues(v, undefined)).toBeNull();
    expect(attachCues(v, [])).toBeNull();
    expect(v.tracks).toHaveLength(0);
  });
});

describe('the player\'s own captions and full screen', () => {
  const cues: FilmCue[] = [[0, 1, 'A test clip for the film player.'], [1, 2, 'Captions are <i>on</i> by default.'], [1.5, 2, 'Tom &amp; Jerry', 'line:90%']];

  it('shows the cue that is active at a time, end exclusive, and nothing between or outside cues', () => {
    expect(captionAt(cues, 0)).toBe('A test clip for the film player.');
    expect(captionAt(cues, 0.5)).toBe('A test clip for the film player.');
    expect(captionAt(cues, 1)).toBe('Captions are on by default.');
    expect(captionAt(cues, 2)).toBe('');
    expect(captionAt(cues, -1)).toBe('');
    expect(captionAt([[0, 1, 'a'], [3, 4, 'b']], 2)).toBe('');
    expect(captionAt(undefined, 0.5)).toBe('');
    expect(captionAt(cues, Number.NaN)).toBe('');
  });

  it('puts cues that overlap on separate lines, in the order they are listed', () => {
    expect(captionAt(cues, 1.75)).toBe('Captions are on by default.\nTom & Jerry');
    expect(captionAt([[1, 3, 'second'], [0, 2, 'first']], 1.5)).toBe('second\nfirst');
  });

  it('drops WebVTT tags and reads entities', () => {
    expect(cueText('<v Kai>Aloha</v> <c.yellow>and</c> <00:00:01.000>welcome')).toBe('Aloha and welcome');
    expect(cueText('a &lt;b&gt; &amp; c&nbsp;d')).toBe('a <b> & c\u00a0d');
    expect(cueText('line one\nline two')).toBe('line one\nline two');
  });

  it('goes full screen on the element where the Fullscreen API allows it, and on the page otherwise', () => {
    const fn = () => undefined;
    expect(fullscreenRoute({ fullscreenEnabled: true }, { requestFullscreen: fn })).toBe('element');
    expect(fullscreenRoute({ webkitFullscreenEnabled: true }, { webkitRequestFullscreen: fn })).toBe('element');
    // iPhone Safari: no element full screen at all.
    expect(fullscreenRoute({}, {})).toBe('page');
    // An iframe without permission reports it disabled.
    expect(fullscreenRoute({ fullscreenEnabled: false }, { requestFullscreen: fn })).toBe('page');
    expect(fullscreenRoute({ fullscreenEnabled: true }, {})).toBe('page');
    expect(fullscreenRoute(null, { requestFullscreen: fn })).toBe('page');
    const throwing = Object.defineProperty({}, 'fullscreenEnabled', { get() { throw new Error('denied'); } });
    expect(fullscreenRoute(throwing, { requestFullscreen: fn })).toBe('page');
  });

  it('says a position in the film as minutes and seconds', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(7.9)).toBe('0:07');
    expect(clock(65)).toBe('1:05');
    expect(clock(-3)).toBe('0:00');
    expect(clock(Number.NaN)).toBe('0:00');
  });
});

describe('film wording', () => {
  it('says the length plainly', () => {
    expect(filmLength(45)).toBe('45 seconds');
    expect(filmLength(1)).toBe('1 second');
    expect(filmLength(44.6)).toBe('45 seconds');
    expect(filmLength(60)).toBe('1 minute');
    expect(filmLength(71)).toBe('1 minute 11 seconds');
    expect(filmLength(120)).toBe('2 minutes');
  });

  it('writes the lead-in with the right article', () => {
    expect(filmLeadIn(45, 'this path')).toBe('A 45-second look at this path');
    expect(filmLeadIn(8, 'this idea')).toBe('An 8-second look at this idea');
    expect(filmLeadIn(18, 'this path')).toBe('An 18-second look at this path');
    expect(filmLeadIn(11, 'this path')).toBe('An 11-second look at this path');
    expect(filmLeadIn(38, 'this path')).toBe('A 38-second look at this path');
    expect(filmLeadIn(85, 'this path')).toBe('An 85-second look at this path');
    expect(filmLeadIn(120, 'this path')).toBe('A 2-minute look at this path');
  });
});
