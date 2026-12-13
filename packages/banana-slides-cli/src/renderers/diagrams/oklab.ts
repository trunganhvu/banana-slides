/**
 * Pure-TypeScript OKLab color space math (Bjorn Ottosson's formulation).
 *
 * Used to pre-bake perceptual OKLab color blends directly into flat `#RRGGBB`
 * hex SVG attributes so generated illustrations render identically across every
 * browser, Figma, Illustrator, PowerPoint, and Print-to-PDF engine — with ZERO
 * runtime dependency on CSS `color-mix(in oklab, ...)`.
 */

export interface RgbColor {
  r: number; // 0..1
  g: number; // 0..1
  b: number; // 0..1
}

export interface OklabColor {
  L: number;
  a: number;
  b: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function srgbToLinear(c: number): number {
  const x = clamp01(c);
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(c: number): number {
  const x = clamp01(c);
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
}

export function hexToRgb(hex: string): RgbColor {
  const match = hex.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return { r: 0.5, g: 0.5, b: 0.5 };
  const v = Number.parseInt(match[1]!, 16);
  return {
    r: ((v >> 16) & 0xff) / 255,
    g: ((v >> 8) & 0xff) / 255,
    b: (v & 0xff) / 255,
  };
}

export function rgbToHex(rgb: RgbColor): string {
  const toByte = (c: number) =>
    Math.round(clamp01(c) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toByte(rgb.r)}${toByte(rgb.g)}${toByte(rgb.b)}`;
}

export function srgbToOklab(rgb: RgbColor): OklabColor {
  const r = srgbToLinear(rgb.r);
  const g = srgbToLinear(rgb.g);
  const b = srgbToLinear(rgb.b);

  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;

  const l_ = Math.cbrt(l);
  const m_ = Math.cbrt(m);
  const s_ = Math.cbrt(s);

  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_,
  };
}

export function oklabToSrgb(lab: OklabColor): RgbColor {
  const l_ = lab.L + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const m_ = lab.L - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const s_ = lab.L - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;

  return {
    r: linearToSrgb(r),
    g: linearToSrgb(g),
    b: linearToSrgb(b),
  };
}

/**
 * Perceptually mixes `hexA` (weight `weightA` in 0..1) with `hexB` (weight `1 - weightA`)
 * in OKLab space, returning a flat `#rrggbb` hex string.
 */
export function mixOklabHex(hexA: string, hexB: string, weightA: number): string {
  const w = clamp01(weightA);
  if (w >= 0.999) return rgbToHex(hexToRgb(hexA));
  if (w <= 0.001) return rgbToHex(hexToRgb(hexB));
  const labA = srgbToOklab(hexToRgb(hexA));
  const labB = srgbToOklab(hexToRgb(hexB));
  return rgbToHex(
    oklabToSrgb({
      L: labA.L * w + labB.L * (1 - w),
      a: labA.a * w + labB.a * (1 - w),
      b: labA.b * w + labB.b * (1 - w),
    }),
  );
}
