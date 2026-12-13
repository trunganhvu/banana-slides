import { resolveMotion } from '../motion/resolver.js';
import type { DeckSpec, SlideSpec } from '../types/deck.js';
import { DeckSpecSchema } from '../types/deck.js';
import type {
  DeckVisualBriefReport,
  VisualBriefItem,
  VisualDirectionSpec,
} from '../types/knowledge.js';
import type { ResolvedMotionConfig } from '../types/motion.js';
import { routeVisualTopic } from './visual-router.js';

interface ArtDirectionTemplate {
  artMedium: string;
  lightingAndMood: string;
  recommendedStorySlots: string;
}

export const DEFAULT_VISUAL_NEGATIVE_PROMPT =
  'no text, no words, no letters, no numbers, no watermarks, no logos, no captions, no UI chrome';

const PRESET_VISUAL_ART_DIRECTION: Record<string, ArtDirectionTemplate> = {
  historical: {
    artMedium:
      'Classical historical oil painting and museum-grade archival film still, rich natural wood, stone, parchment, and linen textures',
    lightingAndMood:
      'Warm golden-hour chiaroscuro sunlight with atmospheric mist, timeless documentary gravitas',
    recommendedStorySlots:
      'Use 2-3 story scenes across Opening (departure), Midpoint (turning point), and Closing (legacy)',
  },
  cartoon: {
    artMedium:
      'Expressive 2D hand-painted cel animation still, clean ink silhouettes, vibrant studio animation art',
    lightingAndMood:
      'Playful upbeat key lighting with crisp rim highlights and dynamic storytelling charm',
    recommendedStorySlots:
      'Use story scenes for character-led hook, conflict beat, and upbeat resolution',
  },
  tech: {
    artMedium:
      'Sleek futuristic hardware & architectural studio macro photography, brushed anodized metal, precision glass optics',
    lightingAndMood:
      'Clean volumetric rim light on deep obsidian backdrop with crisp holographic edge glow',
    recommendedStorySlots:
      'Use story scenes on Opening vision hook and Architecture reveal slide',
  },
  academic: {
    artMedium:
      'Refined editorial documentary photography and architectural university library composition, shallow depth of field',
    lightingAndMood:
      'Balanced natural daylight through tall windows, calm scholarly clarity',
    recommendedStorySlots:
      'Use 1-2 subtle story or split-right scenes for research context and real-world case study',
  },
  science: {
    artMedium:
      'Scientific macro & astrophotography-inspired visualization, precision laboratory glassware, crystalline optics',
    lightingAndMood:
      'Luminous bioluminescent and clean optical rim lighting with deep spatial depth',
    recommendedStorySlots:
      'Use story scenes on Opening discovery hook and Breakthrough mechanism slide',
  },
  cinema: {
    artMedium:
      'Anamorphic 35mm widescreen epic motion picture film still, shallow depth of field, painterly realism',
    lightingAndMood:
      'Dramatic golden key light, volumetric beams, deep rich shadows, theatrical narrative tension',
    recommendedStorySlots:
      '3-Act narrative cadence: Act I Opening hook (sail-out/zoom-in), Act II Midpoint conflict, Act III Climax/Homecoming (sail-return/zoom-out)',
  },
  lego: {
    artMedium:
      'Photorealistic tilt-shift macro photography of miniature interlocking ABS toy bricks and studio dioramas',
    lightingAndMood:
      'Crisp miniature tabletop studio lighting, playful tactile plastic specular highlights',
    recommendedStorySlots:
      'Use story scenes showing modular brick assembly in Act I, rebuilding mid-stream, and completed diorama',
  },
  minimalist: {
    artMedium:
      'Architectural minimalism and monochrome fine-art photography with generous negative space',
    lightingAndMood:
      'Soft diffused gallery light, calm uncluttered poise',
    recommendedStorySlots:
      'Use 1 clean Opening hero or split-right visual anchor without clutter',
  },
  cyberpunk: {
    artMedium:
      'Blade-Runner-inspired neon rain cinematography, wet reflective asphalt, dystopian mega-structure horizon',
    lightingAndMood:
      'Electric cyan and magenta neon rim light piercing nocturnal fog',
    recommendedStorySlots:
      'Use story scenes for atmospheric world-building opener and high-stakes climax slide',
  },
  botanical: {
    artMedium:
      'Organic botanical greenhouse fine-art photography and classical natural-history engraving realism',
    lightingAndMood:
      'Dappled morning sunlight filtering through foliage, serene restorative warmth',
    recommendedStorySlots:
      'Use story scenes for sustainable origin opener and regenerative impact close',
  },
  editorial: {
    artMedium:
      'High-fashion & longform magazine photojournalism, bold editorial framing with sculptural shadows',
    lightingAndMood:
      'Crisp studio strobe and natural window contrast, sophisticated cultural poise',
    recommendedStorySlots:
      'Use story or split-right portrait scenes for thesis opener and cultural shift section',
  },
  origami: {
    artMedium:
      'Tactile handmade washi paper craft macro diorama, crisp geometric folds and layered shadow boxes',
    lightingAndMood:
      'Warm raking side-light accentuating paper fibers and delicate layered shadows',
    recommendedStorySlots:
      'Use story scenes showing unfolded sheet, intricate transformation fold, and final sculpture',
  },
  'retro-arcade': {
    artMedium:
      'Detailed 16-bit / 32-bit pixel art vista with parallax mountain/sky layers and CRT phosphor bloom',
    lightingAndMood:
      'Nostalgic arcade glow, bold high-contrast sunset synthwave skyline',
    recommendedStorySlots:
      'Use story scenes for Level 1 start screen, Boss encounter midpoint, and Victory ending',
  },
  'luxury-gold': {
    artMedium:
      'Ultra-refined luxury atelier cinematography, brushed brass, veined obsidian marble, velvet drapery',
    lightingAndMood:
      'Warm candlelit amber highlights against deep noir shadows, understated opulence',
    recommendedStorySlots:
      'Use story scenes for prestige heritage opener and flagship showcase finale',
  },
  blueprint: {
    artMedium:
      'Architectural studio diorama blended with crisp technical drafting cyanotypes and scale model photography',
    lightingAndMood:
      'Cool precision drafting table illumination with clean engineering grid depth',
    recommendedStorySlots:
      'Use story or split-right scenes for structural overview and engineering milestone',
  },
  'comic-book': {
    artMedium:
      'Dynamic graphic-novel ink illustration with subtle halftone shading and bold foreshortened perspective',
    lightingAndMood:
      'Punchy dramatic rim lighting and high-energy action contrast',
    recommendedStorySlots:
      'Use story scenes for dynamic origin splash panel, twist splash, and finale panel',
  },
  watercolor: {
    artMedium:
      'Expressive wet-on-wet fine watercolor painting on textured cold-press cotton rag paper',
    lightingAndMood:
      'Luminous translucent pigment washes and delicate poetic warmth',
    recommendedStorySlots:
      'Use story scenes for lyrical opening wash, emotional turning point, and serene closing landscape',
  },
  'brutalist-swiss': {
    artMedium:
      'Stark brutalist concrete architecture photography blended with Swiss modernist poster geometry',
    lightingAndMood:
      'High-contrast midday directional sunlight casting crisp geometric shadows',
    recommendedStorySlots:
      'Use 1-2 stark architectural story or split frames to anchor manifesto slides',
  },
  'corporate-board': {
    artMedium:
      'Documentary executive photography, modern glass boardroom architecture and real industrial infrastructure',
    lightingAndMood:
      'Composed natural daylight, trustworthy institutional clarity without artificial filters',
    recommendedStorySlots:
      'Optional restrained split-right visual on opening or operational milestone slides (avoid heavy melodrama)',
  },
  'mba-case': {
    artMedium:
      'Clean business-journal documentary photography, global supply chain, factory, or urban skyline editorial',
    lightingAndMood:
      'Crisp neutral daylight with high editorial clarity and zero visual distraction',
    recommendedStorySlots:
      'Use split-right or subtle backdrop photo only for Case Context and Strategic Verdict',
  },
  'keynote-seminar': {
    artMedium:
      'Widescreen main-stage keynote photography and clean conceptual visual metaphors with refined atmosphere',
    lightingAndMood:
      'Focused auditorium spotlighting, inspiring forward momentum with high text legibility',
    recommendedStorySlots:
      'Use 2 hero/story moments for Opening Hook and Closing Vision without crowding data slides',
  },
  'studio-clay': {
    artMedium:
      'KeyShot-grade matte-clay 3D CAD cutaway industrial design render with Color Lock neutral clay albedos (#f1f0ea, #d6d4cc, #9b9991, #4b4e54), hairline architectural bevel edges, and selective semantic accents (#e05a1e, #2563eb)',
    lightingAndMood:
      'Soft overhead studio softbox key light with cool rim bounce and crisp ambient occlusion crevice shading on flat gallery paper (#f6f5f0) or studio obsidian (#111317)',
    recommendedStorySlots:
      'Prefer interactive layout: "diagram" (mode: "3d" or "isometric") with Dim & Illuminate steps; use raster story scenes only for physical hero context',
  },
  'tactile-diagram': {
    artMedium:
      'Dieter Rams / Braun industrial hardware instrument illustration, milled matte-ivory ceramic keycaps (#fbfaf6 / #eceae2), hairline orthogonal connectors, and tactile technical diagram composition',
    lightingAndMood:
      'Flat shadow-free drafting studio illumination with micro-bevel highlights on #f6f5f0 paper or #111317 obsidian, zero banded gradients',
    recommendedStorySlots:
      'Prefer declarative layout: "diagram" (mode: "tactile" or "isometric") with Dim & Illuminate step pills; reserve raster art for opening conceptual anchor',
  },
};

const CATEGORY_FALLBACK_DIRECTION: Record<ResolvedMotionConfig['category'], ArtDirectionTemplate> = {
  storytelling: PRESET_VISUAL_ART_DIRECTION['cinema']!,
  creative: PRESET_VISUAL_ART_DIRECTION['cartoon']!,
  technology: PRESET_VISUAL_ART_DIRECTION['tech']!,
  academic: PRESET_VISUAL_ART_DIRECTION['academic']!,
  corporate: PRESET_VISUAL_ART_DIRECTION['corporate-board']!,
  minimal: PRESET_VISUAL_ART_DIRECTION['minimalist']!,
  editorial: PRESET_VISUAL_ART_DIRECTION['editorial']!,
};

function hexToLuminance(hex: string): number {
  const match = hex.trim().match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return 0;
  const intVal = Number.parseInt(match[1]!, 16);
  const chan = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * chan((intVal >> 16) & 0xff) +
    0.7152 * chan((intVal >> 8) & 0xff) +
    0.0722 * chan(intVal & 0xff)
  );
}

function slugifyAscii(input: string): string {
  const ascii = input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii.slice(0, 28) || 'scene';
}

function inferKenBurns(
  slide: SlideSpec,
  slideIdx: number,
  totalSlides: number,
): VisualBriefItem['recommendedKenBurns'] {
  if (slide.image?.kenBurns) return slide.image.kenBurns;
  const corpus = `${slide.title} ${slide.subtitle ?? ''} ${slide.image?.caption ?? ''} ${slide.visualPrompt ?? ''}`.toLowerCase();
  if (/ra khoi|ra khơi|khoi hanh|khởi hành|depart|launch|set sail|setting sail|opening|act i\b|hoi i\b|hồi i\b/.test(corpus)) {
    return 'sail-out';
  }
  if (/tro ve|trở về|homecoming|return|harbor|cang ve|ben cang|act iii\b|hoi iii\b|hồi iii\b/.test(corpus)) {
    return 'sail-return';
  }
  if (slideIdx === 0) return 'zoom-in';
  if (slideIdx >= totalSlides - 2) return 'zoom-out';
  return 'zoom-in';
}

/**
 * Synthesizes palette-locked, style-matched visual art direction tokens for AI image generators
 * (zero API calls — pure deterministic guidance aligned to the deck's motion & palette).
 */
export function synthesizeVisualDirection(
  palette: { background: string; surface: string; primary: string; accent: string; text: string },
  motion: ResolvedMotionConfig,
  _query?: string,
): VisualDirectionSpec {
  const cleanId = motion.id.replace(/^custom-/, '');
  const baseTemplate =
    PRESET_VISUAL_ART_DIRECTION[cleanId] ??
    PRESET_VISUAL_ART_DIRECTION[motion.id] ??
    CATEGORY_FALLBACK_DIRECTION[motion.category] ??
    PRESET_VISUAL_ART_DIRECTION['minimalist']!;

  const isDark = hexToLuminance(palette.background) < 0.25;
  const toneLabel = isDark ? 'dark atmospheric moody contrast' : 'clean sunlit editorial contrast';

  return {
    styleId: cleanId,
    artMedium: baseTemplate.artMedium,
    lightingAndMood: baseTemplate.lightingAndMood,
    colorGrading: `${toneLabel} anchored to backdrop ${palette.background}, primary highlight ${palette.primary}, and warm/kinetic accent ${palette.accent}`,
    compositionRules:
      'Keep key subject framed in upper-center or right two-thirds; leave the lower-left third darker and calm for legible lower-third overlay typography',
    negativePrompt: DEFAULT_VISUAL_NEGATIVE_PROMPT,
    recommendedStorySlots: baseTemplate.recommendedStorySlots,
  };
}

/**
 * Compiles ready-to-execute, style-locked image generation prompts for story/image/visualPrompt slides
 * in any DeckSpec so external AI agents produce cohesive visuals synchronized to both content and style.
 */
export function compileDeckVisualBriefs(
  inputDeck: DeckSpec,
  options: { allSlides?: boolean; motionOverride?: string } = {},
): DeckVisualBriefReport {
  const deck = DeckSpecSchema.parse(inputDeck);
  const deckMotion = resolveMotion(options.motionOverride ?? deck.motion);
  const effectivePalette = {
    background: deck.theme?.background ?? deckMotion.suggestedPalette.background,
    surface: deck.theme?.surface ?? deckMotion.suggestedPalette.surface,
    primary: deck.theme?.primary ?? deckMotion.suggestedPalette.primary,
    accent: deck.theme?.accent ?? deckMotion.suggestedPalette.accent,
    text: deck.theme?.text ?? deckMotion.suggestedPalette.text,
  };
  const visualDirection = synthesizeVisualDirection(effectivePalette, deckMotion, deck.title);

  const aspectLabel = deck.aspectRatio === '4:3' ? '4:3 classical' : 'Widescreen 16:9';
  const briefs: VisualBriefItem[] = [];

  deck.slides.forEach((slide, idx) => {
    const shouldInclude =
      Boolean(options.allSlides) ||
      slide.layout === 'story' ||
      Boolean(slide.image) ||
      Boolean(slide.visualPrompt);

    if (!shouldInclude) return;

    const slideMotion = slide.motion
      ? resolveMotion(
          typeof slide.motion === 'string'
            ? slide.motion
            : { preset: deckMotion.id, ...slide.motion },
        )
      : deckMotion;
    const slideDirection =
      slideMotion.id === deckMotion.id
        ? visualDirection
        : synthesizeVisualDirection(effectivePalette, slideMotion, slide.title);

    const placement = slide.image?.placement ?? (slide.layout === 'story' ? 'full-bleed' : 'split-right');
    const isFullBleed = placement === 'full-bleed' || placement === 'backdrop';
    const compositionHint = isFullBleed
      ? slideDirection.compositionRules
      : 'Clean centered focal subject balanced for a vertical side frame';

    const sceneAnchorParts = [
      slide.visualPrompt ? `Scene: ${slide.visualPrompt.trim()}.` : '',
      `Narrative anchor ("${slide.title}"):`,
      slide.image?.caption ? `${slide.image.caption}.` : '',
      slide.subtitle ? slide.subtitle : '',
      !slide.subtitle && slide.quote?.text ? slide.quote.text.slice(0, 160) : '',
    ].filter(Boolean);

    const prompt = [
      `${aspectLabel} frame.`,
      `Art medium & look: ${slideDirection.artMedium}.`,
      sceneAnchorParts.join(' '),
      `Lighting & mood: ${slideDirection.lightingAndMood}.`,
      `Color grading: ${slideDirection.colorGrading}.`,
      `Composition: ${compositionHint}.`,
      `Strictly ${slideDirection.negativePrompt}.`,
    ].join(' ');

    const rawSrc = slide.image?.src?.trim();
    const isLocalPath =
      Boolean(rawSrc) && !/^(https?:|data:|javascript:|vbscript:)/i.test(rawSrc ?? '');
    const slideNumStr = String(idx + 1).padStart(2, '0');
    const suggestedAssetPath = isLocalPath
      ? rawSrc!
      : `assets/scene-${slideNumStr}-${slugifyAscii(slide.title)}.jpg`;

    const route = routeVisualTopic(
      `${slide.title} ${slide.subtitle ?? ''} ${slide.visualPrompt ?? ''}`,
    );

    briefs.push({
      slideNumber: idx + 1,
      slideId: slide.id ?? `slide-${idx + 1}`,
      layout: slide.layout,
      title: slide.title,
      suggestedAssetPath,
      aspectRatio: deck.aspectRatio,
      placement,
      recommendedKenBurns: inferKenBurns(slide, idx, deck.slides.length),
      prompt,
      negativePrompt: slideDirection.negativePrompt,
      visualRoute: {
        engine: route.engine,
        name: route.name,
        recommendedDiagramMode: route.recommendedDiagramMode,
        recommendedSpread: route.recommendedSpread,
        confidence: route.confidence,
        matchedSignals: route.matchedSignals,
      },
    });
  });

  return {
    deckTitle: deck.title,
    aspectRatio: deck.aspectRatio,
    motionPresetId: deckMotion.id,
    visualDirection,
    briefs,
  };
}
