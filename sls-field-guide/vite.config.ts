import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

// One JS file and one CSS file with fixed names, so scripts/build-pages.mjs can wrap them
// both as a standalone site (dist/index.html) and as a claude.ai artifact page (dist/page.html).
export default defineConfig({
  base: './',
  plugins: [preact()],
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        entryFileNames: 'app.js',
        chunkFileNames: 'app-[name].js',
        assetFileNames: (a) => (a.names?.[0]?.endsWith('.css') ? 'app.css' : '[name][extname]'),
        inlineDynamicImports: true,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
