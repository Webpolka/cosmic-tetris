import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// `npm run build` targets the site root ("/") which works on any normal hosting.
// For GitHub Pages project sites run: BASE_PATH=/<repo-name>/ npm run build
// (or `npm run build -- --base=/<repo-name>/`).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  // assets/ is the public directory: icons/ and images/ are copied to the
  // build root exactly as provided, so they stay byte-for-byte untouched.
  // Music is streamed from a CDN and is not part of the bundle.
  publicDir: 'assets',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    assetsDir: 'build',
    target: 'es2020',
  },
  plugins: [
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: [
        'icons/favicon.ico',
        'icons/favicon-32x32.png',
        'icons/favicon-16x16.png',
        'icons/apple-touch-icon.png',
        'icons/android-chrome-192x192.png',
        'icons/android-chrome-512x512.png',
        'icons/maskable-512x512.png',
      ],
      manifest: {
        name: 'Cosmic Tetris',
        short_name: 'Cosmic Tetris',
        description:
          'Космический Тетрис: классическая механика, SRS-вращение, HOLD, NEXT и музыка далёких галактик.',
        lang: 'ru',
        id: './',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#050714',
        theme_color: '#050714',
        categories: ['games', 'entertainment'],
        icons: [
          {
            src: 'icons/android-chrome-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/android-chrome-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icons/apple-touch-icon.png',
            sizes: '180x180',
            type: 'image/png',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,webmanifest,json}'],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  // Tests run in Node, whose ESM loader cannot fetch https: modules. Alias
  // the CDN tracks export to a local fixture for Vitest only; production
  // builds keep the https import external (see src/audio/musicTracks.js).
  test: {
    alias: {
      'https://cdn.jsdelivr.net/gh/Webpolka/cosmic-game-assets@v2.0.0/exports/cdn-tracks.js':
        new URL('./tests/fixtures/cdn-tracks.js', import.meta.url).pathname,
    },
  },
});
