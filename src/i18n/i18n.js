/**
 * Central localization. Every user-facing string lives in these dictionaries,
 * so RU/EN can be switched at runtime without reloading the page.
 */

export const DICTIONARIES = {
  ru: {
    'seo.title': 'Cosmic Tetris — космический тетрис',
    'seo.description':
      'Cosmic Tetris — бесплатный космический тетрис в браузере: классическая механика, SRS-вращение, HOLD и NEXT, уровни и рекорд, атмосферная музыка. Играйте на компьютере и телефоне, offline после установки.',
    'nav.universe': 'Во Вселенную',
    'menu.tagline': 'Классика в глубоком космосе',
    'menu.best': 'ЛУЧШИЙ РЕЗУЛЬТАТ',
    'menu.play': 'ИГРАТЬ',
    'game.newGame': 'НОВАЯ ИГРА',
    'game.newGameConfirmTitle': 'НОВАЯ ИГРА?',
    'game.newGameConfirm': 'Начать новую игру? Текущая партия будет потеряна.',
    'game.newGameCancel': 'ОТМЕНА',
    'menu.resume': 'ПРОДОЛЖИТЬ',
    'menu.settings': 'НАСТРОЙКИ',
    'menu.musicOn': 'МУЗЫКА: ВКЛ',
    'menu.musicOff': 'МУЗЫКА: ВЫКЛ',
    'menu.install': 'Установить приложение',
    'menu.hint': '← → движение · ↑ вращение · Пробел — сброс · C — HOLD · P — пауза',

    'hud.score': 'СЧЁТ',
    'hud.highscore': 'РЕКОРД',
    'hud.level': 'УРОВЕНЬ',
    'hud.lines': 'ЛИНИИ',
    'level.progress': 'До следующего уровня',

    'hints.move': 'движение',
    'hints.softDrop': 'мягкое падение',
    'hints.rotate': 'вращение',
    'hints.hardDrop': 'хард-дроп',
    'hints.pause': 'пауза',

    'aria.pause': 'Пауза',
    'aria.settings': 'Настройки',
    'aria.fullscreen': 'Полноэкранный режим',
    'aria.controlMode': 'Режим управления',
    'aria.hold': 'Удерживаемая фигура',
    'aria.next': 'Следующая фигура',
    'aria.board': 'Игровое поле',
    'aria.touch': 'Сенсорное управление',
    'aria.holdButton': 'Удержать фигуру',
    'aria.language': 'Язык интерфейса',

    'touch.hold': 'УДЕРЖАТЬ',
    'mouse.click': 'Клик — Поворот.',
    'mouse.move': 'Потянуть влево / вправо — Перемещение.',
    'mouse.hold': 'Потянуть вверх — Удержать.',
    'mouse.softDrop': 'Потянуть вниз — Ускоренное падение.',
    'mouse.hardDrop': 'Быстрый свайп вниз — Мгновенное падение.',
    'touch.rotate': 'ПОВОРОТ',
    'touch.drop': 'СБРОС',

    'settings.title': 'НАСТРОЙКИ',
    'settings.music': 'Музыка',
    'settings.musicVolume': 'Громкость музыки',
    'settings.sfx': 'Звуковые эффекты',
    'settings.sfxVolume': 'Громкость эффектов',
    'settings.fullscreen': 'Полноэкранный режим',
    'settings.controlMode': 'Режим управления',
    'settings.controlMouse': 'Мышь',
    'settings.controlKeyboard': 'Клавиатура',
    'settings.mouseInstructions': 'Управление мышью',
    'settings.language': 'Язык',
    'settings.install': 'Установить приложение',
    'settings.installInstalled': 'Приложение установлено',
    'settings.installIosTitle': 'Как установить на iPhone или iPad',
    'settings.installStep1': 'Нажмите «Поделиться» в Safari',
    'settings.installStep2': 'Выберите «На экран Домой»',
    'settings.installStep3': 'Нажмите «Добавить»',
    'settings.installManual': 'Откройте меню браузера и выберите «Установить приложение»',
    'install.title': 'Установить Cosmic Tetris',
    'install.close': 'ЗАКРЫТЬ',
    'install.manualMessage': 'Автоматическая установка сейчас недоступна в этом браузере. Установить приложение можно вручную через меню браузера.',
    'install.desktopStep1': 'Откройте меню браузера (⋮ или ≡)',
    'install.desktopStep2': 'Выберите «Установить Cosmic Tetris» или «Установить страницу как приложение»',
    'install.desktopStep3': 'Если этого пункта нет, установка может быть недоступна в текущем браузере или окружении',
    'install.dismissedMessage': 'Установка отменена. Вы можете установить приложение позже — кнопка останется на этом экране.',
    'install.installedMessage': 'Приложение установлено. Теперь Cosmic Tetris можно открыть с домашнего экрана или из меню приложений.',
    'settings.note': 'Настройки сохраняются на этом устройстве.',
    'settings.done': 'ГОТОВО',
    'settings.back': 'Назад',

    'switch.on': 'ВКЛ',
    'switch.off': 'ВЫКЛ',

    'pause.title': 'ПАУЗА',
    'pause.note': 'Галактика ждёт.',
    'pause.resume': 'ПРОДОЛЖИТЬ',
    'pause.menu': 'В ГЛАВНОЕ МЕНЮ',

    'gameover.title': 'ИГРА ОКОНЧЕНА',
    'result.score': 'СЧЁТ',
    'result.highscore': 'РЕКОРД',
    'result.lines': 'ЛИНИИ',
    'result.level': 'УРОВЕНЬ',
    'result.record': 'НОВЫЙ РЕКОРД!',
    'gameover.again': 'ИГРАТЬ СНОВА',
    'gameover.menu': 'В ГЛАВНОЕ МЕНЮ',

    'update.text': 'Доступна новая версия Cosmic Tetris.',
    'update.button': 'ОБНОВИТЬ',

    'fullscreen.session.title': 'ПОЛНОЭКРАННЫЙ РЕЖИМ',
    'fullscreen.session.message': 'Играть в полноэкранном режиме удобнее — больше игровое поле и ничего лишнего вокруг.',
    'fullscreen.session.ok': 'ОК',

    'toast.level': 'УРОВЕНЬ {level}',
    'levelup.title': 'НОВЫЙ УРОВЕНЬ!',
    'levelup.number': 'УРОВЕНЬ {level}',
    'combo': '×{n} КОМБО',

    'clear.single': 'ЛИНИЯ',
    'clear.double': 'ДВОЙНАЯ',
    'clear.triple': 'ТРОЙНАЯ',
    'clear.tetris': 'ТЕТРИС',
    'clear.tspin': 'T-SPIN',
    'clear.tspinMini': 'T-SPIN MINI',
    'clear.perfect': 'ИДЕАЛЬНО',
    'clear.b2b': 'B2B',
  },
  en: {
    'seo.title': 'Cosmic Tetris — Cosmic Block Puzzle',
    'seo.description':
      'Cosmic Tetris is a free cosmic falling-block puzzle in your browser: classic mechanics, SRS rotation, HOLD and NEXT, levels, high score and atmospheric music. Play on desktop and mobile, offline after install.',
    'nav.universe': 'Go to Universe',
    'menu.tagline': 'The classic, deep in space',
    'menu.best': 'BEST SCORE',
    'menu.play': 'PLAY',
    'game.newGame': 'NEW GAME',
    'game.newGameConfirmTitle': 'NEW GAME?',
    'game.newGameConfirm': 'Start a new game? Your current game will be lost.',
    'game.newGameCancel': 'CANCEL',
    'menu.resume': 'RESUME',
    'menu.settings': 'SETTINGS',
    'menu.musicOn': 'MUSIC: ON',
    'menu.musicOff': 'MUSIC: OFF',
    'menu.install': 'Install app',
    'menu.hint': '← → Move · ↑ Rotate · Space Hard Drop · C HOLD · P Pause',

    'hud.score': 'SCORE',
    'hud.highscore': 'BEST',
    'hud.level': 'LEVEL',
    'hud.lines': 'LINES',
    'level.progress': 'Until the next level',

    'hints.move': 'Move',
    'hints.softDrop': 'Soft Drop',
    'hints.rotate': 'Rotate',
    'hints.hardDrop': 'Hard Drop',
    'hints.pause': 'Pause',

    'aria.pause': 'Pause',
    'aria.settings': 'Settings',
    'aria.fullscreen': 'Fullscreen',
    'aria.controlMode': 'Control mode',
    'aria.hold': 'Held piece',
    'aria.next': 'Next piece',
    'aria.board': 'Game board',
    'aria.touch': 'Touch controls',
    'aria.holdButton': 'Hold piece',
    'aria.language': 'Interface language',

    'touch.hold': 'HOLD',
    'mouse.click': 'Click — Rotate.',
    'mouse.move': 'Drag Left / Right — Move.',
    'mouse.hold': 'Drag Up — Hold.',
    'mouse.softDrop': 'Drag Down — Soft Drop.',
    'mouse.hardDrop': 'Fast Swipe Down — Hard Drop.',
    'touch.rotate': 'ROTATE',
    'touch.drop': 'DROP',

    'settings.title': 'SETTINGS',
    'settings.music': 'Music',
    'settings.musicVolume': 'Music volume',
    'settings.sfx': 'Sound effects',
    'settings.sfxVolume': 'Effect volume',
    'settings.fullscreen': 'Fullscreen',
    'settings.controlMode': 'Control mode',
    'settings.controlMouse': 'Mouse',
    'settings.controlKeyboard': 'Keyboard',
    'settings.mouseInstructions': 'Mouse controls',
    'settings.language': 'Language',
    'settings.install': 'Install app',
    'settings.installInstalled': 'App installed',
    'settings.installIosTitle': 'How to install on iPhone or iPad',
    'settings.installStep1': 'Tap Share in Safari',
    'settings.installStep2': 'Choose “Add to Home Screen”',
    'settings.installStep3': 'Tap “Add”',
    'settings.installManual': 'Open the browser menu and choose “Install app”',
    'install.title': 'Install Cosmic Tetris',
    'install.close': 'CLOSE',
    'install.manualMessage': 'Automatic installation is not available in this browser right now. You can install the app manually from the browser menu.',
    'install.desktopStep1': 'Open the browser menu (⋮ or ≡)',
    'install.desktopStep2': 'Choose “Install Cosmic Tetris” or “Install page as app”',
    'install.desktopStep3': 'If this option is missing, installation may be unavailable in the current browser or environment',
    'install.dismissedMessage': 'Installation was cancelled. You can install the app later — the button will stay on this screen.',
    'install.installedMessage': 'The app is installed. You can now open Cosmic Tetris from your home screen or app menu.',
    'settings.note': 'Settings are saved on this device.',
    'settings.done': 'DONE',
    'settings.back': 'Back',

    'switch.on': 'ON',
    'switch.off': 'OFF',

    'pause.title': 'PAUSED',
    'pause.note': 'The galaxy waits.',
    'pause.resume': 'RESUME',
    'pause.menu': 'MAIN MENU',

    'gameover.title': 'GAME OVER',
    'result.score': 'SCORE',
    'result.highscore': 'BEST',
    'result.lines': 'LINES',
    'result.level': 'LEVEL',
    'result.record': 'NEW RECORD!',
    'gameover.again': 'PLAY AGAIN',
    'gameover.menu': 'MAIN MENU',

    'update.text': 'A new version of Cosmic Tetris is available.',
    'update.button': 'UPDATE',

    'fullscreen.session.title': 'FULLSCREEN MODE',
    'fullscreen.session.message': 'Playing in fullscreen mode is more comfortable — a larger playfield and nothing around it.',
    'fullscreen.session.ok': 'OK',

    'toast.level': 'LEVEL {level}',
    'levelup.title': 'NEW LEVEL!',
    'levelup.number': 'LEVEL {level}',
    'combo': '×{n} COMBO',

    'clear.single': 'SINGLE',
    'clear.double': 'DOUBLE',
    'clear.triple': 'TRIPLE',
    'clear.tetris': 'TETRIS',
    'clear.tspin': 'T-SPIN',
    'clear.tspinMini': 'T-SPIN MINI',
    'clear.perfect': 'PERFECT CLEAR',
    'clear.b2b': 'B2B',
  },
};

const LOCALES = { ru: 'ru-RU', en: 'en-US' };

// Cosmic Universe lives under its own GitHub Pages project path. The
// return link always carries the language segment active right now
// (`/cosmic-games/ru/` or `/cosmic-games/en/`), never `?lang=`.
export const UNIVERSE_BASE = 'https://webpolka.github.io/cosmic-games/';
const UNIVERSE_LANG_STORAGE_KEY = 'cosmic-universe-lang';

export const LANGUAGES = Object.freeze(Object.keys(DICTIONARIES));
/** English is the Cosmic Games default. The initial language comes from
 *  the /ru/ or /en/ URL segment, then the saved preference, then the
 *  browser language, then English. ?lang= is no longer used. */
export const DEFAULT_LANGUAGE = 'en';

let language = DEFAULT_LANGUAGE;
const listeners = new Set();

export function normalizeLanguage(value) {
  return LANGUAGES.includes(value) ? value : DEFAULT_LANGUAGE;
}

/** Language from a `/ru/` or `/en/` path segment, or null when absent. */
export function languageFromPath(pathname = '') {
  const segments = String(pathname || '').split('/').filter(Boolean);
  for (const segment of segments) {
    const value = segment.trim().toLowerCase();
    if (LANGUAGES.includes(value)) return value;
  }
  return null;
}

/** First supported language from a browser language value or list. */
export function languageFromBrowser(value) {
  const candidates = Array.isArray(value) ? value : [value];
  for (const candidate of candidates) {
    const tag = String(candidate || '').trim().toLowerCase();
    if (!tag) continue;
    const primary = tag.split('-')[0];
    if (LANGUAGES.includes(primary)) return primary;
  }
  return null;
}

/**
 * Initial language, resolved before the UI is shown:
 * URL segment wins, then the saved preference, then the browser
 * language, then English (the Cosmic Games default).
 */
export function resolveInitialLanguage(input = {}) {
  const options = typeof input === 'string' ? { pathname: input } : input || {};
  const fromPath = languageFromPath(options.pathname || '');
  if (fromPath) return fromPath;
  if (LANGUAGES.includes(options.savedLanguage)) return options.savedLanguage;
  const fromBrowser = languageFromBrowser(options.browserLanguage);
  if (fromBrowser) return fromBrowser;
  return DEFAULT_LANGUAGE;
}

/**
 * Path for a language: replaces the /ru/ or /en/ segment when present,
 * otherwise appends it after any base path (e.g. /cosmic-tetris/).
 * The trailing slash is always kept.
 */
export function pathForLanguage(next, pathname = '') {
  const language = normalizeLanguage(next);
  const parts = String(pathname || '/').split('/').filter(Boolean);
  const index = parts.findIndex((part) => LANGUAGES.includes(part.trim().toLowerCase()));
  if (index >= 0) parts[index] = language;
  else parts.push(language);
  return `/${parts.join('/')}/`;
}

export function getLanguage() {
  return language;
}

/**
 * Cosmic Universe URL for the language active at the moment of the call,
 * as a path segment (`/cosmic-games/ru/` or `/cosmic-games/en/`). Any
 * `lang` query parameter from an old link is dropped, never generated;
 * a language segment already present in `base` is replaced. The base
 * path comes from `base` (the link's static href), so GitHub Pages
 * project hosting and local roots both keep working.
 */
export function buildUniverseUrl(base = UNIVERSE_BASE) {
  const lang = LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE;
  try {
    const origin =
      typeof window !== 'undefined' && window.location ? window.location.href : undefined;
    const url = new URL(base, origin);
    url.searchParams.delete('lang');
    url.hash = '';
    const segments = url.pathname.split('/').filter(Boolean);
    const index = segments.findIndex((part) => LANGUAGES.includes(part.trim().toLowerCase()));
    if (index >= 0) segments[index] = lang;
    else segments.push(lang);
    url.pathname = `/${segments.join('/')}/`;
    return url.href;
  } catch {
    const clean = String(base || UNIVERSE_BASE).split(/[?#]/)[0];
    const parts = clean.split('/').filter(Boolean);
    const index = parts.findIndex((part) => LANGUAGES.includes(part.trim().toLowerCase()));
    if (index >= 0) parts[index] = lang;
    else parts.push(lang);
    return `/${parts.join('/')}/`;
  }
}

/**
 * Bind a "Back to Universe" link: rebuild its href from the actual
 * current UI language at bind time, on every language change, and
 * again in the click handler, so an in-place language switch (or a
 * Back/Forward navigation) is always reflected. Navigation stays the
 * link's plain default — no preventDefault, no window.open. Binding
 * also records the current language under the shared
 * `cosmic-universe-lang` key (the same key Cosmic Universe reads), so
 * the segment-less root copy and any stored-language fallback in the
 * Universe agree with the language the player is actually using.
 */
export function bindUniverseLink(el, base) {
  if (!el || el.dataset.universeBound) return;
  el.dataset.universeBound = 'true';
  const staticBase = base || el.getAttribute('href') || UNIVERSE_BASE;
  const refresh = () => {
    const lang = LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE;
    try {
      localStorage.setItem(UNIVERSE_LANG_STORAGE_KEY, lang);
    } catch {
      /* storage may be unavailable (private mode) */
    }
    el.setAttribute('href', buildUniverseUrl(staticBase));
  };
  refresh();
  onLanguageChange(refresh);
  el.addEventListener('click', refresh);
}

export function getLocale() {
  return LOCALES[language] || LOCALES[DEFAULT_LANGUAGE];
}

export function t(key, vars = null) {
  const dictionary = DICTIONARIES[language] || DICTIONARIES[DEFAULT_LANGUAGE];
  let text = dictionary[key] ?? DICTIONARIES[DEFAULT_LANGUAGE][key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}

/** Fills every element tagged with data-i18n / data-i18n-aria / data-i18n-title. */
export function applyTranslations(root) {
  // No DOM (unit tests in Node): nothing to repaint, but setLanguage
  // must still notify listeners so bindings like the Universe link
  // stay in sync.
  if (typeof document === 'undefined') return;
  root = root || document;
  root.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((element) => {
    element.setAttribute('aria-label', t(element.dataset.i18nAria));
  });
  root.querySelectorAll('[data-i18n-title]').forEach((element) => {
    element.setAttribute('title', t(element.dataset.i18nTitle));
  });
  document.documentElement.lang = language;
  if (typeof document !== 'undefined') document.title = t('seo.title');
  // Reveal the UI only once the correct language has been applied.
  document.documentElement.classList.remove('i18n-pending');
}

export function onLanguageChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLanguage(next, { silent = false, push = false } = {}) {
  const target = normalizeLanguage(next);
  const changed = target !== language;
  language = target;
  if (silent) return language;
  if (push && changed && typeof window !== 'undefined' && window.history?.pushState) {
    const url = pathForLanguage(language, window.location.pathname);
    if (url !== window.location.pathname) window.history.pushState(null, '', url);
  }
  applyTranslations();
  listeners.forEach((listener) => listener(language));
  return language;
}

/** Locale-aware line-clear / T-spin toast label built from event parts. */
export function clearLabelText({ lines = 0, tspin = null, perfect = false, b2b = false } = {}) {
  const names = ['', 'clear.single', 'clear.double', 'clear.triple', 'clear.tetris'];
  const parts = [];
  const baseName = names[lines] ? t(names[lines]) : '';
  if (tspin === 'full') {
    parts.push(baseName ? `${t('clear.tspin')} ${baseName}` : t('clear.tspin'));
  } else if (tspin === 'mini') {
    parts.push(baseName ? `${t('clear.tspinMini')} ${baseName}` : t('clear.tspinMini'));
  } else if (baseName) {
    parts.push(baseName);
  }
  if (perfect) parts.push(t('clear.perfect'));
  if (b2b && (tspin || lines === 4)) parts.push(t('clear.b2b'));
  return parts.join(' · ');
}
