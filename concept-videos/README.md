# Concept videos

Short, silent explainer videos for concepts in the Aʻo SLS study app, made with
[Remotion](https://www.remotion.dev). One composition, `ConceptVideo`, is driven by a
typed props object; each concept is a data file. First concept: the Noticing Hypothesis.

- 1080 x 1350 (4:5), 30 fps, H.264, no audio.
- Colors are the app's light-theme tokens (`src/theme.ts`, copied from
  `sls-field-guide/src/styles/tokens.css`).
- Fonts are bundled from `@fontsource` (Gentium Book Plus for reading text,
  Atkinson Hyperlegible Next for labels), so rendering needs no network.

## Preview

```bash
npm install
npx remotion studio src/index.ts
```

## Render

```bash
# whole video
npx remotion render src/index.ts noticing-hypothesis out/noticing-hypothesis.mp4

# checking stills: name=frame pairs, written to out/stills/
node scripts/stills.mjs noticing-hypothesis claim=361 demo=666

# scene start times and lengths
node scripts/timeline.mjs noticing-hypothesis
```

`remotion.config.ts` points Remotion at the preinstalled Chromium
(`/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`). Set `REMOTION_BROWSER` to use
another Chrome binary, or delete those two lines to let Remotion download its own.

## Scenes

`src/scenes/`, in order: Hook, Claim, Demo (input flowing past a learner, one form
noticed and dropped into "intake"), Evidence, Teaching, Limit, SayIt, Check (3 second
pause, then the answer). Each scene sizes itself from its text at about 3.2 words per
second plus a short beat (`src/timing.ts`), so the video length follows the content.

## Add another concept

1. Copy `src/concepts/noticing-hypothesis.ts` to `src/concepts/<concept-id>.ts` and fill
   every field from that concept's verified entry in
   `sls-field-guide/content/concepts/*.json`. Do not add claims that are not in the entry.
   - Mark the target form in demo and example sentences with braces: `He walk{ed} home.`
   - Highlight phrases must be exact substrings of their text. Keep to one gold
     highlight per scene.
   - Use correct Hawaiian orthography (Hawaiʻi, Mānoa) and no em dashes.
2. Add it to the `concepts` array in `src/Root.tsx`.
3. Run `node scripts/timeline.mjs <concept-id>` to see the length (aim for 60 to 80 s;
   trim text rather than speeding up reading), then render stills and look at them
   before rendering the video.
