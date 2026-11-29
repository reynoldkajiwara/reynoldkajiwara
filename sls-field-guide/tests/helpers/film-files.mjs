// Plain Node side of the film tests: the fixture clip, and a scratch media folder to put bad files in.
// Kept in .mjs so the TypeScript side needs no Node type definitions.
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The folder that holds tests/fixtures/films: paths like "films/teach-abroad-programs.mp4" resolve against it. */
export const FIXTURE_MEDIA = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');

/** A fresh media folder with an empty films/ inside. */
export function scratchMedia() {
  const root = mkdtempSync(join(tmpdir(), 'ao-films-'));
  mkdirSync(join(root, 'films'));
  return root;
}

export const removeMedia = (root) => rmSync(root, { recursive: true, force: true });

/** Copy the fixture clip, captions and poster in under their own names. */
export function putGoodFilm(root) {
  for (const ext of ['mp4', 'vtt', 'jpg']) {
    copyFileSync(join(FIXTURE_MEDIA, 'films', `teach-abroad-programs.${ext}`), join(root, 'films', `teach-abroad-programs.${ext}`));
  }
}

/**
 * Write a file into films/. `spec` is text, or { size, head } for a file of that many bytes starting
 * with the given bytes (a list of numbers) or text.
 */
export function putFile(root, name, spec) {
  let data;
  if (typeof spec === 'string') data = spec;
  else {
    data = Buffer.alloc(spec.size ?? 0);
    if (typeof spec.head === 'string') data.write(spec.head, spec.at ?? 0, 'latin1');
    else if (Array.isArray(spec.head)) spec.head.forEach((b, i) => { data[(spec.at ?? 0) + i] = b; });
  }
  writeFileSync(join(root, 'films', name), data);
}
