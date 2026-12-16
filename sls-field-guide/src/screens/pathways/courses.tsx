/** Courses: the department's courses mapped to the ideas a student is likely to meet in them. */
import { signal } from '@preact/signals';
import { content, slug } from '../../lib/content';
import { filmFor, filmLeadIn, filmLength } from '../../lib/films';
import { href, route } from '../../lib/router';
import { state } from '../../lib/store';
import type { ComponentChildren } from 'preact';
import type { Course, CourseDetail, CourseVariant, Designation } from '../../lib/types';
import { COURSE_NOTE, DESIGNATION_LABEL, designationNote, hasSyllabusDetail } from '../../lib/courses';
import {
  Button, Cluster, EmptyState, FilmPlayer, Icon, Page, PageHeader, Section, Stack, Tag, TermList, TextInput,
} from '../../ui';
import { CATALOG, SLS_ADVISING } from '../../lib/official';
import { ConceptList, NotFound, OfficialSources, Row, UP, conceptsOf, learnedCount, plural } from './shared';

const COURSES = { href: href('courses'), label: 'Courses' };

/** The standing note's lead: the guide maps ideas from the catalog, it never states policy. */
const DRAWN = 'Drawn from the public catalog.';

/** The search last typed, kept while the app is open so coming back from a course lands where you were. */
const query = signal('');

/** "SLS 302" is a 300-level course. Codes without a number fall into one last group. */
function levelOf(c: Course): number {
  const m = /(\d)\d{2}/.exec(c.code);
  return m ? Number(m[1]) * 100 : 0;
}

const norm = (t: string) => t.toLowerCase().replace(/\s+/g, ' ').trim();

function matches(c: Course, q: string): boolean {
  if (!q) return true;
  const extra = [...(c.topics ?? []), ...(c.offerings ?? []).map((o) => `${o.label} ${o.title ?? ''}`)].join(' ');
  const hay = norm(`${c.code} ${c.code.replace(/\s+/g, '')} ${c.title} ${c.about} ${extra}`);
  return q.split(' ').every((word) => hay.includes(word));
}

export function Courses() {
  const ix = content.value;
  const s = state.value;
  if (!ix) return <Page><PageHeader title="Courses" back={UP} /></Page>;

  const q = norm(query.value);
  const sorted = [...ix.courses].sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true }));
  const found = sorted.filter((c) => matches(c, q));
  const levels = [...new Set(found.map(levelOf))].sort((a, b) => (a || 9999) - (b || 9999));

  return (
    <Page>
      <PageHeader
        title="Courses"
        lede="Department courses, each mapped to the ideas a student is likely to meet in it."
        back={UP}
      />

      {sorted.length === 0 ? (
        <EmptyState
          icon="book"
          title="No courses yet"
          body="Courses from the public catalog will be listed here, each with the concepts behind it."
          action={<Button href={UP.href}>Back to pathways</Button>}
        />
      ) : (
        <>
          <div class="path-find">
            <TextInput
              label="Find a course"
              hint="A number such as 302, or a word from the title."
              type="search"
              icon="search"
              value={query.value}
              onInput={(v) => {
                query.value = v;
              }}
            />
            <p class="path-find__count" role="status">
              {q ? `${found.length} of ${plural(sorted.length, 'course', 'courses')}` : plural(sorted.length, 'course', 'courses')}
            </p>
          </div>

          {found.length === 0 ? (
            <EmptyState
              icon="search"
              title="No course matches that"
              body="Try a course number, or one word from the title. The search looks at codes, titles, descriptions and topics."
              action={<Button onClick={() => { query.value = ''; }}>Clear the search</Button>}
            />
          ) : (
            levels.map((level) => {
              const list = found.filter((c) => levelOf(c) === level);
              return (
                <Section key={level} title={level ? `${level} level` : 'Other courses'} aside={plural(list.length, 'course', 'courses')}>
                  <ul class="ui-rows">
                    {list.map((c) => {
                      const concepts = conceptsOf(ix, c.concepts);
                      const learned = learnedCount(s, concepts);
                      const film = filmFor(ix, 'course', slug(c.code));
                      return (
                        <li key={c.code}>
                          <Row
                            href={href('course', slug(c.code))}
                            lead={<span class="path-code">{c.code}</span>}
                            title={c.title}
                            text={c.about}
                            clamp
                            meta={
                              concepts.length || film ? (
                                <>
                                  {concepts.length ? (
                                    <span class="path-row__note">
                                      {plural(concepts.length, 'idea', 'ideas')}, {learned} learned
                                    </span>
                                  ) : null}
                                  {film ? (
                                    <span class="path-row__film">
                                      <Icon name="film" size={14} />
                                      Film, {filmLength(film.seconds)}
                                    </span>
                                  ) : null}
                                </>
                              ) : undefined
                            }
                          />
                        </li>
                      );
                    })}
                  </ul>
                </Section>
              );
            })
          )}

          <Section title="Official pages">
            <OfficialSources lead={DRAWN} />
          </Section>
        </>
      )}
    </Page>
  );
}

export function CoursePage() {
  const ix = content.value;
  const s = state.value;
  const c = ix?.courseBySlug[route.value.id ?? ''];
  if (!ix || !c) return <NotFound title="Course not found" back={COURSES} action="See all courses" />;

  const concepts = conceptsOf(ix, c.concepts);
  const learned = learnedCount(s, concepts);
  const nextUp = concepts.find((k) => !s.concepts[k.id]?.learned);
  const film = filmFor(ix, 'course', slug(c.code));

  const ideas = (
    <Section
        title="Ideas a student is likely to meet"
        aside={concepts.length ? `You have learned ${learned} of ${concepts.length}` : undefined}
      >
        {concepts.length ? (
          <Stack gap={4}>
            <ConceptList concepts={concepts} />
            {nextUp ? (
              <Cluster>
                <Button variant="primary" href={href('learn', nextUp.id)}>
                  Learn {nextUp.title}
                </Button>
              </Cluster>
            ) : null}
          </Stack>
        ) : (
          <EmptyState
            icon="field"
            title="No ideas mapped yet"
            body="The concepts a student is likely to meet in this course will be listed here. The catalog page below has the full description."
          />
        )}
      </Section>
  );

  // As on a pathway page: with a film the page takes the wide column; on a phone the film comes first,
  // centered, and from 37.5rem it sits beside the text.
  return (
    <Page wide={!!film}>
      <PageHeader eyebrow={c.code} title={c.title} lede={c.about} back={COURSES} />
      <CourseFacts course={c} />

      {film ? (
        <div class="path-filmed">
          <div class="path-filmed__film">
            <p class="path-filmed__intro">{filmLeadIn(film.seconds, 'this course')}</p>
            <FilmPlayer film={film} />
            <p class="path-filmed__after">
              To see when {c.code} is offered, check the{' '}
              <a href={CATALOG.url} target="_blank" rel="noopener">
                current catalog<span class="u-visually-hidden"> (opens in a new tab)</span>
              </a>{' '}
              or{' '}
              <a href={SLS_ADVISING.url} target="_blank" rel="noopener">
                ask the department<span class="u-visually-hidden"> (opens in a new tab)</span>
              </a>
              .
            </p>
          </div>
          <div class="path-filmed__text">{ideas}</div>
        </div>
      ) : (
        ideas
      )}

      <CourseSyllabus course={c} />

      <Section title="Source and official pages">
        <OfficialSources
          lead={DRAWN}
          first={[{ label: `${c.code} in the public catalog`, url: c.sourceUrl }]}
          standing={c.prereq || hasSyllabusDetail(c) ? COURSE_NOTE : undefined}
        />
      </Section>
    </Page>
  );
}

// ───────────────────────── From the syllabus ─────────────────────────
// Every part below draws nothing when its field is absent, so a course with only a catalog description reads as before.

/** Prerequisite and designations, set under the header. */
function CourseFacts({ course: c }: { course: Course }) {
  const desig = c.designations ?? [];
  if (!c.prereq && !desig.length) return null;
  return (
    <dl class="path-facts path-facts--course">
      {c.prereq ? (
        <div class="path-facts__row">
          <dt class="path-facts__label">Prerequisite</dt>
          <dd class="path-facts__text">{c.prereq}</dd>
        </div>
      ) : null}
      {desig.length ? (
        <div class="path-facts__row">
          <dt class="path-facts__label">Designations</dt>
          <dd class="path-facts__text">
            <Designations codes={desig} />
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

/** Each code as a tag with its full name, and the note that Focus designations go by section and term. */
function Designations({ codes, note = true, label }: { codes: readonly Designation[]; note?: boolean; label?: string }) {
  return (
    <>
      <ul class="path-desig" role="list" aria-label={label}>
        {codes.map((d) => (
          <li key={d} class="path-desig__item">
            <Tag tone="accent">{d}</Tag>
            <span>{DESIGNATION_LABEL[d]}</span>
          </li>
        ))}
      </ul>
      {note ? <p class="path-desig__note">{designationNote(codes)}</p> : null}
    </>
  );
}

/** A section that opens on request, for the longer lists. Closed by default so the page stays short. */
function Reveal({ title, count, children }: { title: string; count?: number; children: ComponentChildren }) {
  return (
    <details class="path-reveal path-reveal--course">
      <summary class="path-reveal__summary">
        <Icon name="chevron-right" size={18} class="path-reveal__chev" />
        <span>{title}</span>
        {count ? <span class="path-reveal__count">{count}</span> : null}
      </summary>
      <div class="path-reveal__body">{children}</div>
    </details>
  );
}

function TopicList({ topics }: { topics: readonly string[] }) {
  return (
    <ul class="path-topics" role="list">
      {topics.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

/** Theories, readings, resources and grade weights, each in its own closed section. */
function DetailReveals({ detail: d }: { detail: CourseDetail }) {
  const theories = d.theories ?? [];
  const readings = d.readings ?? [];
  const resources = d.resources ?? [];
  const weights = d.assessment ?? [];
  if (!theories.length && !readings.length && !resources.length && !weights.length) return null;
  return (
    <div class="path-reveals">
      {theories.length ? (
        <Reveal title="Key theories and ideas" count={theories.length}>
          <TermList terms={theories.map((t) => ({ term: t.name, def: t.gist }))} />
        </Reveal>
      ) : null}
      {readings.length ? (
        <Reveal title="Readings" count={readings.length}>
          <ol class="ui-sources" role="list">
            {readings.map((cite) => (
              <li key={cite} class="ui-sources__item">
                <span class="ui-sources__cite">{cite}</span>
              </li>
            ))}
          </ol>
        </Reveal>
      ) : null}
      {resources.length ? (
        <Reveal title="Resources and projects" count={resources.length}>
          <TopicList topics={resources} />
        </Reveal>
      ) : null}
      {weights.length ? (
        <Reveal title="How the grade was weighted">
          <dl class="path-weights">
            {weights.map((w) => (
              <div key={w.task} class="path-weights__row">
                <dt>{w.task}</dt>
                <dd>{w.weight}%</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      ) : null}
    </div>
  );
}

/** One offering of a topics course, or one version of a course. */
function Variant({ v }: { v: CourseVariant }) {
  const desig = v.designations ?? [];
  return (
    <article class="path-variant">
      <h3 class="path-variant__title">{v.label}</h3>
      {v.title && !v.label.toLowerCase().includes(v.title.toLowerCase()) ? <p class="path-variant__sub">{v.title}</p> : null}
      {v.summary ? <p class="path-variant__summary">{v.summary}</p> : null}
      {desig.length ? <Designations codes={desig} note={false} label="Designations it has carried" /> : null}
      {v.topics?.length ? <TopicList topics={v.topics} /> : null}
      <DetailReveals detail={v} />
    </article>
  );
}

function CourseSyllabus({ course: c }: { course: Course }) {
  const offerings = c.offerings ?? [];
  const versions = c.versions ?? [];
  const faq = c.faq ?? [];
  const own = Boolean(c.topics?.length || c.theories?.length || c.readings?.length || c.resources?.length || c.assessment?.length);
  return (
    <>
      {own ? (
        <Section title="What the course covers" aside="From course syllabi">
          <Stack gap={4}>
            {c.topics?.length ? <TopicList topics={c.topics} /> : null}
            <DetailReveals detail={c} />
          </Stack>
        </Section>
      ) : null}

      {offerings.length ? (
        <Section title={`Topics taught as ${c.code}`} aside={`${offerings.length} topics`}>
          <Stack gap={6}>
            <p class="path-variant__lede">
              {c.code} is a topics course: its theme changes with the title in the class schedule. These are the topics
              described in recent syllabi.
            </p>
            {offerings.map((v) => (
              <Variant key={v.label} v={v} />
            ))}
          </Stack>
        </Section>
      ) : null}

      {versions.length ? (
        <Section title="Versions of the course" aside={`${versions.length} versions`}>
          <Stack gap={6}>
            <p class="path-variant__lede">
              Sections of {c.code} have been taught from different syllabi. Each version is labeled by term.
            </p>
            {versions.map((v) => (
              <Variant key={v.label} v={v} />
            ))}
          </Stack>
        </Section>
      ) : null}

      {faq.length ? (
        <Section title="Questions students ask">
          <div class="path-reveals">
            {faq.map((f) => (
              <details key={f.q} class="path-reveal path-reveal--course">
                <summary class="path-reveal__summary">
                  <Icon name="chevron-right" size={18} class="path-reveal__chev" />
                  <span>{f.q}</span>
                </summary>
                <div class="path-reveal__body">
                  <p class="path-reveal__answer">{f.a}</p>
                </div>
              </details>
            ))}
          </div>
        </Section>
      ) : null}
    </>
  );
}
