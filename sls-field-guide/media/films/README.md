# media/films: the explainer films

What goes here, and how it reaches the app. The app shows films on the plain site
(`dist/index.html`, for example on Vercel) and on the claude.ai artifact page, where each film's
`.mp4` and `.jpg` are published as supporting files at `films/<id>.*` beside the page. The artifact
does not need the `.vtt` (its host will not serve one): the build reads each `.vtt` into cues in
`content.json`, and the player draws captions from those on both pages, in full screen too. The `.vtt` is
still copied to the plain site, where it is only a fallback for a film whose cues are missing.

## What to deliver, per film

For a pathway, use the pathway's id from `content/pathways.json` (for example `teach-abroad-programs`)
as the film's id and file name. For a course, use `course-` and the course's id, which is the slug of its
code in `content/courses.json` (`SLS 130` is `sls-130`, so the film is `course-sls-130`):

| File | What | Limits |
| --- | --- | --- |
| `<id>.mp4` | the film: vertical 1080 x 1920, H.264 video + AAC audio, `+faststart` | 35 to 50 seconds, under 8 MB (the build refuses over 10 MB) |
| `<id>.vtt` | English captions, WebVTT (the first line is `WEBVTT`); cue settings such as `line:` or `align:` are kept | timed to the narration, at least one cue; any words a card shows but the voice does not say get a cue too (each course film's last cue is its end card's "To see when SLS <n> is offered, check the current catalog or ask the department.") |
| `<id>.jpg` | the poster: a still that reads well small, 1080 x 1920 JPEG | under 200 KB (the build refuses over 300 KB) |
| `<id>.srt` | optional: the same captions as SRT | copied beside the film, not used by the player |

The poster is what everyone sees first, so it should say what the film is about without the sound.
Captions are on by default. Nothing plays until the viewer presses play, and sound never starts by itself.

## Adding one

1. Put the files in this folder.
2. Add an entry to `content/films.json`:

       {
         "id": "teach-abroad-programs",
         "kind": "pathway",
         "ref": "teach-abroad-programs",
         "title": "Teaching abroad, in brief",
         "seconds": 45,
         "look": "explainer short",
         "src": "films/teach-abroad-programs.mp4",
         "captions": "films/teach-abroad-programs.vtt",
         "poster": "films/teach-abroad-programs.jpg"
       }

   `kind` is `pathway`, `concept` or `course` (a concept film uses a concept's id as `ref`; a course film
   uses the course's slug, such as `"ref": "sls-130"`, with `"look": "cut-paper short"`). `seconds` is the real
   running time in whole seconds. `look` is a short label shown after the length. Titles follow the
   house style: no em dashes, no exclamation marks, Hawaiʻi with the ʻokina.
3. From `sls-field-guide/`: `npm run validate` (checks the entry, that the files are here, their types and
   sizes), then `npm run build`. The build copies the named files to `dist/films/` and stamps each URL with
   a hash of its file, so a replaced film is fetched fresh.

To replace a film, overwrite its files and rebuild. To remove one, delete its entry and its files.
