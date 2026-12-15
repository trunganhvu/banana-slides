/**
 * Leaf font stack module (zero internal dependencies) providing zero-install,
 * Vietnamese-safe OS-default font stacks for HTML5 and PowerPoint.
 */

export const SYSTEM_FONT_SANS =
  '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
export const SYSTEM_FONT_SERIF =
  'Cambria, "Times New Roman", Georgia, serif';
export const SYSTEM_FONT_MONO =
  'Consolas, "Cascadia Mono", ui-monospace, "Courier New", monospace';
export const SYSTEM_FONT_DISPLAY =
  '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

/**
 * Resolves a zero-install OS-default font stack based on typography role/category.
 * Splits compound categories (e.g. "Display Serif + Sans + Mono") by role so
 * serif headings never receive Consolas!
 */
export function resolveSystemFontStack(
  categoryHint?: string,
  role: 'heading' | 'body' = 'body',
): string {
  const raw = (categoryHint ?? '').trim();
  if (!raw) return SYSTEM_FONT_SANS;

  const parts = raw
    .split(/[+/|]/)
    .map((p) => p.trim())
    .filter(Boolean);
  const scoped =
    parts.length >= 2
      ? role === 'heading'
        ? parts[0]!
        : parts[1]!
      : raw;

  const lower = scoped.toLowerCase();
  if (/\bmono\b|consolas|courier|jetbrains|fira code|code/.test(lower)) {
    return SYSTEM_FONT_MONO;
  }
  if (/\bserif\b|merriweather|playfair|lora|cambria|georgia|garamond|fraunces|cinzel|baskerville|crimson|calistoga|cormorant|palatino/.test(lower)) {
    return SYSTEM_FONT_SERIF;
  }
  if (/\bdisplay\b|trebuchet|impact|bangers|fredoka|syne|orbitron/.test(lower)) {
    return role === 'heading' ? SYSTEM_FONT_DISPLAY : SYSTEM_FONT_SANS;
  }
  return SYSTEM_FONT_SANS;
}

/**
 * Appends safe Vietnamese-capable CSS generic fallbacks to explicit custom font names
 * while passing pre-qualified OS-default stacks straight through.
 */
export function ensureFontStack(font?: string, category?: string): string {
  const trimmed = (font ?? '').trim();
  if (!trimmed) return SYSTEM_FONT_SANS;
  if (/\b(sans-serif|serif|monospace|system-ui)\b/i.test(trimmed)) {
    return trimmed;
  }

  const normalizedFont =
    !trimmed.includes(',') && /\s/.test(trimmed) && !/^["']/.test(trimmed)
      ? `"${trimmed}"`
      : trimmed;

  const hint = `${category ?? ''} ${trimmed}`;
  if (/\bmono\b|consolas|courier|jetbrains|fira code/i.test(hint)) {
    return `${normalizedFont}, "Consolas", monospace`;
  }
  if (/\bserif\b|merriweather|playfair|lora|cambria|georgia|garamond|fraunces|cinzel|baskerville|crimson/i.test(hint)) {
    return `${normalizedFont}, "Cambria", "Times New Roman", serif`;
  }
  return `${normalizedFont}, "Segoe UI", "Inter", system-ui, sans-serif`;
}

/**
 * Maps any CSS/web font family list strictly to a pre-installed OS font with crisp
 * Vietnamese diacritics support for PPTX export.
 */
export function mapPptxFontFamily(fontStack: string): string {
  const tokens = fontStack
    .split(',')
    .map((t) => t.replace(/["']/g, '').trim())
    .filter(Boolean);

  const installedSafe = new Map<string, string>([
    ['segoe ui', 'Segoe UI'],
    ['calibri', 'Calibri'],
    ['cambria', 'Cambria'],
    ['georgia', 'Georgia'],
    ['arial', 'Arial'],
    ['trebuchet ms', 'Trebuchet MS'],
    ['consolas', 'Consolas'],
    ['courier new', 'Courier New'],
    ['palatino linotype', 'Palatino Linotype'],
    ['times new roman', 'Times New Roman'],
    ['tahoma', 'Tahoma'],
    ['verdana', 'Verdana'],
  ]);

  const first = tokens[0]?.toLowerCase() ?? '';
  const direct = installedSafe.get(first);
  if (direct) return direct;

  const joined = fontStack.toLowerCase();
  if (/\bmono\b|consolas|courier|jetbrains|fira code|ibm plex mono|press start/.test(joined)) {
    return 'Consolas';
  }
  if (/\bserif\b|georgia|cambria|palatino|merriweather|playfair|lora|garamond|fraunces|cinzel|cormorant|calistoga/.test(joined)) {
    return 'Cambria';
  }
  if (/trebuchet|impact|bangers|fredoka|syne|orbitron|arial black/.test(joined)) {
    return 'Trebuchet MS';
  }
  return 'Segoe UI';
}
