/** Field notes: notes from talks, seminars and readings, tagged to the concepts they touch. */
import { useMemo, useState } from 'preact/hooks';
import { suggestConcepts } from '../../lib/ai';
import { content } from '../../lib/content';
import type { ContentIndex } from '../../lib/contract';
import { isoDay, shortDate } from '../../lib/dates';
import { can } from '../../lib/platform';
import { href } from '../../lib/router';
import { deleteFieldNote, saveFieldNote, state } from '../../lib/store';
import type { Concept, FieldNote } from '../../lib/types';
import { fold } from '../../lib/util';
import {
  AiNote, Button, Chip, Cluster, DictateButton, EmptyState, InlineConfirm, Page, PageHeader, Section, Sheet, Stack,
  TextArea, TextInput, toast, useAiAction,
} from '../../ui';
import { UP, arrival, plural, useMore } from './shared';

interface Draft {
  id?: string;
  title: string;
  date: string;
  by: string;
  body: string;
  concepts: string[];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PICK_ID = 'note-pick-input';
const LONG_BODY = 560;

function blank(): Draft {
  return { title: '', date: isoDay(), by: '', body: '', concepts: [] };
}

function fromNote(n: FieldNote): Draft {
  return { id: n.id, title: n.title, date: n.date, by: n.by ?? '', body: n.body, concepts: [...n.concepts] };
}

function monthOf(iso: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(iso);
  const name = m ? MONTHS[Number(m[2]) - 1] : undefined;
  return m && name ? `${name} ${m[1]}` : 'Undated';
}

/** Concepts whose title or other names match what is typed, titles that start with it first. */
function matchConcepts(ix: ContentIndex, q: string, limit: number = 8): Concept[] {
  const needle = fold(q).trim();
  if (!needle) return [];
  const scored: { c: Concept; score: number }[] = [];
  for (const c of ix.concepts) {
    const names = [c.title, ...(c.aka ?? [])].map((n) => fold(n));
    let score = 0;
    for (const [i, n] of names.entries()) {
      const at = n.indexOf(needle);
      if (at < 0) continue;
      const hit = (at === 0 ? 4 : n[at - 1] === ' ' || n[at - 1] === '-' ? 3 : 1) - (i > 0 ? 0.5 : 0);
      if (hit > score) score = hit;
    }
    if (score > 0) scored.push({ c, score });
  }
  scored.sort((a, b) => b.score - a.score || a.c.title.localeCompare(b.c.title));
  return scored.slice(0, limit).map((x) => x.c);
}

export function Notes() {
  const ix = content.value;
  if (!ix) return <Page><PageHeader title="Field notes" back={UP} /></Page>;
  return <NotesList ix={ix} />;
}

function NotesList({ ix }: { ix: ContentIndex }) {
  const s = state.value;
  const [draft, setDraft] = useState<Draft | null>(() => (arrival.newNote ? blank() : null));
  const [open, setOpen] = useState(() => {
    const now = arrival.newNote;
    arrival.newNote = false;
    return now;
  });
  const [tried, setTried] = useState(false);
  const [query, setQuery] = useState('');

  const notes = useMemo(
    () => [...s.notes].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at)),
    [s.notes],
  );

  const needle = fold(query).trim();
  const found = useMemo(() => {
    if (!needle) return notes;
    return notes.filter((n) => {
      const tags = n.concepts.map((id) => ix.conceptById[id]?.title ?? '').join(' ');
      return fold(`${n.title} ${n.by ?? ''} ${n.body} ${tags}`).includes(needle);
    });
  }, [notes, needle, ix]);

  const paged = useMore(found, 20);
  const months: { label: string; notes: FieldNote[] }[] = [];
  for (const n of paged.shown) {
    const label = monthOf(n.date);
    const last = months[months.length - 1];
    if (last && last.label === label) last.notes.push(n);
    else months.push({ label, notes: [n] });
  }

  const startNew = () => {
    if (!draft || draft.id) setDraft(blank());
    setTried(false);
    setOpen(true);
  };
  const startEdit = (n: FieldNote) => {
    if (!draft || draft.id !== n.id) setDraft(fromNote(n));
    setTried(false);
    setOpen(true);
  };
  const discard = () => {
    setOpen(false);
    setDraft(null);
    setTried(false);
  };
  const close = () => {
    setOpen(false);
    if (!draft) return;
    const original = draft.id ? notes.find((n) => n.id === draft.id) : undefined;
    const start = original ? fromNote(original) : { ...blank(), date: draft.date };
    const dirty = JSON.stringify({ ...draft, id: undefined }) !== JSON.stringify({ ...start, id: undefined });
    if (dirty) toast(draft.id ? 'Your changes are kept. Open the note again to finish.' : 'Draft kept. Press New note to finish it.');
    else setDraft(null);
  };
  const save = () => {
    if (!draft) return;
    const title = draft.title.trim();
    if (!title) {
      setTried(true);
      return;
    }
    saveFieldNote({
      id: draft.id,
      title,
      date: /^\d{4}-\d{2}-\d{2}$/.test(draft.date) ? draft.date : isoDay(),
      by: draft.by.trim() || undefined,
      body: draft.body.trim(),
      concepts: draft.concepts.filter((id) => ix.conceptById[id]),
    });
    toast('Note saved', { kind: 'done' });
    discard();
  };

  const empty = notes.length === 0;

  return (
    <Page>
      <PageHeader
        title="Field notes"
        lede="Notes from talks, seminars and readings, tagged to the concepts they touch."
        back={UP}
        actions={empty ? undefined : <Button variant="primary" icon="plus" onClick={startNew}>New note</Button>}
      />

      {empty ? (
        <EmptyState
          icon="note"
          title="No field notes yet"
          body="After a talk, a seminar or a reading, write what you heard and tag the concepts it touched. Each tag is a link, so the talk gets a place on the map."
          action={<Button variant="primary" icon="plus" onClick={startNew}>Write a note</Button>}
        />
      ) : (
        <>
          {notes.length >= 5 ? (
            <div class="note-filter">
              <TextInput
                label="Find a note"
                hideLabel
                type="search"
                icon="search"
                placeholder="Find a note by title, speaker, word or concept"
                value={query}
                onInput={setQuery}
              />
              <p class="note-filter__count" role="status">
                {needle ? `${found.length} of ${plural(notes.length, 'note')}` : plural(notes.length, 'note')}
              </p>
            </div>
          ) : null}

          {found.length === 0 ? (
            <EmptyState
              icon="search"
              title="No note matches that"
              body="Try a shorter word, a speaker's name or a concept."
              action={<Button onClick={() => setQuery('')}>Show all notes</Button>}
            />
          ) : (
            <>
              {months.map((m) => (
                <Section key={m.label} title={m.label} aside={plural(m.notes.length, 'note')}>
                  <ul class="note-list">
                    {m.notes.map((n) => (
                      <li key={n.id}>
                        <NoteCard ix={ix} note={n} onEdit={() => startEdit(n)} />
                      </li>
                    ))}
                  </ul>
                </Section>
              ))}
              {paged.button}
            </>
          )}
        </>
      )}

      <Sheet
        open={open && !!draft}
        onClose={close}
        title={draft?.id ? 'Edit note' : 'New field note'}
        lede="Write it while it is fresh. You can tag and tidy it later."
        size="lg"
        footer={
          <>
            <Button onClick={discard}>{draft?.id ? 'Discard changes' : 'Discard'}</Button>
            <Button variant="primary" onClick={save}>Save note</Button>
          </>
        }
      >
        {draft ? (
          <NoteEditor
            ix={ix}
            draft={draft}
            patch={(f) => setDraft((d) => (d ? f(d) : d))}
            titleError={tried && !draft.title.trim() ? 'Give the note a title so you can find it again.' : undefined}
            onSave={save}
          />
        ) : null}
      </Sheet>
    </Page>
  );
}

// ───────────────────────── One note ─────────────────────────

function NoteCard({ ix, note, onEdit }: { ix: ContentIndex; note: FieldNote; onEdit: () => void }) {
  const long = note.body.length > LONG_BODY;
  const [whole, setWhole] = useState(false);
  const tags = note.concepts.map((id) => ix.conceptById[id]).filter((c): c is Concept => !!c);
  return (
    <article class="note-card">
      <header class="note-card__head">
        <p class="note-card__meta">
          <time dateTime={note.date}>{shortDate(note.date)}</time>
          {note.by ? <span>{`, ${note.by}`}</span> : null}
        </p>
        <h3 class="note-card__title">{note.title}</h3>
      </header>
      {note.body ? (
        <>
          <p class={`note-card__body${long && !whole ? ' is-clamped' : ''}`}>{note.body}</p>
          {long ? (
            <div class="note-card__more">
              <Button variant="quiet" size="sm" onClick={() => setWhole(!whole)}>
                {whole ? 'Show less' : 'Show the whole note'}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
      {tags.length ? (
        <div class="note-card__tags">
          <span class="note-card__tags-label">Touches</span>
          <ul class="note-chips" aria-label="Concepts this note touches">
            {tags.map((c) => (
              <li key={c.id}>
                <Chip href={href('c', c.id)} strand={c.strand}>{c.title}</Chip>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p class="note-card__untagged">Not tagged yet. Edit the note to place it on the map.</p>
      )}
      <footer class="note-card__actions">
        <Button variant="quiet" size="sm" onClick={onEdit}>Edit note</Button>
        <InlineConfirm
          label="Delete note"
          icon="trash"
          size="sm"
          onConfirm={() => {
            deleteFieldNote(note.id);
            toast('Note deleted', { kind: 'done' });
          }}
        />
      </footer>
    </article>
  );
}

// ───────────────────────── The editor ─────────────────────────

function NoteEditor(p: {
  ix: ContentIndex;
  draft: Draft;
  patch: (f: (d: Draft) => Draft) => void;
  titleError?: string;
  onSave: () => void;
}) {
  const { ix, draft, patch } = p;
  const [q, setQ] = useState('');
  const sug = useAiAction((signal, text: string) => suggestConcepts(text, { signal }));

  const matches = useMemo(() => matchConcepts(ix, q), [ix, q]);
  const tagged = draft.concepts.map((id) => ix.conceptById[id]).filter((c): c is Concept => !!c);
  const suggested = (sug.data ?? []).map((id) => ix.conceptById[id]).filter((c): c is Concept => !!c);
  const noteText = `${draft.title}\n${draft.body}`.trim();
  const enough = draft.body.trim().length >= 40;

  const toggle = (id: string) =>
    patch((d) => ({ ...d, concepts: d.concepts.includes(id) ? d.concepts.filter((x) => x !== id) : [...d.concepts, id] }));
  const remove = (id: string) => {
    toggle(id);
    document.getElementById(PICK_ID)?.focus();
  };

  return (
    <Stack gap={5}>
      <TextInput
        label="Title"
        hint="The talk or reading this note is about."
        value={draft.title}
        error={p.titleError}
        onInput={(title) => patch((d) => ({ ...d, title }))}
      />
      <div class="note-form-row">
        <TextInput label="Date" type="date" value={draft.date} onInput={(date) => patch((d) => ({ ...d, date }))} />
        <TextInput
          label="Speaker or author"
          aside="optional"
          autocomplete="off"
          value={draft.by}
          onInput={(by) => patch((d) => ({ ...d, by }))}
        />
      </div>
      <TextArea
        label="The note"
        hint="What was said, what struck you, what you want to look up."
        rows={6}
        count
        value={draft.body}
        onInput={(body) => patch((d) => ({ ...d, body }))}
        aside={<DictateButton onText={(t) => patch((d) => ({ ...d, body: d.body ? `${d.body} ${t}` : t }))} />}
      />

      <div class="note-pick">
        <TextInput
          id={PICK_ID}
          label="Concepts it touches"
          hint="Type to search the field, then press a concept to tag it. Enter tags the first match."
          type="search"
          icon="search"
          aside={draft.concepts.length ? `${tagged.length} tagged` : 'optional'}
          value={q}
          onInput={setQ}
          onEnter={() => {
            const first = matches.find((c) => !draft.concepts.includes(c.id));
            if (first) {
              toggle(first.id);
              setQ('');
            }
          }}
        />
        <p class="u-visually-hidden" role="status">
          {q.trim() ? (matches.length ? `${plural(matches.length, 'matching concept')}` : 'No matching concept') : ''}
        </p>
        {q.trim() && matches.length === 0 ? (
          <p class="note-pick__none">No concept matches that. Try a shorter word or another name for the idea.</p>
        ) : null}
        {matches.length ? (
          <ul class="note-chips" aria-label="Matching concepts">
            {matches.map((c) => (
              <li key={c.id}>
                <Chip
                  icon={draft.concepts.includes(c.id) ? 'check' : 'plus'}
                  strand={c.strand}
                  selected={draft.concepts.includes(c.id)}
                  onClick={() => toggle(c.id)}
                >
                  {c.title}
                </Chip>
              </li>
            ))}
          </ul>
        ) : null}

        {tagged.length ? (
          <div class="note-pick__group">
            <p class="note-pick__label">Tagged, press one to remove it</p>
            <ul class="note-chips" aria-label="Tagged concepts">
              {tagged.map((c) => (
                <li key={c.id}>
                  <Chip icon="cross" strand={c.strand} selected onClick={() => remove(c.id)}>{c.title}</Chip>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {can.value.ai ? (
          <div class="note-pick__group">
            {sug.status === 'thinking' ? (
              <Cluster>
                <span class="note-pick__label" role="status">Thinking…</span>
                <Button size="sm" icon="stop" onClick={sug.stop}>Stop</Button>
              </Cluster>
            ) : (
              <Cluster>
                <Button size="sm" icon="sparkle" disabled={!enough} onClick={() => void sug.run(noteText)}>
                  Suggest concepts
                </Button>
                {!enough ? <span class="note-pick__label">Write a sentence or two first.</span> : null}
              </Cluster>
            )}
            {sug.error ? <p class="note-pick__none" role="status">{sug.error.message}</p> : null}
            {sug.status === 'done' && suggested.length === 0 ? (
              <p class="note-pick__none" role="status">Claude found no concept that fits this note. You can still tag it by search.</p>
            ) : null}
            {sug.status === 'done' && suggested.length ? (
              <>
                <p class="note-pick__label">Suggested, press one to tag it</p>
                <ul class="note-chips" aria-label="Suggested concepts">
                  {suggested.map((c) => (
                    <li key={c.id}>
                      <Chip
                        icon={draft.concepts.includes(c.id) ? 'check' : 'plus'}
                        strand={c.strand}
                        selected={draft.concepts.includes(c.id)}
                        onClick={() => toggle(c.id)}
                      >
                        {c.title}
                      </Chip>
                    </li>
                  ))}
                </ul>
                <AiNote />
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </Stack>
  );
}
