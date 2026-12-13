import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_LANGUAGE,
  DICTIONARIES,
  UNIVERSE_BASE,
  bindUniverseLink,
  buildUniverseUrl,
  getLanguage,
  languageFromBrowser,
  languageFromPath,
  pathForLanguage,
  resolveInitialLanguage,
  setLanguage,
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
    expect(resolveInitialLanguage()).toBe('en');
    expect(resolveInitialLanguage({ pathname: '/cosmic-tetris/' })).toBe('en');
  });

  it('reads the language from the URL segment', () => {
    expect(languageFromPath('/cosmic-tetris/ru/')).toBe('ru');
    expect(languageFromPath('/cosmic-tetris/en/')).toBe('en');
    expect(languageFromPath('/cosmic-tetris/')).toBeNull();
    expect(resolveInitialLanguage({ pathname: '/cosmic-tetris/ru/' })).toBe('ru');
  });

  it('gives the URL segment priority over saved and browser language', () => {
    expect(
      resolveInitialLanguage({ pathname: '/cosmic-tetris/ru/', savedLanguage: 'en', browserLanguage: 'en-US' }),
    ).toBe('ru');
    expect(
      resolveInitialLanguage({ pathname: '/cosmic-tetris/en/', savedLanguage: 'ru', browserLanguage: 'ru-RU' }),
    ).toBe('en');
  });

  it('uses the saved preference before the browser language', () => {
    expect(resolveInitialLanguage({ savedLanguage: 'ru', browserLanguage: 'en-US' })).toBe('ru');
    expect(resolveInitialLanguage({ savedLanguage: 'en', browserLanguage: 'ru-RU' })).toBe('en');
  });

  it('uses the browser language with fallback to English', () => {
    expect(languageFromBrowser('ru-RU')).toBe('ru');
    expect(languageFromBrowser(['de-DE', 'ru'])).toBe('ru');
    expect(languageFromBrowser('fr-FR')).toBeNull();
    expect(resolveInitialLanguage({ browserLanguage: 'de-DE' })).toBe('en');
  });

  it('replaces or appends the language segment with a trailing slash', () => {
    expect(pathForLanguage('ru', '/cosmic-tetris/en/')).toBe('/cosmic-tetris/ru/');
    expect(pathForLanguage('en', '/cosmic-tetris/ru/')).toBe('/cosmic-tetris/en/');
    expect(pathForLanguage('ru', '/cosmic-tetris/')).toBe('/cosmic-tetris/ru/');
    expect(pathForLanguage('ru', '/')).toBe('/ru/');
  });

  it('has the universe and menu install labels in both languages', () => {
    expect(t('nav.universe')).toBe('Go to Universe');
    expect(t('menu.install')).toBe('Install app');
    expect(DICTIONARIES.ru['menu.install']).toBe('Установить приложение');
  });

  it('builds the Universe return URL from the actual current language', () => {
    setLanguage('en');
    expect(buildUniverseUrl()).toBe('https://webpolka.github.io/cosmic-games/en/');
    setLanguage('ru');
    expect(buildUniverseUrl()).toBe('https://webpolka.github.io/cosmic-games/ru/');
    // A stale segment or an old ?lang= in the static base is replaced,
    // never kept, and no query string is ever generated.
    expect(buildUniverseUrl('https://webpolka.github.io/cosmic-games/en/?lang=en')).toBe(
      'https://webpolka.github.io/cosmic-games/ru/',
    );
    expect(buildUniverseUrl('https://webpolka.github.io/cosmic-games/?lang=ru')).toBe(
      'https://webpolka.github.io/cosmic-games/ru/',
    );
    setLanguage('en');
    expect(buildUniverseUrl('https://webpolka.github.io/cosmic-games/ru/')).toBe(
      'https://webpolka.github.io/cosmic-games/en/',
    );
    expect(buildUniverseUrl()).not.toContain('?lang=');
    expect(buildUniverseUrl(UNIVERSE_BASE)).toBe('https://webpolka.github.io/cosmic-games/en/');
  });

  it('keeps the Universe link on the current language through switches and clicks', () => {
    const listeners = new Map();
    const link = {
      dataset: {},
      attrs: new Map([['href', 'https://webpolka.github.io/cosmic-games/']]),
      getAttribute(name) {
        return this.attrs.get(name) || null;
      },
      setAttribute(name, value) {
        this.attrs.set(name, value);
      },
      addEventListener(name, fn) {
        listeners.set(name, fn);
      },
    };
    // Direct /ru/ entry: language from the path segment wins, whatever
    // the saved preference or browser language said before.
    setLanguage(resolveInitialLanguage({ pathname: '/cosmic-tetris/ru/', savedLanguage: 'en', browserLanguage: 'en-US' }));
    expect(getLanguage()).toBe('ru');
    expect(localStorage.getItem('cosmic-universe-lang')).toBeNull();
    bindUniverseLink(link);
    expect(link.attrs.get('href')).toBe('https://webpolka.github.io/cosmic-games/ru/');
    expect(localStorage.getItem('cosmic-universe-lang')).toBe('ru');
    // Switching language inside the game updates the return URL at once.
    setLanguage('en');
    expect(link.attrs.get('href')).toBe('https://webpolka.github.io/cosmic-games/en/');
    expect(localStorage.getItem('cosmic-universe-lang')).toBe('en');
    // The click handler rebuilds again, so Back/Forward or any missed
    // update can never send the player to the wrong language version.
    setLanguage('ru');
    listeners.get('click')();
    expect(link.attrs.get('href')).toBe('https://webpolka.github.io/cosmic-games/ru/');
    // Direct /en/ entry returns to the English Universe.
    setLanguage(resolveInitialLanguage({ pathname: '/cosmic-tetris/en/', savedLanguage: 'ru', browserLanguage: 'ru-RU' }));
    expect(getLanguage()).toBe('en');
    listeners.get('click')();
    expect(link.attrs.get('href')).toBe('https://webpolka.github.io/cosmic-games/en/');
    expect(localStorage.getItem('cosmic-universe-lang')).toBe('en');
    setLanguage('en');
  });

  it('has the new game confirmation strings in both languages', () => {
    expect(DICTIONARIES.en['game.newGame']).toBe('NEW GAME');
    expect(DICTIONARIES.ru['game.newGame']).toBe('НОВАЯ ИГРА');
    expect(DICTIONARIES.en['game.newGameConfirmTitle']).toBeTruthy();
    expect(DICTIONARIES.ru['game.newGameConfirmTitle']).toBeTruthy();
    expect(DICTIONARIES.en['game.newGameConfirm']).toContain('lost');
    expect(DICTIONARIES.ru['game.newGameConfirm']).toContain('потеряна');
    expect(DICTIONARIES.en['game.newGameCancel']).toBe('CANCEL');
    expect(DICTIONARIES.ru['game.newGameCancel']).toBe('ОТМЕНА');
  });

  it('has the install modal strings in both languages', () => {
    expect(DICTIONARIES.en['install.title']).toBe('Install Cosmic Tetris');
    expect(DICTIONARIES.ru['install.title']).toBe('Установить Cosmic Tetris');
    expect(DICTIONARIES.en['install.installedMessage']).toContain('installed');
    expect(DICTIONARIES.ru['install.installedMessage']).toContain('установлено');
    expect(DICTIONARIES.en['install.desktopStep2']).toContain('Install page as app');
    for (const key of Object.keys(DICTIONARIES.en).filter((k) => k.startsWith('install.'))) {
      expect(DICTIONARIES.ru[key], key).toBeTruthy();
    }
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
