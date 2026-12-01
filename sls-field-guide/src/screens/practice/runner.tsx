/** Session: one question at a time in focus mode, then the summary. */
import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { content } from '../../lib/content';
import type { Session } from '../../lib/contract';
import { back, go, href } from '../../lib/router';
import { answer, current, drop, end, pruneMissing, session, skip } from '../../lib/session';
import { state } from '../../lib/store';
import { Button, Chip, ItemPlayer, Page, PageHeader, StrandMark, toast, useFocusBar } from '../../ui';
import type { ItemResult } from '../../ui';
import { andList, plural, revealConcepts } from './shared';
import { summarize, SummaryView } from './summary';
import type { Summary } from './summary';

export function SessionRunner() {
  const ix = content.value;
  const s = session.value;
  const prefs = state.value.prefs;
  const item = current();

  const [summary, setSummary] = useState<Summary | null>(null);
  /** Concepts the learner asked to read once the session is over. */
  const [later, setLater] = useState<string[]>([]);
  /** Where the item player is: 'answer', 'sure' or 'reveal'. Read from the player's own data-phase. */
  const [phase, setPhase] = useState('answer');
  const laterRef = useRef(later);
  laterRef.current = later;
  const flags = useRef({ leaving: false, finished: false });
  const wrap = useRef<HTMLDivElement>(null);

  // The same item can come straight back (a missed last question), so the count is part of the key.
  const itemKey = item && s ? `${item.id}:${s.done.length}` : '';

  const finish = (done: Session) => {
    if (!ix || flags.current.finished) return;
    flags.current.finished = true;
    setSummary(summarize(ix, done, laterRef.current));
    end();
  };

  const onDone = (r: ItemResult) => {
    // An item the player could not show is passed over: no answer is recorded for it.
    if (r.skipped) drop();
    else answer(r);
    const after = session.peek();
    if (after && after.queue.length === 0) finish(after);
  };

  // Follow the player's phase, so the concept is named only once the answer is out.
  useEffect(() => {
    setPhase('answer');
    const el = wrap.current;
    if (!el || typeof MutationObserver === 'undefined') return;
    const read = () => setPhase(el.querySelector('[data-phase]')?.getAttribute('data-phase') ?? 'answer');
    const watcher = new MutationObserver(read);
    watcher.observe(el, { attributes: true, subtree: true, attributeFilter: ['data-phase'] });
    read();
    return () => watcher.disconnect();
  }, [itemKey]);

  // A session that is already empty, a session whose item is gone, or no session at all.
  useEffect(() => {
    if (summary || flags.current.leaving || flags.current.finished) return;
    if (s && s.queue.length === 0 && s.done.length > 0) finish(s);
    else if (s && !item && s.queue.length > 0) pruneMissing();
    else if (s && !item) end();
    else if (!s) go('practice', undefined, { replace: true });
  }, [s, summary, item]);

  const close = useCallback(() => {
    const live = session.peek();
    flags.current.leaving = true;
    if (live) {
      const kept = live.done.length;
      end();
      if (kept > 0) toast(`Session closed. ${plural(kept, 'answer')} kept.`, { kind: 'done' });
    }
    back('practice');
  }, []);

  useFocusBar({
    label: summary ? summary.label : s?.label,
    progress: summary ? undefined : s ? { done: Math.min(s.done.length, s.total), total: s.total } : undefined,
    onClose: close,
  });

  if (summary && ix) return <SummaryView ix={ix} summary={summary} />;

  if (!ix || !s || !item) {
    return (
      <Page>
        <PageHeader title="No session in progress" lede="Practice has the daily review and the drills." />
        <Button href={href('practice')}>Go to Practice</Button>
      </Page>
    );
  }

  // A "which concept is this?" question names every concept it tells apart, not only its home one.
  const shown = revealConcepts(ix, item);
  const concept = shown[0];
  const ids = shown.map((c) => c.id);
  const position = Math.min(s.done.length + 1, s.total);
  const saved = ids.length > 0 && ids.every((id) => later.includes(id));
  const toggleLater = () => {
    if (!ids.length) return;
    setLater(saved ? later.filter((id) => !ids.includes(id)) : [...later, ...ids.filter((id) => !later.includes(id))]);
  };

  return (
    <Page>
      {/* The top bar already shows the name and the count; the heading is kept for screen readers and focus. */}
      <div class="u-visually-hidden">
        <PageHeader eyebrow={`Question ${position} of ${s.total}`} title={s.label} />
      </div>
      <div class="sess-item" ref={wrap}>
        <ItemPlayer key={itemKey} item={item} confidenceChecks={prefs.confidenceChecks} onDone={onDone} />
      </div>
      <div class="sess-foot">
        {phase === 'reveal' && concept ? (
          <div class="sess-from">
            <p class="sess-from__name">
              <span class="sess-from__label u-mono">{shown.length > 1 ? 'Compare' : 'From'}</span>
              <StrandMark strand={concept.strand} size="sm" decorative />
              <span class="sess-from__title">{andList(shown.map((c) => c.title))}</span>
            </p>
            <Chip icon={saved ? 'check' : 'book'} selected={saved} onClick={toggleLater}>
              {saved ? 'Set aside to read after' : shown.length > 1 ? 'Read them after the session' : 'Read it after the session'}
            </Chip>
          </div>
        ) : phase === 'answer' && s.queue.length > 1 ? (
          <Button variant="quiet" size="sm" onClick={skip}>
            Skip for now
          </Button>
        ) : null}
      </div>
    </Page>
  );
}
