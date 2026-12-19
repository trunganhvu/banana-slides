import { createRequire } from 'node:module';
import type PptxGenJSType from 'pptxgenjs';
import {
  hexNoHash,
  mapPptxFontFamily,
  resolveDeckTheme,
  resolveDefaultBulletStyle,
  resolveSlideImage,
  type RenderedTheme,
} from '../../core/index.js';
import { resolveMotion, resolveSlideMotion } from '../../motion/resolver.js';
import type { DeckSpec } from '../../types/deck.js';
import { DeckSpecSchema } from '../../types/deck.js';
import type { ResolvedMotionConfig } from '../../types/motion.js';
import { applyPptxBackdropMedia, registerPptxNarrativeLayouts } from './layouts/narrative.js';
import { registerPptxContentLayouts } from './layouts/content.js';
import { registerPptxDataLayouts } from './layouts/data.js';
import { registerPptxEditorialLayouts } from './layouts/editorial.js';
import { PptxLayoutRegistry, type PptxInstance, type PptxSlide } from './layouts/registry.js';
import { applyOoxmlMotionToPptx, type SlideMotionInstruction } from './ooxml-motion.js';

type PptxCtor = new () => PptxGenJSType.default;

const require = createRequire(import.meta.url);
const pptxModule = require('pptxgenjs') as PptxCtor | { default: PptxCtor };
const PptxGenJS: PptxCtor =
  typeof pptxModule === 'function' ? pptxModule : pptxModule.default;

export interface RenderPptxOptions {
  /** Override deck-wide motion preset ID or natural-language motion prompt. */
  motionOverride?: string;
  /** Optional base directory used to resolve relative local image paths. */
  baseDir?: string;
}

const layoutRegistry = new PptxLayoutRegistry();
registerPptxNarrativeLayouts(layoutRegistry);
registerPptxContentLayouts(layoutRegistry);
registerPptxDataLayouts(layoutRegistry);
registerPptxEditorialLayouts(layoutRegistry);

function addMorphParallaxBackdrop(
  pptx: PptxInstance,
  slide: PptxSlide,
  slideIdx: number,
  totalSlides: number,
  theme: RenderedTheme,
  motion: ResolvedMotionConfig,
  slideW: number,
  slideH: number,
): void {
  const progress = totalSlides > 1 ? slideIdx / (totalSlides - 1) : 0;
  const intensity = motion.parallax.enabled ? motion.parallax.intensity : 0;
  const shiftBg = progress * 1.4 * intensity * motion.parallax.layers.background;
  const shiftMid = progress * 2.2 * intensity * motion.parallax.layers.midground;
  const shiftAcc = progress * 2.8 * intensity * motion.parallax.layers.accent;

  const prefix = motion.parallax.pptxMorphParallax ? '!!' : 'bg-';
  const showOrbs = motion.visualAtmosphere.showOrbs !== false && intensity > 0;

  if (showOrbs) {
    slide.addShape(pptx.ShapeType.ellipse, {
      objectName: `${prefix}parallax-orb-primary`,
      x: slideW - 3.6 - shiftMid,
      y: -1.1 + shiftBg * 0.6,
      w: 4.4,
      h: 4.4,
      fill: { color: hexNoHash(theme.primary), transparency: 84 },
      line: { color: hexNoHash(theme.primary), transparency: 100 },
    });

    slide.addShape(pptx.ShapeType.ellipse, {
      objectName: `${prefix}parallax-orb-accent`,
      x: -1.0 + shiftAcc * 0.8,
      y: slideH - 2.6 - shiftBg * 0.5,
      w: 3.4,
      h: 3.4,
      fill: { color: hexNoHash(theme.accent), transparency: 86 },
      line: { color: hexNoHash(theme.accent), transparency: 100 },
    });
  }

  slide.addShape(pptx.ShapeType.rect, {
    objectName: `${prefix}parallax-accent-bar`,
    x: 0,
    y: 0,
    w: Math.max(0.8, slideW * ((slideIdx + 1) / Math.max(1, totalSlides))),
    h: 0.08,
    fill: { color: hexNoHash(theme.primary) },
    line: { color: hexNoHash(theme.primary), transparency: 100 },
  });
}

/**
 * Renders a validated DeckSpec into a 100% editable native PowerPoint `.pptx` Buffer
 * using pre-installed OS fonts, fitted non-overflowing text/tables, native charts,
 * Morph `!!` parallax & shared-element objects, and ECMA-376 OOXML transitions/animations.
 */
export async function renderPptxDeck(
  inputDeck: DeckSpec,
  options: RenderPptxOptions = {},
): Promise<Buffer> {
  const deck = DeckSpecSchema.parse(inputDeck);
  const deckMotion = resolveMotion(options.motionOverride ?? deck.motion);
  const theme = resolveDeckTheme(deck, deckMotion);
  // Zero-install OS-default font mapping for PowerPoint (fixes L6 kerning distortion)
  const headingFont = mapPptxFontFamily(theme.headingFont);
  const bodyFont = mapPptxFontFamily(theme.bodyFont);
  const defaultBulletStyle = deck.bulletStyle ?? resolveDefaultBulletStyle(deckMotion);

  const pptx = new PptxGenJS();
  pptx.layout = deck.aspectRatio === '4:3' ? 'LAYOUT_4x3' : 'LAYOUT_WIDE';
  pptx.title = deck.title;
  pptx.subject = deck.subtitle ?? deck.title;
  pptx.author = deck.author ?? 'banana-slides-cli';
  pptx.company = 'Banana Slides';

  const slideW = deck.aspectRatio === '4:3' ? 10 : 13.333;
  const slideH = 7.5;
  const contentW = slideW - 1.3;

  const instructions: SlideMotionInstruction[] = [];

  deck.slides.forEach((spec, idx) => {
    const slideMotion = resolveSlideMotion(deckMotion, spec.motion);
    instructions.push({ slideNumber: idx + 1, motion: slideMotion });

    const slide = pptx.addSlide();
    slide.background = { color: hexNoHash(theme.background) };

    addMorphParallaxBackdrop(
      pptx,
      slide,
      idx,
      deck.slides.length,
      theme,
      slideMotion,
      slideW,
      slideH,
    );

    const primaryView = spec.views?.[0];
    const effectiveSpec = primaryView
      ? {
          ...spec,
          chart: spec.chart ?? primaryView.chart,
          table: spec.table ?? primaryView.table,
          leaderboard: spec.leaderboard ?? primaryView.leaderboard,
          flowStream: spec.flowStream ?? primaryView.flowStream,
          timelineScrubber: spec.timelineScrubber ?? primaryView.timelineScrubber,
        }
      : spec;

    const resolvedImage = resolveSlideImage(effectiveSpec.image, options.baseDir, `Slide ${idx + 1}`);
    const baseCtx = {
      pptx,
      slide,
      spec: effectiveSpec,
      slideIndex: idx,
      totalSlides: deck.slides.length,
      theme,
      headingFont,
      bodyFont,
      slideW,
      slideH,
      contentW,
      language: deck.language,
      baseDir: options.baseDir,
      bulletStyle: effectiveSpec.bulletStyle ?? defaultBulletStyle,
      resolvedImage,
      hasBackdrop: false,
    };

    const hasBackdrop = applyPptxBackdropMedia(baseCtx);
    layoutRegistry.render(effectiveSpec.layout, { ...baseCtx, hasBackdrop });

    // Footer (respects light text on dark backdrop/story scrim!)
    const hasLetterbox = hasBackdrop && (spec.layout === 'story' ? spec.image?.letterbox !== false : spec.image?.letterbox === true);
    const footerY = hasLetterbox ? slideH - 0.64 : slideH - 0.45;
    const footerCol = hasBackdrop ? 'EDE5D6' : hexNoHash(theme.muted);
    const footerText = spec.source
      ? `${deck.title}  •  ${deck.language === 'vi' ? 'Nguồn' : 'Source'}: ${spec.source}`
      : deck.title;

    slide.addText(footerText, {
      objectName: 'bg-footer-title',
      x: 0.65,
      y: footerY,
      w: slideW - 2.4,
      h: 0.3,
      fontFace: bodyFont,
      fontSize: 9.5,
      color: footerCol,
    });
    slide.addText(`${idx + 1} / ${deck.slides.length}`, {
      objectName: 'bg-footer-page',
      x: slideW - 1.65,
      y: footerY,
      w: 1.0,
      h: 0.3,
      align: 'right',
      fontFace: bodyFont,
      fontSize: 10,
      color: footerCol,
    });

    if (spec.notes) {
      slide.addNotes(spec.notes);
    }
  });

  const rawOutput = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
  return applyOoxmlMotionToPptx(Buffer.from(rawOutput), instructions);
}
