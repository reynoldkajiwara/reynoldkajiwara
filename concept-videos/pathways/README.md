# Pathway films

Short vertical films (1080 x 1920, 30 fps, H.264 + AAC, under 8 MB) for the Aʻo study app's Pathways tab. Each film has a
small original cast, camera moves and designed scene changes, and is drawn entirely in code. Rebuilding one costs nothing.

| Path | What it is |
|---|---|
| `out/<id>.mp4` | the films, named by pathway id: `teach-abroad-programs`, `language-assessment`, `adult-esl-us`, `k12-multilingual-learners`, `hawaiian-immersion`, `language-revitalization-documentation`, `efl-career-abroad`, `k12-world-languages`, `corporate-training`, `curriculum-materials-publishing`, `language-learning-technology`, `translation-localization`, `nlp-ai-language-data`, `ux-research-content-design`, `language-program-administration`, `interpreting`, `international-education`, `academic-advising-student-affairs`, `government-language-work`, `immigrant-services-language-access`, `speech-language-pathology`, `graduate-school-research` (all 22 pathways now have a film) |
| `out/course-sls-<n>.mp4` | course films (from November 2026), one per course in `sls-field-guide/content/courses.json`, named `course-<course id>`; all 21 courses now have a film; see "Course films" below and PROGRESS.md |
| `out/vtt/<id>.vtt`, `out/srt/<id>.srt` | captions (also burned into the picture as kinetic captions) |
| `out/posters/<id>.jpg` | poster for the video player (1080 x 1920 JPEG, under 200 KB) |
| `out/sheets/`, `out/stills/` | 12-frame contact sheets and full-size stills |
| `films/<id>/` | one film: `film.js` (the picture as a function of time), `vo/lines.json` (narration), `score.py`, `poster.json`, `FACTS.md` |
| `kit/` | the shared character, camera, transition and caption modules, and the fonts |
| `engine/` | the mixer and the WebVTT writer |
| `TOOLKIT-RESEARCH.md`, `CREDITS.md` | tools considered, and every tool, font and sample with its license |

## Rebuild

You need Node 20+, ffmpeg 7+ first on `PATH`, a headless Chromium, and a local copy of
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) with its voice tier (Kokoro), the Whisper `small.en` model and the
VCSL samples (setup as in `../shorts/README.md`). Then, from the repository root:

```sh
LIB=~/lemo-opuscar PLAYWRIGHT_CHROME=/path/to/chrome sh concept-videos/pathways/build.sh teach-abroad-programs
```

`build.sh` voices any line without a clip, runs the speech check, renders the picture (about 2 minutes on 4 CPUs),
mixes score, effects and voice, masters to -14 LUFS, encodes a two-pass delivery file under 8 MB, writes the `.srt` and
`.vtt`, the poster and the contact sheet. Set `SKIP_VIDEO=1` to redo only sound and delivery.

## Add a pathway film

1. Read the entry: `node -e 'console.log(require("./sls-field-guide/content/pathways.json").find(p=>p.id==="<id>"))'`.
   Write the arc (hook, the work, getting in, an honest limit, first steps) using only its fields, and start `FACTS.md`.
2. Copy the film folder for the look you want: `films/teach-abroad-programs/` (glowing gradients, deep palette, Jost) or
   `films/language-assessment/` (cut paper with shadows, characters on twos, Fraunces). Rename it to the pathway id.
3. Edit `vo/lines.json` (`text` is what the voice says; add `show` when the screen spelling differs, as for Hawaiʻi, and
   `asr` when the speech check hears a name differently). Delete old `vo/*.wav`.
4. In `film.js`: set `GAP` (pauses before lines), `CAP` (words per caption chunk and accent colors; they must add up to
   each line's words), `TR` (scene changes) and one function per scene. Time actions with `wt(lineId, wordIndex)` so
   they land on the spoken word.
5. Set `poster.json` (`t` for the poster frame, `stills` for review stills), run `build.sh <id>`, then look at the sheet.

## The character module (`kit/cast.js`)

`drawPerson(g, id, pose, t, look)` draws one of three original characters: `student`, `mentor` (a teacher in the first
film, a test developer in the second) and `colleague` (an officer, then a rater). `look` is `'glow'` (gradient-lit) or
`'paper'` (flat cut paper whose parts cast small shadows on each other). The pose is plain data:

- placement: `x`, `y` (the point between the feet), `s` (scale), `turn` (-1 to 1, a 2.5D head and body turn), `lean`, `sit`
- face: `gaze` [x, y], `tilt`, `expr` (`neutral`, `curious`, `pleased`, `unsure`), `talk` (lip flap), `blink`
- body: `armL` and `armR` (`rest`, `wave`, `point`, `hold`, `hip`, `raise`, `think`, `type`, `open`, `present`), `walk`
  `{ph, amt}`, `squash` (+ squash, - stretch), `hop`
- `prop`: `book`, `tablet`, `mic`, `paper`, `card` (with `text`), `diploma`, held in one hand or both

Expressions and gestures can be timelines: `states(t, [[t0, 'rest'], [t1, 'wave']])` blends between them. Arms are solved
with two-bone inverse kinematics toward each gesture's hand target, and every gesture change overshoots and settles. On
its own, from `t`, the module adds breathing, automatic blinks (sometimes double), small eye darts, a sway and an idle
head bob, so a character is never frozen. It returns anchors (`head`, `mouth`, `handL`, `handR`) for attaching speech
bubbles or props. For a stop-motion feel, pass `onTwos(t)` (12 poses a second) as the paper film does.

## Camera and transitions (`kit/camera.js`)

`camAt(t, keys)` gives a camera `{x, y, z, r}` eased between keys. `follow` and `handheld` add tracking and a breathing
drift, and `layer(g, cam, W, FY, depth)` sets up a parallax layer (depth below 1 is farther, above 1 is nearer). Scene
changes composite two scenes rendered offscreen: `iris` (a match cut that opens from a shape both scenes share),
`whip` (horizontal or vertical, with motion blur peaking at the fastest frame), `fillWith` (an object grows past the frame
and its color becomes the next scene's ground), `tornWipe` and `pageTurn` (for the paper look).

## Captions (`kit/captions.js`)

Phrases of two to five words pop in, each word lights as it is spoken (timings from the offline speech check), and accent
words take a color. They stay inside the area every Shorts, Reels and TikTok player leaves clear (y 288 to 1248, x 120
to 888). `glow` draws white type with a dark outline. `paper` draws ink on strips of paper tape.

## The paper kit (`kit/paper.js`) and the caption check (`engine/qa.mjs`)

The four films after the first two are built on `kit/paper.js`: paper shapes with a stronger fibre texture, a light grain
over the frame, near-layer fillers (plants, books, mugs, chair backs, sheets, paper children) so the bottom third is never
empty, more scene changes (`fold`, `deal`, `scissorIris`, `slide`), and closed-form springs (`SPR.text` damping 1.0,
`SPR.card` 0.8, `SPR.body` 0.5). Their floor sits low in the frame and captions sit in a slot above the cast (y 400).
`person()` records each character's box on screen; from the library root, `node <this folder>/engine/qa.mjs films/<id> .1`
steps through a film and lists any frame where the caption box meets a character. Their sound events land one frame after
the picture event they belong to.

## Clean captions and the label check (fifth batch)

The four films from `efl-career-abroad` on draw captions with `drawCaptionsClean` (`kit/captions.js`): one caption at a
time, each line and its paper strip fading in and out as one piece, the old one gone before the new one starts. Their
titles are shown in silence before the first line, so no on-screen words sit beside the caption that says them, and
`engine/qa.mjs` now also lists label echoes (an on-screen label sharing a word with the caption showing) and frames with
more than one caption. New scene changes in `kit/paper.js`: `blinds`, `strips`, `roll`, `shapeIris`, `peel`.

## Sixth batch: four tech-flavoured films

`language-learning-technology`, `translation-localization`, `nlp-ai-language-data` and `ux-research-content-design` are
neighbours in subject, so each has its own world: a bright city day out of doors, a river town and its water, a hilltop at
night, and the public places where people meet a product (station, clinic, bank, office). Interfaces, scripts, code and
maths are drawn as icons, abstract marks and symbols, never words. New scene changes in `kit/paper.js` (additive; older
films do not use them): `tiles` (a grid of squares flipping), `cube` (a turning paper box), `clockWipe` (a hand sweeping
round a point), `barnDoor` (two doors swinging open), `crumple` (the frame balled up and tossed) and `wave` (water rising).

## Seventh batch: four serve-family films

`language-program-administration`, `interpreting`, `international-education` and `academic-advising-student-affairs` are three
campus and office jobs and one spoken-language job, so each has its own world: a theatre (keeping a show staffed, sold and
running), rooms split into two colour fields with the interpreter on the seam (unlike the river town of
`translation-localization`, there is no water and no page), air travel at the turn of the day, and a giant board game whose
track leads to graduation. On their end titles the note sits on an opaque panel, and where a busy prop is behind it, the prop
fades as the title comes in. New scene changes in `kit/paper.js` (appended; older films do not use them): `curtain` (stage
drapes close and open), `split` (the frame splits at the middle and its halves slide apart), `flip` (the whole frame turns
like a card), `zoomThrough` (a push into a point of the frame) and `hinge` (the next frame swings down like a sign).
Cameras that eased to rest on a middle key produced still stretches, so these films use one long slow move per scene.

## Eighth batch: the last four films

`government-language-work`, `immigrant-services-language-access`, `speech-language-pathology` and `graduate-school-research`
complete the set: every one of the app's 22 pathways now has a film. Each has its own world, none used before: a railway
through snowy mountains (three tracks for three kinds of job, barrier gates at a pass, a coastal branch line for the one
exception), a community garden through a growing year (a vine pergola, a potting shed, a fence of notices in many kinds of
marks), a pop-up book open on a desk (each place stands up from the gutter as its page arrives), and an archaeological dig
through one long day (finds in a grid, a trench of layers, a stone arch of doors, a deep shaft). Clients and neighbours are
drawn as people taking part, speech is abstract marks only, and no flag or emblem of any real country or agency appears (the
hospitals carry a plain heart). New scene changes in `kit/paper.js` (appended; no earlier film uses them): `flurry` (a snow
squall thickens and thins) and `gust` (a gust of paper leaves).

## Course films (from batch 1 of 6)

The app's 21 courses (`sls-field-guide/content/courses.json`) get a film each, in six batches, made with the same kit, engine
and `build.sh` as the pathway films. A course's id is the slug of its code, as in its route (`#course-sls-130`): `SLS 130` is
`sls-130`, so its film id, folder and files are `course-sls-130` (`films/course-sls-130/`, `out/course-sls-130.mp4`), and its
`content/films.json` entry has `"kind": "course"`, `"ref": "sls-130"`, `"look": "cut-paper short"`. The app shows a course film
on the course page, placed as on a pathway page, with a "Film, 45 seconds" marker on its row in the course list.

The rules for a course film's content differ from a pathway film's, because a course entry is short:

- State only what the entry says (`code`, `title`, `about`) and, for ideas, what the concepts it links to say. Never state
  instructors, terms or schedules, prerequisites, credits, focus designations, grading or workload (the entries hold none).
- Build the film around what the course is about: say the code, then two or three ideas from its linked concepts, shown
  concretely. "One idea you would explore", never a promise ("you will master").
- The end title gives the code and title, a line from the description, and "To see when SLS <n> is offered, check the current
  catalog or ask the department." The note sits on an opaque panel that drops in with the note already written, so it reads
  from its first frame, and the title strips keep a slight drift so the last seconds are not a frozen hold.
- `FACTS.md` maps every narrated and on-screen claim to the entry field or concept file it comes from, and records paraphrase.
- Hawaiian words keep their ʻokina and kahakō on screen; Pidgin is shown with respect as a language, never as dialogue for the
  voice (see `films/course-sls-130/FACTS.md`).

Stills for review: from the library root, `node core/render/still.mjs <film> <t> ... --size 1080x1920 --out <dir>` (the size
flag matters: the default is landscape and squashes the frame).

### Course films, batch 2 (SLS 218, 250, 280, 301)

Four more course films, each in its own world, none used before: an evening fair of machines (SLS 218: a wheel of language
technologies, a weighing stall for pros and cons, a project tent, a fortune-machine tutor and two screens as a tool), a bakery
through one morning (SLS 250: learning, using and maintaining as shaping dough, selling across the counter and feeding a starter
jar; a menu board whose heading card changes for each offering, carrying abstract marks only, because the entry names no theme),
a harbour town under a lighthouse (SLS 280: a town of many kinds of mark, a fog of rumour cleared from a stack of evidence, a
ferry conversation that switches mark at a joint) and a weaver's studio (SLS 301: four stations for sound, words, sentences and
discourse; morpheme beads; a learner's cloth with a rule of its own; "goed" as a clue). SLS 250 is a topics course, so its film
names no theme and introduces its ideas as "ideas linked to this course". The only English examples on screen (SLS 301) are the
concept files' own. No changes to `kit/` or `engine/`.


### Course films, batch 3 (SLS 302, 303, 304, 311)

Four more course films, each in its own world, none used before: a frozen lake and its small indoor rink through a winter day
(SLS 302: a warming hut settling onto new foundations, a learner surrounded by talk on the busy lake, a rink board comparing
what the two places supply, an order at a cocoa stand that breaks down and is mended, and a rule card put away as the skating
becomes fast and automatic), a forest summer camp (SLS 303: a signpost of many ways of teaching, a lesson spoken round the
campfire, speech bubbles that become stepping stones to a flag, a recast and a prompt on the dock at sunset, and a cabin where a
question-answer-feedback loop gives way to pair and group talk), a radio station on a hill through an evening (SLS 304: four
meters for the four themes, a wall of call-in windows, a hallway where faintly tinted visors tie two guests' ways of talking to
tags and a door opens for one of them, and a dial the host turns to fit each caller), and a weather station on a high meadow
(SLS 311: readings that gather as dots and are read as a range, a medal that will not stick to the instrument while pillars of
evidence and theory hold up a reading and the decision taken from it, and a ribbon that washes back from the test to the
lesson). No English word appears in these four films except their titles; speech is abstract marks. In SLS 304 the two guests are
drawn alike, so that the only difference between them is how they talk, and no language, accent or group is named or shown. No
changes to `kit/` or `engine/`.


### Course films, batch 4 (SLS 312, 313, 318, 408)

Four more course films, each in its own world, none used before: a village post office through a day (SLS 312: letters opened
and cards written at the counter, a wall of pigeonholes surveyed and a parcel re-wrapped to fit, one short letter studied under a
magnifier beside a sack of easy postcards read for pleasure, and a writing room where a copy is stamped from a model, drafts pass
back and forth, and a board shows how three kinds of letter are shaped), a desert canyon through a day (SLS 313: arcs crossing
from the rim, a big drum remade to fit the student's hands, a voice that falls into grouped pebbles beside a thought bubble of
context, and a rope bridge where the student's own bold pattern of speech is understood while a plain stencil is set aside), an
undersea research station by a reef (SLS 318: media as signs, a course path and an app screen in the design lab, a collage of
video, image and link tiles beside one printed page, and a submarine dock where the student picks a route and pushes aside a
stop card) and a terraced orchard through a season (SLS 408: trees of many fruit colours, a packing shed with windows on a second
and a foreign language context, a nursery where one young tree loses its first branch and another keeps both, and a cut-away of
the hill where two branches share one root ball). Languages are colours and marks; no language, flag, country or group is named
or shown. No English word appears in these four films except their titles and the end-title quote. No changes to `kit/` or
`engine/`.


### Course films, batch 5 (SLS 430, 455, 460)

Three more course films, each in its own world, none used before: an island bus route through a day (SLS 430: a bus whose sign lights
an hourglass, a magnifier and a chalkboard for the history, description and teaching of Pidgin and Creole English in Hawaiʻi; a ride
whose windows show the topics as speech marks; a library stop where recordings become the concept file's four Pidgin sentences,
sorted on the timetable board by their word for "not"; and a school stop where a child's home-language bubble is the base a second
one is built on), a hot-air balloon meet on a plain (SLS 455: a screen on a tripod for the hybrid course, five balloons for the five
topics, a tethered basket given a job card and a tool only when needed, an altimeter read in flight and a rosette on landing, and an
evening glow where a lesson is drawn up as a blueprint) and a bell tower over a town square (SLS 460: bells whose sound spreads and
then lights in a pattern, a ringing room for presenting and tutoring, two hand bells for "light" and "right", a thick and a thin rope
of word pairs, and a dusk square ringing strong and weak beside "REcord" and "reCORD"). SLS 430 is a neighbour of SLS 130 and uses a
different world and different ideas; Pidgin is shown only as the concept file's own sentences, as data with a grammar, and never
voiced. The English words on screen in SLS 460 are only its concept files' examples. No changes to `kit/` or `engine/`.


### Course films, batch 6 (SLS 475, 480, 485)

The last three course films, so every one of the app's 21 courses now has a film. Each has its own world, none used before: a
building site where a new schoolhouse goes up (SLS 475: the student arrives at the gate and is handed a book by her mentor teacher,
a blueprint and a real wall meet where a beam is lowered onto its line, a toolbox of tools from other courses, a clipboard tally of
who talks, the questions and how errors are handled, an arch built over wooden centering that is taken away piece by piece, and a
sign allowing only one colour of speech taken down while the children's own colours hold up the new one), a kite day on a beach
(SLS 480: a kite whose face changes as it climbs for a variable-topic course, a kite with an icon for each area the entry names, a
coached kite that climbs faster and higher than one on the wind alone, a kite built from a frame, a tail chosen for the wind, a line
of linked speech bubbles and a knot worked loose, and three researchers at sunset with a chart of many figures, a magnifier over a
few and a balance), and a photographer's studio and darkroom (SLS 485: a pyramid of framed prints with a capstone set on top, prints
of the major coming up under a red light, a values card, three lenses and a portfolio case, a portfolio of a plant growing print by
print with one rainy print set aside and a card of criteria, a ring of plan, act, observe and reflect round the student's own class,
and a box of "one best method" that opens empty while she builds a frame to fit her own students and setting). SLS 480 is a topics
course, so its film names no theme; its areas are icons on screen, never words or letters, and its ideas are "ideas linked to this
course". Languages are colours and marks; no language, flag, country or group is named or shown, and no English word appears on
screen except the titles and the end-title quotes. No changes to `kit/` or `engine/`.
