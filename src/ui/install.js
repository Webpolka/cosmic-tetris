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
// Set on `appinstalled` or an accepted prompt: the app is installed even
// while this browser window is still open (display-mode may still say
// 'browser' until the installed window is launched).
let installedApp = false;
const listeners = new Set();

function notify() {
  listeners.forEach((listener) => listener(getInstallState()));
}

export function onInstallStateChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getInstallState() {
  const installed = installedApp || isStandalone();
  return {
    // A prompt is ready to be shown.
    canPrompt: Boolean(deferredPrompt),
    // The game already runs as an installed app (standalone launch,
    // iOS home-screen flag, or a completed installation in this window).
    installed,
    // Single source of truth for every install affordance: installed apps
    // hide the whole install block, browsers show it as before.
    canShowInstall: !installed,
    // Apple handheld Safari (no beforeinstallprompt there).
    ios: isIosSafari(),
  };
}

export function canShowInstall() {
  return !installedApp && !isStandalone();
}

export function isStandalone() {
  if (typeof window === 'undefined') return false;
  // The `fullscreen` display-mode is deliberately not checked: it would
  // confuse an installed app with a browser window in fullscreen.
  const displayMode =
    window.matchMedia?.('(display-mode: standalone)').matches ||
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

const DISPLAY_MODES = ['standalone', 'minimal-ui'];

function watchDisplayMode() {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  for (const mode of DISPLAY_MODES) {
    const query = window.matchMedia(`(display-mode: ${mode})`);
    const onChange = () => notify();
    if (query.addEventListener) query.addEventListener('change', onChange);
    else if (query.addListener) query.addListener(onChange);
  }
}

export function initInstallPrompt() {
  if (typeof window === 'undefined') return;
  // Adopt a prompt stashed by the early inline script in index.html, in
  // case the browser fired the event before this module loaded.
  if (window.__cosmicInstallPrompt) {
    deferredPrompt = window.__cosmicInstallPrompt;
    window.__cosmicInstallPrompt = null;
  }
  watchDisplayMode();
  window.addEventListener('beforeinstallprompt', (event) => {
    // We trigger the native dialog ourselves from the settings button.
    event.preventDefault();
    deferredPrompt = event;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installedApp = true;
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
 * Resolves to 'accepted', 'dismissed', or 'unavailable'.
 *
 * The deferred prompt is consumed by prompt(), so it cannot be reused;
 * after a dismissal the only way back to the native dialog is a fresh
 * `beforeinstallprompt` from the browser. There is deliberately no
 * timeout here: if the user takes longer than an arbitrary limit to
 * answer the system dialog, treating the result as 'unavailable' would
 * be a lie, and the click must always produce a real reaction.
 */
export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable';
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice?.outcome === 'accepted') {
      installedApp = true;
      return 'accepted';
    }
    return 'dismissed';
  } catch (error) {
    console.warn('Install prompt was rejected:', error);
    return 'unavailable';
  } finally {
    notify();
  }
}
