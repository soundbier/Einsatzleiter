import { defineConfig } from 'vitest/config';
import paket from './package.json' with { type: 'json' };

// Cloudflare Pages setzt diese Variablen beim Build; lokal fehlen sie.
const commit = process.env.CF_PAGES_COMMIT_SHA?.slice(0, 7);
// Vorschaubilder brauchen eine vollständige Adresse. SEITEN_URL überschreibt sie, z. B. bei eigener Domain.
const seitenUrl = (process.env.SEITEN_URL ?? process.env.CF_PAGES_URL ?? '').replace(/\/+$/, '');

export default defineConfig({
  define: { __VERSION__: JSON.stringify(commit ? `${paket.version} (${commit})` : paket.version) },
  plugins: [{ name: 'seiten-url', transformIndexHtml: (html) => html.replaceAll('%SEITEN_URL%', seitenUrl) }],
  // three + Photo Sphere Viewer bilden einen eigenen, nachgeladenen Chunk (~670 kB) – das ist erwartet.
  // license: Lizenztexte aller eingebundenen Pakete, verlinkt auf der Seite „Über“.
  build: { outDir: 'dist', target: 'es2022', chunkSizeWarningLimit: 800, license: { fileName: 'lizenzen.txt' } },
  test: { include: ['src/**/*.test.ts'] },
});
