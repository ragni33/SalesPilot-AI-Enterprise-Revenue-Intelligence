/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  resolve: mode === 'embed' ? { alias: { 'react/jsx-runtime': here('./src/jsx-global.ts') } } : {},
  define: mode === 'embed' ? { 'process.env.NODE_ENV': '"production"' } : {},
  build:
    mode === 'embed'
      ? { outDir: 'dist/embed', lib: { entry: here('./src/embed.tsx'), name: 'SalesPilot', formats: ['iife'], fileName: () => 'salespilot.js' }, rollupOptions: { external: ['react'], output: { globals: { react: 'React' } } } }
      : { outDir: mode === 'single' ? 'dist/single' : 'dist/app' },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
}));
