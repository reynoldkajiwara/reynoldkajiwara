#!/usr/bin/env node
// Bundle /content into public/content.json, the one file the app loads.
// Fails on validation errors unless --force is passed (useful while content is still being written).
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { ROOT, loadContent, validate, slug, STRAND_IDS } from './content-lib.mjs';

const force = process.argv.includes('--force');
const c = loadContent();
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
};
const version = createHash('sha1').update(JSON.stringify(body)).digest('hex').slice(0, 10);
const out = { version, builtAt: new Date().toISOString().slice(0, 10), ...body };

mkdirSync(join(ROOT, 'public'), { recursive: true });
writeFileSync(join(ROOT, 'public', 'content.json'), JSON.stringify(out));
const kb = Math.round(Buffer.byteLength(JSON.stringify(out)) / 1024);
console.log(`content.json ${version}: ${concepts.length} concepts, ${items.length} items, ${people.length} people, ${out.debates.length} debates, ${pathways.length} pathways (${kb} KB)${errors.length ? `, ${errors.length} errors ignored` : ''}`);
