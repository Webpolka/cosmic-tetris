import { describe, expect, it, vi } from 'vitest';
import { AudioManager, SoundEffects } from '../src/audio/audio.js';

function createFakeContext() {
  const nodes = { oscillators: [], gains: [], buffers: [], sources: [], shapers: [] };
  const context = {
    state: 'running',
    currentTime: 0,
    sampleRate: 44100,
    resume: vi.fn(() => Promise.resolve()),
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: {
          value: 0,
          setValueAtTime: vi.fn(function (value) { this.value = value; }),
          exponentialRampToValueAtTime: vi.fn(function (value) { this.value = value; }),
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      nodes.oscillators.push(osc);
      return osc;
    },
    createGain() {
      const gainParam = {
        value: 0,
        setValueAtTime: vi.fn(function (value) { this.value = value; }),
        exponentialRampToValueAtTime: vi.fn(function (value) { this.value = value; }),
        setTargetAtTime: vi.fn(function (value) { this.value = value; }),
      };
      const gain = { gain: gainParam, connect: vi.fn() };
      nodes.gains.push(gain);
      return gain;
    },
    createBiquadFilter() {
      return { type: 'lowpass', frequency: { value: 0 }, connect: vi.fn() };
    },
    createBuffer(channels, length, sampleRate) {
      const buffer = { getChannelData: () => new Float32Array(length) };
      nodes.buffers.push(buffer);
      return buffer;
    },
    createBufferSource() {
      const source = { buffer: null, connect: vi.fn(), start: vi.fn() };
      nodes.sources.push(source);
      return source;
    },
    createWaveShaper() {
      const shaper = { curve: null, oversample: 'none', connect: vi.fn() };
      nodes.shapers.push(shaper);
      return shaper;
    },
    createDynamicsCompressor() {
      return {
        threshold: { value: 0 },
        knee: { value: 0 },
        ratio: { value: 0 },
        attack: { value: 0 },
        release: { value: 0 },
        connect: vi.fn(),
      };
    },
    destination: {},
  };
  return { context, nodes };
}

describe('SoundEffects', () => {
  it('creates audio nodes for a known effect', () => {
    const { context, nodes } = createFakeContext();
    const sfx = new SoundEffects(0.5, () => context);
    sfx.play('lock');
    expect(nodes.oscillators).toHaveLength(7);
    expect(nodes.gains.length).toBeGreaterThan(1);
  });

  it('builds a soft limiter and a hotter master gain for the SFX bus', () => {
    const { context, nodes } = createFakeContext();
    const sfx = new SoundEffects(0.4, () => context);
    sfx.play('ui');
    // Master at 40% must be 0.4 * 1.9 = 0.76 and exactly one WaveShaper limiter is built.
    expect(nodes.gains[0].gain.value).toBeCloseTo(0.76, 5);
    expect(nodes.shapers).toHaveLength(1);
    expect(nodes.shapers[0].curve).toHaveLength(1024);
  });

  it('does not create nodes while disabled', () => {
    const { context, nodes } = createFakeContext();
    const sfx = new SoundEffects(0.5, () => context);
    sfx.setEnabled(false);
    sfx.play('lock');
    expect(nodes.oscillators).toHaveLength(0);
  });

  it('throttles repeated movement sounds', () => {
    const { context, nodes } = createFakeContext();
    const sfx = new SoundEffects(0.5, () => context);
    sfx.play('move');
    sfx.play('move');
    expect(nodes.oscillators).toHaveLength(1);
  });

  it('updates the master gain when volume changes', () => {
    const { context, nodes } = createFakeContext();
    const sfx = new SoundEffects(0.4, () => context);
    sfx.play('ui');
    sfx.setVolume(0.25);
    // 0.25 * 1.9 = 0.475
    expect(nodes.gains[0].gain.value).toBeCloseTo(0.475, 5);
  });
});

describe('AudioManager volume wiring', () => {
  it('mirrors settings volumes into music and sfx gains', () => {
    const previousAudio = globalThis.Audio;
    globalThis.Audio = class FakeAudio {
      constructor() { this.volume = 0; this.paused = true; this.src = ''; }
      addEventListener() {}
      load() {}
      pause() { this.paused = true; }
      play() { return Promise.resolve(); }
    };
    try {
      const { context, nodes } = createFakeContext();
      // Inject the fake context through SoundEffects' factory after construction.
      const manager = new AudioManager({ musicVolume: 0.25, sfxVolume: 0.5, musicEnabled: true, sfxEnabled: true });
      manager.sfx.createContext = () => context;
      expect(manager.music.volume).toBe(0.25);
      expect(manager.sfx.volume).toBe(0.5);
      manager.sfx.play('ui');
      // SFX master mirrors slider value: 0.5 * 1.9.
      expect(nodes.gains[0].gain.value).toBeCloseTo(0.95, 5);
      manager.applySettings({ musicVolume: 0.4, sfxVolume: 0.7, musicEnabled: true, sfxEnabled: true });
      expect(manager.music.volume).toBe(0.4);
      expect(manager.sfx.volume).toBe(0.7);
      expect(nodes.gains[0].gain.value).toBeCloseTo(1.33, 5);
    } finally {
      globalThis.Audio = previousAudio;
    }
  });
});
