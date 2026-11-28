import {Config} from '@remotion/cli/config';

// Use the preinstalled Chromium instead of downloading one.
// Override with REMOTION_BROWSER=/path/to/chrome if it lives elsewhere.
const browser =
  process.env.REMOTION_BROWSER ??
  '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';

Config.setBrowserExecutable(browser);
Config.setChromeMode('chrome-for-testing');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
