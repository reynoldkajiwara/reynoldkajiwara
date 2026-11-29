# Pathway films

Short vertical films (1080 x 1920, 30 fps, H.264 + AAC, under 8 MB) for the Aʻo study app's Pathways tab. Each film has a
small original cast, camera moves and designed scene changes, and is drawn entirely in code. Rebuilding one costs nothing.

| Path | What it is |
|---|---|
| `out/<id>.mp4` | the films, named by pathway id: `teach-abroad-programs`, `language-assessment`, `adult-esl-us`, `k12-multilingual-learners`, `hawaiian-immersion`, `language-revitalization-documentation`, `efl-career-abroad`, `k12-world-languages`, `corporate-training`, `curriculum-materials-publishing`, `language-learning-technology`, `translation-localization`, `nlp-ai-language-data`, `ux-research-content-design`, `language-program-administration`, `interpreting`, `international-education`, `academic-advising-student-affairs`, `government-language-work`, `immigrant-services-language-access`, `speech-language-pathology`, `graduate-school-research` (all 22 pathways now have a film) |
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
