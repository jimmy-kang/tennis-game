import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  build: {
    // Phaser 本身約 1.5MB，已經用 import() 拆成獨立的檔案，進入遊戲前才載入
    chunkSizeWarningLimit: 1600,
  },
  test: {
    environment: 'jsdom',
  },
});
