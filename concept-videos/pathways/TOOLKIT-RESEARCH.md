# Toolkit research: characters, camera and sound at zero cost

Checked on 2026-11-29 against official pages. "Unconfirmed" means the page did not say and I did not test it.

## 1. Characters in code

**A hand-built rig in Canvas 2D (adopted).** This is what `kit/cast.js` now does. It takes pose parameters and draws the
figure: two-bone inverse kinematics for arms and legs, squash and stretch, overshoot when a gesture changes, automatic
blinks, eye darts, breathing, lip flap and a walk cycle. It is free, renders exactly the same every time and can be
restyled: the same rig draws both films. Its limits are that hands are mitts, turns are a 2.5D cheat and nothing deforms.

**Rive.** The free plan includes the editor and exports `.riv` files, but "free exports play a Rive splash screen". Seats
cost $9 to $120 a month (https://rive.app/pricing). The runtimes are MIT
(https://rive.app/docs/runtimes/getting-started). Neither page says whether a `.riv` file can be written without the editor
or rendered headlessly to video (unconfirmed). Because of the splash screen, Rive is not free for finished video.

**Lottie with free animations.** The Lottie Simple License allows commercial use, changes such as recoloring, and use
without attribution, but derivatives must carry the same terms and the files may not be compiled into a competing service
(https://lottiefiles.com/page/license). Recoloring is easy, and lottie-web can be stepped
frame by frame in Chromium (not tested here), but free characters come from different artists and would not match one cast.

**Spine and DragonBones.** Spine Essential costs $69 and Professional $379. Its page says buying it "enables saving
projects and exporting", so the trial is effectively view-only (https://esotericsoftware.com/spine-purchase). The
DragonBones JS runtime is MIT, but its README now points to a separate editor, LoongBones, whose cost I did not confirm
(https://github.com/DragonBones/DragonBonesJS).

**Open vector libraries.** Open Peeps is CC0 (https://www.openpeeps.com/), Humaaans is CC0 (https://www.humaaans.com/)
and Kenney assets are CC0 (https://kenney.nl/support). The unDraw license allows free use but forbids redistributing the
assets as packs, compiling them into a competing service, automated downloading without consent, and AI training
(https://undraw.co/license). OpenMoji is CC BY-SA 4.0 and needs credit plus share-alike (https://openmoji.org/faq/). None of
them is used here, because their styles do not match the gradient-lit look.

## 2. Animation frameworks

- **Motion Canvas** is MIT, uses TypeScript generators and has a live editor (https://github.com/motion-canvas/motion-canvas).
  Its strength is precise vector tweening synced to a voice-over. It would not make characters easier than the rig here.
- **Remotion** is free "for individuals and companies of up to 3 people" (https://www.remotion.dev/docs/license/pricing.md),
  so the advisor can use it alone, but a department or university team would need a company license. It is already set
  up in this repository and adds React tooling, not better characters.
- **Manim** is MIT (https://github.com/ManimCommunity/manim). It suits math diagrams, not characters, and needs
  LaTeX, which this machine lacks.
- **Theatre.js**: the core is Apache 2.0 but the studio editor is AGPL 3.0, and development has moved to a private repository
  for now (https://github.com/theatre-js/theatre). It is not a safe base.
- **GSAP** is now "100% free for all users" under Webflow's standard license. That license is not open source, and it
  bans use in no-code animation tools that compete with Webflow (https://gsap.com/pricing/,
  https://gsap.com/standard-license/). A film made with it is fine. HyperFrames, one of the new project skills, is built on GSAP.
- **Three.js** (MIT) would give true parallax and 3D camera moves. The plain 2D canvas with depth-scaled layers, as in
  `kit/camera.js`, already gives convincing 2.5D parallax.

None of these adds what the films most needed. That was keyed camera moves, parallax layers and transitions that
composite two scenes rendered offscreen, and `kit/camera.js` now does all three in plain Canvas.

## 3. Audio

- **Voices.** I compared Kokoro `af_heart`, `am_michael` and `bf_emma` with Piper 1.8 (`en_US-lessac-high`,
  `en_US-ryan-high`) on one hard sentence (EPIK, TEFL, Hawaiʻi). The offline Whisper check heard all five almost perfectly,
  so accuracy did not separate them. Licensing did. Piper's engine is GPL-3.0 and makes no license grant over voice models
  (https://github.com/OHF-Voice/piper1-gpl). The lessac dataset is limited to research use, and ryan's dataset is
  CC BY-NC-SA 4.0 (from each voice's MODEL_CARD). Kokoro's model and voices are Apache 2.0. Nobody listened to any of
  them, so I chose on documentation: Kokoro's voice list grades `af_heart` highest and `af_bella` next (from the model's VOICES.md as I remember it, not re-checked today).
- **Music and sound effects.** The VCSL samples (CC0) the Short already used, played by a score written in code, plus sound
  effects synthesized in code. Music generated in code is the safer route: nothing
  to attribute, no license changes, and the score lands on the film's own events.

## 4. Recommendation

- **Use:** the existing Lemo-Opuscar core (Chromium frame renderer, Kokoro, speech check, sampler, mastering) with this
  folder's `kit/`: the character rig, the camera and transition kit and the captions. Both films prove it works on this
  machine, at a little under 2 minutes of rendering per film.
- **Consider next:** HyperFrames (Apache 2.0, GSAP-based) for a film made mostly of text, cards and charts. Its
  transition and caption guidance shaped this kit. CC0 part libraries (Open Peeps, Kenney) suit a flat look.
- **Avoid:** Rive for video because of the splash screen, Spine because exporting is paid, unDraw in anything that gets
  redistributed, Theatre.js studio (AGPL, development moved private), Piper voices with research-only or non-commercial
  data, and any online voice or image generator.
