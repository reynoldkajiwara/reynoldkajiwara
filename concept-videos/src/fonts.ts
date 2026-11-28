// Fonts are bundled from @fontsource (no network at render time).
import '@fontsource/gentium-book-plus/400.css';
import '@fontsource/gentium-book-plus/400-italic.css';
import '@fontsource/gentium-book-plus/700.css';
import '@fontsource/atkinson-hyperlegible-next/400.css';
import '@fontsource/atkinson-hyperlegible-next/600.css';
import '@fontsource/atkinson-hyperlegible-next/700.css';
import {continueRender, delayRender} from 'remotion';

const faces = [
  '400 50px "Gentium Book Plus"',
  'italic 400 50px "Gentium Book Plus"',
  '700 50px "Gentium Book Plus"',
  '400 34px "Atkinson Hyperlegible Next"',
  '600 34px "Atkinson Hyperlegible Next"',
  '700 34px "Atkinson Hyperlegible Next"',
];

// Sample covers Latin, the ʻokina and macrons, so every subset needed is fetched.
const sample = 'Noticing intake Hawaiʻi Mānoa';

const handle = delayRender('Loading fonts');
Promise.all(faces.map((f) => document.fonts.load(f, sample)))
  .then(() => {
    const report = faces.map((f) => `${f}: ${document.fonts.check(f, sample)}`);
    console.log('[fonts] ' + report.join(' | '));
    continueRender(handle);
  })
  .catch((err) => {
    console.error('[fonts] failed', err);
    continueRender(handle);
  });
