import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const ASSETS_DIR = path.resolve(__dirname, 'assets');

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'serve-local-assets',
      configureServer(server) {
        server.middlewares.use('/assets', (req, res, next) => {
          const cleanUrl = (req.url || '').split('?')[0];
          const filePath = path.join(ASSETS_DIR, cleanUrl);
          if (filePath.startsWith(ASSETS_DIR) && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
            if (filePath.endsWith('.glb')) {
              res.setHeader('Content-Type', 'model/gltf-binary');
            }
            fs.createReadStream(filePath).pipe(res);
            return;
          }
          next();
        });
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('node_modules/three/')) return 'three-core';
          if (
            id.includes('node_modules/@react-three/') ||
            id.includes('node_modules/three-stdlib/')
          ) {
            return 'r3f-drei';
          }
          if (id.includes('node_modules/lucide-react/')) return 'ui-icons';
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/zustand/')
          ) {
            return 'react-vendor';
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
});
