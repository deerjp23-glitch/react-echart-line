import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // 相对路径：GitHub Pages 项目站点部署在 /<repo>/ 子路径下也能正确加载资源
  base: './',
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  resolve: {
    alias: {
      'react-echarts-line': fileURLToPath(new URL('../src/index.ts', import.meta.url)),
    },
  },
  server: { port: 5173, strictPort: true },
});
