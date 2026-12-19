import { z } from 'zod';

/**
 * Cloudflare Radar-inspired Editorial Mode, Thematic Portals, and Generative Data-as-Art schemas.
 */

export const PresentationModeSchema = z.enum(['slides', 'editorial']);
export type PresentationMode = z.infer<typeof PresentationModeSchema>;

export const PortalPresetSchema = z.enum([
  'dot-matrix-navy',
  'pitch-horizon',
  'starfield-cosmos',
  'sunset-gradient',
  'obsidian-grid',
  'custom',
]);
export type PortalPreset = z.infer<typeof PortalPresetSchema>;

export const PortalThemeSchema = z.object({
  preset: PortalPresetSchema.optional(),
  background: z.string().optional(),
  gradient: z.string().optional(),
  accent: z.string().optional(),
  text: z.string().optional(),
  muted: z.string().optional(),
  horizonBlend: z.boolean().optional(),
  motif: z.enum(['none', 'dots', 'pitch-arc', 'stars']).optional(),
});
export type PortalThemeSpec = z.infer<typeof PortalThemeSchema>;

export const GlyphHeroSpecSchema = z.object({
  text: z.string().min(1).max(12),
  tokens: z.array(z.string().min(1)).optional(),
  accent: z.string().optional(),
  scrollHint: z.string().optional(),
});
export type GlyphHeroSpec = z.infer<typeof GlyphHeroSpecSchema>;

export const ChapterIconSchema = z.enum([
  'web',
  'bot',
  'network',
  'shield',
  'bolt',
  'globe',
  'chart',
  'layers',
  'spark',
  'cpu',
]);
export type ChapterIcon = z.infer<typeof ChapterIconSchema>;

export const ChapterGridItemSchema = z.object({
  number: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  targetSlide: z.union([z.number().int().min(1), z.string()]).optional(),
  icon: ChapterIconSchema.optional(),
});
export type ChapterGridItem = z.infer<typeof ChapterGridItemSchema>;

export const FlowCounterSchema = z.object({
  label: z.string().min(1),
  value: z.number(),
  suffix: z.string().optional(),
  accent: z.string().optional(),
});
export type FlowCounterSpec = z.infer<typeof FlowCounterSchema>;

export const FlowStreamItemSchema = z.object({
  label: z.string().min(1),
  group: z.enum(['left', 'right']),
  weight: z.number().positive().optional(),
});
export type FlowStreamItem = z.infer<typeof FlowStreamItemSchema>;

export const FlowStreamSpecSchema = z.object({
  sourceLabel: z.string().optional(),
  leftCounter: FlowCounterSchema,
  rightCounter: FlowCounterSchema,
  streams: z.array(FlowStreamItemSchema).min(2),
});
export type FlowStreamSpec = z.infer<typeof FlowStreamSpecSchema>;

export const LeaderboardItemSchema = z.object({
  rank: z.string().optional(),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  metric: z.string().min(1),
  meta: z.string().optional(),
  delta: z.string().optional(),
  sparkline: z.array(z.number()).optional(),
  detail: z.string().optional(),
});
export type LeaderboardItem = z.infer<typeof LeaderboardItemSchema>;

export const LeaderboardSpecSchema = z.object({
  hint: z.string().optional(),
  items: z.array(LeaderboardItemSchema).min(1),
});
export type LeaderboardSpec = z.infer<typeof LeaderboardSpecSchema>;

export const TimelineScrubberSeriesSchema = z.object({
  name: z.string().min(1),
  color: z.string().optional(),
});
export type TimelineScrubberSeries = z.infer<typeof TimelineScrubberSeriesSchema>;

export const TimelineScrubberFrameSchema = z.object({
  label: z.string().min(1),
  caption: z.string().optional(),
  highlight: z.string().optional(),
  values: z.array(z.number().min(0)).min(1),
});
export type TimelineScrubberFrame = z.infer<typeof TimelineScrubberFrameSchema>;

export const TimelineScrubberSpecSchema = z.object({
  unit: z.string().optional(),
  series: z.array(TimelineScrubberSeriesSchema).min(1),
  frames: z.array(TimelineScrubberFrameSchema).min(2),
  autoplay: z.boolean().optional(),
});
export type TimelineScrubberSpec = z.infer<typeof TimelineScrubberSpecSchema>;

export const EditorialMetaSchema = z.object({
  brand: z.string().optional(),
  badge: z.string().optional(),
  defaultColorMode: z.enum(['light', 'dark']).optional(),
  allowColorToggle: z.boolean().optional(),
});
export type EditorialMeta = z.infer<typeof EditorialMetaSchema>;

export const ScrollytellingStepSchema = z.object({
  label: z.string().optional(),
  title: z.string().min(1),
  body: z.string().min(1),
  metric: z
    .object({
      value: z.string().min(1),
      label: z.string().min(1),
      delta: z.string().optional(),
    })
    .optional(),
  caption: z.string().optional(),
  highlightIndex: z.number().int().min(0).optional(),
  focusSeries: z.string().optional(),
});
export const ScrollytellingSpecSchema = z.object({
  stageTitle: z.string().optional(),
  steps: z.array(ScrollytellingStepSchema).min(2),
});
export type ScrollytellingStep = z.infer<typeof ScrollytellingStepSchema>;
export type ScrollytellingSpec = z.infer<typeof ScrollytellingSpecSchema>;
