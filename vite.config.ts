import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          three: ['three'],
          gsap: ['gsap', '@gsap/react'],
          astryx: ['@astryxdesign/core', '@astryxdesign/theme-neutral'],
        },
      },
    },
  },
  server: {
    port: 5173,
  },
});
