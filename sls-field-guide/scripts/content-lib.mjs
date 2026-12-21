// Shared loader + validator for /content. No dependencies.
// Used by validate-content.mjs (CLI), build-content.mjs (bundle) and the test suite.
import { readFileSync, readdirSync, existsSync, statSync, openSync, readSync, closeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CONTENT_DIR = join(ROOT, 'content');
/** Where film files live. Paths in content/films.json ("films/<id>.mp4") are relative to this folder. */
export const MEDIA_DIR = join(ROOT, 'media');

export const STRAND_IDS = [
  'learning', 'learner', 'teaching', 'system', 'society', 'multilingual', 'assessment', 'research', 'technology',
];
const ITEM_TYPES = ['mcq', 'tf', 'cloze', 'recall', 'match', 'order'];
const SOURCE_KINDS = ['book', 'article', 'chapter', 'report', 'web'];
const PATHWAY_FAMILIES = ['teach', 'build', 'serve', 'study'];
const ASKERS = ['prospective student', 'current major', 'parent', 'colleague', 'employer', 'graduate applicant'];
const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** General Education designations a course can carry (see src/lib/types.ts DESIGNATIONS). */
export const DESIGNATIONS = ['WI', 'O', 'E', 'HAP', 'FGC', 'FQ', 'DS'];

/**
 * Course pages never say who teaches a course. The names of the people who have taught SLS courses (from the
 * syllabi and the study app the course content was drawn from) are kept here only as salted SHA-256 hashes, so this
 * public file does not list them either. A word in any course field except a reading citation whose hash is in the
 * set is an error. A faculty member may still appear as the author of a published work in `readings`.
 * To add a name: node -e 'console.log(require("crypto").createHash("sha256").update("sls-instructor:" + "<name in lower case, no diacritics>").digest("hex").slice(0, 16))'
 */
export const INSTRUCTOR_NAME_HASHES = new Set([
  '08e89533a1460354', '1ffe29a4623f9384', 'f7fe5cb02de86f26', '3bd53b00ee1454e8', '5a8beb67b22714bb',
  'df760bff0045e333', 'f7b176609ec5c2c6', '437dfcb6d87319c7', '777a06fe709f65b8', 'f6eac4af15b45aaa',
  '87b913ef3e8b8531', 'dbba634843ec6cbd', '211843610b25d1d8', 'e4b28a3178dc8086', 'adb150a505f173b5',
  '65b9e764d395eadd', '860f9b167ee89c4f', 'd85457a513d2b6c5', 'ec00c577a264307b', 'a23a92ab9d7ee3c3',
  'c983eee617e8cffa', '23d17cd3f1b3981c', '79cd3eb1bf767a8e', 'f87927f08b5dd0f2', '11e32bb862984779',
  '742212545cb5deae', '576d318a292cf61d', '16f650f28b3f40b0', 'ae972f19c61e19ba', 'f1340a6057ff58d1',
]);

/** A word as the name check compares it: lower case, diacritics and ʻokina removed. */
const nameKey = (w) =>
  String(w)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʻ'’‘`]/g, '')
    .toLowerCase();

/** The hash the name check compares against. */
export const nameHash = (w) => createHash('sha256').update(`sls-instructor:${nameKey(w)}`).digest('hex').slice(0, 16);

/** The words in `text` whose hash is in `hashes`: instructor names, as best a word list can tell. */
export function instructorNameHits(text, hashes = INSTRUCTOR_NAME_HASHES) {
  if (typeof text !== 'string') return [];
  const words = text.match(/\p{L}+/gu) || [];
  return [...new Set(words.filter((w) => hashes.has(nameHash(w))))];
}

/** Sites a concept's Watch list may link to (WATCH_HOSTS in src/lib/types.ts), how many links a concept may have, and on how many concepts one video may appear. */
export const WATCH_HOSTS = ['youtube.com', 'youtu.be', 'ted.com'];
export const WATCH_MAX = 3;
export const WATCH_MAX_CONCEPTS = 2;

/** Whether `url` is an https address on a Watch host or a subdomain of one (www.youtube.com). */
export function isWatchUrl(url) {
  if (typeof url !== 'string' || !/^https:\/\/\S+$/.test(url)) return false;
  let u;
  try { u = new URL(url); } catch { return false; }
  if (u.protocol !== 'https:' || u.username || u.password || u.port) return false;
  const host = u.hostname.toLowerCase();
  return WATCH_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
}

/** One key per video, so the same YouTube video counts once whether written as youtube.com/watch?v= or youtu.be/. */
export function watchKey(url) {
  if (!isWatchUrl(url)) return null;
  const u = new URL(url);
  const host = u.hostname.toLowerCase();
  if (host === 'youtu.be') return `youtube:${u.pathname.slice(1)}`;
  if (host.endsWith('youtube.com') && u.searchParams.get('v')) return `youtube:${u.searchParams.get('v')}`;
  return `${host.replace(/^www\./, '')}${u.pathname.replace(/\/$/, '')}`;
}

/** A `checked` date: year and month. */
const CHECKED_RE = /^\d{4}-(?:0[1-9]|1[0-2])$/;

export const slug = (s) =>
  String(s)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ʻ'’‘`]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const words = (s) => (String(s).trim().match(/\S+/g) || []).length;

/**
 * A multiple-choice item whose right answer is longer than every other choice by more than 10%
 * (in characters). One such item is fine; many in a strand teach "pick the longest".
 */
export function keyIsLongest(item) {
  if (item?.type !== 'mcq' || !Array.isArray(item.choices) || !Number.isInteger(item.answer)) return false;
  const lens = item.choices.map((ch) => String(ch).length);
  const others = lens.filter((_, i) => i !== item.answer);
  return others.length > 0 && lens[item.answer] > Math.max(...others) * 1.1;
}
/**
 * Warn when more than this share of a strand's multiple-choice items have a right answer that is the
 * longest choice by more than 10%. After the December 2026 rebalance no strand has any; before it the
 * strands ran from 3% to 31%. 15% leaves room for a few honest long answers (about 5 in a strand of 32).
 */
export const LONG_KEY_SHARE = 0.15;
/** A strand's share of true statements among its true/false items should sit in this range. */
export const TF_TRUE_RANGE = [0.4, 0.6];

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** Load every content file that exists. Missing files load as empty. */
export function loadContent(dir = CONTENT_DIR) {
  const opt = (name, fallback) => (existsSync(join(dir, name)) ? readJson(join(dir, name)) : fallback);
  const fromDir = (name) => {
    const d = join(dir, name);
    if (!existsSync(d)) return [];
    return readdirSync(d)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .map((f) => ({ file: `${name}/${f}`, data: readJson(join(d, f)) }));
  };
  const conceptFiles = fromDir('concepts');
  const debateFiles = fromDir('debates');
  const plan = opt('_plan/taxonomy.json', null);
  return {
    planned: new Set((plan?.concepts || []).map((x) => x.id)),
    strands: opt('strands.json', []),
    conceptFiles,
    concepts: conceptFiles.flatMap((f) => f.data.concepts || []),
    items: conceptFiles.flatMap((f) => f.data.items || []),
    debates: debateFiles.flatMap((f) => (Array.isArray(f.data) ? f.data : f.data.debates || [])),
    people: opt('people.json', []),
    timeline: opt('timeline.json', []),
    pathways: opt('pathways.json', []),
    scenarios: opt('scenarios.json', []),
    courses: opt('courses.json', []),
    readings: opt('readings.json', []),
    films: opt('films.json', []),
    tracks: opt('tracks.json', []),
  };
}

/**
 * Validate content. Returns { errors: string[], warnings: string[] }.
 * strict = cross-file references must resolve (use for the full set).
 * In non-strict mode unresolved references to other files are warnings, so a single file can be checked alone.
 */
export function validate(c, { strict = true, mediaRoot = MEDIA_DIR, nameHashes = INSTRUCTOR_NAME_HASHES } = {}) {
  const errors = [];
  const warnings = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const warn = (where, msg) => warnings.push(`${where}: ${msg}`);
  const ref = (where, msg) => (strict ? err(where, msg) : warn(where, msg));

  // ── text rules that apply to every string ──
  const checkText = (where, s, { cite = false } = {}) => {
    if (typeof s !== 'string') return err(where, 'expected text');
    if (!s.trim()) return err(where, 'is empty');
    if (s !== s.trim()) err(where, 'has leading or trailing space');
    if (/—/.test(s)) err(where, 'contains an em dash; rewrite with a comma, period or parentheses');
    if (/ - /.test(s) && !cite) warn(where, 'contains " - " used as a dash; rewrite the sentence');
    if (/\s{2,}/.test(s)) err(where, 'contains a double space');
    if (!cite) {
      const noUrl = s.replace(/https?:\/\/\S+/g, '');
      if (/\bHawaii\b/.test(noUrl)) err(where, 'write Hawaiʻi with an ʻokina (U+02BB)');
      if (/Hawai['’‘`]i/.test(noUrl)) err(where, 'use the ʻokina character U+02BB in Hawaiʻi, not an apostrophe');
      if (/\bManoa\b/.test(noUrl)) err(where, 'write Mānoa with a kahakō');
      if (/(?<![^\P{L}ʻ])(?<![^\P{L}ʻ][ʻ'’])(Olelo|olelo)\b/u.test(noUrl)) err(where, 'write ʻŌlelo with ʻokina and kahakō');
    }
    if (/\b(TODO|TBD|lorem ipsum|UNVERIFIED)\b/i.test(s)) err(where, 'contains placeholder text');
  };
  const limit = (where, s, max) => {
    if (typeof s !== 'string') return;
    const n = words(s);
    if (n > Math.ceil(max * 1.35)) err(where, `${n} words; the limit is ${max}`);
    else if (n > max) warn(where, `${n} words; aim for ${max} or fewer`);
  };
  const text = (where, s, max, opts) => {
    checkText(where, s, opts);
    if (max) limit(where, s, max);
  };
  const idOk = (where, id) => {
    if (typeof id !== 'string' || !ID_RE.test(id)) err(where, `id "${id}" must be kebab-case ASCII`);
  };
  const list = (where, v, min, max) => {
    if (!Array.isArray(v)) return err(where, 'expected a list'), false;
    if (v.length < min) err(where, `needs at least ${min}, has ${v.length}`);
    if (max != null && v.length > max) err(where, `allows at most ${max}, has ${v.length}`);
    return true;
  };
  const strandOk = (where, s) => {
    if (!STRAND_IDS.includes(s)) err(where, `unknown strand "${s}"`);
  };
  const sources = (where, v, min = 1, max = 4) => {
    if (!list(where, v, min, max)) return;
    v.forEach((s, i) => {
      const w = `${where}[${i}]`;
      text(`${w}.cite`, s.cite, 80, { cite: true });
      if (!SOURCE_KINDS.includes(s.kind)) err(w, `kind must be one of ${SOURCE_KINDS.join(', ')}`);
      if (s.year != null && (!Number.isInteger(s.year) || s.year < 1500 || s.year > 2026)) err(w, `year ${s.year} looks wrong`);
      if (s.url != null && !/^https:\/\/\S+$/.test(s.url)) err(w, 'url must start with https://');
      if (typeof s.cite === 'string' && !/\(\d{4}[a-z]?(?:, \w+)?\)|\(n\.d\.\)|\(in press\)/.test(s.cite)) {
        warn(w, 'cite should include the year in parentheses, author-date style');
      }
    });
  };
  const unique = (where, arr, key = (x) => x) => {
    const seen = new Set();
    for (const x of arr) {
      const k = key(x);
      if (seen.has(k)) err(where, `duplicate "${k}"`);
      seen.add(k);
    }
  };

  // Links out (a pathway's sources, a desk question's official pages): a short label and an https address.
  const links = (w, v) => {
    unique(`${w}.links`, v, (l) => l?.url);
    v.forEach((l, i) => {
      text(`${w}.links[${i}].label`, l?.label, 10);
      if (!/^https:\/\/\S+$/.test(l?.url || '')) err(`${w}.links[${i}]`, 'url must start with https://');
    });
  };
  // When the facts were last re-checked against their sources: a year and month, "2026-12", never in the future.
  const checked = (w, v) => {
    if (v == null) return;
    if (typeof v !== 'string' || !CHECKED_RE.test(v)) return err(`${w}.checked`, `"${v}" must be a year and month, like "2026-12"`);
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    if (v > thisMonth) err(`${w}.checked`, `${v} is in the future`);
  };

  // ── strands ──
  if (c.strands.length) {
    unique('strands', c.strands, (s) => s.id);
    for (const s of c.strands) {
      strandOk(`strand ${s.id}`, s.id);
      text(`strand ${s.id}.title`, s.title, 8);
      text(`strand ${s.id}.short`, s.short, 2);
      text(`strand ${s.id}.blurb`, s.blurb, 35);
      text(`strand ${s.id}.question`, s.question, 22);
      if (s.domain != null && !['learning', 'analysis', 'pedagogy', 'research', 'use'].includes(s.domain)) err(`strand ${s.id}`, `unknown domain "${s.domain}"`);
    }
    for (const id of STRAND_IDS) if (!c.strands.some((s) => s.id === id)) ref('strands', `missing strand "${id}"`);
  } else if (strict) err('strands', 'strands.json is missing or empty');

  // ── concepts ──
  const conceptIds = new Set(c.concepts.map((x) => x.id));
  const pathwayIds = new Set(c.pathways.map((x) => x.id));
  // A course's id (its route and a course film's ref) is the slug of its code: "SLS 302" -> "sls-302".
  const courseIds = new Set((c.courses ?? []).map((x) => slug(x?.code ?? '')));
  unique('concepts', c.concepts, (x) => x.id);
  const conceptRefs = (where, v, { self } = {}) => {
    if (v == null) return;
    if (!Array.isArray(v)) return err(where, 'expected a list of concept ids');
    unique(where, v);
    for (const id of v) {
      if (id === self) err(where, 'refers to itself');
      else if (!conceptIds.has(id)) {
        // Planned but not written yet: fine while the content set is still growing (the bundler drops the link).
        if (c.planned?.has(id)) warn(where, `concept "${id}" is planned but not written yet`);
        else ref(where, `unknown concept "${id}"`);
      }
    }
  };
  const pathwayRefs = (where, v) => {
    if (v == null) return;
    if (!Array.isArray(v)) return err(where, 'expected a list of pathway ids');
    for (const id of v) if (!pathwayIds.has(id)) ref(where, `unknown pathway "${id}"`);
  };

  for (const f of c.conceptFiles || []) {
    const strandFromFile = f.file.replace(/^concepts\//, '').replace(/\.json$/, '');
    for (const x of f.data.concepts || []) {
      if (x.strand !== strandFromFile) err(`concept ${x.id}`, `strand "${x.strand}" does not match file ${f.file}`);
    }
  }

  const orderByStrand = {};
  for (const x of c.concepts) {
    const w = `concept ${x.id}`;
    idOk(w, x.id);
    strandOk(w, x.strand);
    text(`${w}.title`, x.title, 9);
    if (x.aka != null) { if (list(`${w}.aka`, x.aka, 1, 5)) x.aka.forEach((a, i) => text(`${w}.aka[${i}]`, a, 8)); }
    if (!['core', 'extended'].includes(x.tier)) err(w, 'tier must be core or extended');
    if (!Number.isInteger(x.order) || x.order < 1) err(w, 'order must be a whole number from 1');
    else {
      const k = `${x.strand}#${x.order}`;
      if (orderByStrand[k]) err(w, `shares order ${x.order} with ${orderByStrand[k]}`);
      orderByStrand[k] = x.id;
    }
    text(`${w}.gist`, x.gist, 30);
    if (list(`${w}.explain`, x.explain, 2, 4)) x.explain.forEach((p, i) => text(`${w}.explain[${i}]`, p, 90));
    text(`${w}.example`, x.example, 90);
    text(`${w}.whyItMatters`, x.whyItMatters, 60);
    text(`${w}.sayIt`, x.sayIt, 45);
    if (x.misconceptions != null && list(`${w}.misconceptions`, x.misconceptions, 0, 2)) {
      x.misconceptions.forEach((m, i) => {
        text(`${w}.misconceptions[${i}].myth`, m.myth, 30);
        text(`${w}.misconceptions[${i}].reality`, m.reality, 55);
      });
    }
    // "In the classroom": one short paragraph. It often draws on course readings, so it gets the course pages'
    // checks too: Lamakū, never Laulima, and never the name of someone who teaches an SLS course.
    if (x.inClass != null) {
      text(`${w}.inClass`, x.inClass, 60);
      if (typeof x.inClass === 'string') {
        if (/laulima/i.test(x.inClass)) err(`${w}.inClass`, 'says Laulima; the learning management system is Lamakū');
        for (const n of instructorNameHits(x.inClass, nameHashes)) {
          err(`${w}.inClass`, `contains "${n}", the name of someone who teaches SLS courses; never say who teaches a course`);
        }
      }
    }
    // "Watch": up to three outside videos, links only. Titles are quoted as the site publishes them, so they skip the
    // house spelling rules (Hawaiʻi, " - ", double spaces) but still may not carry an em dash or a teacher's name.
    if (x.watch != null && list(`${w}.watch`, x.watch, 1, WATCH_MAX)) {
      unique(`${w}.watch`, x.watch, (v) => v?.url);
      x.watch.forEach((v, i) => {
        const wv = `${w}.watch[${i}]`;
        if (v == null || typeof v !== 'object' || Array.isArray(v)) return err(wv, 'expected { title, url, by, minutes? }');
        for (const k of Object.keys(v)) if (!['title', 'url', 'by', 'minutes'].includes(k)) err(wv, `unknown field "${k}"`);
        for (const k of ['title', 'by']) {
          const t = v[k];
          if (typeof t !== 'string') { err(`${wv}.${k}`, 'expected text'); continue; }
          if (!t.trim()) { err(`${wv}.${k}`, 'is empty'); continue; }
          if (t !== t.trim()) err(`${wv}.${k}`, 'has leading or trailing space');
          if (/—/.test(t)) err(`${wv}.${k}`, 'contains an em dash; quote the title without it');
          if (words(t) > (k === 'title' ? 25 : 8)) err(`${wv}.${k}`, `${words(t)} words; the limit is ${k === 'title' ? 25 : 8}`);
          for (const n of instructorNameHits(t, nameHashes)) {
            err(`${wv}.${k}`, `contains "${n}", the name of someone who teaches SLS courses; never say who teaches a course`);
          }
        }
        if (!isWatchUrl(v.url)) err(`${wv}.url`, `must be an https address on ${WATCH_HOSTS.join(', ')}`);
        if (v.minutes != null && (!Number.isInteger(v.minutes) || v.minutes < 1 || v.minutes > 600)) err(`${wv}.minutes`, 'must be a whole number of minutes from 1 to 600');
      });
    }
    if (x.terms != null && list(`${w}.terms`, x.terms, 0, 4)) {
      x.terms.forEach((t, i) => {
        text(`${w}.terms[${i}].term`, t.term, 6);
        text(`${w}.terms[${i}].def`, t.def, 40);
      });
    }
    if (x.people != null && list(`${w}.people`, x.people, 0, 6)) x.people.forEach((p, i) => text(`${w}.people[${i}]`, p, 6));
    // A fifth source is allowed only to back a Hawaiʻi or Mānoa note.
    sources(`${w}.sources`, x.sources, 1, x.hawaii != null || x.manoa != null ? 5 : 4);
    conceptRefs(`${w}.prereqs`, x.prereqs, { self: x.id });
    conceptRefs(`${w}.related`, x.related, { self: x.id });
    if (x.hawaii != null) text(`${w}.hawaii`, x.hawaii, 50);
    if (x.manoa != null) text(`${w}.manoa`, x.manoa, 50);
    pathwayRefs(`${w}.pathways`, x.pathways);
    if (!['high', 'medium'].includes(x.confidence)) err(w, 'confidence must be high or medium');
  }

  // A video may sit on at most two concepts; past that it is a generic link, not one chosen for the topic.
  {
    const onConcepts = new Map();
    for (const x of c.concepts) {
      for (const v of Array.isArray(x.watch) ? x.watch : []) {
        const k = watchKey(v?.url);
        if (!k) continue;
        if (!onConcepts.has(k)) onConcepts.set(k, []);
        onConcepts.get(k).push(x.id);
      }
    }
    for (const [k, ids] of onConcepts) {
      if (ids.length > WATCH_MAX_CONCEPTS) err(`concept ${ids[WATCH_MAX_CONCEPTS]}.watch`, `video ${k} is on ${ids.length} concepts (${ids.join(', ')}); the limit is ${WATCH_MAX_CONCEPTS}`);
    }
  }

  // prerequisite cycles
  {
    const byId = new Map(c.concepts.map((x) => [x.id, x]));
    const state = new Map();
    const visit = (id, trail) => {
      if (state.get(id) === 2) return;
      if (state.get(id) === 1) return err(`concept ${id}`, `prerequisite loop: ${[...trail, id].join(' > ')}`);
      state.set(id, 1);
      for (const p of byId.get(id)?.prereqs || []) if (byId.has(p)) visit(p, [...trail, id]);
      state.set(id, 2);
    };
    for (const x of c.concepts) visit(x.id, []);
  }

  // ── items ──
  unique('items', c.items, (x) => x.id);
  const itemsByConcept = new Map();
  for (const it of c.items) {
    const w = `item ${it.id}`;
    if (typeof it.id !== 'string' || !/^[a-z0-9-]+--\d+$/.test(it.id)) err(w, 'id must look like concept-id--1');
    if (!conceptIds.has(it.concept)) err(w, `unknown concept "${it.concept}"`);
    else if (!String(it.id).startsWith(`${it.concept}--`)) err(w, 'id must start with its concept id');
    if (![1, 2, 3].includes(it.difficulty)) err(w, 'difficulty must be 1, 2 or 3');
    if (!ITEM_TYPES.includes(it.type)) { err(w, `unknown type "${it.type}"`); continue; }
    text(`${w}.prompt`, it.prompt, it.type === 'mcq' && it.scenario ? 90 : 60);
    (itemsByConcept.get(it.concept) || itemsByConcept.set(it.concept, []).get(it.concept)).push(it);
    // A question that tells its concept apart from look-alikes: 1 to 3 other concepts it also practises.
    if (it.contrasts != null) {
      if (!Array.isArray(it.contrasts)) err(`${w}.contrasts`, 'expected a list of concept ids');
      else {
        list(`${w}.contrasts`, it.contrasts, 1, 3);
        conceptRefs(`${w}.contrasts`, it.contrasts, { self: it.concept });
        const own = c.concepts.find((x) => x.id === it.concept);
        for (const id of it.contrasts) {
          const other = c.concepts.find((x) => x.id === id);
          if (own && other && !(own.related || []).includes(id) && !(other.related || []).includes(it.concept)) {
            warn(`${w}.contrasts`, `"${it.concept}" and "${id}" do not list each other as related; a contrast should be between look-alikes`);
          }
        }
      }
    }
    if (it.type === 'mcq') {
      if (list(`${w}.choices`, it.choices, 4, 4)) {
        it.choices.forEach((ch, i) => text(`${w}.choices[${i}]`, ch, 30));
        unique(`${w}.choices`, it.choices, (s) => String(s).toLowerCase());
        if (it.choices.some((ch) => /\b(all|none) of the above\b|\bboth [a-d] and [a-d]\b/i.test(ch))) err(w, 'no "all/none of the above" choices');
        const lens = it.choices.map((ch) => String(ch).length);
        const right = lens[it.answer];
        const others = lens.filter((_, i) => i !== it.answer);
        if (right > Math.max(...others) * 1.6 && right - Math.max(...others) > 25) warn(w, 'the right answer is much longer than the others, which gives it away');
      }
      if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer > 3) err(w, 'answer must be 0, 1, 2 or 3');
      text(`${w}.why`, it.why, 60);
    } else if (it.type === 'tf') {
      if (typeof it.answer !== 'boolean') err(w, 'answer must be true or false');
      text(`${w}.why`, it.why, 60);
    } else if (it.type === 'cloze') {
      if ((String(it.prompt).match(/___+/g) || []).length !== 1) err(w, 'prompt needs exactly one blank written as ___');
      if (list(`${w}.answers`, it.answers, 1, 6)) it.answers.forEach((a, i) => { text(`${w}.answers[${i}]`, a, 5); });
      text(`${w}.why`, it.why, 60);
    } else if (it.type === 'recall') {
      text(`${w}.answer`, it.answer, 60);
      if (list(`${w}.points`, it.points, 2, 4)) it.points.forEach((p, i) => text(`${w}.points[${i}]`, p, 22));
    } else if (it.type === 'match') {
      if (list(`${w}.pairs`, it.pairs, 3, 5)) {
        it.pairs.forEach((p, i) => {
          if (!Array.isArray(p) || p.length !== 2) return err(`${w}.pairs[${i}]`, 'must be [left, right]');
          text(`${w}.pairs[${i}][0]`, p[0], 12);
          text(`${w}.pairs[${i}][1]`, p[1], 22);
        });
        unique(`${w}.pairs left`, it.pairs.map((p) => p?.[0]));
        unique(`${w}.pairs right`, it.pairs.map((p) => p?.[1]));
      }
      if (it.why != null) text(`${w}.why`, it.why, 60);
    } else if (it.type === 'order') {
      if (list(`${w}.sequence`, it.sequence, 3, 6)) {
        it.sequence.forEach((s, i) => text(`${w}.sequence[${i}]`, s, 20));
        unique(`${w}.sequence`, it.sequence);
      }
      text(`${w}.why`, it.why, 60);
    }
  }
  for (const x of c.concepts) {
    const its = itemsByConcept.get(x.id) || [];
    const w = `concept ${x.id}`;
    if (its.length < 3) err(w, `has ${its.length} practice items; needs at least 3`);
    if (its.length > 6) err(w, `has ${its.length} practice items; at most 6`);
    if (its.length && !its.some((i) => i.type === 'recall')) err(w, 'needs one recall item');
    if (its.length >= 3 && new Set(its.map((i) => i.type)).size < 2) err(w, 'practice items should use at least 2 different types');
    const nums = its.map((i) => Number(String(i.id).split('--')[1])).sort((a, b) => a - b);
    nums.forEach((n, i) => { if (n !== i + 1) err(w, 'item ids must be numbered --1, --2, --3 with no gaps'); });
  }
  // Giveaways a test-wise reader could use without knowing the concept, per file (one file per strand).
  for (const f of c.conceptFiles || []) {
    const mcq = (f.data.items || []).filter((i) => i.type === 'mcq');
    if (mcq.length >= 12) {
      const counts = [0, 0, 0, 0];
      mcq.forEach((i) => counts[i.answer]++);
      const max = Math.max(...counts);
      if (max / mcq.length > 0.4) warn(f.file, `multiple-choice answers sit in one position ${Math.round((max / mcq.length) * 100)}% of the time; spread them`);
      const long = mcq.filter(keyIsLongest);
      if (long.length / mcq.length > LONG_KEY_SHARE) {
        const ids = long.slice(0, 5).map((i) => i.id).join(', ') + (long.length > 5 ? ', ...' : '');
        warn(f.file, `in ${long.length} of ${mcq.length} multiple-choice items (${Math.round((long.length / mcq.length) * 100)}%) the right answer is the longest choice by more than 10%, which gives it away; trim the answer or lengthen the others (${ids})`);
      }
    }
    const tf = (f.data.items || []).filter((i) => i.type === 'tf');
    if (tf.length >= 8) {
      const t = tf.filter((i) => i.answer === true).length / tf.length;
      if (t > TF_TRUE_RANGE[1] || t < TF_TRUE_RANGE[0]) {
        warn(f.file, `true/false answers are ${Math.round(t * 100)}% true; keep them between ${TF_TRUE_RANGE[0] * 100}% and ${TF_TRUE_RANGE[1] * 100}% by stating some nuanced positions as true`);
      }
    }
  }

  // ── people ──
  unique('people', c.people, (p) => p.id);
  for (const p of c.people) {
    const w = `person ${p.id}`;
    idOk(w, p.id);
    text(`${w}.name`, p.name, 6);
    if (p.id !== slug(p.name)) err(w, `id should be "${slug(p.name)}"`);
    if (p.years != null) text(`${w}.years`, p.years, 4);
    text(`${w}.knownFor`, p.knownFor, 45);
    conceptRefs(`${w}.concepts`, p.concepts || []);
    if ((p.manoa || p.manoaAlum) && !p.manoaNote) err(w, 'manoa or manoaAlum is true, so manoaNote is required');
    if (p.manoaNote != null) text(`${w}.manoaNote`, p.manoaNote, 35);
  }
  if (c.people.length) {
    const known = new Set(c.people.map((p) => p.id));
    const named = new Set();
    for (const x of c.concepts) for (const n of x.people || []) named.add(n);
    for (const d of c.debates) for (const pos of d.positions || []) for (const n of pos.voices || []) named.add(n);
    for (const n of named) if (!known.has(slug(n))) ref('people', `"${n}" is named in content but has no entry`);
  }

  // ── timeline ──
  unique('timeline', c.timeline, (t) => t.id);
  for (const t of c.timeline) {
    const w = `timeline ${t.id}`;
    idOk(w, t.id);
    if (!Number.isInteger(t.year) || t.year < 1500 || t.year > 2026) err(w, `year ${t.year} looks wrong`);
    text(`${w}.title`, t.title, 14);
    text(`${w}.detail`, t.detail, 50);
    strandOk(w, t.strand);
    conceptRefs(`${w}.concepts`, t.concepts);
  }

  // ── debates ──
  unique('debates', c.debates, (d) => d.id);
  for (const d of c.debates) {
    const w = `debate ${d.id}`;
    idOk(w, d.id);
    strandOk(w, d.strand);
    text(`${w}.question`, d.question, 24);
    if (typeof d.question === 'string' && !d.question.trim().endsWith('?')) err(w, 'question must end with a question mark');
    text(`${w}.stakes`, d.stakes, 50);
    if (list(`${w}.positions`, d.positions, 2, 3)) {
      d.positions.forEach((p, i) => {
        text(`${w}.positions[${i}].label`, p.label, 8);
        text(`${w}.positions[${i}].claim`, p.claim, 50);
        text(`${w}.positions[${i}].evidence`, p.evidence, 70);
        if (p.voices != null && list(`${w}.positions[${i}].voices`, p.voices, 0, 5)) p.voices.forEach((v, j) => text(`${w}.positions[${i}].voices[${j}]`, v, 6));
      });
    }
    text(`${w}.whereItStands`, d.whereItStands, 80);
    text(`${w}.reflect`, d.reflect, 40);
    if (list(`${w}.concepts`, d.concepts, 1, 8)) conceptRefs(`${w}.concepts`, d.concepts);
    sources(`${w}.sources`, d.sources, 2, 6);
  }

  // ── pathways ──
  unique('pathways', c.pathways, (p) => p.id);
  for (const p of c.pathways) {
    const w = `pathway ${p.id}`;
    idOk(w, p.id);
    text(`${w}.title`, p.title, 9);
    if (!PATHWAY_FAMILIES.includes(p.family)) err(w, `family must be one of ${PATHWAY_FAMILIES.join(', ')}`);
    text(`${w}.summary`, p.summary, 30);
    text(`${w}.work`, p.work, 90);
    text(`${w}.entry`, p.entry, 80);
    if (p.growth != null) text(`${w}.growth`, p.growth, 60);
    if (list(`${w}.titles`, p.titles, 2, 8)) p.titles.forEach((t, i) => text(`${w}.titles[${i}]`, t, 8));
    if (list(`${w}.employers`, p.employers, 2, 8)) p.employers.forEach((t, i) => text(`${w}.employers[${i}]`, t, 12));
    if (list(`${w}.draws`, p.draws, 1, 4)) p.draws.forEach((s) => strandOk(`${w}.draws`, s));
    if (list(`${w}.concepts`, p.concepts, 3, 14)) conceptRefs(`${w}.concepts`, p.concepts);
    if (list(`${w}.firstSteps`, p.firstSteps, 2, 4)) p.firstSteps.forEach((t, i) => text(`${w}.firstSteps[${i}]`, t, 35));
    if (p.caveats != null) text(`${w}.caveats`, p.caveats, 60);
    if (p.hawaii != null) text(`${w}.hawaii`, p.hawaii, 60);
    if (list(`${w}.links`, p.links, 1, 6)) links(w, p.links);
    checked(w, p.checked);
  }

  // ── desk scenarios ──
  unique('scenarios', c.scenarios, (s) => s.id);
  for (const s of c.scenarios) {
    const w = `scenario ${s.id}`;
    idOk(w, s.id);
    if (!ASKERS.includes(s.who)) err(w, `who must be one of: ${ASKERS.join(', ')}`);
    text(`${w}.ask`, s.ask, 50);
    text(`${w}.underneath`, s.underneath, 30);
    if (list(`${w}.points`, s.points, 3, 5)) s.points.forEach((p, i) => text(`${w}.points[${i}]`, p, 40));
    text(`${w}.avoid`, s.avoid, 45);
    if (list(`${w}.concepts`, s.concepts, 1, 6)) conceptRefs(`${w}.concepts`, s.concepts);
    pathwayRefs(`${w}.pathways`, s.pathways);
    // Official pages the answer sends the reader to: optional, the same shape as a pathway's links.
    if (s.links != null && list(`${w}.links`, s.links, 1, 3)) links(w, s.links);
    checked(w, s.checked);
  }

  // ── courses ──
  unique('courses', c.courses, (x) => x.code);
  // A course's own text, apart from reading citations: no instructor names, and Lamakū, never Laulima.
  const courseText = (where, s, max, { cite = false } = {}) => {
    text(where, s, max, { cite });
    if (typeof s !== 'string') return;
    if (/laulima/i.test(s)) err(where, 'says Laulima; the learning management system is Lamakū');
    if (!cite) {
      for (const n of instructorNameHits(s, nameHashes)) {
        err(where, `contains "${n}", the name of someone who teaches SLS courses; course pages never say who teaches a course (a name may appear only in a reading citation)`);
      }
    }
  };
  const courseList = (where, v, { min = 1, max, words, cite = false } = {}) => {
    if (v == null) return;
    if (!list(where, v, min, max)) return;
    unique(where, v);
    v.forEach((s, i) => courseText(`${where}[${i}]`, s, words, { cite }));
  };
  // The syllabus fields a course, an offering and a version share. All optional.
  const courseDetail = (w, d) => {
    if (d.designations != null && list(`${w}.designations`, d.designations, 1, DESIGNATIONS.length)) {
      unique(`${w}.designations`, d.designations);
      for (const x of d.designations) if (!DESIGNATIONS.includes(x)) err(`${w}.designations`, `"${x}" is not one of ${DESIGNATIONS.join(', ')}`);
    }
    courseList(`${w}.topics`, d.topics, { max: 14, words: 25 });
    if (d.theories != null && list(`${w}.theories`, d.theories, 1, 10)) {
      unique(`${w}.theories`, d.theories, (t) => t?.name);
      d.theories.forEach((t, i) => {
        courseText(`${w}.theories[${i}].name`, t?.name, 8);
        courseText(`${w}.theories[${i}].gist`, t?.gist, 45);
      });
    }
    courseList(`${w}.readings`, d.readings, { max: 14, words: 60, cite: true });
    courseList(`${w}.resources`, d.resources, { max: 8, words: 40 });
    if (d.assessment != null && list(`${w}.assessment`, d.assessment, 1, 10)) {
      d.assessment.forEach((a, i) => {
        courseText(`${w}.assessment[${i}].task`, a?.task, 25);
        if (!Number.isInteger(a?.weight) || a.weight < 1 || a.weight > 100) err(`${w}.assessment[${i}]`, 'weight must be a whole percentage from 1 to 100');
      });
      const total = d.assessment.reduce((n, a) => n + (Number.isInteger(a?.weight) ? a.weight : 0), 0);
      if (total !== 100) err(`${w}.assessment`, `weights add up to ${total}, not 100`);
    }
  };
  for (const x of c.courses) {
    const w = `course ${x.code}`;
    if (!/^[A-Z]{2,5} \d{3}[A-Z]?$/.test(x.code || '')) err(w, 'code must look like "SLS 302"');
    courseText(`${w}.title`, x.title, 16);
    courseText(`${w}.about`, x.about, 60);
    conceptRefs(`${w}.concepts`, x.concepts);
    if (!/^https:\/\/\S+$/.test(x.sourceUrl || '')) err(w, 'sourceUrl must start with https://');
    if (x.prereq != null) courseText(`${w}.prereq`, x.prereq, 20);
    courseDetail(w, x);
    if (x.faq != null && list(`${w}.faq`, x.faq, 1, 6)) {
      unique(`${w}.faq`, x.faq, (f) => f?.q);
      x.faq.forEach((f, i) => {
        courseText(`${w}.faq[${i}].q`, f?.q, 30);
        courseText(`${w}.faq[${i}].a`, f?.a, 75);
      });
    }
    for (const kind of ['offerings', 'versions']) {
      const v = x[kind];
      if (v == null || !list(`${w}.${kind}`, v, 2, 4)) continue;
      unique(`${w}.${kind}`, v, (o) => o?.label);
      v.forEach((o, i) => {
        const wo = `${w}.${kind}[${i}]`;
        courseText(`${wo}.label`, o?.label, 12);
        if (o?.title != null) courseText(`${wo}.title`, o.title, 20);
        if (o?.summary != null) courseText(`${wo}.summary`, o.summary, 70);
        courseDetail(wo, o ?? {});
      });
    }
  }

  // ── readings ──
  unique('readings', c.readings, (x) => x.id);
  for (const x of c.readings) {
    const w = `reading ${x.id}`;
    idOk(w, x.id);
    text(`${w}.cite`, x.cite, 80, { cite: true });
    if (!Number.isInteger(x.year)) err(w, 'year is required');
    text(`${w}.why`, x.why, 35);
    if (!['start', 'next', 'deep'].includes(x.level)) err(w, 'level must be start, next or deep');
    strandOk(w, x.strand);
    if (x.url != null && !/^https:\/\/\S+$/.test(x.url)) err(w, 'url must start with https://');
  }

  // ── study tracks ──
  // An ordered, themed sequence of concepts. Same house rules as course text: no instructor names, Lamakū not Laulima.
  const tracks = c.tracks ?? [];
  if (!Array.isArray(tracks)) err('tracks', 'tracks.json must be a list');
  else {
    unique('tracks', tracks, (t) => t?.id);
    tracks.forEach((t, i) => {
      const w = `track ${t?.id ?? `#${i}`}`;
      if (!t || typeof t !== 'object' || Array.isArray(t)) return err(w, 'expected an object');
      idOk(w, t.id);
      for (const [k, max] of [['title', TRACK_LIMITS.titleWords], ['description', TRACK_LIMITS.descriptionWords]]) {
        text(`${w}.${k}`, t[k], max);
        if (typeof t[k] !== 'string') continue;
        if (/laulima/i.test(t[k])) err(`${w}.${k}`, 'says Laulima; the learning management system is Lamakū');
        for (const n of instructorNameHits(t[k], nameHashes)) {
          err(`${w}.${k}`, `contains "${n}", the name of someone who teaches SLS courses; never say who teaches a course`);
        }
      }
      if (list(`${w}.concepts`, t.concepts, TRACK_LIMITS.minConcepts, TRACK_LIMITS.maxConcepts)) {
        conceptRefs(`${w}.concepts`, t.concepts);
        const [lo, hi] = TRACK_LIMITS.aimConcepts;
        if (t.concepts.length < lo || t.concepts.length > hi) warn(`${w}.concepts`, `${t.concepts.length} concepts; a focused track has ${lo} to ${hi}`);
        // A prerequisite that is in the same track comes before the concept that builds on it.
        const at = new Map(t.concepts.map((id, n) => [id, n]));
        t.concepts.forEach((id, n) => {
          const x = c.concepts.find((k) => k.id === id);
          for (const pre of x?.prereqs ?? []) {
            if (at.has(pre) && at.get(pre) > n) err(`${w}.concepts`, `"${id}" comes before its prerequisite "${pre}"`);
          }
        });
      }
    });
  }

  // ── films ──
  const films = c.films ?? [];
  if (!Array.isArray(films)) err('films', 'films.json must be a list');
  else {
    unique('films', films, (f) => f?.id);
    films.forEach((f, i) => {
      const w = `film ${f?.id ?? `#${i}`}`;
      if (!f || typeof f !== 'object' || Array.isArray(f)) return err(w, 'expected an object');
      idOk(w, f.id);
      if (!FILM_KINDS.includes(f.kind)) err(w, `kind must be one of ${FILM_KINDS.join(', ')}`);
      else if (typeof f.ref !== 'string' || !f.ref) err(w, 'ref is required (the pathway, concept or course id the film belongs to)');
      else if (!(f.kind === 'pathway' ? pathwayIds : f.kind === 'course' ? courseIds : conceptIds).has(f.ref)) {
        ref(w, `ref "${f.ref}" is not a known ${f.kind}${f.kind === 'course' ? ' (a course id is the slug of its code, e.g. "sls-302")' : ''}`);
      }
      text(`${w}.title`, f.title, 10);
      if (f.look != null) text(`${w}.look`, f.look, 4);
      if (!Number.isInteger(f.seconds) || f.seconds < 5 || f.seconds > 180) err(w, 'seconds must be a whole number of seconds between 5 and 180');
      else if (f.seconds < 30 || f.seconds > 60) warn(w, `${f.seconds} seconds; films run 35 to 50`);
      for (const [k, ext] of [['src', 'mp4'], ['captions', 'vtt'], ['poster', 'jpg']]) {
        const v = f[k];
        if (typeof v !== 'string' || !FILM_PATH(ext).test(v)) {
          err(`${w}.${k}`, `must look like "films/${typeof f.id === 'string' ? f.id : '<id>'}.${ext}"`);
          continue;
        }
        if (typeof f.id === 'string' && v !== `films/${f.id}.${ext}`) warn(`${w}.${k}`, `name the file after the film: films/${f.id}.${ext}`);
        const file = join(mediaRoot, v);
        if (!existsSync(file)) {
          ref(`${w}.${k}`, `file ${v} is not in ${MEDIA_LABEL(mediaRoot)}`);
          continue;
        }
        const problem = filmFileProblem(file, ext);
        if (problem) err(`${w}.${k}`, `${v}: ${problem}`);
        // The artifact page shows these cues from content.json, so the file must give at least one.
        else if (ext === 'vtt' && !parseVtt(readFileSync(file, 'utf8')).length) err(`${w}.${k}`, `${v}: no caption cues could be read from it`);
      }
    });
  }

  return { errors, warnings };
}

/** Study track limits: words in the title and description, concepts allowed, and the range a focused track aims for. */
export const TRACK_LIMITS = { titleWords: 10, descriptionWords: 45, minConcepts: 3, maxConcepts: 20, aimConcepts: [6, 16] };

const FILM_KINDS = ['pathway', 'concept', 'course'];
const FILM_PATH = (ext) => new RegExp(`^films/[a-z0-9][a-z0-9-]*\\.${ext}$`);
const MEDIA_LABEL = (root) => (root.startsWith(ROOT) ? root.slice(ROOT.length + 1) || '.' : root);
/** Size limits for film files, in bytes. */
export const FILM_LIMITS = { mp4: 10 * 1024 * 1024, jpg: 300 * 1024, vtt: 200 * 1024 };

function head(file, n) {
  const fd = openSync(file, 'r');
  try {
    const buf = Buffer.alloc(n);
    const got = readSync(fd, buf, 0, n, 0);
    return buf.subarray(0, got);
  } finally {
    closeSync(fd);
  }
}

/** What is wrong with a film file, or null: size limits and the first bytes of each type. */
export function filmFileProblem(file, ext) {
  const size = statSync(file).size;
  if (size === 0) return 'the file is empty';
  if (size > FILM_LIMITS[ext]) return `${(size / 1024 / 1024).toFixed(2)} MB; the limit is ${(FILM_LIMITS[ext] / 1024 / 1024).toFixed(ext === 'mp4' ? 0 : 2)} MB`;
  const b = head(file, 16);
  if (ext === 'mp4' && b.subarray(4, 8).toString('latin1') !== 'ftyp') return 'not an MP4 file (no ftyp box at the start)';
  if (ext === 'jpg' && !(b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)) return 'not a JPEG image';
  if (ext === 'vtt' && !/^(?:\uFEFF)?WEBVTT(?:[ \t]|\r?\n|$)/.test(b.toString('utf8'))) return 'a WebVTT file must start with WEBVTT';
  return null;
}

const VTT_TIME = String.raw`(?:(\d+):)?(\d{2}):(\d{2})\.(\d{3})`;
const VTT_TIMING = new RegExp(String.raw`^${VTT_TIME}[ \t]+-->[ \t]+${VTT_TIME}(?:[ \t]+(.*))?$`);
const vttSecs = (h, m, s, ms) => (Number(h || 0) * 3600000 + Number(m) * 60000 + Number(s) * 1000 + Number(ms)) / 1000;

/**
 * The cues of a WebVTT file as [start, end, text] or [start, end, text, settings] (seconds; settings is
 * the cue settings text after the timing, e.g. "line:90% align:center"). NOTE, STYLE and REGION blocks,
 * cue identifiers and cues with no text are left out. The artifact page builds its captions from these.
 */
export function parseVtt(text) {
  if (typeof text !== 'string') return [];
  const blocks = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/);
  if (!/^WEBVTT(?:[ \t]|\n|$)/.test(blocks[0] ?? '')) return [];
  const cues = [];
  for (const block of blocks.slice(1)) {
    const lines = block.split('\n');
    const at = lines.findIndex((l) => l.includes('-->'));
    if (at < 0 || at > 1 || /^(NOTE|STYLE|REGION)(?:[ \t]|$)/.test(lines[0])) continue;
    const m = VTT_TIMING.exec(lines[at].trim());
    if (!m) continue;
    const start = vttSecs(m[1], m[2], m[3], m[4]);
    const end = vttSecs(m[5], m[6], m[7], m[8]);
    const words = lines.slice(at + 1).join('\n').trim();
    if (!words || !(end > start)) continue;
    const settings = (m[9] ?? '').trim();
    cues.push(settings ? [start, end, words, settings] : [start, end, words]);
  }
  return cues;
}

/**
 * The films as they go into content.json: only those whose pathway, concept or course is in the bundle and
 * whose files exist, with "?v=<hash of the file>" on each path so a changed file gets a new URL
 * (the host can then cache films for a long time), and the captions' cues as `cues` (see parseVtt): the
 * artifact page shows captions from these, because its host will not serve .vtt files.
 */
export function bundleFilms(films, { pathwayIds, conceptIds, courseIds = new Set(), mediaRoot = MEDIA_DIR }) {
  if (!Array.isArray(films)) return [];
  const version = (p) => {
    const file = join(mediaRoot, p);
    if (!existsSync(file)) return null;
    return `${p}?v=${createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 10)}`;
  };
  const out = [];
  for (const f of films) {
    if (!f || typeof f !== 'object') continue;
    const known = f.kind === 'pathway' ? pathwayIds : f.kind === 'concept' ? conceptIds : f.kind === 'course' ? courseIds : null;
    if (!known || !known.has(f.ref)) continue;
    const ok = [['src', 'mp4'], ['captions', 'vtt'], ['poster', 'jpg']].every(([k, ext]) => typeof f[k] === 'string' && FILM_PATH(ext).test(f[k]));
    if (!ok) continue;
    const src = version(f.src);
    const captions = version(f.captions);
    const poster = version(f.poster);
    if (!src || !captions || !poster) continue;
    const cues = parseVtt(readFileSync(join(mediaRoot, f.captions), 'utf8'));
    out.push(cues.length ? { ...f, src, captions, poster, cues } : { ...f, src, captions, poster });
  }
  return out;
}

/** Summary counts for reporting. */
export function stats(c) {
  const perStrand = {};
  for (const s of STRAND_IDS) {
    const cs = c.concepts.filter((x) => x.strand === s);
    perStrand[s] = {
      concepts: cs.length,
      core: cs.filter((x) => x.tier === 'core').length,
      items: c.items.filter((i) => cs.some((x) => x.id === i.concept)).length,
    };
  }
  return {
    concepts: c.concepts.length,
    items: c.items.length,
    people: c.people.length,
    timeline: c.timeline.length,
    debates: c.debates.length,
    pathways: c.pathways.length,
    scenarios: c.scenarios.length,
    courses: c.courses.length,
    readings: c.readings.length,
    films: (c.films ?? []).length,
    tracks: Array.isArray(c.tracks) ? c.tracks.length : 0,
    perStrand,
  };
}
