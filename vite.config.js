import { defineConfig } from 'vite';

// base './' deixa o jogo funcionar em qualquer endereço (GitHub Pages, itch.io).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 2000 }, // o Phaser sozinho já passa de 1 MB
  server: { open: true }
});
