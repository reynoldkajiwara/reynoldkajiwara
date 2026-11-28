# Credits

Three short teaching films for the Aʻo study app (Second Language Studies):
*The Long Way Down a Sentence*, *Three Circles* and *Below the Waterline*.

## Style and toolkit

- **Lemo-Opuscar by Lemomo (LemoLab)**, https://github.com/lemomo-ai/lemo-opuscar . The films are made in its
  **Scale Zoom Explainer** style (slug `flat-space-explainer`) and adapt its style and code: the flat drawing helpers, the camera and
  easing helpers, the next-stop ring, the sight line, the dive through a ring and the mix are adapted from the style's demo code
  (`engine/flat.js`, `engine/kit.js`, `engine/mix.py`); the render, voice, speech-check, sampler, sound-effect, subtitle,
  reading-time and mastering tools are the library's own `core/` tools, run from a local copy of the library. The library's code is
  MIT-licensed; the notice is in `engine/LICENSE-MIT.txt`. Its licence says films made with it belong to their maker. No part of the
  library's documentation is copied here.
- The guide (a speech bubble whose eye is a zoom lens), the levels, the shots and the scores were drawn and written for these films.

## Voice

- Narration: **Kokoro-82M** (kokoro-onnx), voice `af_bella`, run offline on this machine. Model and voices by hexgrad, Apache License 2.0
  (https://huggingface.co/hexgrad/Kokoro-82M); ONNX export from https://github.com/thewh1teagle/kokoro-onnx (runtime MIT).
- Speech check: faster-whisper (MIT) with the Whisper `small.en` model (MIT), offline.

## Music and sound

- Samples (CC0 1.0): **Versilian Community Sample Library** (Versilian Studios), https://github.com/sgossner/VCSL : vibraphone,
  bowed vibraphone, marimba, xylophone, glockenspiel, harp, hand chimes, triangle, suspended cymbal. Credit is not required by the
  licence and is given gladly.
- Sound effects: synthesized in code by the library's `core/audio/sfx.py` and `engine/mix.py`. No recorded effects.

## Fonts

- **Jost** by The Jost Project Authors (https://github.com/indestructible-type/Jost), SIL Open Font License 1.1, from
  https://github.com/google/fonts/tree/main/ofl/jost . Licence text: `fonts/Jost-OFL.txt`.

## Content

Every factual statement comes from the app's verified entries; each film's `FACTS.md` lists them with the entry field they come from.

No image or video generation, no stock footage, no paid service: every picture is drawn in code (SVG) and rendered locally.
