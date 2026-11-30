# Credits

Twenty-two pathway films (one for every pathway) for the Aʻo study app's Pathways tab: *Teaching English abroad* (`teach-abroad-programs`), *Language
assessment and test development* (`language-assessment`), *Teaching English to adults in the US* (`adult-esl-us`),
*Teaching multilingual learners in K-12 schools* (`k12-multilingual-learners`), *Hawaiian immersion and Hawaiian-medium
teaching* (`hawaiian-immersion`) *Language revitalization and documentation* (`language-revitalization-documentation`), *Career English teaching abroad* (`efl-career-abroad`), *Teaching world languages in K-12 schools* (`k12-world-languages`), *Corporate training and intercultural communication* (`corporate-training`), *Curriculum, materials and educational publishing* (`curriculum-materials-publishing`), *Language-learning technology* (`language-learning-technology`), *Translation and localization* (`translation-localization`), *Computational linguistics, NLP and AI language data* (`nlp-ai-language-data`) *UX research and content design* (`ux-research-content-design`), *Language program administration* (`language-program-administration`), *Interpreting in courts, hospitals and communities* (`interpreting`), *International education and study abroad* (`international-education`), *Academic advising and student affairs* (`academic-advising-student-affairs`), *Government and defense language work* (`government-language-work`), *Immigrant services and language access* (`immigrant-services-language-access`), *Speech-language pathology* (`speech-language-pathology`) and *Graduate school, research and academia* (`graduate-school-research`). Cost: nothing. No paid service, no API key, no online voice, no
image or video generation.

## Tools

- **Lemo-Opuscar** by Lemomo (LemoLab), MIT, https://github.com/lemomo-ai/lemo-opuscar . The films use its `core/` tools from
  a local copy: frame-by-frame rendering in headless Chromium (`core/render/video.mjs`, `events.mjs`, `still.mjs`), the
  Kokoro voice wrapper (`core/tts/tts.py`), the speech check (`core/tts/asr_check.py`), the sampler (`core/audio/sampler.py`),
  sound effects (`core/audio/sfx.py`), mastering (`core/render/mux.sh`), subtitles (`core/render/srt.py`) and the contact
  sheet (`core/render/sheet.py`). `engine/mix.py` is adapted from this repository's Short, which adapted the library's demo
  mix (MIT notice in `engine/LICENSE-MIT.txt`). No library documentation is copied here.
- **The kit** (`kit/cast.js`, `kit/camera.js`, `kit/captions.js`, `kit/util.js`, `kit/paper.js`, and `engine/qa.mjs`): written for these films. The
  characters, rooms, props and transitions are original and drawn in Canvas 2D code. No studio's characters are imitated.
- **ffmpeg 7** static build by John Van Sickle (GPLv3), https://johnvansickle.com/ffmpeg/ , used for encoding.
- **Chromium** (headless, via Playwright's browser install), BSD-style license, https://www.chromium.org/ .
- Project skills read as guidance only, with no code copied: `javascript-animation` (MIT, https://github.com/iart-ai/javascript-animation-skills)
  for the character-sheet-first workflow and the self-check list; `hyperframes` (Apache-2.0, https://github.com/heygen-com/hyperframes)
  for its transition, motion-blur, caption-grouping and vertical safe-area guidance.

## Voice

- **Kokoro-82M** (kokoro-onnx), voices `af_heart` (first film) and `af_bella` (the other twenty-one), offline. Model and voices by
  hexgrad, Apache License 2.0, https://huggingface.co/hexgrad/Kokoro-82M ; ONNX package https://github.com/thewh1teagle/kokoro-onnx (MIT).
- Speech check and word timings: **faster-whisper** (MIT, https://github.com/SYSTRAN/faster-whisper) with Whisper `small.en` (MIT), offline.
- Compared but not used: Piper 1.8 (`piper-tts`, GPL-3.0, https://github.com/OHF-Voice/piper1-gpl) with `en_US-lessac-high`
  (research-only dataset) and `en_US-ryan-high` (CC BY-NC-SA 4.0 dataset).

## Music and sound

- **Versilian Community Sample Library** (VCSL), CC0 1.0, https://github.com/sgossner/VCSL : marimba, vibraphone, bowed
  vibraphone, glockenspiel, xylophone, harp, hand chimes; and, in the sixth batch, mbira, shaker, woodblock, strumstick,
  recorder, tubular bells, harpsichord, hard vibraphone, frame drum, nepal bells and triangle (the eighth batch and the course films use only instruments already listed). The scores (`films/*/score.py`) are written in code.
- Sound effects (whooshes, whips, pops, stamps, paper, pencil, steps, ticks): synthesized in code. No recorded effects.

## Fonts

- **Jost**, The Jost Project Authors, SIL Open Font License 1.1, https://github.com/indestructible-type/Jost (from
  google/fonts). License: `kit/fonts/Jost-OFL.txt`.
- **Fraunces**, The Fraunces Project Authors, SIL Open Font License 1.1, https://github.com/undercasetype/Fraunces (from
  google/fonts via jsDelivr). License: `kit/fonts/Fraunces-OFL.txt`.

## Content

Every statement comes from the app's verified pathway entries. Each film's `FACTS.md` traces them field by field.
Program names (JET, EPIK, Fulbright, TAPIF, NALCAP, TFETP) are named as facts from the entry. Nothing imitates those
programs' sites or branding. The eligibility page in the first film is a plain drawing.

## Course films

Short films for the app's course pages, one per course in `sls-field-guide/content/courses.json`, made with the same tools,
voice (Kokoro `af_bella`), samples (VCSL) and fonts as the pathway films above, at no cost. Every statement comes from the
course's entry (code, title, description) or from the concept files it links to; each film's `FACTS.md` traces them. No
university logo or seal, flag or real person appears.

| Course | Title | Film | State |
|---|---|---|---|
| SLS 130 | Introduction to Pidgin in Hawaiʻi | `course-sls-130` | done |
| SLS 150 | Learning Languages and Communicating Interculturally in a Global Multilingual World | `course-sls-150` | done |
| SLS 170 | Language by the Numbers | `course-sls-170` | done |
| SLS 218 | Introduction to Second Language Learning and Technology | `course-sls-218` | done |
| SLS 250 | Topics in Learning and Using Second Languages | `course-sls-250` | done |
| SLS 280 | Bilingualism: Cognition and Culture | `course-sls-280` | done |
| SLS 301 | Basic Language Concepts for Second Language Learning, Teaching, and Use | `course-sls-301` | done |
| SLS 302 | Second Language Learning | `course-sls-302` | done |
| SLS 303 | Second Language Teaching | `course-sls-303` | done |
| SLS 304 | Sociolinguistics of Multilingualism | `course-sls-304` | done |
| SLS 311 | Second Language Testing | `course-sls-311` | done |
| SLS 312 | Techniques in Second Language Teaching: Reading and Writing | `course-sls-312` | done |
| SLS 313 | Techniques in Second Language Teaching: Listening and Speaking | `course-sls-313` | done |
| SLS 318 | Digital Literacies, Media and Language Learning | `course-sls-318` | done |
| SLS 408 | Multilingual Education | `course-sls-408` | done |
| SLS 430 | Pidgin and Creole English in Hawaiʻi | `course-sls-430` | done |
| SLS 455 | Learning and Teaching World Languages | `course-sls-455` | done |
| SLS 460 | English Phonology | `course-sls-460` | done |
| SLS 475 | Practicum for Future Language Professionals | `course-sls-475` | done |
| SLS 480 | (Alpha) Topics in Second Language Studies | `course-sls-480` | done |
| SLS 485 | Professionalism in SLS | `course-sls-485` | done |

All 21 course films are done (the last three, SLS 475, 480 and 485, in batch 6). They use only the tools, voice, samples and fonts
listed above; no new instrument, font or tool was added.
