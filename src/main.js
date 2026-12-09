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
import { setLanguage } from './i18n/i18n.js';
import { initInstallPrompt } from './ui/install.js';
import { UI } from './ui/ui.js';

const settings = loadSettings();
// Apply the saved language before anything renders user-facing text.
setLanguage(settings.language);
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
const touch = new TouchControls(engine, boardCanvas, document.getElementById('hold-btn'));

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
  saveSettings(settings);
}

function startGame() {
  audio.unlock();
  audio.startMusic();
  keyboard.reset();
  mouse.reset();
  touch.reset();
  ui.showGame();
  engine.start();
  resizeAll();
  lastTime = performance.now();
}

function goMenu() {
  keyboard.reset();
  mouse.reset();
  touch.reset();
  persistProgress();
  ui.showMenu();
}

ui = new UI({
  engine,
  audio,
  settings,
  onChange: () => saveSettings(settings),
  mouseControls: mouse,
  onStart: startGame,
  onMenu: goMenu,
  onRestart: startGame,
});

ui.showMenu();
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

    if (engine.state === 'playing') {
      if (engine.highScore > settings.highScore) {
        settings.highScore = engine.highScore;
        saveSettings(settings);
      }
      if (engine.level > settings.lastLevel) {
        settings.lastLevel = engine.level;
        saveSettings(settings);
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
