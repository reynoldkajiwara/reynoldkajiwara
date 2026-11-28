// Renders checking stills: node scripts/stills.mjs <id> name=frame name=frame ...
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
const [id = 'noticing-hypothesis', ...pairs] = process.argv.slice(2);
const browserExecutable = process.env.REMOTION_BROWSER ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id, browserExecutable, chromeMode: 'chrome-for-testing'});
for (const pair of pairs) {
  const [name, frame] = pair.split('=');
  const output = `out/stills/${name}.png`;
  await renderStill({serveUrl, composition, frame: Number(frame), output, browserExecutable, chromeMode: 'chrome-for-testing'});
  console.log('wrote', output);
}
