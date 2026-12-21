/**
 * The shell: navigation, the route outlet, content states, focus mode, theme and calm, global keys.
 *
 * Three modes, chosen from the route:
 *   full   the five places are on screen (bottom tab bar on phones, left rail from 60rem up)
 *   focus  session, learn-*, teach-*: no navigation, a slim top bar with close and progress
 *   bare   welcome: nothing but the page
 *
 * Screens take no props. They read the route themselves (route.value.id) and are remounted
 * whenever the route changes, so local state never leaks from one entry to the next.
 */
import type { ComponentType } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { APP_NAME, APP_TAGLINE } from './lib/brand';
import { contentStatus, loadContent } from './lib/content';
import type { Route, RouteName } from './lib/contract';
import { back, href, route, section } from './lib/router';
import { session } from './lib/session';
import { ready, state } from './lib/store';
import { Field, StrandPage, ConceptPage, Glossary, Tracks, TrackPage } from './screens/field';
import { Lesson, TeachBack } from './screens/learn';
import { Debates, DebatePage, Timeline, People, PersonPage } from './screens/lenses';
import { Notebook, Notes, Library, Progress } from './screens/notebook';
import { Pathways, PathwayPage, Desk, AskPage, Courses, CoursePage } from './screens/pathways';
import { PracticeHub, Drill, SessionRunner } from './screens/practice';
import { Today, Welcome, Prefs, About } from './screens/today';
import { Button, Icon, IconButton, Meter, Page, PageHeader, SaveStatus, ToastHost, type IconName } from './ui';
import { focusBar } from './ui/focus-state';
import { ScreenBoundary } from './ui/ScreenBoundary';
import { closeSearch, openSearch, searchOpen } from './ui/search-state';
import { SearchPalette } from './ui/SearchPalette';

const SCREENS: Record<RouteName, ComponentType> = {
  today: Today,
  welcome: Welcome,
  prefs: Prefs,
  about: About,
  field: Field,
  strand: StrandPage,
  c: ConceptPage,
  glossary: Glossary,
  tracks: Tracks,
  track: TrackPage,
  learn: Lesson,
  teach: TeachBack,
  practice: PracticeHub,
  drill: Drill,
  session: SessionRunner,
  debates: Debates,
  debate: DebatePage,
  timeline: Timeline,
  people: People,
  person: PersonPage,
  pathways: Pathways,
  path: PathwayPage,
  desk: Desk,
  ask: AskPage,
  courses: Courses,
  course: CoursePage,
  notebook: Notebook,
  notes: Notes,
  library: Library,
  progress: Progress,
};

type Place = 'today' | 'field' | 'practice' | 'pathways' | 'notebook';

const PLACES: { name: Place; label: string; icon: IconName }[] = [
  { name: 'today', label: 'Today', icon: 'today' },
  { name: 'field', label: 'Field', icon: 'field' },
  { name: 'practice', label: 'Practice', icon: 'practice' },
  { name: 'pathways', label: 'Pathways', icon: 'pathways' },
  { name: 'notebook', label: 'Notebook', icon: 'notebook' },
];

const FOCUS_ROUTES: ReadonlySet<RouteName> = new Set<RouteName>(['session', 'learn', 'teach']);

/** The name set as a dictionary headword. The pronunciation and gloss belong to this word only. */
const BRAND_ENTRY = APP_NAME === 'Aʻo' ? { say: '[ˈaʔo]', gloss: 'to learn, to teach' } : { say: '', gloss: APP_TAGLINE };

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
}

function SearchKeyHint() {
  return <kbd aria-hidden="true">/</kbd>;
}

function Rail({ current, routeName }: { current: Place; routeName: RouteName }) {
  return (
    <aside class="shell-rail">
      <a class="shell-brand" href={href('today')} aria-label={`${APP_NAME}, go to Today`}>
        <span class="shell-brand__word" lang={APP_NAME === 'Aʻo' ? 'haw' : undefined}>
          {APP_NAME}
        </span>
        {BRAND_ENTRY.say ? (
          <span class="shell-brand__say" aria-hidden="true">
            {BRAND_ENTRY.say}
          </span>
        ) : null}
        <span class="shell-brand__gloss">{BRAND_ENTRY.gloss}</span>
      </a>

      <button type="button" class="shell-search" onClick={openSearch} aria-keyshortcuts="/ Control+K Meta+K">
        <Icon name="search" size={18} />
        <span class="shell-search__label">Search</span>
        <SearchKeyHint />
      </button>

      <nav class="shell-nav" aria-label="Places">
        {PLACES.map((p) => (
          <a key={p.name} class="shell-nav__item" href={href(p.name)} aria-current={current === p.name ? 'page' : undefined}>
            <Icon name={p.icon} />
            <span>{p.label}</span>
          </a>
        ))}
      </nav>

      <div class="shell-rail__foot">
        <SaveStatus class="shell-rail__status" />
        <a class="shell-rail__link" href={href('prefs')} aria-current={routeName === 'prefs' ? 'page' : undefined}>
          <Icon name="sliders" size={18} />
          <span>Preferences</span>
        </a>
      </div>
    </aside>
  );
}

function PhoneTop() {
  return (
    <div class="shell-top">
      <a class="shell-top__name" href={href('today')} aria-label={`${APP_NAME}, go to Today`} lang={APP_NAME === 'Aʻo' ? 'haw' : undefined}>
        {APP_NAME}
      </a>
      <SaveStatus class="shell-top__status" />
      <div class="shell-top__tools">
        <IconButton icon="search" label="Search" onClick={openSearch} />
        <IconButton icon="sliders" label="Preferences" href={href('prefs')} />
      </div>
    </div>
  );
}

function TabBar({ current }: { current: Place }) {
  return (
    <nav class="shell-tabbar" aria-label="Places">
      <div class="shell-tabbar__list">
        {PLACES.map((p) => (
          <a key={p.name} class="shell-tab" href={href(p.name)} aria-current={current === p.name ? 'page' : undefined}>
            <Icon name={p.icon} size={22} />
            <span class="shell-tab__label">{p.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}

function FocusBar({ r }: { r: Route }) {
  const fb = focusBar.value;
  const sess = session.value;
  const progress = fb?.progress ?? (r.name === 'session' && sess ? { done: Math.min(sess.done.length, sess.total), total: sess.total } : null);
  const label = fb?.label ?? (r.name === 'session' ? sess?.label : undefined);
  const close = () => {
    if (fb?.onClose) fb.onClose();
    else back(r.name === 'session' ? 'practice' : 'field');
  };
  return (
    <header class="shell-focusbar">
      <div class="shell-focusbar__inner">
        <IconButton icon="close" label="Close and go back" onClick={close} />
        {label ? <span class="shell-focusbar__label">{label}</span> : null}
        {progress && progress.total > 0 ? (
          <>
            <div class="shell-focusbar__meter">
              <Meter value={progress.done} max={progress.total} label="Progress" valueText={`${progress.done} of ${progress.total}`} size="sm" />
            </div>
            <span class="shell-focusbar__count u-mono" aria-hidden="true">
              {progress.done}/{progress.total}
            </span>
          </>
        ) : null}
      </div>
    </header>
  );
}

/**
 * Test-only, for the end-to-end suite (tests/e2e/mutations.cjs): proves the screen boundary on its own.
 * Set window.__AO_TEST_THROW__ before the app loads: true makes #about throw while rendering, and a
 * hash string (say "#learn-validity") makes that route throw. Inert in normal use: nothing sets it.
 */
function TestThrow() {
  const flag = typeof window !== 'undefined' ? (window as { __AO_TEST_THROW__?: unknown }).__AO_TEST_THROW__ : undefined;
  if (flag && location.hash === (typeof flag === 'string' ? flag : '#about')) throw new Error(`Test-only render error on ${location.hash}`);
  return null;
}

function Loading() {
  return (
    <Page>
      <div class="shell-state" aria-busy="true">
        <h1 class="u-visually-hidden" tabIndex={-1}>
          Loading
        </h1>
        <p class="u-mono u-muted" role="status">
          Opening the field guide…
        </p>
        <div class="shell-state__lines" aria-hidden="true">
          <div class="shell-state__line" />
          <div class="shell-state__line" />
          <div class="shell-state__line" />
        </div>
      </div>
    </Page>
  );
}

function LoadError() {
  return (
    <Page>
      <PageHeader
        title="The field guide did not load"
        lede="The content file could not be read. Check your connection, then try again. Your progress is safe on this device."
      />
      <Button variant="primary" onClick={() => void loadContent()}>
        Try again
      </Button>
    </Page>
  );
}

export function App() {
  const r = route.value;
  const status = contentStatus.value;
  const prefs = state.value.prefs;
  const storeReady = ready.value;

  // Theme: an explicit choice sets data-theme; "system" removes it so the media query decides.
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'light' || prefs.theme === 'dark') root.setAttribute('data-theme', prefs.theme);
    else root.removeAttribute('data-theme');
  }, [prefs.theme]);

  useEffect(() => {
    document.documentElement.classList.toggle('calm', !!prefs.calm);
  }, [prefs.calm]);

  // On navigation: back to the top, and focus the new page's heading for screen-reader users.
  const key = r.id ? `${r.name}-${r.id}` : r.name;
  const firstPaint = useRef(true);
  useEffect(() => {
    if (firstPaint.current) {
      firstPaint.current = false;
      return;
    }
    window.scrollTo(0, 0);
    const main = document.getElementById('main');
    const h1 = main?.querySelector<HTMLElement>('h1');
    if (h1) {
      if (!h1.hasAttribute('tabindex')) h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    } else {
      main?.focus({ preventScroll: true });
    }
  }, [key]);

  // Global keys: "/" or Cmd/Ctrl+K opens search, Escape closes it. (Sheets handle their own Escape.)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'Escape') {
        if (searchOpen.value) closeSearch();
        return;
      }
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault();
        openSearch();
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault();
        openSearch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // First run: Today shows the welcome. Wait for saved state before deciding, so a returning
  // learner never sees a flash of onboarding.
  const undecided = r.name === 'today' && !prefs.welcomed && !storeReady;
  const welcoming = r.name === 'welcome' || (r.name === 'today' && !prefs.welcomed && storeReady);
  const mode: 'full' | 'focus' | 'bare' = welcoming || undecided ? 'bare' : FOCUS_ROUTES.has(r.name) ? 'focus' : 'full';
  const current = section(r);

  const Screen = welcoming ? Welcome : (SCREENS[r.name] ?? Today);

  return (
    <div class={`shell shell--${mode}`}>
      <a class="shell-skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        Skip to content
      </a>

      {mode === 'full' ? <Rail current={current} routeName={r.name} /> : null}
      {mode === 'full' ? <PhoneTop /> : null}
      {mode === 'focus' ? <FocusBar r={r} /> : null}

      <main id="main" class="shell-main" tabIndex={-1}>
        {status === 'error' ? (
          <LoadError />
        ) : status !== 'ready' || undecided ? (
          <Loading />
        ) : (
          // Keyed by route like the screen, so a screen that failed never keeps the next route from showing.
          <ScreenBoundary key={key}>
            <TestThrow />
            <Screen />
          </ScreenBoundary>
        )}
      </main>

      {mode === 'full' ? <TabBar current={current} /> : null}

      <SearchPalette />
      <ToastHost />
    </div>
  );
}
