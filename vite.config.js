import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the built site works from any folder or preview host.
  base: './',
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: { three: ['three'], gsap: ['gsap'] }
      }
    }
  }
});
