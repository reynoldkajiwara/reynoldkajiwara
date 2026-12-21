# Screens

What each screen is for and what is on it. Read with `docs/design.md` (the why and the architecture) and
`src/ui/README.md` (the components to build from). Routes are in `src/lib/contract.ts`.

Rules for every screen:

- One obvious next action. Secondary actions are quiet.
- Use the standard page skeleton and the shared components. A concept in a list is always a `ConceptRow`.
- Every list has a designed empty state that says what will appear and how to start.
- All data comes from `content.value` (never null inside a screen; the shell waits for it) and `state.value`.
  Changes go through the store's actions. Screens never touch `localStorage` or `window.claude`.
- Unknown ids (a stale link) show a small "not found" state with a way back, never a blank page or an error.
- Works at 390px and at 1280px, in both themes, with the keyboard alone.
- Copy: plain, warm, no em dashes, no exclamation marks, no emoji, correct Hawaiian orthography.
- Nothing shames. No "you missed", no red counts, no broken streaks.

---

## Today area (`screens/today`)

### Welcome (`welcome`; also shown at `today` until `prefs.welcomed`)

Three short steps on one screen-flow, each skippable, under a minute in total.

1. **What do you want from this?** Choose any: *Explain the field to students* (`explain`), *Connect courses to
   careers* (`careers`), *Follow research talks and readings* (`talks`), *Review the fundamentals* (`fundamentals`).
2. **Where do you want to start?** The nine strands, each with its question. Choose up to three, or
   "All of it, in order". Pre-select from the goals: explain: learning, teaching. careers: teaching,
   assessment, technology. talks: research, learning. fundamentals: learning, system.
3. **How much time on a normal day?** 5, 10 or 20 minutes (sets `minutes`, and `newPerDay` to 1, 2 or 3).

Finish sets `welcomed` and goes to the first lesson (`learn-<first concept in the plan>`). Say in one line where
progress is kept (this device, or the Claude account when available).

Under the header, on every step, the audience note (`AudienceNote`): "This is an advisor's study tool. If you are a student
with a question about your own plan, contact Second Language Studies (SLS) advising. Nothing you type here is sent to the
department." The link goes to the department's public Contact Us page (`src/lib/official.ts`). The link is public, so a
student must never mistake the guide, or the desk, for a way to ask the department something.

### Today (`today`)

The plan for the day, from `todayPlan()`.

- A header with the date. No greeting gimmicks.
- **Three steps**, shown as one plan, the first unfinished one carrying the primary button:
  1. *Review*: how many questions are due and about how long. Button: "Start review" (starts the daily session).
     When nothing is due: "Nothing due. Your next review is <when>."
  2. *Learn*: the next concept (title, strand, the strand's question as context, about 4 minutes). Button:
     "Start lesson". Below it, the one or two after that, quietly.
  3. *Stretch*: today's debate, desk question or pathway, as a single inviting card. A pathway with a film
     says "Includes a short film, 45 seconds."
- **This week**: seven day marks showing which days had any study, and a plain sentence ("4 of the last 7 days").
- **The field at a glance**: nine small strand meters (learned / total), each linking to its strand.
- When the day is done: a calm finished state and three optional ways to keep going (another concept, a mixed
  quiz, something to read).
- First visit after onboarding with nothing learned: the plan collapses to "Start here" with the first concept.
- On phones, show the save status at the foot of the page.

### Preferences (`prefs`)

Goals, focus strands, minutes per day and new concepts per day, theme (system / light / dark), confidence checks
on or off (with one line on why they help), calm motion. **Your data**: where it is saved; "Save a backup file"
(`exportState` + `platform.saveFile`); "Restore from a backup" (file input + `importState`, report what was merged);
"Erase everything" behind an `InlineConfirm`.

### About (`about`)

What this is and who it is for. How learning works here (five lines). **How the content was made and checked**:
drafted by an AI model from the published literature, fact-checked against sources, each concept lists its sources,
errors are possible, and what to do on finding one (check the cited source; note it in the notebook). Program facts
come from the department's public pages; requirements and current offerings live on the department's BA page, in the
current catalog and with SLS advising, each a real link (`src/lib/official.ts`). Keyboard shortcuts.
Type credits (Gentium and Atkinson Hyperlegible, SIL Open Font License). Content version and build date.

---

## Field area (`screens/field`)

### Field (`field`)

The map of the whole field: the screen that makes someone say "so that is what SLS is".

- Lens links across the top: Map (here), Tracks, Timeline, People, Debates, Glossary, Courses. On a narrow phone they wrap onto a second line.
- Nine strand blocks in order. Each: strand mark and title, its question, a progress line, and its concepts as a
  dense grid of small marks (one per concept, core first), each mark showing mastery by form and color, with the
  title on hover or focus and as a tap target that opens the concept. The strand title opens the strand page.
- Above the blocks, one summary line (concepts learned of total; solid count), never a nag.

### Strand (`strand-<id>`)

- Header: strand mark, title, the question as the lede, the blurb, progress.
- "Continue" button: the next unlearned concept (`nextInStrand`). "Practice this strand" (`drill-<strand>`), quiet.
- Concepts in learning order as `ConceptRow`s, grouped **Core** then **Going further**. Show what each builds on
  when it has prerequisites not yet learned ("Builds on: Interlanguage") as a hint, never a lock.
- This strand's debates, and its reading shelf (start / next / deep).

### Concept (`c-<id>`)

Set like a dictionary entry. Calls `markSeen`.

- Headword (title), the aka line, strand, tier, mastery mark, star toggle, Listen.
- When the concept has a film (`content/films.json`, kind `concept`): the film at the head of the side column.
- The gist, highlighted.
- Primary action by state: not learned: "Start lesson" (`learn-<id>`); learned: "Practice" (`drill-<id>`) with the
  next review time; always: "Teach it back" (`teach-<id>`).
- The explanation, the example block, "Say it to a student", "Why it matters".
- Myths (callouts), then "In the classroom" (`inClass`: what the idea looks like in a class, a tutoring session or
  an advising conversation, set like "Why it matters"), key terms, the Hawaiʻi note ("In Hawaiʻi" callout) and the Mānoa note ("At Mānoa" callout), each when present.
- People (chips linking to person pages). Builds on / Leads to / Related, as concept rows or links.
- **Where it comes up**: debates that touch it, courses that include it, the study tracks that include it (each with
  "Step 3 of 13" above its title), and pathways where it is used.
- Sources, set as a reference list.
- **Watch** (`watch`), when the concept has picked videos: up to three plain links that open on YouTube or TED in a
  new tab, each with the title, who made it and the site ("YouTube" or "TED"), then the line "Outside videos, chosen
  for this topic. They open on another site." Nothing is embedded, no thumbnail is fetched and nothing plays on its
  own, so the page loads nothing from another site. The link's accessible name is the title, the maker, the site and
  "(opens in a new tab)".
- **Your note**: a text area that saves as you type (`setNote`), and your latest teach-back if there is one.
- **Ask Claude** (`AskClaude`), only when available.

### Study tracks (`tracks`)

Ordered, themed sequences of concepts (`content/tracks.json`), such as "Assessment essentials". A track is a route
through the ideas for study. It is not a career: career pathways stay in the Pathways area, and both track screens end
with a line that sends job questions there. Tracks live in the Field area because they are another way into the
field's concepts, next to the map and the glossary; they add no bottom tab.

- Header "Study tracks", back to Field, then the lens links (Tracks current).
- When a track is under way (at least one concept learned, not all), **Pick up where you left off** first: that
  track's title as a link, a meter with "4 of 13 learned", "Next lesson: <title>", and "Continue" (primary), which
  opens that lesson (`learn-<id>`). With more than one under way, the one with the most recent lesson.
- **All tracks**, in the authored order, each a ruled row that is one link: title, description, a line of step marks
  (one small square per concept, filled when learned, ringed for the next lesson; decorative) and the count in words
  ("13 concepts", "2 of 13 learned" or "All 13 learned").
- No tracks in the bundle: an empty state that says what will appear.

### Study track (`track-<id>`)

- Eyebrow "Study track, 13 concepts", the title, the description as the lede, back to Study tracks.
- A meter and "2 of 13 learned". Then one primary button: "Start the track" when nothing is learned, "Continue" after
  that, opening the next unlearned concept in order in the usual lesson flow. Under it "First lesson:" or "Next lesson:"
  with a link to that entry. When every concept is learned: a calm line and "Choose another track".
- **The sequence**: the concepts as an ordered list, each a numbered step (a check when learned, the number ringed in
  the accent for the next one) beside a `ConceptRow` with mastery and strand, and "learned" or "next up" in its meta
  line (screen readers also hear the step number and "not learned yet"). The order is a suggestion, never a lock.
- Learned state is the concept's own (`concepts[id].learned`, set when a lesson's Check step is done); a track stores
  nothing. Starting or continuing a track remembers it for this visit only (in memory), so the end of a lesson from
  that track says "Next in <track>:" and its next-lesson button goes to the track's next step instead of the day's plan.
- An unknown id: "Study track not found" with "See all study tracks".

### Today (`today`): study tracks

In the side column, between This week and The field at a glance: **Study tracks** with "All 12" linking to the list.
When a track is under way, its title, a meter, "2 of 13 learned. Next: <title>." and "Continue the track" (secondary,
since the day's plan keeps the one primary action). Otherwise one line on what a track is and "Browse study tracks".

### Glossary (`glossary`)

Every key term and concept title, A to Z, with a filter box and a letter index. Each entry: the term, its definition,
and a link to the concept that owns it.

---

## Learn area (`screens/learn`) — focus mode

### Lesson (`learn-<id>`)

Five steps with step marks in the top bar. Back and forward between steps; closing returns to where the person came from.
`markSeen` on entry; `markLearned` and `logLesson(seconds)` when the Check step is completed.

1. **First guess.** One low-difficulty auto-marked item in `pretest` mode. Framed: "Before you read: what is your guess?"
   Not recorded.
2. **Read.** The gist (highlighted), then the explanation, then the example. Listen button. Comfortable measure, reading face.
3. **Say it.** "Say it to a student", why it matters, and the myth if there is one.
4. **Check.** Two other items (one recall and one auto-marked when possible), marked for real with
   `store.recordAnswer` (use `gradeFor` for auto-marked answers). These start the review schedule.
5. **Teach it back** (optional, can be skipped): the same interaction as the Teach-back screen, inline.

Then a finish screen: what happens next ("First review tomorrow"), the remaining questions on this concept join the
review queue on their own, and two buttons: the next concept in the plan, or back to Today.

### Teach-back (`teach-<id>`)

- Prompt: "Explain <title> to a student who has never heard of it." A text area with dictation when available.
  The entry is hidden while writing.
- "Compare": shows what a complete answer contains (the points from the concept's recall item, plus the gist) as a
  checklist to tick against your own text, and the model "say it".
- When Claude is available: "Get feedback" (`ai.reviewTeachBack`) with a `FeedbackCard`.
- "Save" keeps the text (`setTeachBack`). Saving is the default on leaving, too.

---

## Practice area (`screens/practice`)

### Practice (`practice`)

- **Daily review**: due count and minutes, "Start review". When nothing is due, say when the next one is.
- **Drills**: by strand (the thumb tabs, each with learned counts); **Weak spots** (when there are any);
  **Mixed quiz** (10 questions from across the field, works before anything is learned); **By pathway**.
- **Teach-backs to write**: learned concepts with no saved teach-back, a few at a time.
- **Calibration**, once there is enough data: "When you say you are sure, you are right N% of the time."
  One line on what that means.
- Before anything is learned: explain in two lines how practice works and point to the first lesson and to the mixed quiz.

### Drill (`drill-<id>`)

Starts the matching session (`startFromRoute`) and replaces the route with `session`. If there is nothing to
practise, a small explanation and a way back.

### Session (`session`) — focus mode

- Top bar: close (ends the session and keeps what was answered), "7 of 18", a thin progress line.
- The current item in the `ItemPlayer` with `confidenceChecks` from prefs. The concept's name stays hidden until the
  answer is revealed, then appears as "From: <concept>" linking to the entry (opens after the session, not mid-item).
- "Skip for now" moves the item later in the session.
- **Summary** when the queue empties: how many right, time spent, the ones answered sure-but-wrong ("Worth a second
  look", with links), what was strongest, and when the next review is due. Buttons: Back to Today, More practice.
- No session in memory (a reload after it ended): go to `practice`.

---

## Lenses area (`screens/lenses`)

### Debates (`debates`) and Debate (`debate-<id>`)

- List: grouped by strand, each showing the question and whether you have written a position.
- Page: the question as the headline; the stakes; the positions side by side (stacked on phones), each with its claim,
  best evidence and voices. Then "Where do you lean?" (choose a position or "not sure yet", optional), which reveals
  **Where it stands**. Then the reflection prompt with a text area saved by `setStance`. Related concepts. Sources.

### Timeline (`timeline`)

The field decade by decade. Strand filter (thumb tabs). Each event: year, title, detail, strand mark, links to
its concepts. Decade headers stick while scrolling.

### People (`people`) and Person (`person-<id>`)

- List: alphabetical by family name, filter box, and a "Mānoa" filter for people who were on the Mānoa faculty.
- Page: name, years, what they are known for, the Mānoa note as an "At Mānoa" callout when present, and their concepts as rows.

---

## Pathways area (`screens/pathways`)

### Pathways (`pathways`)

"What people do with Second Language Studies." Families as a segmented switch: **Teach**, **Build** (tests, materials,
technology, products), **Serve** (advising, administration, community, government, international education),
**Study** (further study, clinical and research routes). Pathway cards: title, summary, the strands it draws on, and "Film, 45 seconds" when it has a film.
When at least one pathway has a film, a **Watch first** list of those pathways comes first.
Two doors below: **The advising desk** and **Courses**.

### Pathway (`path-<id>`)

Summary; when the pathway has a film, the film (`FilmPlayer`) with a one-line lead-in ("A 45-second look at
this path"), centered above the text on a phone and beside it from 37.5rem; what the work is like; what it takes to get in; where further study leads; example titles and employers;
first steps for an undergraduate (a list); honest limits (caution callout); the Hawaiʻi angle (callout).
Under the film, one line: "Before you plan, check the sources listed below.", where "sources listed below" is a button
that moves to the **Sources to check** section and puts focus on its heading (a hash link would change the route).
**What it draws on**: its strands and its concepts as rows with mastery, "You have learned 4 of 9", and
"Practice these" (`drill-path-<id>`). **Sources to check**: its links out (new tab), and, when the pathway has `checked`,
"Checked Dec 2026. Rules change, so confirm on the official page."

### The advising desk (`desk`) and a question (`ask-<id>`)

- List: the audience note under the header (as on Welcome); grouped by who is asking, showing each question in their
  words and whether you have practised it; at the foot, **Official pages**: the department's BA page, the current catalog
  and SLS advising, with "The desk is practice in how to answer. This guide does not state requirements. For requirements
  and current offerings, check the official pages above."
- Page: the question as a quotation; under "Your answer", the audience note first; "What is really being asked" behind a
  reveal; a text area (with dictation) for your answer, saved by `setDeskAnswer`; "Compare" shows what a strong answer
  covers as a checklist, and the tempting answer to avoid; Claude feedback when available (`ai.reviewDeskAnswer`);
  **Where to check**: the question's own `links` (official pages its answer sends the reader to) and its `checked` line,
  when it has them; related concepts and pathways.

### Courses (`courses`) and Course (`course-<slug>`)

- List: code, title, a line about it; "Film, 45 seconds" when the course has a film (`content/films.json`, kind
  `course`, `ref` the course slug such as `sls-302`). The find box also matches syllabus topics and the titles of a
  topics course's offerings.
- Page: about; under the header, when the course has them, a ruled block with **Prerequisite** (the department's
  current rule) and **Designations** (each code as a tag with its full name, then "Designations this course has
  carried. Focus designations are approved for each section and term, so check the Class Availability listing for the
  term you plan to take it.", or, when none of them is a Focus area, "Designations this course has carried. Check the
  Class Availability listing for the term you plan to take it."); when the course has a film, the film (`FilmPlayer`) with the lead-in "A 45-second look at this
  course", placed as on a pathway page (first and centered on a phone, beside the ideas from 37.5rem), and under it the
  film's own closing line with real links: "To see when SLS 302 is offered, check the current catalog or ask the
  department."; "Ideas a student is likely to meet" as concept rows with mastery; **What the course covers** (from
  course syllabi): the topics as a ruled list, then closed sections that open on a tap, each with its count: "Key
  theories and ideas" (name and one line, as dictionary entries), "Readings", "Resources and projects" and, where a
  syllabus gives them, "How the grade was weighted"; **Topics taught as SLS 250** (or SLS 480) for a topics course: a
  short note that the theme changes with the title in the class schedule, then one block per offering (its label as an
  h3, its own title, a summary, the designations it has carried, its topics and the same closed sections);
  **Versions of the course** for a course taught from different syllabi (SLS 303): one block per version, labeled by
  term ("Earlier version", "Fall 2026 version"), never by instructor; **Questions students ask**: each question closed,
  the answer under it; **Source and official pages**: the course in the public catalog, the department's BA page, the
  current catalog and SLS advising, then the standing note. On a course with a prerequisite or syllabus detail it reads:
  "Drawn from the public catalog. The prerequisite follows the department's current rule. Topics, readings and
  assignments come from course syllabi and change from term to term and section to section. For current offerings,
  check the catalog or ask SLS advising." On a course with neither (SLS 455) it stays "Drawn from the public catalog.
  This guide does not state requirements. For requirements and current offerings, check the official pages above."
  Every part draws nothing when its field is absent. The course list ends with the same official pages and the usual
  standing note.

---

## Notebook area (`screens/notebook`)

### Notebook (`notebook`)

Your side of the field guide. Sections, each with its count and a way in:
recent concept notes and teach-backs; **Field notes**; starred concepts; your debate positions and desk answers;
**Library**; **Progress**.

### Field notes (`notes`)

Notes from talks, seminars and readings, newest first. Add or edit in a sheet: title, date, speaker or author, the
note, and concept tags chosen with a search-as-you-type picker. "Suggest concepts" asks Claude (`ai.suggestConcepts`)
when available. Delete behind an `InlineConfirm`. Each note shows its tagged concepts as links, so a talk gets
placed on the map.

### Library (`library`)

The reading shelf: grouped by level (Start here / Next / Deep), filter by strand, each with its citation, why to
read it, and a link when it is openly available.

### Progress (`progress`)

- Overall: concepts learned of total, a ring, counts by mastery.
- By strand: nine rows with a stacked bar (new / learning / familiar / solid).
- Rhythm: the last 12 weeks as a calendar of days studied; totals (questions answered, minutes, lessons).
- Reviews ahead: how many fall due on each of the next 14 days.
- Calibration and weak spots (links to the concepts).
- All charts use theme tokens, have text equivalents, and never rely on color alone.
