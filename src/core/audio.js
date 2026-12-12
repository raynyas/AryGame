import { storage } from './storage.js';

/**
 * Semua efek suara disintesis dengan Web Audio — tidak ada file audio.
 * Setiap entri adalah daftar layer; satu layer bisa berupa nada (oscillator)
 * atau noise (untuk ledakan / tumbukan).
 *
 * Layer nada : { f, t, d, g, type, delay }
 * Layer noise: { noise: true, f, t, d, g, delay, q, type }
 *   f/t = frekuensi filter awal/akhir, d = durasi (detik), g = gain.
 */

const SOUNDS = {
  /* ---------- UI ---------- */
  'ui-hover': [{ f: 1180, t: 1320, d: 0.03, g: 0.014, type: 'sine' }],
  'ui-click': [
    { f: 620, t: 760, d: 0.05, g: 0.032, type: 'triangle' },
    { f: 1240, d: 0.025, g: 0.01, type: 'sine', delay: 0.01 },
  ],
  'ui-confirm': [
    { f: 523.25, d: 0.07, g: 0.03, type: 'triangle' },
    { f: 783.99, d: 0.09, g: 0.028, type: 'triangle', delay: 0.06 },
    { f: 1046.5, d: 0.16, g: 0.022, type: 'sine', delay: 0.13 },
  ],
  'ui-back': [
    { f: 700, t: 560, d: 0.06, g: 0.026, type: 'triangle' },
    { f: 420, t: 300, d: 0.11, g: 0.022, type: 'sine', delay: 0.05 },
  ],
  'ui-toggle-on': [
    { f: 660, d: 0.05, g: 0.026, type: 'triangle' },
    { f: 990, d: 0.09, g: 0.024, type: 'sine', delay: 0.05 },
  ],
  'ui-toggle-off': [
    { f: 880, d: 0.05, g: 0.024, type: 'triangle' },
    { f: 560, d: 0.09, g: 0.022, type: 'sine', delay: 0.05 },
  ],
  'ui-pause': [
    { f: 540, t: 420, d: 0.08, g: 0.03, type: 'triangle' },
    { f: 320, d: 0.12, g: 0.024, type: 'sine', delay: 0.07 },
  ],
  'ui-resume': [
    { f: 420, t: 620, d: 0.07, g: 0.03, type: 'triangle' },
    { f: 880, d: 0.1, g: 0.022, type: 'sine', delay: 0.06 },
  ],
  'ui-record': [
    { f: 1046.5, d: 0.07, g: 0.03, type: 'triangle' },
    { f: 1318.5, d: 0.07, g: 0.028, type: 'triangle', delay: 0.06 },
    { f: 1568, d: 0.16, g: 0.024, type: 'sine', delay: 0.12 },
    { f: 2093, d: 0.2, g: 0.014, type: 'sine', delay: 0.2 },
  ],

  /* ---------- Snake: organik, lembut ---------- */
  'snake-turn': [{ f: 880, t: 780, d: 0.025, g: 0.012, type: 'triangle' }],
  'snake-eat': [
    { f: 520, t: 780, d: 0.07, g: 0.045, type: 'sine' },
    { f: 780, t: 1040, d: 0.1, g: 0.034, type: 'sine', delay: 0.06 },
  ],
  'snake-level': [
    { f: 660, d: 0.07, g: 0.03, type: 'triangle' },
    { f: 880, d: 0.07, g: 0.03, type: 'triangle', delay: 0.07 },
    { f: 1320, d: 0.15, g: 0.024, type: 'sine', delay: 0.14 },
  ],
  'snake-die': [
    { f: 340, t: 240, d: 0.14, g: 0.05, type: 'sawtooth' },
    { f: 240, t: 120, d: 0.2, g: 0.044, type: 'sawtooth', delay: 0.12 },
    { noise: true, f: 900, t: 200, d: 0.24, g: 0.026, delay: 0.18 },
  ],

  /* ---------- Tetris: chiptune tajam ---------- */
  'tetris-move': [{ f: 230, t: 200, d: 0.025, g: 0.016, type: 'square' }],
  'tetris-rotate': [
    { f: 660, d: 0.03, g: 0.02, type: 'square' },
    { f: 920, d: 0.04, g: 0.016, type: 'square', delay: 0.025 },
  ],
  'tetris-lock': [{ f: 170, t: 120, d: 0.055, g: 0.026, type: 'triangle' }],
  'tetris-drop': [
    { f: 220, t: 90, d: 0.12, g: 0.05, type: 'square' },
    { noise: true, f: 600, t: 160, d: 0.1, g: 0.028, delay: 0.01 },
  ],
  'tetris-line1': [
    { f: 660, d: 0.06, g: 0.03, type: 'square' },
    { f: 990, d: 0.12, g: 0.026, type: 'square', delay: 0.06 },
  ],
  'tetris-line2': [
    { f: 660, d: 0.06, g: 0.03, type: 'square' },
    { f: 880, d: 0.06, g: 0.028, type: 'square', delay: 0.06 },
    { f: 1320, d: 0.14, g: 0.024, type: 'square', delay: 0.12 },
  ],
  'tetris-line3': [
    { f: 660, d: 0.06, g: 0.03, type: 'square' },
    { f: 880, d: 0.06, g: 0.028, type: 'square', delay: 0.06 },
    { f: 1100, d: 0.06, g: 0.026, type: 'square', delay: 0.12 },
    { f: 1480, d: 0.16, g: 0.022, type: 'square', delay: 0.18 },
  ],
  'tetris-line4': [
    { f: 523.25, d: 0.07, g: 0.032, type: 'square' },
    { f: 659.25, d: 0.07, g: 0.03, type: 'square', delay: 0.07 },
    { f: 783.99, d: 0.07, g: 0.028, type: 'square', delay: 0.14 },
    { f: 1046.5, d: 0.22, g: 0.026, type: 'triangle', delay: 0.21 },
    { f: 2093, d: 0.26, g: 0.012, type: 'sine', delay: 0.28 },
  ],
  'tetris-level': [
    { f: 440, d: 0.06, g: 0.028, type: 'square' },
    { f: 660, d: 0.06, g: 0.026, type: 'square', delay: 0.06 },
    { f: 880, d: 0.06, g: 0.024, type: 'square', delay: 0.12 },
    { f: 1320, d: 0.16, g: 0.02, type: 'triangle', delay: 0.18 },
  ],
  'tetris-over': [
    { f: 300, t: 220, d: 0.16, g: 0.045, type: 'square' },
    { f: 220, t: 150, d: 0.16, g: 0.04, type: 'square', delay: 0.14 },
    { f: 150, t: 70, d: 0.34, g: 0.038, type: 'sawtooth', delay: 0.28 },
  ],

  /* ---------- Breakout: kenyal dan bening ---------- */
  'breakout-launch': [
    { f: 320, t: 640, d: 0.09, g: 0.03, type: 'triangle' },
    { f: 640, t: 900, d: 0.08, g: 0.02, type: 'sine', delay: 0.08 },
  ],
  'breakout-paddle': [{ f: 260, t: 330, d: 0.05, g: 0.03, type: 'sine' }],
  'breakout-brick-a': [
    { f: 720, t: 980, d: 0.055, g: 0.028, type: 'square' },
    { f: 1440, d: 0.03, g: 0.01, type: 'sine' },
  ],
  'breakout-brick-b': [
    { f: 820, t: 1120, d: 0.055, g: 0.028, type: 'square' },
    { f: 1640, d: 0.03, g: 0.01, type: 'sine' },
  ],
  'breakout-life': [
    { f: 240, t: 140, d: 0.18, g: 0.05, type: 'sawtooth' },
    { noise: true, f: 700, t: 180, d: 0.2, g: 0.024, delay: 0.02 },
  ],
  'breakout-level': [
    { f: 523.25, d: 0.08, g: 0.03, type: 'triangle' },
    { f: 659.25, d: 0.08, g: 0.028, type: 'triangle', delay: 0.08 },
    { f: 783.99, d: 0.08, g: 0.026, type: 'triangle', delay: 0.16 },
    { f: 1046.5, d: 0.2, g: 0.022, type: 'sine', delay: 0.24 },
  ],
  'breakout-over': [
    { f: 320, t: 220, d: 0.18, g: 0.05, type: 'sawtooth' },
    { f: 220, t: 110, d: 0.3, g: 0.04, type: 'sawtooth', delay: 0.15 },
  ],

  /* ---------- Space Shooter: laser retro ---------- */
  'shooter-shoot': [{ f: 1200, t: 320, d: 0.06, g: 0.018, type: 'square' }],
  'shooter-tink': [{ f: 1600, t: 900, d: 0.04, g: 0.02, type: 'square' }],
  'shooter-kill': [
    { noise: true, f: 1800, t: 200, d: 0.18, g: 0.045 },
    { f: 220, t: 80, d: 0.14, g: 0.038, type: 'square', delay: 0.01 },
  ],
  'shooter-wave': [
    { f: 440, d: 0.08, g: 0.03, type: 'triangle' },
    { f: 660, d: 0.08, g: 0.028, type: 'triangle', delay: 0.08 },
    { f: 880, d: 0.08, g: 0.026, type: 'triangle', delay: 0.16 },
    { f: 1320, d: 0.18, g: 0.022, type: 'sine', delay: 0.24 },
  ],
  'shooter-damage': [
    { f: 280, t: 110, d: 0.22, g: 0.055, type: 'sawtooth' },
    { noise: true, f: 1200, t: 200, d: 0.24, g: 0.036, delay: 0.01 },
  ],
  'shooter-over': [
    { f: 380, t: 190, d: 0.2, g: 0.05, type: 'sawtooth' },
    { f: 190, t: 70, d: 0.34, g: 0.044, type: 'sawtooth', delay: 0.16 },
    { noise: true, f: 900, t: 120, d: 0.4, g: 0.03, delay: 0.3 },
  ],

  /* ---------- 2048: kayu hangat ---------- */
  '2048-move': [{ f: 300, t: 260, d: 0.04, g: 0.018, type: 'sine' }],
  '2048-merge': [
    { f: 520, t: 660, d: 0.08, g: 0.03, type: 'triangle' },
    { f: 880, d: 0.1, g: 0.024, type: 'sine', delay: 0.05 },
  ],
  '2048-win': [
    { f: 523.25, d: 0.08, g: 0.032, type: 'triangle' },
    { f: 659.25, d: 0.08, g: 0.03, type: 'triangle', delay: 0.08 },
    { f: 783.99, d: 0.08, g: 0.028, type: 'triangle', delay: 0.16 },
    { f: 1046.5, d: 0.24, g: 0.026, type: 'sine', delay: 0.24 },
    { f: 1568, d: 0.26, g: 0.014, type: 'sine', delay: 0.32 },
  ],
  '2048-over': [
    { f: 392, t: 330, d: 0.14, g: 0.04, type: 'triangle' },
    { f: 330, t: 262, d: 0.18, g: 0.036, type: 'triangle', delay: 0.12 },
    { f: 262, t: 196, d: 0.3, g: 0.032, type: 'sine', delay: 0.24 },
  ],

  /* ---------- Memory: kaca dan lonceng ---------- */
  'memory-flip': [{ f: 900, t: 1080, d: 0.045, g: 0.02, type: 'triangle' }],
  'memory-match': [
    { f: 783.99, d: 0.08, g: 0.03, type: 'sine' },
    { f: 1046.5, d: 0.14, g: 0.026, type: 'sine', delay: 0.07 },
  ],
  'memory-miss': [{ f: 300, t: 235, d: 0.11, g: 0.024, type: 'sine' }],
  'memory-round': [
    { f: 659.25, d: 0.08, g: 0.03, type: 'sine' },
    { f: 880, d: 0.08, g: 0.028, type: 'sine', delay: 0.08 },
    { f: 1174.66, d: 0.18, g: 0.024, type: 'sine', delay: 0.16 },
  ],
  'memory-win': [
    { f: 523.25, d: 0.09, g: 0.03, type: 'sine' },
    { f: 659.25, d: 0.09, g: 0.028, type: 'sine', delay: 0.09 },
    { f: 783.99, d: 0.09, g: 0.026, type: 'sine', delay: 0.18 },
    { f: 1046.5, d: 0.16, g: 0.024, type: 'sine', delay: 0.27 },
    { f: 1568, d: 0.28, g: 0.014, type: 'sine', delay: 0.36 },
  ],
};

export const SOUND_NAMES = Object.freeze(Object.keys(SOUNDS));

/** Exposed for tests: returns a copy of the layer list for a cue. */
export function getSoundLayers(name) {
  return SOUNDS[name] ? SOUNDS[name].map((layer) => ({ ...layer })) : null;
}

let context = null;
let master = null;
let noiseBuffer = null;
let muted = storage.getSettings().muted;
let unlocked = false;
const listeners = new Set();

// The raw layer gains above are deliberately low so the bank stays readable.
// These multipliers bring the synthesised SFX up to a comfortable listening
// level; the compressor and soft-clip stage below act as a limiter.
const TONE_GAIN = 4.5;
const NOISE_GAIN = 3.5;

/**
 * Outputs a true stereo field: layers of one cue are spread gently left/right
 * (alternating with their order) so arpeggios sweep across both speakers.
 * A lone layer stays centred, and nothing is ever hard-panned.
 */
export function stereoPanFor(index, total, explicit) {
  if (typeof explicit === 'number' && Number.isFinite(explicit)) {
    return Math.max(-1, Math.min(1, explicit));
  }

  if (!(total > 1)) return 0;

  const spread = total > 2 ? 0.22 : 0.16;
  return index % 2 === 1 ? spread : -spread;
}

/** Gentle saturation above 0.9 so stacked cues can never clip the output. */
function makeSoftClipCurve() {
  const length = 2048;
  const knee = 0.9;
  const curve = new Float32Array(length);

  for (let i = 0; i < length; i += 1) {
    const x = (i / (length - 1)) * 2 - 1;
    const magnitude = Math.abs(x);

    if (magnitude <= knee) {
      curve[i] = x;
    } else {
      const over = (magnitude - knee) / (1 - knee);
      curve[i] = Math.sign(x) * (knee + Math.tanh(over) * (1 - knee));
    }
  }

  return curve;
}

function ensureContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;

  if (!context) {
    try {
      context = new Ctor();
      master = context.createGain();
      // Push the short SFX near full scale; the limiter below keeps peaks safe.
      master.gain.value = 4.5;

      // Make sure the device output is actually stereo; a mono destination can
      // collapse everything onto one speaker on some systems.
      try {
        if (context.destination.maxChannelCount >= 2) {
          context.destination.channelCount = 2;
          context.destination.channelCountMode = 'explicit';
          context.destination.channelInterpretation = 'speakers';
        }
      } catch {
        // Some browsers disallow reconfiguring the destination; ignore.
      }

      const chain = [master];

      if (typeof context.createDynamicsCompressor === 'function') {
        const compressor = context.createDynamicsCompressor();
        compressor.threshold.value = -1.5;
        compressor.knee.value = 3;
        compressor.ratio.value = 16;
        compressor.attack.value = 0.001;
        compressor.release.value = 0.1;
        chain.push(compressor);
      }

      if (typeof context.createWaveShaper === 'function') {
        const shaper = context.createWaveShaper();
        shaper.curve = makeSoftClipCurve();
        shaper.oversample = '2x';
        chain.push(shaper);
      }

      // Centre the whole mix in a stereo stage so output is always 2 channels.
      if (typeof context.createStereoPanner === 'function') {
        const stage = context.createStereoPanner();
        stage.pan.value = 0;
        stage.channelCount = 2;
        stage.channelCountMode = 'explicit';
        stage.channelInterpretation = 'speakers';
        chain.push(stage);
      }

      for (let i = 0; i < chain.length - 1; i += 1) chain[i].connect(chain[i + 1]);
      chain[chain.length - 1].connect(context.destination);
    } catch {
      context = null;
      master = null;
      return null;
    }
  }

  if (context.state === 'suspended') {
    context.resume().catch(() => {});
  }
  return context;
}

function getNoiseBuffer(ctx) {
  if (!noiseBuffer || noiseBuffer.sampleRate !== ctx.sampleRate) {
    const length = Math.floor(ctx.sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuffer;
}

/** Route a finished layer into the mono bus, optionally placed in the stereo field. */
function connectLayer(ctx, node, pan) {
  if (pan && typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan;
    node.connect(panner);
    panner.connect(master);
    return;
  }
  node.connect(master);
}

function playTone(
  ctx,
  { f, t = f, d = 0.1, g = 0.05, type = 'sine', delay = 0, attack = 0.012 },
  pan = 0,
) {
  const start = ctx.currentTime + delay;
  const fadeIn = Math.min(attack, d * 0.4);
  const level = Math.min(0.9, g * TONE_GAIN);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(f, start);
  if (t !== f) osc.frequency.exponentialRampToValueAtTime(Math.max(1, t), start + d);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + fadeIn);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + d);

  osc.connect(gain);
  connectLayer(ctx, gain, pan);
  osc.start(start);
  osc.stop(start + d + 0.03);
}

function playNoise(
  ctx,
  { f = 1000, t = f, d = 0.1, g = 0.04, delay = 0, q = 0.9, type = 'lowpass' },
  pan = 0,
) {
  const start = ctx.currentTime + delay;
  const level = Math.min(0.7, g * NOISE_GAIN);
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  source.buffer = getNoiseBuffer(ctx);
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f, start);
  if (t !== f) filter.frequency.exponentialRampToValueAtTime(Math.max(20, t), start + d);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), start + Math.min(0.01, d * 0.4));
  gain.gain.exponentialRampToValueAtTime(0.0001, start + d);

  source.connect(filter);
  filter.connect(gain);
  connectLayer(ctx, gain, pan);
  source.start(start);
  source.stop(start + d + 0.02);
}

export const audio = {
  play(name) {
    if (muted) return;
    const layers = SOUNDS[name];
    if (!layers) return;

    const ctx = ensureContext();
    if (!ctx) return;

    layers.forEach((layer, index) => {
      const pan = stereoPanFor(index, layers.length, layer.pan);
      if (layer.noise) playNoise(ctx, layer, pan);
      else playTone(ctx, layer, pan);
    });
  },

  isMuted() {
    return muted;
  },

  /** True once the user has interacted, so hover cues can stay silent before that. */
  isUnlocked() {
    return unlocked;
  },

  setMuted(next) {
    muted = Boolean(next);
    storage.setSetting('muted', muted);
    listeners.forEach((fn) => fn(muted));
    return muted;
  },

  toggleMuted() {
    return audio.setMuted(!muted);
  },

  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /** Browsers require a user gesture before audio may start. */
  unlock() {
    unlocked = true;
    ensureContext();
  },
};
