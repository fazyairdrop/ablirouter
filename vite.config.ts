import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: resolve(rootDir, 'index.html'),
        login: resolve(rootDir, 'login.html'),
        dashboard: resolve(rootDir, 'dashboard.html'),
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 8765,
    strictPort: true,
  },
});
