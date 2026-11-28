import type {StrandId} from './theme';

/**
 * One concept video. Every string should come from the concept's verified
 * entry in the study app. Mark the target form in an input sentence with
 * curly braces: "We talk{ed} for an hour."
 */
export type InputSentence = {
  text: string;
  /** The one sentence whose target form the learner notices. */
  noticed?: boolean;
};

export type ConceptVideoProps = {
  id: string;
  strand: StrandId;
  strandLabel: string;
  title: string;

  hook: {kicker: string; text: string; question: string};

  gist: string;
  /** Exact substring of gist to highlight. */
  highlight: string;

  demo: {
    kicker: string;
    caption: string;
    captionHighlight?: string;
    learnerLabel: string;
    inputLabel: string;
    intakeLabel: string;
    /** Shown under the noticed form once it lands in the container. */
    formLabel: string;
    sentences: InputSentence[];
    /** Two short lines shown once the form has landed. */
    tally: [string, string];
  };

  evidence: {
    kicker: string;
    byline: string;
    setup: string;
    finding: string;
    findingHighlight: string;
    source: string;
  };

  teaching: {
    kicker: string;
    text: string;
    textHighlight?: string;
    exampleLabel: string;
    /** Rendered as a short text with each marked form in bold. */
    exampleSentences: string[];
  };

  limit: {
    kicker: string;
    critics: string;
    softerLabel: string;
    softer: string;
    softerHighlight: string;
    closing: string;
  };

  sayIt: {kicker: string; text: string; highlight: string};

  check: {
    kicker: string;
    /** Use ___ for the blank. */
    prompt: string;
    answer: string;
    /** Optional one-line explanation shown under the answer. */
    why?: string;
  };
};
