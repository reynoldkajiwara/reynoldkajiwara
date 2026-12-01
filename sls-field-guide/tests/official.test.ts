import { describe, expect, it } from 'vitest';
import type { VNode } from 'preact';
// @ts-ignore A plain .mjs module with no type declarations.
import { validate } from '../scripts/content-lib.mjs';
// @ts-ignore A plain .mjs helper with no type declarations.
import { loadFixture } from './helpers/load-fixture.mjs';
import { sanitizeContent } from '../src/lib/content';
import { CATALOG, OFFICIAL_SOURCES, SLS_ADVISING, SLS_BA, checkedLabel } from '../src/lib/official';
import { AudienceNote } from '../src/ui/official';
import { CheckedNote } from '../src/screens/pathways/shared';
import { fixtureBundle } from './helpers/fixture';

// ───────────────────────── helpers ─────────────────────────

/** Every vnode in a tree, depth first (components are not called; these components return plain elements). */
function nodes(v: unknown): VNode<any>[] {
  if (Array.isArray(v)) return v.flatMap(nodes);
  if (!v || typeof v !== 'object') return [];
  const n = v as VNode<any>;
  return [n, ...nodes(n.props?.children)];
}

/** The text a vnode tree would show, with screen-reader-only text included. */
function textOf(v: unknown): string {
  if (Array.isArray(v)) return v.map(textOf).join('');
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (!v || typeof v !== 'object') return '';
  return textOf((v as VNode<any>).props?.children);
}

const scenarioErrors = (mutate: (c: any) => void, kind = 'scenario') => {
  const c = loadFixture();
  mutate(c);
  const { errors } = validate(c, { strict: true });
  return errors.filter((e: string) => e.startsWith(`${kind} `));
};

// ───────────────────────── the official pages ─────────────────────────

describe('official pages', () => {
  it('are the department BA page, the catalog home and the department contact page, all https', () => {
    expect(OFFICIAL_SOURCES).toEqual([SLS_BA, CATALOG, SLS_ADVISING]);
    for (const l of OFFICIAL_SOURCES) {
      expect(l.url).toMatch(/^https:\/\/\S+$/);
      expect(l.label.trim()).toBe(l.label);
    }
    expect(SLS_BA.url).toBe('https://manoa.hawaii.edu/sls/academics/ug-programs/ba-program.php');
    expect(SLS_ADVISING.url).toBe('https://manoa.hawaii.edu/sls/contact/contact_us/index.php');
    // The catalog's home, so the link never pins one catalog year.
    expect(CATALOG.url).toBe('https://catalog.manoa.hawaii.edu/');
  });
});

describe('checkedLabel', () => {
  it('turns a year and month into a short date', () => {
    expect(checkedLabel('2026-12')).toBe('Dec 2026');
    expect(checkedLabel('2027-01')).toBe('Jan 2027');
    expect(checkedLabel(' 2026-11 ')).toBe('Nov 2026');
  });

  it('shows nothing for anything else', () => {
    for (const bad of [undefined, null, '', '2026', '2026-13', '2026-00', '2026-1', '12-2026', '2026-12-01', 202612, {}]) {
      expect(checkedLabel(bad)).toBeNull();
    }
  });
});

// ───────────────────────── the components ─────────────────────────

describe('AudienceNote', () => {
  const tree = AudienceNote({});
  const text = textOf(tree);

  it('says who the guide is for, where a student should go, and that nothing is sent', () => {
    expect(text).toContain('This is an advisor’s study tool.');
    expect(text).toContain('If you are a student with a question about your own plan, contact Second Language Studies (SLS) advising');
    expect(text).toContain('Nothing you type here is sent to the department.');
  });

  it('links to the department contact page, in a new tab that says so', () => {
    const links = nodes(tree).filter((n) => n.type === 'a');
    expect(links).toHaveLength(1);
    expect(links[0].props.href).toBe(SLS_ADVISING.url);
    expect(links[0].props.target).toBe('_blank');
    expect(links[0].props.rel).toBe('noopener');
    expect(textOf(links[0])).toContain('(opens in a new tab)');
  });

  it('keeps any class it is given beside its own', () => {
    expect((AudienceNote({ class: 'x' }) as VNode<any>).props.class).toBe('ui-audience x');
    expect((tree as VNode<any>).props.class).toBe('ui-audience');
  });
});

describe('CheckedNote', () => {
  it('shows when the facts were checked and that rules change', () => {
    expect(textOf(CheckedNote({ checked: '2026-12' }))).toBe('Checked Dec 2026. Rules change, so confirm on the official page.');
  });

  it('shows nothing without a valid date', () => {
    expect(CheckedNote({})).toBeNull();
    expect(CheckedNote({ checked: 'soon' })).toBeNull();
  });
});

// ───────────────────────── the validator ─────────────────────────

describe('validate: desk question links and checked dates', () => {
  it('accepts the fixture, which has both', () => {
    const c = loadFixture();
    expect(c.scenarios[0].links.length).toBeGreaterThan(0);
    expect(c.scenarios[0].checked).toBe('2026-12');
    expect(scenarioErrors(() => {})).toEqual([]);
  });

  it('leaves both optional', () => {
    expect(scenarioErrors((c) => { delete c.scenarios[0].links; delete c.scenarios[0].checked; })).toEqual([]);
  });

  it('wants 1 to 3 links, each with a label and an https address, none twice', () => {
    const link = (n: number) => ({ label: `Page ${n}`, url: `https://example.org/${n}` });
    expect(scenarioErrors((c) => { c.scenarios[0].links = []; }).join()).toMatch(/links: needs at least 1/);
    expect(scenarioErrors((c) => { c.scenarios[0].links = [1, 2, 3, 4].map(link); }).join()).toMatch(/links: allows at most 3/);
    expect(scenarioErrors((c) => { c.scenarios[0].links = [{ label: 'Page', url: 'http://example.org' }]; }).join()).toMatch(/url must start with https/);
    expect(scenarioErrors((c) => { c.scenarios[0].links = [{ label: '', url: 'https://example.org' }]; }).join()).toMatch(/label: is empty/);
    expect(scenarioErrors((c) => { c.scenarios[0].links = [link(1), link(1)]; }).join()).toMatch(/duplicate/);
    expect(scenarioErrors((c) => { c.scenarios[0].links = 'https://example.org'; }).join()).toMatch(/expected a list/);
  });

  it('wants checked as a year and month that is not in the future, on questions and pathways', () => {
    for (const kind of ['scenario', 'pathway']) {
      const key = kind === 'scenario' ? 'scenarios' : 'pathways';
      expect(scenarioErrors((c) => { c[key][0].checked = '2026-11'; }, kind)).toEqual([]);
      expect(scenarioErrors((c) => { c[key][0].checked = 'Nov 2026'; }, kind).join()).toMatch(/must be a year and month/);
      expect(scenarioErrors((c) => { c[key][0].checked = '2026-13'; }, kind).join()).toMatch(/must be a year and month/);
      expect(scenarioErrors((c) => { c[key][0].checked = '2999-01'; }, kind).join()).toMatch(/is in the future/);
    }
  });
});

// ───────────────────────── the app's own safety net ─────────────────────────

describe('sanitizeContent: desk question links and checked dates', () => {
  const fresh = (): any => JSON.parse(JSON.stringify(fixtureBundle()));

  it('passes good ones through untouched', () => {
    const raw = fresh();
    const r = sanitizeContent(raw);
    expect(r.repaired).toBe(0);
    expect(r.content.scenarios[0].links).toEqual(raw.scenarios[0].links);
    expect(r.content.scenarios[0].checked).toBe('2026-12');
    expect(r.content.pathways[0].checked).toBe('2026-12');
  });

  it('removes broken link entries and a checked date that is not text, and keeps the record', () => {
    const c = fresh();
    c.scenarios[0].links = [{ label: 'x' }, 7, { label: 'Good', url: 'https://example.org' }];
    c.scenarios[0].checked = 202612;
    c.scenarios[1].links = 'nope';
    c.pathways[0].checked = ['2026-12'];
    const r = sanitizeContent(c);
    expect(r.dropped).toEqual([]);
    expect(r.content.scenarios[0].links).toEqual([{ label: 'Good', url: 'https://example.org' }]);
    expect(r.content.scenarios[0].checked).toBeUndefined();
    expect(r.content.scenarios[1].links).toEqual([]);
    expect(r.content.pathways[0].checked).toBeUndefined();
  });

  it('leaves links absent when a question has none', () => {
    const c = fresh();
    delete c.scenarios[2].links;
    expect('links' in sanitizeContent(c).content.scenarios[2]).toBe(false);
  });
});

// ───────────────────────── the real desk ─────────────────────────

describe('the advising desk content', () => {
  // Read through the same loader the scripts use.
  // @ts-ignore A plain .mjs module with no type declarations.
  const real = () => import('../scripts/content-lib.mjs').then((m: any) => m.loadContent());

  it('has the six questions students ask first, each pointing to official pages', async () => {
    const c = await real();
    const byId = new Map(c.scenarios.map((s: any) => [s.id, s]));
    for (const id of ['declare-the-major', 'transfer-credits', 'what-to-take-first', 'on-track-to-graduate', 'getting-into-practicum', 'minor-or-double-major']) {
      const s: any = byId.get(id);
      expect(s, id).toBeTruthy();
      expect(s.links.length, id).toBeGreaterThanOrEqual(1);
      expect(s.links.length, id).toBeLessThanOrEqual(3);
      expect(s.checked, id).toMatch(/^\d{4}-\d{2}$/);
      expect(s.avoid.length, id).toBeGreaterThan(0);
    }
  });

  it('only links to https pages, and every checked date is valid', async () => {
    const c = await real();
    for (const s of [...c.scenarios, ...c.pathways]) {
      for (const l of s.links ?? []) expect(l.url, s.id).toMatch(/^https:\/\//);
      if (s.checked != null) expect(checkedLabel(s.checked), s.id).not.toBeNull();
    }
  });
});
