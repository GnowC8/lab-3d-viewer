import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    outDir: 'dist-viewer',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 10_000_000,
    lib: {
      entry: path.resolve(__dirname, 'src/viewer/main.tsx'),
      name: 'Lab3DViewer',
      formats: ['iife'],
      fileName: () => 'viewer.iife.js',
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        assetFileNames: (assetInfo) => {
          if (assetInfo.name && assetInfo.name.endsWith('.css')) {
            return 'viewer.css';
          }
          return '[name][extname]';
        },
      },
    },
  },
});
