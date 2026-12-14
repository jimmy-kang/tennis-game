import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  // 相對路徑：GitHub Pages（/tennis-game/ 底下）和 Capacitor（6.1）都能用同一份檔案。
  // 路由用 hash 模式，網址的路徑不會改變，所以相對路徑不會出錯
  base: './',
  build: {
    // Phaser 本身約 1.5MB，已經用 import() 拆成獨立的檔案，進入遊戲前才載入
    chunkSizeWarningLimit: 1600,
  },
  test: {
    environment: 'jsdom',
  },
});
