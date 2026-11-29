# Project skills

Third-party animation skills copied in on 2026-11-29 so they load in Claude sessions on this repository.
Each keeps its own licence (see `_licenses/`). They were read for safety before copying; none of their
code was run during installation.

| Skills | Source | Licence |
| --- | --- | --- |
| `hyperframes`, `hyperframes-cli`, `hyperframes-registry` | https://github.com/heygen-com/hyperframes (version 0.9.105) | Apache-2.0 |
| `manim-composer`, `manimce-best-practices` | https://github.com/adithya-s-k/manim_skill | MIT |
| `explainer-video`, `whiteboard-animation`, `diagram-animation`, `isometric-animation` | https://github.com/iart-ai/explainer-video-skills | MIT |
| `javascript-animation` | https://github.com/iart-ai/javascript-animation-skills | MIT |
| `anidoodle` | https://github.com/alexgreensh/anidoodle (version 0.10.1, commit `4ae27d2c281fcfd01bce87ab13dc5ad4df81a795`) | Apache-2.0 (`_licenses/anidoodle-LICENSE`, `_licenses/anidoodle-NOTICE`) |

Remotion's skills are not copied here. Their repository has no licence file, and they are already
available through the Remotion plugin (`npx remotion skills update` refreshes them).

Notes for whoever uses these:

- Nothing here needs a paid service. Skip the optional paid extras some of them mention
  (HyperFrames cloud rendering, the iArt MCP server, any step that asks for an API key).
- HyperFrames reports anonymous usage counts and its CLI skill asks the agent to send a feedback
  rating after renders. Set `HYPERFRAMES_NO_TELEMETRY=1` and do not send feedback unless the owner asks.
- The Manim skills need the `manim` Python package and a LaTeX install, which are not on the cloud
  machine by default.

## anidoodle

Added 2026-11-29. Code-drawn stills, films, explainers and web animations in 32 hand-made styles
(cut-paper collage is style `fox`; toy-theatre paper collage is `paperCraft`), with camera moves (pans, dollies, zooms, parallax, shake, slow
motion), transitions between scenes, scores composed in code, narration and subtitles.

- What was copied: the author's own slimmed plugin copy of the skill (`plugins/anidoodle/skills/anidoodle`
  in the repository), which leaves out demo films, the worked example, unit tests, a reference
  painting, the gallery image and the vendored three.js. The repository's `engine/package-lock.json`
  was added back so installs use pinned versions from registry.npmjs.org. `scaffold.mjs --example`
  will not work (the example is not here).
- Read for safety before copying; none of its code was run. No telemetry, no hooks, no MCP servers.
  Network use is limited to: npm and Playwright downloads on first use, the optional sound pack
  (`soundfetch.mjs get`, only when asked), paid cloud voices (only when a narration script names
  them), and Figma import (only with a `FIGMA_TOKEN`).

Standing rules for this project:

- Nothing paid and no API keys. Narration scripts must use `"provider": "kokoro"` (offline,
  Apache-2.0; needs `pipx install kokoro-tts`, which downloads its voice model on first run). Never
  `gemini`, `openai` or `elevenlabs`. The author notes the kokoro module has not been tested against
  the real tool yet, so make one line and `narrate.mjs check` it first. `narrate.mjs check/time`
  also needs whisper.cpp and a model file, which are not installed here.
- Skip the optional instrument sound pack (piano 233 MB, all 373 MB): when the skill asks, answer
  no and run `soundfetch.mjs decline`. Do not run `soundfetch.mjs get`.
- No telemetry. None was found in the code; keep it that way.
- Do not use Figma import (`brand.mjs --figma`), which needs a token.
- First use downloads about 150 MB of tooling (npm packages plus a Chromium build via
  `npx playwright-core install chromium`). Use `npm install --omit=optional` to skip the Remotion
  packages. This is lost when the cloud container resets. Rendering also needs `ffmpeg` (present on the cloud machine).
  Not checked: with `--omit=optional`, esbuild's Linux binary (also listed as optional) should be
  fetched from the npm registry by esbuild's own install script, but this has not been tried.
