# Progress: four more cut-paper pathway films

Order: adult-esl-us, k12-multilingual-learners, hawaiian-immersion, language-revitalization-documentation.
All four are finished. Each film was finished (rendered, contact sheet checked, caption check, files in `sls-field-guide/media/films/`, entry in
`content/films.json`, `npm run validate` passing) before the next starts.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| adult-esl-us | done | 47.8 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; no frozen stretch (freezedetect, 0.5 s); one re-render to move a worksheet off a face |
| k12-multilingual-learners | done | 45.9 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; freezedetect: only the end title's last 0.6 s (intended hold); cameras raised before render so the near layer shows |
| hawaiian-immersion | done | 47.6 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; freezedetect: only the end title's last 0.6 s; Hawaiian names on screen only, not spoken; poster title panel made opaque |
| language-revitalization-documentation | done | 48.4 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; freezedetect: only the end title's last 0.6 s; one re-render to move a tag clear of the caption; catch line reworded after the speech check heard "salaried" as "salary" |

## Shared changes (kit/)

- `kit/paper.js` (new): stronger paper texture on grounds and large shapes plus a light grain over the frame; near-layer
  fillers (plant, books, mug, chair backs, sheets); `person()` records each character's box on screen; new transitions
  `fold`, `deal`, `scissorIris`, `slide`; closed-form springs `spring` / `SPR`.
- `kit/captions.js`: optional `grow` easing (default unchanged, so the first two films render as before).
- `engine/qa.mjs` (new): steps through a film and lists every frame where the caption box meets a character's box.

## Resume

Build one film: `export PATH=<scratchpad>/ffmpeg7:$PATH LIB=<scratchpad>/lemo/repo PLAYWRIGHT_CHROME=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome`
then `sh build.sh <id>`; caption check: `cd $LIB && node <this folder>/engine/qa.mjs <this folder>/films/<id> .1`.

# Progress: the fifth batch (four more cut-paper films)

All four are finished. Order: efl-career-abroad, k12-world-languages, corporate-training, curriculum-materials-publishing. One film at a time, each
finished (rendered, sheet checked, `qa.mjs` and freezedetect run, files in `sls-field-guide/media/films/`, entry in
`content/films.json`, `npm run validate` passing) before the next.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| efl-career-abroad | done | 49.6 s | 7.4 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect clean (a still stretch on the staircase fixed with a slow push-in); title shown silently before the first line; three re-renders (layout, calendar, practicum cards) |
| k12-world-languages | done | 48.7 s | 7.5 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect clean after a slow push-in was added to the chart scene; one re-render to move the student clear of a seated board member |
| corporate-training | done | 47.7 s | 7.4 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect: only the end title's last 0.6 s (intended hold); one re-render (staff hidden behind desks, café off-frame, a still stretch at the laptop, the umbrella scene opening bare, "11 / percent" split across caption lines) |
| curriculum-materials-publishing | done | 49.0 s | 7.4 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect: only the end title's last 0.6 s (intended hold) after slow camera moves were added to two still stretches; desks lowered before render so seated characters show |

## Shared changes in this batch (kit/, engine/)

- `kit/captions.js`: `drawCaptionsClean`, one caption at a time; each line (strip and words) fades in as one piece and fades
  out completely in the last 0.14 s of its slot, before the next caption starts. Words are never scaled from zero.
  Older films keep `drawCaptions` unchanged.
- `kit/paper.js`: `label` (and so `tag`) records each on-screen word label in `QA.labels`; new scene changes `blinds`
  (horizontal or vertical), `strips`, `roll`, `shapeIris`, `peel`.
- `engine/qa.mjs`: also reports label echoes (an on-screen label sharing a word with the caption showing) and double captions.

# Progress: the sixth batch (four tech-flavoured cut-paper films)

All four are finished. Order: language-learning-technology, translation-localization, nlp-ai-language-data,
ux-research-content-design. One film at a time, each finished (one full render, sheet checked, `qa.mjs` and freezedetect run,
files in `sls-field-guide/media/films/`, entry in `content/films.json`, `npm run validate` passing) before the next.
Each film was fixed on stills before its single full render; none needed a second render.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| language-learning-technology | done | 49.2 s | 7.5 MB | -14.4 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect (0.5 s): no still stretch; world: a city day out of doors; fixed on stills: window extras clipped to their windows, picnic props moved off the mentor, a kite moved out of the caption band, the dollhouse camera lowered so a top-room character cleared the caption |
| translation-localization | done | 50.0 s | 7.4 MB | -14.2 LUFS; qa 0/0/0; freezedetect: none; world: a river town; "ATA" said as "American Translators Association" (the voice's "A T A" was heard as "ITI"); fixed on stills: attic reframed (window lowered, lamp and shelves), boats moved back from the quay, bridge lanterns brought into frame, exam desk lowered, lock characters moved in from the edges and given a quay to stand on |
| nlp-ai-language-data | done | 50.0 s | 7.5 MB | -14.3 LUFS; qa 0/0/0; freezedetect: none; world: a hilltop at night; "vary" reworded to "differ" (heard as "very"); fixed on stills: market table lowered so the annotator shows, jars moved onto a wall, weathervane and slate brought into frame, stream camera and stones shifted so the student stays in frame, card and tags drawn in front of the two taggers |
| ux-research-content-design | done | 49.6 s | 7.5 MB | -14.3 LUFS; qa 0/0/0; freezedetect: none; world: station, clinic, bank, office; fixed on stills: forms moved off the bank customers' faces, clinic clock, queue display and empty frames moved out of the caption band, review table lowered so the panel shows |

## Shared changes in this batch (kit/)

- `kit/paper.js`: new scene changes `tiles`, `cube`, `clockWipe`, `barnDoor`, `crumple`, `wave` (appended; no existing film uses them).

# Progress: the seventh batch (four serve-family cut-paper films)

Order: language-program-administration, interpreting, international-education, academic-advising-student-affairs. One film at
a time, each finished (stills checked and fixed before one full render, sheet checked, `qa.mjs`, freezedetect and the speech
check run, files in `sls-field-guide/media/films/`, entry in `content/films.json`, `npm run validate` passing) before the next.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| language-program-administration | done | 46.6 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect (0.5 s): only the end title's last 0.8 s; speech check 0 mismatches ("TESOL" voiced as "tee-sol"); world: a theatre; fixed on stills: stage camera raised so the stalls show, backstage board lowered out of the caption band, box-office director raised above the counter, time pie moved onto the counter front, hoods lowered, seated student given her feet, ladder and icons moved into frame, amphitheatre extra and budget sheet moved |
| interpreting | done | 47.5 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: only the end title's last 0.6 s (after a second render: two still stretches, on the stairs and in the flat at night, fixed with one long slow camera move per scene); speech check: "court interpreters" heard as "cord", reworded to "a court interpreter starts"; world: rooms split into two colour fields with the interpreter on the seam (no water, unlike translation-localization); fixed on stills: headset drawn on the interpreter (the cast's headset prop does not exist), judge raised above the bench, patient moved clear of the doctor, booth console lowered so she shows, tier board moved onto the wall, microphone moved off her face, an arm that crossed her face changed to a raise, noticeboard faded under the end-title note |
| international-education | done | 47.2 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: only the end title's last 0.6 s; speech check 0 mismatches ("US" voiced as "U.S."); narration sped to 1.12 and two lines trimmed ("of it afterward", "a bachelor's") to stay under 48 s; world: air travel (departure lounge at sunset, arrivals belt, cabin, split-flap board, gate arch, airfield at dusk, campus lawn); fixed on stills: sun moved out of the caption band and the plane's path brought into frame, lounge seats raised, the student given her own cabin seat (she had been sitting on the seat backs), cap and hood moved out from behind the advisor, an arm pointing across a colleague changed to a raise, planes lowered into the dusk sky, tree moved off the newcomers and the advisor put behind the welcome table |
| academic-advising-student-affairs | done | 44.9 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect (0.5 s): no still stretch (every camera is one slow move per scene); speech check: only "K through 12" written by Whisper as "K-12" (format only; caption shows "K through 12" so its words line up with the voice, and the "-12" word was split in `vo/words.json`); world: a giant board game; fixed on stills: the student hopping across the advisor replaced with a short forward hop, queue pawns moved into frame, the tutor no longer hidden behind the table, bubbles enlarged, fork re-laid so the two branches read, a pawn that floated before its square appeared, a bare wall given a window and clock, the walking advisor moved ahead and pointing forward instead of across the student |

All four are finished. `npm run validate` (0 errors, the 5 existing content warnings), `npx tsc --noEmit`, `npm test` (15 files,
255 tests) and `npm run build` pass in `sls-field-guide`. Nothing committed, pushed or deployed.

## Shared changes in this batch (kit/)

- `kit/paper.js`: new scene changes `curtain`, `split`, `flip`, `zoomThrough`, `hinge` (appended; no existing film uses them).

# Progress: the eighth batch (the last four cut-paper films)

Order: government-language-work, immigrant-services-language-access, speech-language-pathology, graduate-school-research. All
four are finished, so all 22 pathways now have a film. One film at a time, each finished (stills checked and fixed before the
full render, sheet checked, `qa.mjs`, freezedetect and the speech check run, files in `sls-field-guide/media/films/`, entry
in `content/films.json`, `npm run validate` passing) before the next. Freezedetect was run with `n=0.003:d=0.5`.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| government-language-work | done | 47.6 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none; speech check: "USA Jobs" heard as "USAJobs" (format only; captioned "USAJOBS"); "U.S. work authorization" was heard as "you, S", so the line says "authorized to work in the United States"; world: a railway through snowy mountains (platform at dawn, classroom carriage, signal box at dusk, a terminus by a warm sea, barrier gates at a pass, a coastal branch line, a night halt in a blizzard, a rack railway to a summit); fixed on stills: learners given seats, papers moved off the analysts' faces, the summit noticeboard moved beside the student instead of behind her, the student's pointing arm turned towards it; fixed after the first render: the student walked through the mentor on the summit slope (start moved, mentor's point changed to a wave), a headland reshaped; two full renders |
| immigrant-services-language-access | done | 47.9 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none; speech check: "grant-writing" heard as "Grand Triting", voiced as "grant writing" (caption keeps the hyphen); world: a community garden through a growing year (gate, vine pergola, potting shed, fence of notices, harvest table, autumn wind, porch hat rack, a year of weeks round a tree); fixed on stills: shed desk lowered so the case worker and client show, a long-haired client's hair was covering her face (redrawn behind the head), the umbrella put in the student's hand, the watering can given to the colleague instead of floating, the tree's crown filled in and neighbours moved off the trunk; one full render |
| speech-language-pathology | done | 47.9 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: only the end title's last 0.5 s (intended hold); speech check 0 mismatches ("normally goes" was stressed oddly and reworded to "children normally develop"); world: a pop-up book open on a desk; fixed on stills: every pop-up piece was missing (a timing bug: the rise was evaluated at t = 0), the clinic table lowered so the child shows, the 400-hour clock moved off the student, the student brought in from the frame edge; re-voiced after the first render to say "at least" 400 hours as the entry does; two full renders |
| graduate-school-research | done | 46.9 s | 7.7 MB | -14.1 LUFS; qa 0/0/0; freezedetect: only the end title's last 0.6 s (intended hold); speech check 0 mismatches ("US faculty" voiced as "American faculty"); world: an archaeological dig through one day (grid, field tent, trench, stone arch of doors, deep shaft, dusk camp, morning dig); fixed on stills: finds enlarged, the thesis scroll moved above the colleague's lamp, the MA key moved off the student's head, the seminar books moved off a learner's face, tents enlarged, the sun moved out of the caption band; fixed after the first render: the PhD key hung over the student's face on the ladder, the professor's pointing arm crossed the student; two full renders |

## Shared changes in this batch (kit/)

- `kit/paper.js`: new scene changes `flurry` (a snow squall) and `gust` (a gust of paper leaves), appended; no earlier film uses them.

# Progress: course films, batch 1 of 6 (SLS 130, SLS 150, SLS 170)

The user asked for "a video for each course": the 21 courses in `sls-field-guide/content/courses.json`, in six batches. This
batch also added app support (film kind `course`). Order: course-sls-130, course-sls-150, course-sls-170. One film at a time,
each finished (stills checked and fixed before the full render, sheet checked, `qa.mjs`, freezedetect `n=0.003:d=0.5` and the
speech check run, files in `sls-field-guide/media/films/`, entry in `content/films.json`, `npm run validate` passing) before
the next.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| course-sls-130 | done | 44.8 s | 7.8 MB | -14.0 LUFS; qa 0/0/0; freezedetect: none; speech check: "contemporary Pidgin" heard as "contemporary pigeon" (a homophone), reworded to "Pidgin as it is spoken today"; "Hawaii" voiced once and heard correctly (Hawaiʻi with the ʻokina on screen); world: one neighbourhood through an afternoon (porch, cane-field edge, schoolyard, library, a street of three places, a crossroads, a linguist's study); the one Pidgin line on screen is the concept file's own example ("I neva eat" / "I didn't eat"); fixed on stills: street camera keyed to stop at each place as it is named, crossroads settings and the ranking stand brought into frame, the library table moved behind the cast; fixed after the first render: a still stretch at the start of the study (faster camera move) and the end-title hold (title strips given a slight drift); two full renders |
| course-sls-150 | done | 41.9 s | 7.7 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none; speech check: "And cases of" heard as "In cases of", reworded to "There are cases of ... too"; world: one visit to a museum of languages (lobby, stone hall with a floor timeline, hall of today, portrait gallery of three generations, a glass case, a turntable stage, the learning studio at closing); fixed on stills: a framed picture that read as a bar chart replaced with a scene of today, portrait bubbles enlarged, the bubble garland moved out of the caption band, the guide moved in from the frame edge; one full render |
| course-sls-170 | done | 46.1 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none; speech check: "analyses" was voiced so that it was heard as "analyzes" (a different word), so the voice says "analysis" in both places (the end title keeps "analyses"); "p-value" heard correctly; world: a covered market hall through one day (a stall at dawn, a pegboard chart, two bead racks, a chance drum and bell-shaped heap, a tape measure, a funnel into a questionnaire, a reading table under the hall clock); fixed on stills: bubbles and jars enlarged, the chance drum redrawn as a wheel (it read as a sign), the tape measure and gap bracket enlarged, the claim balloon brought in earlier; the first build stopped in the mixer (a `dot` sound event needs `i` and `n`), fixed and re-mixed with `SKIP_VIDEO=1`; one full render |

Shared changes: none to `kit/` or `engine/`. The course films use only existing kit functions and scene changes, in new orders
(130: peel, deal, hinge, strips, roll, split; 150: zoomThrough, shapeIris (picture frame), vertical blinds, fold, cube, flip;
170: tiles, vertical slide, crumple, iris, page turn, clock wipe).

## For the next batch (read this first)

- Course id scheme: a course's id is `slug(code)` (`SLS 302` -> `sls-302`), the id in its route `#course-sls-302`. Film id,
  folder and files: `course-<id>` (`films/course-sls-302/`, `out/course-sls-302.mp4`). films.json entry: `"kind": "course"`,
  `"ref": "<id>"`, `"look": "cut-paper short"`, title "SLS <n>, <course title>" (keep it to 10 words or fewer, or validate warns:
  SLS 150's title was shortened for that reason).
- Content rules and end-title wording: README.md, "Course films". Course entries are short, so each film is "the code + what
  you would explore" with two or three ideas from the linked concepts (`node` over `content/concepts/*.json`, matching the
  entry's `concepts` ids). FACTS.md per film; copy the shape of `films/course-sls-170/FACTS.md`.
- Start a film by copying a course film folder (film.js, score.py, index.html, poster.json, vo/lines.json); the three use
  different worlds, palettes, instruments and scene-change orders, and later films should not repeat them (worlds so far:
  a neighbourhood afternoon, a museum visit, a covered market hall).
- Stills: `node core/render/still.mjs <film> <t> ... --size 1080x1920 --out <dir>` (without `--size` the frame is landscape).
- `dot` sound events need `i` and `n` fields (engine/mix.py); `bubble` takes an optional `n`.
- In a non-interactive shell run `build.sh` with bash (`sh -c "time ..."` fails: `time` is not a command in sh).
- Remaining courses (as of batch 1), in courses.json order: SLS 218, 250, 280, 301, 302, 303, 304, 311, 312, 313, 318, 408, 430, 455, 460,
  475, 480, 485 (CREDITS.md keeps the done/pending table). SLS 430 (Pidgin and Creole English in Hawaiʻi) is a neighbour of
  SLS 130: give it a different world and different ideas.

All three are finished. In `sls-field-guide`: `npm run validate` (0 errors, the 5 known warnings), `npx tsc --noEmit`, `npm test`
(15 files, 276 tests), `npm run build`, `npm run e2e` (580 checks, 195 of them flow and film checks), `npm run e2e:pwa` (45) and
`npm run e2e:mutations` (70) pass. Nothing committed, pushed or deployed.

# Progress: course films, batch 2 of 6 (SLS 218, SLS 250, SLS 280, SLS 301)

Order: course-sls-218, course-sls-250, course-sls-280, course-sls-301. One film at a time, each finished (stills checked and fixed
before the full render, sheet checked, `qa.mjs`, freezedetect `n=0.003:d=0.5` and the speech check run, files in
`sls-field-guide/media/films/`, entry in `content/films.json`, `npm run validate` passing) before the next. At most two render
processes ran at once (a film's full render alongside the next film's stills).

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| course-sls-218 | done | 44.1 s | 7.7 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none; speech check 0 mismatches, no rewording; world: an evening fair of machines (gate and wheel of language technologies, weighing stall, project tent, fortune-machine booth, two screens across the fairground, two identical stalls, gates to the big ride); fixed on stills: the dusk sky bands moved so the indigo evening shows, the balance scaled up and lowered, the partner-class tablet and characters moved in from the frame edges, bubbles enlarged, the mentor and colleague at the gates stepped back so the student walks in front; poster moved from 16.5 s to 15.2 s; one full render |
| course-sls-250 | done | 42.7 s | 7.7 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none; speech check 0 mismatches, no rewording; world: a bakery through one morning (front room at dawn, menu board, long table, inside the oven, bench, a family kitchen at home); a topics course, so no theme or topic is named or implied (heading and topic cards carry abstract marks) and the ideas are "ideas linked to this course"; fixed on stills: the dough moved out from behind the bakers, characters moved in from the frame edges, the good/bad sorter brought in earlier, the oven racks lowered and its loaves and dial icons enlarged, bubbles enlarged; one full render |
| course-sls-280 | done | 48.3 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none; speech check 0 mismatches; the first h1 ("both as a feature of whole societies, and as a characteristic of individual speakers") ran the film to 49.9 s, so it was shortened to "as a feature of whole societies, and of individual speakers" and re-voiced; world: a harbour town under a lighthouse (the town on its hill, the newsstand in fog, the fish market, the ferry, the lamp room); fixed on stills: the wide camera raised so the quay shows, the lighthouse and the evidence stack brought into frame, bar cards with a fish and a house icon added for the two settings, the headline moved in from the edge; fixed after the first render: the fog drifted over the people at the newsstand (now drawn behind them), and the voice sat only 9.1 dB over the dense harp score, so `MUSIC_GAIN = 1.0` in `score.py` (12.1 dB after, re-mixed with `SKIP_VIDEO=1`); two full renders |
| course-sls-301 | done | 41.6 s | 7.8 MB | -14.1 LUFS; qa 0/0/0; freezedetect: none after the second render (the first had one 0.53 s still stretch at 16.8 s, the bead board after the tiles change; fixed with a wider camera move and a bobbing bead); speech check 0 mismatches, no rewording; world: a weaver's studio (four stations for sound, words, sentences and discourse; the worktable; the bead board; the loom; the pinboard); the only English words on screen are the concept files' own examples (un-help-ful; teach, -er, teacher, -es; walked, played, goed), never voiced, and none shares a word with a caption; fixed on stills: the bead board given a dark felt so it reads against the wall, the bead pieces enlarged and re-centred; two full renders; films.json title shortened to "SLS 301, Basic Language Concepts" (the full title is 12 words; the film shows it in full) |

Shared changes: none to `kit/` or `engine/`; no app code changes. Scene changes, in new orders: 218: clockWipe (from the wheel's
hub), barnDoor, curtain, tiles, slide, fold; 250: flurry (as a cloud of flour), zoomThrough (the oven window), strips, cube,
scissorIris (the starter jar); 280: wave, blinds, peel (right corner), zoomThrough (the lamp-room window); 301: roll, tiles,
shapeIris (a bead shape), flip. Instruments are all VCSL ones already listed in CREDITS.md (218: glockenspiel, marimba, triangle,
vibraphone, harpsichord; 250: mbira, marimba, woodblock, vibraphone, harp; 280: harp, marimba, hand chimes, frame drum; 301:
xylophone, strumstick, marimba, shaker, recorder).

In `sls-field-guide`: `npm run validate` (0 errors, the 5 known warnings), `npx tsc --noEmit`, `npm test` (15 files, 276 tests)
and `npm run build` pass. The browser suites (`npm run e2e`, `e2e:pwa`, `e2e:mutations`) were not run in this batch. Nothing
committed, pushed or deployed.

## For the next batch (batch 3 of 6; read this and batch 1's notes first)

- Worlds used by course films so far (do not repeat): a neighbourhood afternoon (130), a museum visit (150), a covered market hall
  (170), an evening fair of machines (218), a bakery morning (250), a harbour town under a lighthouse (280), a weaver's studio
  (301). The 22 pathway films' worlds are listed in the batches above.
- A long line can be split across two scenes with a scene change on a word (`wt(id, i)`), as 218 (t4) and 250 (b3) do.
- A film over 50 s: shorten the longest line (paraphrase recorded in FACTS.md) rather than speeding the voice, then delete its
  `.wav` and re-voice. Keep every line at speed 1.08.
- `engine/mix.py` prints "voice RMS ..., difference N dB" after mixing; below about 10 dB, lower the music with `MUSIC_GAIN` in
  the film's `score.py` and re-mix with `SKIP_VIDEO=1` (no re-render).
- Topics courses (SLS 480 is the next): name no theme, describe what the entry says about offerings, and introduce concepts as
  "ideas linked to this course" (see `films/course-sls-250/FACTS.md`).
- English example words on screen must come from a concept file and must not share a word with the caption showing (qa.mjs counts
  label echoes); see `films/course-sls-301/FACTS.md`.
- `qa.mjs` needs `LIB` and `PLAYWRIGHT_CHROME` in the environment (run it from the library root as in "Resume").
- Remaining courses, in courses.json order: SLS 302, 303, 304, 311, 312, 313, 318, 408, 430, 455, 460, 475, 480, 485.


# Progress: course films, batch 3 of 6 (SLS 302, SLS 303, SLS 304, SLS 311)

Order: course-sls-302, course-sls-303, course-sls-304, course-sls-311. One film at a time, each finished (lines voiced and
speech-checked first, stills checked and fixed before the full render, sheet checked, `qa.mjs`, freezedetect `n=0.003:d=0.5`,
loudness and faststart checked, files in `sls-field-guide/media/films/`, entry in `content/films.json`, `npm run validate`
passing) before the next. One render process at a time.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| course-sls-302 | done | 41.2 s | 7.76 MB | -14.1 LUFS; voice 11.5 dB over music; qa 0/0/0; freezedetect: none; speech check 0 mismatches, no rewording; world: a frozen lake and its indoor rink through a winter day (shore and warming hut, busy lake, rink with a board, cocoa stand, evening track); ideas: learning contexts, the interaction hypothesis, skill acquisition; fixed on stills: the stand's vendor was hidden behind the counter (counter lowered, vendor raised on a step), lake extras made smaller and set back, the rink clock moved in from the frame edge and given ticks, a rule card whose two arrows read as "77" redrawn as two skates in a V, board legend icons enlarged; the first build stopped in the mixer (a tune index past the chord), fixed and re-mixed with `SKIP_VIDEO=1`; one full render |
| course-sls-303 | done | 46.3 s | 7.75 MB | -14.1 LUFS; voice 17.5 dB over music; qa 0/0/0; freezedetect: none after the second render (the first had a 0.63 s still stretch at the start of the dock scene; fixed with a wider camera move and livelier water); speech check 0 mismatches, no rewording; world: a forest summer camp (trail signpost, campfire, creek of bubble stepping stones, dock at sunset, cabin at night); ideas: Communicative Language Teaching, oral corrective feedback, IRF and pair and group work; fixed on stills: stepping stones moved under the learner's feet and spaced apart, the flag and the bank-side partner brought in from the frame edges, the cabin teacher and a camper moved so they no longer overlap or leave the frame, a cut-off lantern and tiny turn-token chips removed, pair-work bubbles fade as the end title comes in; two full renders |
| course-sls-304 | done | 45.4 s | 7.79 MB | -14.1 LUFS; voice 18.0 dB over music; qa 0/0/0; freezedetect: none after the second render (the first had a 0.5 s still stretch at the start of the dial scene; fixed with a wider camera move and an idling needle); speech check 0 mismatches, no rewording (it wrote the colon in s1 as a "–" word, removed from `vo/words.json`); world: a radio station on a hill through an evening (mast over a town, meter wall, call-in windows, hallway, dial); ideas: language ideologies, speech communities and repertoires (code-switching and language variation were skipped because SLS 130 and SLS 280 use them); the two hallway guests share one skin tone and figure so only their way of talking differs; fixed on stills: hallway re-laid out (guests in front, bench behind, door brought in from the edge, light from the door), dial scene re-spaced, meter icons enlarged; fixed after renders: the colleague and then the mentor were clipped at the frame edge in the dial scene; three full renders |
| course-sls-311 | done | 42.2 s | 7.79 MB | -14.1 LUFS; voice 15.6 dB over music (21.7 dB at first: music too quiet, so `MUSIC_GAIN = 2.4` and re-mixed with `SKIP_VIDEO=1`); qa 0/0/0; freezedetect: none; speech check 0 mismatches, no rewording; world: a weather station on a high meadow (instruments, instrument hut with a tall gauge, noon meadow with pillars, a training shelter in a shower); ideas: reliability, validity, washback; fixed on stills: the raters, the mentor and the lesson board brought in from the frame edges, reading icons and dots enlarged; one full render |

Shared changes: none to `kit/` or `engine/`; no app code changes. Scene changes, in new orders: 302: flurry, barnDoor, hinge,
cube; 303: gust (leaves), wave, peel, vertical blinds; 304: zoomThrough (the studio window), split, curtain (sound curtains),
clockWipe (round the dial); 311: vertical slide, shapeIris (a raindrop), fold. Instruments are all VCSL ones already listed in
CREDITS.md (302: harp, glockenspiel, triangle, bowed vibraphone, marimba, xylophone; 303: strumstick, frame drum, recorder,
marimba, woodblock, hard vibraphone, harp; 304: marimba, vibraphone, shaker, glockenspiel, xylophone, bowed vibraphone, harp;
311: harpsichord, marimba, shaker, nepal bells, hard vibraphone, bowed vibraphone, recorder; all with hand chimes and tubular
bells for events and a harp run at the end). No English example words appear on screen in these four films.

In `sls-field-guide`: `npm run validate` (0 errors, the 5 known content warnings), `npx tsc --noEmit`, `npm test` (15 files, 276
tests) and `npm run build` pass. The browser suites (`npm run e2e`, `e2e:pwa`, `e2e:mutations`) were not run in this batch.
Nothing committed, pushed or deployed.

## For the next batch (batch 4 of 6; read this and the batch 1 and 2 notes first)

- Worlds used by course films so far (do not repeat): a neighbourhood afternoon (130), a museum visit (150), a covered market hall
  (170), an evening fair of machines (218), a bakery morning (250), a harbour town under a lighthouse (280), a weaver's studio
  (301), a frozen lake and indoor rink in winter (302), a forest summer camp (303), a radio station on a hill (304), a weather
  station on a high meadow (311). The 22 pathway films' worlds are listed in the batches above.
- Concepts already used by course films (pick others where a course links them): grep the "concept" ids out of
  films/course-sls-*/FACTS.md and count them. SLS 312 and 313 are teaching-technique neighbours of SLS 303 (which used CLT,
  oral corrective feedback and IRF).
- Voice and check the lines before writing `film.js` (`core/tts/tts.py` then `core/tts/asr_check.py`, as `build.sh` does), so
  every `wt(id, i)` uses real word timings. If the speech check lists punctuation as a word (a "–" for a colon), delete that
  entry from `vo/words.json` so the indices match the text.
- Still stretches: freezedetect caught the first 0.5 s of a scene twice in this batch, where the camera eased in from rest and
  nothing else moved; give such scenes a wider camera move from the start and one idle motion (water, a needle).
- Characters near the frame edge: at camera zoom z the visible half-width is 540 / z world units around `cam.x`; keep each
  character's x within about that minus 110 for the whole scene (check both camera end points), as the edge clipping found here
  was all at a scene's first or last camera key.
- `MUSIC_GAIN`: aim for 12 to 18 dB of voice over music; 311 came out at 21.7 dB with 1.2 and needed 2.4.
- A helper used here, `<scratchpad>/chk3.sh <id>` (qa.mjs, freezedetect, size, loudness, faststart), is not in the repository;
  the same commands are easy to rerun by hand (see "Resume" at the top).
- Remaining courses, in courses.json order: SLS 312, 313, 318, 408, 430, 455, 460, 475, 480, 485.

# Progress: course films, batch 4 of 6 (SLS 312, SLS 313, SLS 318, SLS 408)

Order: course-sls-312, course-sls-313, course-sls-318, course-sls-408. One film at a time, each finished (lines voiced and
speech-checked first, stills checked and fixed before the full render, sheet and poster checked, `qa.mjs`, freezedetect
`n=0.003:d=0.5`, loudness and faststart checked, files in `sls-field-guide/media/films/`, entry in `content/films.json`,
`npm run validate` passing) before the next. One render process at a time.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| course-sls-312 | done | 42.1 s | 7.83 MB | -14.2 LUFS; voice 17.4 dB over music; qa 0/0/0; freezedetect: none; speech check 0 mismatches, no rewording ("self-chosen" was split in two by the check and joined again in `vo/words.json`); world: a village post office through a day (counter, sorting room of pigeonholes, reading room, writing room); ideas: intensive and extensive reading, product/process/genre approaches to writing (not named); fixed on stills: cameras raised and zoomed in so the cast is larger and the near layer shows, the pigeonhole wall lowered out of the caption band, the reading room re-laid (desk, lamp and armchair brought in from the frame edges; the colleague moved from under the desk to beside it), the mentor moved off the colleague in the writing room, the walking student stopped short of the frame edge, a window moved off the board; one full render |
| course-sls-313 | done | 41.1 s | 7.71 MB | -14.1 LUFS; voice 16.5 dB over music (19.3 dB at first, so `MUSIC_GAIN = 2.2`); qa 0/0/0; freezedetect: none after the third render (the first stopped in the mixer: an `arc` sound event needs `d`; the second had 0.5 s still stretches just after the opening title and at the end of the bridge scene, fixed with birds and a tumbleweed on the rim, a drifting opening title and a bobbing bubble and lantern); speech check: "for teaching listening and speaking" was heard as "teaching, listening, and speaking" (a list of three), so the voice says "for the teaching of listening and speaking" (end title keeps the description's words); world: a desert canyon through a day (rim at sunrise, ranger hut, canyon floor at noon, rope bridge at sunset); ideas: teaching listening as a process, the intelligibility principle (oral corrective feedback and IRF skipped: SLS 303 used them); fixed on stills: canyon walls brought in so they show, pebble ledge raised off the student's head, sun moved out of the caption band, lantern and check moved in from the edge, the student's expression on "not to sound like a native speaker" changed from unsure to neutral; three full renders |
| course-sls-318 | done | 44.3 s | 7.79 MB | -14.1 LUFS; voice 14.4 dB over music; qa 0/0/0; freezedetect: none; speech check 0 mismatches, no rewording; world: an undersea research station by a reef (commons with portholes, design lab, observation dome, submarine dock); ideas: multiliteracies and digital literacies, learner agency (affordances and the digital divide skipped: used before); fixed on stills: signs flying from the tablet kept inside the frame and enlarged, the rings of speech bubbles in the lab enlarged; a caption chunk count fixed before the first still; one full render |
| course-sls-408 | done | 41.4 s | 7.76 MB | -14.1 LUFS; voice 14.5 dB over music (10.0 dB at first with `MUSIC_GAIN = 2.0`, so 1.2 and re-mixed with `SKIP_VIDEO=1`); qa 0/0/0; freezedetect: only the end title's last 0.5 s (intended hold); speech check 0 mismatches, no rewording (the colon in s3 written as a "–" word, removed from `vo/words.json`); "(ESL/EFL)" not voiced, shown on the end title; world: a terraced orchard on a hillside through a season (terraces in spring, packing shed, nursery in summer, a cut-away of the hill at evening); ideas: weak and strong program goals (not named), interdependence and common underlying proficiency, with the ESL/EFL contexts concept for the two windows; fixed on stills: the cutting board moved out from behind the front tree, nursery trees enlarged and moved in from the frame edges, the root scene camera lowered so the crown, book and lamp leave the caption band; fixed after the render: the poster frame moved from 30.5 s (heads under the title panel) to 10.8 s; one full render |

Shared changes: none to `kit/` or `engine/`; no app code changes. Scene changes, in new orders: 312: deal, scissorIris (from a
pigeonhole), crumple; 313: barnDoor, gust (sand colours), split; 318: cube, zoomThrough (the lab porthole), wave; 408: hinge,
strips, horizontal blinds. Instruments are all VCSL ones already listed in CREDITS.md (312: strumstick, mbira, woodblock,
xylophone, recorder, bowed vibraphone, glockenspiel; 313: marimba, frame drum, strumstick, triangle, woodblock, xylophone, recorder,
bowed vibraphone; 318: harp, vibraphone, glockenspiel, marimba, woodblock, bowed vibraphone, hand chimes, xylophone; 408: marimba,
strumstick, harp, shaker, woodblock, recorder, glockenspiel, bowed vibraphone; all with hand chimes and tubular bells for events
and a harp run at the end). No English example words appear on screen in these four films (only their titles and the end-title
quote).

In `sls-field-guide`: `npm run validate` (0 errors, the 5 known content warnings), `npx tsc --noEmit`, `npm test` (15 files, 276
tests) and `npm run build` pass. The browser suites (`npm run e2e`, `e2e:pwa`, `e2e:mutations`) were not run in this batch.
Nothing committed, pushed or deployed.

## For the next batch (batch 5 of 6; read this and the batch 1 to 3 notes first)

- Worlds used by course films so far (do not repeat): a neighbourhood afternoon (130), a museum visit (150), a covered market hall
  (170), an evening fair of machines (218), a bakery morning (250), a harbour town under a lighthouse (280), a weaver's studio
  (301), a frozen lake and indoor rink in winter (302), a forest summer camp (303), a radio station on a hill (304), a weather
  station on a high meadow (311), a village post office (312), a desert canyon (313), an undersea station and reef (318), a
  terraced orchard (408). The 22 pathway films' worlds are listed in the batches above.
- Concepts used by course films: grep the concept ids out of `films/course-sls-*/FACTS.md` (this batch added
  intensive-and-extensive-reading, teaching-writing-approaches, teaching-listening, pronunciation-intelligibility-principle,
  multiliteracies-digital-literacies, learner-agency, bilingual-education-models, linguistic-interdependence-cup,
  teaching-contexts-esl-efl). SLS 430 neighbours SLS 130 (Pidgin); SLS 455 neighbours 303/312/313 (teaching).
- A film under 40 s: lengthen the gaps (`GAP`) and the end hold a little (313 used 1.6 s before s1, 0.6 s between lines and a
  2.6 s end) rather than adding words.
- The speech check can hear a list where none is meant ("for teaching listening and speaking" as three items); check its
  punctuation, not just its words, and reword the line if the meaning changes.
- Sound events: `arc` needs `d` (as `wipe`, `whip`, `stream`, `grow` do); `dot` needs `i` and `n`.
- Poster: the poster panel covers screen y 170 to 1030, so pick a poster time when the cast's heads are below about y 1100 (408's
  first choice hid their heads). The poster can be redone without a re-render: `still.mjs ... --q poster=1` then the JPEG loop in
  `build.sh`, and copy it to `sls-field-guide/media/films/`.
- Camera framing used here: `y` about -190, `z` about 1.0 keeps a 0.86-scale cast in the lower half with the near layer showing;
  keep anything above world y of about -1300 (at that camera) out of the caption band.
- `MUSIC_GAIN` came out at 1.2 to 2.2 for 12 to 18 dB; score densities differ, so check the mixer's "difference" line every time.
- A helper used here, `<scratchpad>/addcourse.sh <n> <seconds> "<title>"` (copies the four files and appends the films.json
  entry), is not in the repository.
- Remaining courses, in courses.json order: SLS 430, 455, 460, 475, 480, 485.

# Progress: course films, batch 5 of 6 (SLS 430, SLS 455, SLS 460)

Order: course-sls-430, course-sls-455, course-sls-460. One film at a time, each finished (lines voiced and speech-checked first,
stills checked and fixed before the full render, sheet and poster checked, `qa.mjs`, freezedetect `n=0.003:d=0.5`, loudness and
faststart checked, files in `sls-field-guide/media/films/`, entry in `content/films.json`, `npm run validate` passing) before the
next. One render process at a time; one full render per film.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| course-sls-430 | done | 41.9 s | 7.83 MB | -14.1 LUFS; voice 14.2 dB over music after the sound-only re-mix with its own score (see "Re-mix: SLS 430 gets its own score" below; first mix 14.0 dB, 7.84 MB, on a copy of 408's score); qa 0/0/0; freezedetect: none; speech check 0 mismatches, no rewording ("pidgin" heard correctly); world: an island bus route through a day (roadside shelter, inside the bus, a library stop with a timetable board, a school stop); ideas: describing the rules speakers follow (`descriptive-vs-prescriptive-grammar`), the home language as something to build on (`pidgin-in-hawaii-schools`, `difference-not-deficit`); the only Pidgin on screen is that concept file's example, verbatim, as four data cards; fixed on stills: the bus moved in so it is not cut off and its sign enlarged, window bubbles, neighbours' bubbles and the school bubbles enlarged, the plank moved to sit between the two stacked bubbles, the background bus brought into frame; one full render |
| course-sls-455 | done | 48.2 s | 7.73 MB | -14.0 LUFS; voice 15.4 dB over music (20.1 dB at first with `MUSIC_GAIN = 1.4`, so 2.4 and re-mixed with `SKIP_VIDEO=1`); qa 0/0/0; freezedetect: none; speech check: "under way" written as "underway" (text changed to match, same sound, not re-voiced); "technology-intensive" and "task-based" split by the check and joined in `vo/words.json`; world: a hot-air balloon meet on a plain (dawn launch field, five topic balloons, a tethered basket, an afternoon flight, the evening glow); ideas: task-based teaching, formative and summative assessment, online and blended courses built for talk; fixed on stills: the basket front lowered (it hid the crew up to their heads), the altimeter moved off the balloon's path, a stray flight trail removed, the tangled bubble enlarged; poster moved from 10.5 s (a glow behind the mentor) to 5.6 s without a re-render; one full render |
| course-sls-460 | done | 40.4 s | 7.81 MB | -14.1 LUFS; voice 15.7 dB over music (12.5 dB at first with 1.6, so 1.1); qa 0/0/0; freezedetect: none; speech check 0 mismatches ("mix-ups" joined in `vo/words.json`); about 37 s with the usual gaps, so the gaps were lengthened (1.7 s before s1, 0.85 s between, 2.8 s end hold) as the batch 4 note says; world: a bell tower over a town square through a day (square, ringing room, a pair of hand bells, rope room, dusk square); ideas: phonemes (light/right), functional load (light · right, collect · correct, thigh · thy), stress, rhythm and pitch (REcord/reCORD), all words from the concept files and never voiced; fixed on stills: the colleague brought in from the frame edge, the rope-room beam lowered out of the caption band, blank filler cards removed, the tangled bubble moved off a word card, a purple sky band showing between the dusk houses replaced; one full render; poster moved from 36.5 s (the title panel's lower edge cut into the stress dots over REcord/reCORD; in the dusk-square scene those dots sit just under the panel edge at every moment) to 11.7 s (the ringing room: the student beside the table of two hand bells, the tutor and a seated listener, all below the panel) without a re-render; mp4, srt, vtt and films.json byte-identical |

Shared changes: none to `kit/` or `engine/`; no app code changes. Scene changes, in new orders: 430: horizontal slide, torn wipe
(`kit/camera.js`), fold; 455: vertical slide up, iris (`kit/camera.js`) from a balloon, clock wipe round the altimeter, vertical
blinds; 460: zoomThrough into the belfry, cube, barnDoor, roll. Instruments are all VCSL ones already listed in CREDITS.md (430:
at first a copy of 408's score; since the re-mix below, its own: vibraphone, harp, frame drum, mbira, bowed vibraphone, glockenspiel; 455:
harpsichord, xylophone, marimba, triangle, glockenspiel, woodblock, frame drum, bowed and hard vibraphone, nepal bells; 460: tubular
bells for the tower, harp, marimba, recorder, glockenspiel, bowed vibraphone, vibraphone; all with hand chimes and a harp run at the
end).

In `sls-field-guide`: `npm run validate` (0 errors, the 5 known content warnings), `npx tsc --noEmit`, `npm test` (15 files, 276
tests) and `npm run build` pass. The browser suites (`npm run e2e`, `e2e:pwa`, `e2e:mutations`) were not run in this batch.
Nothing committed, pushed or deployed.

## For the next batch (batch 6 of 6: SLS 475, 480, 485; read this and the batch 1 to 4 notes first)

- Worlds used by course films so far (do not repeat): a neighbourhood afternoon (130), a museum visit (150), a covered market hall
  (170), an evening fair of machines (218), a bakery morning (250), a harbour town under a lighthouse (280), a weaver's studio
  (301), a frozen lake and indoor rink in winter (302), a forest summer camp (303), a radio station on a hill (304), a weather
  station on a high meadow (311), a village post office (312), a desert canyon (313), an undersea station and reef (318), a
  terraced orchard (408), an island bus route (430), a hot-air balloon meet on a plain (455), a bell tower over a town square
  (460). The 22 pathway films' worlds are listed in the batches above (the ux film has a station hall, the government film a
  railway).
- Concepts used by course films: grep "concept `" out of `films/course-sls-*/FACTS.md`. This batch added
  descriptive-vs-prescriptive-grammar, pidgin-in-hawaii-schools, difference-not-deficit, task-based-language-teaching,
  formative-vs-summative-assessment, online-blended-language-teaching, phonemes-and-allophones, functional-load,
  stress-rhythm-and-intonation.
- SLS 480 is a topics course: name no theme, introduce concepts as "ideas linked to this course" (see `films/course-sls-250/FACTS.md`).
  SLS 475 (practicum) and 485 (professionalism) are neighbours of each other and of the pathway films about careers; give each its
  own world.
- Hyphenated words ("technology-intensive", "mix-ups") are split in two by the speech check; join the halves in `vo/words.json`
  before writing `CAP` (a small Python loop that appends any word starting with "-" to the one before does it).
- The speech check may write a two-word phrase as one ("under way" as "underway"); if the sound is the same, change the line's
  text to match rather than re-voicing.
- Short lines: SLS 460 came out at about 37 s; 1.7 s before s1, 0.85 s gaps and a 2.8 s end hold brought it to 40.4 s.
- `MUSIC_GAIN` this batch: 1.2 (430, copied score; 0.8 with its own score after the re-mix), 2.4 (455), 1.1 (460, a busier score). Always read the mixer's "difference" line.
- A soft glow drawn behind a character reads as a yellow blob on a poster; pick a poster time when no such glow is up.
- Unknown sound-event types (460's `bell`) are ignored by `engine/mix.py`, so a film's `score.py` can use them to place notes.
- Remaining courses, in courses.json order: SLS 475, 480, 485.

# Progress: course films, batch 6 of 6 (SLS 475, SLS 480, SLS 485)

Order: course-sls-475, course-sls-480, course-sls-485. One film at a time, each finished (lines voiced and speech-checked first,
stills checked and fixed before the full render, sheet and poster checked, `qa.mjs`, freezedetect `n=0.003:d=0.5`, loudness and
faststart checked, files in `sls-field-guide/media/films/`, entry in `content/films.json`, `npm run validate` passing) before the
next. One render process at a time. **All 21 course films are now done**, so every course in `courses.json` has a film.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| course-sls-475 | done | 48.4 s | 7.79 MB | -14.0 LUFS; voice 15.0 dB over music (`MUSIC_GAIN = 1.6`); qa 0/0/0; freezedetect: none; speech check 0 mismatches; the first s3 (with "instead of guessing what makes a class work") ran the film to about 50.7 s, so that clause was cut and s3 re-voiced; world: a building site where a schoolhouse goes up (site gate and crane, a blueprint and a real wall, the finished classroom, a doorway arch over centering, the finished school in late afternoon); ideas: classroom observation, the ZPD and scaffolding, using learners' own languages; fixed on stills: the site gate brought in from the frame edge, desks drawn in front of the seated children, the student and clipboard moved in from the right edge, the arch enlarged, the late-afternoon school redrawn as one plastered building (the half-built wing behind the lifted bubble read as clutter), window bubbles and trees removed there so the children's bubbles read, the sun moved out of the caption band; one full render |
| course-sls-480 | done | 47.1 s | 7.78 MB | -14.1 LUFS; voice 16.3 dB over music (`MUSIC_GAIN = 1.6`); qa 0/0/0; freezedetect: none; speech check 0 mismatches ("variable-topic" split by the check and joined in `vo/words.json`; the letters E, N, P, R, U heard correctly); a topics course: no theme named, the areas shown as icons on kites (never words or letters), the number of areas not said; world: a kite day on a beach (hut, sand, an awning, sunset shore); ideas: does instruction make a difference, communicative competence, research paradigms; fixed on stills: the sun removed (it read as a blob beside the magnifier), the crowd of small figures moved into the chart card (it sat behind the colleague's head), the balance moved in from the frame edge, an arm pointing out of frame changed to a raise; fixed after the first render: the reel of string sat over the student's face (moved along the table) and the first kite faded too early, leaving the sky empty before the area kites; two full renders |
| course-sls-485 | done | 49.4 s | 7.82 MB | -14.1 LUFS; voice 14.7 dB over music (`MUSIC_GAIN = 1.6`); qa 0/0/0; freezedetect: none; speech check 0 mismatches ("SLS 485" written as "SLS-485", still two words); the first voicing ran to about 51 s, so s2 (the longest line, the course description) lost "different", "in the field" and "formally" and was re-voiced; world: a photographer's studio and darkroom (a pyramid of frames, red safelight and trays, an album table, the student's own classroom, a lawn at dusk); ideas: portfolios (alternative assessment), action research, the postmethod condition; fixed on stills: the rainy print enlarged and set aside onto the table, the cycle's marks shown from "classrooms" and pulsed on each word, the "reflect" mark redrawn as a thought bubble (it read as a letter C), the gift box, camera and children re-laid so nothing overlaps, the children slide in when the viewfinder opens, the built frame and the student moved in from the frame edges; one full render |

Shared changes: none to `kit/` or `engine/`; no app code changes. Scene changes, in new orders: 475: slide, hinge, tiles (from the
right), split; 480: peel (bottom-left), vertical blinds, wave; 485: curtain (as a darkroom curtain), shapeIris (a hexagonal lens
aperture), flip, fold. Instruments are all VCSL ones already listed in CREDITS.md (475: marimba, woodblock, strumstick, xylophone,
recorder, glockenspiel, bowed vibraphone, harp, vibraphone; 480: marimba, hard vibraphone, shaker, harp, recorder, harpsichord,
bowed vibraphone, vibraphone, nepal bells, triangle, glockenspiel; 485: marimba, harp, glockenspiel, bowed vibraphone, frame drum,
vibraphone, mbira, recorder, strumstick, woodblock; all with hand chimes and a harp run at the end). Each score is new (key, tempo,
progression and tune), not a copy of an earlier `score.py`. No English example words appear on screen in these three films (only
their titles and the end-title quotes).

In `sls-field-guide`: `npm run validate` (0 errors, the 5 known content warnings), `npx tsc --noEmit`, `npm test` (15 files, 276
tests) and `npm run build` pass. The browser suites (`npm run e2e`, `e2e:pwa`, `e2e:mutations`) were not run in this batch.
Nothing committed, pushed or deployed.

## Worlds used by all 21 course films (for any later film)

A neighbourhood afternoon (130), a museum visit (150), a covered market hall (170), an evening fair of machines (218), a bakery
morning (250), a harbour town under a lighthouse (280), a weaver's studio (301), a frozen lake and indoor rink (302), a forest summer
camp (303), a radio station on a hill (304), a weather station on a high meadow (311), a village post office (312), a desert canyon
(313), an undersea station and reef (318), a terraced orchard (408), an island bus route (430), a hot-air balloon meet (455), a bell
tower over a town square (460), a building site where a schoolhouse goes up (475), a kite day on a beach (480), a photographer's
studio and darkroom (485).

# Re-mix: SLS 430 gets its own score (December 2026)

`films/course-sls-430/score.py` was a copy of 408's (G major, 100 bpm, strumstick and harp tune over marimba bass, shaker). It now
has its own: A-flat major at 76 bpm in 4/4, a slow eight-bar vibraphone tune over harp broken chords on a low harp bass (no
marimba, strumstick, shaker, woodblock or recorder); the ride (from s2) adds a muted frame drum and an mbira figure, the library stop
(from s3) drops the drum, holds the chords on bowed vibraphone and rests the tune every other bar, the school stop (from s5) brings
the tune back doubled on mbira, and the end closes on a harp arpeggio, a vibraphone chord and hand chimes. Scene changes ring a
two-note harp figure (408: tubular bells). All instruments were already listed in CREDITS.md. Sections are keyed to the same
voice-line times, so nothing else changed.

Sound only: `film.js`, `vo/`, `out/events.json` and `out/video.mp4` were not touched and the picture was not re-rendered. Steps:
`engine/mix.py` (difference 8.2 dB at `MUSIC_GAIN = 1.6`, so 0.8: 14.2 dB), `core/render/mux.sh` on the existing `video.mp4` for a
new `out/master.mp4` (-14.1 LUFS), then, instead of `build.sh`'s two-pass video encode, the delivery file's H.264 stream copied from
the previous delivery file with the new master's audio encoded to AAC 112k and `-movflags +faststart`. The video stream is
byte-identical (same packet data, sizes and timestamps). Result: 41.87 s, 7.83 MB, -14.1 LUFS, true peak -1.2 dB, `moov` before
`mdat`; speech check 0 mismatches on the clips and on the voice cut from the final mix; `cues.json`, `.srt` and `.vtt` regenerate
byte-identical; poster, sheet and stills unchanged (they are picture only). `content/films.json` did not change.
To do the same for another film: `build.sh` with `SKIP_VIDEO=1` re-encodes the picture in its delivery pass; copying the old
delivery file's video stream as above avoids that.

# Accuracy fixes to two films (December 2026)

Two films changed one narration line each, with only that line re-voiced (the other clips are byte-identical) and the picture
re-rendered by `build.sh`. No changes to `kit/`, `engine/` or any other film.

| Film | Change | Length | Size | Notes |
|---|---|---|---|---|
| course-sls-302 | s4 now opens "And one theory you would explore holds that", so skill acquisition is voiced as a theory's claim (the concept's gist now attributes it too); every `wt('s4', i)` moved by six words and the s4 caption chunks were re-split | 43.4 s (was 41.2) | 7.77 MB | -14.1 LUFS; voice 11.4 dB over music; qa 0/0/0; freezedetect: none; speech check 0 mismatches; poster unchanged |
| course-sls-302 (second fix) | s3 now reads "Another, the Interaction Hypothesis, proposes that conversation drives learning: when understanding breaks down, ...", so the interaction idea is voiced as a hypothesis's claim ("proposes that", so it does not repeat s4's "holds that"); only s3 re-voiced (af_bella, 1.08; 8.81 s to 11.60 s); every `wt('s3', i)` moved by five words, the s3 caption chunks re-split; the learner now skates up to the stand and the vendor waves while the hypothesis is named (the longer opening was a freezedetect hit) | 46.2 s (was 43.4) | 7.75 MB | -14.1 LUFS; voice 11.3 dB over music; qa 0/0/0; freezedetect: none; speech check 0 mismatches; s1, s2, s4 clips and poster byte-identical (`poster.json` moved to 28.54 s, the same moment); films.json `seconds` 43 to 46 |
| teach-abroad-programs | t6 ("EPIK's eligibility page names ... as exempt from its TEFL certificate rule") replaced by "Some programs waive a teaching certificate for majors like this one. Check this year's rules."; the card now reads "Eligibility" with no program named, and its stamp says CHECK; one camera key moved so the stamp shows clear of the caption | 46.0 s (was 48.1) | 7.79 MB | -14.1 LUFS; voice 13.6 dB over music; freezedetect: only the end title's last moments, as before; speech check 0 mismatches; `qa.mjs` cannot run on this film (it predates `window.QA`); poster unchanged |

# Captions carry the course films' end-title note (December 2026)

The 21 course films end on a card reading "To see when SLS <n> is offered, check the current catalog or ask the department.",
but that sentence was in no caption. Each `films/course-sls-*/film.js` now pushes one more `cue` event after its spoken caption
chunks: that sentence (in two lines), from when the card comes in (`TSTART()`), or from the end of the last spoken caption if that
is later so two captions never overlap, to the end of the film (`DUR`). Cue events only feed `out/cues.json` (written by
`engine/mix.py`), from which `build.sh` writes the `.srt` and `.vtt`; nothing on screen draws them, so a rebuild keeps the
caption and the picture is unchanged. No video was re-rendered or re-encoded: for each film, `core/render/events.mjs` re-exported
`out/events.json` (identical but for the one new cue), `out/cues.json` was written from it as `engine/mix.py` writes it (the
spoken cues byte-identical to before), and `core/render/srt.py` and `engine/vtt.py` wrote `out/srt/` and `out/vtt/`, copied to
`sls-field-guide/media/films/`. The app builds its in-page cues from those `.vtt` files. Every `.mp4` is byte-identical (checked by
SHA-256). No changes to `kit/` or `engine/`.

# teach-abroad-programs: the caption no longer covers the card (December 2026)

From about 28.0 to 29.4 s the caption "Check this year's rules." sat on the eligibility card's own "This year's rules" line and
its CHECK stamp. Picture only, in `film.js`: the card floats 60 units higher (y -820, clear of the student's and the officer's
heads), the zoom to the certificate line stops at 1.3 instead of 1.55, and after it the camera pulls back in one long move to
(10, -610, 0.92) at the scene change (no middle key, because a camera that eases to rest made a new freezedetect hit at 27.9 s);
the scene-change zoom aims at y -620 to match. The whole card now sits above the caption band from 28.5 s until the scene change.
Stills every 0.25 s across 24.0 to 30.5 s (page renders) and 27.5 to 30.5 s (delivery file) checked. One full render by
`build.sh`; no line re-voiced (Kokoro af_heart clips untouched; speech check 0 mismatches on a copy of the clips, word timings
identical). 45.97 s (was 46.0), 7.78 MB, -14.1 LUFS, `moov` before `mdat`; freezedetect `n=0.003:d=0.5`: only the end title's last
moments, as before; `.srt`, `.vtt` and poster byte-identical. No changes to `kit/`, `engine/` or any other film.

# Community members as full characters in three films (December 2026)

A review found that in `immigrant-services-language-access`, `course-sls-130` and `course-sls-430` the communities described
were only simple "bean" figures in the background while staff, teachers and students were the full characters. Each film now
has community members drawn as full characters who act and speak. They are made with the kit's own `drawPerson`, through new
entries added to its `CAST` table from inside each film's `film.js` (`import { CAST } from './kit/cast.js'; CAST.<id> = {...}`:
skin, hair colour, one of the existing hair styles, glasses, top, cardigan or sweater). `kit/` and `engine/` are unchanged.
Speech stays abstract marks; no Pidgin was added. Narration, captions, music and scene order unchanged; no clip re-voiced
(every `vo/*.wav` byte-identical; speech check 0 mismatches on a copy of the clips). One full render each by `build.sh`.

| Film | Who now acts | Length | Size | Notes |
|---|---|---|---|---|
| immigrant-services-language-access | a neighbour (dark bob, blue sweater) explains her needs at the gate (1.0-5.0 s), her case at the desk (12.3-15.6 s) and reads, points to and asks about her notice at the fence, answered by the coordinator in her marks (17.0-21.7 s); an elder (grey hair, glasses, olive cardigan) speaks the community language first at the harvest table (26.4-28.3 s) and talks with the student through the year (41.2-43.5 s) | 47.9 s (unchanged) | 7.81 MB | -14.1 LUFS; voice 17.4 dB over music; qa 0/0/0; freezedetect none; srt, vtt, cues byte-identical; poster regenerated (19.5 s is the fence) |
| course-sls-130 | the grandmother on the porch speaks first (from 3.1 s); two plantation workers in straw hats walk in and talk, she speaks and he answers (8.5-10.7 s), two simple figures behind | 44.8 s (unchanged) | 7.81 MB | -14.1 LUFS; voice 14.7 dB over music; qa 0/0/0; freezedetect none; the cane-to-schoolyard change starts on "grew" (about 0.7 s later) to give the exchange room; srt, vtt, cues byte-identical; poster regenerated (7.0 s is the porch) |
| course-sls-430 | the two neighbours at the library stop (grey-haired man, plum cardigan; woman with a brown bob, orange sweater) talk while the student records (19.7-21.5 s), and each of the four Pidgin data cards comes out of its speaker's own bubble on its way to the board (25.2-26.9 s) | 41.9 s (unchanged) | 7.83 MB | -14.1 LUFS; voice 14.2 dB over music; qa 0/0/0; freezedetect none; srt, vtt, cues and poster byte-identical |

Copied to `sls-field-guide/media/films/`: the three mp4s and the 130 and immigrant-services posters. `content/films.json` unchanged.

# hawaiian-immersion: why and who, and a climb instead of a gate (December 2026)

A sociolinguistics-focused review of this film found three problems; the three that need no outside people were fixed. Details and
sources: `films/hawaiian-immersion/FACTS.md`, "Revision, December 2026". No changes to `kit/`, `engine/` or any other film.

- New line h1b after the hook, in a new history scene: "An 1896 law banned teaching in Hawaiian. From 1984, Hawaiian families and
  educators brought it back." (concept `hawaiian-language-revitalization`). An old schoolhouse's door shuts and gets a wordless
  notice; the camera pans to a new school signed "Pūnana Leo", where an elder, a parent with a child and an educator (full
  characters, three cast entries added from this film's `film.js`) open the door and talk comes out. The years are voiced from
  hyphenated words ("eighteen-ninety-six") so the voiced and shown texts have the same word count; written as digits
  ("1896") Kokoro said "one thousand eight hundred ninety-six".
- Cut to stay under 50 s: the spoken title h2 and its title scene (the title stays on the end card and poster), and ", at UH Manoa
  and UH Hilo" from h6 (the names stay on the program cards, so no Hawaiian place name is voiced any more).
- The gate at "high proficiency in Hawaiian" is now a staircase of page-stacked steps up to a school; the student climbs, the next
  steps rise as she needs them, a teacher reaches out from the top and a colleague at the foot talks her up; h5 unchanged. Its
  school and license card carry no words.
- "ʻŌlelo Hawaiʻi" (from the removed title scene) now heads the teacher's own materials in the materials scene.
- Re-voicing by hand: `core/tts/tts.py` voices every line in the file it is given and rewrites `dur.json`, and `asr_check.py`
  rewrites `words.json`, so the two lines were voiced in a scratch folder and only their clips and entries merged into `vo/`
  (h1, h3, h4, h5, h7, h8 byte-identical; `h2.wav` deleted). `build.sh` then found every clip present and voiced nothing.
- `qa.mjs`: 0 overlaps, 0 double captions; label echoes 268 before, 135 after, all from the film's original word tags (it predates
  the echo rule); none from the new or changed labels.
- Result: 49.53 s (was 47.6), 7.78 MB (was 7.76), -14.1 LUFS (unchanged), voice 11.6 dB over music (was 11.7; `MUSIC_GAIN`
  unchanged), `moov` before `mdat`; freezedetect `n=0.003:d=0.5`: no still stretch; speech check 0 mismatches on a copy of all
  eight clips (word timings identical to `vo/words.json`). One full render by `build.sh`. Poster moved from 30.8 s to 13.2 s (the
  family opening the Pūnana Leo door, all below the title panel) and redone without a re-render; stills now 3.8, 13.2, 27.5 s.
  Copied mp4, vtt, srt and jpg to `sls-field-guide/media/films/`; `content/films.json` "seconds" 48 -> 50 (nothing else there).

- course-sls-475 (December 2026, accuracy fix): s4 was "Another: learners can do more with skilled help than alone, and good help is tuned to that gap, then gradually withdrawn as they take over" (unattributed); it is now "Another, from sociocultural theory: learners can do more with skilled help than alone, and good help fits that gap, then fades as they take over", following the `zpd-scaffolding` gist without naming scholars ("holds that" was cut: with it the film ran to about 50.1-50.4 s). Only s4 re-voiced (af_bella, speed 1.08; 8.9 s, was 7.7); s1, s2, s3, s5 byte-identical; speech check 0 mismatches. `film.js`: s4 word references and caption chunks moved to the new words, and the arch scene's pier courses now drop into place over 0.6 s (the first render held still for 1.3 s during the longer opening). Two full renders. 49.57 s (was 48.4), 7.79 MB, -14.0 LUFS, voice 15.1 dB over music, `moov` before `mdat`; qa 0/0/0; freezedetect none; srt/vtt regenerated (closing-line cue kept); poster byte-identical (9.3 s, before s4). `content/films.json` seconds 48 to 49; mp4, vtt, srt copied to `sls-field-guide/media/films/`.

# hawaiian-immersion: h5 says "climb", not "gate" (December 2026)

- h5 now reads "High proficiency in Hawaiian is the real climb, and public schools also need a teaching license." (was "...the
  real gate, ..."), to match the staircase and drop the keeping-out sense. One word changed, 16 words as before, so word indices
  and caption chunks (4, 4, 4, 4) are unchanged. Paraphrase of the entry's "real gate" recorded in `films/hawaiian-immersion/FACTS.md`.
- Only h5 re-voiced (Kokoro af_bella, speed 1.05) in a scratch folder and merged by hand (clip, `dur.json` 5.926 -> 6.096 s,
  `words.json` h5 entry); h1, h1b, h3, h4, h6, h7, h8 byte-identical. `build.sh` voiced nothing. Speech check on a copy of all
  eight clips: 0 mismatches, word timings identical to `vo/words.json`.
- The first render had a 0.5 s still stretch at 24.4 s (the climb camera eased to rest on a middle key); `climbCam` is now one
  long move (end key -10, -295, .93). Two full renders.
- Result: 49.70 s (was 49.53), 7.79 MB (7,790,984 bytes; was 7,784,158), -14.1 LUFS master (delivery file measures -14.3, as
  before), voice 11.3 dB over music (was 11.6), 1080x1920, `moov` before `mdat`; freezedetect `n=0.003:d=0.5`: none; `qa.mjs`
  0 overlaps, 0 double captions, 136 label echoes (135 before), all from the original word tags, none from the h5 scene.
  Poster (13.2 s) byte-identical. Copied mp4, vtt and srt to `sls-field-guide/media/films/`; `content/films.json` unchanged (50).
