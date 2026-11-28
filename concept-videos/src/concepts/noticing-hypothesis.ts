import type {ConceptVideoProps} from '../types';

// Source: sls-field-guide/content/concepts/learning.json, id "noticing-hypothesis"
// (concept entry plus its practice items). Wording is taken from the entry;
// the five input sentences are plain illustrations of a past-tense ending,
// the form the entry's own practice item uses.
export const noticingHypothesis: ConceptVideoProps = {
  id: 'noticing-hypothesis',
  strand: 'learning',
  strandLabel: 'Learning',
  title: 'The Noticing Hypothesis',

  hook: {
    kicker: 'The puzzle',
    text: 'Years of living abroad or watching shows does not guarantee accuracy.',
    question: 'Why not?',
  },

  gist: 'Learners only take in the features of a language that they consciously notice in what they hear and read.',
  highlight: 'consciously notice',

  demo: {
    kicker: 'Input and intake',
    caption: 'What is merely heard is input; what is noticed becomes intake.',
    learnerLabel: 'learner',
    inputLabel: 'input',
    intakeLabel: 'intake',
    formLabel: 'past tense',
    sentences: [
      {text: 'We talk{ed} for an hour.'},
      {text: 'She open{ed} the window.'},
      {text: 'They want{ed} more time.'},
      {text: 'He walk{ed} to the market.', noticed: true},
      {text: 'I watch{ed} the whole show.'},
    ],
    tally: ['heard 5 times', 'noticed once'],
  },

  evidence: {
    kicker: 'The evidence',
    byline: 'Richard Schmidt, University of Hawaiʻi at Mānoa',
    setup:
      'Schmidt kept a diary while learning Portuguese in Brazil and recorded his own conversations.',
    finding:
      'Comparing the two, he found that the verb forms he started using were almost always ones he had written about noticing in what people said to him.',
    findingHighlight: 'written about noticing',
    source: 'Schmidt & Frota (1986); Schmidt (1990), Applied Linguistics 11(2)',
  },

  teaching: {
    kicker: 'For teaching',
    text: 'A reason to draw attention to form inside meaningful communication.',
    textHighlight: 'inside meaningful communication',
    exampleLabel: 'Every past-tense ending printed in bold, then students discuss the story.',
    exampleSentences: [
      'We talk{ed} for an hour.',
      'She open{ed} the window.',
      'He walk{ed} to the market.',
    ],
  },

  limit: {
    kicker: 'The honest limit',
    critics: 'Critics ask how much awareness is really required.',
    softerLabel: 'Schmidt’s later, softer version',
    softer:
      'More noticing leads to more learning, and noticing may not be strictly necessary for every kind of knowledge.',
    softerHighlight: 'may not be strictly necessary',
    closing: 'Attention is still treated as central.',
  },

  sayIt: {
    kicker: 'Say it to a student',
    text: 'You can hear something a thousand times and still not learn it. What changes things is the moment you actually notice it, and good teaching is built to create those moments.',
    highlight: 'the moment you actually notice it',
  },

  check: {
    kicker: 'Check yourself',
    prompt: 'Schmidt called the portion of input that a learner consciously registers ___.',
    answer: 'intake',
  },
};
