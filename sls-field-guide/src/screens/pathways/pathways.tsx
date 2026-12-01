/** Pathways (the list, by family) and one pathway. */
import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { content } from '../../lib/content';
import { filmFor, filmLeadIn, pathwaysWithFilms } from '../../lib/films';
import { href, route } from '../../lib/router';
import { state } from '../../lib/store';
import {
  Button, Callout, Chip, Cluster, EmptyState, FilmPlayer, Icon, Page, PageHeader, Section, Segmented, Stack, StrandMark,
} from '../../ui';
import {
  CheckedNote, ConceptList, FAMILIES, LinkRows, NotFound, PathwayRow, Row, UP, askerOf, conceptsOf, isPracticed, learnedCount,
  plural, type Family,
} from './shared';

const SOURCES_ID = 'path-sources';

/** Move to the pathway's sources and put focus on their heading, as a link within the page would. */
function toSources() {
  const heading = document.getElementById(SOURCES_ID)?.querySelector<HTMLElement>('h2');
  if (!heading) return;
  heading.setAttribute('tabindex', '-1');
  heading.scrollIntoView({ block: 'start' });
  heading.focus({ preventScroll: true });
}

/** The family last looked at, kept while the app is open so coming back from a pathway lands where you were. */
const chosenFamily = signal<Family | null>(null);

export function Pathways() {
  const ix = content.value;
  const s = state.value;
  if (!ix) return <Page><PageHeader title="Pathways" /></Page>;

  const first = FAMILIES.find((f) => ix.pathways.some((p) => p.family === f.value))?.value ?? 'teach';
  const family = chosenFamily.value ?? first;
  const info = FAMILIES.find((f) => f.value === family) ?? FAMILIES[0];
  const list = ix.pathways.filter((p) => p.family === family);
  const practiced = ix.scenarios.filter((q) => isPracticed(s, q.id)).length;
  const filmed = pathwaysWithFilms(ix).map((id) => ix.pathwayById[id]);

  return (
    <Page>
      <PageHeader
        title="Pathways"
        lede="What people do with Second Language Studies, and the first steps toward each kind of work."
      />

      {filmed.length ? (
        <Section title="Watch first" aside={filmed.length === 1 ? 'A short film' : plural(filmed.length, 'short film', 'short films')}>
          <ul class="ui-rows path-watch">
            {filmed.map((p) => (
              <li key={p.id}>
                <PathwayRow pathway={p} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <Section title="Kinds of work" aside={ix.pathways.length ? plural(ix.pathways.length, 'pathway', 'pathways') : undefined}>
        {ix.pathways.length === 0 ? (
          <EmptyState
            icon="pathways"
            title="No pathways yet"
            body="Each kind of work will be listed here with what it is like, how to get in and first steps. The field map is ready in the meantime."
            action={<Button href={href('field')}>Open the field</Button>}
          />
        ) : (
          <Stack gap={4}>
            <Segmented<Family>
              label="Kind of work"
              block
              options={FAMILIES.map((f) => ({ value: f.value, label: f.label }))}
              value={family}
              onChange={(v) => {
                chosenFamily.value = v;
              }}
            />
            <p class="path-family">
              <span class="path-family__text">{info.blurb}</span>
              <span class="path-family__n">{plural(list.length, 'pathway', 'pathways')}</span>
            </p>
            {list.length ? (
              <ul class="ui-rows">
                {list.map((p) => (
                  <li key={p.id}>
                    <PathwayRow pathway={p} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="pathways"
                title={`Nothing under ${info.label} yet`}
                body="Pathways of this kind will appear here as the guide grows. The other kinds are ready to read now."
                action={<Button onClick={() => { chosenFamily.value = first; }}>Show {FAMILIES.find((f) => f.value === first)?.label ?? 'Teach'}</Button>}
              />
            )}
          </Stack>
        )}
      </Section>

      <Section title="Also in Pathways">
        <nav class="path-doors" aria-label="Also in Pathways">
          <a class="path-door" href={href('desk')}>
            <span class="path-door__title">
              <span>The advising desk</span>
              <Icon name="forward" size={18} />
            </span>
            <span class="path-door__text">Questions people bring to an advisor. Write your answer, then compare it with what a strong one covers.</span>
            <span class="path-door__note">
              {plural(ix.scenarios.length, 'question', 'questions')}
              {practiced ? `, ${practiced} practiced` : ''}
            </span>
          </a>
          <a class="path-door" href={href('courses')}>
            <span class="path-door__title">
              <span>Courses</span>
              <Icon name="forward" size={18} />
            </span>
            <span class="path-door__text">Department courses, each mapped to the ideas a student is likely to meet in it.</span>
            <span class="path-door__note">{plural(ix.courses.length, 'course', 'courses')}</span>
          </a>
        </nav>
      </Section>
    </Page>
  );
}

export function PathwayPage() {
  const ix = content.value;
  const s = state.value;
  const p = ix?.pathwayById[route.value.id ?? ''];

  // Going back to Pathways lands on this pathway's kind of work, however the page was reached.
  const ownFamily = p?.family;
  useEffect(() => {
    if (ownFamily) chosenFamily.value = ownFamily;
  }, [ownFamily]);

  if (!ix || !p) return <NotFound title="Pathway not found" back={UP} action="See all pathways" />;

  const family = FAMILIES.find((f) => f.value === p.family);
  const concepts = conceptsOf(ix, p.concepts);
  const learned = learnedCount(s, concepts);
  const strands = p.draws.filter((id) => ix.strandById[id]);
  const asked = ix.scenarios.filter((q) => q.pathways?.includes(p.id));
  const links = p.links.filter((l) => l.url && l.label);
  const film = filmFor(ix, 'pathway', p.id);

  const facts: { label: string; text: string }[] = [
    { label: 'What it is like', text: p.work },
    { label: 'Getting in', text: p.entry },
    { label: 'Further study', text: p.growth ?? '' },
    { label: 'Example titles', text: p.titles.join(', ') },
    { label: 'Example employers', text: p.employers.join(', ') },
  ].filter((f) => f.text);

  const work = (
    <Section title="The work">
      <dl class="path-facts">
        {facts.map((f) => (
          <div class="path-facts__row" key={f.label}>
            <dt class="path-facts__label">{f.label}</dt>
            <dd class="path-facts__text">{f.text}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );

  // With a film the page takes the wide column, so the text keeps a full measure beside the film.
  return (
    <Page wide={!!film}>
      <PageHeader eyebrow={family ? `Pathway, ${family.label.toLowerCase()}` : 'Pathway'} title={p.title} lede={p.summary} back={UP} />

      {film ? (
        // With a film: on a phone the film comes first, centered; from 37.5rem it sits beside the text.
        <div class="path-filmed">
          <div class="path-filmed__film">
            <p class="path-filmed__intro">{filmLeadIn(film.seconds, 'this path')}</p>
            <FilmPlayer film={film} />
            {links.length ? (
              <p class="path-filmed__after">
                Before you plan, check the{' '}
                <button type="button" class="path-jump" onClick={toSources}>
                  sources listed below
                </button>
                .
              </p>
            ) : null}
          </div>
          <div class="path-filmed__text">{work}</div>
        </div>
      ) : (
        work
      )}

      {p.firstSteps.length ? (
        <Section title="First steps for an undergraduate">
          <ol class="path-steps" role="list">
            {p.firstSteps.map((step) => (
              <li key={step}>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {p.caveats || p.hawaii ? (
        <Section title="Worth knowing">
          <Stack gap={4}>
            {p.caveats ? <Callout kind="caution" title="Honest limits">{p.caveats}</Callout> : null}
            {p.hawaii ? <Callout kind="hawaii">{p.hawaii}</Callout> : null}
          </Stack>
        </Section>
      ) : null}

      <Section
        title="What it draws on"
        aside={concepts.length ? `You have learned ${learned} of ${concepts.length}` : undefined}
      >
        <Stack gap={4}>
          {strands.length ? (
            <Cluster>
              {strands.map((id) => (
                <Chip key={id} strand={id} href={href('strand', id)}>
                  <StrandMark strand={id} size="sm" label />
                </Chip>
              ))}
            </Cluster>
          ) : null}
          {concepts.length ? (
            <>
              <ConceptList concepts={concepts} />
              <Cluster>
                <Button variant="primary" href={href('drill', `path-${p.id}`)}>
                  Practice these
                </Button>
              </Cluster>
            </>
          ) : (
            <EmptyState
              icon="field"
              title="No ideas linked yet"
              body="The concepts this work uses day to day will be listed here. The strands above are a good place to start."
            />
          )}
        </Stack>
      </Section>

      {asked.length ? (
        <Section title="Asked at the advising desk" aside={<a href={href('desk')}>All questions</a>}>
          <ul class="ui-rows">
            {asked.map((q) => (
              <li key={q.id}>
                <Row
                  href={href('ask', q.id)}
                  quote
                  title={`“${q.ask}”`}
                  meta={
                    <span class="path-row__note">
                      {askerOf(q.who).one} asks{isPracticed(s, q.id) ? ', practiced' : ''}
                    </span>
                  }
                />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {links.length ? (
        <Section title="Sources to check" id={SOURCES_ID}>
          <Stack gap={3}>
            <LinkRows links={links} />
            <CheckedNote checked={p.checked} />
          </Stack>
        </Section>
      ) : null}
    </Page>
  );
}
