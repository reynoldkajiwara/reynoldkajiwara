# Content guide

Everything the app teaches lives in `/content` as JSON. The shapes are defined in
`src/lib/types.ts` and enforced by `scripts/validate-content.mjs`. This guide covers what the
types cannot: who we are writing for, the voice, and what counts as good.

## Who this is for

One reader: the undergraduate academic advisor and program coordinator of a university
Department of Second Language Studies (SLS), who also serves as the department's job officer.
A capable professional who works beside the field every day and wants to understand it properly:
well enough to explain it to a nervous sophomore, to connect a course to a career, to follow a
research talk, and to ask faculty good questions.

So every entry has to do two jobs. It must be accurate enough that a professor would nod, and
plain enough that the reader could repeat it to a student the same afternoon.

## Voice

- Plain, warm, direct. Short sentences. Write the way a generous senior colleague talks.
- Define a technical term the first time it appears, in the same sentence.
- Concrete before abstract. A learner, a classroom, a sentence, a number.
- Say what the field actually believes now, including where it has changed its mind.
  Do not present a discredited or contested idea as settled, and do not sneer at older work.
- No hype, no hedging stacks ("may potentially suggest"). If the evidence is mixed, say so once.
- **Never use an em dash.** Use a comma, a period, or parentheses. En dashes are fine in number ranges.
- Hawaiian orthography is always correct: Hawaiʻi (ʻokina is U+02BB), Mānoa, ʻŌlelo Hawaiʻi.
  "Hawaiian" takes no ʻokina. Citations keep the spelling of the published title.
- American spelling. Spell out "Second Language Studies" before using "SLS".
- "Pidgin" (capital P) is the everyday name for Hawaiʻi Creole. Treat it with the respect any language gets.

## Accuracy rules (these matter most)

1. **Only real sources.** Every `sources` entry must be a real, published work that you are
   certain exists, with the right authors, year, title and venue. If you are not certain of the
   page numbers, leave them out. If you are not certain the work exists, do not cite it.
2. **Only safe attributions.** Name a person only when the association is standard textbook
   knowledge. Never guess dates, institutions or quotations.
3. **No invented statistics.** Give a number only when you can name where it comes from, and
   prefer "roughly" over false precision.
4. **Hawaiʻi and Mānoa connections must be real, and go under the right heading.** Fill `hawaii`
   ("In Hawaiʻi") only for a genuine, well documented link to Hawaiʻi's languages, communities,
   schools, policy or history (for example Pidgin, Hawaiian language revitalization, Kaiapuni
   schools, language access). Fill `manoa` ("At Mānoa") for a link to the University of Hawaiʻi at
   Mānoa itself: its faculty and alumni, the department, its centers and their research. A note
   about a professor's work is a `manoa` note even when the professor studied Hawaiʻi; split a mixed
   note so each fact sits under its heading. A concept may have either, both or neither.
5. Set `confidence` to `medium` whenever any claim in the entry rests on memory you would want
   to double-check. That flag sends the entry to a fact-checker; it is not a mark against you.

## A concept entry

Each field has a job. Keep to the word limits; they exist so a lesson fits on a phone screen.

| Field | Job | Limit |
| --- | --- | --- |
| `gist` | The idea in one sentence a student could repeat | 30 words |
| `explain` | 2 to 4 paragraphs: the claim, the reasoning or evidence, the limits or the debate | 90 words each |
| `example` | One specific case you can picture | 90 words |
| `whyItMatters` | Why an advisor or coordinator should care | 60 words |
| `sayIt` | Words to say out loud to a student | 45 words |
| `misconceptions` | Wrong beliefs this corrects (0 to 2) | myth 30, reality 55 |
| `inClass` | "In the classroom": what the idea looks like in a class, a tutoring session or an advising conversation, or omit | 60 words |
| `terms` | Key terms worth a glossary line (0 to 4) | def 40 |
| `hawaii` | A genuine link to Hawaiʻi's languages, communities, schools, policy or history, or omit | 50 words |
| `manoa` | A link to Mānoa's faculty, alumni, department, centers or research, or omit | 50 words |
| `watch` | "Watch": outside videos chosen for this concept, or omit | 1 to 3 links |

`inClass` shows on the concept page as **In the classroom**, after the myths. Write one concrete move a teacher, tutor or
advisor can make tomorrow, and what to watch for. It is practice advice, so it should not carry a study's finding of its
own: put a finding in `explain` with its source. The validator gives it the course pages' checks as well: it must
never name who teaches a course, and the learning management system is Lamakū, never Laulima.

`watch` shows on the concept page as **Watch**, after the sources: plain links that open on the other site in a new tab,
with the title, who made it and the site. Nothing is embedded and no thumbnail is fetched, so the app still works offline
and loads nothing from another site on its own. Each link is `{ "title", "url", "by", "minutes"? }`:

- `title`: the video's title exactly as the site publishes it (copy it from the page or from YouTube's oEmbed answer).
  Titles are quoted, so the house spelling rules (Hawaiʻi with an ʻokina, no " - ", no double space) do not apply to
  them, but an em dash or the name of someone who teaches an SLS course is still an error.
- `url`: an https address on youtube.com, youtu.be or ted.com (or a subdomain such as www.youtube.com). Any other
  site, plain http, a port or a user name in the address is refused by the validator and dropped by the app.
- `by`: the YouTube channel, or the TED speaker. 8 words at most.
- `minutes`: the running time in whole minutes, only when you have checked it. Optional.

Pick a video only after checking that it exists and plays without a sign-in. One video may sit on at most two concepts;
a third is an error. Put the closest fit first. Concepts without picked videos simply have no Watch section: do not add
search buttons in their place. The links came from the owner's study app and were re-checked on 2026-12-21 (YouTube
oEmbed and a direct request to each TED page), but nobody has watched them through.

### Gold-standard example

```json
{
  "id": "noticing-hypothesis",
  "strand": "learning",
  "title": "The Noticing Hypothesis",
  "tier": "core",
  "order": 12,
  "gist": "Schmidt argued that learners learn the features of a language they consciously notice, and that the more they notice, the more they learn.",
  "explain": [
    "Richard Schmidt argued that exposure alone is not enough. For a feature of the language to become part of what a learner knows, the learner has to register it consciously, even briefly. What is merely heard is input; what is noticed becomes intake, the raw material learning can work on.",
    "The idea pushed back against the view that adults pick up languages the way children seem to, entirely without awareness. It gave teachers a reason to draw attention to form inside meaningful communication, for example by highlighting endings in a text or reformulating what a student just said.",
    "Critics ask how much awareness is really required and whether some learning happens below it. Schmidt himself softened the claim over time: more noticing leads to more learning, and noticing may not be strictly necessary for every kind of knowledge. Attention is still treated as central."
  ],
  "example": "Schmidt kept a diary while learning Portuguese in Brazil and recorded his own conversations. Comparing the two, he found that the verb forms he started using were almost always ones he had written about noticing in what people said to him. Forms that had been present in the input for months, but that he never remarked on, did not appear in his speech.",
  "whyItMatters": "It explains why years of living abroad or watching shows does not guarantee accuracy, and why good language classes mix real communication with moments of attention to form. It is a quick, honest answer to a student who asks why they should take a class at all.",
  "sayIt": "You can hear something a thousand times and still not learn it. What changes things is the moment you actually notice it, and good teaching is built to create those moments.",
  "misconceptions": [
    {
      "myth": "If you get enough exposure, the grammar takes care of itself.",
      "reality": "Exposure is necessary but not sufficient. Adults often plateau with fluent, inaccurate speech unless something directs their attention to the forms they are missing."
    }
  ],
  "terms": [
    { "term": "intake", "def": "The part of the input that a learner actually registers and can use for learning." },
    { "term": "noticing the gap", "def": "Becoming aware of a difference between what you say and what proficient speakers say." }
  ],
  "people": ["Richard Schmidt"],
  "sources": [
    { "cite": "Schmidt, R. W. (1990). The role of consciousness in second language learning. Applied Linguistics, 11(2), 129–158.", "year": 1990, "kind": "article" },
    { "cite": "Schmidt, R. W., & Frota, S. N. (1986). Developing basic conversational ability in a second language: A case study of an adult learner of Portuguese. In R. R. Day (Ed.), Talking to learn: Conversation in second language acquisition (pp. 237–326). Newbury House.", "year": 1986, "kind": "chapter" }
  ],
  "prereqs": ["monitor-model"],
  "related": ["focus-on-form", "interaction-hypothesis", "implicit-explicit-knowledge"],
  "manoa": "Schmidt spent his career at the University of Hawaiʻi at Mānoa. His earlier case study of Wes, a Japanese artist living in Honolulu who became a confident communicator in English with little grammatical development, helped lead him to the hypothesis.",
  "confidence": "high"
}
```

## Practice items

Every concept gets 4 or 5 items (never fewer than 3), with ids `concept-id--1`, `--2`, and so on.
They are how the reader actually learns, so they deserve as much care as the entry.

- **At least one `recall` item** per concept: an open question answered from memory, then
  self-checked against 2 to 4 `points`. Ask for explanation or application, not a definition
  recited back.
- Use **at least two different types** per concept, and include at least one item of difficulty 3
  that applies the idea to a new situation (set `"scenario": true` on a multiple-choice item whose
  stem describes a situation).
- Test understanding, never trivia. No "in what year". Names only when the person is the point.
- **Multiple choice:** exactly 4 choices, one clearly best. Wrong choices must be things a
  half-informed person would actually pick, ideally real neighbouring concepts. Keep all four
  about the same length, and do not let the right answer be the longest: a careful, qualified
  answer tends to run long, so trim it or give a distractor its own clause ("because..."). Across
  a strand the right answer should be the longest choice in only about a quarter to a third of
  items, and not usually the shortest either. Never "all of the above" or "none of the above".
  Vary the position of the right answer.
- **True/false:** a single claim, unambiguous, with a real reason someone might get it wrong.
  Keep each strand between 40% and 60% true. Common myths make good false statements, and the
  nuanced position a myth gets wrong makes a good true one: "Washback can be positive as well as
  harmful" teaches as much as its false twin. In the `why` of a true statement, name the myth.
- **Cloze:** one blank written as `___`, whose answer is a specific term. List accepted variants
  in `answers`.
- **Match:** 3 to 5 pairs that are easy to confuse (a set of feedback types, a set of validity
  types), with unambiguous right-hand sides.
- **Order:** only when the sequence is real (stages of a process, steps of a procedure).
- `why` explains the right answer and names the trap. It is feedback, so make it teach.
- An item must be answerable from the entry plus general sense. Do not test facts the entry never states.
- **Which concept is this?** The distinctions students most often miss sit inside a strand:
  reliability or validity, a recast or a prompt, focus on form or focus on forms, a pidgin or a
  creole. A discrimination item is a multiple-choice item with `"scenario": true` whose stem is a
  short, realistic case and whose choices are look-alike concept names (four, as for any
  multiple-choice item; fill out a two-way contrast with two more neighbours that are clearly wrong).
  Its `why` says what tells them apart. Attach it to one of the concepts it discriminates. When the
  answer depends on a second concept's entry, list that concept in `contrasts` (1 to 3 ids, each
  one the concept lists in `related` or that lists it). An item with `contrasts` is left out of
  the lesson, joins review only once every concept it names was learned on an earlier day, and is
  placed next to items of those concepts in a session. The scenario must agree with every named
  concept's own entry.

```json
[
  {
    "id": "noticing-hypothesis--1",
    "concept": "noticing-hypothesis",
    "type": "recall",
    "difficulty": 2,
    "prompt": "A student has lived in Tokyo for three years, chats easily, and still drops particles constantly. How would the Noticing Hypothesis explain that?",
    "answer": "Exposure alone does not turn input into intake. The particles carry little meaning in fast conversation, so the student has never had to consciously register them, and on Schmidt's account what is not noticed does not become intake.",
    "points": ["Input is not the same as intake", "Attention to a form, in Schmidt's view, is what turns input into intake", "Low-salience forms are easy to never notice"]
  },
  {
    "id": "noticing-hypothesis--2",
    "concept": "noticing-hypothesis",
    "type": "mcq",
    "difficulty": 3,
    "scenario": true,
    "prompt": "A teacher gives students a short article with every past-tense ending printed in bold, then has them discuss the story. Which idea best justifies the bolding?",
    "choices": [
      "It makes the form more likely to be noticed while students focus on meaning",
      "It lowers anxiety so that more input gets through to the learner",
      "It forces learners to produce the form, which lets them test their hypotheses",
      "It delays the form until learners are developmentally ready for it"
    ],
    "answer": 0,
    "why": "Bolding is input enhancement: it raises the odds of noticing without stopping communication. The second choice describes the affective filter, the third describes output, and the fourth describes teachability."
  },
  {
    "id": "noticing-hypothesis--3",
    "concept": "noticing-hypothesis",
    "type": "tf",
    "difficulty": 1,
    "prompt": "According to the Noticing Hypothesis, adults acquire grammar mainly without being aware of it, as long as they get enough comprehensible input.",
    "answer": false,
    "why": "That is the position Schmidt was arguing against. He argued that consciously registering a form is what turns it into intake, and that more noticing leads to more learning."
  },
  {
    "id": "noticing-hypothesis--4",
    "concept": "noticing-hypothesis",
    "type": "cloze",
    "difficulty": 1,
    "prompt": "Schmidt called the portion of input that a learner consciously registers ___.",
    "answers": ["intake"],
    "why": "Input is everything the learner is exposed to. Intake is the part that is noticed and so becomes available for learning."
  }
]
```

The two remaining item types look like this:

```json
[
  {
    "id": "oral-corrective-feedback--3",
    "concept": "oral-corrective-feedback",
    "type": "match",
    "difficulty": 2,
    "prompt": "A learner says \"She go to school.\" Match each teacher response to its feedback type.",
    "pairs": [
      ["\"She goes to school?\"", "Recast"],
      ["\"She... ?\" (pausing)", "Elicitation"],
      ["\"Remember the third person -s.\"", "Metalinguistic feedback"]
    ],
    "why": "A recast supplies the correct form. Elicitation and metalinguistic feedback are prompts: they withhold the form so the learner repairs it."
  },
  {
    "id": "skill-acquisition-theory--2",
    "concept": "skill-acquisition-theory",
    "type": "order",
    "difficulty": 1,
    "prompt": "Put the stages of skill acquisition in order, from first to last.",
    "sequence": ["Declarative knowledge of the rule", "Proceduralization through practice", "Automatic use"],
    "why": "Knowledge starts as something you can state, becomes something you can do with effort, and ends as something you do without thinking."
  }
]
```

Field reference for a concept (all required unless marked optional): `id`, `strand`, `title`, `aka` (optional list),
`tier`, `order`, `gist`, `explain` (list of 2 to 4 paragraphs), `example`, `whyItMatters`, `sayIt`,
`misconceptions` (optional), `inClass` (optional), `terms` (optional), `people` (optional list of full names), `sources`
(1 to 4, or 5 when the fifth backs the `hawaii` or `manoa` note, of `{ "cite", "year", "kind": "book" | "article" | "chapter" | "report" | "web", "url"? }`),
`watch` (optional, 1 to 3 of `{ "title", "url", "by", "minutes"? }`), `prereqs` (optional), `related`, `hawaii` (optional),
`manoa` (optional), `confidence` (`"high"` or `"medium"`).
Every item has `id`, `concept`, `type`, `difficulty` (1, 2 or 3) and `prompt`, plus the fields shown for its type,
and optionally `contrasts` (a list of 1 to 3 related concept ids the item also tells apart).

## Checking your work

Concepts are drafted in parts (`content/_parts/<strand>.<part>.json`) against the plan in
`content/_plan/taxonomy.json`, then merged into `content/concepts/<strand>.json`.

```bash
node scripts/check-part.mjs content/_parts/learning.1.json    # one draft part, against the plan
node scripts/cite-check.mjs content/_parts/learning.1.json    # look up every citation
node scripts/merge-parts.mjs                                  # parts -> content/concepts
node scripts/validate-content.mjs                             # the whole set, strictly
```

Fix every `ERROR`. Read every `warn` and fix the ones that are real.

Three warnings look at a whole strand file, because they catch habits no single item shows. A
test-wise reader could use any of them to score well without knowing the concepts.

- **Answer position:** more than 40% of a strand's multiple-choice answers in one position.
- **Longest answer:** in more than 15% of a strand's multiple-choice items the right answer is
  longer than every other choice by more than 10% (in characters). The warning names the first few
  items. Trim the answer or lengthen the distractors; the answer must stay the same idea and every
  distractor must stay clearly wrong.
- **True/false balance:** fewer than 40% or more than 60% of a strand's true/false items are true.
  Rewrite a myth as the true, nuanced statement its `why` already explains, or the reverse.

Each needs enough items to judge (12 multiple-choice or 8 true/false in the file).

## Advising desk questions

The desk (`content/scenarios.json`, edited directly; currently 48 questions) holds questions people bring to an advisor,
each with what a strong answer covers. The guide never states policy (course pages, which give the department's
prerequisite rule, are the one exception; see Courses below), and that matters most here: a desk answer says what
a good advisor does and where to look (the student's STAR degree check, the catalog, the department's pages, the office
that decides), never a requirement, prerequisite, credit count, deadline or rule. Every question has an `avoid` note: the
tempting answer and why it fails, usually a promise or a rule recited from memory.

| Field | Job | Limit |
| --- | --- | --- |
| `id`, `who` | kebab-case id; who is asking: `prospective student`, `current major`, `parent`, `colleague`, `employer`, `graduate applicant` | |
| `ask` | The question, in their own voice | 50 words |
| `underneath` | What is really being asked | 30 words |
| `points` | 3 to 5 things a strong answer covers | 40 words each |
| `avoid` | The tempting answer to avoid, and why | 45 words |
| `concepts` | 1 to 6 concept ids behind a good answer | |
| `pathways` | optional pathway ids it touches | |
| `links` | optional: 1 to 3 official pages the answer sends the reader to, `{ "label", "url" }` (as on a pathway); shown under **Where to check** | label 10 words, https only |
| `checked` | optional: the year and month (`"2026-12"`) the answer's facts about official pages were last re-checked against them; shown as "Checked Dec 2026. Rules change, so confirm on the official page." | not in the future |

Link only to public pages you have opened and confirmed, and set `checked` only when you re-checked the facts against them.
Pathways take the same optional `checked` field, under the same rule.

## Courses

`content/courses.json` holds one record per course in the public catalog: `code`, `title`, `about` (a paraphrase of
the catalog description), `concepts` and `sourceUrl`. Those five are required and are enough for a page. The rest is
optional and comes from the course syllabi (and the Focus proposals and renewals filed with them); a course without it
renders as a catalog page.

| Field | Job | Limit |
| --- | --- | --- |
| `prereq` | The prerequisite under the department's current rule (below) | 20 words |
| `designations` | Codes the course has carried: `WI`, `O`, `E`, `HAP` (Focus), `FGC`, `FQ` (Foundations), `DS` (Diversification) | once each |
| `topics` | What the syllabus covers, as short phrases | up to 14, 25 words each |
| `theories` | `{ "name", "gist" }`: a theory or key idea and one line on what it is | up to 10; name 8, gist 45 |
| `readings` | Citations as the syllabus gives them | up to 14, 60 words each |
| `resources` | Films, tools, projects, placements the syllabus names | up to 8, 40 words each |
| `assessment` | `{ "task", "weight" }`: grade weights in whole percent, adding up to 100 | up to 10 |
| `faq` | `{ "q", "a" }`: questions students ask, with plain answers | up to 6; q 30, a 75 |
| `offerings` | The topics of a topics course (SLS 250, SLS 480), each `{ "label", "title"?, "summary"? }` plus any of the fields above from `designations` to `assessment` | 2 to 4 |
| `versions` | Versions of one course from different syllabi (SLS 303), in the same shape, labeled by term | 2 to 4 |

Rules for course content, all checked by `npm run validate` where a script can check them:

- **Never name who teaches a course.** Not in a topic, a theory, a label, a summary or an answer, and not as "X's
  readings" or "X's section". Label a version by term ("Fall 2026 version", "Earlier version") and an offering by its
  topic. A faculty member may still appear as the author of a published work in `readings`, because that is a
  citation. The validator holds the names of people who have taught SLS courses as salted hashes
  (`INSTRUCTOR_NAME_HASHES` in `scripts/content-lib.mjs`, with a one-line command for adding a name) and fails any
  course field other than `readings` that contains one. It matches whole words, so it is a backstop, not a guarantee:
  read what you write.
- **Prerequisites follow the department's current rule, which overrides any syllabus.** Courses below 300 have none.
  Every SLS course numbered 300 or above needs only sophomore standing or higher. The one exception is SLS 485, which
  needs senior standing, SLS 302 and SLS 303. Older syllabi list other prerequisites (SLS 302 for SLS 303, 313, 408
  and 475, for example); do not copy them.
- **Designations are ones the course has carried.** Focus designations are approved per section and term (and, for a
  topics course, per topic), so the page says the course has carried them and sends the reader to the term's Class
  Availability listing. Never say that every section carries them. Confirm each code in the syllabus or the Focus
  document before adding it.
- **The learning management system is Lamakū.** Never write Laulima, even where a syllabus does; the validator fails
  it anywhere in a course, citations included.
- **Readings keep the syllabus year** where the publisher's date differs, and keep a published title's own spelling.
- **Questions students ask** may state the prerequisite rule and the designations. They must not promise when a
  course is offered, a placement, a job or an admission. Point to the catalog, the Class Availability listing or SLS
  advising for current offerings.
- Public information only: no student names (syllabi often list discussion leaders), no instructor contact details,
  office hours, room numbers, meeting times or private links.
- A study-app or syllabus claim that was confirmed only in part is carried over as it is, never stronger.

## Study tracks

`content/tracks.json` holds the study tracks: ordered, themed sequences of concepts, such as "Assessment essentials"
or "Sounds and pronunciation". A track is an order for learning ideas. It is not a career: careers are pathways
(`pathways.json`), and a track never lists job titles or employers. The twelve tracks were drawn from the study app's
themed paths, with each study-app concept mapped to this guide's ids through `content/_plan/study-app-map.json`.

| Field | Job | Limit |
| --- | --- | --- |
| `id` | kebab-case, unique among tracks; it is the route (`#track-<id>`), so never rename it | |
| `title` | Sentence case, plain, no puffery. A colon for a subtitle is fine; no "&" and no "incl." | 10 words |
| `description` | One or two sentences on what the track covers. Course codes are fine ("(SLS 311)") | 45 words |
| `concepts` | Concept ids in study order, each once | 3 to 20; aim for 8 to 16 |

Rules, checked by `npm run validate` where a script can check them:

- **Prerequisites first.** When a concept's `prereqs` names another concept in the same track, that one comes earlier.
  A prerequisite outside the track is fine: the concept page shows it as a hint.
- **Order by teaching sense, then tier.** Within what the prerequisites allow, put core ideas before the extended ones
  that build on them, and keep ideas that answer one another next to each other.
- **Focused.** Fewer than 6 or more than 16 concepts is a warning. A concept may sit in more than one track.
- **The usual house style**: no em dashes, Hawaiʻi with the ʻokina, American spelling, Lamakū never Laulima, and never
  the name of someone who teaches an SLS course (the same hashed name check as course pages).
- Progress needs nothing here: a track counts the concepts the learner has learned. Removing a concept from a track
  loses no one's progress.

## Adding a film

Explainer films are optional extras on pathway, course and concept pages. The text must stand on its own: never
write "see the film" or put anything only in a film. To add one, put `<id>.mp4`, `<id>.vtt` and `<id>.jpg`
in `media/films/` and list the film in `content/films.json` (`id`, `kind` `pathway`, `concept` or `course`, `ref`
(for a course, the slug of its code: `sls-302`, with the film id `course-sls-302`),
`title`, `seconds`, `look`, `src`, `captions`, `poster`). The full steps and file limits are in the README
under "Add a film"; `npm run validate` checks the entry, the files and their sizes.
