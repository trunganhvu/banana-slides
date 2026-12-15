import {
  cleanHex,
  contrastRatio,
  ensureFontStack,
  relativeLuminance,
  resolveSystemFontStack,
} from '../core/index.js';
import { resolveMotion } from '../motion/resolver.js';
import type { DesignSystemRecommendation } from '../types/knowledge.js';
import { searchKnowledge } from './catalog.js';
import { synthesizeVisualDirection } from './visual-brief.js';
import { routeVisualTopic } from './visual-router.js';

export { contrastRatio, ensureFontStack, relativeLuminance };

const NON_LATIN_TYPO_RE = /\b(chinese|japanese|korean|arabic|hindi|thai|devanagari|noto sans (sc|tc|jp|kr|arabic|thai|devanagari))\b/i;
const EXPLICIT_SCRIPT_QUERY_RE = /\b(chinese|japanese|korean|arabic|hindi|thai|cjk|noto sans (sc|tc|jp|kr))\b/i;
const CONSUMER_MISMATCH_RE = /\b(bitcoin|defi|crypto|nft|avatar generator|photo & avatar|zero interface|dating|wedding|kids|toddler|arcade|board game|meme|sticker|flashcard)\b/i;
const BUSINESS_PITCH_QUERY_RE = /\b(pitch|startup|saas|b2b|enterprise|fundraising|investor|seed|series [abc]|fintech|boardroom|quarterly|qbr|strategy|bao cao|khoi nghiep|goi von|doanh nghiep)\b/i;

function isContrastSafePalette(candidate: {
  text: string;
  background: string;
  surface: string;
  primary: string;
}): boolean {
  return (
    contrastRatio(candidate.text, candidate.background) >= 4.5 &&
    contrastRatio(candidate.text, candidate.surface) >= 4.5 &&
    contrastRatio(candidate.primary, candidate.background) >= 3.0 &&
    contrastRatio(candidate.primary, candidate.surface) >= 3.0
  );
}

/**
 * Synthesizes an opinionated, deterministic presentation Design System from any
 * topic/industry query using all bundled UI/UX Pro Max + Slide Strategy datasets.
 * Zero LLM calls required — designed to be invoked by LLMs, CLI users, or SDK code.
 */
export function synthesizeDesignSystem(
  query: string,
  options: { slides?: number; motion?: string } = {},
): DesignSystemRecommendation {
  const slideCount = Math.max(3, Math.min(40, options.slides ?? 10));

  const resolvedMotion = resolveMotion(options.motion || query);
  const isExecutiveContext =
    resolvedMotion.category === 'corporate' ||
    resolvedMotion.category === 'academic' ||
    resolvedMotion.id === 'keynote-seminar' ||
    BUSINESS_PITCH_QUERY_RE.test(query);
  const wantsExplicitNonLatin = EXPLICIT_SCRIPT_QUERY_RE.test(query);

  const colorMatches = searchKnowledge(query, { domain: 'color', limit: 6 }).matches;
  const styleMatches = searchKnowledge(query, { domain: 'style', limit: 6 }).matches;
  const typoMatches = searchKnowledge(query, { domain: 'typography', limit: 8 }).matches;
  const strategyHit = searchKnowledge(query, { domain: 'slide-strategy', limit: 1 }).matches[0]?.row;
  const layoutHits = searchKnowledge(query, { domain: 'slide-layout', limit: 4 }).matches;
  const chartHits = searchKnowledge(query, { domain: 'slide-chart', limit: 3 }).matches;
  const copyHit = searchKnowledge(query, { domain: 'slide-copy', limit: 1 }).matches[0]?.row;
  const reasoningHit = searchKnowledge(query, { domain: 'reasoning', limit: 1 }).matches[0]?.row;
  const uxHits = searchKnowledge(query, { domain: 'ux', limit: 3 }).matches;

  const validColorMatch = colorMatches.find((m) => {
    const row = m.row;
    const label = `${row['Product Type'] ?? ''} ${row['Notes'] ?? ''}`;
    if (isExecutiveContext && CONSUMER_MISMATCH_RE.test(label)) {
      return false;
    }
    const candidate = {
      background: cleanHex(row['Background'], resolvedMotion.suggestedPalette.background),
      surface: cleanHex(row['Card'], resolvedMotion.suggestedPalette.surface),
      primary: cleanHex(row['Primary'], resolvedMotion.suggestedPalette.primary),
      text: cleanHex(row['Foreground'], resolvedMotion.suggestedPalette.text),
    };
    return isContrastSafePalette(candidate);
  });
  const colorHit = validColorMatch?.row;

  const styleHit = (
    isExecutiveContext
      ? styleMatches.find((m) => !CONSUMER_MISMATCH_RE.test(`${m.title} ${m.row['Best For'] ?? ''} ${m.row['Keywords'] ?? ''}`))
      : styleMatches[0]
  )?.row;

  const typoHit = (
    wantsExplicitNonLatin
      ? typoMatches[0]
      : typoMatches.find((m) => !NON_LATIN_TYPO_RE.test(`${m.title} ${m.row['Best For'] ?? ''} ${m.row['Heading Font'] ?? ''} ${m.row['Body Font'] ?? ''}`))
  )?.row;

  const palette = {
    name: colorHit?.['Product Type'] || resolvedMotion.name,
    primary: cleanHex(colorHit?.['Primary'], resolvedMotion.suggestedPalette.primary),
    secondary: cleanHex(colorHit?.['Secondary'], resolvedMotion.suggestedPalette.surface),
    accent: cleanHex(colorHit?.['Accent'], resolvedMotion.suggestedPalette.accent),
    background: cleanHex(colorHit?.['Background'], resolvedMotion.suggestedPalette.background),
    surface: cleanHex(colorHit?.['Card'], resolvedMotion.suggestedPalette.surface),
    text: cleanHex(colorHit?.['Foreground'], resolvedMotion.suggestedPalette.text),
    muted: cleanHex(colorHit?.['Muted Foreground'], resolvedMotion.suggestedPalette.muted),
    notes: colorHit?.['Notes'] || undefined,
  };

  const categoryHint = typoHit?.['Category'];
  const typography = {
    pairingName: typoHit?.['Font Pairing Name'] || `${resolvedMotion.name} System Typography`,
    headingFont: typoHit
      ? resolveSystemFontStack(categoryHint || resolvedMotion.visualAtmosphere.headingFontFallback, 'heading')
      : ensureFontStack(resolvedMotion.visualAtmosphere.headingFontFallback),
    bodyFont: typoHit
      ? resolveSystemFontStack(categoryHint || resolvedMotion.visualAtmosphere.bodyFontFallback, 'body')
      : ensureFontStack(resolvedMotion.visualAtmosphere.bodyFontFallback),
    googleFontsUrl: typoHit?.['Google Fonts URL'] || undefined,
    mood: typoHit?.['Mood/Style Keywords'] || undefined,
  };

  const uiStyle = {
    name: styleHit?.['Style Category'] || resolvedMotion.name,
    category: styleHit?.['Type'] || resolvedMotion.category,
    keywords: styleHit?.['Keywords'] || resolvedMotion.summary,
    effects: styleHit?.['Effects & Animation'] || `${resolvedMotion.transition} + ${resolvedMotion.elementAnimation}`,
  };

  const slideStrategy = {
    name: strategyHit?.['strategy_name'] || 'Executive Narrative Arc',
    structure:
      strategyHit?.['structure'] ||
      'Hook > Problem > Insight > Solution > Proof/Metrics > Roadmap > Call to Action',
    narrativeArc: strategyHit?.['narrative_arc'] || 'Context -> Tension -> Resolution -> Action',
    tone: strategyHit?.['tone'] || 'Clear, high-signal, audience-first',
  };

  const recommendedLayouts =
    layoutHits.length > 0
      ? layoutHits.map((m) => ({
          name: m.row['layout_name'] || m.title,
          useCase: m.row['use_case'] || '',
          visualWeight: m.row['visual_weight'] || 'balanced',
        }))
      : [
          { name: 'Title Hero', useCase: 'Opening hook', visualWeight: '70-visual' },
          { name: 'Metrics Dashboard', useCase: 'Key KPIs and impact', visualWeight: 'data-focus' },
          { name: 'Two Column Split', useCase: 'Compare or explain visually', visualWeight: '50-50' },
        ];

  const recommendedCharts =
    chartHits.length > 0
      ? chartHits.map((m) => ({
          chartType: m.row['chart_type'] || m.title,
          bestFor: m.row['best_for'] || '',
          accessibilityNotes: m.row['accessibility_notes'] || 'Use direct data labels and >=4.5:1 contrast.',
        }))
      : [
          {
            chartType: 'Vertical Bar Chart',
            bestFor: 'Comparing categories clearly on a slide',
            accessibilityNotes: 'Label bars directly and avoid relying solely on color.',
          },
        ];

  const copywritingFormula = {
    name: copyHit?.['formula_name'] || 'PAS (Problem - Agitate - Solve)',
    components: copyHit?.['components'] || 'Problem -> Impact -> Solution -> Proof',
    exampleTemplate: copyHit?.['example_template'] || 'Headline states key takeaway; 3 concise bullets prove it.',
  };

  const uxGuardrails = uxHits
    .map((h) => h.row['Do'])
    .filter((d): d is string => Boolean(d && d.length > 0));
  if (uxGuardrails.length === 0) {
    uxGuardrails.push(
      'Keep <= 6 words per slide headline and <= 4 concise bullets per content zone.',
      'Maintain >= 4.5:1 text contrast ratio across both HTML and exported PPTX.',
      'Respect prefers-reduced-motion in HTML presentations and keep transitions under 1s.',
    );
  }

  const antiPatterns = (reasoningHit?.['Anti_Patterns'] || '')
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (antiPatterns.length === 0) {
    antiPatterns.push(
      'Wall-of-text slides with tiny body fonts (< 16pt)',
      'Low-contrast pastel text over bright backgrounds',
      'Mixing incompatible transition directions across adjacent slides',
    );
  }

  const visualDirection = synthesizeVisualDirection(palette, resolvedMotion, query);
  const visualRouting = routeVisualTopic(query);

  return {
    query,
    slideCount,
    palette,
    typography,
    uiStyle,
    slideStrategy,
    recommendedLayouts,
    recommendedCharts,
    copywritingFormula,
    motionRecommendation: {
      presetId: resolvedMotion.id,
      name: resolvedMotion.name,
      transition: resolvedMotion.transition,
      parallaxStyle: resolvedMotion.parallax.style,
    },
    visualDirection,
    visualRouting,
    uxGuardrails,
    antiPatterns,
  };
}
