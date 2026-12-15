import type {
  CustomMotionSpec,
  ElementAnimationKind,
  MotionPreset,
  ParallaxStyleKind,
  PptxEntranceEffect,
  PptxTransitionFamily,
  ResolvedMotionConfig,
  TransitionKind,
} from '../types/motion.js';
import { MOTION_PRESETS, MOTION_PRESET_MAP } from './presets.js';

/**
 * Strips accents/diacritics (including Vietnamese tones) and lowercases text
 * for reliable bilingual preset and prompt signal matching.
 */
export function normalizeText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

function mapTransitionToPptx(transition: TransitionKind): PptxTransitionFamily {
  switch (transition) {
    case 'fade':
      return 'fade';
    case 'push':
    case 'whip-pan':
      return 'push';
    case 'wipe':
    case 'slash-panel':
      return 'wipe';
    case 'zoom':
    case 'depth-dolly':
      return 'zoom';
    case 'morph':
      return 'morph';
    case 'curtain':
      return 'curtain';
    case 'page-curl':
      return 'pageCurlDouble';
    case 'flip-3d':
    case 'origami-fold':
      return 'flip';
    case 'cube-3d':
      return 'cube';
    case 'iris':
      return 'circle';
    case 'glitch':
      return 'split';
    case 'ink-dissolve':
      return 'dissolve';
    case 'pixel-wipe':
      return 'push';
    case 'hard-cut':
      return 'cut';
  }
}

function mapElementAnimationToPptx(anim: ElementAnimationKind): PptxEntranceEffect {
  switch (anim) {
    case 'bounce-pop':
      return 'bounce';
    case 'brick-snap':
    case 'fade-up':
    case 'velvet-rise':
      return 'fly-up';
    case 'slide-glide':
    case 'kinetic-reveal':
    case 'type-scan':
      return 'fly-left';
    case 'fade-scale':
    case 'orbital-float':
    case 'impact-slam':
      return 'zoom';
    case 'draft-draw':
      return 'wipe';
    case 'pixel-step':
    case 'none':
      return 'appear';
  }
}

export function listMotionPresets(): readonly MotionPreset[] {
  return MOTION_PRESETS;
}

export function findMotionPreset(idOrAlias: string): MotionPreset | undefined {
  const norm = normalizeText(idOrAlias);
  if (!norm) return undefined;

  const exact = MOTION_PRESET_MAP.get(norm);
  if (exact) return exact;

  for (const preset of MOTION_PRESETS) {
    if (
      normalizeText(preset.name) === norm ||
      normalizeText(preset.nameVi) === norm ||
      preset.aliases.some((alias) => normalizeText(alias) === norm)
    ) {
      return preset;
    }
  }
  return undefined;
}

interface PromptSignalRule<T> {
  /** Matched against accent-stripped, lowercased prompt text. */
  patterns: RegExp[];
  /** Optional accented patterns matched against original lowercased prompt text (avoids Vietnamese homographs). */
  rawPatterns?: RegExp[];
  label: string;
  value: T;
}

const TRANSITION_SIGNAL_RULES: PromptSignalRule<TransitionKind>[] = [
  { patterns: [/\bmorph\b/, /\bbien hinh\b/, /\bseamless\b/], label: 'transition:morph', value: 'morph' },
  { patterns: [/\bpage[\s-]?curl\b/, /\blat trang\b/, /\bbook\b/, /\bancient scroll\b/, /\bparchment scroll\b/, /\bcuon giay\b/], label: 'transition:page-curl', value: 'page-curl' },
  { patterns: [/\bcurtain\b/, /\bman nhung\b/, /\brem san khau\b/, /\bman rap\b/, /\btheater\b/], label: 'transition:curtain', value: 'curtain' },
  { patterns: [/\bcube\b/, /\blap phuong\b/, /\b3d box\b/, /\bxoay 3d\b/], label: 'transition:cube-3d', value: 'cube-3d' },
  { patterns: [/\bflip\b/, /\blat the\b/, /\b3d flip\b/], label: 'transition:flip-3d', value: 'flip-3d' },
  { patterns: [/\borigami\b/, /\bgap giay\b/, /\bfold\b/], label: 'transition:origami-fold', value: 'origami-fold' },
  { patterns: [/\bglitch\b/, /\bnhieu song\b/, /\bcyber\b/, /\bchromatic\b/], rawPatterns: [/nhiễu/], label: 'transition:glitch', value: 'glitch' },
  { patterns: [/\bwhip[\s-]?pan\b/, /\bliec nhanh\b/, /\bswoosh\b/], label: 'transition:whip-pan', value: 'whip-pan' },
  { patterns: [/\bdepth[\s-]?dolly\b/, /\b3d dolly\b/], label: 'transition:depth-dolly', value: 'depth-dolly' },
  { patterns: [/\bzoom\b/, /\bphong to\b/, /\bdolly\b/], label: 'transition:zoom', value: 'zoom' },
  { patterns: [/\biris\b/, /\bkhau do\b/, /\bspotlight\b/], label: 'transition:iris', value: 'iris' },
  { patterns: [/\bslash\b/, /\bchem khung\b/, /\bdiagonal\b/], label: 'transition:slash-panel', value: 'slash-panel' },
  { patterns: [/\bpixel\b/, /\b8[\s-]?bit\b/, /\barcade\b/], label: 'transition:pixel-wipe', value: 'pixel-wipe' },
  { patterns: [/\bink\b/, /\bloang\b/, /\bwatercolor\b/, /\bmau nuoc\b/], label: 'transition:ink-dissolve', value: 'ink-dissolve' },
  { patterns: [/\bwipe\b/, /\bquet ngang\b/, /\bquet canh\b/], rawPatterns: [/\bquét\b/], label: 'transition:wipe', value: 'wipe' },
  { patterns: [/\bpush\b/, /\bday ngang\b/, /\bslide[\s-]?(in|left|right|push)\b/], label: 'transition:push', value: 'push' },
  { patterns: [/\bhard[\s-]?cut\b/, /\bcat nhanh\b/, /\binstant\b/], label: 'transition:hard-cut', value: 'hard-cut' },
  { patterns: [/\bfade\b/, /\bmo dan\b/, /\bdissolve\b/], label: 'transition:fade', value: 'fade' },
];

const ANIMATION_SIGNAL_RULES: PromptSignalRule<ElementAnimationKind>[] = [
  { patterns: [/\bbounce\b/, /\bnay bat\b/, /\bdan hoi\b/, /\belastic\b/, /\bspring\b/, /\bcartoon\b/, /\bhoat hinh\b/], rawPatterns: [/\bnảy\b/], label: 'anim:bounce-pop', value: 'bounce-pop' },
  { patterns: [/\bbrick\b/, /\blego\b/, /\blap ghep\b/, /\bsnap\b/], label: 'anim:brick-snap', value: 'brick-snap' },
  { patterns: [/\borbit/, /\bquy dao\b/, /\bplanet\b/, /\bspace\b/, /\bvu tru\b/], label: 'anim:orbital-float', value: 'orbital-float' },
  { patterns: [/\btypewriter\b/, /\bscan\b/, /\bdanh may\b/, /\bterminal\b/, /\bhud\b/], label: 'anim:type-scan', value: 'type-scan' },
  { patterns: [/\bslam\b/, /\bimpact\b/, /\bmanh me\b/, /\bpunchy\b/], label: 'anim:impact-slam', value: 'impact-slam' },
  { patterns: [/\bdraft\b/, /\bblueprint\b/, /\bve net\b/, /\bcad\b/], label: 'anim:draft-draw', value: 'draft-draw' },
  { patterns: [/\bpixel\b/, /\b8[\s-]?bit\b/], label: 'anim:pixel-step', value: 'pixel-step' },
  { patterns: [/\bkinetic\b/, /\beditorial\b/, /\bmagazine\b/], label: 'anim:kinetic-reveal', value: 'kinetic-reveal' },
  { patterns: [/\bvelvet\b/, /\bluxury\b/, /\bcinematic\b/, /\bdramatic\b/, /\bsang trong\b/], label: 'anim:velvet-rise', value: 'velvet-rise' },
  { patterns: [/\bglide\b/, /\btruot nhe\b/, /\bminimal\b/], label: 'anim:slide-glide', value: 'slide-glide' },
];

const PARALLAX_STYLE_RULES: PromptSignalRule<ParallaxStyleKind>[] = [
  { patterns: [/\bno parallax\b/, /\bflat\b/, /\bkhong parallax\b/, /\bstatic\b/, /\bphang\b/], label: 'parallax:none', value: 'none' },
  { patterns: [/\borbit/, /\bspace\b/, /\bvu tru\b/, /\bcosmos\b/, /\bgalaxy\b/], label: 'parallax:orbital', value: 'orbital' },
  { patterns: [/\blego\b/, /\bvoxel\b/, /\bblock\b/, /\blap khoi\b/, /\bxep khoi\b/, /\bkhoi gach\b/], label: 'parallax:stepped-blocks', value: 'stepped-blocks' },
  { patterns: [/\barcade\b/, /\bside[\s-]?scroll/, /\bgame\b/, /\bcartoon\b/], label: 'parallax:side-scroller', value: 'side-scroller' },
  { patterns: [/\barchival\b/, /\bhistory\b/, /\blich su\b/, /\bdocumentary\b/, /\bken burns\b/], label: 'parallax:archival-pan', value: 'archival-pan' },
  { patterns: [/\bbotanical\b/, /\bnature\b/, /\bleaf\b/, /\bwind\b/, /\bthien nhien\b/], label: 'parallax:botanical-sway', value: 'botanical-sway' },
  { patterns: [/\bblueprint\b/, /\bcad\b/, /\bgrid\b/, /\bky thuat\b/], label: 'parallax:blueprint-grid', value: 'blueprint-grid' },
  { patterns: [/\b3d\b/, /\bdeep\b/, /\bhologram\b/, /\bchieu sau manh\b/, /\bheavy parallax\b/], label: 'parallax:deep-3d', value: 'deep-3d' },
  { patterns: [/\bcinema\b/, /\bdien anh\b/, /\bdolly\b/, /\bfilm\b/, /\bphim\b/], label: 'parallax:cinematic', value: 'cinematic' },
];

function ruleMatches(rule: PromptSignalRule<unknown>, norm: string, rawLower: string): boolean {
  if (rule.patterns.some((re) => re.test(norm))) return true;
  if (rule.rawPatterns?.some((re) => re.test(rawLower))) return true;
  return false;
}

function scoreBasePresetFromPrompt(normPrompt: string): { preset: MotionPreset; score: number } {
  let bestPreset = MOTION_PRESETS.find((p) => p.id === 'minimalist') ?? MOTION_PRESETS[0]!;
  let bestScore = 0;
  const paddedPrompt = ` ${normPrompt.replace(/[^a-z0-9]+/g, ' ').trim()} `;

  for (const preset of MOTION_PRESETS) {
    let score = 0;
    const tokens = [
      preset.id,
      normalizeText(preset.name),
      normalizeText(preset.nameVi),
      ...preset.aliases.map(normalizeText),
    ];

    for (const token of tokens) {
      if (token.length < 2) continue;
      const cleanToken = token.replace(/[^a-z0-9]+/g, ' ').trim();
      if (!cleanToken) continue;
      if (paddedPrompt.includes(` ${cleanToken} `)) {
        score += cleanToken.includes(' ') ? 4 : 3;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestPreset = preset;
    }
  }

  return { preset: bestPreset, score: bestScore };
}

function applyCustomOverrides(
  base: ResolvedMotionConfig,
  input: CustomMotionSpec,
): ResolvedMotionConfig {
  const merged: ResolvedMotionConfig = {
    ...clonePreset(base),
    source:
      input.transition ||
      input.transitionDurationMs ||
      input.elementAnimation ||
      input.parallaxIntensity !== undefined ||
      input.parallaxEnabled !== undefined ||
      input.parallaxStyle ||
      input.pptxTrigger !== undefined
        ? 'custom-override'
        : base.source,
    inputQuery: input.prompt ?? input.preset ?? base.inputQuery,
    matchedSignals: [...base.matchedSignals],
  };

  if (input.transition) {
    merged.transition = input.transition;
    merged.pptxTransition = mapTransitionToPptx(input.transition);
    merged.matchedSignals.push(`override:transition:${input.transition}`);
  }
  if (input.transitionDurationMs !== undefined) {
    merged.transitionDurationMs = input.transitionDurationMs;
  }
  if (input.transitionDirection) {
    merged.transitionDirection = input.transitionDirection;
  }
  if (input.easing) {
    merged.easing = input.easing;
  }
  if (input.elementAnimation) {
    merged.elementAnimation = input.elementAnimation;
    merged.pptxEntrance = mapElementAnimationToPptx(input.elementAnimation);
    merged.matchedSignals.push(`override:anim:${input.elementAnimation}`);
  }
  if (input.elementDurationMs !== undefined) {
    merged.elementDurationMs = input.elementDurationMs;
  }
  if (input.staggerMs !== undefined) {
    merged.staggerMs = input.staggerMs;
  }
  if (input.parallaxEnabled !== undefined) {
    merged.parallax.enabled = input.parallaxEnabled;
    if (!input.parallaxEnabled) {
      merged.parallax.style = 'none';
      merged.parallax.intensity = 0;
      merged.parallax.pptxMorphParallax = false;
    }
  }
  if (input.parallaxStyle) {
    merged.parallax.style = input.parallaxStyle;
    merged.parallax.enabled = input.parallaxStyle !== 'none';
    if (input.parallaxStyle === 'none') {
      merged.parallax.intensity = 0;
      merged.parallax.pptxMorphParallax = false;
    }
  }
  if (input.parallaxIntensity !== undefined) {
    const clamped = Math.max(0, Math.min(1, input.parallaxIntensity));
    merged.parallax.intensity = clamped;
    merged.parallax.enabled = clamped > 0;
    merged.parallax.layers = scaleLayers(clamped);
    if (clamped === 0) {
      merged.parallax.pptxMorphParallax = false;
    }
  }
  if (input.pptxMorphParallax !== undefined) {
    merged.parallax.pptxMorphParallax = input.pptxMorphParallax;
  }
  if (input.pptxTrigger !== undefined) {
    merged.pptxTrigger = input.pptxTrigger;
  }

  return merged;
}

/**
 * Resolves per-slide motion relative to the active deck motion.
 * When `slideMotion` is a partial object override without `preset` or `prompt`,
 * inherits the deck's resolved base preset/prompt rather than resetting to `minimalist` (fixes L14).
 */
export function resolveSlideMotion(
  deckMotion: ResolvedMotionConfig,
  slideMotion?: string | CustomMotionSpec | null,
): ResolvedMotionConfig {
  if (!slideMotion) {
    return deckMotion;
  }
  if (typeof slideMotion === 'string') {
    const trimmed = slideMotion.trim();
    return trimmed ? resolveMotion(trimmed) : deckMotion;
  }
  if (slideMotion.preset || slideMotion.prompt) {
    return resolveMotion(slideMotion);
  }
  return applyCustomOverrides(deckMotion, slideMotion);
}

/**
 * Resolves a motion preset ID, bilingual alias, free-form user prompt, or
 * granular CustomMotionSpec into a deterministic ResolvedMotionConfig.
 */
export function resolveMotion(
  input?: string | CustomMotionSpec | null,
): ResolvedMotionConfig {
  const defaultPreset = MOTION_PRESET_MAP.get('minimalist') ?? MOTION_PRESETS[0]!;

  if (!input) {
    return {
      ...clonePreset(defaultPreset),
      source: 'preset',
      matchedSignals: ['default:minimalist'],
    };
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        ...clonePreset(defaultPreset),
        source: 'preset',
        matchedSignals: ['default:minimalist'],
      };
    }

    const direct = findMotionPreset(trimmed);
    if (direct) {
      return {
        ...clonePreset(direct),
        source: 'preset',
        inputQuery: trimmed,
        matchedSignals: [`preset:${direct.id}`],
      };
    }

    return synthesizeFromPrompt(trimmed);
  }

  // Structured CustomMotionSpec
  const base = input.prompt
    ? synthesizeFromPrompt(input.prompt, input.preset)
    : resolveMotion(input.preset ?? 'minimalist');

  return applyCustomOverrides(base, input);
}

function synthesizeFromPrompt(prompt: string, explicitBaseId?: string): ResolvedMotionConfig {
  const norm = normalizeText(prompt);
  const rawLower = prompt.toLowerCase();
  const explicitBase = explicitBaseId ? findMotionPreset(explicitBaseId) : undefined;
  const scored = scoreBasePresetFromPrompt(norm);
  const basePreset = explicitBase ?? scored.preset;

  const result: ResolvedMotionConfig = {
    ...clonePreset(basePreset),
    id: explicitBase ? `${explicitBase.id}-custom` : `custom-${basePreset.id}`,
    name: `Custom Motion (${basePreset.name})`,
    nameVi: `Tùy biến (${basePreset.nameVi})`,
    source: 'prompt-synthesized',
    inputQuery: prompt,
    matchedSignals: [
      scored.score > 0 ? `base:${basePreset.id}` : `fallback-base:${basePreset.id}`,
    ],
  };

  for (const rule of TRANSITION_SIGNAL_RULES) {
    if (ruleMatches(rule, norm, rawLower)) {
      result.transition = rule.value;
      result.pptxTransition = mapTransitionToPptx(rule.value);
      result.matchedSignals.push(rule.label);
      break;
    }
  }

  for (const rule of ANIMATION_SIGNAL_RULES) {
    if (ruleMatches(rule, norm, rawLower)) {
      result.elementAnimation = rule.value;
      result.pptxEntrance = mapElementAnimationToPptx(rule.value);
      result.matchedSignals.push(rule.label);
      break;
    }
  }

  for (const rule of PARALLAX_STYLE_RULES) {
    if (ruleMatches(rule, norm, rawLower)) {
      result.parallax.style = rule.value;
      result.parallax.enabled = rule.value !== 'none';
      if (rule.value === 'none') {
        result.parallax.intensity = 0;
        result.parallax.pptxMorphParallax = false;
      }
      result.matchedSignals.push(rule.label);
      break;
    }
  }

  // Tempo modifiers (match accented "chậm" cleanly so "chạm"/"chấm" don't false-trigger)
  if (
    /\b(slow|dramatic|epic|calm|dreamy|muot cham|cham rai)\b/.test(norm) ||
    /\bchậm\b/.test(rawLower)
  ) {
    result.transitionDurationMs = Math.min(1800, Math.round(result.transitionDurationMs * 1.35));
    result.elementDurationMs = Math.min(1400, Math.round(result.elementDurationMs * 1.3));
    result.staggerMs = Math.min(240, Math.round(result.staggerMs * 1.25));
    result.matchedSignals.push('tempo:slow');
  } else if (/\b(fast|nhanh|snappy|energetic|punchy|rapid|toc do)\b/.test(norm)) {
    result.transitionDurationMs = Math.max(260, Math.round(result.transitionDurationMs * 0.72));
    result.elementDurationMs = Math.max(240, Math.round(result.elementDurationMs * 0.72));
    result.staggerMs = Math.max(35, Math.round(result.staggerMs * 0.72));
    result.matchedSignals.push('tempo:fast');
  }

  // Parallax depth modifiers
  if (/\b(heavy parallax|strong parallax|deep parallax|parallax manh|chieu sau manh|multi[\s-]?layer)\b/.test(norm)) {
    result.parallax.enabled = true;
    result.parallax.intensity = 0.9;
    result.parallax.layers = scaleLayers(0.9);
    result.parallax.pptxMorphParallax = true;
    result.matchedSignals.push('depth:heavy');
  } else if (/\b(subtle parallax|light parallax|parallax nhe|gentle depth)\b/.test(norm)) {
    result.parallax.enabled = true;
    result.parallax.intensity = 0.3;
    result.parallax.layers = scaleLayers(0.3);
    result.matchedSignals.push('depth:subtle');
  }

  return result;
}

function scaleLayers(intensity: number) {
  return {
    background: Number((0.25 * intensity).toFixed(2)),
    midground: Number((0.65 * intensity).toFixed(2)),
    foreground: Number((1.05 * intensity).toFixed(2)),
    accent: Number((1.5 * intensity).toFixed(2)),
  };
}

function clonePreset(preset: MotionPreset): MotionPreset {
  return {
    ...preset,
    aliases: [...preset.aliases],
    parallax: {
      ...preset.parallax,
      layers: { ...preset.parallax.layers },
    },
    visualAtmosphere: { ...preset.visualAtmosphere },
    suggestedPalette: { ...preset.suggestedPalette },
  };
}
