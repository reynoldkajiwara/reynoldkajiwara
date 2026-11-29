# Credits

*Below the Waterline*, a vertical Short for the Aʻo study app (Second Language Studies).

## Toolkit

- **Lemo-Opuscar by Lemomo (LemoLab)**, https://github.com/lemomo-ai/lemo-opuscar . No preset style of the library is used:
  the look was designed for this film. The film uses the library's `core/` tools from a local copy of the library: frame-by-frame
  rendering in headless Chromium, Kokoro voice, speech check (word timings), sampler, sound effects (`core/audio/sfx.py`),
  subtitles, contact sheet and mastering. `film/engine/mix.py` is adapted from the mix of this repository's Scale Zoom films,
  which was itself adapted from the library's demo code; the library's code is MIT-licensed (notice in
  `film/engine/LICENSE-MIT.txt`). Its licence says films made with it belong to their maker. No part of the library's
  documentation is copied here.
- Style references (principles only, studied from public descriptions, not copied): the explainer tradition of studios such as
  Kurzgesagt, and well-made explainer Shorts. No characters, illustrations, scenes, script wording, logos or names from any of
  them are used. See `STYLE-ANALYSIS.md`.
- All shapes (iceberg, sea, sky, badges, icons, tiles) are drawn in Canvas 2D code in `film/film.js`. No image or video
  generation, no stock footage, no photographs.

## Voice

- Narration: **Kokoro-82M** (kokoro-onnx), voice `af_heart`, run offline. Model and voices by hexgrad, Apache License 2.0
  (https://huggingface.co/hexgrad/Kokoro-82M); ONNX runtime package from https://github.com/thewh1teagle/kokoro-onnx (MIT).
- Speech check and word timings for the captions: faster-whisper (MIT) with the Whisper `small.en` model (MIT), offline.

## Music and sound

- Samples (CC0 1.0): **Versilian Community Sample Library** (Versilian Studios), https://github.com/sgossner/VCSL :
  marimba, vibraphone, bowed vibraphone, glockenspiel, harp, hand chimes, suspended cymbal.
- Sound effects (pops, whooshes, splash, bubbles): synthesized in code. No recorded effects.

## Font

- **Jost** by The Jost Project Authors (https://github.com/indestructible-type/Jost), SIL Open Font License 1.1, from
  https://github.com/google/fonts/tree/main/ofl/jost . Licence text: `film/fonts/Jost-OFL.txt`.

## Content

Every factual statement comes from the app's verified entry `linguistic-interdependence-cup`; `FACTS.md` lists each one with the
field it comes from. Cost: nothing. No paid service, no API key, no online voice.
