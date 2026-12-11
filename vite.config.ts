import preact from '@preact/preset-vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

// Shown in the Account sheet, so "which version am I on?" has an answer.
const commit = process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7)
  || (() => { try { return execSync('git rev-parse --short HEAD').toString().trim() } catch { return 'dev' } })()
const builtAt = new Date().toISOString().slice(0, 16).replace('T', ' ')

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(`${builtAt} UTC · ${commit}`) },
  plugins: [
    preact(),
    VitePWA({
      registerType: 'prompt', // the app shows "A new version is ready · Reload"
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'],
      manifest: {
        id: '/',
        name: 'BOOGOO MEDIA',
        short_name: 'BooGoo',
        description: 'Вопрос дня, игры и виджеты сообщества · Question of the day, games and community widgets',
        lang: 'ru',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        display_override: ['standalone'],
        orientation: 'any',
        background_color: '#0D1226',
        theme_color: '#0D1226',
        categories: ['social', 'entertainment', 'games'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        navigateFallback: '/index.html',
        // Frame apps are their own pages; Supabase auth endpoints must never be served from cache.
        // The Instagram redirect must reach the Worker, including Meta's ?code= / ?error= query.
        // Workbox tests this against pathname + search, so the query is part of the pattern.
        navigateFallbackDenylist: [/^\/apps\//, /^\/instagram\/callback\/?(?:\?.*)?$/],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Frame widgets update on their own schedule: never freeze them in the precache.
        // Online: always the latest copy. Offline: the last copy seen.
        // The 3D sky is big and optional: cache it the first time someone opens Асман, not at install.
        globIgnores: ['apps/**', 'assets/sky3d-*', 'brand/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
            handler: 'CacheFirst', // file names change with every build, so a cached copy is never stale
            options: { cacheName: 'lazy-assets', expiration: { maxEntries: 40 } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/apps/'),
            handler: 'NetworkFirst',
            options: { cacheName: 'frame-widgets', networkTimeoutSeconds: 4, expiration: { maxEntries: 60 } },
          },
        ],
      },
    }),
  ],
})
