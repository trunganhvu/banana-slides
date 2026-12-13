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
  'diagram',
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

export const DiagramAccentSchema = z.enum([
  'orange',
  'cobalt',
  'forest',
  'amber',
  'crimson',
  'teal',
  'gold',
  'ember',
]);

export type DiagramAccent = z.infer<typeof DiagramAccentSchema>;

export const DiagramVec3Schema = z.tuple([z.number(), z.number(), z.number()]);
export const DiagramPoint2Schema = z.object({ x: z.number(), y: z.number() });
export const DiagramEndpointSchema = z.union([z.string().min(1), DiagramPoint2Schema]);

export const TactileStripItemSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  active: z.boolean().optional(),
  occupied: z.boolean().optional(),
  dimmed: z.boolean().optional(),
  accent: DiagramAccentSchema.optional(),
});

export const TactileStripSchema = z.object({
  id: z.string().min(1),
  x: z.number(),
  y: z.number(),
  eyebrow: z.string().optional(),
  itemW: z.number().positive().optional(),
  itemH: z.number().positive().optional(),
  gap: z.number().min(0).optional(),
  items: z.array(TactileStripItemSchema).min(1),
});

export const TactileTrackTileSchema = z.object({
  id: z.string().min(1),
  key: z.string().min(1),
  sublabel: z.string().optional(),
  state: z.enum(['idle', 'active', 'promoted', 'evicting']).optional(),
  accent: DiagramAccentSchema.optional(),
});

export const TactileTrackSchema = z.object({
  id: z.string().min(1),
  x: z.number(),
  y: z.number(),
  eyebrow: z.string().optional(),
  slots: z.number().int().min(1).max(16),
  slotW: z.number().positive().optional(),
  slotH: z.number().positive().optional(),
  gap: z.number().min(0).optional(),
  leftTick: z.string().optional(),
  rightTick: z.string().optional(),
  evictLabel: z.string().optional(),
  tiles: z.array(TactileTrackTileSchema),
});

export const TactileNodeSchema = z.object({
  id: z.string().min(1),
  x: z.number(),
  y: z.number(),
  w: z.number().positive().optional(),
  h: z.number().positive().optional(),
  r: z.number().positive().optional(),
  shape: z.enum(['tile', 'circle']).optional(),
  value: z.string().min(1),
  sublabel: z.string().optional(),
  state: z.enum(['idle', 'active', 'muted']).optional(),
  accent: DiagramAccentSchema.optional(),
});

export const TactilePipeSchema = z.object({
  id: z.string().min(1),
  from: DiagramEndpointSchema,
  to: DiagramEndpointSchema,
  label: z.string().optional(),
  active: z.boolean().optional(),
  accent: DiagramAccentSchema.optional(),
  laneOffset: z.number().optional(),
  arrowhead: z.boolean().optional(),
  orthogonal: z.boolean().optional(),
  fromSide: z.enum(['auto', 'left', 'right', 'top', 'bottom']).optional(),
  toSide: z.enum(['auto', 'left', 'right', 'top', 'bottom']).optional(),
});

export const TactileArcSchema = z.object({
  id: z.string().min(1),
  from: DiagramEndpointSchema,
  to: DiagramEndpointSchema,
  active: z.boolean().optional(),
  accent: DiagramAccentSchema.optional(),
  curveDip: z.number().positive().optional(),
  label: z.string().optional(),
});

export const TactileDiagramSchema = z.object({
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  strips: z.array(TactileStripSchema).optional(),
  tracks: z.array(TactileTrackSchema).optional(),
  nodes: z.array(TactileNodeSchema).optional(),
  pipes: z.array(TactilePipeSchema).optional(),
  arcs: z.array(TactileArcSchema).optional(),
});

export const IsometricTierSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  center: DiagramVec3Schema,
  w: z.number().positive(),
  d: z.number().positive(),
  thickness: z.number().positive().optional(),
  material: z.string().optional(),
  gridStep: z.number().positive().optional(),
  standoffs: z.boolean().optional(),
  standoffH: z.number().positive().optional(),
});

export const IsometricHubSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  at: DiagramVec3Schema,
  r: z.number().positive().optional(),
  h: z.number().positive().optional(),
  material: z.string().optional(),
  bezelMaterial: z.string().optional(),
  coreMaterial: z.string().optional(),
  phase: z.number().optional(),
});

export const IsometricBladeSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  at: DiagramVec3Schema,
  w: z.number().positive().optional(),
  d: z.number().positive().optional(),
  h: z.number().positive().optional(),
  material: z.string().optional(),
  hoodMaterial: z.string().optional(),
  beaconMaterial: z.string().optional(),
  fins: z.number().int().min(1).max(12).optional(),
});

export const IsometricWaferSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  at: DiagramVec3Schema,
  count: z.number().int().min(0).max(20),
  capCount: z.number().int().min(1).max(20),
  w: z.number().positive().optional(),
  d: z.number().positive().optional(),
  material: z.string().optional(),
  overMaterial: z.string().optional(),
});

export const IsometricValveSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  at: DiagramVec3Schema,
  r: z.number().positive().optional(),
  h: z.number().positive().optional(),
  bodyMaterial: z.string().optional(),
  collarMaterial: z.string().optional(),
  capMaterial: z.string().optional(),
});

export const IsometricVaultSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  at: DiagramVec3Schema,
  r: z.number().positive().optional(),
  h: z.number().positive().optional(),
  material: z.string().optional(),
  capMaterial: z.string().optional(),
});

export const IsometricConduitSchema = z.object({
  id: z.string().min(1),
  points: z.array(DiagramVec3Schema).min(2),
  active: z.boolean().optional(),
  tone: z.string().optional(),
  shuttleAt: z.number().min(0).max(1).optional(),
  shuttleMaterial: z.string().optional(),
});

export const IsometricInspectorSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional(),
  gantt: z
    .object({
      tNow: z.number().min(0),
      tMax: z.number().positive(),
      unit: z.string().optional(),
      lanes: z
        .array(
          z.object({
            name: z.string().min(1),
            segments: z.array(
              z.object({
                t0: z.number().min(0),
                t1: z.number().min(0),
                kind: z.enum(['think', 'tool', 'retry', 'verify', 'synth']),
                label: z.string().optional(),
              }),
            ),
          }),
        )
        .min(1),
    })
    .optional(),
  budget: z
    .object({
      cap: z.number().positive(),
      maxScale: z.number().positive(),
      unit: z.string().optional(),
      capLabel: z.string().optional(),
      rows: z
        .array(
          z.object({
            label: z.string().min(1),
            value: z.number().min(0),
            tone: z.enum(['cobalt', 'teal', 'amber', 'ruby', 'subject']).optional(),
          }),
        )
        .min(1),
    })
    .optional(),
});

export const IsometricDiagramSchema = z.object({
  azimuth: z.number().optional(),
  elevation: z.number().optional(),
  tiers: z.array(IsometricTierSchema).optional(),
  hubs: z.array(IsometricHubSchema).optional(),
  blades: z.array(IsometricBladeSchema).optional(),
  wafers: z.array(IsometricWaferSchema).optional(),
  valves: z.array(IsometricValveSchema).optional(),
  vaults: z.array(IsometricVaultSchema).optional(),
  conduits: z.array(IsometricConduitSchema).optional(),
  inspector: IsometricInspectorSchema.optional(),
});

export const Scene3dPartSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  type: z.enum([
    'cylinder',
    'cutaway-cylinder',
    'box',
    'sphere',
    'torus',
    'gear',
    'blade-ring',
    'shaft',
    'spring',
    'pipe',
    'cone',
    'flow-ribbon',
  ]),
  position: DiagramVec3Schema.optional(),
  rotation: DiagramVec3Schema.optional(),
  scale: DiagramVec3Schema.optional(),
  explodeOffset: DiagramVec3Schema.optional(),
  tone: z.enum(['clayLight', 'clayMid', 'clayDark', 'graphite']).optional(),
  accent: DiagramAccentSchema.optional(),
  opacity: z.number().min(0.1).max(1).optional(),
  cutawayCapable: z.boolean().optional(),
  axis: z.enum(['x', 'y', 'z']).optional(),
  spinAxis: z.enum(['x', 'y', 'z']).optional(),
  spinSpeed: z.number().optional(),
  // Geometry parameters
  r: z.number().positive().optional(),
  rOuter: z.number().positive().optional(),
  rInner: z.number().min(0).optional(),
  rOuterEnd: z.number().positive().optional(),
  rInnerEnd: z.number().min(0).optional(),
  rBottom: z.number().positive().optional(),
  rTop: z.number().min(0).optional(),
  rHub: z.number().positive().optional(),
  rTip: z.number().positive().optional(),
  tubeR: z.number().positive().optional(),
  wireR: z.number().positive().optional(),
  boreR: z.number().min(0).optional(),
  length: z.number().positive().optional(),
  w: z.number().positive().optional(),
  h: z.number().positive().optional(),
  d: z.number().positive().optional(),
  thickness: z.number().positive().optional(),
  openDeg: z.number().min(0).max(330).optional(),
  teeth: z.number().int().min(6).max(64).optional(),
  blades: z.number().int().min(3).max(40).optional(),
  chord: z.number().positive().optional(),
  turns: z.number().positive().max(24).optional(),
  points: z.array(DiagramVec3Schema).min(2).optional(),
});

export const Scene3dCameraSchema = z.object({
  azimuth: z.number().optional(),
  elevation: z.number().optional(),
  distance: z.number().positive().optional(),
  fov: z.number().min(15).max(75).optional(),
  target: DiagramVec3Schema.optional(),
});

export const Scene3dDiagramSchema = z.object({
  camera: Scene3dCameraSchema.optional(),
  cutawayDefault: z.boolean().optional(),
  explodeDefault: z.number().min(0).max(1).optional(),
  showControls: z.boolean().optional(),
  parts: z.array(Scene3dPartSchema).min(1),
});

export const DiagramStepSchema = z.object({
  id: z.string().optional(),
  label: z.string().min(1),
  caption: z.string().optional(),
  focusIds: z.array(z.string().min(1)),
  accent: DiagramAccentSchema.optional(),
  camera: Scene3dCameraSchema.optional(),
  explode: z.number().min(0).max(1).optional(),
  cutaway: z.boolean().optional(),
});

export const DiagramSpecSchema = z.object({
  mode: z.enum(['auto', 'tactile', 'isometric', '3d']).default('auto'),
  theme: z.enum(['auto', 'light', 'dark']).default('auto'),
  spread: z
    .enum([
      'cutaway-vessel',
      'exploded-stack',
      'axial-cutaway',
      'linked-train',
      'concept-plate',
      'system-tiers',
    ])
    .optional(),
  caption: z.string().optional(),
  legend: z
    .array(
      z.object({
        label: z.string().min(1),
        accent: DiagramAccentSchema,
      }),
    )
    .optional(),
  steps: z.array(DiagramStepSchema).optional(),
  tactile: TactileDiagramSchema.optional(),
  isometric: IsometricDiagramSchema.optional(),
  scene3d: Scene3dDiagramSchema.optional(),
});

export type TactileDiagramSpec = z.infer<typeof TactileDiagramSchema>;
export type IsometricDiagramSpec = z.infer<typeof IsometricDiagramSchema>;
export type Scene3dPartSpec = z.infer<typeof Scene3dPartSchema>;
export type Scene3dDiagramSpec = z.infer<typeof Scene3dDiagramSchema>;
export type DiagramStepSpec = z.infer<typeof DiagramStepSchema>;
export type DiagramSpec = z.infer<typeof DiagramSpecSchema>;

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
  diagram: DiagramSpecSchema.optional(),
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
