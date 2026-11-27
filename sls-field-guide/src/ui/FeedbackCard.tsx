import '../styles/ui-assist.css';
import type { TeachBackFeedback } from '../lib/contract';
import { Icon } from './Icon';

/** The standard line under anything Claude wrote. */
export function AiNote() {
  return (
    <p class="ui-ai-note">
      <Icon name="sparkle" size={16} />
      <span>From Claude. It can be wrong; the sources on the entry are the authority.</span>
    </p>
  );
}

const LEVELS: Record<TeachBackFeedback['level'], string> = {
  1: 'Not yet',
  2: 'Partly there',
  3: 'Solid',
  4: 'You could teach this',
};

export interface FeedbackCardProps {
  feedback: TeachBackFeedback;
}

/**
 * Claude's feedback on a teach-back or a desk answer: how far along the explanation is (in words,
 * with a four-step scale so it does not rest on color), what it got, what to add, a correction if
 * there is one, and the next step. Everything is rendered as text.
 */
export function FeedbackCard({ feedback }: FeedbackCardProps) {
  const level = ([1, 2, 3, 4] as const).includes(feedback.level) ? feedback.level : 1;
  const got = feedback.got ?? [];
  const missing = feedback.missing ?? [];
  return (
    <section class="ui-fb" aria-label="Feedback from Claude">
      <div class="ui-fb__level">
        <span class="ui-fb__steps" aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} class={n <= level ? 'ui-fb__step is-on' : 'ui-fb__step'} />
          ))}
        </span>
        <p class="ui-fb__word">
          <span class="u-visually-hidden">Level {level} of 4: </span>
          {LEVELS[level]}
        </p>
      </div>

      {got.length ? (
        <div class="ui-fb__part">
          <h4 class="ui-fb__title">What you got</h4>
          <ul class="ui-fb__list">
            {got.map((g, i) => (
              <li key={i}>
                <Icon name="check" size={16} class="ui-fb__icon ui-fb__icon--got" />
                <span>{g}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {missing.length ? (
        <div class="ui-fb__part">
          <h4 class="ui-fb__title">What to add</h4>
          <ul class="ui-fb__list">
            {missing.map((m, i) => (
              <li key={i}>
                <Icon name="plus" size={16} class="ui-fb__icon" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {feedback.fix ? (
        <div class="ui-fb__part ui-fb__fix">
          <h4 class="ui-fb__title">
            <Icon name="warning" size={16} />
            <span>One correction</span>
          </h4>
          <p>{feedback.fix}</p>
        </div>
      ) : null}

      {feedback.next ? (
        <div class="ui-fb__part">
          <h4 class="ui-fb__title">Next step</h4>
          <p class="ui-fb__next">{feedback.next}</p>
        </div>
      ) : null}

      <AiNote />
    </section>
  );
}
