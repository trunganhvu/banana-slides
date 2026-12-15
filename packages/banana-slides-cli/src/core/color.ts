/**
 * Pure color math, WCAG 2.1 contrast helpers, accessible foreground color picker,
 * and perceptual chart palette deduplication shared across HTML5, PPTX, Knowledge, and Validator.
 */

export function cleanHex(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const match = value.match(/#[0-9a-fA-F]{6}/);
  return match ? match[0].toUpperCase() : fallback;
}

export function hexNoHash(color: string, fallback = '38BDF8'): string {
  const match = color.trim().match(/^#?([0-9a-fA-F]{6})$/);
  return match ? match[1]!.toUpperCase() : fallback;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const match = hex.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return null;
  const intVal = Number.parseInt(match[1]!, 16);
  return [(intVal >> 16) & 0xff, (intVal >> 8) & 0xff, intVal & 0xff];
}

function linearizeChannel(channel255: number): number {
  const srgb = channel255 / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const rgb = parseHexRgb(hex);
  if (!rgb) return 0;
  const [r, g, b] = rgb;
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

/**
 * Computes WCAG 2.1 contrast ratio in range 1..21 between two #RRGGBB colors.
 */
export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function isDarkColor(hex: string, threshold = 0.28): boolean {
  return relativeLuminance(hex) < threshold;
}

/**
 * Selects the highest-contrast accessible foreground (#FFFFFF or #090D16) on a solid fill.
 */
export function pickOnColor(bgHex: string): '#FFFFFF' | '#090D16' {
  const whiteCr = contrastRatio('#FFFFFF', bgHex);
  const darkCr = contrastRatio('#090D16', bgHex);
  return whiteCr >= darkCr ? '#FFFFFF' : '#090D16';
}

/**
 * Weighted Euclidean RGB perceptual distance (redmean approximation, 0..~765).
 */
export function colorDistance(hexA: string, hexB: string): number {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a || !b) return 999;
  const rMean = (a[0] + b[0]) / 2;
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rMean) / 256) * db * db,
  );
}

const CHART_BACKUP_POOL = [
  '#2563EB',
  '#10B981',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#E11D48',
  '#14B8A6',
  '#D97706',
  '#6366F1',
  '#84CC16',
];

/**
 * Builds a visually distinct chart palette, skipping duplicate or near-identical hues
 * (prevents e.g. #F59E0B repeating twice or #F5C518 next to #F59E0B in pie/donut charts).
 */
export function dedupeChartPalette(
  seedColors: string[],
  fallbacks: string[] = CHART_BACKUP_POOL,
  targetCount = 6,
  minDistance = 88,
): string[] {
  const result: string[] = [];
  const pushIfDistinct = (rawHex: string, threshold: number) => {
    const hex = cleanHex(rawHex, '');
    if (!hex) return;
    if (result.some((existing) => existing === hex || colorDistance(existing, hex) < threshold)) {
      return;
    }
    result.push(hex);
  };

  for (const c of seedColors) {
    pushIfDistinct(c, minDistance);
  }
  for (const c of [...fallbacks, ...CHART_BACKUP_POOL]) {
    if (result.length >= targetCount) break;
    pushIfDistinct(c, minDistance);
  }
  // Relax threshold if caller asks for more distinct colors than fit at full distance
  if (result.length < targetCount) {
    for (const c of [...fallbacks, ...CHART_BACKUP_POOL]) {
      if (result.length >= targetCount) break;
      pushIfDistinct(c, 32);
    }
  }
  return result.length > 0 ? result : ['#2563EB', '#10B981', '#F59E0B', '#EC4899'];
}
