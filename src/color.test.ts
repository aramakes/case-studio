import { describe, expect, it } from 'vitest';
import { dryerR, hexToHsl, stSize } from './color.ts';
import { BASES, STICKERS, SWATCHES, TOOLS } from './constants.ts';

describe('color and sizing helpers', () => {
  it('converts primary red, white, black, and accent hex to HSL', () => {
    expect(hexToHsl('#ff0000')).toEqual([0, 100, 50]);
    expect(hexToHsl('#ffffff')).toEqual([0, 0, 100]);
    expect(hexToHsl('#000000')).toEqual([0, 0, 0]);

    const [h, s, l] = hexToHsl('#ff3d7f');
    expect(h).toBeCloseTo(339.6, 0);
    expect(s).toBe(100);
    expect(l).toBeCloseTo(62, 0);
  });

  it('maps slider bounds (4..80) to sticker diameter and dryer radius', () => {
    expect(stSize(4)).toBe(64);
    expect(stSize(80)).toBe(520);
    expect(dryerR(4)).toBeCloseTo(42.8, 5);
    expect(dryerR(80)).toBeCloseTo(96, 5);
  });
});

describe('studio catalog constants', () => {
  it('defines 8 tools with unique ids and shortcut keys', () => {
    expect(TOOLS).toHaveLength(8);
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(8);
    expect(new Set(TOOLS.map((t) => t.key)).size).toBe(8);
  });

  it('includes lilac and clear bases, rainbow swatch, and stickers', () => {
    expect(BASES.lilac).toBeDefined();
    expect(BASES.clear).toBeDefined();
    expect(SWATCHES).toContain('RAINBOW');
    expect(STICKERS.length).toBeGreaterThan(100);
  });
});
