// Light-theme tokens copied from sls-field-guide/src/styles/tokens.css (Aʻo).
export const color = {
  page: '#F1F4F7',
  raised: '#FBFCFE',
  sunken: '#E3E8EE',
  inkStrong: '#0E1828',
  inkBody: '#1F2B3E',
  inkMuted: '#445166',
  inkFaint: '#5E6B80',
  line: '#CCD4DE',
  lineStrong: '#738095',
  accent: '#1E3FAE',
  accentInk: '#1E3FAE',
  accentWash: '#DCE4F8',
  hl: '#FFD75E',
  hlWash: '#FFF1C4',
  hlInk: '#7A5200',
  onHl: '#0E1828',
  rightInk: '#0D6149',
  rightWash: '#D8EEE5',
} as const;

export const strands = {
  learning: {hue: '#C83A3A', ink: '#970818', wash: '#FDE2E0'},
  learner: {hue: '#B14493', ink: '#841D6B', wash: '#FBE1F1'},
  teaching: {hue: '#9E670C', ink: '#6E4604', wash: '#F6E7D5'},
  system: {hue: '#795CCD', ink: '#55369E', wash: '#E9E6FD'},
  society: {hue: '#138680', ink: '#075C58', wash: '#DAEFED'},
  multilingual: {hue: '#6B7E14', ink: '#495704', wash: '#E7ECD9'},
  assessment: {hue: '#017BBB', ink: '#005582', wash: '#DAECFB'},
  research: {hue: '#966851', ink: '#6D442F', wash: '#F2E7E1'},
  technology: {hue: '#517C8B', ink: '#2E5664', wash: '#E2EBEF'},
} as const;

export type StrandId = keyof typeof strands;

export const shadow2 =
  '0 2px 4px rgb(14 24 40 / 0.06), 0 8px 20px rgb(14 24 40 / 0.10)';

export const font = {
  read: '"Gentium Book Plus", "Gentium Plus", Georgia, serif',
  ui: '"Atkinson Hyperlegible Next", "Atkinson Hyperlegible", system-ui, sans-serif',
};

// Canvas: 1080 x 1350. Key text stays 88px from the sides.
export const layout = {
  width: 1080,
  height: 1350,
  fps: 30,
  gutter: 88,
};

export const size = {
  display: 84,
  headline: 64,
  body: 50,
  bodySmall: 44,
  label: 34,
  meta: 30,
};
