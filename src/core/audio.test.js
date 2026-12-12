import { describe, expect, it } from 'vitest';
import { SOUND_NAMES, getSoundLayers, stereoPanFor } from './audio.js';

const REQUIRED = {
  ui: [
    'ui-hover',
    'ui-click',
    'ui-confirm',
    'ui-back',
    'ui-toggle-on',
    'ui-toggle-off',
    'ui-pause',
    'ui-resume',
    'ui-record',
  ],
  snake: ['snake-turn', 'snake-eat', 'snake-level', 'snake-die'],
  tetris: [
    'tetris-move',
    'tetris-rotate',
    'tetris-lock',
    'tetris-drop',
    'tetris-line1',
    'tetris-line2',
    'tetris-line3',
    'tetris-line4',
    'tetris-level',
    'tetris-over',
  ],
  breakout: [
    'breakout-launch',
    'breakout-paddle',
    'breakout-brick-a',
    'breakout-brick-b',
    'breakout-life',
    'breakout-level',
    'breakout-over',
  ],
  shooter: [
    'shooter-shoot',
    'shooter-tink',
    'shooter-kill',
    'shooter-wave',
    'shooter-damage',
    'shooter-over',
  ],
  p2048: ['2048-move', '2048-merge', '2048-win', '2048-over'],
  memory: ['memory-flip', 'memory-match', 'memory-miss', 'memory-round', 'memory-win'],
};

describe('sound cues', () => {
  it('ships a distinct cue set for the UI and every game', () => {
    for (const [group, names] of Object.entries(REQUIRED)) {
      for (const name of names) {
        expect(SOUND_NAMES, `${group} is missing ${name}`).toContain(name);
      }
    }
  });

  it('has no duplicate cue names', () => {
    expect(new Set(SOUND_NAMES).size).toBe(SOUND_NAMES.length);
  });

  it('defines valid layer parameters for every cue', () => {
    for (const name of SOUND_NAMES) {
      const layers = getSoundLayers(name);
      expect(layers, name).toBeInstanceOf(Array);
      expect(layers.length, name).toBeGreaterThan(0);

      for (const layer of layers) {
        expect(layer.d, `${name} duration`).toBeGreaterThan(0);
        expect(layer.d, `${name} duration`).toBeLessThanOrEqual(1);
        expect(layer.g, `${name} gain`).toBeGreaterThan(0);
        expect(layer.g, `${name} gain`).toBeLessThan(0.2);
        expect(layer.delay ?? 0, `${name} delay`).toBeGreaterThanOrEqual(0);

        if (layer.noise) {
          expect(layer.f, `${name} filter start`).toBeGreaterThan(0);
          if (layer.t !== undefined) expect(layer.t, `${name} filter end`).toBeGreaterThan(0);
        } else {
          expect(layer.f, `${name} start frequency`).toBeGreaterThan(0);
          if (layer.t !== undefined) expect(layer.t, `${name} end frequency`).toBeGreaterThan(0);
          expect(typeof layer.type, `${name} oscillator type`).toBe('string');
        }
      }
    }
  });

  it('returns a defensive copy so callers cannot mutate the bank', () => {
    const first = getSoundLayers('ui-click');
    first[0].g = 99;
    expect(getSoundLayers('ui-click')[0].g).not.toBe(99);
  });

  it('returns null for unknown cues', () => {
    expect(getSoundLayers('tidak-ada')).toBeNull();
  });

  it('spreads multi-layer cues across both channels without hard panning', () => {
    expect(stereoPanFor(0, 1)).toBe(0);
    expect(stereoPanFor(0, 4)).toBeLessThan(0);
    expect(stereoPanFor(1, 4)).toBeGreaterThan(0);
    expect(stereoPanFor(2, 4)).toBeLessThan(0);

    for (let index = 0; index < 6; index += 1) {
      for (const total of [2, 3, 4, 5]) {
        const pan = stereoPanFor(index, total);
        expect(Math.abs(pan), `pan ${index}/${total}`).toBeLessThanOrEqual(0.25);
      }
    }
  });

  it('respects an explicit per-layer pan and clamps it', () => {
    expect(stereoPanFor(0, 4, 0)).toBe(0);
    expect(stereoPanFor(0, 4, 0.4)).toBe(0.4);
    expect(stereoPanFor(0, 4, -3)).toBe(-1);
    expect(stereoPanFor(0, 4, 3)).toBe(1);
  });
});
