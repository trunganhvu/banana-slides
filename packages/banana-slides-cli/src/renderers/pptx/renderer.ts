import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type PptxGenJSType from 'pptxgenjs';
import { resolveMotion } from '../../motion/resolver.js';
import type { DeckSpec, SlideSpec } from '../../types/deck.js';
import { DeckSpecSchema } from '../../types/deck.js';
import type { ResolvedMotionConfig } from '../../types/motion.js';
import { resolveDeckTheme, type RenderedTheme } from '../html/renderer.js';
import { applyOoxmlMotionToPptx, type SlideMotionInstruction } from './ooxml-motion.js';

type PptxCtor = new () => PptxGenJSType.default;
type PptxInstance = PptxGenJSType.default;
type PptxSlide = PptxGenJSType.default.Slide;
type PptxTextProps = PptxGenJSType.default.TextProps;
type PptxTableRow = PptxGenJSType.default.TableRow;

// Load via createRequire so Node ESM resolves pptxgenjs's CJS build cleanly
// (pptxgenjs@4.0.1 ships dist/pptxgen.es.js without "type": "module" in its package.json).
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

function resolvePptxImageSource(
  src: string,
  baseDir?: string,
): { path?: string; data?: string } | undefined {
  const trimmed = src.trim();
  if (!trimmed) return undefined;
  if (/^data:image\/(png|jpe?g|webp|gif);/i.test(trimmed)) {
    return { data: trimmed };
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(trimmed) && !/^[a-zA-Z]:[\\/]/.test(trimmed)) {
    return undefined;
  }
  const resolved = path.isAbsolute(trimmed)
    ? trimmed
    : baseDir
      ? path.resolve(baseDir, trimmed)
      : path.resolve(trimmed);
  try {
    if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
      return { path: resolved };
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function hexNoHash(color: string, fallback = '38BDF8'): string {
  const match = color.trim().match(/^#?([0-9a-fA-F]{6})$/);
  return match ? match[1]!.toUpperCase() : fallback;
}

function firstFontFamily(fontStack: string): string {
  const first = fontStack.split(',')[0]?.replace(/["']/g, '').trim();
  return first && first.length > 0 ? first : 'Calibri';
}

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
    // Background parallax orb (moves slowly across slides under PowerPoint Morph)
    slide.addShape(pptx.ShapeType.ellipse, {
      objectName: `${prefix}parallax-orb-primary`,
      x: slideW - 3.6 - shiftMid,
      y: -1.1 + shiftBg * 0.6,
      w: 4.4,
      h: 4.4,
      fill: { color: hexNoHash(theme.primary), transparency: 84 },
      line: { color: hexNoHash(theme.primary), transparency: 100 },
    });

    // Secondary parallax orb (travels at accent layer velocity)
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

  // Top progress / motion accent bar (morphs width smoothly across slides)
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

function addSlideHeader(
  slide: PptxSlide,
  spec: SlideSpec,
  theme: RenderedTheme,
  headingFont: string,
  bodyFont: string,
  slideW: number,
): number {
  let cursorY = 0.42;
  if (spec.kicker) {
    slide.addText(spec.kicker.toUpperCase(), {
      objectName: 'slide-kicker',
      x: 0.65,
      y: cursorY,
      w: slideW - 1.3,
      h: 0.28,
      fontFace: bodyFont,
      fontSize: 10.5,
      bold: true,
      color: hexNoHash(theme.accent),
      charSpacing: 2,
    });
    cursorY += 0.3;
  }

  const titleLines = Math.min(3, Math.max(1, Math.ceil(spec.title.length / 46)));
  const titleFontSize = spec.title.length > 56 ? 24 : 28;
  const titleH = titleLines * (titleFontSize === 24 ? 0.42 : 0.48) + 0.12;

  slide.addText(spec.title, {
    objectName: 'slide-title',
    x: 0.65,
    y: cursorY,
    w: slideW - 1.3,
    h: titleH,
    valign: 'top',
    fontFace: headingFont,
    fontSize: titleFontSize,
    bold: true,
    color: hexNoHash(theme.text),
  });
  cursorY += titleH + 0.04;

  if (spec.subtitle) {
    const subLines = Math.min(2, Math.max(1, Math.ceil(spec.subtitle.length / 78)));
    const subH = subLines * 0.3 + 0.1;
    slide.addText(spec.subtitle, {
      objectName: 'slide-subtitle',
      x: 0.65,
      y: cursorY,
      w: slideW - 1.3,
      h: subH,
      valign: 'top',
      fontFace: bodyFont,
      fontSize: 13.5,
      color: hexNoHash(theme.muted),
    });
    cursorY += subH + 0.06;
  }

  return cursorY + 0.08;
}

/**
 * Renders a validated DeckSpec into a 100% editable native PowerPoint `.pptx` Buffer
 * with native shapes, editable text boxes, tables, native PowerPoint charts, speaker notes,
 * Morph `!!layer` parallax objects, and ECMA-376 OOXML transitions & entrance animations.
 */
export async function renderPptxDeck(
  inputDeck: DeckSpec,
  options: RenderPptxOptions = {},
): Promise<Buffer> {
  const deck = DeckSpecSchema.parse(inputDeck);
  const deckMotion = resolveMotion(options.motionOverride ?? deck.motion);
  const theme = resolveDeckTheme(deck, deckMotion);
  const headingFont = firstFontFamily(theme.headingFont);
  const bodyFont = firstFontFamily(theme.bodyFont);

  const pptx = new PptxGenJS();
  pptx.layout = deck.aspectRatio === '4:3' ? 'LAYOUT_4x3' : 'LAYOUT_WIDE';
  pptx.title = deck.title;
  pptx.subject = deck.subtitle ?? deck.title;
  pptx.author = deck.author ?? 'banana-slides-cli';
  pptx.company = 'Banana Slides';

  const slideW = deck.aspectRatio === '4:3' ? 10 : 13.333;
  const slideH = 7.5;

  const instructions: SlideMotionInstruction[] = [];

  deck.slides.forEach((spec, idx) => {
    const slideMotion = spec.motion ? resolveMotion(spec.motion) : deckMotion;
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

    renderSlideLayout(
      pptx,
      slide,
      spec,
      theme,
      headingFont,
      bodyFont,
      slideW,
      slideH,
      deck.language,
      options.baseDir,
    );

    // Footer (non-animated metadata bar)
    const footerY =
      spec.layout === 'story' && spec.image?.letterbox !== false ? slideH - 0.64 : slideH - 0.45;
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
      color: hexNoHash(theme.muted),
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
      color: hexNoHash(theme.muted),
    });

    if (spec.notes) {
      slide.addNotes(spec.notes);
    }
  });

  const rawOutput = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
  return applyOoxmlMotionToPptx(Buffer.from(rawOutput), instructions);
}

function renderSlideLayout(
  pptx: PptxInstance,
  slide: PptxSlide,
  spec: SlideSpec,
  theme: RenderedTheme,
  headingFont: string,
  bodyFont: string,
  slideW: number,
  slideH: number,
  language: DeckSpec['language'],
  baseDir?: string,
): void {
  const contentW = slideW - 1.3;

  switch (spec.layout) {
    case 'story': {
      const resolvedImg = spec.image ? resolvePptxImageSource(spec.image.src, baseDir) : undefined;
      if (resolvedImg) {
        slide.addImage({
          ...resolvedImg,
          x: 0,
          y: 0,
          w: slideW,
          h: slideH,
          sizing: { type: 'cover', w: slideW, h: slideH },
        });
      }

      // Dark lower-third cinema scrim so text reads crisply over the scene
      slide.addShape(pptx.ShapeType.rect, {
        objectName: 'bg-story-scrim',
        x: 0,
        y: slideH * 0.48,
        w: slideW,
        h: slideH * 0.52,
        fill: { color: hexNoHash(theme.background), transparency: 24 },
        line: { color: hexNoHash(theme.background), transparency: 100 },
      });

      if (spec.image?.letterbox !== false) {
        slide.addShape(pptx.ShapeType.rect, {
          objectName: 'bg-letterbox-top',
          x: 0,
          y: 0,
          w: slideW,
          h: 0.32,
          fill: { color: '060504' },
          line: { color: '060504', transparency: 100 },
        });
        slide.addShape(pptx.ShapeType.rect, {
          objectName: 'bg-letterbox-bottom',
          x: 0,
          y: slideH - 0.32,
          w: slideW,
          h: 0.32,
          fill: { color: '060504' },
          line: { color: '060504', transparency: 100 },
        });
      }

      let cursorY = 4.35;
      if (spec.image?.caption) {
        slide.addText(spec.image.caption.toUpperCase(), {
          objectName: 'story-caption',
          x: 0.65,
          y: cursorY,
          w: Math.min(contentW, 7.6),
          h: 0.34,
          margin: 6,
          fontFace: bodyFont,
          fontSize: 10.5,
          bold: true,
          color: hexNoHash(theme.primary),
          fill: { color: '0E0B08', transparency: 22 },
          line: { color: hexNoHash(theme.primary), width: 1 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.16,
          charSpacing: 1.5,
        });
        cursorY += 0.42;
      }

      if (spec.kicker) {
        slide.addText(spec.kicker.toUpperCase(), {
          objectName: 'story-kicker',
          x: 0.65,
          y: cursorY,
          w: contentW,
          h: 0.28,
          fontFace: bodyFont,
          fontSize: 10.5,
          bold: true,
          color: hexNoHash(theme.accent),
          charSpacing: 2,
        });
        cursorY += 0.28;
      }

      slide.addText(spec.title, {
        objectName: 'story-title',
        x: 0.65,
        y: cursorY,
        w: contentW,
        h: 0.92,
        fontFace: headingFont,
        fontSize: spec.title.length > 52 ? 28 : 34,
        bold: true,
        color: 'FAF5EA',
      });
      cursorY += 0.96;

      if (spec.subtitle) {
        slide.addText(spec.subtitle, {
          objectName: 'story-subtitle',
          x: 0.65,
          y: cursorY,
          w: contentW - 0.8,
          h: Math.max(0.55, slideH - 0.8 - cursorY),
          fontFace: bodyFont,
          fontSize: 15.5,
          color: 'F4ECDD',
          valign: 'top',
        });
      }
      return;
    }

    case 'hero': {
      if (spec.kicker) {
        slide.addText(spec.kicker.toUpperCase(), {
          objectName: 'hero-kicker',
          x: 1.0,
          y: 1.75,
          w: slideW - 2.0,
          h: 0.38,
          align: 'center',
          fontFace: bodyFont,
          fontSize: 13,
          bold: true,
          color: hexNoHash(theme.accent),
          charSpacing: 3,
        });
      }

      slide.addText(spec.title, {
        objectName: 'hero-title',
        x: 0.9,
        y: 2.25,
        w: slideW - 1.8,
        h: 1.6,
        align: 'center',
        valign: 'middle',
        fontFace: headingFont,
        fontSize: 42,
        bold: true,
        color: hexNoHash(theme.text),
      });

      if (spec.subtitle) {
        slide.addText(spec.subtitle, {
          objectName: 'hero-subtitle',
          x: 1.4,
          y: 4.0,
          w: slideW - 2.8,
          h: 0.9,
          align: 'center',
          fontFace: bodyFont,
          fontSize: 18,
          color: hexNoHash(theme.muted),
        });
      }

      if (spec.bullets?.length) {
        const pillCount = Math.min(4, spec.bullets.length);
        const pillW = Math.min(2.6, (contentW - (pillCount - 1) * 0.2) / pillCount);
        const totalW = pillCount * pillW + (pillCount - 1) * 0.2;
        const startX = (slideW - totalW) / 2;

        spec.bullets.slice(0, pillCount).forEach((b, i) => {
          slide.addText(b, {
            objectName: `hero-pill-${i}`,
            x: startX + i * (pillW + 0.2),
            y: 5.2,
            w: pillW,
            h: 0.5,
            align: 'center',
            valign: 'middle',
            fontFace: bodyFont,
            fontSize: 12,
            bold: true,
            color: hexNoHash(theme.text),
            fill: { color: hexNoHash(theme.surface) },
            line: { color: hexNoHash(theme.primary), width: 1 },
            shape: pptx.ShapeType.roundRect,
            rectRadius: 0.25,
          });
        });
      }
      return;
    }

    case 'section': {
      slide.addShape(pptx.ShapeType.rect, {
        objectName: 'section-bar',
        x: 0.8,
        y: 2.05,
        w: 0.12,
        h: 2.9,
        fill: { color: hexNoHash(theme.primary) },
        line: { color: hexNoHash(theme.primary), transparency: 100 },
      });
      if (spec.kicker) {
        slide.addText(spec.kicker.toUpperCase(), {
          objectName: 'section-kicker',
          x: 1.15,
          y: 2.05,
          w: slideW - 2.0,
          h: 0.36,
          fontFace: bodyFont,
          fontSize: 12,
          bold: true,
          color: hexNoHash(theme.accent),
          charSpacing: 2.5,
        });
      }
      slide.addText(spec.title, {
        objectName: 'section-title',
        x: 1.15,
        y: 2.5,
        w: slideW - 2.0,
        h: 1.5,
        valign: 'top',
        fontFace: headingFont,
        fontSize: 38,
        bold: true,
        color: hexNoHash(theme.text),
      });
      if (spec.subtitle) {
        slide.addText(spec.subtitle, {
          objectName: 'section-subtitle',
          x: 1.15,
          y: 4.1,
          w: slideW - 2.2,
          h: 0.85,
          valign: 'top',
          fontFace: bodyFont,
          fontSize: 17,
          color: hexNoHash(theme.muted),
        });
      }
      return;
    }

    case 'metrics': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const metrics = spec.metrics ?? [];
      const count = Math.max(1, Math.min(4, metrics.length));
      const gap = 0.25;
      const cardW = (contentW - gap * (count - 1)) / count;
      const cardH = Math.min(3.4, slideH - topY - 1.1);

      metrics.slice(0, 4).forEach((m, i) => {
        const x = 0.65 + i * (cardW + gap);
        slide.addShape(pptx.ShapeType.roundRect, {
          objectName: `metric-card-${i}`,
          x,
          y: topY + 0.25,
          w: cardW,
          h: cardH,
          fill: { color: hexNoHash(theme.surface) },
          line: { color: hexNoHash(theme.primary), width: 1.2 },
          rectRadius: 0.12,
        });
        slide.addText(
          [
            { text: `${m.value}\n`, options: { fontSize: 34, bold: true, color: hexNoHash(theme.primary), fontFace: headingFont } },
            { text: `${m.label}\n`, options: { fontSize: 14, bold: true, color: hexNoHash(theme.text), fontFace: bodyFont } },
            ...(m.delta ? [{ text: m.delta, options: { fontSize: 12, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont } }] : []),
          ],
          {
            objectName: `metric-text-${i}`,
            x: x + 0.15,
            y: topY + 0.5,
            w: cardW - 0.3,
            h: cardH - 0.5,
            align: 'center',
            valign: 'middle',
          },
        );
      });
      return;
    }

    case 'cards': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const visibleCards = (spec.cards ?? []).slice(0, 6);
      const cols = visibleCards.length <= 2 ? Math.max(1, visibleCards.length) : visibleCards.length === 4 ? 2 : 3;
      const rows = Math.ceil(visibleCards.length / cols) || 1;
      const gapX = 0.25;
      const gapY = 0.25;
      const availH = Math.max(1.5, slideH - topY - 0.85);
      const cardW = (contentW - gapX * (cols - 1)) / cols;
      const cardH = (availH - gapY * (rows - 1)) / rows;

      visibleCards.forEach((card, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = 0.65 + col * (cardW + gapX);
        const y = topY + row * (cardH + gapY);

        slide.addText(
          [
            ...(card.tag ? [{ text: `${card.tag.toUpperCase()}\n`, options: { fontSize: 10, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont } }] : []),
            { text: `${card.title}\n`, options: { fontSize: 17, bold: true, color: hexNoHash(theme.text), fontFace: headingFont } },
            { text: card.body, options: { fontSize: 13, color: hexNoHash(theme.muted), fontFace: bodyFont } },
          ],
          {
            objectName: `feature-card-${i}`,
            x,
            y,
            w: cardW,
            h: cardH,
            valign: 'top',
            margin: 12,
            fill: { color: hexNoHash(theme.surface) },
            line: { color: hexNoHash(theme.primary), width: 1 },
            shape: pptx.ShapeType.roundRect,
            rectRadius: 0.1,
          },
        );
      });
      return;
    }

    case 'two-column': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const colW = (contentW - 0.35) / 2;
      const colH = slideH - topY - 0.9;

      [spec.leftColumn, spec.rightColumn].forEach((col, i) => {
        if (!col) return;
        const x = 0.65 + i * (colW + 0.35);
        const runs: PptxTextProps[] = [];
        if (col.heading) {
          runs.push({
            text: col.heading,
            options: { fontSize: 19, bold: true, color: hexNoHash(theme.primary), fontFace: headingFont, breakLine: true },
          });
        }
        col.bullets.forEach((b, bIdx) => {
          runs.push({
            text: b,
            options: {
              fontSize: 14,
              color: hexNoHash(theme.text),
              fontFace: bodyFont,
              bullet: true,
              breakLine: bIdx < col.bullets.length - 1,
            },
          });
        });

        slide.addText(runs, {
          objectName: `two-col-${i}`,
          x,
          y: topY,
          w: colW,
          h: colH,
          valign: 'top',
          margin: 14,
          fill: { color: hexNoHash(theme.surface) },
          line: { color: hexNoHash(theme.muted), transparency: 65, width: 1 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.1,
        });
      });
      return;
    }

    case 'timeline': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const steps = spec.timeline ?? [];
      const count = Math.max(1, Math.min(5, steps.length));
      const gap = 0.2;
      const cardW = (contentW - gap * (count - 1)) / count;
      const cardH = Math.min(3.8, slideH - topY - 1.0);

      steps.slice(0, 5).forEach((step, i) => {
        const x = 0.65 + i * (cardW + gap);
        slide.addText(
          [
            { text: `${step.period}\n`, options: { fontSize: 12, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont } },
            { text: `${step.title}\n`, options: { fontSize: 16, bold: true, color: hexNoHash(theme.text), fontFace: headingFont } },
            ...(step.detail ? [{ text: step.detail, options: { fontSize: 12.5, color: hexNoHash(theme.muted), fontFace: bodyFont } }] : []),
          ],
          {
            objectName: `timeline-step-${i}`,
            x,
            y: topY + 0.2,
            w: cardW,
            h: cardH,
            valign: 'top',
            margin: 12,
            fill: { color: hexNoHash(theme.surface) },
            line: { color: hexNoHash(theme.primary), width: 1.2 },
            shape: pptx.ShapeType.roundRect,
            rectRadius: 0.1,
          },
        );
      });
      return;
    }

    case 'comparison': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const cols = spec.comparison ?? [];
      const count = Math.max(1, Math.min(3, cols.length));
      const gap = 0.28;
      const colW = (contentW - gap * (count - 1)) / count;
      const colH = slideH - topY - 0.9;

      cols.slice(0, 3).forEach((col, i) => {
        const x = 0.65 + i * (colW + gap);
        const runs: PptxTextProps[] = [
          {
            text: col.heading,
            options: { fontSize: 18, bold: true, color: hexNoHash(col.highlight ? theme.primary : theme.text), fontFace: headingFont, breakLine: true },
          },
          ...col.points.map((pt, ptIdx) => ({
            text: pt,
            options: {
              fontSize: 13.5,
              color: hexNoHash(theme.text),
              fontFace: bodyFont,
              bullet: true,
              breakLine: ptIdx < col.points.length - 1,
            },
          })),
        ];

        slide.addText(runs, {
          objectName: `comparison-col-${i}`,
          x,
          y: topY,
          w: colW,
          h: colH,
          valign: 'top',
          margin: 14,
          fill: { color: hexNoHash(theme.surface) },
          line: { color: hexNoHash(col.highlight ? theme.primary : theme.muted), width: col.highlight ? 2.2 : 1 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.1,
        });
      });
      return;
    }

    case 'quote': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const q = spec.quote;
      slide.addText(
        [
          { text: `"${q?.text ?? spec.subtitle ?? spec.title}"\n\n`, options: { fontSize: 24, italic: true, color: hexNoHash(theme.text), fontFace: headingFont } },
          ...(q?.author ? [{ text: `— ${q.author}${q.role ? `, ${q.role}` : ''}`, options: { fontSize: 14, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont } }] : []),
        ],
        {
          objectName: 'quote-block',
          x: 1.0,
          y: topY + 0.3,
          w: slideW - 2.0,
          h: slideH - topY - 1.5,
          valign: 'middle',
          margin: 24,
          fill: { color: hexNoHash(theme.surface) },
          line: { color: hexNoHash(theme.primary), width: 2 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.12,
        },
      );
      return;
    }

    case 'chart': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const hasTakeaways = Boolean(spec.bullets && spec.bullets.length > 0);
      const chartW = hasTakeaways ? contentW * 0.63 : contentW;
      const chartH = Math.max(2.2, slideH - topY - 0.85);

      if (spec.chart) {
        const chartType =
          spec.chart.type === 'line'
            ? pptx.ChartType.line
            : spec.chart.type === 'pie'
              ? pptx.ChartType.pie
              : spec.chart.type === 'donut'
                ? pptx.ChartType.doughnut
                : pptx.ChartType.bar;

        const labels = spec.chart.labels;
        const defaultColors = [
          hexNoHash(theme.primary),
          hexNoHash(theme.accent),
          '10B981',
          'F59E0B',
          'EC4899',
          '8B5CF6',
        ];
        const isPieLike = spec.chart.type === 'pie' || spec.chart.type === 'donut';

        const data = spec.chart.series.map((s) => {
          const normalized = labels.map((_, i) => {
            const raw = s.values[i];
            const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
            return isPieLike ? Math.max(0, num) : num;
          });
          return {
            name: s.name,
            labels,
            values: normalized,
          };
        });

        const chartColors = isPieLike
          ? defaultColors
          : spec.chart.series.map((s, idx) =>
              s.color && /^#?[0-9a-fA-F]{6}$/.test(s.color.trim())
                ? hexNoHash(s.color)
                : defaultColors[idx % defaultColors.length]!,
            );

        slide.addChart(chartType, data, {
          x: 0.65,
          y: topY,
          w: chartW,
          h: chartH,
          showLegend: spec.chart.series.length > 1 || isPieLike,
          legendPos: 'b',
          legendColor: hexNoHash(theme.text),
          legendFontFace: bodyFont,
          legendFontSize: 10.5,
          showTitle: Boolean(spec.chart.title),
          title: spec.chart.title,
          titleColor: hexNoHash(theme.text),
          titleFontFace: headingFont,
          chartColors,
          showValue: !isPieLike,
          showPercent: isPieLike,
          dataLabelColor: hexNoHash(theme.text),
          dataLabelFontSize: 9.5,
          valAxisLabelColor: hexNoHash(theme.muted),
          catAxisLabelColor: hexNoHash(theme.text),
          valGridLine: { color: hexNoHash(theme.muted), style: 'dash', size: 0.5 },
        });
      }

      if (hasTakeaways) {
        const takeaways = spec.bullets!.slice(0, 4);
        const noteX = 0.65 + chartW + 0.3;
        const noteW = contentW - chartW - 0.3;
        const noteRuns: PptxTextProps[] = [
          {
            text: language === 'vi' ? 'Điểm nhấn chính' : 'Key Takeaways',
            options: {
              fontSize: 14,
              bold: true,
              color: hexNoHash(theme.primary),
              fontFace: headingFont,
              breakLine: true,
            },
          },
          ...takeaways.map((b, bIdx) => ({
            text: b,
            options: {
              fontSize: 12.5,
              color: hexNoHash(theme.text),
              fontFace: bodyFont,
              bullet: true,
              breakLine: bIdx < takeaways.length - 1,
            },
          })),
        ];
        slide.addText(noteRuns, {
          objectName: 'chart-takeaways',
          x: noteX,
          y: topY,
          w: noteW,
          h: chartH,
          valign: 'top',
          margin: 14,
          fill: { color: hexNoHash(theme.surface) },
          line: { color: hexNoHash(theme.primary), width: 1 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.1,
        });
      }
      return;
    }

    case 'table': {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      if (spec.table) {
        const colCount = spec.table.headers.length;
        const maxRows = 10;
        const visibleRows = spec.table.rows.slice(0, maxRows);
        const bodyFontSize = visibleRows.length > 6 ? 10.5 : 12.5;
        const availH = Math.max(1.6, slideH - topY - 0.85);
        const rowH = Math.min(0.55, availH / (visibleRows.length + 1));

        const tableRows: PptxTableRow[] = [
          spec.table.headers.map((h) => ({
            text: h,
            options: {
              bold: true,
              color: hexNoHash(theme.background),
              fill: { color: hexNoHash(theme.primary) },
              fontFace: headingFont,
              fontSize: Math.max(11, bodyFontSize + 0.5),
            },
          })),
          ...visibleRows.map((r) =>
            Array.from({ length: colCount }, (_, colIdx) => ({
              text: r[colIdx] ?? '',
              options: {
                color: hexNoHash(theme.text),
                fill: { color: hexNoHash(theme.surface) },
                fontFace: bodyFont,
                fontSize: bodyFontSize,
              },
            })),
          ),
        ];

        slide.addTable(tableRows, {
          x: 0.65,
          y: topY,
          w: contentW,
          rowH,
          border: { pt: 0.75, color: hexNoHash(theme.muted) },
          margin: 5,
        });
      }
      return;
    }

    case 'cta': {
      if (spec.kicker) {
        slide.addText(spec.kicker.toUpperCase(), {
          objectName: 'cta-kicker',
          x: 1.0,
          y: 1.4,
          w: slideW - 2.0,
          h: 0.36,
          align: 'center',
          fontFace: bodyFont,
          fontSize: 12,
          bold: true,
          color: hexNoHash(theme.accent),
          charSpacing: 2.5,
        });
      }
      slide.addText(spec.title, {
        objectName: 'cta-title',
        x: 1.0,
        y: 1.9,
        w: slideW - 2.0,
        h: 1.4,
        align: 'center',
        valign: 'middle',
        fontFace: headingFont,
        fontSize: 38,
        bold: true,
        color: hexNoHash(theme.text),
      });
      if (spec.subtitle) {
        slide.addText(spec.subtitle, {
          objectName: 'cta-subtitle',
          x: 1.4,
          y: 3.4,
          w: slideW - 2.8,
          h: 0.8,
          align: 'center',
          fontFace: bodyFont,
          fontSize: 17,
          color: hexNoHash(theme.muted),
        });
      }
      if (spec.cta) {
        slide.addText(spec.cta.label, {
          objectName: 'cta-button',
          x: (slideW - 4.4) / 2,
          y: 4.5,
          w: 4.4,
          h: 0.85,
          align: 'center',
          valign: 'middle',
          fontFace: headingFont,
          fontSize: 18,
          bold: true,
          color: hexNoHash(theme.background),
          fill: { color: hexNoHash(theme.primary) },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.2,
        });
        if (spec.cta.url || spec.cta.note) {
          slide.addText([spec.cta.url, spec.cta.note].filter(Boolean).join('  •  '), {
            objectName: 'cta-meta',
            x: 1.0,
            y: 5.55,
            w: slideW - 2.0,
            h: 0.45,
            align: 'center',
            fontFace: bodyFont,
            fontSize: 13,
            color: hexNoHash(theme.accent),
          });
        }
      }
      return;
    }

    case 'bullets':
    default: {
      const topY = addSlideHeader(slide, spec, theme, headingFont, bodyFont, slideW);
      const visibleBullets = (spec.bullets ?? []).slice(0, 6);
      const gap = 0.1;
      const availH = Math.max(1.5, slideH - topY - 0.8);
      const rowH = Math.min(
        0.88,
        (availH - gap * Math.max(0, visibleBullets.length - 1)) / Math.max(1, visibleBullets.length),
      );

      visibleBullets.forEach((item, i) => {
        slide.addText(item, {
          objectName: `bullet-card-${i}`,
          x: 0.65,
          y: topY + i * (rowH + gap),
          w: contentW,
          h: rowH,
          valign: 'middle',
          margin: 12,
          fontFace: bodyFont,
          fontSize: 15.5,
          color: hexNoHash(theme.text),
          fill: { color: hexNoHash(theme.surface) },
          line: { color: hexNoHash(theme.primary), width: 1 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.08,
        });
      });
    }
  }
}
