/**
 * Component gallery. Development only: it is not part of the build.
 * Run `npx vite` and open /src/ui/gallery/index.html (add ?theme=dark or ?theme=light to force a theme).
 */
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../../styles/tokens.css';
import '../../styles/base.css';
import '../../styles/ui-core.css';
import '../../styles/ui-feedback.css';
import '../../styles/ui-domain.css';
import { content, setContent } from '../../lib/content';
import { STRAND_IDS, type Mastery, type StrandId } from '../../lib/types';
import {
  Button, Callout, Chip, Cluster, ConceptLink, ConceptRow, EmptyState, ExampleBlock, Highlight, Icon, ICON_NAMES, IconButton,
  InlineConfirm, MasteryMark, Meter, Page, PageHeader, PersonChip, Prose, RadioCards, Ring, SaveStatus, SayIt, Section,
  Segmented, Sheet, SourceList, Stack, StatLine, StrandMark, StrandTabs, Tag, TermList, TextArea, TextInput, ToastHost,
  Toggle, toast,
} from '../index';

const theme = new URLSearchParams(location.search).get('theme');
if (theme === 'dark' || theme === 'light') document.documentElement.setAttribute('data-theme', theme);

const MASTERY: Mastery[] = ['new', 'learning', 'familiar', 'solid'];

function Gallery() {
  const ix = content.value;
  const [seg, setSeg] = useState<'a' | 'b' | 'c'>('a');
  const [on, setOn] = useState(true);
  const [text, setText] = useState('');
  const [long, setLong] = useState('Exposure alone is not enough. What is noticed becomes intake.');
  const [mins, setMins] = useState<5 | 10 | 20>(10);
  const [goals, setGoals] = useState<string[]>(['explain']);
  const [strand, setStrand] = useState<StrandId | null>('teaching');
  const [sheet, setSheet] = useState(false);
  if (!ix) return <Page><p>Loading content…</p></Page>;
  const c = ix.concepts[2] ?? ix.concepts[0];
  return (
    <Page wide>
      <PageHeader
        eyebrow="src/ui"
        title="Component gallery"
        lede="Every shared component, in the current theme."
        back={{ href: '/', label: 'The app' }}
        actions={<Button icon="plus">New note</Button>}
      />

      <Section title="Buttons" aside="primary, secondary, quiet, danger">
        <Stack>
          <Cluster>
            <Button variant="primary">Start review</Button>
            <Button>Read the entry</Button>
            <Button variant="quiet">Skip for now</Button>
            <Button variant="danger" icon="trash">Delete note</Button>
            <Button variant="primary" disabled>Disabled</Button>
          </Cluster>
          <Cluster>
            <Button variant="primary" size="lg" iconAfter="forward">Continue</Button>
            <Button size="sm" icon="shuffle">Mixed quiz</Button>
            <Button size="sm" variant="quiet" icon="sparkle">Ask Claude</Button>
            <IconButton icon="star" label="Star this concept" />
            <IconButton icon="star-filled" label="Remove star" pressed />
            <IconButton icon="more" label="More" variant="secondary" />
            <InlineConfirm label="Delete note" icon="trash" onConfirm={() => toast('Note deleted', { kind: 'done' })} />
          </Cluster>
          <Cluster>
            <Chip>All</Chip>
            <Chip selected onClick={() => undefined}>Core</Chip>
            <Chip strand="society" selected onClick={() => undefined}>Society</Chip>
            <Chip icon="clock">Due today</Chip>
            <Tag>core</Tag>
            <Tag tone="accent">new</Tag>
            <Tag tone="highlight">starred</Tag>
            <Tag tone="right">right</Tag>
            <Tag tone="wrong">missed</Tag>
            <Tag tone="caution">check</Tag>
            <Tag strand="assessment">Assessment</Tag>
          </Cluster>
          <Cluster>
            <Button onClick={() => toast('Note saved', { kind: 'done' })}>Show a toast</Button>
            <Button onClick={() => toast('Not synced, will retry', { kind: 'caution', action: { label: 'Retry', onClick: () => undefined } })}>Caution toast</Button>
            <Button onClick={() => setSheet(true)}>Open a sheet</Button>
          </Cluster>
        </Stack>
      </Section>

      <Section title="Fields and choices">
        <Stack gap={5}>
          <Segmented label="View" options={[{ value: 'a', label: 'Map' }, { value: 'b', label: 'List', icon: 'note' }, { value: 'c', label: 'Timeline' }]} value={seg} onChange={setSeg} />
          <Toggle label="Ask how sure I am" hint="Before each answer is revealed." checked={on} onChange={setOn} />
          <TextInput label="Title" hint="The talk or reading this note is about." placeholder="Brown bag, 12 March" value={text} onInput={setText} icon="note" />
          <TextInput label="Speaker" error="Give a name, or leave the field empty." value="?" onInput={() => undefined} />
          <TextArea label="In your own words" hint="Explain it as you would to a student." count value={long} onInput={setLong} />
          <RadioCards legend="How long do you have on a usual day?" compact options={[{ value: 5, label: '5 min' }, { value: 10, label: '10 min' }, { value: 20, label: '20 min' }]} value={mins} onChange={setMins} />
          <RadioCards
            legend="What do you want from this?"
            multiple
            columns={2}
            options={[
              { value: 'explain', label: 'Explain ideas to students', hint: 'Two plain sentences for any core idea.' },
              { value: 'careers', label: 'Connect study to work', hint: 'Pathways and first steps.', icon: 'pathways' },
              { value: 'talks', label: 'Follow research talks' },
              { value: 'fundamentals', label: 'Know the fundamentals' },
            ]}
            value={goals}
            onChange={setGoals}
          />
        </Stack>
      </Section>

      <Section title="Progress">
        <Stack>
          <Cluster gap={5}>
            <Ring value={0.62} label="Core concepts learned" />
            <Ring value={0.25} label="Strand progress" tone="strand" strand="society" size={56}>4/16</Ring>
            <Ring value={0} label="Nothing yet" tone="ink" />
            <div class="ui-stat-grid" style={{ flex: '1 1 16rem' }}>
              <StatLine layout="stack" label="due today" value={12} />
              <StatLine layout="stack" label="learned" value={4} note="of 16" />
            </div>
          </Cluster>
          <Meter value={4} max={12} label="Session progress" valueText="4 of 12" />
          <Meter value={0.7} label="Teaching" tone="strand" strand="teaching" size="sm" />
          <Stack gap={1}>
            <StatLine label="Questions answered" value={128} />
            <StatLine label="Sure and right" value="82%" note="of 61" />
          </Stack>
          <Cluster gap={5}>
            {MASTERY.map((m) => <MasteryMark key={m} mastery={m} label />)}
            <SaveStatus />
          </Cluster>
          <EmptyState icon="note" title="No field notes yet" body="After a talk or a reading, write what you heard and tag the concepts it touched." action={<Button variant="primary" icon="plus">Write a note</Button>} />
        </Stack>
      </Section>

      <Section title="Strands" aside="shape and hue">
        <Stack gap={5}>
          <Cluster gap={4}>
            {STRAND_IDS.map((s) => <StrandMark key={s} strand={s} label />)}
          </Cluster>
          <Cluster gap={3}>
            {STRAND_IDS.map((s) => <StrandMark key={s} strand={s} />)}
            {STRAND_IDS.slice(0, 3).map((s) => <StrandMark key={s} strand={s} size="lg" />)}
          </Cluster>
          <StrandTabs value={strand} onChange={setStrand} allLabel="All" notes={{ learning: 4, teaching: 4, society: 4, assessment: 4 }} />
          <StrandTabs layout="index" value={strand} onChange={setStrand} notes={{ learning: '2/4', teaching: '0/4' }} />
        </Stack>
      </Section>

      <Section title="Concepts and reading">
        <Stack gap={5}>
          <ul class="ui-rows">
            {ix.concepts.slice(0, 3).map((x, i) => (
              <li key={x.id}><ConceptRow concept={x} mastery={MASTERY[i + 1]} showStrand note={i === 0 ? 'due today' : undefined} /></li>
            ))}
          </ul>
          <Prose paragraphs={[c.explain[0], `${c.explain[1] ?? ''}`]} />
          <p class="u-read">The gist: <Highlight>{c.gist}</Highlight> See also <ConceptLink id={ix.concepts[1].id} />.</p>
          <ExampleBlock>{c.example}</ExampleBlock>
          <SayIt text={c.sayIt} />
          <Callout kind="hawaii">{c.hawaii ?? 'A genuine Hawaiʻi or Pacific connection is set here when there is one.'}</Callout>
          <Callout kind="manoa">{c.manoa ?? 'A link to the faculty, department or research at Mānoa is set here when there is one.'}</Callout>
          <Callout kind="myth">{c.misconceptions?.[0]?.myth ?? 'If you get enough exposure, the grammar takes care of itself.'}</Callout>
          <Callout kind="note">Prerequisites are suggestions. Any concept can be opened at any time.</Callout>
          <Callout kind="caution">Program facts come only from the department's public pages.</Callout>
          <TermList terms={c.terms ?? ix.glossary.slice(0, 2)} />
          <Cluster>{ix.people.slice(0, 3).map((p) => <PersonChip key={p.id} person={p} />)}<PersonChip person="Someone Unlisted" /></Cluster>
          <SourceList sources={[...c.sources, { cite: 'Example, A. (2020). A source with a link. Open Journal, 1(1).', kind: 'article', url: 'https://example.org' }]} />
        </Stack>
      </Section>

      <Section title="Icons" aside={`${ICON_NAMES.length} names`}>
        <Cluster gap={4}>
          {ICON_NAMES.map((n) => (
            <span key={n} class="u-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', width: '8.5rem' }}>
              <Icon name={n} /> {n}
            </span>
          ))}
        </Cluster>
      </Section>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Reset all progress" lede="This clears every card, note and setting on this device."
        footer={<><Button onClick={() => setSheet(false)}>Keep everything</Button><Button variant="danger" onClick={() => setSheet(false)}>Reset</Button></>}>
        <Prose paragraphs={['Save a backup first if you might want this back. A reset cannot be undone.']} />
      </Sheet>
      <ToastHost />
    </Page>
  );
}

render(<Gallery />, document.getElementById('app')!);
fetch('/content.json').then((r) => r.json()).then((c) => setContent(c)).catch(() => undefined);
