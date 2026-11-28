/**
 * Boot. Render first, then load: the first frame never waits on content, storage or the host.
 * Styles are imported here in cascade order: tokens, base, shell, then one sheet per ui area.
 * Screens import their own stylesheet (src/styles/<area>.css) from their index.tsx.
 */
import { render } from 'preact';
import './styles/tokens.css';
import './styles/base.css';
import './styles/ui-core.css';
import './styles/ui-feedback.css';
import './styles/ui-domain.css';
import './styles/shell.css';
import { App } from './app';
import { loadContent } from './lib/content';
import { startRouter } from './lib/router';
import { startSiteApp } from './lib/install';
import { flushLocal, initStore } from './lib/store';
import { toast } from './ui';

startRouter();

const mount = document.getElementById('app');
if (mount) render(<App />, mount);

// Neither of these blocks paint. Each sets its own signals; the shell shows loading and error states.
void loadContent().catch(() => undefined);
void initStore().catch(() => undefined);

// The plain site only (never the artifact): offline support and the Home Screen app. See lib/install.ts.
startSiteApp(
  (reload) => toast('A new version is ready', { duration: 10 * 60 * 1000, action: { label: 'Reload', onClick: reload } }),
  flushLocal,
);
