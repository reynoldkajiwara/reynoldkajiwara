/**
 * Pieces Welcome and Preferences share: the goal and minutes options, the mapping from goals to
 * starting strands, and the focus picker (up to three strands, or all of it in order).
 */
import { useState } from 'preact/hooks';
import type { ContentIndex } from '../../lib/contract';
import { STRAND_IDS, type Goal, type Prefs, type StrandId } from '../../lib/types';
import { Chip, RadioCards, type RadioCardOption } from '../../ui';

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const GOAL_OPTIONS: RadioCardOption<Goal>[] = [
  { value: 'explain', label: 'Explain the field to students', hint: 'Plain words for each core idea, ready to say out loud.' },
  { value: 'careers', label: 'Connect courses to careers', hint: 'What graduates do, and which ideas each kind of work uses.' },
  { value: 'talks', label: 'Follow research talks and readings', hint: 'Enough of the methods and debates to place what you hear.' },
  { value: 'fundamentals', label: 'Review the fundamentals', hint: 'The core concepts of every strand, in order.' },
];

export const MINUTE_OPTIONS: RadioCardOption<Prefs['minutes']>[] = [
  { value: 5, label: '5 min', hint: '1 new idea a day' },
  { value: 10, label: '10 min', hint: '2 new ideas a day' },
  { value: 20, label: '20 min', hint: '3 new ideas a day' },
];

/** New concepts a day that fit each daily target. */
export const NEW_FOR_MINUTES: Record<Prefs['minutes'], number> = { 5: 1, 10: 2, 20: 3 };

export const MAX_FOCUS = 3;

const GOAL_STRANDS: Record<Goal, StrandId[]> = {
  explain: ['learning', 'teaching'],
  careers: ['teaching', 'assessment', 'technology'],
  talks: ['research', 'learning'],
  fundamentals: ['learning', 'system'],
};

const inFieldOrder = (ids: StrandId[]) => STRAND_IDS.filter((id) => ids.includes(id));

/** The strands a set of goals points to: the most often named first, at most three, in the field's order. */
export function focusForGoals(goals: Goal[]): StrandId[] {
  const seen: StrandId[] = [];
  const count = new Map<StrandId, number>();
  for (const g of goals) {
    for (const id of GOAL_STRANDS[g] ?? []) {
      if (!count.has(id)) seen.push(id);
      count.set(id, (count.get(id) ?? 0) + 1);
    }
  }
  const ranked = seen
    .map((id, i) => ({ id, i, n: count.get(id) ?? 0 }))
    .sort((a, b) => b.n - a.n || a.i - b.i)
    .slice(0, MAX_FOCUS)
    .map((x) => x.id);
  return inFieldOrder(ranked);
}

export interface FocusPickerProps {
  ix: ContentIndex;
  legend: string;
  hint?: string;
  value: StrandId[];
  onChange: (focus: StrandId[]) => void;
}

/** The nine strands with their questions. Choose up to three, or all of it in order (an empty list). */
export function FocusPicker({ ix, legend, hint, value, onChange }: FocusPickerProps) {
  // A counter, so every refused fourth pick re-renders and the checkbox falls back to unchecked.
  const [refused, setRefused] = useState(0);
  const [full, setFull] = useState(false);

  const options: RadioCardOption<StrandId>[] = STRAND_IDS.filter((id) => ix.strandById[id]).map((id) => ({
    value: id,
    label: ix.strandById[id].title,
    hint: ix.strandById[id].question,
    strand: id,
  }));

  const change = (next: StrandId[]) => {
    if (next.length > MAX_FOCUS) {
      setFull(true);
      setRefused(refused + 1);
      return;
    }
    setFull(false);
    onChange(inFieldOrder(next));
  };

  return (
    <div class="today-focus">
      <RadioCards<StrandId> legend={legend} hint={hint} multiple columns={2} options={options} value={value} onChange={change} />
      <p class="today-focus__note" role="status">
        {full ? 'Three is the most. Take one off to choose another.' : ''}
      </p>
      <div class="today-focus__all">
        <span class="today-focus__or">Or</span>
        <Chip
          selected={value.length === 0}
          icon={value.length === 0 ? 'check' : undefined}
          onClick={() => {
            setFull(false);
            onChange([]);
          }}
        >
          All of it, in order
        </Chip>
      </div>
    </div>
  );
}
