# Progress: four more cut-paper pathway films

Order: adult-esl-us, k12-multilingual-learners, hawaiian-immersion, language-revitalization-documentation.
All four are finished. Each film was finished (rendered, contact sheet checked, caption check, files in `sls-field-guide/media/films/`, entry in
`content/films.json`, `npm run validate` passing) before the next starts.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| adult-esl-us | done | 47.8 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; no frozen stretch (freezedetect, 0.5 s); one re-render to move a worksheet off a face |
| k12-multilingual-learners | done | 45.9 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; freezedetect: only the end title's last 0.6 s (intended hold); cameras raised before render so the near layer shows |
| hawaiian-immersion | done | 47.6 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; freezedetect: only the end title's last 0.6 s; Hawaiian names on screen only, not spoken; poster title panel made opaque |
| language-revitalization-documentation | done | 48.4 s | 7.8 MB | -14.1 LUFS; 0 caption overlaps; freezedetect: only the end title's last 0.6 s; one re-render to move a tag clear of the caption; catch line reworded after the speech check heard "salaried" as "salary" |

## Shared changes (kit/)

- `kit/paper.js` (new): stronger paper texture on grounds and large shapes plus a light grain over the frame; near-layer
  fillers (plant, books, mug, chair backs, sheets); `person()` records each character's box on screen; new transitions
  `fold`, `deal`, `scissorIris`, `slide`; closed-form springs `spring` / `SPR`.
- `kit/captions.js`: optional `grow` easing (default unchanged, so the first two films render as before).
- `engine/qa.mjs` (new): steps through a film and lists every frame where the caption box meets a character's box.

## Resume

Build one film: `export PATH=<scratchpad>/ffmpeg7:$PATH LIB=<scratchpad>/lemo/repo PLAYWRIGHT_CHROME=/opt/pw-browsers/chromium-1243/real/chrome-linux64/chrome`
then `sh build.sh <id>`; caption check: `cd $LIB && node <this folder>/engine/qa.mjs <this folder>/films/<id> .1`.
