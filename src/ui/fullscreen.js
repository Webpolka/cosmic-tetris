/**
 * Thin wrapper around the Fullscreen API. Every call is guarded so browsers
 * without support (or a rejected request) never throw into the game loop.
 */

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || null;
}

export function isFullscreenSupported() {
  if (typeof document === 'undefined') return false;
  const enabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
  const request = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  return Boolean(enabled && request);
}

export function isFullscreen() {
  return Boolean(fullscreenElement());
}

export async function toggleFullscreen() {
  if (!isFullscreenSupported()) return false;
  try {
    if (isFullscreen()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) await exit.call(document);
    } else {
      const element = document.documentElement;
      const request = element.requestFullscreen || element.webkitRequestFullscreen;
      await request.call(element);
    }
  } catch (error) {
    // User gesture rules, permissions policy or browser restrictions.
    console.warn('Fullscreen request was rejected:', error);
  }
  return isFullscreen();
}

export function onFullscreenChange(listener) {
  document.addEventListener('fullscreenchange', listener);
  document.addEventListener('webkitfullscreenchange', listener);
  return () => {
    document.removeEventListener('fullscreenchange', listener);
    document.removeEventListener('webkitfullscreenchange', listener);
  };
}
