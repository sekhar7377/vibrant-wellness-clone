import { defineConfig, loadEnv } from 'vite';

// The brand name in index.html follows VITE_BRAND, the same switch as src/brand.js.
const NAMES = { demo: 'Lumenra Diagnostics', vijaya: 'Vijaya Diagnostic Centre' };

// Relative base so the built site works from any folder or sub-path.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const brand = String(env.VITE_BRAND || 'demo').toLowerCase();
  const name = NAMES[brand] || NAMES.demo;
  return {
    base: './',
    plugins: [{ name: 'brand-name', transformIndexHtml: html => html.replaceAll('%BRAND_NAME%', name) }],
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: { manualChunks: { three: ['three'], gsap: ['gsap'] } }
      }
    }
  };
});
