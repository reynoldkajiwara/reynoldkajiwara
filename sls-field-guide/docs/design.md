# Aʻo: design

*Aʻo* is a personal field guide and study app for Second Language Studies (SLS). In Hawaiian,
*aʻo* is both "to learn" and "to teach", which is the whole subject of the field.
(The name is a working title. It lives in one constant, `APP_NAME` in `src/lib/brand.ts`.)

## Who it is for and why

One person: the undergraduate academic advisor and coordinator, and job officer, of the
Department of Second Language Studies at the University of Hawaiʻi at Mānoa. He works beside the
field every day. He wants to really know it, and to know what people can do with it.

Success is when he can, from memory and in his own words:

1. explain any core idea of the field to a student in two sentences;
2. say what a course is really about and where it leads;
3. connect an interest ("I like Korean and I like tech") to real work and name the first steps;
4. follow a research talk and place it on the map of the field;
5. hold a view on the field's live debates and know the evidence on each side.

### Goals

- Cover the whole field in nine strands, at two depths (core, extended), accurately and plainly.
- Make knowledge stick: retrieval practice, spacing, interleaving, explaining in your own words.
- Make it useful at work the same day: every idea comes with how to say it to a student and where it shows up in careers.
- Fit real life: a useful session in five minutes on a phone, no setup, nothing to maintain.

### Not goals

- Not a language-learning app. It teaches *about* language learning.
- Not a degree audit or a source of program policy. Requirements live in the handbook and catalog.
- Not social. One learner, private progress.

### Would make it a failure

- Wrong facts, invented citations, or false local connections. Accuracy outranks coverage.
- Guilt mechanics: broken streaks, red badges, nagging.
- A reference site nobody practises with. The practice loop is the product.
- Looking like the earlier SLS Wheel Game. This shares nothing with it: no assets, questions, palette or type.

## How learning works here

The loop is deliberately simple.

**Learn** a concept (3 to 4 minutes):
1. *First guess.* One question before reading, with no penalty. Trying first makes the explanation land.
2. *Read.* Gist, then the fuller explanation, then one concrete example.
3. *Say it.* How you would put it to a student.
4. *Check.* Two questions, marked. These start the concept's review schedule.
5. *Teach it back* (optional). Explain it in your own words, typed or dictated, then compare with what a
   complete answer contains. With Claude available, get specific feedback.

**Review** what you have learned (the daily session): due questions, interleaved across strands, no two in a
row from the same concept, sized to the minutes you chose. Before each answer is revealed, an optional
"how sure are you?" tap. Being sure and wrong is the most useful thing the app can show you.

**Stretch** once a day with something that is not a drill: a debate to take a side on, a question someone
might bring to your desk, or a career pathway.

Scheduling is a small spaced-repetition model (see `src/lib/srs.ts`): each card has a stability in days;
a right answer grows it (more when the answer came late and was still right), a miss shrinks it and brings
the card back within the session. Concepts move through four states from their cards:
*new*, *learning*, *familiar*, *solid*.

Nothing is locked. Prerequisites are suggestions; any concept can be opened and practised at any time.

## What is in it

Five places, plus search everywhere.

| Place | What it holds |
| --- | --- |
| **Today** | The plan: review what is due, learn the next concept, one stretch. The week at a glance. |
| **Field** | The map of nine strands and every concept. Also the study tracks, the timeline, the people, the debates, the glossary. |
| **Practice** | The daily review, drills by strand, weak spots, mixed quiz, teach-backs. |
| **Pathways** | What people do with SLS: career pathways, the advising desk (questions people ask, with strong answers), and courses mapped to concepts. |
| **Notebook** | Your notes, field notes from talks and readings (tagged to concepts), starred concepts, your debate positions, the reading shelf, your progress, and backup. |

## Platform

The app is a static site: one HTML page, one script, one stylesheet, one `content.json`. No server, no
accounts, no keys. It runs in two places from the same build:

- **As a claude.ai artifact.** The host can lend the page extra abilities. Each is optional and the page
  works without any of them:
  - `db` + `user`: progress saved to a private per-person store, so it follows him across devices.
  - `sample`: ask Claude (tutor chat on a concept, feedback on a teach-back or desk answer, a fresh question, concept suggestions for a note).
  - `tts`: listen to an entry. `dictation`: speak a teach-back. `downloads`: save a backup file.
- **As a plain site** (any static host, or `npm run preview`): progress in the browser's local storage,
  backup by file, AI features hidden.

State is local-first. Local storage is always written; when the private store is available it is merged in
on load and written after changes (debounced, one write at a time per document, only documents that
changed). Merging is per record by timestamp, so two devices never clobber each other.

Hosting constraints that shape the code (from the artifact page contract):
- Routes are a single hash word: letters, digits, hyphens. No `#/a/b`, no query strings.
  Reserved words to avoid: `settings`, `sidebar`, `customize`, `upgrade`, `downloads`, `comment-*`.
- `alert`, `confirm`, `prompt` do nothing. Confirmations are built into the page.
- `<a download>`, `window.print`, `mailto:` links are unreliable. Links to other sites open in a new tab.
- External scripts and fonts only from an allowlist; fonts come from Google Fonts, with real fallback stacks.
- Local storage can throw. Every access is wrapped; the app renders without it.
- The page must work at 400px wide with a 16px side gutter and never scroll sideways.
- Both light and dark themes, driven by tokens, honoring `data-theme` on the root and `prefers-color-scheme`.

## Architecture

```
content/                 authored JSON (see docs/content-guide.md)
scripts/                 validate-content, build-content (-> public/content.json), build-pages (-> dist/)
src/
  main.tsx               boot: load content, init store, start router, render <App/>
  app.tsx                shell: navigation, route outlet, search, toasts
  lib/                   logic, no JSX. contract.ts is the API; types.ts the data shapes
  ui/                    shared components and icons
  styles/                tokens.css, base.css, and one css file per ui area
  screens/<area>/        one folder per area; each exports its route components
tests/                   vitest unit tests for lib; e2e smoke with Playwright
```

Preact with signals, TypeScript, Vite. No other runtime dependencies. Plain CSS with custom properties
(no CSS framework, no CSS-in-JS). One stylesheet per area, class names prefixed by area
(`.today-`, `.field-`, `.sess-`), so parallel work does not collide.

`src/lib/contract.ts` defines every function the interface may call. Screens depend on `lib` and `ui`
only, never on each other. Navigation between screens goes through `href()` and `go()`.

### Screen ownership

| Folder | Routes | Exports from `index.tsx` |
| --- | --- | --- |
| `screens/today` | `today`, `welcome`, `prefs`, `about` | `Today`, `Welcome`, `Prefs`, `About` |
| `screens/field` | `field`, `strand-*`, `c-*`, `glossary`, `tracks`, `track-*` | `Field`, `StrandPage`, `ConceptPage`, `Glossary`, `Tracks`, `TrackPage` |
| `screens/learn` | `learn-*`, `teach-*` | `Lesson`, `TeachBack` |
| `screens/practice` | `practice`, `drill-*`, `session` | `PracticeHub`, `Drill`, `SessionRunner` |
| `screens/lenses` | `debates`, `debate-*`, `timeline`, `people`, `person-*` | `Debates`, `DebatePage`, `Timeline`, `People`, `PersonPage` |
| `screens/pathways` | `pathways`, `path-*`, `desk`, `ask-*`, `courses`, `course-*` | `Pathways`, `PathwayPage`, `Desk`, `AskPage`, `Courses`, `CoursePage` |
| `screens/notebook` | `notebook`, `notes`, `library`, `progress` | `Notebook`, `Notes`, `Library`, `Progress` |

Shared pieces every screen uses live in `src/ui` (see `src/ui/README.md` once the shell is built):
the item player that renders and marks all six question types, the confidence check, strand marks,
mastery marks, the Ask Claude panel and feedback card, the page header, lists, chips, buttons, sheets, toasts.

## Look and feel

The subject's own world is the dictionary and the linguist's field notebook: headwords, numbered senses,
pronunciation lines, interlinear glosses, thumb-index tabs cut into the page edge, marginal notes,
a highlighter drawn across the phrase that matters.

- **Type.** Gentium Book Plus for headwords and reading text (SIL's typeface, the one linguists use,
  complete for IPA and Pacific-language diacritics). Atkinson Hyperlegible Next for interface text
  (built for legibility). Atkinson Hyperlegible Mono for labels, counts and codes.
- **Color.** Cool paper and blue-black ink, a single strong accent in Mānoa green (#008751, the owner's rule:
  Mānoa green wherever color applies), and a warm ʻilima-gold highlighter used sparingly for the one thing to
  notice. Nine strand hues for the map, each checked for contrast in both themes. No cream-and-terracotta,
  no purple gradients. The strand, status (right, wrong, caution, the red myth boxes) and film colors are
  their own and do not follow the accent.
- **Accent shades.** All derived from #008751 (hue about 156 degrees) and set in `src/styles/tokens.css`;
  `npm run contrast` checks every pair.

  | Token | Light | Dark | What it is for |
  | --- | --- | --- | --- |
  | `--accent` | #008751 | #5CD6A5 | Fills: primary button, selected marks |
  | `--accent-hover` | #006B40 | #7CDEB7 | The fill on hover and press |
  | `--accent-ink` | #006B40 | #70DBB0 | Accent as text or icon on a surface |
  | `--accent-wash` | #DDF4EA | #18392C | Tint behind selected things |
  | `--on-accent` | #FFFFFF | #0B1424 | Text on an accent fill |
  | `--focus` | #008751 | #70DBB0 | Focus ring |
  | `--mastery-familiar` | #008751 | #5CD6A5 | The "familiar" mastery mark |

  Ratios (WCAG 2): white on #008751 is 4.58:1, so the primary button keeps the true Mānoa green and passes
  AA for normal text; white on the hover shade is 6.61:1. `--accent-ink` is at least 5.36:1 on every light
  surface (5.73:1 on the wash) and at least 8.34:1 on every dark one. The light accent as a mark is 3.72:1
  to 4.58:1 on the surfaces (3:1 needed), and the dark accent is at least 8.64:1. #008751 itself is only
  3.72:1 on the sunken surface, which is why text uses `--accent-ink` and never `--accent`.
- **Icons.** `scripts/make-icons.mjs` draws the Home Screen icons on the light `--accent`, so they are
  Mānoa green too. The browser `theme-color` and the manifest's `theme_color` are the page paper, not the
  accent, and stay as they are.
- **Signature details.** Thumb-index tabs for the nine strands. Concept pages set like dictionary entries.
  The highlighter mark on gists. Examples set as quoted field-note blocks.
- **Motion.** Quiet. One considered moment: the answer reveal. Everything honors reduced motion and the
  in-app calm setting.
- **Feel.** One obvious next action per screen. Progress inside a session always visible. Nothing blinks,
  nags or scolds. Empty states say what will appear and how to start.
- **Access.** Full keyboard use (1 to 4 pick a choice, Space reveals, Enter continues), visible focus,
  44px touch targets, AA contrast, real headings and landmarks, `lang` attributes on non-English text.

## Content accuracy

Content is drafted by an AI model from the published literature, then independently fact-checked against
sources, and every concept lists the works it rests on. The About screen says this plainly and says what to
do on finding an error. Program facts (courses, requirements) come only from the department's public pages
and link back to them; the app never states policy.
