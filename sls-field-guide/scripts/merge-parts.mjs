#!/usr/bin/env node
// Merge content/_parts/<strand>.<n>.json into content/concepts/<strand>.json, ordered by the plan.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, STRAND_IDS } from './content-lib.mjs';

const dir = join(ROOT, 'content/_parts');
mkdirSync(join(ROOT, 'content/concepts'), { recursive: true });
for (const strand of STRAND_IDS) {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith(`${strand}.`) && f.endsWith('.json')).sort() : [];
  if (!files.length) { console.log(`${strand}: no parts`); continue; }
  const concepts = [];
  const items = [];
  for (const f of files) {
    const d = JSON.parse(readFileSync(join(dir, f), 'utf8'));
    concepts.push(...(d.concepts || []));
    items.push(...(d.items || []));
  }
  concepts.sort((a, b) => a.order - b.order);
  const rank = new Map(concepts.map((c, i) => [c.id, i]));
  items.sort((a, b) => rank.get(a.concept) - rank.get(b.concept) || a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(join(ROOT, 'content/concepts', `${strand}.json`), JSON.stringify({ concepts, items }, null, 2) + '\n');
  console.log(`${strand}: ${concepts.length} concepts, ${items.length} items from ${files.length} parts`);
}
