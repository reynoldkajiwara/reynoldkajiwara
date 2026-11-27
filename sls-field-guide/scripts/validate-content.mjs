#!/usr/bin/env node
// Validate /content.
//   node scripts/validate-content.mjs            full set, cross-references must resolve
//   node scripts/validate-content.mjs --loose    full set, unresolved cross-file references are warnings
//   node scripts/validate-content.mjs --only concepts/learning.json
//        check one file's own rules (references into other files become warnings)
import { loadContent, validate, stats } from './content-lib.mjs';

const args = process.argv.slice(2);
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1] : null;
const loose = args.includes('--loose') || Boolean(only);
const quiet = args.includes('--quiet');

const c = loadContent();
let { errors, warnings } = validate(c, { strict: !loose });

if (only) {
  // Keep only messages about things defined in that file.
  const file = c.conceptFiles.find((f) => f.file === only);
  if (only.startsWith('concepts/')) {
    if (!file) {
      console.error(`No such file: content/${only}`);
      process.exit(2);
    }
    const ids = new Set((file.data.concepts || []).map((x) => x.id));
    const itemIds = new Set((file.data.items || []).map((x) => x.id));
    const mine = (m) => {
      const mm = m.match(/^(concept|item) (\S+?)[.:\[ ]/);
      if (mm) return mm[1] === 'concept' ? ids.has(mm[2]) : itemIds.has(mm[2]);
      return m.startsWith(only);
    };
    errors = errors.filter(mine);
    warnings = warnings.filter(mine);
    console.log(`${only}: ${ids.size} concepts, ${itemIds.size} items`);
  } else {
    const kind = { 'people.json': 'person', 'timeline.json': 'timeline', 'pathways.json': 'pathway', 'scenarios.json': 'scenario', 'courses.json': 'course', 'readings.json': 'reading', 'strands.json': 'strand' }[only] || (only.startsWith('debates/') ? 'debate' : null);
    if (kind) {
      const mine = (m) => m.startsWith(`${kind} `) || m.startsWith(`${kind}s`) || m.startsWith('people:');
      errors = errors.filter(mine);
      warnings = warnings.filter(mine);
    }
  }
}

if (!quiet) for (const w of warnings) console.log(`warn  ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
if (!only) console.log(JSON.stringify(stats(c), null, 2));
console.log(`\n${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
