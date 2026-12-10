/**
 * Test-only stand-in for the jsDelivr CDN module.
 *
 * Node's ESM loader cannot import https: URLs, so Vitest aliases the CDN
 * export to this file (see the `test.alias` block in vite.config.js).
 * Production builds are unaffected: Vite keeps the https import external.
 * The URls below mirror the library's v2.0.0 export at verification time;
 * they are only strings here, never fetched by the SFX tests.
 */
export const CDN_TRACKS = [
  'https://cdn.jsdelivr.net/gh/Webpolka/cosmic-game-assets@v2.0.0/tracks/track-02.mp3',
  'https://cdn.jsdelivr.net/gh/Webpolka/cosmic-game-assets@v2.0.0/tracks/track-03.mp3',
  'https://cdn.jsdelivr.net/gh/Webpolka/cosmic-game-assets@v2.0.0/tracks/track-16.mp3',
];
