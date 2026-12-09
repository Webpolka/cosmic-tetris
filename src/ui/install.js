/**
 * PWA installation state and actions.
 *
 * - Chromium browsers expose `beforeinstallprompt`; we capture it once and
 *   call `prompt()` from the settings button (a real user gesture).
 * - iOS Safari has no such event, so the settings UI shows manual
 *   "Share → Add to Home Screen" instructions instead of an error.
 * - Running already installed (standalone display mode, or the iOS
 *   `navigator.standalone` flag) disables the install affordance.
 */

let deferredPrompt = null;
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener(getInstallState()));
}

export function onInstallStateChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getInstallState() {
  return {
    // A prompt is ready to be shown.
    canPrompt: Boolean(deferredPrompt),
    // The game already runs as an installed app.
    installed: isStandalone(),
    // Apple handheld Safari (no beforeinstallprompt there).
    ios: isIosSafari(),
  };
}

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  const displayMode =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches;
  // iOS Safari sets this property on home-screen launches.
  return Boolean(displayMode || window.navigator.standalone);
}

const IOS_USER_AGENT = /(iphone|ipad|ipod)/i;

export function isIosSafari(userAgent = '', platform = '') {
  const ua = userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const plat = platform || (typeof navigator !== 'undefined' ? navigator.platform : '');
  if (IOS_USER_AGENT.test(ua)) return true;
  // iPadOS 13+ reports a desktop Mac user agent.
  if (plat === 'MacIntel' && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1) {
    return true;
  }
  return false;
}

export function initInstallPrompt() {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (event) => {
    // We trigger the native dialog ourselves from the settings button.
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
  // Chrome fires this when the user dismisses the prompt; refresh state so
  // the button falls back to the manual instructions.
  window.addEventListener('beforeinstallpromptdismissed', () => {
    deferredPrompt = null;
    notify();
  });
}

/**
 * Shows the native install dialog when a deferred prompt is available.
 * Resolves to 'accepted', 'dismissed', or 'unavailable'. A timeout guards
 * against browsers that never resolve `userChoice` (e.g. headless),
 * so the settings UI can fall back to manual instructions.
 */
export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  try {
    promptEvent.prompt();
    const choice = await Promise.race([
      promptEvent.userChoice,
      new Promise((resolve) => setTimeout(() => resolve(null), 3000)),
    ]);
    if (!choice) return 'unavailable';
    return choice?.outcome === 'accepted' ? 'accepted' : 'dismissed';
  } catch (error) {
    console.warn('Install prompt was rejected:', error);
    return 'unavailable';
  } finally {
    notify();
  }
}
