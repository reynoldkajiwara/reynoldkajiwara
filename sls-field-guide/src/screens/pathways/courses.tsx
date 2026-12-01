/** Courses: the department's courses mapped to the ideas a student is likely to meet in them. */
import { signal } from '@preact/signals';
import { content, slug } from '../../lib/content';
import { filmFor, filmLeadIn, filmLength } from '../../lib/films';
import { href, route } from '../../lib/router';
import { state } from '../../lib/store';
import type { Course } from '../../lib/types';
import { Button, Cluster, EmptyState, FilmPlayer, Icon, Page, PageHeader, Section, Stack, TextInput } from '../../ui';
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
  const hay = norm(`${c.code} ${c.code.replace(/\s+/g, '')} ${c.title} ${c.about}`);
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
              body="Try a course number, or one word from the title. The search looks at codes, titles and descriptions."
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

      <Section title="Source and official pages">
        <OfficialSources lead={DRAWN} first={[{ label: `${c.code} in the public catalog`, url: c.sourceUrl }]} />
      </Section>
    </Page>
  );
}
