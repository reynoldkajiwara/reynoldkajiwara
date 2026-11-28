# Aʻo Field Guide

A personal field guide and study app for Second Language Studies (SLS). In Hawaiian, aʻo means both
to learn and to teach. The app lays out the field as nine strands of concepts, teaches one concept at a
time in a short lesson, and brings each idea back for review on a spaced schedule. Around that sit
debates, a timeline, people, career pathways, an advising desk for practice answers, and a notebook.

It is built with Preact, signals, TypeScript and Vite. It runs as a plain static site and as a
claude.ai artifact from the same build. Progress is kept in the browser, and in the Claude account
when the app runs as an artifact.

## Run it

    npm install
    npm run dev        # builds the content bundle, then starts Vite

If `/content` does not yet hold enough concepts, the dev and build commands use the small fixture
set in `tests/fixtures/content`. To force the fixture set: `node scripts/build-content.mjs --fixture`.

## Test it

    npm run typecheck  # TypeScript, no output means no errors
    npm test           # unit tests (Vitest) for the logic in src/lib
    npm run validate   # checks every content file against the rules
    npm run contrast   # checks every color pair in tokens.css, light and dark
    npm run e2e        # route smoke test in a real browser, against dist/
    npm run e2e:mutations  # breaks content.json in a dozen ways and checks the app still stands

`npm run e2e` builds nothing, so run `npm run build` first. It needs Playwright with Chromium
(`npm i -D playwright && npx playwright install chromium` if it is not already on the machine).
It opens every route at phone and desktop size, in light and dark, and prints a pass or fail table.
It checks for console errors, exactly one h1, no sideways scroll, nothing hidden under the tab bar,
and a not-found state for unknown ids. Options: `--only today,field`, `--shots <folder>`, `--verbose`.

## Malformed content

The build scripts refuse bad content, but the app does not rely on that. Three layers keep one bad
record from breaking the whole guide:

1. **Cleaned at load.** `sanitizeContent()` in `src/lib/sanitize.ts` reads `content.json` before
   anything is indexed. A record that lacks what its page cannot do without (an id, the text of its
   heading, a known strand, a question shape the player knows) is left out. A record with only a
   broken list or optional field is kept, with that field fixed. Links to records that are gone are
   removed. What was left out is listed once in the browser console as a warning. If no strands or
   no concepts survive, the app shows its usual "did not load" page with "Try again".
2. **A safety net per page.** If a page still fails while drawing, that page alone is replaced by
   "This page hit a problem", with "Try again" and "Go to Today". Navigation, the close button in
   focus mode, and everything saved are untouched, and the next page starts fresh.
3. **A safety net per question.** A question the player cannot show becomes "This question could not
   be shown" with Continue. It counts as skipped, never as a wrong answer, and a practice session
   passes over questions that no longer exist.

`npm run e2e:mutations` proves all three against a built `dist/`. It uses a test-only switch,
`window.__AO_TEST_THROW__`, described in `src/app.tsx`, which nothing sets in normal use.

## Build it

    npm run build

This writes four files to `dist/`:

- `index.html`: a complete page, for any static host or `npm run preview`.
- `page.html`: the same app as a fragment, for the claude.ai artifact host.
- `app.js` and `content.json`: loaded by both pages from the same folder.

## Publish it

- As a static site: upload the whole `dist/` folder to any static host.
- As a claude.ai artifact: publish `dist/page.html` with `app.js` and `content.json` beside it.

The artifact host has firm rules (no dialogs, one-word hash routes, color tokens only, and so on).
They are listed in `docs/hosting-contract.md`. Read it before changing the shell, routing or styles.

## Where things live

- `content/`: everything the app teaches, as JSON. `scripts/build-content.mjs` merges it into
  `public/content.json`.
- `src/lib/`: content index, router, store, scheduling, sessions, and `platform.ts`, the only file
  that touches `window.claude`. `contract.ts` lists the routes and the module interfaces.
- `src/ui/`: shared components. `src/ui/README.md` describes each one.
- `src/screens/<area>/`: the seven screen areas (today, field, learn, practice, lenses, pathways,
  notebook). Each has one stylesheet in `src/styles/<area>.css` with its own class prefix.
- `src/styles/tokens.css`: every color, size and space. No other file names a color.
- `docs/`: `design.md` (why and how), `screens.md` (what each screen does), `content-guide.md`
  (voice and quality), `hosting-contract.md` (host rules).
- `tests/`: unit tests, the fixture content, and `e2e/smoke.cjs`.

## Add content

1. Read `docs/content-guide.md`. It covers the reader, the voice and what counts as good.
2. Add or edit JSON under `content/`. Concepts live in `content/concepts/`, one file per strand, with
   the practice questions for those concepts in the same file. Debates live in `content/debates/`, also one file
   per strand. Strands, people, pathways, desk questions, courses, readings and the timeline are single
   JSON files. `tests/fixtures/content` is a small working example of every file, and the shapes are in
   `src/lib/types.ts`.
3. Run `npm run validate` and fix what it reports. It checks ids, links between entries, required
   fields, length limits and house style (no em dashes, correct Hawaiian spelling).
4. Run `npm run dev` and read the new entry in the app: the concept page, its lesson and its drill.

Ids are lowercase words joined by hyphens, because a route is a single hash word such as
`#c-noticing-hypothesis`. Do not rename an id once learners have progress saved against it.
