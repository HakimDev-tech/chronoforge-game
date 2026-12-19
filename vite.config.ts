import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs keep the build portable across GitHub Pages and portal subpaths.
  base: './',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 2048,
    sourcemap: false,
    rollupOptions: {
      output: {
        // Isolate the Three.js runtime so portal browsers can cache it independently
        // from the frequently updated game code.
        manualChunks: {
          'three-vendor': ['three'],
        },
      },
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
