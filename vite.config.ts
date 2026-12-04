import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig(({ mode }) => ({
  define: { __CHATALUME_TESTER__: mode === 'tester' },
  publicDir: 'public',
  build: {
    outDir: mode === 'tester' ? 'dist-testers' : 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(import.meta.dirname, 'popup.html'),
        toolbar: resolve(import.meta.dirname, 'toolbar.html'),
        background: resolve(import.meta.dirname, 'src/background/background.ts')
      },
      output: {
        entryFileNames: '[name].js'
      }
    }
  }
}));
