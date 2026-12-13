import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { DICTIONARIES } from './src/i18n/i18n.js';

// `npm run build` targets the site root ("/") which works on any normal hosting.
// For GitHub Pages project sites run: BASE_PATH=/<repo-name>/ npm run build
// (or `npm run build -- --base=/<repo-name>/`). GITHUB_REPOSITORY is set by
// GitHub Actions and derives the base/origin when BASE_PATH is not given.
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
const repoOwner = process.env.GITHUB_REPOSITORY?.split('/')[0];
const base = process.env.BASE_PATH ?? (repoName ? `/${repoName}/` : '/');

/* ------------------------------------------------------------------ SEO */
/**
 * Production origin derived from the GitHub repository (same source as the
 * base path above). SITE_ORIGIN can override it for a custom domain.
 * The app is a single-page app with a client-side language switch; for
 * search engines and social previews the build emits static copies with
 * language-specific <head> metadata at /en/ and /ru/ (plus the root copy,
 * which is the x-default English version). Visible body text in those
 * copies is translated from the same dictionaries the UI uses, so no
 * second translation source exists. The runtime language detection
 * (src/i18n/i18n.js) reads the /en/ or /ru/ path segment first.
 */
const origin =
  process.env.SITE_ORIGIN ??
  (repoOwner && repoName ? `https://${repoOwner.toLowerCase()}.github.io` : 'https://webpolka.github.io');
// Local builds use base '/'; the deployed site lives under /<repo>/. When the
// origin was derived from GITHUB_REPOSITORY the base already contains it.
const siteRoot =
  process.env.SITE_ORIGIN
    ? `${origin}${base.endsWith('/') ? base : `${base}/`}`
    : repoName
      ? `${origin}/${repoName}/`
      : 'https://webpolka.github.io/cosmic-tetris/';
const pageUrl = (locale) => (locale ? `${siteRoot}${locale}/` : siteRoot);
const DICTS = DICTIONARIES;

function escAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}
function escText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;');
}

function seoBlock(locale) {
  const dict = DICTS[locale];
  const title = dict['seo.title'];
  const description = dict['seo.description'];
  const url = pageUrl(locale);
  const image = `${siteRoot}images/${locale === 'ru' ? 'og-image-ru.png' : 'og-image.png'}`;
  const localeTag = locale === 'ru' ? 'ru_RU' : 'en_US';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${pageUrl('en')}#website`,
        url: pageUrl('en'),
        name: 'COSMIC TETRIS',
        inLanguage: ['en', 'ru'],
      },
      {
        '@type': 'WebApplication',
        '@id': `${pageUrl('en')}#app`,
        url: pageUrl('en'),
        name: 'COSMIC TETRIS',
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        inLanguage: locale === 'ru' ? 'ru' : 'en',
        description,
        isPartOf: { '@id': `${pageUrl('en')}#website` },
      },
    ],
  };
  return [
    '<!--seo:start-->',
    `<link rel="canonical" href="${url}" />`,
    `<link rel="alternate" hreflang="en" href="${pageUrl('en')}" />`,
    `<link rel="alternate" hreflang="ru" href="${pageUrl('ru')}" />`,
    `<link rel="alternate" hreflang="x-default" href="${pageUrl('')}" />`,
    `<meta property="og:title" content="${escAttr(title)}" />`,
    `<meta property="og:description" content="${escAttr(description)}" />`,
    '<meta property="og:type" content="website" />',
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${image}" />`,
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:type" content="image/png" />',
    '<meta property="og:site_name" content="COSMIC TETRIS" />',
    `<meta property="og:locale" content="${localeTag}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
    `<meta name="twitter:title" content="${escAttr(title)}" />`,
    `<meta name="twitter:description" content="${escAttr(description)}" />`,
    `<meta name="twitter:image" content="${image}" />`,
    `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
    '<!--seo:end-->',
  ].join('\n    ');
}

/** Translate visible body text from the UI dictionary (no-JS SEO copies). */
function translateBody(html, locale) {
  const dict = DICTS[locale];
  // data-i18n-aria / data-i18n-title -> real attributes on the same tag.
  html = html.replace(/<[^>]*data-i18n-aria="([^"]+)"[^>]*>/g, (tag, key) => {
    if (!dict[key]) return tag;
    return /aria-label="/.test(tag)
      ? tag.replace(/aria-label="[^"]*"/, `aria-label="${escAttr(dict[key])}"`)
      : tag.replace(/>$/, ` aria-label="${escAttr(dict[key])}">`);
  });
  html = html.replace(/<[^>]*data-i18n-title="([^"]+)"[^>]*>/g, (tag, key) => {
    if (!dict[key]) return tag;
    return /title="/.test(tag)
      ? tag.replace(/title="[^"]*"/, `title="${escAttr(dict[key])}"`)
      : tag.replace(/>$/, ` title="${escAttr(dict[key])}">`);
  });
  // Plain text nodes of data-i18n elements (may span lines in the source).
  html = html.replace(/(<[^>]*\bdata-i18n="([^"]+)"[^>]*>)([\s\S]*?)(<\/)/g, (m, open, key, _text, close) => {
    if (!dict[key] || /<[^>]*>/.test(_text || '')) return m;
    return `${open}${escText(dict[key])}${close}`;
  });
  // "Back to Universe" must name this copy's language even before JS
  // runs (createElement hrefs, no-JS visitors, crawlers): rewrite the
  // segment-less static href to /cosmic-games/<locale>/. At runtime
  // bindUniverseLink() rebuilds it from the actual current language,
  // so an in-place switch or Back/Forward still wins.
  html = html.replace(
    /(<a\b[^>]*\bid="btn-to-universe"[^>]*\bhref=")https:\/\/webpolka\.github\.io\/cosmic-games\/?("[^>]*>)/g,
    `$1https://webpolka.github.io/cosmic-games/${locale}/$2`,
  );
  return html;
}

function applySeo(html, locale, { root = false } = {}) {
  const dict = DICTS[locale];
  html = html.replace(/<html lang="[^"]*" class="i18n-pending">/, `<html lang="${locale}" class="i18n-pending">`);
  // The source html tag may lack the class after a previous transform pass.
  html = html.replace(/<html lang="[^"]*">/, `<html lang="${locale}">`);
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escText(dict['seo.title'])}</title>`);
  // Drop any previous SEO block / description so rebuilds never duplicate.
  html = html.replace(/\s*<!--seo:start-->[\s\S]*?<!--seo:end-->/, '');
  html = html.replace(/\n\s*<meta name="description"[^>]*>/, '');
  const blockLocale = root ? 'en' : locale;
  let block = seoBlock(blockLocale);
  if (root) {
    // The root page is the x-default target, so its own canonical/og:url
    // must point at the root URL, not at /en/.
    block = block
      .replace(`<link rel="canonical" href="${pageUrl('en')}" />`, `<link rel="canonical" href="${pageUrl('')}" />`)
      .replace(`<meta property="og:url" content="${pageUrl('en')}" />`, `<meta property="og:url" content="${pageUrl('')}" />`);
  }
  html = html.replace('</head>', `    ${block}\n    <meta name="description" content="${escAttr(DICTS[blockLocale]['seo.description'])}" />\n  </head>`);
  html = translateBody(html, locale);
  if (!root) {
    // Language copies live one level deeper; make relative asset paths absolute to the base.
    const absBase = base.endsWith('/') ? base : `${base}/`;
    html = html.split('="./').join(`="${absBase}`);
    html = html.replace(/="(icons|images)\//g, `="${absBase}$1/`);
  }
  return html;
}

/**
 * Localizes the built index.html (root copy = x-default English) and writes
 * docs/en/index.html + docs/ru/index.html with localized heads and translated
 * visible text. Plugin order matters:
 * - generateBundle (enforce pre, before VitePWA) rewrites the root HTML in
 *   the bundle and adds the two locale copies, so Workbox precaches all three
 *   from the same pass (Vite keeps index.html out of the Rollup bundle it
 *   hands to plugins, so the copies are also written to disk in closeBundle);
 * - closeBundle writes the identical copies to disk for static hosting.
 * No second translation source: everything comes from the UI dictionaries.
 */
function cosmicLocalizedPages() {
  return {
    name: 'cosmic-localized-pages',
    apply: 'build',
    enforce: 'pre',
    generateBundle(_options, bundle) {
      const entry = bundle['index.html'];
      if (!entry) return;
      const html = entry.source.toString();
      entry.source = applySeo(html, 'en', { root: true });
      for (const locale of ['en', 'ru']) {
        bundle[`${locale}/index.html`] = {
          type: 'asset',
          fileName: `${locale}/index.html`,
          source: applySeo(html, locale),
        };
      }
    },
    closeBundle() {
      const distDir = resolve(process.cwd(), 'docs');
      const rootPath = resolve(distDir, 'index.html');
      let html;
      try {
        html = readFileSync(rootPath, 'utf8');
      } catch {
        return;
      }
      writeFileSync(rootPath, applySeo(html, 'en', { root: true }));
      for (const locale of ['en', 'ru']) {
        const dir = resolve(distDir, locale);
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, 'index.html'), applySeo(html, locale));
      }
    },
  };
}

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
    cosmicLocalizedPages(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      // All local assets are covered by workbox.globPatterns below. Listing
      // them again in includeAssets creates conflicting precache entries.
      manifest: {
        // Stable identity across deploys: id/start_url/scope deliberately
        // keep the existing './' values — changing them would look like a
        // new app to already-installed users.
        id: './',
        start_url: './',
        scope: './',
        name: 'Cosmic Tetris',
        short_name: 'Cosmic Tetris',
        description:
          'Космический Тетрис: классическая механика, SRS-вращение, HOLD, NEXT и музыка далёких галактик.',
        lang: 'en',
        display: 'standalone',
        orientation: 'any',
        display_override: ['standalone', 'minimal-ui'],
        theme_color: '#050714',
        background_color: '#050714',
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
        // Offline locale pages: the localized copies above are precached
        // (en/index.html, ru/index.html), and Workbox's PrecacheRoute (with
        // directoryIndex) matches /en/ and /ru/ navigations BEFORE the
        // NavigationRoute below, so each language serves its own shell
        // offline. navigateFallback to the root index.html remains only
        // for other in-scope navigations; the root shell then resolves
        // the stored language (or English) at boot.
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,svg,webmanifest,json}'],
        // The plugin adds the manifest and its icons to the precache itself.
        // Excluding them from the glob avoids duplicate entries with different
        // revisions, which makes Workbox refuse the whole precache install.
        globIgnores: [
          'manifest.webmanifest',
          'icons/android-chrome-192x192.png',
          'icons/android-chrome-512x512.png',
          'icons/maskable-512x512.png',
          'icons/apple-touch-icon.png',
        ],
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        // Prompt mode: the waiting worker activates only after the player
        // confirms the update banner (main.js registerSW), never silently.
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/tracks/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'cosmic-music',
              expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 30 },
              rangeRequests: true,
            },
          },
        ],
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
