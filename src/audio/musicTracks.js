/**
 * Single source of truth for the music playlist.
 *
 * The track list itself lives in the shared cosmic-game-assets library and
 * is imported here from its jsDelivr export (same mechanism as Cosmic
 * Galaxy) — do not duplicate the URLs in the game.
 *
 * Version note (verified 2026-12-10): the v1.0.2 export points at
 * `@v1.0.0/tracks/*.mp3`, and every one of those URLs returns 404, while
 * `@v1.0.2/music/*.mp3` is also 404. The library's current graded tag is
 * v2.0.0, whose export resolves (track-02…16 under `/tracks/`). One entry
 * inside that export, `@v2.0.3/tracks/track-08.mp3`, still 404s — the
 * AudioManager already skips broken CDN tracks, so playback is unaffected.
 */
export { CDN_TRACKS } from 'https://cdn.jsdelivr.net/gh/Webpolka/cosmic-game-assets@v2.0.0/exports/cdn-tracks.js';

import { CDN_TRACKS } from 'https://cdn.jsdelivr.net/gh/Webpolka/cosmic-game-assets@v2.0.0/exports/cdn-tracks.js';

/** Playlist used by the AudioManager; frozen so it cannot be mutated. */
export const MUSIC_TRACKS = Object.freeze(
  Array.isArray(CDN_TRACKS) ? [...CDN_TRACKS] : [],
);
