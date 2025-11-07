import { defineConfig } from 'vite';

export default defineConfig({
  base: '/dinosaur-stories-app/',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      input: {
        main: './index.html'
      }
    }
  },
  server: {
    port: 5173,
    open: true
  }
});