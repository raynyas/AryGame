import { defineConfig } from 'vite';

export default defineConfig({
  // Path relatif membuat aset tetap benar di GitHub Pages (`/AryGame/`)
  // maupun di domain sendiri, tanpa perlu mengubah konfigurasi lagi.
  base: './',
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
});
