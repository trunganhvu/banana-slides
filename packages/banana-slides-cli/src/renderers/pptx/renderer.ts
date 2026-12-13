import { createRequire } from 'node:module';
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
  let cursorY = 0.45;
  if (spec.kicker) {
    slide.addText(spec.kicker.toUpperCase(), {
      objectName: 'slide-kicker',
      x: 0.65,
      y: cursorY,
      w: slideW - 1.3,
      h: 0.3,
      fontFace: bodyFont,
      fontSize: 11,
      bold: true,
      color: hexNoHash(theme.accent),
      charSpacing: 2,
    });
    cursorY += 0.3;
  }

  slide.addText(spec.title, {
    objectName: 'slide-title',
    x: 0.65,
    y: cursorY,
    w: slideW - 1.3,
    h: 0.65,
    fontFace: headingFont,
    fontSize: 28,
    bold: true,
    color: hexNoHash(theme.text),
  });
  cursorY += 0.68;

  if (spec.subtitle) {
    slide.addText(spec.subtitle, {
      objectName: 'slide-subtitle',
      x: 0.65,
      y: cursorY,
      w: slideW - 1.3,
      h: 0.42,
      fontFace: bodyFont,
      fontSize: 14,
      color: hexNoHash(theme.muted),
    });
    cursorY += 0.48;
  }

  return cursorY + 0.1;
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

    renderSlideLayout(pptx, slide, spec, theme, headingFont, bodyFont, slideW, slideH);

    // Footer (non-animated metadata bar)
    slide.addText(deck.title, {
      objectName: 'bg-footer-title',
      x: 0.65,
      y: slideH - 0.45,
      w: slideW - 2.4,
      h: 0.3,
      fontFace: bodyFont,
      fontSize: 10,
      color: hexNoHash(theme.muted),
    });
    slide.addText(`${idx + 1} / ${deck.slides.length}`, {
      objectName: 'bg-footer-page',
      x: slideW - 1.65,
      y: slideH - 0.45,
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
): void {
  const contentW = slideW - 1.3;

  switch (spec.layout) {
    case 'hero':
    case 'section': {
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
            text: `${col.heading}\n`,
            options: { fontSize: 19, bold: true, color: hexNoHash(theme.primary), fontFace: headingFont, breakLine: true },
          });
        }
        col.bullets.forEach((b) => {
          runs.push({
            text: `${b}\n`,
            options: { fontSize: 14, color: hexNoHash(theme.text), fontFace: bodyFont, bullet: true },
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
            text: `${col.heading}\n`,
            options: { fontSize: 18, bold: true, color: hexNoHash(col.highlight ? theme.primary : theme.text), fontFace: headingFont },
          },
          ...col.points.map((pt) => ({
            text: `${pt}\n`,
            options: { fontSize: 13.5, color: hexNoHash(theme.text), fontFace: bodyFont, bullet: true },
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
          x: 0.7,
          y: topY,
          w: contentW,
          h: slideH - topY - 0.9,
          showLegend: spec.chart.series.length > 1 || isPieLike,
          legendPos: 'b',
          showTitle: Boolean(spec.chart.title),
          title: spec.chart.title,
          titleColor: hexNoHash(theme.text),
          chartColors,
          valAxisLabelColor: hexNoHash(theme.muted),
          catAxisLabelColor: hexNoHash(theme.text),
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
