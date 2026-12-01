/** About: what this is, how learning works here, how the content was made and checked, and this copy's version. */
import { APP_NAME } from '../../lib/brand';
import { content } from '../../lib/content';
import { CATALOG, SLS_ADVISING, SLS_BA, type OfficialLink } from '../../lib/official';
import { can } from '../../lib/platform';
import { href } from '../../lib/router';
import { Callout, Page, PageHeader, Prose, Section, Stack, StatLine } from '../../ui';
import { plural } from './shared';

const HOW: { head: string; text: string }[] = [
  { head: 'Guess first.', text: 'A lesson opens with a question before the explanation. A first guess, right or wrong, makes the answer stick.' },
  { head: 'One idea at a time.', text: 'The gist, a concrete case, why it matters at an advising desk, and how to say it to a student.' },
  { head: 'Recall, not rereading.', text: 'Questions make you pull the idea out of memory, which is what makes it stay.' },
  { head: 'Spaced and mixed.', text: 'Each question comes back just before you would forget it, mixed in with questions from other strands.' },
  { head: 'In your own words.', text: 'Explaining an idea as you would to a student shows what you really hold, and what to look at again.' },
];

const KEYS: { keys: string[]; join?: string; does: string }[] = [
  { keys: ['/'], does: 'Search everything' },
  { keys: ['Ctrl', 'K'], join: '+', does: 'Search everything (Cmd + K on a Mac)' },
  { keys: ['Esc'], does: 'Close search, a sheet or a question to confirm' },
  { keys: ['1', '2', '3', '4'], does: 'Pick a choice, or grade your own recall' },
  { keys: ['T', 'F'], does: 'Answer true or false' },
  { keys: ['S', 'N'], does: 'Sure or not sure, when asked how sure you are' },
  { keys: ['Space'], does: 'Show the answer to a recall question' },
  { keys: ['Enter'], does: 'Continue to the next question' },
  { keys: ['Arrow keys'], does: 'Move within a row of tabs or a switch' },
];

/** A link to one of the department's official pages, opening in a new tab. */
function OffLink({ link, children }: { link: OfficialLink; children: string }) {
  return (
    <a href={link.url} target="_blank" rel="noopener">
      {children}
      <span class="u-visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

function builtOn(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

export function About() {
  const ix = content.value;
  if (!ix) return null;

  return (
    <Page>
      <PageHeader
        title={
          <>
            About <span lang="haw">{APP_NAME}</span>
          </>
        }
        back={{ href: href('today'), label: 'Today' }}
        lede="What this guide is, how it teaches, and how far to trust what it says."
      />

      <Section title="What this is">
        <Prose
          paragraphs={[
            'A field guide to Second Language Studies (SLS): how languages are learned and taught, how they are assessed and researched, and how they live in society. It covers the field in nine strands, each at two depths.',
            'It was made for one reader: the undergraduate advisor in the Department of Second Language Studies at the University of Hawaiʻi at Mānoa, who works beside the field every day and wants to know it well enough to explain any core idea to a student in two sentences, say where a course leads, and connect an interest to real work.',
          ]}
        />
        <p class="u-read today-about__p">
          In Hawaiian, <span lang="haw">aʻo</span> means both to learn and to teach. This is not a language-learning app. It
          teaches about language learning.
        </p>
      </Section>

      <Section title="How learning works here">
        <ol class="today-how">
          {HOW.map((h) => (
            <li key={h.head}>
              <strong>{h.head}</strong> {h.text}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="How the content was made and checked">
        <Stack gap={5}>
          <Prose
            paragraphs={[
              'The content was drafted by an AI model from the published literature, then independently fact-checked against sources. Every concept lists the works it rests on, and every debate lists its sources.',
              'Errors are still possible. A summary can flatten a careful argument, a date can be wrong, and a field moves on after an entry is written. The sources on each entry are the authority, not the entry.',
            ]}
          />
          <Callout kind="caution" title="If something looks wrong">
            <p>
              Check the source cited on the entry. If the entry and the source disagree, trust the source, and{' '}
              <a href={href('notes')}>write it down in your notebook</a> with the concept tagged, so the correction is
              waiting the next time you meet the idea.
            </p>
          </Callout>
          <div class="ui-prose">
            <p>
              Program facts, such as courses and what they cover, come only from the department’s public pages and link
              back to them. This guide never states policy. Degree requirements and current offerings live on the
              department’s <OffLink link={SLS_BA}>Bachelor of Arts page</OffLink>, in the{' '}
              <OffLink link={CATALOG}>current University of Hawaiʻi at Mānoa Catalog</OffLink>, and with{' '}
              <OffLink link={SLS_ADVISING}>Second Language Studies (SLS) advising</OffLink>. Those are the places to
              check before advising anyone.
            </p>
            {/* Only where Claude features exist (inside the claude.ai artifact); the plain site has none. */}
            {can.value.ai ? (
              <p>
                Answers and feedback from Claude, where they appear, are marked as such. They can be wrong too, and the
                sources on the entry stay the authority.
              </p>
            ) : null}
          </div>
        </Stack>
      </Section>

      <Section title="Keyboard shortcuts">
        <dl class="today-keys">
          {KEYS.map((k) => (
            <div class="today-keys__row" key={k.does}>
              <dt class="today-keys__keys">
                {k.keys.map((key, i) => (
                  <span class="today-keys__key" key={key}>
                    {i > 0 && k.join ? <span class="today-keys__join">{k.join}</span> : null}
                    <kbd class="today-kbd">{key}</kbd>
                  </span>
                ))}
              </dt>
              <dd class="today-keys__does">{k.does}</dd>
            </div>
          ))}
        </dl>
        <p class="today-keys__note">Question shortcuts stand down while you are typing.</p>
      </Section>

      <Section title="Type">
        <Prose
          paragraphs={[
            'Reading text is set in Gentium Book Plus, by SIL International. Controls and labels are set in Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono, by the Braille Institute. All three are used under the SIL Open Font License.',
          ]}
        />
      </Section>

      <Section title="This copy">
        <Stack gap={1} class="today-copy">
          <StatLine label="Content version" value={<span class="u-mono">{ix.version}</span>} />
          <StatLine label="Built" value={builtOn(ix.builtAt)} />
          <StatLine
            label="Holds"
            value={`${plural(ix.concepts.length, 'concept', 'concepts')}, ${plural(ix.items.length, 'question', 'questions')}`}
          />
        </Stack>
        <p class="today-copy__links">
          <a href={href('prefs')}>Preferences and your data</a>
        </p>
      </Section>
    </Page>
  );
}
