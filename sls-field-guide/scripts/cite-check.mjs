#!/usr/bin/env node
// Look up every citation in a content file against Crossref and Open Library, to help a fact-checker.
// It only prints candidates; a person (or agent) decides whether the citation is right.
//   node scripts/cite-check.mjs content/_parts/learning.1.json [--from 0] [--to 20]
import { readFileSync } from 'node:fs';

const file = process.argv[2];
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) : d; };
const data = JSON.parse(readFileSync(file, 'utf8'));
const holders = Array.isArray(data) ? data : [...(data.concepts || []), ...(data.debates || [])];
const rows = [];
for (const h of holders) {
  if (h.sources) for (const s of h.sources) rows.push({ where: h.id, cite: s.cite, kind: s.kind });
  else if (h.cite) rows.push({ where: h.id, cite: h.cite, kind: 'book' });
}
const from = arg('--from', 0);
const to = Math.min(rows.length, arg('--to', rows.length));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'content-citation-check/1.0' }, signal: AbortSignal.timeout(20000) });
      if (r.ok) return await r.json();
    } catch { /* retry */ }
    await sleep(800 * (i + 1));
  }
  return null;
};
console.log(`${rows.length} citations in ${file}; checking ${from}..${to - 1}\n`);
for (let i = from; i < to; i++) {
  const { where, cite, kind } = rows[i];
  console.log(`[${i}] ${where} (${kind})\n    CITED: ${cite}`);
  const cr = await get(`https://api.crossref.org/works?rows=2&select=title,author,issued,container-title,volume,issue,page,DOI,type,publisher&query.bibliographic=${encodeURIComponent(cite)}`);
  for (const it of cr?.message?.items || []) {
    const au = (it.author || []).map((a) => `${a.family || a.name}${a.given ? ', ' + a.given : ''}`).join('; ');
    const yr = it.issued?.['date-parts']?.[0]?.[0] ?? '?';
    console.log(`    crossref: ${au} (${yr}). ${(it.title || [''])[0]}. ${(it['container-title'] || [''])[0]} ${it.volume || ''}${it.issue ? '(' + it.issue + ')' : ''}${it.page ? ', ' + it.page : ''}. ${it.publisher || ''} [${it.type}] doi:${it.DOI}`);
  }
  if (kind === 'book' || kind === 'chapter') {
    const ol = await get(`https://openlibrary.org/search.json?limit=2&fields=title,author_name,first_publish_year,publisher&q=${encodeURIComponent(cite.replace(/\(\d{4}[a-z]?\)\.?/, ' ').slice(0, 140))}`);
    for (const d of ol?.docs || []) console.log(`    openlibrary: ${(d.author_name || []).join('; ')} (first ${d.first_publish_year}). ${d.title}. ${(d.publisher || []).slice(0, 2).join(' / ')}`);
  }
  console.log('');
  await sleep(250);
}
