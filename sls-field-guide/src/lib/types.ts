/**
 * Shared types. Two halves:
 *   1. Content: what ships in content.json (authored under /content, validated by scripts/validate-content.mjs)
 *   2. State:   what the learner accumulates (stored locally and, when available, in their private cloud subtree)
 *
 * The content half is the contract between content authors and the app. Change it only together with
 * scripts/validate-content.mjs and docs/content-guide.md.
 */

// ───────────────────────────── Content ─────────────────────────────

export const STRAND_IDS = [
  'learning',
  'learner',
  'teaching',
  'system',
  'society',
  'multilingual',
  'assessment',
  'research',
  'technology',
] as const;
export type StrandId = (typeof STRAND_IDS)[number];

/**
 * The department's own way of dividing the field (the letters are its topics-course suffixes):
 * learning (E), analysis (N), pedagogy (P), research (R), use (U).
 */
export type Domain = 'learning' | 'analysis' | 'pedagogy' | 'research' | 'use';

export interface Strand {
  id: StrandId;
  /** Which of the department's domains this strand belongs to. */
  domain?: Domain;
  /** Short name, e.g. "How languages are learned". */
  title: string;
  /** One or two words for tight spaces, e.g. "Learning". */
  short: string;
  /** One sentence on what the strand covers. */
  blurb: string;
  /** The question this strand answers, e.g. "What actually happens when someone learns a new language?" */
  question: string;
}

export type SourceKind = 'book' | 'article' | 'chapter' | 'report' | 'web';

export interface Source {
  /** Full reference in author-date style, e.g. "Schmidt, R. (1990). The role of consciousness in second language learning. Applied Linguistics, 11(2), 129–158." */
  cite: string;
  year?: number;
  kind: SourceKind;
  /** Only stable public URLs (publisher, DOI, open-access repository). Optional. */
  url?: string;
}

/** Sites a concept's Watch list may link to. Anything else is dropped by the sanitizer and refused by the validator. */
export const WATCH_HOSTS = ['youtube.com', 'youtu.be', 'ted.com'] as const;

/** One outside video on a concept page: a plain link out, never embedded or fetched by the app. */
export interface WatchLink {
  /** The video's title exactly as the site publishes it. */
  title: string;
  /** An https address on youtube.com, youtu.be or ted.com. */
  url: string;
  /** Who made it: the YouTube channel, or the TED speaker. */
  by: string;
  /** Running time in whole minutes, when known. */
  minutes?: number;
}

export interface Concept {
  /** kebab-case ASCII, unique across the whole app. */
  id: string;
  strand: StrandId;
  title: string;
  /** Other names or abbreviations the learner will meet. */
  aka?: string[];
  /** core = an informed non-specialist must know it; extended = worth knowing next. */
  tier: 'core' | 'extended';
  /** Position within the strand's learning sequence, starting at 1. */
  order: number;
  /** The idea in one plain sentence, 30 words or fewer. */
  gist: string;
  /** The fuller explanation: 2 to 4 short paragraphs, each 90 words or fewer. */
  explain: string[];
  /** One concrete case (a classroom moment, a learner, a study, a policy), 90 words or fewer. */
  example: string;
  /** Why this matters to someone who advises students and runs an undergraduate program, 60 words or fewer. */
  whyItMatters: string;
  /** How to say it to a student in one or two spoken sentences, 45 words or fewer. */
  sayIt: string;
  /** Common wrong beliefs this concept corrects. 0 to 2. */
  misconceptions?: { myth: string; reality: string }[];
  /**
   * "In the classroom": what the idea looks like in a classroom, a tutoring session or an advising conversation,
   * one short paragraph of 60 words or fewer. Optional. Never names who teaches a course.
   */
  inClass?: string;
  /** "Watch": up to 3 outside videos chosen for this concept, shown as links that open on the other site. Optional. */
  watch?: WatchLink[];
  /** Key terms defined inside this concept. 0 to 4. Feed the glossary. */
  terms?: { term: string; def: string }[];
  /** Full names of scholars strongly associated with the concept. */
  people?: string[];
  /** 1 to 4 real, published, checkable sources (a fifth only to back the hawaii or manoa note). */
  sources: Source[];
  /** Concept ids to learn first. */
  prereqs?: string[];
  /** Concept ids worth reading next or contrasting with. */
  related?: string[];
  /** A genuine Hawaiʻi or Pacific connection (the islands' languages, communities, schools, policy or history), 50 words or fewer. Omit when there is none. */
  hawaii?: string;
  /** A link to the University of Hawaiʻi at Mānoa: its faculty, alumni, department, centers or research, 50 words or fewer. Omit when there is none. */
  manoa?: string;
  /** Pathway ids where this idea is used on the job. */
  pathways?: string[];
  /** The author's own certainty that every factual claim here is right. */
  confidence: 'high' | 'medium';
}

interface ItemBase {
  /** `${conceptId}--${n}` */
  id: string;
  /** The concept this item practises. */
  concept: string;
  /** 1 = recognise, 2 = explain or distinguish, 3 = apply to a new case. */
  difficulty: 1 | 2 | 3;
  /**
   * Optional: other concepts this item tells `concept` apart from (a "which concept is this?" item).
   * Such an item waits for review until all of its concepts are learned, is left out of the lesson,
   * and is placed next to items of those concepts in a session.
   */
  contrasts?: string[];
}

/** Multiple choice with exactly one right answer. Set `scenario` when the stem is a situation to diagnose. */
export interface McqItem extends ItemBase {
  type: 'mcq';
  prompt: string;
  /** Exactly 4. */
  choices: string[];
  /** Index into choices. */
  answer: number;
  /** Why the right answer is right and the most tempting wrong answer is wrong. */
  why: string;
  scenario?: boolean;
}

/** A statement to judge true or false. */
export interface TfItem extends ItemBase {
  type: 'tf';
  prompt: string;
  answer: boolean;
  why: string;
}

/** A sentence with one blank written as ___ (three underscores). */
export interface ClozeItem extends ItemBase {
  type: 'cloze';
  prompt: string;
  /** Accepted answers, most canonical first. Matching ignores case, accents and punctuation. */
  answers: string[];
  why: string;
}

/** Free recall: the learner answers from memory, then self-checks against the points. */
export interface RecallItem extends ItemBase {
  type: 'recall';
  prompt: string;
  /** A model answer, 60 words or fewer. */
  answer: string;
  /** 2 to 4 things a good answer contains. */
  points: string[];
}

/** Match each left item to its right item. */
export interface MatchItem extends ItemBase {
  type: 'match';
  prompt: string;
  /** 3 to 5 [left, right] pairs. Rights must be unambiguous. */
  pairs: [string, string][];
  why?: string;
}

/** Put the steps or events into the right order. */
export interface OrderItem extends ItemBase {
  type: 'order';
  prompt: string;
  /** 3 to 6 entries, in the correct order. */
  sequence: string[];
  why: string;
}

export type Item = McqItem | TfItem | ClozeItem | RecallItem | MatchItem | OrderItem;
export type ItemType = Item['type'];

export interface Person {
  /** kebab-case of the name. */
  id: string;
  name: string;
  /** e.g. "1935–2017" or "b. 1941". Omit when not confidently known. */
  years?: string;
  /** What they are known for in this field, 45 words or fewer. */
  knownFor: string;
  /** Concept ids. Derived at build time from concepts that name them, plus any listed here. */
  concepts: string[];
  /** True only when they held a faculty post at the University of Hawaiʻi at Mānoa (verified). */
  manoa?: boolean;
  /** True when they earned a graduate degree in the department (verified). */
  manoaAlum?: boolean;
  /** One line on the Mānoa connection, when manoa or manoaAlum is true. */
  manoaNote?: string;
}

export interface TimelineEvent {
  id: string;
  year: number;
  title: string;
  /** 50 words or fewer. */
  detail: string;
  strand: StrandId;
  concepts?: string[];
}

export interface DebatePosition {
  label: string;
  /** What this side holds, 50 words or fewer. */
  claim: string;
  /** The strongest evidence or argument for it, 70 words or fewer. */
  evidence: string;
  /** Scholars associated with this position. */
  voices?: string[];
}

export interface Debate {
  id: string;
  strand: StrandId;
  /** The live question, e.g. "Does correcting written errors actually improve accuracy?" */
  question: string;
  /** Why anyone outside the seminar room should care, 50 words or fewer. */
  stakes: string;
  /** 2 or 3 positions. */
  positions: DebatePosition[];
  /** Where the weight of evidence sits today, honestly stated, 80 words or fewer. */
  whereItStands: string;
  /** A question for the learner to answer in their own words. */
  reflect: string;
  concepts: string[];
  sources: Source[];
}

export interface Pathway {
  id: string;
  title: string;
  /** Group for browsing. */
  family: 'teach' | 'build' | 'serve' | 'study';
  /** One sentence. */
  summary: string;
  /** What the work is actually like, 90 words or fewer. */
  work: string;
  /** What it takes to get in: degrees, certificates, licences. Precise and honest. */
  entry: string;
  /** Where further study leads. */
  growth?: string;
  /** Example job titles. */
  titles: string[];
  /** Example employers or programs. */
  employers: string[];
  /** Strands this work draws on most, strongest first. */
  draws: StrandId[];
  /** Concept ids that this work uses daily. */
  concepts: string[];
  /** Concrete first steps an undergraduate could take. 2 to 4. */
  firstSteps: string[];
  /** Honest limits: pay, precarity, credential or visa barriers. */
  caveats?: string;
  /** A genuine Hawaiʻi angle. Omit when there is none. */
  hawaii?: string;
  links: { label: string; url: string }[];
  /** Year and month ("2026-12") the facts above were last re-checked against their sources. Omit when not re-checked. */
  checked?: string;
}

export type AskerKind = 'prospective student' | 'current major' | 'parent' | 'colleague' | 'employer' | 'graduate applicant';

/** A question someone brings to an advisor, with what a strong answer covers. */
export interface DeskScenario {
  id: string;
  who: AskerKind;
  /** What they say, in their voice. */
  ask: string;
  /** What is really being asked underneath, 30 words or fewer. */
  underneath: string;
  /** 3 to 5 things a strong answer covers. */
  points: string[];
  /** The tempting answer to avoid, and why. */
  avoid: string;
  concepts: string[];
  pathways?: string[];
  /** Official pages the answer tells the reader to check, in the same shape as a pathway's links. 1 to 3. */
  links?: { label: string; url: string }[];
  /** Year and month ("2026-12") the answer's facts were last re-checked against those pages. Omit when not re-checked. */
  checked?: string;
}

/**
 * General Education designations a course page can show: the Focus areas (WI, O, E, HAP), Foundations (FGC, FQ)
 * and Diversification (DS). Labels are in src/lib/courses.ts.
 */
export const DESIGNATIONS = ['WI', 'O', 'E', 'HAP', 'FGC', 'FQ', 'DS'] as const;
export type Designation = (typeof DESIGNATIONS)[number];

/** A theory or key idea a course teaches, with one line saying what it is. */
export interface CourseTheory {
  name: string;
  gist: string;
}

/** A question students bring about a course, and a plain answer. Never a promise about offerings or outcomes. */
export interface CourseQuestion {
  q: string;
  a: string;
}

/** One graded part of a course and its share of the grade, in percent, as one syllabus gives it. */
export interface CourseWeight {
  task: string;
  weight: number;
}

/** What a syllabus says a course (or one offering or version of it) covers. Every field is optional. */
export interface CourseDetail {
  /** Designations the course has carried. Focus designations are approved per section and term. */
  designations?: Designation[];
  topics?: string[];
  theories?: CourseTheory[];
  /** Reading citations as the syllabus gives them, in the syllabus year. */
  readings?: string[];
  /** Films, tools, projects and other resources the syllabus names. */
  resources?: string[];
  /** Grade weights, in percent, adding up to 100. */
  assessment?: CourseWeight[];
}

/** One topic of a topics course (SLS 250, SLS 480) or one version of a course (SLS 303), labeled by topic or term. */
export interface CourseVariant extends CourseDetail {
  /** "Earlier version", "Fall 2026 version", "SLS 480E: Language Learning with Apps". Never an instructor's name. */
  label: string;
  /** The topic's own title, when it differs from the label. */
  title?: string;
  /** Two or three sentences on what sets this offering or version apart. */
  summary?: string;
}

export interface Course extends CourseDetail {
  /** e.g. "SLS 302" */
  code: string;
  title: string;
  /** A paraphrase of the public catalog description. */
  about: string;
  /** Concepts a student is likely to meet, inferred from the catalog description. */
  concepts: string[];
  /** Public page the facts came from. */
  sourceUrl: string;
  /** The prerequisite under the department's current rule, e.g. "Sophomore standing or higher". */
  prereq?: string;
  /** Questions students ask about the course, answered without promising offerings, placements or outcomes. */
  faq?: CourseQuestion[];
  /** The topics a topics course has been offered under, each shown on the course's one page. */
  offerings?: CourseVariant[];
  /** Versions of the same course from different syllabi, labeled by term. */
  versions?: CourseVariant[];
}

export interface Reading {
  id: string;
  cite: string;
  year: number;
  /** Why read it, 35 words or fewer. */
  why: string;
  /** start = readable with no background; next = after the basics; deep = specialist. */
  level: 'start' | 'next' | 'deep';
  strand: StrandId;
  /** Stable public URL when the work is openly available. */
  url?: string;
}

/**
 * A study track: an ordered, themed sequence of concepts to study one after another, such as
 * "Assessment essentials". Not a career pathway (`Pathway`): a track is a route through the ideas.
 * Learned state is read from each concept's own state, so a track keeps no progress of its own.
 */
export interface Track {
  /** kebab-case, unique among tracks. */
  id: string;
  /** Sentence case, 10 words or fewer. */
  title: string;
  /** One or two sentences on what the track covers, 45 words or fewer. Never names who teaches a course. */
  description: string;
  /** Concept ids in study order, prerequisites first, each once. */
  concepts: string[];
}

export type FilmKind = 'pathway' | 'concept' | 'course';

/** One caption: start and end in seconds, the text, and the WebVTT cue settings when the file had any. */
export type FilmCue = [start: number, end: number, text: string, settings?: string];

/**
 * A short explainer film (vertical 9:16, about 35 to 50 seconds) that belongs to a pathway, a concept or a course.
 * Listed in content/films.json; the files live in media/films/ and are served from films/ beside the page.
 * Films are an addition to the text, never a replacement for it: every page reads complete without one.
 */
export interface Film {
  /** kebab-case; the files are named after it: <id>.mp4, <id>.vtt, <id>.jpg. */
  id: string;
  kind: FilmKind;
  /** The pathway id (kind 'pathway'), concept id (kind 'concept') or course id (kind 'course': slug of the code, e.g. "sls-302") it belongs to. */
  ref: string;
  /** What the player shows as its title, e.g. "Teaching English abroad". */
  title: string;
  /** Running time in whole seconds. */
  seconds: number;
  /** A short label for the kind of film, e.g. "explainer short". */
  look?: string;
  /** Paths relative to the site root, e.g. "films/teach-abroad-programs.mp4" (the bundle may add "?v=<hash>"). */
  src: string;
  /** WebVTT captions, e.g. "films/teach-abroad-programs.vtt". Copied beside the film; the player reads it only on the plain site when the bundle has no cues. */
  captions: string;
  /**
   * The same captions as cues, added by the bundler from the .vtt file. The player draws its captions
   * from these on both pages (see FilmPlayer), so neither page asks for the captions file.
   */
  cues?: FilmCue[];
  /** Poster image, 1080 x 1920 JPEG, e.g. "films/teach-abroad-programs.jpg". */
  poster: string;
}

/** The single bundle the app loads. */
export interface Content {
  version: string;
  builtAt: string;
  strands: Strand[];
  concepts: Concept[];
  items: Item[];
  people: Person[];
  timeline: TimelineEvent[];
  debates: Debate[];
  pathways: Pathway[];
  scenarios: DeskScenario[];
  courses: Course[];
  readings: Reading[];
  /** Explainer films. Empty when none have been added. */
  films: Film[];
  /** Study tracks, in the order they are listed. Empty in a bundle from before tracks. */
  tracks: Track[];
}

// ───────────────────────────── State ─────────────────────────────

/** How an answer went, on the scale the scheduler uses. */
export type Grade = 'again' | 'hard' | 'good' | 'easy';

/** Scheduling memory for one practice item. */
export interface CardState {
  /** Days the memory is expected to last. */
  stability: number;
  /** 1 (easy) to 10 (hard). */
  difficulty: number;
  /** Day number (days since 1970-01-01, local) when it is next due. */
  due: number;
  /** Day number of the last review. */
  last: number;
  reps: number;
  lapses: number;
  /** ms epoch of the last change, for merging devices. */
  at: number;
}

export interface ConceptState {
  /** ms epoch when the learner first opened the lesson. */
  seen?: number;
  /** ms epoch when the learner finished the lesson. */
  learned?: number;
  /** Starred for later. */
  starred?: boolean;
  /** The learner's own note. */
  note?: string;
  /** Their latest explanation in their own words. */
  teachBack?: string;
  at: number;
}

export interface DayLog {
  /** Items answered. */
  n: number;
  /** Items answered correctly. */
  ok: number;
  /** Seconds of active study. */
  secs: number;
  /** Lessons finished. */
  lessons: number;
  /** Answers given with "sure" that were right / wrong, and with "unsure" that were right / wrong. */
  cal: [number, number, number, number];
}

/** A note from a talk, seminar or reading, tagged with concepts. */
export interface FieldNote {
  id: string;
  /** ISO date. */
  date: string;
  title: string;
  /** Speaker or author. */
  by?: string;
  body: string;
  concepts: string[];
  at: number;
}

export type Goal = 'explain' | 'careers' | 'talks' | 'fundamentals';

export interface Prefs {
  /** Onboarding finished. */
  welcomed: boolean;
  /** What the learner wants from the app. */
  goals: Goal[];
  /** Strands to draw new material from first. */
  focus: StrandId[];
  /** Target minutes per day: 5, 10 or 20. */
  minutes: 5 | 10 | 20;
  /** New concepts to introduce per day. */
  newPerDay: number;
  theme: 'system' | 'light' | 'dark';
  /** Ask "how sure are you?" before revealing answers. */
  confidenceChecks: boolean;
  /** Reduce motion regardless of the system setting. */
  calm: boolean;
  at: number;
}

export interface UserState {
  v: 1;
  prefs: Prefs;
  /** Keyed by item id. */
  cards: Record<string, CardState>;
  /** Keyed by concept id. */
  concepts: Record<string, ConceptState>;
  /** Keyed by local ISO date (YYYY-MM-DD). */
  days: Record<string, DayLog>;
  notes: FieldNote[];
  /** Debate id -> the learner's written position. */
  stances: Record<string, { text: string; at: number }>;
  /** Scenario id -> their practised answer. */
  answers: Record<string, { text: string; at: number }>;
}

export type Mastery = 'new' | 'learning' | 'familiar' | 'solid';
