import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// https://vite.dev/config/
export default defineConfig({
  // Shown in the app; bump "version" in package.json for each release.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // Served from GitHub Pages at https://nicholasbrave.github.io/workout-time/
  base: '/workout-time/',
  plugins: [
    react(),
    // Installable app: manifest + service worker that caches everything for offline use.
    VitePWA({
      // 'prompt': a new version waits until the user taps Reload on the update banner
      // (see src/components/UpdateBanner.tsx), so it never swaps code mid-workout.
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'Workout Time',
        short_name: 'Workout Time',
        description: 'Workout timer and round tracker',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0F1012',
        theme_color: '#0F1012',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}'],
        // Cache the Google font so the app looks right offline.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
