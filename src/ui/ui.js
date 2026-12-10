import { formatScore } from '../storage/storage.js';
import {
  applyTranslations,
  clearLabelText,
  getLanguage,
  getLocale,
  onLanguageChange,
  setLanguage,
  t,
} from '../i18n/i18n.js';
import {
  isFullscreen,
  isFullscreenSupported,
  onFullscreenChange,
  toggleFullscreen,
} from './fullscreen.js';
import { getInstallState, onInstallStateChange, promptInstall } from './install.js';

const $ = (id) => document.getElementById(id);

// Once-per-tab confirmation for the startup fullscreen offer. sessionStorage
// survives reloads of this tab but is empty in a new tab / new session.
const FULLSCREEN_OFFER_SESSION_KEY = 'cosmic-tetris:fullscreen-offer:v1';

export class UI {
  constructor({ engine, audio, settings, onChange, onControlModeChange, mouseControls, onStart, onMenu, onRestart }) {
    this.engine = engine;
    this.audio = audio;
    this.settings = settings;
    this.onChange = onChange;
    this.onControlModeChange = onControlModeChange || (() => {});
    this.mouseControls = mouseControls || null;
    this.onStart = onStart;
    this.onMenu = onMenu;
    this.onRestart = onRestart;

    this.menuScreen = $('menu-screen');
    this.gameScreen = $('game-screen');
    this.fullscreenOfferOverlay = $('fullscreen-offer-overlay');
    this.fullscreenOfferShown = false;
    this.pauseOverlay = $('pause-overlay');
    this.settingsOverlay = $('settings-overlay');
    this.gameoverOverlay = $('gameover-overlay');
    this.updateBanner = $('update-banner');
    this.toastLayer = $('toast-layer');
    this.comboBadge = $('combo-badge');
    this.updateCallback = null;
    this.settingsOrigin = null;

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
    this.levelUpActive = false;
    this.levelUpTimer = null;
    this.levelUpOverlay = null;
    this.bind();
    this.applySettingsToInputs();
    this.syncLanguageButtons();
    this.syncFullscreen();
    this.syncInstallButton();
    onLanguageChange(() => this.handleLanguageChange());
    onFullscreenChange(() => this.syncFullscreen());
    onInstallStateChange(() => this.syncInstallButton());
  }

  bind() {
    $('btn-start').addEventListener('click', () => {
      this.clearLevelUp();
      this.audio.unlock();
      this.audio.playSfx('ui');
      this.closeOverlays();
      this.onStart();
    });

    $('btn-settings').addEventListener('click', () => this.openSettings());
    $('btn-game-settings').addEventListener('click', () => this.openSettings());

    $('btn-settings-close').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.closeSettings();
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
      if (this.levelUpActive) return;
      this.audio.unlock();
      this.engine.togglePause();
    });

    $('btn-resume').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.engine.resume();
    });

    $('btn-pause-menu').addEventListener('click', () => {
      this.clearLevelUp();
      this.audio.playSfx('ui');
      this.closeOverlays();
      this.onMenu();
      this.engine.stop();
    });

    $('btn-restart').addEventListener('click', () => {
      this.clearLevelUp();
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

    $('setting-fullscreen-toggle').addEventListener('click', () => this.toggleFullscreen());
    $('btn-fullscreen').addEventListener('click', () => this.toggleFullscreen());
    $('btn-fullscreen-offer-ok').addEventListener('click', () => this.acceptFullscreenOffer());
    $('setting-install').addEventListener('click', () => this.handleInstallClick());

    document.querySelectorAll('[data-lang]').forEach((button) => {
      button.addEventListener('click', () => {
        this.audio.unlock();
        this.applyLanguage(button.dataset.lang);
        this.audio.playSfx('ui');
      });
    });

    $('btn-update').addEventListener('click', () => {
      if (this.updateCallback) this.updateCallback();
    });

    window.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (!this.settingsOverlay.hidden) {
        event.preventDefault();
        this.closeSettings();
      }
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
    button.textContent = enabled ? t('switch.on') : t('switch.off');
  }

  applyLanguage(language) {
    if (!language) return;
    this.settings.language = language;
    setLanguage(language);
    this.onChange();
  }

  syncLanguageButtons() {
    const current = getLanguage();
    document.querySelectorAll('[data-lang]').forEach((button) => {
      const active = button.dataset.lang === current;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  async handleInstallClick() {
    this.audio.unlock();
    const state = getInstallState();
    if (state.installed) return;
    if (state.canPrompt) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        this.audio.playSfx('ui');
        this.hideInstallHelp();
        this.syncInstallButton();
        return;
      }
      if (outcome === 'unavailable' || outcome === 'dismissed') {
        // The system dialog was closed or refused: the deferred prompt is
        // consumed now, so show the manual instructions instead of doing
        // nothing.
        this.showInstallHelp(state.ios);
      }
      this.syncInstallButton();
      return;
    }
    // No native prompt (Safari, or already dismissed): show instructions
    // instead of an error.
    this.showInstallHelp(state.ios);
  }

  showInstallHelp(ios) {
    const help = $('install-help');
    const title = $('install-help-title');
    title.textContent = t(ios ? 'settings.installIosTitle' : 'settings.installManual');
    help.hidden = false;
    this.audio.playSfx('ui');
  }

  hideInstallHelp() {
    $('install-help').hidden = true;
  }

  syncInstallButton() {
    const button = $('setting-install');
    const label = $('setting-install-label');
    const state = getInstallState();
    label.textContent = t(state.installed ? 'settings.installInstalled' : 'settings.install');
    button.disabled = state.installed;
    button.classList.toggle('is-installed', state.installed);
    button.setAttribute('aria-disabled', String(state.installed));
    if (state.installed) this.hideInstallHelp();
  }

  handleLanguageChange() {
    this.syncLanguageButtons();
    this.syncInstallButton();
    this.updateMusicButtons();
    this.updateSwitch($('setting-music-toggle'), this.settings.musicEnabled);
    this.updateSwitch($('setting-sfx-toggle'), this.settings.sfxEnabled);
    this.syncFullscreen();
    this.lastHud = {};
    $('menu-high-score').textContent = formatScore(this.engine.highScore, getLocale());
    if (!this.gameScreen.hidden) this.syncHud();
  }

  updateMusicButtons() {
    const enabled = this.settings.musicEnabled;
    this.updateSwitch($('setting-music-toggle'), enabled);
    const menuButton = $('btn-menu-music');
    menuButton.textContent = enabled ? t('menu.musicOn') : t('menu.musicOff');
    menuButton.setAttribute('aria-pressed', String(enabled));
    menuButton.classList.toggle('is-off', !enabled);
  }

  async toggleFullscreen() {
    this.audio.unlock();
    this.audio.playSfx('ui');
    await toggleFullscreen();
    this.syncFullscreen();
  }

  syncFullscreen() {
    const active = isFullscreen();
    const supported = isFullscreenSupported();
    const toggle = $('setting-fullscreen-toggle');
    const button = $('btn-fullscreen');
    toggle.disabled = !supported;
    toggle.classList.toggle('is-disabled', !supported);
    toggle.setAttribute('aria-checked', String(active));
    toggle.classList.toggle('is-on', active);
    toggle.textContent = supported ? (active ? t('switch.on') : t('switch.off')) : '—';
    button.disabled = !supported;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  }

  openSettings() {
    this.audio.unlock();
    this.audio.playSfx('ui');
    if (this.mouseControls) this.mouseControls.reset();
    this.settingsOrigin = this.gameScreen.hidden ? 'menu' : 'game';
    if (this.settingsOrigin === 'game' && this.engine.state === 'playing') {
      this.engine.pause();
      // The pause overlay is not wanted on top of the settings dialog.
      this.closeOverlay(this.pauseOverlay);
    }
    this.openOverlay('settings');
    this.syncFullscreen();
  }

  closeSettings() {
    this.settingsOverlay.hidden = true;
    const wasInGame = this.settingsOrigin === 'game';
    this.settingsOrigin = null;
    if (wasInGame && this.engine.state === 'paused') {
      // Back to the game, but explicitly still paused.
      this.openOverlay('pause');
    }
  }

  showMenu() {
    this.menuScreen.hidden = false;
    this.gameScreen.hidden = true;
    $('menu-high-score').textContent = formatScore(this.engine.highScore, getLocale());
    this.closeOverlays();
    this.settingsOrigin = null;
    $('lang-switch-menu').hidden = false;
    this.maybeShowFullscreenOffer();
  }

  /**
   * Startup fullscreen prompt, shown once per tab on first menu display.
   * Deferred to the next frame so the menu itself is already rendered
   * behind the overlay. Re-entering the menu later in the same tab never
   * re-opens it (fullscreenOfferShown + the sessionStorage flag).
   */
  maybeShowFullscreenOffer() {
    if (this.fullscreenOfferShown) return;
    this.fullscreenOfferShown = true;
    const offer = this.fullscreenOfferOverlay;
    if (!offer) return;
    let alreadyAccepted = false;
    try {
      alreadyAccepted = Boolean(window.sessionStorage.getItem(FULLSCREEN_OFFER_SESSION_KEY));
    } catch {
      // Storage unavailable (e.g. blocked): fall through and show the offer
      // once for this tab thanks to fullscreenOfferShown.
    }
    if (alreadyAccepted) return;
    requestAnimationFrame(() => {
      if (this.gameScreen.hidden && this.menuScreen.hidden === false) {
        offer.hidden = false;
        applyTranslations(offer);
        const okButton = $('btn-fullscreen-offer-ok');
        if (okButton) okButton.focus({ preventScroll: true });
      }
    });
  }

  /**
   * OK on the startup offer: mark the session first so the modal never
   * returns in this tab — even if the browser rejects fullscreen — then run
   * the existing toggle. Exiting fullscreen later is the user's business;
   * nothing reopens the offer.
   */
  async acceptFullscreenOffer() {
    try {
      window.sessionStorage.setItem(FULLSCREEN_OFFER_SESSION_KEY, '1');
    } catch {
      // ignore: the in-memory flag still prevents re-showing this tab
    }
    if (this.fullscreenOfferOverlay) this.fullscreenOfferOverlay.hidden = true;
    if (!isFullscreen()) await this.toggleFullscreen();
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
    this.fullscreenOfferOverlay.hidden = true;
  }

  showUpdateBanner(callback) {
    this.updateCallback = callback;
    applyTranslations(this.updateBanner);
    this.updateBanner.hidden = false;
  }

  syncHud() {
    const engine = this.engine;
    const locale = getLocale();
    const score = formatScore(engine.score, locale);
    const high = formatScore(engine.highScore, locale);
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
      const label = t('combo', { n: engine.combo });
      if (this.comboBadge.textContent !== label) this.comboBadge.textContent = label;
      this.comboBadge.hidden = false;
    } else {
      this.comboBadge.hidden = true;
    }
  }

  handleEvent(event) {
    switch (event.type) {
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
        const label = clearLabelText({
          lines: event.lines,
          tspin: event.tspin,
          perfect: event.perfect,
          b2b: event.b2b,
        });
        this.showToast(label, event.points, event.lines >= 4 || event.tspin ? 'major' : 'normal');
        break;
      }
      case 'tspin':
        this.audio.playSfx('tspin');
        this.showToast(
          clearLabelText({ lines: 0, tspin: event.tspin }),
          event.points,
          'major',
        );
        break;
      case 'levelup':
        this.audio.playSfx('levelup');
        this.showLevelUp(event.level);
        break;
      case 'pause':
        this.audio.playSfx('pause');
        if (!this.levelUpActive) this.openOverlay('pause');
        break;
      case 'resume':
        this.audio.playSfx('pause');
        this.closeOverlay(this.pauseOverlay);
        break;
      case 'start':
        this.closeOverlays();
        this.settingsOrigin = null;
        this.comboBadge.hidden = true;
        break;
      case 'gameover':
        this.audio.playSfx('gameover');
        this.closeOverlay(this.pauseOverlay);
        $('result-score').textContent = formatScore(event.score, getLocale());
        $('result-highscore').textContent = formatScore(event.highScore, getLocale());
        $('result-lines').textContent = String(event.lines);
        $('result-level').textContent = String(event.level);
        $('result-record').hidden = !(event.score > 0 && event.score >= event.highScore);
        $('menu-high-score').textContent = formatScore(event.highScore, getLocale());
        this.openOverlay('gameover');
        this.comboBadge.hidden = true;
        break;
      default:
        break;
    }
  }

  clearLevelUp() {
    if (this.levelUpTimer) {
      window.clearTimeout(this.levelUpTimer);
      this.levelUpTimer = null;
    }
    if (this.levelUpOverlay) this.levelUpOverlay.hidden = true;
    if (this.levelUpOverlay) this.levelUpOverlay.classList.remove('is-active');
    this.levelUpActive = false;
    if (this.engine) this.engine.levelUpActive = false;
  }

  showLevelUp(level) {
    if (this.levelUpActive) return;
    if (!this.levelUpOverlay) this.levelUpOverlay = document.getElementById('levelup-overlay');
    if (!this.levelUpOverlay) return;
    this.levelUpActive = true;
    this.engine.levelUpActive = true;
    const title = this.levelUpOverlay.querySelector('.levelup-title');
    const number = this.levelUpOverlay.querySelector('.levelup-number');
    if (title) title.textContent = t('levelup.title');
    if (number) number.textContent = t('levelup.number', { level });
    this.levelUpOverlay.hidden = false;
    // Restart the CSS animation for repeated level transitions.
    this.levelUpOverlay.classList.remove('is-active');
    void this.levelUpOverlay.offsetWidth;
    this.levelUpOverlay.classList.add('is-active');

    if (this.engine.state === 'playing') this.engine.pause();

    if (this.levelUpTimer) window.clearTimeout(this.levelUpTimer);
    this.levelUpTimer = window.setTimeout(() => {
      this.levelUpOverlay.hidden = true;
      this.levelUpOverlay.classList.remove('is-active');
      this.levelUpActive = false;
      this.engine.levelUpActive = false;
      this.levelUpTimer = null;
      if (this.engine.state === 'paused') this.engine.resume();
    }, 1800);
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
      score.textContent = `+${formatScore(points, getLocale())}`;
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
