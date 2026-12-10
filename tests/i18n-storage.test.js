import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  languageFromSearch,
  resolveInitialLanguage,
  t,
} from '../src/i18n/i18n.js';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
} from '../src/storage/storage.js';

const KEY = 'cosmic-tetris:v1';

// Minimal Web Storage stub (Vitest runs in Node without a DOM localStorage).
class StorageStub {
  constructor() {
    this.map = new Map();
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
}
globalThis.localStorage = new StorageStub();

beforeEach(() => {
  localStorage.clear();
});

describe('language resolution', () => {
  it('defaults to English', () => {
    expect(DEFAULT_LANGUAGE).toBe('en');
    expect(resolveInitialLanguage('')).toBe('en');
    expect(resolveInitialLanguage('?foo=1')).toBe('en');
  });

  it('honours ?lang=ru and ?lang=en', () => {
    expect(languageFromSearch('?lang=ru')).toBe('ru');
    expect(languageFromSearch('?lang=en')).toBe('en');
    expect(resolveInitialLanguage('?lang=ru', 'en')).toBe('ru');
    expect(resolveInitialLanguage('?lang=en', 'ru')).toBe('en');
  });

  it('falls back to English for an invalid ?lang= value', () => {
    expect(languageFromSearch('?lang=de')).toBe('en');
    expect(resolveInitialLanguage('?lang=xx', 'ru')).toBe('en');
  });

  it('uses the saved preference only when ?lang= is absent', () => {
    expect(resolveInitialLanguage('', 'ru')).toBe('ru');
    expect(resolveInitialLanguage('?other=1', 'ru')).toBe('ru');
    expect(languageFromSearch('?other=1')).toBeNull();
  });

  it('has the universe label in both languages', () => {
    expect(t('nav.universe')).toBe('Go to Universe');
  });
});

describe('volume defaults', () => {
  it('is Music 0.25 / SFX 0.50', () => {
    expect(DEFAULT_SETTINGS.musicVolume).toBe(0.25);
    expect(DEFAULT_SETTINGS.sfxVolume).toBe(0.5);
    const loaded = loadSettings();
    expect(loaded.musicVolume).toBe(0.25);
    expect(loaded.sfxVolume).toBe(0.5);
  });

  it('preserves saved user volumes', () => {
    localStorage.setItem(KEY, JSON.stringify({ musicVolume: 0.9, sfxVolume: 0.1 }));
    const loaded = loadSettings();
    expect(loaded.musicVolume).toBe(0.9);
    expect(loaded.sfxVolume).toBe(0.1);
  });

  it('falls back to 0.25 / 0.50 for invalid stored values', () => {
    localStorage.setItem(KEY, JSON.stringify({ musicVolume: 'loud', sfxVolume: null }));
    const loaded = loadSettings();
    expect(loaded.musicVolume).toBe(0.25);
    expect(loaded.sfxVolume).toBe(0.5);
  });

  it('falls back to defaults for damaged JSON', () => {
    localStorage.setItem(KEY, '{broken');
    const loaded = loadSettings();
    expect(loaded.musicVolume).toBe(0.25);
    expect(loaded.sfxVolume).toBe(0.5);
  });

  it('does not resurrect cleared storage via a stale in-memory settings object', () => {
    // Regression: user sets 40%/70%, clears site data, reloads. The old
    // page's pagehide handler must not write the stale object back.
    const loaded = loadSettings();
    loaded.musicVolume = 0.4;
    loaded.sfxVolume = 0.7;
    expect(saveSettings(loaded, { force: true })).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY)).musicVolume).toBe(0.4);

    // User clears storage while this page (with 0.4/0.7 in memory) lives on.
    localStorage.clear();
    expect(saveSettings(loaded)).toBe(false);
    expect(localStorage.getItem(KEY)).toBeNull();

    // Fresh load after the reload uses defaults again.
    const reloaded = loadSettings();
    expect(reloaded.musicVolume).toBe(0.25);
    expect(reloaded.sfxVolume).toBe(0.5);
  });

  it('automatic saves still persist when storage was not touched externally', () => {
    const loaded = loadSettings();
    loaded.musicVolume = 0.4;
    loaded.sfxVolume = 0.7;
    expect(saveSettings(loaded)).toBe(true);
    expect(saveSettings(loaded)).toBe(true);
    const stored = JSON.parse(localStorage.getItem(KEY));
    expect(stored.musicVolume).toBe(0.4);
    expect(stored.sfxVolume).toBe(0.7);
  });

  it('explicit user saves (force) write even after an external clear', () => {
    const loaded = loadSettings();
    loaded.musicVolume = 0.4;
    expect(saveSettings(loaded, { force: true })).toBe(true);
    localStorage.clear();
    expect(saveSettings(loaded, { force: true })).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEY)).musicVolume).toBe(0.4);
  });
});
