#!/usr/bin/env node
// Bundle /content into public/content.json, the one file the app loads.
// Fails on validation errors unless --force is passed (useful while content is still being written).
//   node scripts/build-content.mjs                 bundle /content
//   node scripts/build-content.mjs --dir <path>    bundle another content directory (relative to the project root)
//   node scripts/build-content.mjs --fixture       shorthand for --dir tests/fixtures/content
// With no --dir or --fixture, if /content holds fewer than MIN_REAL_CONCEPTS concepts the fixture set is
// bundled instead (with a note), so `npm run dev` works before the real content is written.
// Pass --dir content to bundle /content exactly as it is.
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, CONTENT_DIR, MEDIA_DIR, loadContent, validate, slug, STRAND_IDS, bundleFilms } from './content-lib.mjs';

const FIXTURE_DIR = 'tests/fixtures/content';
const MIN_REAL_CONCEPTS = 20;

const args = process.argv.slice(2);
const force = args.includes('--force');

// Which content directory: /content unless --dir or --fixture says otherwise.
const dirIdx = args.indexOf('--dir');
if (dirIdx >= 0 && (!args[dirIdx + 1] || args[dirIdx + 1].startsWith('--'))) {
  console.error('--dir needs a path, for example --dir tests/fixtures/content');
  process.exit(2);
}
const dirArg = dirIdx >= 0 ? args[dirIdx + 1] : args.includes('--fixture') ? FIXTURE_DIR : null;
let dir = dirArg ? resolve(ROOT, dirArg) : CONTENT_DIR;
if (dirArg && !existsSync(dir)) {
  console.error(`No such content directory: ${relative(ROOT, dir) || '.'}`);
  process.exit(2);
}

let c = loadContent(dir);
if (!dirArg && c.concepts.length < MIN_REAL_CONCEPTS) {
  const fixture = resolve(ROOT, FIXTURE_DIR);
  if (existsSync(fixture)) {
    console.log(
      `NOTE: /content has ${c.concepts.length} concepts (fewer than ${MIN_REAL_CONCEPTS}), so the FIXTURE set in ${FIXTURE_DIR} is being bundled instead.\n` +
      '      This is test data, not the real content. Pass --dir content to bundle /content as it is.',
    );
    dir = fixture;
    c = loadContent(dir);
  }
}
const dirLabel = relative(ROOT, dir) || '.';
const { errors } = validate(c, { strict: true });
if (errors.length && !force) {
  for (const e of errors.slice(0, 40)) console.error(`ERROR ${e}`);
  console.error(`\n${errors.length} content errors. Fix them, or pass --force to bundle anyway.`);
  process.exit(1);
}

const conceptIds = new Set(c.concepts.map((x) => x.id));
const pathwayIds = new Set(c.pathways.map((x) => x.id));
const keepConcepts = (ids) => (ids || []).filter((id) => conceptIds.has(id));

// Concepts: sort by strand order then sequence; drop dangling refs so the app never has to guard.
const strandRank = Object.fromEntries(STRAND_IDS.map((s, i) => [s, i]));
const concepts = c.concepts
  .map((x) => ({
    ...x,
    prereqs: keepConcepts(x.prereqs).filter((id) => id !== x.id),
    related: keepConcepts(x.related).filter((id) => id !== x.id),
    pathways: (x.pathways || []).filter((id) => pathwayIds.has(id)),
  }))
  .sort((a, b) => strandRank[a.strand] - strandRank[b.strand] || a.order - b.order);

const items = c.items.filter((i) => conceptIds.has(i.concept));

// People: merge authored entries with the concepts that name them.
const peopleById = new Map(c.people.map((p) => [p.id, { ...p, concepts: [...(p.concepts || [])] }]));
for (const x of concepts) {
  for (const name of x.people || []) {
    const p = peopleById.get(slug(name));
    if (p && !p.concepts.includes(x.id)) p.concepts.push(x.id);
  }
}
const people = [...peopleById.values()]
  .map((p) => ({ ...p, concepts: keepConcepts(p.concepts) }))
  .sort((a, b) => a.name.split(' ').slice(-1)[0].localeCompare(b.name.split(' ').slice(-1)[0]));

// Pathway back-references: a concept lists a pathway if either side names the other.
const pathways = c.pathways.map((p) => ({ ...p, concepts: keepConcepts(p.concepts) }));
for (const p of pathways) {
  for (const id of p.concepts) {
    const x = concepts.find((k) => k.id === id);
    if (x && !x.pathways.includes(p.id)) x.pathways.push(p.id);
  }
}

const body = {
  strands: c.strands,
  concepts,
  items,
  people,
  timeline: [...c.timeline].map((t) => ({ ...t, concepts: keepConcepts(t.concepts) })).sort((a, b) => a.year - b.year),
  debates: c.debates.map((d) => ({ ...d, concepts: keepConcepts(d.concepts) })),
  pathways,
  scenarios: c.scenarios.map((s) => ({ ...s, concepts: keepConcepts(s.concepts), pathways: (s.pathways || []).filter((id) => pathwayIds.has(id)) })),
  courses: c.courses.map((x) => ({ ...x, concepts: keepConcepts(x.concepts) })),
  readings: c.readings,
  // Films whose pathway, concept or course is here and whose files are in media/films, each path stamped with its file's hash.
  films: bundleFilms(c.films, { pathwayIds, conceptIds, courseIds: new Set(c.courses.map((x) => slug(x.code))), mediaRoot: MEDIA_DIR }),
  // Study tracks in their authored order, each concept once and only concepts that are here.
  tracks: (c.tracks || []).map((t) => ({ ...t, concepts: [...new Set(keepConcepts(t.concepts))] })),
};
const version = createHash('sha1').update(JSON.stringify(body)).digest('hex').slice(0, 10);
const out = { version, builtAt: new Date().toISOString().slice(0, 10), ...body };

mkdirSync(join(ROOT, 'public'), { recursive: true });
writeFileSync(join(ROOT, 'public', 'content.json'), JSON.stringify(out));
const kb = Math.round(Buffer.byteLength(JSON.stringify(out)) / 1024);
console.log(`content.json ${version} from ${dirLabel}: ${concepts.length} concepts, ${items.length} items, ${people.length} people, ${out.debates.length} debates, ${pathways.length} pathways, ${out.tracks.length} study tracks, ${out.films.length} films (${kb} KB)${errors.length ? `, ${errors.length} errors ignored` : ''}`);
