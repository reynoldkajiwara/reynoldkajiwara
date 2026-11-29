# Shorts

A vertical explainer Short (1080 x 1920, 30 fps, H.264 + AAC) for the Aʻo study app, made in the craft tradition of
high-end animated science explainers: deep glowing gradients, rounded geometric shapes, layered depth, constant gentle motion,
a continuous camera and big kinetic captions. Everything is drawn in code and rendered locally; it costs nothing to rebuild.

| Path | What it is |
|---|---|
| `out/below-the-waterline-short.mp4` | the film |
| `out/srt/below-the-waterline-short.srt` | its captions as subtitles (the captions are also burned into the picture) |
| `out/sheets/`, `out/stills/` | a 12-frame contact sheet and full-size stills |
| `STYLE-ANALYSIS.md` | what makes the style work, and where the earlier Scale Zoom films fell short |
| `FACTS.md` | every statement and the app entry field it comes from |
| `CREDITS.md` | toolkit, voice, samples, font and licences |
| `film/` | the source: `film.js` (the whole picture as a function of time), `index.html`, `vo/` (narration lines, clips, durations, word timings), `score.py`, `engine/mix.py`, `build.sh` |

## Rebuild

You need Node 20+, Python 3.11+, ffmpeg 7+ first on PATH, a headless Chromium, and a local copy of
[Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) with its voice tier and the VCSL samples installed (see
`../scale-zoom/README.md` for those setup commands). Then:

```sh
LIB=~/lemo-opuscar PLAYWRIGHT_CHROME=/path/to/chrome-headless-shell sh concept-videos/shorts/film/build.sh
```

To change the narration, edit `film/vo/lines.json`, delete the matching `film/vo/<id>.wav`, and adjust the caption chunks in
`CAP` in `film/film.js` (words per chunk and accent colors) so they still add up to the line's words. Timing follows the voice
automatically.
