import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// The build emits exactly three files into dist/: app.js (one classic script, no imports, wrapped
// in a function so it adds nothing to the page's globals), app.css, and content.json (copied from
// public/). scripts/build-pages.mjs then wraps them twice: as a standalone site (dist/index.html)
// and as a claude.ai artifact page (dist/page.html). The dev server still uses index.html.
export default defineConfig({
  base: './',
  plugins: [preact()],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    modulePreload: false,
    rolldownOptions: {
      input: 'src/main.tsx',
      output: {
        format: 'iife',
        entryFileNames: 'app.js',
        assetFileNames: (a) => (a.names?.[0]?.endsWith('.css') ? 'app.css' : '[name][extname]'),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
