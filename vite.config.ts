import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig(({ mode }) => {
  const development = mode === 'development';

  return {
    base: './',
    publicDir: false,
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      manifest: 'manifest.json',
      sourcemap: development,
      minify: !development,
      cssMinify: !development,
      modulePreload: { polyfill: false },
      rolldownOptions: {
        input: { main: fileURLToPath(new URL('./src/ts/main.ts', import.meta.url)) },
        output: {
          entryFileNames: '[name]-[hash].js',
          chunkFileNames: 'chunks/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash][extname]',
        },
      },
    },
  };
});
