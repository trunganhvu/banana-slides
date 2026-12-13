import { resolveMotion } from '../motion/resolver.js';
import type { DesignSystemRecommendation } from '../types/knowledge.js';
import { searchKnowledge } from './catalog.js';

function cleanHex(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const match = value.match(/#[0-9a-fA-F]{6}/);
  return match ? match[0].toUpperCase() : fallback;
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

  const colorHit = searchKnowledge(query, { domain: 'color', limit: 1 }).matches[0]?.row;
  const styleHit = searchKnowledge(query, { domain: 'style', limit: 1 }).matches[0]?.row;
  const typoHit = searchKnowledge(query, { domain: 'typography', limit: 1 }).matches[0]?.row;
  const strategyHit = searchKnowledge(query, { domain: 'slide-strategy', limit: 1 }).matches[0]?.row;
  const layoutHits = searchKnowledge(query, { domain: 'slide-layout', limit: 4 }).matches;
  const chartHits = searchKnowledge(query, { domain: 'slide-chart', limit: 3 }).matches;
  const copyHit = searchKnowledge(query, { domain: 'slide-copy', limit: 1 }).matches[0]?.row;
  const reasoningHit = searchKnowledge(query, { domain: 'reasoning', limit: 1 }).matches[0]?.row;
  const uxHits = searchKnowledge(query, { domain: 'ux', limit: 3 }).matches;

  const resolvedMotion = resolveMotion(options.motion || query);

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

  const typography = {
    pairingName: typoHit?.['Font Pairing Name'] || `${resolvedMotion.name} Typography`,
    headingFont: typoHit?.['Heading Font'] || resolvedMotion.visualAtmosphere.headingFontFallback,
    bodyFont: typoHit?.['Body Font'] || resolvedMotion.visualAtmosphere.bodyFontFallback,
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
    uxGuardrails,
    antiPatterns,
  };
}
