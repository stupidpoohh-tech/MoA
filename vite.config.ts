import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// mode 'single': 제출용 단일 HTML(DB·스크립트·스타일 내장) → release/
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    publicDir: single ? false : 'public',
    plugins: [react(), ...(single ? [viteSingleFile({ removeViteModuleLoader: true })] : [])],
    define: { __BUILD_TARGET__: JSON.stringify(single ? 'single' : 'web') },
    build: single
      ? { outDir: 'release/single', emptyOutDir: true, assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 }
      : { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1200 },
    test: { include: ['tests/**/*.test.ts'] },
  };
});
