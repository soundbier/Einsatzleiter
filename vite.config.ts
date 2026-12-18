import { defineConfig } from 'vitest/config';

export default defineConfig({
  // three + Photo Sphere Viewer bilden einen eigenen, nachgeladenen Chunk (~670 kB) – das ist erwartet.
  build: { outDir: 'dist', target: 'es2022', chunkSizeWarningLimit: 800 },
  test: { include: ['src/**/*.test.ts'] },
});
