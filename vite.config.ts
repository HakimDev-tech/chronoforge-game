import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset URLs keep the build portable across GitHub Pages and portal subpaths.
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2022',
    minify: 'terser',
    terserOptions: {
      compress: {
        passes: 2,
      },
      mangle: true,
      format: {
        comments: false,
      },
    },
    assetsInlineLimit: 2048,
    sourcemap: false,
    rollupOptions: {
      output: {
        // Keep Three.js isolated for browser cache reuse.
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
