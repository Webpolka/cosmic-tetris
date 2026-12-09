import { normalizeLanguage } from '../i18n/i18n.js';

const STORAGE_KEY = 'cosmic-tetris:v1';

export const DEFAULT_SETTINGS = {
  language: 'ru',
  musicEnabled: true,
  musicVolume: 0.55,
  sfxEnabled: true,
  sfxVolume: 0.65,
  highScore: 0,
  lastLevel: 1,
  bestLines: 0,
  run: null,
};

function clampVolume(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0.5;
  return Math.min(1, Math.max(0, number));
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    const settings = {
      ...DEFAULT_SETTINGS,
      ...parsed,
      musicVolume: clampVolume(parsed.musicVolume ?? DEFAULT_SETTINGS.musicVolume),
      sfxVolume: clampVolume(parsed.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume),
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

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn('Не удалось сохранить настройки:', error);
  }
}

export function formatScore(value, locale = 'ru-RU') {
  return Math.max(0, Math.floor(Number(value) || 0)).toLocaleString(locale);
}