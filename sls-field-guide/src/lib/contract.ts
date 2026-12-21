/**
 * The contract between the logic layer (src/lib) and the interface (src/ui, src/screens).
 *
 * This file is types only. Each interface below is implemented by the module named in its comment,
 * which exports functions with exactly these names and signatures. Screens import from those modules;
 * they never reach into another screen. If a signature has to change, change it here first.
 */
import type { Signal, ReadonlySignal } from '@preact/signals';
import type {
  CardState, Concept, Content, Course, Debate, DeskScenario, FieldNote, Film, FilmKind, Grade, Item, Mastery,
  Pathway, Person, Prefs, Reading, Strand, StrandId, TimelineEvent, Track, UserState,
} from './types';

// ─────────────── content.ts ───────────────

export interface GlossaryEntry {
  term: string;
  def: string;
  /** The concept that defines it. */
  concept: string;
}

/** Content plus every lookup the interface needs. Built once after content.json loads. */
export interface ContentIndex extends Content {
  strandById: Record<StrandId, Strand>;
  conceptById: Record<string, Concept>;
  /** In learning order. */
  conceptsByStrand: Record<StrandId, Concept[]>;
  itemById: Record<string, Item>;
  itemsByConcept: Record<string, Item[]>;
  personById: Record<string, Person>;
  /** Person ids for the names a concept lists (only those with an entry). */
  peopleByConcept: Record<string, Person[]>;
  pathwayById: Record<string, Pathway>;
  debateById: Record<string, Debate>;
  debatesByConcept: Record<string, Debate[]>;
  scenarioById: Record<string, DeskScenario>;
  /** Keyed by lower-case code with a hyphen, e.g. "sls-302". */
  courseBySlug: Record<string, Course>;
  coursesByConcept: Record<string, Course[]>;
  /** Concepts that list this one as a prerequisite. */
  unlocks: Record<string, Concept[]>;
  /** A to Z. Concept titles and their akas are included as entries whose def is the gist. */
  glossary: GlossaryEntry[];
  readingsByStrand: Record<StrandId, Reading[]>;
  timelineByDecade: { decade: number; events: TimelineEvent[] }[];
  /** Films by what they belong to: filmsByRef.pathway[pathwayId], filmsByRef.concept[conceptId], filmsByRef.course[courseSlug]. */
  filmsByRef: Record<FilmKind, Record<string, Film[]>>;
  trackById: Record<string, Track>;
  /** The tracks that include a concept, in track order. */
  tracksByConcept: Record<string, Track[]>;
}

export interface ContentModule {
  /** null until loaded. */
  content: ReadonlySignal<ContentIndex | null>;
  /** 'loading' | 'ready' | 'error' */
  contentStatus: ReadonlySignal<'loading' | 'ready' | 'error'>;
  /** Fetch ./content.json (relative URL), index it, set the signals. Safe to call twice. */
  loadContent(): Promise<void>;
  /** Pure: build the index from a bundle (used by tests). */
  indexContent(c: Content): ContentIndex;
  /** kebab-case, accent- and ʻokina-insensitive. Same algorithm as scripts/content-lib.mjs slug(). */
  slug(s: string): string;
}

// ─────────────── router.ts ───────────────

/**
 * Routes are a single hash word of ASCII letters, digits and hyphens (a hosting constraint),
 * so a route with a parameter is "<prefix>-<id>".
 *
 * Plain:    today welcome field debates timeline people courses glossary practice session
 *           pathways desk notebook notes library progress prefs about tracks
 * With id:  strand-<strandId>  c-<conceptId>  learn-<conceptId>  teach-<conceptId>
 *           debate-<id>  person-<id>  course-<slug>  path-<pathwayId>  ask-<scenarioId>  track-<trackId>
 *           drill-<strandId | conceptId | 'weak' | 'mixed' | 'path-<pathwayId>'>
 */
export type RouteName =
  | 'today' | 'welcome' | 'field' | 'debates' | 'timeline' | 'people' | 'courses' | 'glossary'
  | 'practice' | 'session' | 'pathways' | 'desk' | 'notebook' | 'notes' | 'library' | 'progress'
  | 'prefs' | 'about' | 'tracks'
  | 'strand' | 'c' | 'learn' | 'teach' | 'debate' | 'person' | 'course' | 'path' | 'ask' | 'drill' | 'track';

export interface Route {
  name: RouteName;
  id?: string;
}

export interface RouterModule {
  route: ReadonlySignal<Route>;
  /** "#c-noticing-hypothesis" */
  href(name: RouteName, id?: string): string;
  go(name: RouteName, id?: string, opts?: { replace?: boolean }): void;
  back(fallback?: RouteName): void;
  parse(hash: string): Route;
  /** Start listening to hashchange. Unknown hashes resolve to today. */
  startRouter(): void;
  /** The primary tab a route belongs to, for highlighting navigation. */
  section(r: Route): 'today' | 'field' | 'practice' | 'pathways' | 'notebook';
}

// ─────────────── dates.ts ───────────────

export interface DatesModule {
  /** Whole days since 1970-01-01 in local time. */
  dayNumber(d?: Date): number;
  /** Local YYYY-MM-DD. */
  isoDay(d?: Date): string;
  fromDayNumber(n: number): Date;
  /** "today", "tomorrow", "in 6 days", "in 3 weeks", "in 4 months" */
  untilLabel(dueDay: number, today?: number): string;
  /** "Fri, Nov 27" */
  shortDate(d: Date | string): string;
}

// ─────────────── srs.ts ───────────────

export interface SrsModule {
  /** Schedule a card after an answer. `card` is undefined the first time. Pure. */
  schedule(card: CardState | undefined, grade: Grade, today: number, itemId: string, now?: number): CardState;
  /** 0..1 chance the learner still remembers it today. */
  retrievability(card: CardState, today: number): number;
  isDue(card: CardState | undefined, today: number): boolean;
  /** Turn an auto-marked answer into a grade. sure === undefined when confidence checks are off. */
  gradeFor(correct: boolean | 'partial', sure?: boolean): Grade;
}

// ─────────────── grade.ts ───────────────

export type Answer =
  | { type: 'mcq'; choice: number }
  | { type: 'tf'; value: boolean }
  | { type: 'cloze'; text: string }
  | { type: 'recall'; self: Grade }
  | { type: 'match'; pairs: [string, string][] }
  | { type: 'order'; sequence: string[] };

export interface Marked {
  /** 'partial' = one slip in a match or order item, or "Partly" on recall. */
  correct: boolean | 'partial';
  /** For match and order: which entries were right. */
  detail?: boolean[];
}

export interface GradeModule {
  mark(item: Item, answer: Answer): Marked;
  /** Case, accent, ʻokina, punctuation and article insensitive; tolerates one typo in words of 6+ letters. */
  clozeMatches(given: string, accepted: string[]): boolean;
  /** Deterministic shuffle so a card looks the same within a day but differs across days. */
  shuffled<T>(xs: T[], seed: string): T[];
}

// ─────────────── mastery.ts ───────────────

export interface StrandProgress {
  total: number;
  learned: number;
  byMastery: Record<Mastery, number>;
  /** 0..1, weighted so core concepts count double. */
  score: number;
}

export interface MasteryModule {
  conceptMastery(ix: ContentIndex, s: UserState, conceptId: string, today: number): Mastery;
  strandProgress(ix: ContentIndex, s: UserState, strand: StrandId, today: number): StrandProgress;
  overall(ix: ContentIndex, s: UserState, today: number): StrandProgress;
  /** Concepts whose cards lapse most or sit at low stability, weakest first. */
  weakSpots(ix: ContentIndex, s: UserState, today: number, n?: number): Concept[];
  /** Share of "sure" answers that were right, and of "unsure" answers that were right. null when too few. */
  calibration(s: UserState): { sure: number | null; unsure: number | null; n: number };
  /** Consecutive days studied ending today or yesterday, and days studied in the last 7. */
  rhythm(s: UserState, today: Date): { run: number; week: boolean[] };
}

// ─────────────── plan.ts ───────────────

export interface TodayPlan {
  /** Item ids due now, most overdue first. */
  due: string[];
  /** Concepts to learn next, in order. Prerequisites learned, focus strands and core tier first. */
  next: Concept[];
  /** New concepts already learned today. */
  learnedToday: number;
  /** One thing beyond drilling, rotating by day. */
  stretch:
    | { kind: 'debate'; debate: Debate }
    | { kind: 'ask'; scenario: DeskScenario }
    | { kind: 'path'; pathway: Pathway }
    | null;
  /** Estimated minutes for the due review. */
  reviewMinutes: number;
  doneForToday: boolean;
}

export interface PlanModule {
  todayPlan(ix: ContentIndex, s: UserState, now?: Date): TodayPlan;
  /** The next unlearned concepts in a strand, prerequisites first. */
  nextInStrand(ix: ContentIndex, s: UserState, strand: StrandId, n?: number): Concept[];
  /** True when every prerequisite is learned. */
  isUnlocked(ix: ContentIndex, s: UserState, conceptId: string): boolean;
}

// ─────────────── session.ts ───────────────

export type SessionKind = 'daily' | 'strand' | 'concept' | 'weak' | 'mixed' | 'pathway' | 'lesson';

export interface SessionResult {
  item: string;
  correct: boolean | 'partial';
  grade: Grade;
  sure?: boolean;
  secs: number;
}

export interface Session {
  kind: SessionKind;
  label: string;
  /** Item ids still to do, current first. Missed items are re-queued a few places later, once. */
  queue: string[];
  done: SessionResult[];
  total: number;
  startedAt: number;
}

export interface SessionModule {
  /** The session in progress, kept in memory and mirrored to sessionStorage so a reload resumes it. */
  session: Signal<Session | null>;
  /** Due cards, interleaved across strands, no two items from one concept in a row, sized to the minutes target. */
  startDaily(): Session | null;
  /** Items from learned concepts in a strand; falls back to all its concepts if none are learned. */
  startStrand(strand: StrandId, n?: number): Session | null;
  startConcept(conceptId: string): Session | null;
  startWeak(n?: number): Session | null;
  /** A sample across every strand, regardless of due dates. */
  startMixed(n?: number): Session | null;
  startPathway(pathwayId: string, n?: number): Session | null;
  /** Start from a drill route id: a strand id, a concept id, 'weak', 'mixed' or 'path-<id>'. */
  startFromRoute(id: string): Session | null;
  /** Record the answer to the current item, reschedule its card, log the day, advance. */
  answer(result: Omit<SessionResult, 'item' | 'grade'> & { grade?: Grade }): void;
  /** Leave the current item for later in this session without marking it. */
  skip(): void;
  end(): void;
  current(): Item | null;
}

// ─────────────── store.ts ───────────────

export interface StoreModule {
  /** The learner's state. Replace, never mutate: always go through the actions below. */
  state: ReadonlySignal<UserState>;
  /** True once local state has loaded (and cloud state merged, if there is any). */
  ready: ReadonlySignal<boolean>;
  /** Where state is being kept. */
  saving: ReadonlySignal<'device' | 'syncing' | 'account' | 'offline'>;
  /** False when the browser refuses local storage, so 'device' keeps nothing past this visit. */
  deviceStorage: ReadonlySignal<boolean>;

  initStore(): Promise<void>;

  setPrefs(patch: Partial<Prefs>): void;
  /** Low level: used by session.ts. */
  recordAnswer(itemId: string, r: { grade: Grade; correct: boolean | 'partial'; sure?: boolean; secs: number }, opts?: { schedule?: boolean }): void;
  markSeen(conceptId: string): void;
  markLearned(conceptId: string): void;
  toggleStar(conceptId: string): void;
  setNote(conceptId: string, note: string): void;
  setTeachBack(conceptId: string, text: string): void;
  logLesson(secs: number): void;
  saveFieldNote(note: Omit<FieldNote, 'at' | 'id'> & { id?: string }): FieldNote;
  deleteFieldNote(id: string): void;
  setStance(debateId: string, text: string): void;
  setDeskAnswer(scenarioId: string, text: string): void;

  /** A JSON backup of everything the learner has made. */
  exportState(): string;
  /** Merge a backup into current state (newest record wins). Returns a short summary, or throws on a bad file. */
  importState(json: string): { cards: number; concepts: number; notes: number };
  resetAll(): void;
  defaultState(): UserState;
  /** Pure merge used for imports and device sync: per record, the newer `at` wins. */
  mergeStates(a: UserState, b: UserState): UserState;
}

// ─────────────── platform.ts ───────────────

/** What the host can do. Everything is optional; the app must work fully with all of it absent. */
export interface PlatformModule {
  /** Resolves once capability detection has settled (at most a few seconds). */
  platformReady: Promise<void>;
  can: ReadonlySignal<{
    /** Ask Claude is available. */
    ai: boolean;
    /** A private per-person cloud store is available. */
    cloud: boolean;
    speak: boolean;
    dictate: boolean;
  }>;
  /** Save a file to the person's device. Falls back to a blob link outside the host. Resolves false if declined. */
  saveFile(filename: string, text: string, mime?: string): Promise<boolean>;
  /** Read aloud. Resolves when finished or stopped; never rejects. */
  speak(text: string | string[]): Promise<void>;
  stopSpeaking(): void;
  speaking: ReadonlySignal<boolean>;
  /** Start dictation. Call directly from a click. Returns a stop function, or null if unavailable or declined. */
  dictate(on: { partial(text: string): void; final(text: string): void; end(): void }): (() => void) | null;
  /** Private per-person documents. null when there is no cloud store. Used only by store.ts. */
  cloud: {
    read(doc: string): Promise<Record<string, unknown> | null>;
    write(doc: string, data: Record<string, unknown>): Promise<void>;
  } | null;
}

// ─────────────── ai.ts ───────────────

export type AiErrorKind = 'unavailable' | 'declined' | 'busy' | 'failed' | 'stopped';

export interface AiError {
  kind: AiErrorKind;
  /** A sentence to show the learner. */
  message: string;
}

export interface TeachBackFeedback {
  /** 1 = not yet, 2 = partly, 3 = solid, 4 = could teach it. */
  level: 1 | 2 | 3 | 4;
  /** What the explanation got right, as short phrases. */
  got: string[];
  /** What a complete explanation would add. */
  missing: string[];
  /** A factual error to correct, if any. */
  fix?: string;
  /** One encouraging, specific next step. */
  next: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiModule {
  /** Feedback on the learner's explanation of a concept, judged against the entry. */
  reviewTeachBack(concept: Concept, text: string, opts?: { signal?: AbortSignal }): Promise<TeachBackFeedback>;
  /** Feedback on an answer to an advising-desk question, judged against its points. */
  reviewDeskAnswer(scenario: DeskScenario, text: string, opts?: { signal?: AbortSignal }): Promise<TeachBackFeedback>;
  /** A grounded conversation about one concept. Streams via onText (whole text so far). */
  askAbout(concept: Concept, turns: ChatTurn[], opts?: { signal?: AbortSignal; onText?(text: string): void }): Promise<string>;
  /** A fresh application question for a concept, not saved or scheduled. */
  freshQuestion(concept: Concept, opts?: { signal?: AbortSignal }): Promise<{ prompt: string; answer: string; points: string[] }>;
  /** Which concepts a talk or reading note touches. Returns concept ids, best first, at most 6. */
  suggestConcepts(noteText: string, opts?: { signal?: AbortSignal }): Promise<string[]>;
}

// ─────────────── search.ts ───────────────

export type SearchKind = 'concept' | 'term' | 'person' | 'debate' | 'pathway' | 'course' | 'track' | 'reading';

export interface SearchHit {
  kind: SearchKind;
  title: string;
  /** One line of context. */
  sub: string;
  /** Where to go. */
  href: string;
  strand?: StrandId;
  score: number;
}

export interface SearchModule {
  /** Prefix and substring matching over titles, akas, terms, names and gists; accent- and ʻokina-insensitive. */
  search(ix: ContentIndex, q: string, limit?: number): SearchHit[];
}
