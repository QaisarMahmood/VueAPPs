import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  base: '/VueAPPs/Routely/',
  plugins: [
    vue(),
    vueDevTools(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.ico', 'routely-icon-192.svg', 'routely-icon-512.svg', 'routely-icon-maskable-512.svg'],
      manifest: {
        name: 'Routely',
        short_name: 'Routely',
        description: 'Plan driving and cycling routes without Google Maps.',
        theme_color: '#7559ec',
        background_color: '#f7f8fa',
        display: 'standalone',
        start_url: '/VueAPPs/Routely/',
        scope: '/VueAPPs/Routely/',
        icons: [
          { src: '/VueAPPs/Routely/routely-icon-192.svg', sizes: '192x192', type: 'image/svg+xml', purpose: 'any' },
          { src: '/VueAPPs/Routely/routely-icon-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'any' },
          { src: '/VueAPPs/Routely/routely-icon-maskable-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/VueAPPs/Routely/index.html',
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webp}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/[^/]+\.tile\.openstreetmap\.org\/.*$/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'osm-map-tiles', expiration: { maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 * 7 } },
          },
          {
            urlPattern: /^https:\/\/routing\.openstreetmap\.de\/.*$/,
            handler: 'NetworkFirst',
            options: { cacheName: 'routing-api', networkTimeoutSeconds: 4, expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 } },
          },
          {
            urlPattern: /^https:\/\/nominatim\.openstreetmap\.org\/.*$/,
            handler: 'NetworkFirst',
            options: { cacheName: 'search-api', networkTimeoutSeconds: 4, expiration: { maxEntries: 100, maxAgeSeconds: 60 * 60 * 24 } },
          },
          {
            urlPattern: /^https:\/\/api\.tomtom\.com\/.*$/,
            handler: 'NetworkFirst',
            options: { cacheName: 'tomtom-traffic', networkTimeoutSeconds: 4, expiration: { maxEntries: 500, maxAgeSeconds: 120 } },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
