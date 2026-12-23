import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: '/',
  plugins: [
    tailwindcss(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null,
      workbox: {
        globPatterns: [
          'assets/**/*.{js,css,svg,png,webp,woff2}',
          'index.html',
          'app.html',
          'favicon.svg',
          'manifest.json',
          'aman.webp',
          'anurag.webp',
          'images/*.webp',
          'logo-light.jpg',
          'logo-dark.jpg',
        ],
        globIgnores: [
          '**/city-seo-template.html',
          '**/home.html',
          '**/security-scanner.html',
          '**/pitch_data.js',
          '**/assets/app_mockup.png',
          '**/assets/hero_tactical_bg.png',
        ],
        maximumFileSizeToCacheInBytes: 3000000,
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        navigateFallbackDenylist: [/^\/.*\.html$/, /^\/app/]
      },
      manifest: false, // We already have a manifest in public/manifest.json
    }),
    {
      name: 'dev-server-app-rewrite',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          // SPA fallback for dev server (React Router will handle /app)
          const url = new URL(req.url, 'http://localhost');
          if (url.pathname === '/app' || url.pathname.startsWith('/app/') || url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
            req.url = '/app.html' + url.search;
          }
          next();
        });
      }
    }
  ],
  esbuild: {
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      input: {
        main: './index.html',
        app: './app.html'
      },

      output: {
        manualChunks(id) {
          if (id.includes('src/data/pitchListings')) {
            return 'pitch-data';
          }
          if (id.includes('node_modules/leaflet') || id.includes('node_modules/react-leaflet') || id.includes('react-leaflet-cluster')) {
            return 'leaflet';
          }
          if (id.includes('node_modules/firebase')) {
            return 'firebase';
          }
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'react-core';
          }
          if (id.includes('node_modules/framer-motion')) {
            return 'framer-motion';
          }
          if (id.includes('node_modules/zustand')) {
            return 'zustand';
          }
          if (id.includes('node_modules/react-router-dom') || id.includes('node_modules/@remix-run') || id.includes('node_modules/react-router')) {
            return 'router';
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons';
          }
          if (id.includes('node_modules/dompurify')) {
            return 'sanitizer';
          }
          if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas')) {
            return 'pdf-export';
          }
          if (id.includes('node_modules/tesseract.js') || id.includes('node_modules/@vladmandic/face-api')) {
            return 'ocr-ml';
          }
        },
      },
    },
    chunkSizeWarningLimit: 1500,
  },
  optimizeDeps: {
    include: ['leaflet', 'react-leaflet', 'react-leaflet-cluster'],
  },
});

