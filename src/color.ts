/** Convert a #rrggbb hex string into [hue (0-360), saturation (0-100), lightness (0-100)]. */
export function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h =
      (mx === r
        ? (g - b) / d + (g < b ? 6 : 0)
        : mx === g
          ? (b - r) / d + 2
          : (r - g) / d + 4) * 60;
  }
  return [h, s * 100, l * 100];
}

/** Map the brush/size slider (4-80) to sticker diameter in canvas pixels (64-520). */
export function stSize(size: number): number {
  return 40 + size * 6;
}

/** Map the brush/size slider (4-80) to hair dryer radius in canvas pixels. */
export function dryerR(size: number): number {
  return 40 + size * 0.7;
}
