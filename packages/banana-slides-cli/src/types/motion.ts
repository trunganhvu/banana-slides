/**
 * Motion, scene transition, element animation, and parallax type contracts
 * shared across both HTML5 and native PowerPoint (OOXML) renderers.
 */

export type TransitionKind =
  | 'fade'
  | 'push'
  | 'wipe'
  | 'zoom'
  | 'morph'
  | 'curtain'
  | 'page-curl'
  | 'flip-3d'
  | 'cube-3d'
  | 'iris'
  | 'glitch'
  | 'pixel-wipe'
  | 'origami-fold'
  | 'slash-panel'
  | 'ink-dissolve'
  | 'whip-pan'
  | 'depth-dolly'
  | 'hard-cut';

export type ElementAnimationKind =
  | 'fade-up'
  | 'fade-scale'
  | 'bounce-pop'
  | 'brick-snap'
  | 'slide-glide'
  | 'kinetic-reveal'
  | 'type-scan'
  | 'orbital-float'
  | 'draft-draw'
  | 'impact-slam'
  | 'velvet-rise'
  | 'pixel-step'
  | 'none';

export type ParallaxStyleKind =
  | 'none'
  | 'subtle'
  | 'cinematic'
  | 'deep-3d'
  | 'orbital'
  | 'stepped-blocks'
  | 'side-scroller'
  | 'archival-pan'
  | 'botanical-sway'
  | 'blueprint-grid';

export type PptxTransitionFamily =
  | 'fade'
  | 'push'
  | 'wipe'
  | 'zoom'
  | 'morph'
  | 'curtain'
  | 'pageCurlDouble'
  | 'flip'
  | 'cube'
  | 'circle'
  | 'split'
  | 'dissolve'
  | 'cut';

export type PptxEntranceEffect =
  | 'fade'
  | 'fly-up'
  | 'fly-left'
  | 'zoom'
  | 'bounce'
  | 'wipe'
  | 'appear';

export interface ParallaxConfig {
  enabled: boolean;
  style: ParallaxStyleKind;
  /** Depth intensity in range 0..1 (0 = flat, 1 = dramatic multi-layer depth). */
  intensity: number;
  /** Layer depth multipliers for background, midground, foreground, and accent layers. */
  layers: {
    background: number;
    midground: number;
    foreground: number;
    accent: number;
  };
  /** Enables PowerPoint Morph `!!layer` object naming for multi-plane parallax across slides. */
  pptxMorphParallax: boolean;
}

export interface MotionPaletteSuggestion {
  background: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
}

export interface MotionPreset {
  id: string;
  name: string;
  nameVi: string;
  category:
    | 'storytelling'
    | 'creative'
    | 'technology'
    | 'academic'
    | 'corporate'
    | 'minimal'
    | 'editorial';
  aliases: string[];
  summary: string;
  summaryVi: string;
  transition: TransitionKind;
  transitionDurationMs: number;
  transitionDirection: 'left' | 'right' | 'up' | 'down' | 'in' | 'out';
  easing: string;
  elementAnimation: ElementAnimationKind;
  elementDurationMs: number;
  staggerMs: number;
  parallax: ParallaxConfig;
  pptxTransition: PptxTransitionFamily;
  pptxEntrance: PptxEntranceEffect;
  /** Optional PowerPoint animation trigger mode ('auto' stagger or 'click' per element). */
  pptxTrigger?: 'auto' | 'click';
  visualAtmosphere: {
    backdropPattern:
      | 'none'
      | 'parchment'
      | 'halftone'
      | 'grid'
      | 'scanlines'
      | 'orbits'
      | 'letterbox'
      | 'studs'
      | 'botanical'
      | 'pixels'
      | 'watercolor'
      | 'blueprint';
    borderRadiusPx: number;
    shadowStyle: 'none' | 'soft' | 'hard' | 'glow' | 'paper' | 'toy-brick';
    showOrbs?: boolean;
    headingFontFallback: string;
    bodyFontFallback: string;
  };
  suggestedPalette: MotionPaletteSuggestion;
}

export interface CustomMotionSpec {
  /** Base preset ID or free-text prompt (e.g. "historical", "lego", "noir detective slow parallax"). */
  preset?: string;
  /** Free-text natural-language prompt describing desired animation/transition/parallax mood. */
  prompt?: string;
  transition?: TransitionKind;
  transitionDurationMs?: number;
  transitionDirection?: 'left' | 'right' | 'up' | 'down' | 'in' | 'out';
  easing?: string;
  elementAnimation?: ElementAnimationKind;
  elementDurationMs?: number;
  staggerMs?: number;
  parallaxIntensity?: number;
  parallaxEnabled?: boolean;
  parallaxStyle?: ParallaxStyleKind;
  pptxMorphParallax?: boolean;
  pptxTrigger?: 'auto' | 'click';
}

export interface ResolvedMotionConfig extends MotionPreset {
  /** Whether this motion was matched directly to a preset or synthesized from a prompt/overrides. */
  source: 'preset' | 'prompt-synthesized' | 'custom-override';
  /** Original input string or prompt used to resolve this config. */
  inputQuery?: string;
  /** Keywords detected during prompt synthesis. */
  matchedSignals: string[];
}
