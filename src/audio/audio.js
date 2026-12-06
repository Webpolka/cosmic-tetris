import trackFiles from 'virtual:music-playlist';

function trackUrl(file) {
  return `${import.meta.env.BASE_URL}ogg/${encodeURIComponent(file)}`;
}

export function trackTitle(file) {
  const base = file.replace(/\.ogg$/i, '').replace(/_\d+$/, '');
  return base
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

class MusicPlayer {
  constructor(volume = 0.5) {
    this.tracks = trackFiles;
    this.index = 0;
    this.volume = volume;
    this.enabled = true;
    this.started = false;
    this.fadeTimer = null;

    this.audio = new Audio();
    this.audio.preload = 'auto';
    this.audio.volume = 0;
    this.audio.addEventListener('ended', () => this.next());
    this.audio.addEventListener('error', () => {
      if (this.audio.src) console.warn('Не удалось воспроизвести трек:', this.audio.src);
    });
  }

  get currentTrack() {
    return this.tracks[this.index] || null;
  }

  start() {
    if (!this.enabled || !this.tracks.length) return;
    this.started = true;
    if (!this.audio.src) {
      this.loadCurrent();
      this.play();
      return;
    }
    this.play();
  }

  loadCurrent() {
    if (!this.tracks.length) return;
    this.audio.src = trackUrl(this.tracks[this.index]);
  }

  play() {
    if (!this.enabled) return;
    if (!this.audio.src) this.loadCurrent();
    const promise = this.audio.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => {
        // Autoplay may be blocked until the next user gesture.
        this.started = false;
      });
    }
    this.fadeTo(this.volume, 700);
  }

  next() {
    if (!this.tracks.length) return;
    this.index = (this.index + 1) % this.tracks.length;
    this.loadCurrent();
    this.audio.currentTime = 0;
    this.play();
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

class SoundEffects {
  constructor(volume = 0.6) {
    this.volume = volume;
    this.enabled = true;
    this.ctx = null;
    this.master = null;
    this.lastSoftDrop = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.enabled ? this.volume : 0;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setVolume(volume) {
    this.volume = Math.min(1, Math.max(0, volume));
    if (this.master) this.master.gain.value = this.enabled ? this.volume : 0;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (this.master) this.master.gain.value = enabled ? this.volume : 0;
  }

  tone({ freq, endFreq, duration = 0.1, type = 'sine', gain = 0.2, delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env);
    env.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  noise({ duration = 0.08, gain = 0.12, delay = 0 }) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    const env = ctx.createGain();
    env.gain.value = gain;
    source.connect(filter);
    filter.connect(env);
    env.connect(this.master);
    source.start(ctx.currentTime + delay);
  }

  play(name) {
    if (!this.enabled) return;
    switch (name) {
      case 'move':
        this.tone({ freq: 320, duration: 0.04, type: 'square', gain: 0.035 });
        break;
      case 'rotate':
        this.tone({ freq: 420, endFreq: 560, duration: 0.06, type: 'triangle', gain: 0.1 });
        break;
      case 'softdrop': {
        const now = performance.now();
        if (now - this.lastSoftDrop < 55) return;
        this.lastSoftDrop = now;
        this.tone({ freq: 190, duration: 0.025, type: 'sine', gain: 0.045 });
        break;
      }
      case 'harddrop':
        this.tone({ freq: 170, endFreq: 45, duration: 0.16, type: 'sine', gain: 0.22 });
        this.noise({ duration: 0.07, gain: 0.1 });
        break;
      case 'lock':
        this.tone({ freq: 240, endFreq: 170, duration: 0.08, type: 'triangle', gain: 0.12 });
        break;
      case 'clear':
        this.tone({ freq: 560, endFreq: 900, duration: 0.16, type: 'sine', gain: 0.16 });
        this.tone({ freq: 840, endFreq: 1100, duration: 0.18, type: 'sine', gain: 0.08, delay: 0.05 });
        break;
      case 'tetris':
        [523, 659, 784, 1046].forEach((freq, i) => {
          this.tone({ freq, duration: 0.18, type: 'triangle', gain: 0.14, delay: i * 0.06 });
        });
        break;
      case 'tspin':
        [660, 990, 1320].forEach((freq, i) => {
          this.tone({ freq, duration: 0.14, type: 'sine', gain: 0.13, delay: i * 0.05 });
        });
        break;
      case 'levelup':
        [440, 554, 659, 880].forEach((freq, i) => {
          this.tone({ freq, duration: 0.16, type: 'triangle', gain: 0.12, delay: i * 0.07 });
        });
        break;
      case 'gameover':
        this.tone({ freq: 420, endFreq: 110, duration: 0.9, type: 'sawtooth', gain: 0.12 });
        this.tone({ freq: 210, endFreq: 70, duration: 1, type: 'sine', gain: 0.14, delay: 0.08 });
        break;
      case 'hold':
        this.tone({ freq: 340, endFreq: 460, duration: 0.08, type: 'sine', gain: 0.1 });
        break;
      case 'ui':
        this.tone({ freq: 680, duration: 0.04, type: 'triangle', gain: 0.07 });
        break;
      case 'pause':
        this.tone({ freq: 480, endFreq: 360, duration: 0.1, type: 'sine', gain: 0.08 });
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
