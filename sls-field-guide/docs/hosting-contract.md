# Hosting contract

The app ships as a claude.ai artifact (and as a plain static site from the same build). The artifact
host imposes the rules below. They are not style preferences: breaking one produces a page that is
blank, unreadable or broken for the viewer, usually with no visible error.

## The page file

- `dist/page.html` is a **fragment**: no `<!doctype>`, `<html>`, `<head>` or `<body>` tags. The host wraps
  it. It starts with `<title>`, then `<meta name="claude:viewport-fit-sides" content="cover">`, then the
  font `<link>`, then `<style>`, then markup, then scripts.
- The host's wrapper sets: charset, a viewport meta with `viewport-fit=cover`, light `color-scheme` on
  `:root`, `:root` padded top and bottom by the phone's safe-area insets (keep that padding), zero body
  margin, `img{max-width:100%}`, and `[hidden]{display:none!important}`.
- `<title>` is the app's name, within the first 8 KB: `Aʻo Field Guide`.
- Files published beside the page (`app.js`, `content.json`) load by relative URL. `fetch('./content.json')` works.
- Films are published with the artifact as supporting files at `films/<id>.mp4` and `.jpg`, and load
  by relative URL like `content.json`. The host will not serve `.vtt` files, so the artifact needs none:
  captions come from the cues the build writes into each film in `content.json` (`cues`), which the
  player draws itself as an overlay inside its frame (no captions file, no `blob:` or `data:` URL), so
  they also show in its full-screen mode. The host's iframe may not allow the Fullscreen API: the player
  then fills the iframe instead (fixed, `100dvh`, with a Close button and Escape), never the system's own
  video player, which would not show the overlay. On the artifact page (no `<meta name="ao-standalone">`)
  the app asks for the bare paths, without the `?v=` stamp content.json carries for the plain site's
  cache. A film the host does not serve, or whose media it blocks, shows the poster placeholder or
  "This film did not load." with Try again; never a broken page.

## Network

- Scripts from other hosts load only from cdnjs.cloudflare.com, cdn.jsdelivr.net/npm, unpkg.com. We load none.
- Stylesheets from other hosts load only from fonts.googleapis.com (font files from fonts.gstatic.com).
  Every font-family needs a real fallback stack, because fonts can fail to load.
- Everything else is blocked silently: other hosts, images from the web, fetch/XHR to other origins,
  iframes, `<object>`, `<embed>`.

## Things that do nothing

- `alert()`, `confirm()`, `prompt()`: never shown (`confirm` returns false). Build confirmations into the page.
- `window.print()`, `<a download>` and script-driven downloads: inert. Saving a file goes through the
  `downloads` capability (see `platform.saveFile`).
- `mailto:`, `tel:` links: unreliable. Show the address as selectable text.
- Service workers, WebRTC. Camera, microphone, location without a declared capability.
  (The plain site's Home Screen app, `dist/index.html`, has a manifest and a service worker. They are
  switched on by `<meta name="ao-standalone">`, which only index.html carries; `scripts/build-pages.mjs`
  fails the build if page.html would contain a manifest link, `serviceWorker`, `sw.js` or Home Screen tags.)
- `window.open` may return null. Use real `<a href="https://…" target="_blank" rel="noopener">` links.
- Reading the clipboard. (Writing works inside a click handler; catch its rejection.)

## Routing

- Only a plain `#name` survives: ASCII letters, digits and hyphens. No `#/path`, no `#a=b`, no `pushState`
  paths, no query strings.
- Never use these names: `settings`, `sidebar`, `customize`, `upgrade`, `downloads`, or anything starting `comment-`.
- Show the view named by `location.hash` on load and on `hashchange`.

## Storage

- `localStorage` works but belongs to this browser only, and any access can throw (private windows,
  blocked site data, thumbnail capture). Wrap every read and write in try/catch and render correctly without it.

## Layout

- Works at 400px wide. The page body never scrolls sideways.
- Side gutter of at least 16px at every width, written exactly as
  `padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px));`
  on the outer wrapper (or on each full-width band's inner wrapper). Vertical padding uses `padding-block`,
  never a `padding` shorthand that would zero the sides.
- Anything fixed to a screen edge stays at `0` and adds that edge's `env(safe-area-inset-*, 0px)` to its
  own padding (a bottom tab bar adds the bottom inset; a bar spanning the width also takes the side gutter).
- A sticky header uses `top: env(safe-area-inset-top, 0px)`, and the band above it is painted by
  `body::before { content:""; position:fixed; inset:0 0 auto; height:env(safe-area-inset-top,0px); z-index:10; background:… }`.
- Size a full-height app with `height: 100%` on `html` and `body`, never `100vh`.
- Flex and grid children holding text get `min-width: 0`. Wide tables scroll inside their own
  `overflow-x: auto` container.

## Theme

The viewer's theme has three states. An explicit choice sets `data-theme="dark"` or `data-theme="light"` on
the root element; the default sets nothing, and then only `prefers-color-scheme` distinguishes them.
Every color is a token, in exactly this shape:

```css
:root { --bg: …; --fg: …; /* every token, light values */ }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) { --bg: …; --fg: …; color-scheme: dark; }
}
:root[data-theme="dark"] { --bg: …; --fg: …; color-scheme: dark; }  /* the same dark values again */
body { background: var(--bg); color: var(--fg); }
```

- Every token is first defined on bare `:root`. The two dark blocks only redefine tokens.
- No component rule uses a literal color. No color exists only inside a media query or `[data-theme]` block.
- `body` sets an explicit background from a token.
- The app's own theme preference works by setting or removing `data-theme` on `document.documentElement`.

## Capabilities

`window.claude` may not exist at all (plain site). When it does, it has one member, `use(name)`, which
resolves a capability or `null`. All capability access goes through `src/lib/platform.ts`; nothing else
touches `window.claude`. Type definitions for the capabilities are in the directory named in
`src/lib/platform.ts`'s header comment; read them before writing against a capability.

- Never block first paint on a capability. Render, then light features up when the promise resolves
  (it can take up to 10 seconds to resolve `null`).
- `sample` (ask Claude) spends the viewer's own usage and asks consent on first call. Call it only on an
  explicit click. Show "Thinking…" until text arrives, offer Stop, never retry in a loop. Hide the feature on
  `not_granted`.
- Text from Claude, from the cloud store or from files is never markup: render it as text.
- `db`: one write at a time per document, only when data changed, never from render code. Time-limit loading.

## Completeness at rest

Everything meant to be read is visible once the page has loaded, without scrolling or interaction to
trigger it. Nothing waits at `opacity: 0` for an observer. The first frame is what a thumbnail and a
shared link show.
