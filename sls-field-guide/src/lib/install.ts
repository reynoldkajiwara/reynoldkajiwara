/**
 * The plain site as a Home Screen app: the service worker, the "new version" toast, the
 * Add to Home Screen note and the request for lasting storage.
 *
 * None of this runs inside the claude.ai artifact. The switch is <meta name="ao-standalone">, which
 * scripts/build-pages.mjs writes into dist/index.html only (never into page.html), and on top of it
 * the page must be top-level and in a secure context (https, or localhost while testing).
 * Everything here is feature detection; there is no user-agent sniffing.
 */
import { signal } from '@preact/signals';
import type { ReadonlySignal } from '@preact/signals';
import { safeStorage } from './util';

const HINT_KEY = 'ao.installHint.dismissed';
const PERSIST_KEY = 'ao.persist.asked';
const local = safeStorage('localStorage');

function topLevel(): boolean {
  try {
    return window.top === window.self;
  } catch {
    return false;
  }
}

/**
 * True on the plain site build (dist/index.html) opened top-level, on any connection. Films use this only
 * to choose their URLs: the plain site keeps the ?v= stamps, the artifact page asks for bare paths
 * (lib/films.ts). Films themselves are shown on both pages.
 */
export function isPlainSite(): boolean {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    return !!document.querySelector('meta[name="ao-standalone"]') && topLevel();
  } catch {
    return false;
  }
}

/** True on the plain site build (dist/index.html), top-level, over https or localhost. */
export function isSiteApp(): boolean {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    return !!document.querySelector('meta[name="ao-standalone"]') && topLevel() && window.isSecureContext === true;
  } catch {
    return false;
  }
}

/** iOS Safari exposes navigator.standalone (true when opened from the Home Screen). Nothing else does. */
function iosStandaloneFlag(): boolean | null {
  try {
    const n = navigator as Navigator & { standalone?: boolean };
    return 'standalone' in n ? n.standalone === true : null;
  } catch {
    return null;
  }
}

/** Opened from the Home Screen (iOS) or installed and running as an app window (display-mode). */
export function isStandalone(): boolean {
  if (iosStandaloneFlag() === true) return true;
  try {
    return typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;
  } catch {
    return false;
  }
}

function hintWanted(): boolean {
  // In a Safari tab on iOS (navigator.standalone exists and is false), on the plain site, not dismissed.
  return isSiteApp() && iosStandaloneFlag() === false && !isStandalone() && local.getItem(HINT_KEY) !== '1';
}

const _installHint = signal(false);
/** Show "Add this to your Home Screen" on Today. */
export const installHint: ReadonlySignal<boolean> = _installHint;

export function dismissInstallHint(): void {
  local.setItem(HINT_KEY, '1');
  _installHint.value = false;
}

/**
 * Ask the browser to keep this site's storage (progress lives there outside Claude). Once only,
 * after the first finished lesson. Never throws; the answer does not change anything in the app.
 */
export function requestPersistentStorage(): void {
  try {
    if (!isSiteApp() || local.getItem(PERSIST_KEY)) return;
    const storage = navigator.storage as StorageManager | undefined;
    if (!storage || typeof storage.persist !== 'function') return;
    local.setItem(PERSIST_KEY, String(Date.now()));
    void storage.persist().catch(() => undefined);
  } catch {
    /* not offered here */
  }
}

/**
 * Register the service worker and offer a reload when a new version has been fetched.
 * `offerUpdate` shows the toast; its action calls the function it is given.
 */
export function startSiteApp(offerUpdate: (reload: () => void) => void, beforeReload: () => void = () => undefined): void {
  if (!isSiteApp()) return;
  _installHint.value = hintWanted();
  let sw: ServiceWorkerContainer;
  try {
    if (!('serviceWorker' in navigator)) return;
    sw = navigator.serviceWorker;
  } catch {
    return;
  }

  let reloading = false;
  let asked = false;
  sw.addEventListener('controllerchange', () => {
    // The first install also changes the controller (clients.claim); reload only when the person asked.
    if (!asked || reloading) return;
    reloading = true;
    location.reload();
  });

  const offer = (worker: ServiceWorker) => {
    offerUpdate(() => {
      asked = true;
      try {
        beforeReload();
      } catch {
        /* saving is best effort here; the store also saves on pagehide */
      }
      worker.postMessage({ type: 'skip-waiting' });
    });
  };

  const register = () =>
    sw
      .register('./sw.js', { scope: './' })
      .then((reg) => {
        if (reg.waiting && sw.controller) offer(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const w = reg.installing;
          if (!w) return;
          w.addEventListener('statechange', () => {
            if (w.state === 'installed' && sw.controller) offer(w);
          });
        });
        // A Home Screen app can stay open for days: look for a new version when it comes back to the front.
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') void reg.update().catch(() => undefined);
        });
      })
      .catch(() => undefined);

  if (document.readyState === 'complete') void register();
  else window.addEventListener('load', () => void register(), { once: true });
}
