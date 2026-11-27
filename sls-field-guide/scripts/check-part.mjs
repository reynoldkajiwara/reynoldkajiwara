#!/usr/bin/env node
// Check one draft part file (content/_parts/<strand>.<n>.json) in isolation, against the plan.
//   node scripts/check-part.mjs content/_parts/learning.1.json
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ROOT, validate } from './content-lib.mjs';

const file = process.argv[2];
if (!file) { console.error('usage: node scripts/check-part.mjs content/_parts/<strand>.<n>.json'); process.exit(2); }
const m = basename(file).match(/^([a-z]+)\.(\d)\.json$/);
if (!m) { console.error('file must be named <strand>.<part>.json'); process.exit(2); }
const [, strand, partStr] = m;
const part = Number(partStr);
const plan = JSON.parse(readFileSync(join(ROOT, 'content/_plan/taxonomy.json'), 'utf8'));
const planned = plan.concepts.filter((c) => c.strand === strand && c.part === part);
const allIds = new Set(plan.concepts.map((c) => c.id));

let data;
try { data = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { console.error(`ERROR not valid JSON: ${e.message}`); process.exit(1); }
const concepts = data.concepts || [];
const items = data.items || [];

const c = {
  strands: [], people: [], timeline: [], debates: [], pathways: [], scenarios: [], courses: [], readings: [],
  conceptFiles: [{ file: `concepts/${strand}.json`, data: { concepts, items } }],
  concepts, items,
};
const { errors, warnings } = validate(c, { strict: false });
const errs = errors.filter((e) => !e.startsWith('strands'));
const warns = warnings.filter((w) => !/unknown (concept|pathway)/.test(w) && !w.startsWith('strands'));

const got = new Map(concepts.map((x) => [x.id, x]));
for (const p of planned) {
  const x = got.get(p.id);
  if (!x) { errs.push(`plan: concept "${p.id}" is assigned to this part but missing`); continue; }
  if (x.order !== p.order) errs.push(`concept ${p.id}: order must be ${p.order} (from the plan)`);
  if (x.tier !== p.tier) errs.push(`concept ${p.id}: tier must be "${p.tier}" (from the plan)`);
  if (x.strand !== strand) errs.push(`concept ${p.id}: strand must be "${strand}"`);
  if (x.pathways) errs.push(`concept ${p.id}: leave "pathways" out; it is filled in later`);
}
for (const x of concepts) {
  if (!planned.some((p) => p.id === x.id)) errs.push(`concept ${x.id}: not assigned to this part; use the ids in the plan exactly`);
  for (const key of ['prereqs', 'related']) {
    for (const id of x[key] || []) if (!allIds.has(id)) errs.push(`concept ${x.id}.${key}: "${id}" is not a concept id in the plan`);
  }
  if (!(x.related || []).length) warns.push(`concept ${x.id}: add 2 to 4 related concepts (any strand)`);
}
for (const x of concepts) {
  const n = items.filter((i) => i.concept === x.id).length;
  if (n < 4) warns.push(`concept ${x.id}: ${n} items; aim for 4 or 5`);
}

for (const w of warns) console.log(`warn  ${w}`);
for (const e of errs) console.log(`ERROR ${e}`);
console.log(`\n${basename(file)}: ${concepts.length}/${planned.length} concepts, ${items.length} items, ${errs.length} errors, ${warns.length} warnings`);
process.exit(errs.length ? 1 : 0);
