// Plain Node side of the test helpers: reads tests/fixtures/content with the same library the
// content scripts use. Kept in .mjs so the TypeScript side needs no Node type definitions.
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadContent, slug, STRAND_IDS } from '../../scripts/content-lib.mjs';

export const FIXTURE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'content');
export const loadFixture = () => loadContent(FIXTURE_DIR);
export { slug, STRAND_IDS };
