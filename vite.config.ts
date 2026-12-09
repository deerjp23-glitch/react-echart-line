import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const external = [/^react($|\/)/, /^react-dom($|\/)/, /^echarts($|\/)/];

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: {
        index: 'src/index.ts',
        core: 'src/core.ts',
      },
      formats: ['es', 'cjs'],
      fileName: (format, entryName) => `${entryName}.${format === 'es' ? 'js' : 'cjs'}`,
    },
    rollupOptions: {
      external,
      output: { exports: 'named' },
    },
    sourcemap: true,
    emptyOutDir: true,
  },
});
