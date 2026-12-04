// vite.content.config.ts
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig(({ mode }) => ({
  define: { __CHATALUME_TESTER__: mode === 'tester' },
  build: {
    outDir: mode === 'tester' ? 'dist-testers' : 'dist',
    sourcemap: true,
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'src/content/content.ts'),
      output: {
        format: 'iife',
        entryFileNames: 'content.js'
      }
    }
  }
}));
