/**
 * Central localization. Every user-facing string lives in these dictionaries,
 * so RU/EN can be switched at runtime without reloading the page.
 */

const DICTIONARIES = {
  ru: {
    'nav.universe': 'Во Вселенную',
    'menu.tagline': 'Классика в глубоком космосе',
    'menu.best': 'ЛУЧШИЙ РЕЗУЛЬТАТ',
    'menu.play': 'ИГРАТЬ',
    'menu.settings': 'НАСТРОЙКИ',
    'menu.musicOn': 'МУЗЫКА: ВКЛ',
    'menu.musicOff': 'МУЗЫКА: ВЫКЛ',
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
    'settings.note': 'Настройки сохраняются на этом устройстве.',
    'settings.done': 'ГОТОВО',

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
    'nav.universe': 'Go to Universe',
    'menu.tagline': 'The classic, deep in space',
    'menu.best': 'BEST SCORE',
    'menu.play': 'PLAY',
    'menu.settings': 'SETTINGS',
    'menu.musicOn': 'MUSIC: ON',
    'menu.musicOff': 'MUSIC: OFF',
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
    'settings.note': 'Settings are saved on this device.',
    'settings.done': 'DONE',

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

export const LANGUAGES = Object.freeze(Object.keys(DICTIONARIES));
/** English is the Cosmic Games default; RU is used only via ?lang=ru, a saved
 *  preference, or the in-game language switch. */
export const DEFAULT_LANGUAGE = 'en';

let language = DEFAULT_LANGUAGE;
const listeners = new Set();

export function normalizeLanguage(value) {
  return LANGUAGES.includes(value) ? value : DEFAULT_LANGUAGE;
}

/**
 * Language requested via `?lang=…`, or null when the parameter is absent.
 * An invalid value yields the default (EN) rather than being ignored,
 * and no other URL parameters are touched.
 */
export function languageFromSearch(search = '') {
  let params = null;
  try {
    params = new URLSearchParams(search || '');
  } catch {
    return null;
  }
  if (!params.has('lang')) return null;
  const value = String(params.get('lang') || '').trim().toLowerCase();
  return LANGUAGES.includes(value) ? value : DEFAULT_LANGUAGE;
}

/**
 * Initial language, resolved before the UI is shown:
 * explicit `?lang=` wins (invalid → EN), otherwise the saved preference,
 * otherwise EN. The URL-derived value is not persisted by itself, so the
 * portal link language does not overwrite a manually chosen preference.
 */
export function resolveInitialLanguage(search = '', savedLanguage = null) {
  const fromUrl = languageFromSearch(search);
  if (fromUrl) return fromUrl;
  return LANGUAGES.includes(savedLanguage) ? savedLanguage : DEFAULT_LANGUAGE;
}

export function getLanguage() {
  return language;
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
export function applyTranslations(root = document) {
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
  // Reveal the UI only once the correct language has been applied.
  document.documentElement.classList.remove('i18n-pending');
}

export function onLanguageChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setLanguage(next, { silent = false } = {}) {
  language = normalizeLanguage(next);
  if (silent) return language;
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
