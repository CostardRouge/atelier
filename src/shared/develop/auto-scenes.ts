/**
 * Synthetic SCENES for Auto's golden tests — pictures built from a few regions
 * of colour, each the case a naive Auto gets wrong (measured 2026-12-06, when
 * Auto tone wrote per-channel levels: foliage and sky went 0 → 43 % clipped,
 * a sunset 12 → 50 %, snow turned grey, a night was lifted to murk).
 *
 * Deterministic (a seeded generator, no `Math.random`), RGBA bytes as a
 * canvas would hand them. Imported by specs only.
 */

/** One region of a scene: its share of the frame, its colour (encoded 0..1), its noise and its tonal spread. */
export interface SceneRegion {
  share: number;
  rgb: readonly [number, number, number];
  /** Per-channel noise, encoded. */
  jitter: number;
  /** Spread of the region's brightness around its colour, as a ratio. */
  spread?: number;
}

export type SceneName = 'flatWarm' | 'sunset' | 'snow' | 'night' | 'backlit' | 'foliage' | 'fog' | 'underexposed';

export const SCENES: Readonly<Record<SceneName, readonly SceneRegion[]>> = {
  /** A flat, warm capture: the control — Auto should open it up. */
  flatWarm: [{ share: 1, rgb: [0.55, 0.45, 0.36], jitter: 0.04, spread: 0.25 }],
  /** A sunset: the sky's RED sits near white while its luminance says mid-grey. */
  sunset: [
    { share: 0.35, rgb: [0.97, 0.55, 0.22], jitter: 0.02, spread: 0.06 },
    { share: 0.15, rgb: [0.85, 0.35, 0.2], jitter: 0.02, spread: 0.08 },
    { share: 0.5, rgb: [0.2, 0.15, 0.14], jitter: 0.03, spread: 0.4 },
  ],
  /** Snow: bright ON PURPOSE, with its blacks already black. */
  snow: [
    { share: 0.75, rgb: [0.86, 0.89, 0.94], jitter: 0.02, spread: 0.05 },
    { share: 0.2, rgb: [0.55, 0.6, 0.68], jitter: 0.03, spread: 0.2 },
    { share: 0.05, rgb: [0.15, 0.13, 0.12], jitter: 0.02, spread: 0.3 },
  ],
  /** A night under sodium lamps: dark ON PURPOSE, with its lamps already at white. */
  night: [
    { share: 0.85, rgb: [0.06, 0.06, 0.09], jitter: 0.015, spread: 0.6 },
    { share: 0.12, rgb: [0.35, 0.22, 0.1], jitter: 0.03, spread: 0.4 },
    { share: 0.03, rgb: [1.0, 0.75, 0.35], jitter: 0.02 },
  ],
  /** A subject against a bright sky: the sky owns the median, the subject is the picture. */
  backlit: [
    { share: 0.45, rgb: [0.18, 0.15, 0.13], jitter: 0.03, spread: 0.3 },
    { share: 0.45, rgb: [0.62, 0.78, 0.96], jitter: 0.02, spread: 0.05 },
    { share: 0.1, rgb: [0.97, 0.97, 0.95], jitter: 0.01 },
  ],
  /** Foliage and sky, flat: colourful already — a stretch must not make it more so. */
  foliage: [
    { share: 0.5, rgb: [0.28, 0.5, 0.2], jitter: 0.03, spread: 0.2 },
    { share: 0.4, rgb: [0.4, 0.58, 0.78], jitter: 0.02, spread: 0.08 },
    { share: 0.1, rgb: [0.62, 0.42, 0.32], jitter: 0.03, spread: 0.15 },
  ],
  /** Fog: nearly grey, narrow, bright-ish. */
  fog: [{ share: 1, rgb: [0.6, 0.62, 0.64], jitter: 0.02, spread: 0.12 }],
  /** A frame a stop and a half under: room at the top, which a night does not have. */
  underexposed: [
    { share: 0.6, rgb: [0.16, 0.2, 0.14], jitter: 0.02, spread: 0.3 },
    { share: 0.4, rgb: [0.3, 0.36, 0.44], jitter: 0.02, spread: 0.15 },
  ],
};

/** A scene as RGBA bytes, `pixels` of them, the same every time. */
export function sceneRgba(name: SceneName, pixels = 16000): Uint8ClampedArray {
  let seed = 777;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const gauss = () => {
    let s = 0;
    for (let i = 0; i < 6; i += 1) s += rnd();
    return (s - 3) / Math.sqrt(0.5);
  };
  const out = new Uint8ClampedArray(pixels * 4);
  let i = 0;
  for (const region of SCENES[name]) {
    const count = Math.round(region.share * pixels);
    for (let j = 0; j < count && i < pixels; j += 1, i += 1) {
      const lum = (region.spread ?? 0) * gauss();
      for (let c = 0; c < 3; c += 1) {
        out[i * 4 + c] = Math.round(255 * Math.max(0, Math.min(1, region.rgb[c] * (1 + lum) + region.jitter * gauss())));
      }
      out[i * 4 + 3] = 255;
    }
  }
  // A rounding remainder is filled with the first pixel rather than left transparent black.
  for (; i < pixels; i += 1) out.set(out.subarray(0, 4), i * 4);
  return out;
}
