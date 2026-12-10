import { normalizeLanguage } from '../i18n/i18n.js';

const STORAGE_KEY = 'cosmic-tetris:v1';

export const DEFAULT_SETTINGS = {
  language: 'en',
  musicEnabled: true,
  // Cosmic Games volume standard, applied only when no saved value exists
  // (first launch, missing keys, or a damaged/invalid stored value).
  musicVolume: 0.25,
  sfxEnabled: true,
  sfxVolume: 0.5,
  highScore: 0,
  lastLevel: 1,
  bestLines: 0,
  run: null,
};

function clampVolume(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(1, Math.max(0, number));
}

// Raw JSON of `cosmic-tetris:v1` as last read by loadSettings() or written
// by saveSettings(). Automatic (progress) saves compare the current stored
// value against it: if the user cleared site data or another tab rewrote
// the entry, the stale in-memory settings object must not resurrect it
// (e.g. `pagehide` firing during the reload that follows a manual clear).
// Explicit user-driven saves (sliders/toggles/language) pass { force: true }.
let lastKnownRaw;

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    lastKnownRaw = raw;
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const settings = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      musicVolume: clampVolume(parsed.musicVolume ?? DEFAULT_SETTINGS.musicVolume, DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clampVolume(parsed.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
      language: normalizeLanguage(parsed.language),
      highScore: Number(parsed.highScore) || 0,
      lastLevel: Math.max(1, Number(parsed.lastLevel) || 1),
      bestLines: Math.max(0, Number(parsed.bestLines) || 0),
      run: parsed.run && typeof parsed.run === 'object' ? parsed.run : null,
    };
    return settings;
  } catch (error) {
    console.warn('Не удалось прочитать сохранения:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings, { force = false } = {}) {
  try {
    if (!force && lastKnownRaw !== undefined) {
      const currentRaw = localStorage.getItem(STORAGE_KEY);
      if (currentRaw !== lastKnownRaw) {
        console.warn('Сохранения были изменены извне (очистка данных или другая вкладка) — устаревшие настройки не перезаписываются.');
        return false;
      }
    }
    const serialized = JSON.stringify(settings);
    localStorage.setItem(STORAGE_KEY, serialized);
    lastKnownRaw = serialized;
    return true;
  } catch (error) {
    console.warn('Не удалось сохранить настройки:', error);
    return false;
  }
}

export function formatScore(value, locale = 'ru-RU') {
  return Math.max(0, Math.floor(Number(value) || 0)).toLocaleString(locale);
}