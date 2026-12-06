import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const musicDir = path.join(rootDir, 'assets/ogg');

/**
 * Exposes the contents of assets/ogg as a virtual module so the playlist
 * always matches the files that actually ship with the game.
 */
function musicPlaylistPlugin() {
  const virtualId = 'virtual:music-playlist';
  return {
    name: 'cosmic-music-playlist',
    resolveId(id) {
      return id === virtualId ? `\0${virtualId}` : null;
    },
    load(id) {
      if (id !== `\0${virtualId}`) return null;
      const tracks = fs.existsSync(musicDir)
        ? fs.readdirSync(musicDir).filter((file) => file.toLowerCase().endsWith('.ogg')).sort()
        : [];
      return `export default ${JSON.stringify(tracks)};`;
    },
  };
}

// `npm run build` targets the site root ("/") which works on any normal hosting.
// For GitHub Pages project sites run: BASE_PATH=/<repo-name>/ npm run build
// (or `npm run build -- --base=/<repo-name>/`).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  // assets/ is the public directory: ogg/, icons/ and images/ are copied to the
  // build root exactly as provided, so they stay byte-for-byte untouched.
  publicDir: 'assets',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    assetsDir: 'build',
    target: 'es2020',
  },
  plugins: [
    musicPlaylistPlugin(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: [
        'icons/favicon.ico',
        'icons/favicon-32x32.png',
        'icons/favicon-16x16.png',
        'icons/apple-touch-icon.png',
        'icons/site.webmanifest',
        // Offline music: precached explicitly so all tracks are available
        // without a network connection after the first visit.
        'ogg/*.ogg',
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
            src: 'icons/apple-touch-icon.png',
            sizes: '180x180',
            type: 'image/png',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,ogg,webmanifest,json}'],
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
});
