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

# Progress: the fifth batch (four more cut-paper films)

All four are finished. Order: efl-career-abroad, k12-world-languages, corporate-training, curriculum-materials-publishing. One film at a time, each
finished (rendered, sheet checked, `qa.mjs` and freezedetect run, files in `sls-field-guide/media/films/`, entry in
`content/films.json`, `npm run validate` passing) before the next.

| Film | State | Length | Size | Notes |
|---|---|---|---|---|
| efl-career-abroad | done | 49.6 s | 7.4 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect clean (a still stretch on the staircase fixed with a slow push-in); title shown silently before the first line; three re-renders (layout, calendar, practicum cards) |
| k12-world-languages | done | 48.7 s | 7.5 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect clean after a slow push-in was added to the chart scene; one re-render to move the student clear of a seated board member |
| corporate-training | done | 47.7 s | 7.4 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect: only the end title's last 0.6 s (intended hold); one re-render (staff hidden behind desks, café off-frame, a still stretch at the laptop, the umbrella scene opening bare, "11 / percent" split across caption lines) |
| curriculum-materials-publishing | done | 49.0 s | 7.4 MB | -14.1 LUFS; qa: 0 overlaps, 0 label echoes, 0 double captions; freezedetect: only the end title's last 0.6 s (intended hold) after slow camera moves were added to two still stretches; desks lowered before render so seated characters show |

## Shared changes in this batch (kit/, engine/)

- `kit/captions.js`: `drawCaptionsClean`, one caption at a time; each line (strip and words) fades in as one piece and fades
  out completely in the last 0.14 s of its slot, before the next caption starts. Words are never scaled from zero.
  Older films keep `drawCaptions` unchanged.
- `kit/paper.js`: `label` (and so `tag`) records each on-screen word label in `QA.labels`; new scene changes `blinds`
  (horizontal or vertical), `strips`, `roll`, `shapeIris`, `peel`.
- `engine/qa.mjs`: also reports label echoes (an on-screen label sharing a word with the caption showing) and double captions.
