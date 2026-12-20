import { defineConfig } from 'electron-vite';
import { resolve } from 'node:path';

const minify = {
  minify: 'esbuild' as const,
  esbuild: {
    legalComments: 'none' as const,
    minifyIdentifiers: true,
    minifySyntax: true,
    minifyWhitespace: true
  }
};

export default defineConfig({
  main: {
    build: {
      outDir: 'out/main',
      ...minify,
      rollupOptions: {
        input: resolve(__dirname, 'src/main/index.ts')
      }
    }
  },
  preload: {
    build: {
      outDir: 'out/preload',
      ...minify,
      rollupOptions: {
        input: resolve(__dirname, 'src/preload/index.ts')
      }
    }
  },
  renderer: {
    root: resolve(__dirname, 'src/renderer'),
    build: {
      outDir: 'out/renderer',
      ...minify
    }
  }
});
