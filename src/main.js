import './styles/main.css';
import { registerSW } from 'virtual:pwa-register';

import { AudioManager } from './audio/audio.js';
import { TetrisEngine } from './game/engine.js';
import { KeyboardInput } from './input/keyboard.js';
import { MouseControls } from './input/mouse.js';
import { TouchControls } from './input/touch.js';
import { BoardRenderer, PreviewRenderer } from './render/renderer.js';
import { SpaceBackground } from './render/background.js';
import { loadSettings, saveSettings } from './storage/storage.js';
import { getLanguage, languageFromPath, resolveInitialLanguage, setLanguage } from './i18n/i18n.js';
import { initInstallPrompt } from './ui/install.js';
import { UI } from './ui/ui.js';

const settings = loadSettings();
// Resolve the language before anything renders text: URL segment first,
// then the saved preference, then the browser language, then EN.
const initialLanguage = resolveInitialLanguage({
  pathname: window.location.pathname,
  savedLanguage: settings.language,
  browserLanguage: navigator.languages || navigator.language,
});
settings.language = initialLanguage;
setLanguage(initialLanguage);
// Capture the Chromium install prompt before the UI wires its button.
initInstallPrompt();
const audio = new AudioManager(settings);

let ui = null;

const engine = new TetrisEngine({
  highScore: settings.highScore,
  onEvent(event) {
    if (ui) ui.handleEvent(event);
    if (event.type === 'gameover') {
      settings.highScore = Math.max(settings.highScore, event.highScore);
      settings.lastLevel = Math.max(settings.lastLevel, event.level);
      settings.bestLines = Math.max(settings.bestLines, event.lines);
      settings.run = null;
      saveSettings(settings);
    }
    if (event.type === 'levelup') {
      settings.lastLevel = Math.max(settings.lastLevel, event.level);
      if (engine.state === 'playing' || engine.state === 'paused') {
        settings.run = engine.serializeRun();
      }
      saveSettings(settings);
    }
    if (event.type === 'pause' && (engine.state === 'playing' || engine.state === 'paused')) {
      settings.run = engine.serializeRun();
      saveSettings(settings);
    }
  },
});

const background = new SpaceBackground(document.getElementById('space-background'));
const boardCanvas = document.getElementById('board-canvas');
const boardFrame = document.getElementById('board-frame');
const boardRenderer = new BoardRenderer(boardCanvas, engine);
const nextRenderer = new PreviewRenderer(document.getElementById('next-canvas'));
const holdRenderer = new PreviewRenderer(document.getElementById('hold-canvas'));

const keyboard = new KeyboardInput(engine);
const mouse = new MouseControls(engine, boardCanvas);
const touch = new TouchControls(engine, boardCanvas, null);

// KeyboardInput and MouseControls attach their own global listeners in their
// constructors, so both input methods are available at the same time.

let lastNext = undefined;
let lastHold = undefined;

function drawPreviews(force = false) {
  if (force || engine.nextType !== lastNext) {
    nextRenderer.draw(engine.nextType);
    lastNext = engine.nextType;
  }
  if (force || engine.holdType !== lastHold) {
    holdRenderer.draw(engine.holdType);
    lastHold = engine.holdType;
  }
}

function resizeAll() {
  boardRenderer.resize();
  nextRenderer.resize();
  holdRenderer.resize();
  drawPreviews(true);
}

function persistProgress() {
  if (engine.highScore > settings.highScore) settings.highScore = engine.highScore;
  if (engine.level > settings.lastLevel) settings.lastLevel = engine.level;
  if (engine.state === 'playing' || engine.state === 'paused') {
    settings.run = engine.serializeRun();
  }
  saveSettings(settings);
}

function startNewGame() {
  audio.unlock();
  audio.startMusic();
  keyboard.reset();
  mouse.reset();
  touch.reset();
  settings.run = null;
  saveSettings(settings);
  ui.showGame();
  engine.start();
  settings.run = engine.serializeRun();
  saveSettings(settings);
  if (ui) ui.syncStartButton();
  resizeAll();
  lastTime = performance.now();
}

function restoreGame() {
  const snapshot = settings.run;
  if (!snapshot) return false;
  audio.unlock();
  audio.startMusic();
  keyboard.reset();
  mouse.reset();
  touch.reset();
  ui.showGame();
  // Menu Resume is an explicit request to continue playing, so a saved
  // paused snapshot (e.g. saved on page hide) restores straight into the
  // active state instead of emitting pause and reopening the pause modal.
  const restored = engine.restoreRun(snapshot, { startActive: true });
  if (!restored) {
    settings.run = null;
    saveSettings(settings);
    return startNewGame();
  }
  settings.highScore = Math.max(settings.highScore, engine.highScore);
  settings.lastLevel = Math.max(settings.lastLevel, engine.level);
  settings.bestLines = Math.max(settings.bestLines, engine.lines);
  settings.run = engine.serializeRun();
  saveSettings(settings);
  resizeAll();
  lastTime = performance.now();
  return true;
}

function startGame() {
  if (settings.run) return restoreGame();
  return startNewGame();
}

function goMenu() {
  keyboard.reset();
  mouse.reset();
  touch.reset();
  ui.clearLevelUp();
  persistProgress();
  ui.showMenu();
}

// UI onChange fires only from explicit user actions (sliders, toggles,
// language switch), so it may always write settings — including right
// after the user cleared site data and the app reloaded clean. Automatic
// progress saves elsewhere stay guarded (see storage.js).
ui = new UI({
  engine,
  audio,
  settings,
  hasSavedGame: () => Boolean(settings.run),
  onChange: () => saveSettings(settings, { force: true }),
  mouseControls: mouse,
  onStart: startGame,
  onMenu: goMenu,
  onRestart: startNewGame,
  onNewGame: startNewGame,
});

ui.showMenu();
// Back/Forward across /ru/ and /en/ entries changes the language in place.
// A URL segment always wins; without one, keep the current language.
window.addEventListener('popstate', () => {
  const fromPath = languageFromPath(window.location.pathname);
  if (fromPath && fromPath !== getLanguage()) {
    settings.language = fromPath;
    setLanguage(fromPath);
    saveSettings(settings, { force: true });
  }
});
resizeAll();

// Browsers require a user gesture before audio can start.
const unlockAudio = () => audio.unlock();
document.addEventListener('pointerdown', unlockAudio, { once: true });

const resizeObserver = new ResizeObserver(() => {
  if (ui.gameScreen.hidden) return;
  resizeAll();
});
resizeObserver.observe(boardFrame);
resizeObserver.observe(document.getElementById('next-canvas'));
resizeObserver.observe(document.getElementById('hold-canvas'));
window.addEventListener('resize', () => {
  background.resize();
  if (!ui.gameScreen.hidden) resizeAll();
});

let lastTime = performance.now();
let lastRunSave = 0;

function frame(now) {
  const dt = Math.min(Math.max(now - lastTime, 0), 100);
  lastTime = now;

  if (!document.hidden) {
    engine.update(dt);
    keyboard.update(dt);

    if (!ui.gameScreen.hidden) {
      boardRenderer.draw(now);
      drawPreviews();
      ui.syncHud();
    }

    background.draw(dt);

    if (engine.state === 'playing' || engine.state === 'paused') {
      if (engine.highScore > settings.highScore) {
        settings.highScore = engine.highScore;
      }
      if (engine.level > settings.lastLevel) {
        settings.lastLevel = engine.level;
      }
      if (engine.lines > settings.bestLines) {
        settings.bestLines = engine.lines;
      }
      if (now - lastRunSave >= 1000) {
        settings.run = engine.serializeRun();
        saveSettings(settings);
        lastRunSave = now;
      }
    }
  }

  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  lastTime = performance.now();
  if (document.hidden) {
    keyboard.reset();
    mouse.reset();
    touch.reset();
    if (engine.state === 'playing') engine.pause();
    persistProgress();
  }
});

window.addEventListener('pagehide', persistProgress);

requestAnimationFrame(frame);

// PWA: the virtual module is provided by vite-plugin-pwa. Update only when the
// player confirms, which avoids reload loops and lost games.
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    ui.showUpdateBanner(() => updateSW(true));
  },
  onOfflineReady() {
    // The game is fully cached; no intrusive message needed.
  },
});
