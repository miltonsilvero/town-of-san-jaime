import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';

function rootManifestPlugin(): Plugin {
  const manifestPath = path.resolve(__dirname, 'manifest.json');
  return {
    name: 'root-manifest-plugin',
    configureServer(server) {
      server.middlewares.use('/manifest.json', (_req, res) => {
        if (fs.existsSync(manifestPath)) {
          res.setHeader('Content-Type', 'application/manifest+json');
          res.end(fs.readFileSync(manifestPath, 'utf-8'));
          return;
        }
        res.statusCode = 404;
        res.end('Not found');
      });
    },
    generateBundle() {
      if (fs.existsSync(manifestPath)) {
        this.emitFile({
          type: 'asset',
          fileName: 'manifest.json',
          source: fs.readFileSync(manifestPath, 'utf-8'),
        });
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), rootManifestPlugin()],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/ws': {
        target: 'ws://localhost:3000',
        ws: true,
      },
      '/api': {
        target: 'http://localhost:3000',
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
  },
});
