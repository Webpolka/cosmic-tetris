/**
 * COSMIC TETRIS — SEO / PWA verification (not part of npm test).
 *
 * Expects a production `docs/` (npm run build with BASE_PATH=/cosmic-tetris/
 * or npm run build:gh). Serves `docs/` itself with a tiny static file server
 * on port 4202 (not `vite preview`: preview returns the SPA shell for every
 * path, which would hide missing-file bugs). With a CI-style build (base
 * /cosmic-tetris/) the files are served under that prefix, which matches how
 * GitHub Pages serves the site.
 *
 * Checks the built output over HTTP only:
 * - /, /en/, /ru/: 200, lang, title, description, one H1, canonical,
 *   reciprocal hreflang (+x-default), OG/Twitter tags, valid JSON-LD
 *   (WebSite + WebApplication, no invented rating/review/price data),
 *   visible localized body text, exactly one manifest link, no "./" asset
 *   hrefs left in the locale copies, no `?lang=` anywhere.
 * - robots.txt / sitemap.xml reachable with production URLs.
 * - manifest.webmanifest fields, icons reachable as PNG of declared width.
 * - OG images reachable, real PNG dimensions 1200x630.
 * - sw.js precaches index.html, en/index.html, ru/index.html and the
 *   manifest; no stale site.webmanifest; prompt-mode (no auto
 *   skipWaiting/clientsClaim activation).
 * - The old wide hero image is gone; the menu uses the unified T emblem.
 *
 * Browser-behaviour checks (standalone visibility, Back/Forward) need a
 * real browser driver and are not covered here.
 *
 *   node scripts/verify-seo-pwa.mjs
 */
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { DICTIONARIES } from '../src/i18n/i18n.js';

const PORT = 4202;
const BASE = `http://localhost:${PORT}/cosmic-tetris`;
const PROD_ROOT = 'https://webpolka.github.io/cosmic-tetris/';
if (!existsSync('docs/index.html')) {
  console.error('docs/ is missing — run `npm run build` first.');
  process.exit(1);
}

let passed = 0;
const failures = [];
function check(name, cond, detail = '') {
  if (cond) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const attr = (html, re) => html.match(re)?.[1] ?? null;
async function fetchText(path) {
  const res = await fetch(`${BASE}${path}`);
  return { status: res.status, type: res.headers.get('content-type') || '', text: await res.text() };
}
async function fetchBuf(path) {
  const res = await fetch(`${BASE}${path}`, { method: 'GET' });
  return { status: res.status, type: res.headers.get('content-type') || '', buf: new Uint8Array(await res.arrayBuffer()) };
}
const pngSize = (buf) => {
  if (buf.length < 24 || buf[0] !== 0x89 || buf[1] !== 0x50) return null;
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  return { w: view.getUint32(16), h: view.getUint32(20) };
};
const prodToLocal = (url) => {
  if (!url.startsWith(PROD_ROOT)) return null;
  return `/${url.slice(PROD_ROOT.length)}`;
};

const DIST_DIR = resolve('docs');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain', '.xml': 'application/xml', '.json': 'application/json',
  '.mp3': 'audio/mpeg',
};
const server = createServer((req, res) => {
  try {
    let pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname.startsWith('/cosmic-tetris')) pathname = pathname.slice('/cosmic-tetris'.length) || '/';
    let filePath = join(DIST_DIR, normalize(pathname).replace(/^\.\.[/\\]+/, ''));
    if (statSync(filePath, { throwIfNoEntry: false })?.isDirectory()) filePath = join(filePath, 'index.html');
    const body = readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': MIME[extname(filePath)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('not found');
  }
});
await new Promise((r) => server.listen(PORT, r));

try {
  console.log('\n[HTTP] Localized pages');
  const pages = {
    root: { path: '/', locale: 'en', url: PROD_ROOT, dict: DICTIONARIES.en, og: 'images/og-image.png', ogLocale: 'en_US', bodyWord: 'BEST SCORE' },
    en: { path: '/en/', locale: 'en', url: `${PROD_ROOT}en/`, dict: DICTIONARIES.en, og: 'images/og-image.png', ogLocale: 'en_US', bodyWord: 'The classic, deep in space' },
    ru: { path: '/ru/', locale: 'ru', url: `${PROD_ROOT}ru/`, dict: DICTIONARIES.ru, og: 'images/og-image-ru.png', ogLocale: 'ru_RU', bodyWord: 'Классика в глубоком космосе' },
  };
  for (const [name, cfg] of Object.entries(pages)) {
    const { status, type, text: html } = await fetchText(cfg.path);
    check(`${name}: 200 text/html`, status === 200 && type.includes('text/html'), `${status} ${type}`);
    check(`${name}: html lang=${cfg.locale}`, attr(html, /<html lang="([^"]+)"/) === cfg.locale);
    check(`${name}: title`, attr(html, /<title>([^<]*)<\/title>/) === cfg.dict['seo.title']);
    check(`${name}: meta description`, attr(html, /<meta name="description" content="([^"]*)"/) === cfg.dict['seo.description']);
    check(`${name}: exactly one H1`, (html.match(/<h1\b/g) || []).length === 1);
    check(`${name}: canonical is itself`, attr(html, /<link rel="canonical" href="([^"]+)"/) === cfg.url);
    check(
      `${name}: hreflang en/ru/x-default reciprocal`,
      attr(html, /hreflang="en" href="([^"]+)"/) === `${PROD_ROOT}en/` &&
        attr(html, /hreflang="ru" href="([^"]+)"/) === `${PROD_ROOT}ru/` &&
        attr(html, /hreflang="x-default" href="([^"]+)"/) === PROD_ROOT,
    );
    check(`${name}: og:title/description/url/locale`, attr(html, /property="og:title" content="([^"]+)"/) === cfg.dict['seo.title'] && attr(html, /property="og:description" content="([^"]+)"/) === cfg.dict['seo.description'] && attr(html, /property="og:url" content="([^"]+)"/) === cfg.url && attr(html, /property="og:locale" content="([^"]+)"/) === cfg.ogLocale);
    check(`${name}: twitter summary_large_image`, attr(html, /name="twitter:card" content="([^"]+)"/) === 'summary_large_image');
    check(`${name}: og:image absolute production URL`, attr(html, /property="og:image" content="([^"]+)"/) === `${PROD_ROOT}${cfg.og}`);
    check(`${name}: visible localized text without JS`, html.includes(cfg.bodyWord), cfg.bodyWord);
    check(`${name}: exactly one manifest link`, (html.match(/rel="manifest"/g) || []).length === 1);
    check(`${name}: no ?lang= anywhere`, !html.includes('?lang='));
    if (name !== 'root') {
      check(`${name}: no broken "./" asset hrefs`, !html.includes('="./'));
      check(`${name}: assets under /cosmic-tetris/ base`, html.includes('"/cosmic-tetris/icons/') || html.includes('"/cosmic-tetris/build/'));
    }
    const ldRaw = attr(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    let ld = null;
    try { ld = ldRaw ? JSON.parse(ldRaw) : null; } catch { ld = null; }
    const types = ld?.['@graph']?.map((n) => n['@type']) || [];
    check(`${name}: JSON-LD parses (WebSite + WebApplication)`, types.includes('WebSite') && types.includes('WebApplication'), ldRaw?.slice(0, 80) || 'missing');
    check(`${name}: JSON-LD has no invented rating/review/price`, !/aggregateRating|"review"|"offers"|"price"/.test(ldRaw || ''));
    const ogLocal = prodToLocal(attr(html, /property="og:image" content="([^"]+)"/) || '');
    if (ogLocal) {
      const og = await fetchBuf(ogLocal);
      const size = pngSize(og.buf);
      check(`${name}: og image reachable 1200x630 PNG`, og.status === 200 && size?.w === 1200 && size?.h === 630, `${og.status} ${JSON.stringify(size)}`);
    }
  }

  console.log('\n[HTTP] robots.txt / sitemap.xml');
  const robots = await fetchText('/robots.txt');
  check('robots.txt 200 + sitemap pointer', robots.status === 200 && robots.text.includes(`Sitemap: ${PROD_ROOT}sitemap.xml`));
  const sitemap = await fetchText('/sitemap.xml');
  check(
    'sitemap.xml lists root + en + ru only',
    sitemap.status === 200 &&
      sitemap.text.includes(`<loc>${PROD_ROOT}</loc>`) &&
      sitemap.text.includes(`<loc>${PROD_ROOT}en/</loc>`) &&
      sitemap.text.includes(`<loc>${PROD_ROOT}ru/</loc>`) &&
      (sitemap.text.match(/<loc>/g) || []).length === 3,
  );
  check('sitemap carries hreflang alternates', (sitemap.text.match(/hreflang="(?:en|ru|x-default)"/g) || []).length === 9);

  console.log('\n[HTTP] Manifest + icons + SW');
  const mf = await fetchText('/manifest.webmanifest');
  let manifest = null;
  try { manifest = JSON.parse(mf.text); } catch { manifest = null; }
  check('manifest 200 + parses', mf.status === 200 && Boolean(manifest), `${mf.status}`);
  check('manifest identity/display/scope unchanged', manifest?.name === 'Tetris' && manifest?.short_name === 'Tetris' && manifest?.id === './' && manifest?.display === 'standalone' && manifest?.orientation === 'any' && manifest?.scope === './' && manifest?.start_url === './' && manifest?.lang === 'en');
  const iconBy = (sizes, purpose) => manifest?.icons?.find((i) => i.sizes === sizes && (purpose ? i.purpose === purpose : !i.purpose || i.purpose === 'any'));
  check('manifest icons: any 192 + any 512', Boolean(iconBy('192x192')) && Boolean(iconBy('512x512', 'any')));
  check('manifest icons: separate maskable 512 + apple 180', manifest?.icons?.some((i) => i.sizes === '512x512' && i.purpose === 'maskable' && i.src.includes('maskable')) && manifest?.icons?.some((i) => i.sizes === '180x180' && i.src.includes('apple-touch-icon')));
  for (const icon of manifest?.icons || []) {
    const got = await fetchBuf(`/${icon.src}`);
    const size = pngSize(got.buf);
    const [w] = icon.sizes.split('x').map(Number);
    check(`icon ${icon.src} (${icon.sizes} ${icon.purpose || 'any'}) reachable PNG of declared width`, got.status === 200 && size?.w === w, `${got.status} ${JSON.stringify(size)}`);
  }
  for (const p of ['/icons/favicon.ico', '/icons/favicon-32x32.png', '/icons/apple-touch-icon.png', '/icons/android-chrome-512x512.png']) {
    const got = await fetchBuf(p);
    check(`${p} reachable`, got.status === 200, `${got.status}`);
  }
  check('old hero image removed', !existsSync('docs/images/tetromino-hero.png'));
  check('root page uses unified T emblem', readFileSync('docs/index.html', 'utf8').includes('icons/android-chrome-512x512.png'));
  check('menu + settings install buttons exist, universe/fullscreen hooks present', readFileSync('docs/index.html', 'utf8').includes('id="btn-menu-install"') && readFileSync('docs/index.html', 'utf8').includes('id="setting-install"') && readFileSync('docs/index.html', 'utf8').includes('id="btn-to-universe"') && readFileSync('docs/index.html', 'utf8').includes('data-fullscreen-row'));
  check('universe return link carries the page language in root/en/ru copies', readFileSync('docs/index.html', 'utf8').includes('href="https://webpolka.github.io/cosmic-games/en/"') && readFileSync('docs/en/index.html', 'utf8').includes('href="https://webpolka.github.io/cosmic-games/en/"') && readFileSync('docs/ru/index.html', 'utf8').includes('href="https://webpolka.github.io/cosmic-games/ru/"') && !readFileSync('docs/ru/index.html', 'utf8').includes('href="https://webpolka.github.io/cosmic-games/"'));
  check('universe link rebuilds from the current language at runtime (built JS)', (() => { const js = readdirSync('docs/build').filter((f) => f.endsWith('.js')).map((f) => readFileSync(`docs/build/${f}`, 'utf8')).join('\n'); return js.includes('cosmic-universe-lang') && js.includes('cosmic-games/'); })());
  check('install modal present in root/ru/en pages', ['docs/index.html', 'docs/en/index.html', 'docs/ru/index.html'].every((p) => { const h = readFileSync(p, 'utf8'); return h.includes('id="install-overlay"') && h.includes('id="btn-install-close"') && h.includes('install-modal-message'); }));
  check('install modal localized titles', readFileSync('docs/ru/index.html', 'utf8').includes('Установить Cosmic Tetris') && readFileSync('docs/en/index.html', 'utf8').includes('Install Cosmic Tetris'));
  check('settings no longer embeds the install help block', !readFileSync('docs/index.html', 'utf8').split('id="settings-overlay"')[1].split('id="install-overlay"')[0].includes('id="install-help"'));
  const sw = await fetchText('/sw.js');
  check('sw.js 200', sw.status === 200);
  check('sw precaches root/en/ru HTML + manifest + emblem', sw.text.includes('url:"index.html"') && sw.text.includes('url:"en/index.html"') && sw.text.includes('url:"ru/index.html"') && sw.text.includes('url:"manifest.webmanifest"') && sw.text.includes('android-chrome-512x512.png'));
  check('sw has no stale site.webmanifest', !sw.text.includes('site.webmanifest'));
  check('sw is prompt-mode (no auto skipWaiting/clientsClaim)', !sw.text.includes('skipWaiting') || sw.text.includes('SKIP_WAITING'));
  check('sw runtime-caches CDN music under /tracks/', sw.text.includes('cosmic-music') && sw.text.includes('/tracks/'));

  console.log(`\nResult: ${passed} passed, ${failures.length} failed`);
  if (failures.length) {
    console.log('\nFailures:');
    for (const f of failures) console.log(`  ✗ ${f}`);
    process.exitCode = 1;
  }
} finally {
  server.close();
}
