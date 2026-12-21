# Aʻo Field Guide

A personal field guide and study app for Second Language Studies (SLS). In Hawaiian, aʻo means both
to learn and to teach. The app lays out the field as nine strands of concepts, teaches one concept at a
time in a short lesson, and brings each idea back for review on a spaced schedule. Twelve study tracks
set concepts in order by theme (assessment, pronunciation, the bilingual mind and more). Around that sit
debates, a timeline, people, career pathways, an advising desk for practice answers, and a notebook.

It is an advisor's study tool, not a way to reach the department. The Welcome screen and the advising desk say so, send
students with a question about their own plan to the department's advising page, and say that nothing typed here is sent
to the department. Where the guide meets policy it links to the official pages (`src/lib/official.ts`) instead of stating it.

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
    npm run e2e:pwa    # the Home Screen app: manifest, icons, service worker, offline reloads, update toast

`npm run e2e` builds nothing, so run `npm run build` first. It needs Playwright with Chromium
(`npm i -D playwright && npx playwright install chromium` if it is not already on the machine).
It opens every route at phone and desktop size, in light and dark, and at the folding-phone sizes
(466x678 closed, 626x890 and 890x626 open) in light, and prints a pass or fail table.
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

This writes these files to `dist/`:

- `index.html`: a complete page, for any static host or `npm run preview`.
- `page.html`: the same app as a fragment, for the claude.ai artifact host.
- `app.js` and `content.json`: loaded by both pages from the same folder.
- `manifest.webmanifest`, `sw.js` and `icons/`: the Home Screen app, used by `index.html` only.
- `films/`: the explainer films named in `content/films.json`, copied from `media/films/` (used by both pages).

## Publish it

- As a static site: upload the whole `dist/` folder to any static host.
- As a claude.ai artifact: publish `dist/page.html` with `app.js` and `content.json` beside it, and
  each `films/<id>.mp4` and `films/<id>.jpg` at those same relative paths. The `.vtt` and `.srt` files
  are not needed (the host will not serve `.vtt`): the player draws its captions from the cues the build
  puts in `content.json` (on both pages, and in its own full-screen mode), and never asks for a captions file. It asks for the bare paths, without
  the `?v=` stamp. A film whose files are left out or blocked shows "This film did not load."; the rest
  of the page is unaffected.

The artifact host has firm rules (no dialogs, one-word hash routes, color tokens only, and so on).
They are listed in `docs/hosting-contract.md`. Read it before changing the shell, routing or styles.

## On an iPhone

The plain site (`dist/index.html`) is also a Home Screen app that works offline. The artifact page
never is: `page.html` carries no manifest and registers no service worker.

- **Deploy to Vercel.** Import the repository and set the project's Root Directory to
  `sls-field-guide`. `vercel.json` there sets the build (`npm run build`), the output folder (`dist`)
  and the cache headers: `index.html` and `sw.js` are always revalidated, `app.js`, `app.css` and
  `content.json` for at most five minutes, and `films/*` for a year (each film URL carries a hash of its
  file, so a changed film gets a new URL). Vercel answers Range requests for static files, which iOS
  Safari needs to play video. The service worker never caches films and leaves their requests alone.
- **Add it to the Home Screen.** Open the site in Safari, tap Share, then Add to Home Screen. Today
  shows that hint once in a Safari tab until it is dismissed, and never inside the installed app.
- **Where progress lives.** On the iPhone, in that app's own storage, and nowhere else: the Home
  Screen app and a Safari tab do not share it. After the first finished lesson the app asks the
  browser to keep that storage. Use Preferences > Your data > Save a backup file now and then; that
  file is what survives removing the app or changing phones, and "Restore from a backup" merges it back.
- **How updates arrive.** Each build stamps a new cache name into `sw.js` (content version plus a hash
  of the code). The app checks for it on opening and when it comes back to the front, downloads it in
  the background and shows "A new version is ready". Reload switches to it; otherwise it is used the
  next time the app starts. Once loaded, the app opens offline.

On the folding iPhone the layout goes by width only: closed it is the phone layout, open (about
600 to 900 points, either way up) the screens use two columns with a wide gap down the middle. If
the browser ever reports two viewport segments, that gap is laid over the fold.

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
   per strand. Strands, people, pathways, desk questions, courses, readings, study tracks (`tracks.json`) and the
   timeline are single JSON files. Desk questions and pathways can carry official `links` and a `checked` date (see the content guide). `tests/fixtures/content` is a small working example of every file, and the shapes are in
   `src/lib/types.ts`.
3. Run `npm run validate` and fix what it reports. It checks ids, links between entries, required
   fields, length limits and house style (no em dashes, correct Hawaiian spelling).
4. Run `npm run dev` and read the new entry in the app: the concept page, its lesson and its drill.

## Add a film

Short vertical explainer films can sit on a pathway page, a course page (and on a concept page). A page
reads complete without its film, and a pathway, course or concept without one shows nothing. For each film:

1. Put three files in `media/films/`, named after the film's id (use the pathway's id, for example
   `teach-abroad-programs`): `<id>.mp4` (1080 x 1920, H.264 + AAC, 35 to 50 seconds, under 8 MB; the
   build refuses over 10 MB), `<id>.vtt` (WebVTT captions, starting `WEBVTT`, with at least one cue; the
   the build copies its cues into `content.json`, which the player draws its captions from; the plain site
   keeps the file only as a fallback) and `<id>.jpg` (the poster,
   1080 x 1920, under 200 KB; the build refuses over 300 KB). An `<id>.srt` may sit beside them; it is
   copied too but not used by the player.
2. Add an entry to `content/films.json` (it starts as `[]`):

       { "id": "teach-abroad-programs", "kind": "pathway", "ref": "teach-abroad-programs",
         "title": "Teaching abroad, in brief", "seconds": 45, "look": "explainer short",
         "src": "films/teach-abroad-programs.mp4", "captions": "films/teach-abroad-programs.vtt",
         "poster": "films/teach-abroad-programs.jpg" }

   `kind` is `pathway`, `concept` or `course`, and `ref` is that pathway's or concept's id, or the
   course's id: the slug of its code, as in its route (`SLS 302` is `sls-302`; a course film's own id is
   `course-sls-302`). `seconds` is the real running time, `title` follows the house style (no em dashes,
   correct Hawaiian spelling).
3. Run `npm run validate`, then `npm run build`. A pathway film appears near the top of `#path-<ref>`, in
   "Watch first" on `#pathways`, as a marker on its pathway row, and on Today when that pathway is the
   day's stretch. A course film appears near the top of `#course-<ref>` and as a marker on its row in
   `#courses`.

Film-maker's notes are in `media/films/README.md`. The test clip in `tests/fixtures/films/` is test data:
never copy it into `media/films/`.

Ids are lowercase words joined by hyphens, because a route is a single hash word such as
`#c-noticing-hypothesis`. Do not rename an id once learners have progress saved against it.
