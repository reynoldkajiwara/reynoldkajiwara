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

Remotion's skills are not copied here. Their repository has no licence file, and they are already
available through the Remotion plugin (`npx remotion skills update` refreshes them).

Notes for whoever uses these:

- Nothing here needs a paid service. Skip the optional paid extras some of them mention
  (HyperFrames cloud rendering, the iArt MCP server, any step that asks for an API key).
- HyperFrames reports anonymous usage counts and its CLI skill asks the agent to send a feedback
  rating after renders. Set `HYPERFRAMES_NO_TELEMETRY=1` and do not send feedback unless the owner asks.
- The Manim skills need the `manim` Python package and a LaTeX install, which are not on the cloud
  machine by default.
