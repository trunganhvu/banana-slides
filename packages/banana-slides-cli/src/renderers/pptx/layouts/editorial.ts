import { hexNoHash } from '../../../core/color.js';
import { stripInlineMarkers } from '../../../core/rich-text.js';
import { addPptxHeader } from './narrative.js';
import type { PptxLayoutRegistry } from './registry.js';

/**
 * Registers clean, editable PPTX fallback handlers for the 5 Editorial Generative layouts
 * so `build --format both` and `renderPptxDeck` never break on editorial DeckSpecs.
 */
export function registerPptxEditorialLayouts(registry: PptxLayoutRegistry): void {
  registry.register('glyph-hero', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideW, slideH } = ctx;
    const glyphText = spec.glyphHero?.text ?? spec.title.slice(0, 8);
    slide.addText(glyphText, {
      objectName: 'ed-glyph-numeral',
      x: 0.65,
      y: 1.5,
      w: slideW - 1.3,
      h: 2.1,
      align: 'center',
      fontFace: 'Consolas',
      fontSize: 72,
      bold: true,
      color: hexNoHash(theme.accent),
    });
    slide.addText(stripInlineMarkers(spec.title), {
      objectName: 'ed-glyph-title',
      x: 0.85,
      y: 3.75,
      w: slideW - 1.7,
      h: 0.9,
      align: 'center',
      fontFace: headingFont,
      fontSize: 30,
      bold: true,
      color: hexNoHash(theme.text),
    });
    if (spec.subtitle) {
      slide.addText(stripInlineMarkers(spec.subtitle), {
        objectName: 'ed-glyph-subtitle',
        x: 1.2,
        y: Math.min(slideH - 1.4, 4.8),
        w: slideW - 2.4,
        h: 0.7,
        align: 'center',
        fontFace: bodyFont,
        fontSize: 15,
        color: hexNoHash(theme.muted),
      });
    }
    if (spec.kicker) {
      slide.addText(spec.kicker.toUpperCase(), {
        objectName: 'ed-glyph-kicker',
        x: 0.85,
        y: 0.95,
        w: slideW - 1.7,
        h: 0.35,
        align: 'center',
        fontFace: 'Consolas',
        fontSize: 11,
        bold: true,
        color: hexNoHash(theme.muted),
      });
    }
  });

  registry.register('chapter-grid', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, contentW } = ctx;
    const startY = addPptxHeader(ctx);
    const items = (spec.chapters ?? []).slice(0, 6);
    if (items.length === 0) return;

    const cols = items.length <= 4 ? 2 : 3;
    const gap = 0.22;
    const cardW = (contentW - gap * (cols - 1)) / cols;
    const rows = Math.ceil(items.length / cols);
    const cardH = Math.min(2.1, (6.55 - startY - gap * (rows - 1)) / rows);

    items.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = 0.65 + col * (cardW + gap);
      const y = startY + row * (cardH + gap);

      slide.addShape(pptx.ShapeType.roundRect, {
        objectName: `chapter-card-${idx}`,
        x,
        y,
        w: cardW,
        h: cardH,
        rectRadius: 0.08,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(theme.muted), width: 0.75, transparency: 65 },
      });
      slide.addText(`${item.number}  ${item.title}`, {
        objectName: `chapter-title-${idx}`,
        x: x + 0.16,
        y: y + 0.14,
        w: cardW - 0.32,
        h: 0.4,
        fontFace: headingFont,
        fontSize: 13.5,
        bold: true,
        color: hexNoHash(theme.accent),
      });
      slide.addText(stripInlineMarkers(item.summary), {
        objectName: `chapter-sum-${idx}`,
        x: x + 0.16,
        y: y + 0.56,
        w: cardW - 0.32,
        h: Math.max(0.45, cardH - 0.68),
        fontFace: bodyFont,
        fontSize: 10.5,
        color: hexNoHash(theme.text),
        valign: 'top',
      });
    });
  });

  registry.register('flow-stream', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, contentW } = ctx;
    const startY = addPptxHeader(ctx);
    const fsSpec = spec.flowStream;
    if (!fsSpec) return;

    const halfW = (contentW - 0.3) / 2;
    [
      { c: fsSpec.leftCounter, x: 0.65, accent: theme.accent },
      { c: fsSpec.rightCounter, x: 0.65 + halfW + 0.3, accent: theme.primary },
    ].forEach((entry, i) => {
      slide.addShape(pptx.ShapeType.roundRect, {
        objectName: `flow-counter-${i}`,
        x: entry.x,
        y: startY,
        w: halfW,
        h: 1.5,
        rectRadius: 0.08,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(entry.accent), width: 1.2 },
      });
      slide.addText(`${entry.c.value.toLocaleString('en-US')}${entry.c.suffix ?? ''}`, {
        objectName: `flow-num-${i}`,
        x: entry.x + 0.2,
        y: startY + 0.18,
        w: halfW - 0.4,
        h: 0.72,
        fontFace: 'Consolas',
        fontSize: 30,
        bold: true,
        color: hexNoHash(entry.accent),
      });
      slide.addText(entry.c.label, {
        objectName: `flow-lbl-${i}`,
        x: entry.x + 0.2,
        y: startY + 0.96,
        w: halfW - 0.4,
        h: 0.4,
        fontFace: bodyFont,
        fontSize: 12.5,
        color: hexNoHash(theme.text),
      });
    });

    const streamsText = fsSpec.streams
      .slice(0, 8)
      .map((s) => `• ${s.label} (${s.group})`)
      .join('\n');
    slide.addText(streamsText, {
      objectName: 'flow-streams-list',
      x: 0.65,
      y: startY + 1.75,
      w: contentW,
      h: Math.max(1.2, 6.55 - startY - 1.75),
      fontFace: bodyFont,
      fontSize: 12,
      color: hexNoHash(theme.muted),
      valign: 'top',
    });
  });

  registry.register('leaderboard', (ctx) => {
    const { pptx, slide, spec, theme, bodyFont, contentW } = ctx;
    const startY = addPptxHeader(ctx);
    const items = (spec.leaderboard?.items ?? []).slice(0, 8);
    if (items.length === 0) return;

    const rowH = Math.min(0.62, (6.55 - startY) / items.length);
    items.forEach((item, idx) => {
      const y = startY + idx * rowH;
      const rank = item.rank ?? String(idx + 1).padStart(2, '0');
      slide.addShape(pptx.ShapeType.rect, {
        objectName: `lb-row-${idx}`,
        x: 0.65,
        y,
        w: contentW,
        h: rowH - 0.06,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(theme.muted), width: 0.5, transparency: 72 },
      });
      slide.addText(`${rank}   ${stripInlineMarkers(item.title)}${item.subtitle ? ` — ${item.subtitle}` : ''}`, {
        objectName: `lb-title-${idx}`,
        x: 0.8,
        y: y + 0.06,
        w: contentW * 0.68,
        h: rowH - 0.16,
        fontFace: bodyFont,
        fontSize: 12,
        bold: true,
        color: hexNoHash(theme.text),
        valign: 'middle',
      });
      slide.addText(`${item.metric}${item.delta ? ` (${item.delta})` : ''}`, {
        objectName: `lb-metric-${idx}`,
        x: 0.65 + contentW * 0.68,
        y: y + 0.06,
        w: contentW * 0.3,
        h: rowH - 0.16,
        align: 'right',
        fontFace: 'Consolas',
        fontSize: 12,
        bold: true,
        color: hexNoHash(theme.accent),
        valign: 'middle',
      });
    });
  });

  registry.register('timeline-scrubber', (ctx) => {
    const { pptx, slide, spec, theme, bodyFont, contentW } = ctx;
    const startY = addPptxHeader(ctx);
    const ts = spec.timelineScrubber;
    if (!ts || ts.frames.length === 0) return;

    const frames = ts.frames.slice(-8);
    const maxVal = Math.max(1, ...frames.map((f) => f.values.reduce((a, b) => a + b, 0)));
    const colW = contentW / frames.length;
    const chartH = 2.6;
    const baseY = startY + chartH + 0.2;

    frames.forEach((f, idx) => {
      const total = f.values.reduce((a, b) => a + b, 0);
      const barH = Math.max(0.15, (total / maxVal) * chartH);
      const x = 0.65 + idx * colW + colW * 0.15;
      const w = colW * 0.7;
      slide.addShape(pptx.ShapeType.rect, {
        objectName: `scrub-bar-${idx}`,
        x,
        y: baseY - barH,
        w,
        h: barH,
        fill: { color: hexNoHash(idx === frames.length - 1 ? theme.accent : theme.primary) },
        line: { color: hexNoHash(theme.background), transparency: 100 },
      });
      slide.addText(f.label, {
        objectName: `scrub-lbl-${idx}`,
        x,
        y: baseY + 0.06,
        w,
        h: 0.3,
        align: 'center',
        fontFace: 'Consolas',
        fontSize: 10,
        color: hexNoHash(theme.muted),
      });
    });

    const latest = ts.frames[ts.frames.length - 1]!;
    if (latest.caption || latest.highlight) {
      slide.addText(`${latest.label}${latest.highlight ? ` [${latest.highlight}]` : ''}: ${latest.caption ?? ''}`, {
        objectName: 'scrub-summary',
        x: 0.65,
        y: baseY + 0.45,
        w: contentW,
        h: 0.7,
        fontFace: bodyFont,
        fontSize: 12,
        color: hexNoHash(theme.text),
      });
    }
  });

  registry.register('scrollytelling', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, contentW } = ctx;
    const startY = addPptxHeader(ctx);
    const steps = (spec.scrollytelling?.steps ?? []).slice(0, 5);
    if (steps.length === 0) return;

    const leftW = contentW * 0.46;
    const rightX = 0.65 + leftW + 0.35;
    const rightW = contentW - leftW - 0.35;
    const anchor = steps.find((s) => s.metric)?.metric;

    slide.addShape(pptx.ShapeType.roundRect, {
      objectName: 'scrolly-stage-card',
      x: 0.65,
      y: startY,
      w: leftW,
      h: Math.max(2.2, 6.4 - startY),
      rectRadius: 0.08,
      fill: { color: hexNoHash(theme.surface) },
      line: { color: hexNoHash(theme.accent), width: 1.2 },
    });
    if (anchor) {
      slide.addText(anchor.value, {
        objectName: 'scrolly-anchor-val',
        x: 0.9,
        y: startY + 0.6,
        w: leftW - 0.5,
        h: 1.0,
        fontFace: 'Consolas',
        fontSize: 44,
        bold: true,
        color: hexNoHash(theme.accent),
      });
      slide.addText(`${anchor.label}${anchor.delta ? `  (${anchor.delta})` : ''}`, {
        objectName: 'scrolly-anchor-lbl',
        x: 0.9,
        y: startY + 1.65,
        w: leftW - 0.5,
        h: 0.6,
        fontFace: headingFont,
        fontSize: 16,
        color: hexNoHash(theme.text),
      });
    } else if (spec.scrollytelling?.stageTitle) {
      slide.addText(stripInlineMarkers(spec.scrollytelling.stageTitle), {
        objectName: 'scrolly-stage-title',
        x: 0.9,
        y: startY + 0.8,
        w: leftW - 0.5,
        h: 1.0,
        fontFace: headingFont,
        fontSize: 18,
        bold: true,
        color: hexNoHash(theme.text),
      });
    }

    const rowH = Math.min(1.05, (6.4 - startY) / steps.length);
    steps.forEach((st, idx) => {
      const y = startY + idx * rowH;
      const lbl = st.label ?? String(idx + 1).padStart(2, '0');
      slide.addText(`${lbl}  ${stripInlineMarkers(st.title)}`, {
        objectName: `scrolly-step-title-${idx}`,
        x: rightX,
        y,
        w: rightW,
        h: 0.34,
        fontFace: headingFont,
        fontSize: 13,
        bold: true,
        color: hexNoHash(theme.accent),
      });
      slide.addText(stripInlineMarkers(st.body), {
        objectName: `scrolly-step-body-${idx}`,
        x: rightX,
        y: y + 0.32,
        w: rightW,
        h: Math.max(0.35, rowH - 0.36),
        fontFace: bodyFont,
        fontSize: 10.5,
        color: hexNoHash(theme.text),
        valign: 'top',
      });
    });
  });
}
