import { formatScore } from '../storage/storage.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor({ engine, audio, settings, onChange, onStart, onMenu, onRestart }) {
    this.engine = engine;
    this.audio = audio;
    this.settings = settings;
    this.onChange = onChange;
    this.onStart = onStart;
    this.onMenu = onMenu;
    this.onRestart = onRestart;

    this.menuScreen = $('menu-screen');
    this.gameScreen = $('game-screen');
    this.pauseOverlay = $('pause-overlay');
    this.settingsOverlay = $('settings-overlay');
    this.gameoverOverlay = $('gameover-overlay');
    this.updateBanner = $('update-banner');
    this.toastLayer = $('toast-layer');
    this.comboBadge = $('combo-badge');
    this.updateCallback = null;

    this.hud = {
      score: $('hud-score'),
      highscore: $('hud-highscore'),
      level: $('hud-level'),
      lines: $('hud-lines'),
      levelText: $('level-text'),
      progress: $('level-progress'),
    };
    this.lastHud = {};
    this.toasts = [];
    this.bind();
    this.applySettingsToInputs();
  }

  bind() {
    $('btn-start').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('ui');
      this.closeOverlays();
      this.onStart();
    });

    $('btn-settings').addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('ui');
      this.openOverlay('settings');
    });

    $('btn-settings-close').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.closeOverlay(this.settingsOverlay);
    });

    $('btn-menu-music').addEventListener('click', () => {
      this.audio.unlock();
      const enabled = this.audio.toggleMusic();
      this.settings.musicEnabled = enabled;
      this.audio.applySettings(this.settings);
      this.updateMusicButtons();
      this.onChange();
      this.audio.playSfx('ui');
    });

    $('btn-pause').addEventListener('click', () => {
      this.audio.unlock();
      this.engine.togglePause();
    });

    $('btn-resume').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.engine.resume();
    });

    $('btn-pause-menu').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.engine.stop();
      this.closeOverlays();
      this.onMenu();
    });

    $('btn-restart').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.closeOverlays();
      this.onRestart();
    });

    $('btn-gameover-menu').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.engine.stop();
      this.closeOverlays();
      this.onMenu();
    });

    $('setting-music-toggle').addEventListener('click', () => {
      this.audio.unlock();
      const enabled = this.audio.toggleMusic();
      this.settings.musicEnabled = enabled;
      this.audio.applySettings(this.settings);
      this.updateMusicButtons();
      this.onChange();
      this.audio.playSfx('ui');
    });

    $('setting-sfx-toggle').addEventListener('click', () => {
      this.audio.unlock();
      this.settings.sfxEnabled = !this.settings.sfxEnabled;
      this.audio.applySettings(this.settings);
      this.updateSwitch($('setting-sfx-toggle'), this.settings.sfxEnabled);
      this.onChange();
      this.audio.playSfx('ui');
    });

    $('setting-music-volume').addEventListener('input', (event) => {
      this.settings.musicVolume = Number(event.target.value);
      this.audio.applySettings(this.settings);
      this.onChange();
    });

    $('setting-sfx-volume').addEventListener('input', (event) => {
      this.settings.sfxVolume = Number(event.target.value);
      this.audio.applySettings(this.settings);
      this.onChange();
      this.audio.playSfx('softdrop');
    });

    $('btn-update').addEventListener('click', () => {
      if (this.updateCallback) this.updateCallback();
    });

    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!this.settingsOverlay.hidden) this.closeOverlay(this.settingsOverlay);
    });
  }

  applySettingsToInputs() {
    $('setting-music-volume').value = String(this.settings.musicVolume);
    $('setting-sfx-volume').value = String(this.settings.sfxVolume);
    this.updateSwitch($('setting-music-toggle'), this.settings.musicEnabled);
    this.updateSwitch($('setting-sfx-toggle'), this.settings.sfxEnabled);
    this.updateMusicButtons();
  }

  updateSwitch(button, enabled) {
    button.setAttribute('aria-checked', String(enabled));
    button.classList.toggle('is-on', enabled);
    button.textContent = enabled ? 'ВКЛ' : 'ВЫКЛ';
  }

  updateMusicButtons() {
    const enabled = this.settings.musicEnabled;
    this.updateSwitch($('setting-music-toggle'), enabled);
    const menuButton = $('btn-menu-music');
    menuButton.textContent = enabled ? 'МУЗЫКА: ВКЛ' : 'МУЗЫКА: ВЫКЛ';
    menuButton.setAttribute('aria-pressed', String(enabled));
    menuButton.classList.toggle('is-off', !enabled);
  }

  showMenu() {
    this.menuScreen.hidden = false;
    this.gameScreen.hidden = true;
    $('menu-high-score').textContent = formatScore(this.engine.highScore);
    this.closeOverlays();
  }

  showGame() {
    this.menuScreen.hidden = true;
    this.gameScreen.hidden = false;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  openOverlay(name) {
    if (name === 'settings') this.settingsOverlay.hidden = false;
    if (name === 'pause') this.pauseOverlay.hidden = false;
    if (name === 'gameover') this.gameoverOverlay.hidden = false;
  }

  closeOverlay(element) {
    element.hidden = true;
  }

  closeOverlays() {
    this.settingsOverlay.hidden = true;
    this.pauseOverlay.hidden = true;
    this.gameoverOverlay.hidden = true;
  }

  showUpdateBanner(callback) {
    this.updateCallback = callback;
    this.updateBanner.hidden = false;
  }

  syncHud() {
    const engine = this.engine;
    const score = formatScore(engine.score);
    const high = formatScore(engine.highScore);
    const level = String(engine.level);
    const lines = String(engine.lines);

    if (this.lastHud.score !== score) {
      this.hud.score.textContent = score;
      this.lastHud.score = score;
    }
    if (this.lastHud.high !== high) {
      this.hud.highscore.textContent = high;
      this.lastHud.high = high;
    }
    if (this.lastHud.level !== level) {
      this.hud.level.textContent = level;
      this.hud.levelText.textContent = level;
      this.lastHud.level = level;
    }
    if (this.lastHud.lines !== lines) {
      this.hud.lines.textContent = lines;
      this.lastHud.lines = lines;
    }
    const progress = `${((engine.lines % 10) / 10) * 100}%`;
    if (this.lastHud.progress !== progress) {
      this.hud.progress.style.width = progress;
      this.lastHud.progress = progress;
    }

    const showCombo = engine.combo >= 2 && engine.state === 'playing';
    if (showCombo) {
      const label = `×${engine.combo} COMBO`;
      if (this.comboBadge.textContent !== label) this.comboBadge.textContent = label;
      this.comboBadge.hidden = false;
    } else {
      this.comboBadge.hidden = true;
    }
  }

  handleEvent(event) {
    switch (event.type) {
      case 'move':
        this.audio.playSfx('move');
        break;
      case 'rotate':
        this.audio.playSfx('rotate');
        break;
      case 'softdrop':
        this.audio.playSfx('softdrop');
        break;
      case 'harddrop':
        this.audio.playSfx('harddrop');
        break;
      case 'lock':
        this.audio.playSfx('lock');
        break;
      case 'hold':
        this.audio.playSfx('hold');
        break;
      case 'lineclear': {
        if (event.tspin) this.audio.playSfx('tspin');
        else if (event.lines === 4) this.audio.playSfx('tetris');
        else this.audio.playSfx('clear');
        this.showToast(event.label, event.points, event.lines >= 4 || event.tspin ? 'major' : 'normal');
        break;
      }
      case 'tspin':
        this.audio.playSfx('tspin');
        this.showToast(event.label, event.points, 'major');
        break;
      case 'levelup':
        this.audio.playSfx('levelup');
        this.showToast(`УРОВЕНЬ ${event.level}`, null, 'level');
        break;
      case 'pause':
        this.audio.playSfx('pause');
        this.openOverlay('pause');
        break;
      case 'resume':
        this.audio.playSfx('pause');
        this.closeOverlay(this.pauseOverlay);
        break;
      case 'start':
        this.closeOverlays();
        this.comboBadge.hidden = true;
        break;
      case 'gameover':
        this.audio.playSfx('gameover');
        this.closeOverlay(this.pauseOverlay);
        $('result-score').textContent = formatScore(event.score);
        $('result-highscore').textContent = formatScore(event.highScore);
        $('result-lines').textContent = String(event.lines);
        $('result-level').textContent = String(event.level);
        $('result-record').hidden = !(event.score > 0 && event.score >= event.highScore);
        $('menu-high-score').textContent = formatScore(event.highScore);
        this.openOverlay('gameover');
        this.comboBadge.hidden = true;
        break;
      default:
        break;
    }
  }

  showToast(label, points = null, variant = 'normal') {
    if (!label) return;
    const toast = document.createElement('div');
    toast.className = `toast toast-${variant}`;
    const text = document.createElement('span');
    text.className = 'toast-label';
    text.textContent = label;
    toast.appendChild(text);
    if (points) {
      const score = document.createElement('span');
      score.className = 'toast-points';
      score.textContent = `+${formatScore(points)}`;
      toast.appendChild(score);
    }
    this.toastLayer.appendChild(toast);
    this.toasts.push(toast);
    while (this.toasts.length > 3) {
      const old = this.toasts.shift();
      old.remove();
    }
    window.setTimeout(() => {
      toast.classList.add('is-leaving');
      window.setTimeout(() => {
        toast.remove();
        const index = this.toasts.indexOf(toast);
        if (index >= 0) this.toasts.splice(index, 1);
      }, 350);
    }, 1200);
  }
}
