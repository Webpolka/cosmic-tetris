import { MUSIC_TRACKS } from './musicTracks.js';

export function trackTitle(url) {
  const file = String(url).split('/').pop() || '';
  const base = file.replace(/\.(mp3|ogg)$/i, '').replace(/_\d+$/, '');
  return base
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/** Fisher–Yates shuffle; returns the same array mutated in place. */
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

class MusicPlayer {
  constructor(volume = 0.5) {
    this.tracks = MUSIC_TRACKS;
    this.volume = Math.min(1, Math.max(0, Number(volume) || 0));
    this.enabled = true;
    this.started = false;
    this.currentTrack = null;
    this.lastTrack = null;
    this.queue = [];
    this.skipped = new Set();
    this.failureStreak = 0;
    this.failureTimer = null;
    this.fadeTimer = null;

    // A single Audio element guarantees music can never overlap itself.
    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.audio.volume = 0;
    this.audio.addEventListener('ended', () => this.next());
    this.audio.addEventListener('playing', () => {
      this.failureStreak = 0;
    });
    this.audio.addEventListener('error', () => this.handleFailure());

    this.refillQueue();
  }

  /**
   * Builds a fresh shuffled cycle. The first track of a new cycle never
   * repeats the last track of the previous one.
   */
  refillQueue() {
    const queue = shuffle([...this.tracks]);
    if (queue.length > 1 && queue[0] === this.lastTrack) {
      const swapIndex = 1 + Math.floor(Math.random() * (queue.length - 1));
      [queue[0], queue[swapIndex]] = [queue[swapIndex], queue[0]];
    }
    this.queue = queue;
    this.skipped.clear();
  }

  /** Takes the next track of the current cycle, refilling it when exhausted. */
  pickNext() {
    let guard = 0;
    while (guard <= this.tracks.length) {
      guard += 1;
      if (!this.queue.length) this.refillQueue();
      const track = this.queue.shift();
      if (this.skipped.has(track)) continue;
      return track;
    }
    return null;
  }

  playTrack(track) {
    this.currentTrack = track;
    this.audio.src = track;
    this.audio.load();
    this.play();
  }

  start() {
    if (!this.enabled || !this.tracks.length) return;
    this.started = true;
    if (!this.currentTrack) {
      this.next();
      return;
    }
    this.play();
  }

  play() {
    if (!this.enabled || !this.currentTrack) return;
    const promise = this.audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch((error) => {
        // Autoplay may be blocked until the next user gesture.
        this.started = false;
        if (error && error.name !== 'NotAllowedError') this.handleFailure();
      });
    }
    this.fadeTo(this.volume, 700);
  }

  next() {
    if (!this.enabled || !this.tracks.length) return;
    this.lastTrack = this.currentTrack;
    const track = this.pickNext();
    if (!track) return;
    this.playTrack(track);
  }

  /** Skips a broken CDN track instead of retrying it forever. */
  handleFailure() {
    if (!this.enabled || !this.currentTrack) return;
    if (this.failureTimer) return;
    console.warn('Music track failed, skipping:', this.currentTrack);
    this.skipped.add(this.currentTrack);
    this.failureStreak += 1;
    if (this.failureStreak > this.tracks.length) {
      this.stop();
      return;
    }
    this.failureTimer = window.setTimeout(() => {
      this.failureTimer = null;
      if (this.enabled) this.next();
    }, 400);
  }

  stop() {
    this.clearFade();
    this.audio.pause();
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, volume));
    if (!this.audio.paused) {
      this.fadeTo(this.volume, 250);
    } else {
      this.audio.volume = this.volume;
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  fadeTo(target, duration) {
    this.clearFade();
    const start = this.audio.volume;
    const steps = Math.max(1, Math.round(duration / 40));
    let step = 0;
    this.audio.volume = Math.min(1, Math.max(0, start));
    this.fadeTimer = window.setInterval(() => {
      step += 1;
      const progress = step / steps;
      this.audio.volume = Math.min(1, Math.max(0, start + (target - start) * progress));
      if (step >= steps) this.clearFade();
    }, 40);
  }

  clearFade() {
    if (this.fadeTimer) {
      clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
  }
}

function softLimitCurve(k = 1.2, n = 1024) {
  const curve = new Float32Array(n);
  const norm = Math.tanh(k);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(k * x) / norm;
  }
  return curve;
}

export class SoundEffects {
  constructor(volume = 0.6, createContext = null) {
    this.volume = Math.min(1, Math.max(0, Number(volume) || 0));
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.limiter = null;
    this.output = null;
    this.createContext =
      createContext ||
      (() => {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        return AudioContext ? new AudioContext() : null;
      });
    this.lastSoftDrop = 0;
    this.lastPlayed = new Map();
    this.throttle = {
      move: 45,
      rotate: 40,
      softdrop: 60,
      harddrop: 120,
      lock: 80,
      hold: 70,
      clear: 120,
      tetris: 150,
      tspin: 120,
      levelup: 180,
      gameover: 500,
      ui: 50,
      pause: 80,
    };
  }

  ensure() {
    if (!this.ctx) {
      this.ctx = this.createContext();
      if (!this.ctx) return null;
      this.master = this.ctx.createGain();
      this.limiter = this.ctx.createWaveShaper();
      this.limiter.curve = softLimitCurve(1.2);
      this.limiter.oversample = '2x';
      this.output = this.ctx.createGain();
      this.output.gain.value = 0.95;
      this.master.gain.value = this.enabled ? this.volume * 1.9 : 0;
      this.master.connect(this.limiter);
      this.limiter.connect(this.output);
      this.output.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _masterGain() {
    return this.enabled ? Math.min(1.9, this.volume * 1.9) : 0;
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, Number(volume) || 0));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this._masterGain(), this.ctx.currentTime, 0.02);
    }
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this._masterGain(), this.ctx.currentTime, 0.02);
    }
  }

  _throttled(name) {
    const minInterval = this.throttle[name] ?? 0;
    if (!minInterval) return false;
    const now = performance.now();
    const previous = this.lastPlayed.get(name) || 0;
    if (now - previous < minInterval) return true;
    this.lastPlayed.set(name, now);
    return false;
  }

  tone({ freq, endFreq, duration = 0.1, type = 'sine', gain = 0.2, delay = 0, attack = 0.012 }) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + Math.max(0.01, duration));
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.02, duration));
    osc.connect(env);
    env.connect(this.master);
    osc.start(now);
    osc.stop(now + Math.max(0.02, duration) + 0.03);
  }

  noise({ duration = 0.08, gain = 0.12, delay = 0, lowpass = 1200, highpass = null }) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 1.5);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    let node = source;
    if (highpass) {
      const hpFilter = ctx.createBiquadFilter();
      hpFilter.type = 'highpass';
      hpFilter.frequency.value = highpass;
      node.connect(hpFilter);
      node = hpFilter;
    }
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    node.connect(filter);
    const env = ctx.createGain();
    env.gain.value = gain;
    filter.connect(env);
    env.connect(this.master);
    source.start(ctx.currentTime + delay);
  }

  play(name) {
    if (!this.enabled || this._throttled(name)) return;
    switch (name) {
      case 'move':
        this.tone({ freq: 320, duration: 0.04, type: 'square', gain: 0.09 });
        break;
      case 'rotate':
        this.tone({ freq: 420, endFreq: 560, duration: 0.06, type: 'triangle', gain: 0.26 });
        break;
      case 'softdrop': {
        const now = performance.now();
        if (now - this.lastSoftDrop < 55) return;
        this.lastSoftDrop = now;
        this.tone({ freq: 190, duration: 0.025, type: 'sine', gain: 0.12 });
        break;
      }
      case 'harddrop':
        this.tone({ freq: 165, endFreq: 48, duration: 0.17, type: 'sine', gain: 0.55, attack: 0.003 });
        this.tone({ freq: 850, endFreq: 300, duration: 0.04, type: 'triangle', gain: 0.26, attack: 0.002 });
        this.noise({ duration: 0.05, gain: 0.18, lowpass: 2800 });
        break;
      case 'lock':
        // Deep solid landing: dense pitch-dropping boom body with its
        // harmonic for weight, a strong low-mid chest knock, a short
        // controlled bright transient (kept quiet on purpose), muted
        // band-limited contact texture, and two short elastic low
        // rebounds (25 ms / 50 ms) for volume without any metallic
        // ring. Mixer/loudness unchanged — timbre only.
        this.tone({ freq: 150, endFreq: 45, duration: 0.2, type: 'sine', gain: 0.6, attack: 0.003 });
        this.tone({ freq: 300, endFreq: 110, duration: 0.15, type: 'sine', gain: 0.2, attack: 0.003 });
        this.tone({ freq: 420, endFreq: 180, duration: 0.12, type: 'triangle', gain: 0.22, attack: 0.002 });
        this.tone({ freq: 980, endFreq: 520, duration: 0.05, type: 'triangle', gain: 0.08, attack: 0.002 });
        this.noise({ duration: 0.07, gain: 0.12, lowpass: 2600, highpass: 700 });
        this.noise({ duration: 0.025, gain: 0.05, delay: 0.03, lowpass: 2400, highpass: 900 });
        this.tone({ freq: 210, endFreq: 120, duration: 0.12, type: 'sine', gain: 0.12, delay: 0.025, attack: 0.004 });
        this.tone({ freq: 185, endFreq: 95, duration: 0.1, type: 'sine', gain: 0.1, delay: 0.05, attack: 0.004 });
        this.tone({ freq: 1180, endFreq: 1080, duration: 0.08, type: 'sine', gain: 0.02, delay: 0.015, attack: 0.003 });
        break;
      case 'clear':
        this.tone({ freq: 560, endFreq: 900, duration: 0.16, type: 'sine', gain: 0.3 });
        this.tone({ freq: 840, endFreq: 1100, duration: 0.18, type: 'sine', gain: 0.14, delay: 0.05 });
        break;
      case 'tetris':
        [523, 659, 784, 1046].forEach((freq, i) => {
          this.tone({ freq, duration: 0.18, type: 'triangle', gain: 0.26, delay: i * 0.06 });
        });
        break;
      case 'tspin':
        [660, 990, 1320].forEach((freq, i) => {
          this.tone({ freq, duration: 0.14, type: 'sine', gain: 0.26, delay: i * 0.05 });
        });
        break;
      case 'levelup':
        [440, 554, 659, 880].forEach((freq, i) => {
          this.tone({ freq, duration: 0.16, type: 'triangle', gain: 0.28, delay: i * 0.07 });
        });
        break;
      case 'gameover':
        this.tone({ freq: 420, endFreq: 110, duration: 0.9, type: 'sawtooth', gain: 0.28 });
        this.tone({ freq: 210, endFreq: 70, duration: 1, type: 'sine', gain: 0.24, delay: 0.08 });
        break;
      case 'hold':
        this.tone({ freq: 340, endFreq: 460, duration: 0.08, type: 'sine', gain: 0.3 });
        break;
      case 'ui':
        this.tone({ freq: 680, duration: 0.04, type: 'triangle', gain: 0.18 });
        break;
      case 'pause':
        this.tone({ freq: 480, endFreq: 360, duration: 0.1, type: 'sine', gain: 0.2 });
        break;
      default:
        break;
    }
  }
}

export class AudioManager {
  constructor(settings) {
    this.music = new MusicPlayer(settings.musicVolume);
    this.sfx = new SoundEffects(settings.sfxVolume);
    this.musicEnabled = settings.musicEnabled;
    this.sfxEnabled = settings.sfxEnabled;
    this.music.setEnabled(settings.musicEnabled);
    this.sfx.setEnabled(settings.sfxEnabled);
  }

  applySettings(settings) {
    this.musicEnabled = settings.musicEnabled;
    this.sfxEnabled = settings.sfxEnabled;
    this.music.setEnabled(settings.musicEnabled);
    this.music.setVolume(settings.musicVolume);
    this.sfx.setEnabled(settings.sfxEnabled);
    this.sfx.setVolume(settings.sfxVolume);
  }

  unlock() {
    this.sfx.ensure();
  }

  startMusic() {
    if (this.musicEnabled) this.music.start();
  }

  toggleMusic() {
    const enabled = !this.musicEnabled;
    this.musicEnabled = enabled;
    this.music.setEnabled(enabled);
    if (enabled) this.music.start();
    return enabled;
  }

  playSfx(name) {
    if (this.sfxEnabled) this.sfx.play(name);
  }

  get trackNames() {
    return this.music.tracks.map(trackTitle);
  }
}
