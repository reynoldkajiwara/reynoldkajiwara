// Prints each scene's start and length for a concept: node scripts/timeline.mjs [id]
import {build} from 'esbuild';
import {writeFileSync, rmSync} from 'node:fs';
const id = process.argv[2] ?? 'noticing-hypothesis';
const camel = id.replace(/-(\w)/g, (_, c) => c.toUpperCase());
const entry = `import {sceneTimeline, totalDuration} from '../src/ConceptVideo';
import * as c from '../src/concepts/${id}';
const p = (c as any)['${camel}'];
for (const r of sceneTimeline(p)) console.log(r.name.padEnd(9), 'from', (r.from/30).toFixed(1)+'s', 'len', (r.duration/30).toFixed(1)+'s', '(frames', r.from+'-'+(r.from+r.duration-1)+')');
console.log('total', (totalDuration(p)/30).toFixed(1)+'s');`;
writeFileSync('scripts/.tl.ts', entry);
await build({entryPoints: ['scripts/.tl.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'scripts/.tl.mjs', loader: {'.css': 'empty'}, external: ['remotion'], logLevel: 'error',
  plugins: [{name: 'nofonts', setup(b) { b.onResolve({filter: /\/fonts$/}, () => ({path: 'fonts', namespace: 'stub'})); b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: ''})); }}]});
await import('./.tl.mjs');
rmSync('scripts/.tl.ts'); rmSync('scripts/.tl.mjs');
