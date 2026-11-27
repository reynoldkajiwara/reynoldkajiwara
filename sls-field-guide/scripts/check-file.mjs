#!/usr/bin/env node
// Check one non-concept content file on its own, resolving concept ids against the plan.
//   node scripts/check-file.mjs debates/learning.json
//   node scripts/check-file.mjs timeline.json | people.json | pathways.json | scenarios.json | courses.json | readings.json
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, CONTENT_DIR, validate } from './content-lib.mjs';

const rel = process.argv[2];
if (!rel) { console.error('usage: node scripts/check-file.mjs <file relative to content/>'); process.exit(2); }
const path = join(CONTENT_DIR, rel);
if (!existsSync(path)) { console.error(`No such file: content/${rel}`); process.exit(2); }
let data;
try { data = JSON.parse(readFileSync(path, 'utf8')); } catch (e) { console.error(`ERROR not valid JSON: ${e.message}`); process.exit(1); }
const plan = JSON.parse(readFileSync(join(ROOT, 'content/_plan/taxonomy.json'), 'utf8'));
const conceptIds = new Set(plan.concepts.map((c) => c.id));
const pathwaysFile = join(CONTENT_DIR, 'pathways.json');
const pathwayIds = new Set(existsSync(pathwaysFile) ? JSON.parse(readFileSync(pathwaysFile, 'utf8')).map((p) => p.id) : []);

const empty = { strands: [], conceptFiles: [], concepts: [], items: [], people: [], timeline: [], debates: [], pathways: [], scenarios: [], courses: [], readings: [] };
const kind = rel.startsWith('debates/') ? 'debates' : rel.replace(/\.json$/, '');
if (!(kind in empty)) { console.error(`Do not know how to check ${rel}`); process.exit(2); }
const rows = Array.isArray(data) ? data : data[kind] || [];
const c = { ...empty, [kind]: rows };
const { errors, warnings } = validate(c, { strict: false });
const errs = errors.filter((e) => !e.startsWith('strands'));
const warns = warnings.filter((w) => !/unknown (concept|pathway)|has no entry/.test(w));

for (const r of rows) {
  const id = r.id || r.code;
  for (const cid of r.concepts || []) if (!conceptIds.has(cid)) errs.push(`${kind} ${id}.concepts: "${cid}" is not a concept id in the plan`);
  if (kind !== 'pathways' && pathwayIds.size) for (const pid of r.pathways || []) if (!pathwayIds.has(pid)) errs.push(`${kind} ${id}.pathways: "${pid}" is not a pathway id`);
  if (kind === 'debates') {
    const strand = rel.replace(/^debates\//, '').replace(/\.json$/, '');
    if (r.strand !== strand) errs.push(`debate ${id}: strand "${r.strand}" does not match file ${rel}`);
  }
}
for (const w of warns) console.log(`warn  ${w}`);
for (const e of errs) console.log(`ERROR ${e}`);
console.log(`\n${rel}: ${rows.length} entries, ${errs.length} errors, ${warns.length} warnings`);
process.exit(errs.length ? 1 : 0);
