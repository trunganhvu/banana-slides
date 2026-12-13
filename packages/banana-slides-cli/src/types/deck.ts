import { z } from 'zod';
import type { CustomMotionSpec } from './motion.js';

/**
 * Presentation Deck Specification (DeckSpec) & strict Zod runtime schemas.
 * LLMs, AI agents, CLI users, and TypeScript apps produce this deterministic JSON
 * structure and pass it to the HTML5 or PPTX renderer.
 */

export const SlideLayoutSchema = z.enum([
  'hero',
  'section',
  'story',
  'bullets',
  'two-column',
  'metrics',
  'cards',
  'timeline',
  'comparison',
  'quote',
  'chart',
  'table',
  'cta',
]);

export type SlideLayout = z.infer<typeof SlideLayoutSchema>;

export const MetricItemSchema = z.object({
  value: z.string().min(1),
  label: z.string().min(1),
  delta: z.string().optional(),
});

export const CardItemSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  tag: z.string().optional(),
  icon: z.string().optional(),
});

export const TimelineStepSchema = z.object({
  period: z.string().min(1),
  title: z.string().min(1),
  detail: z.string().optional(),
});

export const ComparisonColumnSchema = z.object({
  heading: z.string().min(1),
  highlight: z.boolean().optional(),
  points: z.array(z.string().min(1)).min(1),
});

export const ChartSeriesSchema = z.object({
  name: z.string().min(1),
  values: z.array(z.number()),
  color: z.string().optional(),
});

export const ChartSpecSchema = z.object({
  type: z.enum(['bar', 'line', 'pie', 'donut']),
  title: z.string().optional(),
  labels: z.array(z.string().min(1)).min(1),
  series: z.array(ChartSeriesSchema).min(1),
});

export const TableSpecSchema = z.object({
  headers: z.array(z.string().min(1)).min(1),
  rows: z.array(z.array(z.string())).min(1),
});

export const SlideImageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().optional(),
  placement: z.enum(['full-bleed', 'backdrop', 'split-left', 'split-right']).default('full-bleed'),
  kenBurns: z
    .enum(['none', 'zoom-in', 'zoom-out', 'pan-left', 'pan-right', 'sail-out', 'sail-return'])
    .default('zoom-in'),
  overlayOpacity: z.number().min(0).max(0.95).optional(),
  caption: z.string().optional(),
  letterbox: z.boolean().optional(),
});

export type SlideImage = z.infer<typeof SlideImageSchema>;

export const CustomMotionSchema = z.object({
  preset: z.string().optional(),
  prompt: z.string().optional(),
  transition: z
    .enum([
      'fade',
      'push',
      'wipe',
      'zoom',
      'morph',
      'curtain',
      'page-curl',
      'flip-3d',
      'cube-3d',
      'iris',
      'glitch',
      'pixel-wipe',
      'origami-fold',
      'slash-panel',
      'ink-dissolve',
      'hard-cut',
    ])
    .optional(),
  transitionDurationMs: z.number().int().min(100).max(5000).optional(),
  transitionDirection: z.enum(['left', 'right', 'up', 'down', 'in', 'out']).optional(),
  easing: z.string().optional(),
  elementAnimation: z
    .enum([
      'fade-up',
      'fade-scale',
      'bounce-pop',
      'brick-snap',
      'slide-glide',
      'kinetic-reveal',
      'type-scan',
      'orbital-float',
      'draft-draw',
      'impact-slam',
      'velvet-rise',
      'pixel-step',
      'none',
    ])
    .optional(),
  elementDurationMs: z.number().int().min(100).max(4000).optional(),
  staggerMs: z.number().int().min(0).max(1000).optional(),
  parallaxIntensity: z.number().min(0).max(1).optional(),
  parallaxEnabled: z.boolean().optional(),
  parallaxStyle: z
    .enum([
      'none',
      'subtle',
      'cinematic',
      'deep-3d',
      'orbital',
      'stepped-blocks',
      'side-scroller',
      'archival-pan',
      'botanical-sway',
      'blueprint-grid',
    ])
    .optional(),
  pptxMorphParallax: z.boolean().optional(),
  pptxTrigger: z.enum(['auto', 'click']).optional(),
});

export const SlideSpecSchema = z.object({
  id: z.string().optional(),
  layout: SlideLayoutSchema.default('bullets'),
  kicker: z.string().optional(),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  bullets: z.array(z.string().min(1)).optional(),
  leftColumn: z
    .object({
      heading: z.string().optional(),
      bullets: z.array(z.string().min(1)),
    })
    .optional(),
  rightColumn: z
    .object({
      heading: z.string().optional(),
      bullets: z.array(z.string().min(1)),
    })
    .optional(),
  metrics: z.array(MetricItemSchema).optional(),
  cards: z.array(CardItemSchema).optional(),
  timeline: z.array(TimelineStepSchema).optional(),
  comparison: z.array(ComparisonColumnSchema).optional(),
  quote: z
    .object({
      text: z.string().min(1),
      author: z.string().optional(),
      role: z.string().optional(),
    })
    .optional(),
  chart: ChartSpecSchema.optional(),
  table: TableSpecSchema.optional(),
  cta: z
    .object({
      label: z.string().min(1),
      url: z.string().optional(),
      note: z.string().optional(),
    })
    .optional(),
  visualPrompt: z.string().optional(),
  image: SlideImageSchema.optional(),
  source: z.string().optional(),
  notes: z.string().optional(),
  /** Optional per-slide motion override (preset ID, prompt, or granular overrides). */
  motion: z.union([z.string(), CustomMotionSchema]).optional(),
});

export const DeckThemeSchema = z.object({
  background: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  surface: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  primary: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  text: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  muted: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  headingFont: z.string().optional(),
  bodyFont: z.string().optional(),
  /** Optional UI/UX Pro Max design query to auto-synthesize missing theme tokens. */
  designQuery: z.string().optional(),
});

export const DeckSpecSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  author: z.string().optional(),
  language: z.enum(['en', 'vi']).default('en'),
  aspectRatio: z.enum(['16:9', '4:3']).default('16:9'),
  /** Deck-wide motion preset ID, Vietnamese/English alias, free-text prompt, or CustomMotionSpec. */
  motion: z.union([z.string(), CustomMotionSchema]).default('minimalist'),
  theme: DeckThemeSchema.optional(),
  slides: z.array(SlideSpecSchema).min(1),
});

export type MetricItem = z.infer<typeof MetricItemSchema>;
export type CardItem = z.infer<typeof CardItemSchema>;
export type TimelineStep = z.infer<typeof TimelineStepSchema>;
export type ComparisonColumn = z.infer<typeof ComparisonColumnSchema>;
export type ChartSpec = z.infer<typeof ChartSpecSchema>;
export type TableSpec = z.infer<typeof TableSpecSchema>;
export type SlideSpec = z.infer<typeof SlideSpecSchema>;
export type DeckTheme = z.infer<typeof DeckThemeSchema>;
export type DeckSpec = z.infer<typeof DeckSpecSchema>;
export type DeckMotionInput = string | CustomMotionSpec;
