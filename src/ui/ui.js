import { formatScore } from '../storage/storage.js';
import {
  applyTranslations,
  bindUniverseLink,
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
import { canShowInstall, getInstallState, onInstallStateChange, promptInstall } from './install.js';

const $ = (id) => document.getElementById(id);

// Once-per-tab confirmation for the startup fullscreen offer. sessionStorage
// survives reloads of this tab but is empty in a new tab / new session.
const FULLSCREEN_OFFER_SESSION_KEY = 'cosmic-tetris:fullscreen-offer:v1';

export class UI {
  constructor({ engine, audio, settings, hasSavedGame, onChange, onControlModeChange, mouseControls, onStart, onMenu, onRestart, onNewGame }) {
    this.engine = engine;
    this.audio = audio;
    this.settings = settings;
    this.onChange = onChange;
    this.onControlModeChange = onControlModeChange || (() => {});
    this.mouseControls = mouseControls || null;
    this.onStart = onStart;
    this.onMenu = onMenu;
    this.onRestart = onRestart;
    this.onNewGame = onNewGame || onRestart || (() => {});
    this.hasSavedGame = hasSavedGame || (() => false);

    // The return link carries the language segment of the game right
    // now (/cosmic-games/ru/ or /cosmic-games/en/), rebuilt on every
    // language change and click — never a segment-less root URL.
    bindUniverseLink($('btn-to-universe'));

    this.menuScreen = $('menu-screen');
    this.gameScreen = $('game-screen');
    this.fullscreenOfferOverlay = $('fullscreen-offer-overlay');
    this.fullscreenOfferShown = false;
    this.pauseOverlay = $('pause-overlay');
    this.settingsOverlay = $('settings-overlay');
    this.settingsBackButton = $('btn-settings-back');
    this.pauseNewButton = $('btn-pause-new');
    this.menuNewButton = $('btn-menu-new');
    this.gameoverOverlay = $('gameover-overlay');
    this.installOverlay = $('install-overlay');
    this.newGameOverlay = $('newgame-overlay');
    this.newGameCancelButton = $('btn-newgame-cancel');
    this.newGameConfirmButton = $('btn-newgame-confirm');
    this.newGameReturnFocus = null;
    this.newGameResolve = null;
    this.newGamePromise = null;
    this.lastFocus = null;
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
    this.syncStandaloneVisibility();
    this.syncInstallButton();
    onLanguageChange(() => this.handleLanguageChange());
    onFullscreenChange(() => this.syncFullscreen());
    onInstallStateChange(() => {
      this.syncStandaloneVisibility();
      this.syncInstallButton();
    });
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

    $('btn-pause-new').addEventListener('click', async (event) => {
      if (!(await this.confirmNewGame(event.currentTarget))) return;
      this.clearLevelUp();
      this.closeOverlays();
      this.onNewGame();
    });

    $('btn-menu-new').addEventListener('click', async (event) => {
      this.audio.unlock();
      if (!(await this.confirmNewGame(event.currentTarget))) return;
      this.closeOverlays();
      this.onNewGame();
    });

    $('btn-settings-back').addEventListener('click', () => {
      this.audio.playSfx('ui');
      this.closeSettings();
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
    $('btn-menu-install').addEventListener('click', () => this.handleInstallClick());
    $('btn-install-close').addEventListener('click', () => this.closeInstallModal());
    $('btn-newgame-cancel').addEventListener('click', () => this.resolveNewGame(false));
    $('btn-newgame-confirm').addEventListener('click', () => this.resolveNewGame(true));
    this.newGameOverlay.addEventListener('click', (event) => {
      // Backdrop click is Cancel, never a hidden confirm.
      if (event.target === this.newGameOverlay) this.resolveNewGame(false);
    });
    this.newGameOverlay.addEventListener('keydown', (event) => {
      if (event.key !== 'Tab') return;
      const buttons = [this.newGameCancelButton, this.newGameConfirmButton];
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    });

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
      if (this.newGameResolve) {
        event.preventDefault();
        this.resolveNewGame(false);
      } else if (!this.installOverlay.hidden) {
        event.preventDefault();
        this.closeInstallModal();
      } else if (!this.settingsOverlay.hidden) {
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
    setLanguage(language, { push: true });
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

  /**
   * One install handler shared by the menu button and the settings
   * button. It always answers the click directly on the current screen:
   *
   * - native prompt available → show the system dialog, then report the
   *   real outcome (accepted → installed message; dismissed → cancelled
   *   message, buttons stay visible; unavailable/error → help modal);
   * - no native prompt (Safari, already dismissed) → open the install
   *   help modal with instructions for the current browser/platform.
   *
   * It never navigates to another screen as its main action.
   */
  async handleInstallClick() {
    if (this.installBusy) return;
    this.installBusy = true;
    this.audio.unlock();
    try {
      const state = getInstallState();
      if (state.installed) return;
      if (state.canPrompt) {
        const outcome = await promptInstall();
        if (outcome === 'accepted') {
          this.audio.playSfx('ui');
          // Sync first: an installed app closes the modal by rule, so the
          // confirmation must be shown after that sync, not before it.
          this.syncInstallButton();
          this.showInstallModal('installed');
          return;
        }
        if (outcome === 'dismissed') {
          this.showInstallModal('dismissed');
          this.syncInstallButton();
          return;
        }
        // 'unavailable': the prompt was rejected before any dialog could
        // be shown — fall through to the manual instructions.
      }
      this.showInstallModal('manual');
    } finally {
      this.installBusy = false;
    }
  }

  /**
   * Install feedback modal. kind:
   * - 'manual'    — no native prompt: why, plus instructions for this
   *                 browser (iOS Share steps, or desktop browser-menu steps);
   * - 'dismissed' — the user cancelled the system dialog: honest message,
   *                 manual steps as a fallback, install buttons stay;
   * - 'installed' — the system confirmed the install: plain confirmation,
   *                 no steps, no false success before this point.
   * Closing returns to whatever was on screen before (menu or settings
   * stay open underneath); nothing navigates anywhere.
   */
  showInstallModal(kind) {
    const state = getInstallState();
    const message = $('install-modal-message');
    const help = $('install-help');
    if (kind === 'installed') {
      message.textContent = t('install.installedMessage');
      help.hidden = true;
    } else {
      message.textContent = t(
        kind === 'dismissed' ? 'install.dismissedMessage' : 'install.manualMessage',
      );
      help.hidden = false;
      const ios = state.ios;
      $('install-help-title').textContent = t(
        ios ? 'settings.installIosTitle' : 'settings.installManual',
      );
      $('install-steps-ios').hidden = !ios;
      $('install-steps-desktop').hidden = ios;
    }
    // Capture focus so Close returns the user to the pressed button.
    this.lastFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.installOverlay.hidden = false;
    this.audio.playSfx('ui');
    const close = $('btn-install-close');
    if (close) close.focus({ preventScroll: true });
  }

  closeInstallModal() {
    this.installOverlay.hidden = true;
    if (this.lastFocus && document.contains(this.lastFocus)) {
      this.lastFocus.focus({ preventScroll: true });
    }
  }

  /**
   * Installed-PWA chrome rules: an installed app already owns the screen,
   * so the "Back to Universe" link and every fullscreen control (topbar
   * button, settings row, startup offer) are hidden completely, with no
   * empty space left. A normal browser tab shows everything as before.
   * The installed state comes from the single install module.
   */
  syncStandaloneVisibility() {
    const installed = getInstallState().installed;
    const universe = $('btn-to-universe');
    if (universe) universe.hidden = installed;
    document.querySelectorAll('#btn-fullscreen, [data-fullscreen-row]').forEach((el) => {
      el.hidden = installed;
    });
    if (installed && this.fullscreenOfferOverlay) {
      this.fullscreenOfferOverlay.hidden = true;
    }
  }

  syncInstallButton() {
    const button = $('setting-install');
    const label = $('setting-install-label');
    const state = getInstallState();
    // Installed PWA: hide the whole install block (row + help, including
    // margins) — no disabled button and no empty space. Browser: show it
    // exactly as before. Sections carry data-device-section.
    const show = canShowInstall();
    document.querySelectorAll('.setting-row[data-device-section]').forEach((section) => {
      section.hidden = !show;
    });
    // The help block keeps its own open/closed state while visible; it is
    // force-closed only in the installed app.
    const help = $('install-help');
    if (help) help.hidden = !show ? true : help.hidden;
    const menuButton = $('btn-menu-install');
    if (menuButton) menuButton.hidden = !show;
    if (!show) {
      this.closeInstallModal();
      return;
    }
    label.textContent = t('settings.install');
    button.disabled = false;
    button.classList.remove('is-installed');
    button.setAttribute('aria-disabled', 'false');
  }

  handleLanguageChange() {
    // bindUniverseLink already refreshes the href via onLanguageChange;
    // rebuild here too, so switching language before the return click
    // is reflected even if a listener order ever changes.
    bindUniverseLink($('btn-to-universe'));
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
    this.syncStartButton();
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
    // An installed PWA already owns the screen: never offer fullscreen.
    if (getInstallState().installed) return;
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

  syncStartButton() {
    const saved = this.hasSavedGame();
    const start = $('btn-start');
    const fresh = $('btn-menu-new');
    if (start) start.textContent = t(saved ? 'menu.resume' : 'menu.play');
    if (fresh) fresh.hidden = !saved;
  }

  /**
   * Custom confirmation for New Game, shown in the shared overlay system.
   * It replaces the native confirm(), which breaks browser fullscreen on
   * some platforms and does not match the game UI. This dialog lives in
   * <body> under the fullscreen element (<html>), so opening, cancelling
   * or confirming it never leaves fullscreen — nothing in this flow calls
   * exitFullscreen() or re-enters fullscreen. Escape/backdrop = Cancel.
   * Initial focus is Cancel (the safe choice); on cancel, focus returns to
   * the button that opened the dialog. On confirm, focus is intentionally
   * not restored: the game starts and showGame() blurs focus.
   */
  confirmNewGame(opener = null) {
    if (this.newGamePromise) return this.newGamePromise;
    if (!this.newGameOverlay) return Promise.resolve(false);
    applyTranslations(this.newGameOverlay);
    this.newGameReturnFocus =
      opener instanceof HTMLElement
        ? opener
        : document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;
    this.newGameOverlay.hidden = false;
    this.audio.playSfx('ui');
    this.newGamePromise = new Promise((resolve) => {
      this.newGameResolve = resolve;
    });
    if (this.newGameCancelButton) this.newGameCancelButton.focus({ preventScroll: true });
    return this.newGamePromise;
  }

  resolveNewGame(confirmed) {
    const resolve = this.newGameResolve;
    if (!resolve) return;
    this.newGameResolve = null;
    this.newGamePromise = null;
    if (this.newGameOverlay) this.newGameOverlay.hidden = true;
    if (!confirmed && this.newGameReturnFocus && document.contains(this.newGameReturnFocus)) {
      this.newGameReturnFocus.focus({ preventScroll: true });
    }
    this.newGameReturnFocus = null;
    resolve(Boolean(confirmed));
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
    // A programmatic close (e.g. starting the new game) must not leave a
    // pending confirmation behind: cancel it instead of hanging callers.
    if (this.newGameResolve) this.resolveNewGame(false);
    this.settingsOverlay.hidden = true;
    this.installOverlay.hidden = true;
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
