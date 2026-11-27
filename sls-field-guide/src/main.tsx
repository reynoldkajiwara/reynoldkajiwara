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
import { initStore } from './lib/store';

startRouter();

const mount = document.getElementById('app');
if (mount) render(<App />, mount);

// Neither of these blocks paint. Each sets its own signals; the shell shows loading and error states.
void loadContent().catch(() => undefined);
void initStore().catch(() => undefined);
