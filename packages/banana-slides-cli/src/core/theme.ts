import { synthesizeDesignSystem } from '../knowledge/design-system.js';
import type { BulletStyle, DeckSpec } from '../types/deck-core.js';
import type { ResolvedMotionConfig } from '../types/motion.js';
import { cleanHex, isDarkColor, pickOnColor } from './color.js';
import { ensureFontStack } from './fonts.js';

const CLEAN_BULLET_PRESETS = new Set([
  'corporate-board',
  'mba-case',
  'academic',
  'editorial',
  'minimalist',
  'keynote-seminar',
  'tactile-diagram',
  'studio-clay',
]);

export function resolveDefaultBulletStyle(motion: ResolvedMotionConfig): BulletStyle {
  const cleanId = motion.id.replace(/^custom-/, '');
  return CLEAN_BULLET_PRESETS.has(cleanId) ? 'clean' : 'cards';
}

export interface RenderedTheme {
  background: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
  headingFont: string;
  bodyFont: string;
  isDark: boolean;
  onPrimary: '#FFFFFF' | '#090D16';
  onAccent: '#FFFFFF' | '#090D16';
}

/**
 * Resolves the active DeckSpec + ResolvedMotionConfig palette and zero-install fonts,
 * guaranteeing single source of truth across Validate, HTML5, and PPTX renderers.
 */
export function resolveDeckTheme(
  deck: DeckSpec,
  motion: ResolvedMotionConfig,
): RenderedTheme {
  const ds = deck.theme?.designQuery
    ? synthesizeDesignSystem(deck.theme.designQuery, {
        slides: deck.slides.length,
        motion: motion.id,
      })
    : undefined;

  const background = cleanHex(deck.theme?.background ?? ds?.palette.background, motion.suggestedPalette.background);
  const surface = cleanHex(deck.theme?.surface ?? ds?.palette.surface, motion.suggestedPalette.surface);
  const primary = cleanHex(deck.theme?.primary ?? ds?.palette.primary, motion.suggestedPalette.primary);
  const accent = cleanHex(deck.theme?.accent ?? ds?.palette.accent, motion.suggestedPalette.accent);
  const text = cleanHex(deck.theme?.text ?? ds?.palette.text, motion.suggestedPalette.text);
  const muted = cleanHex(deck.theme?.muted ?? ds?.palette.muted, motion.suggestedPalette.muted);

  return {
    background,
    surface,
    primary,
    accent,
    text,
    muted,
    headingFont: ensureFontStack(
      deck.theme?.headingFont ?? ds?.typography.headingFont ?? motion.visualAtmosphere.headingFontFallback,
    ),
    bodyFont: ensureFontStack(
      deck.theme?.bodyFont ?? ds?.typography.bodyFont ?? motion.visualAtmosphere.bodyFontFallback,
    ),
    isDark: isDarkColor(background),
    onPrimary: pickOnColor(primary),
    onAccent: pickOnColor(accent),
  };
}
