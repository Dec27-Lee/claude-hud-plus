import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';

export default defineConfig({
  root: __dirname,
  plugins: [preact()],
  build: {
    outDir: '../../../dist/ui/web',
    emptyOutDir: true,
  },
});
