# Scale Zoom films

Three short teaching films (1080 x 1350, 30 fps, H.264 + AAC) in the Scale Zoom Explainer style of
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar), drawn entirely in code. Free to rebuild: no paid service, no API key.

| Folder | Film |
|---|---|
| `01-long-way-down-a-sentence/` | from a whole text down to one sound |
| `02-three-circles/` | Kachru's three circles, zooming out |
| `03-below-the-waterline/` | Cummins's dual iceberg, diving down |
| `engine/` | shared code: drawing (`flat.js`), toolkit and guide (`kit.js`), mix (`mix.py`), the build (`build.sh`) |
| `out/` | the films, `srt/` subtitles, `sheets/` contact sheets |

Each film folder holds `index.html` (the page), `film.js` (the whole timeline), `score.py` (its music), `vo/lines.json`
(narration text and subtitle chunks), `FACTS.md` (every statement and its source entry), `TREATMENT.md` and `build.sh`.
`engine` and `fonts` inside a film folder are links to the shared folders.

## Rebuild a film

You need Node 20+, Python 3.11+, **ffmpeg 7+ first on PATH** (Ubuntu's 6.1 is too old for the library's mastering step), and a
local copy of Lemo-Opuscar with its tools installed:

```sh
git clone https://github.com/lemomo-ai/lemo-opuscar ~/lemo-opuscar
cd ~/lemo-opuscar
sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice    # npm packages, a Python venv, Kokoro + its model
sh tools/fetch.sh instruments vcsl                           # the CC0 sample library the scores use
```

Then, from anywhere:

```sh
LIB=~/lemo-opuscar sh concept-videos/scale-zoom/01-long-way-down-a-sentence/build.sh
```

The build makes any missing narration clips (delete a `vo/<id>.wav` to remake it), checks every line with speech-to-text,
renders the frames in headless Chrome, writes the score and the mix, masters to -14 LUFS, writes the `.srt`, checks label reading
times (`<film>/out/readcheck.txt`) and saves a 9-frame contact sheet. On a machine with a preinstalled Chromium, point the renderer
at it with `PLAYWRIGHT_CHROME=/path/to/chrome-headless-shell`. Review stills without a full render:

```sh
cd ~/lemo-opuscar && node core/render/still.mjs <film folder> 3 12.5 30 --size 1080x1350
```

Subtitles are burned into the picture; the `.srt` files sit in `out/srt/` so that players that load a same-named subtitle file
beside the video do not show every line twice.

## Add a film

1. Copy a film folder (02 is the simplest: one world, one camera) and rename it; keep the `engine` and `fonts` links.
2. Write `vo/lines.json`: one line per sentence, `text` for the voice (numbers spelled out), `sub` for the on-screen chunks
   (one line each, about 45 characters at most), `asr` only when the speech check spells a word differently.
3. Write `FACTS.md` first: every statement must come from a verified app entry.
4. Run the build once to make the voice; read the durations in `vo/dur.json` and set the start of each line in `VO_AT` in
   `film.js`, then draw the scenes as functions of time `t`.
5. Write `score.py` (a `score(E, ev, dur)` function; instruments from VCSL) and run `build.sh` with your output name.
