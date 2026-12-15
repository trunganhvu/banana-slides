import { hexNoHash } from '../../../core/color.js';
import { stripInlineMarkers, toPptxTextRuns } from '../../../core/rich-text.js';
import { fitFontSizeToBox, morphObjectName, PPTX_FIT_SHRINK } from '../text-fit.js';
import { addPptxHeader, resolveContentZoneWithSplitMedia } from './narrative.js';
import type { PptxLayoutRegistry, PptxTextProps } from './registry.js';

export function registerPptxContentLayouts(registry: PptxLayoutRegistry): void {
  registry.register('metrics', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const metrics = spec.metrics ?? [];
    const count = Math.max(1, Math.min(4, metrics.length));
    const gap = 0.24;
    const cardW = (zone.w - gap * (count - 1)) / count;
    const cardH = Math.min(3.4, slideH - topY - 1.05);

    metrics.slice(0, 4).forEach((m, i) => {
      const x = zone.x + i * (cardW + gap);
      slide.addShape(pptx.ShapeType.roundRect, {
        objectName: morphObjectName(`metric-card-${i}`, m.morphId),
        x,
        y: topY + 0.22,
        w: cardW,
        h: cardH,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(theme.primary), width: 1.2 },
        rectRadius: 0.12,
      });

      const valFit = fitFontSizeToBox(m.value, cardW - 0.3, 1.0, 34, 22, 1.15, 0.1);
      const lblFit = fitFontSizeToBox(m.label, cardW - 0.3, Math.max(0.8, cardH - 1.5), 14, 11, 1.28, 0.1);
      slide.addText(
        [
          { text: `${m.value}\n`, options: { fontSize: valFit.fontSize, bold: true, color: hexNoHash(theme.primary), fontFace: headingFont } },
          { text: `${m.label}${m.delta ? '\n' : ''}`, options: { fontSize: lblFit.fontSize, bold: true, color: hexNoHash(theme.text), fontFace: bodyFont } },
          ...(m.delta ? [{ text: m.delta, options: { fontSize: 11.5, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont } }] : []),
        ],
        {
          objectName: `metric-text-${i}`,
          x: x + 0.14,
          y: topY + 0.38,
          w: cardW - 0.28,
          h: cardH - 0.36,
          align: 'center',
          valign: 'middle',
          fit: PPTX_FIT_SHRINK,
        },
      );
    });
  });

  registry.register('cards', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const visibleCards = (spec.cards ?? []).slice(0, 6);
    const cols = visibleCards.length <= 2 ? Math.max(1, visibleCards.length) : visibleCards.length === 4 ? 2 : 3;
    const rows = Math.ceil(visibleCards.length / cols) || 1;
    const gapX = 0.24;
    const gapY = 0.22;
    const availH = Math.max(1.5, slideH - topY - 0.8);
    const cardW = (zone.w - gapX * (cols - 1)) / cols;
    const cardH = (availH - gapY * (rows - 1)) / rows;

    visibleCards.forEach((card, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = zone.x + col * (cardW + gapX);
      const y = topY + row * (cardH + gapY);

      const combinedText = `${card.tag ? card.tag + '\n' : ''}${card.title}\n${card.body}`;
      const bodyFit = fitFontSizeToBox(combinedText, cardW - 0.18, cardH - 0.18, 13, 9.5, 1.32, 0.2);
      const titlePt = Math.min(16.5, bodyFit.fontSize + 3);
      const headerLine = [card.icon, card.tag?.toUpperCase()].filter(Boolean).join('  ');

      const runs: PptxTextProps[] = [
        ...(headerLine
          ? [
              {
                text: `${headerLine}\n`,
                options: { fontSize: 10, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont },
              },
            ]
          : []),
        ...toPptxTextRuns(
          card.title,
          { fontSize: titlePt, bold: true, color: hexNoHash(theme.text), fontFace: headingFont },
          hexNoHash(theme.primary),
          true,
        ),
        ...toPptxTextRuns(
          card.body,
          { fontSize: bodyFit.fontSize, color: hexNoHash(theme.muted), fontFace: bodyFont },
          hexNoHash(theme.primary),
          false,
        ),
      ];

      slide.addText(runs, {
        objectName: morphObjectName(`feature-card-${i}`, card.morphId),
        x,
        y,
        w: cardW,
        h: cardH,
        valign: 'top',
        margin: 10,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(theme.primary), width: 1 },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.1,
        fit: PPTX_FIT_SHRINK,
      });
    });
  });

  registry.register('two-column', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const colW = (zone.w - 0.32) / 2;
    const colH = Math.max(1.8, slideH - topY - 0.82);

    [spec.leftColumn, spec.rightColumn].forEach((col, i) => {
      if (!col) return;
      const x = zone.x + i * (colW + 0.32);
      const fullText = `${col.heading ?? ''}\n${col.bullets.join('\n')}`;
      const fit = fitFontSizeToBox(fullText, colW - 0.25, colH - 0.25, 14, 10, 1.35, 0.25);

      const runs: PptxTextProps[] = [];
      if (col.heading) {
        runs.push({
          text: col.heading,
          options: { fontSize: Math.min(19, fit.fontSize + 4), bold: true, color: hexNoHash(theme.primary), fontFace: headingFont, breakLine: true },
        });
      }
      col.bullets.forEach((b, bIdx) => {
        runs.push(
          ...toPptxTextRuns(
            b,
            { fontSize: fit.fontSize, color: hexNoHash(theme.text), fontFace: bodyFont, bullet: true },
            hexNoHash(theme.primary),
            bIdx < col.bullets.length - 1,
          ),
        );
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
        fit: PPTX_FIT_SHRINK,
      });
    });
  });

  registry.register('timeline', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const steps = spec.timeline ?? [];
    const count = Math.max(1, Math.min(5, steps.length));
    const gap = 0.2;
    const cardW = (zone.w - gap * (count - 1)) / count;
    const cardH = Math.min(3.8, slideH - topY - 0.95);

    steps.slice(0, 5).forEach((step, i) => {
      const x = zone.x + i * (cardW + gap);
      const fit = fitFontSizeToBox(`${step.title}\n${step.detail ?? ''}`, cardW - 0.2, cardH - 0.55, 12.5, 9.5, 1.32, 0.2);

      const runs: PptxTextProps[] = [
        { text: `${step.period}\n`, options: { fontSize: 11.5, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont } },
        ...toPptxTextRuns(
          step.title,
          { fontSize: Math.min(16, fit.fontSize + 3), bold: true, color: hexNoHash(theme.text), fontFace: headingFont },
          hexNoHash(theme.primary),
          Boolean(step.detail),
        ),
        ...(step.detail
          ? toPptxTextRuns(
              step.detail,
              { fontSize: fit.fontSize, color: hexNoHash(theme.muted), fontFace: bodyFont },
              hexNoHash(theme.primary),
              false,
            )
          : []),
      ];

      slide.addText(runs, {
        objectName: `timeline-step-${i}`,
        x,
        y: topY + 0.18,
        w: cardW,
        h: cardH,
        valign: 'top',
        margin: 11,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(theme.primary), width: 1.2 },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.1,
        fit: PPTX_FIT_SHRINK,
      });
    });
  });

  registry.register('comparison', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const cols = spec.comparison ?? [];
    const count = Math.max(1, Math.min(3, cols.length));
    const gap = 0.26;
    const colW = (zone.w - gap * (count - 1)) / count;
    const colH = Math.max(1.8, slideH - topY - 0.82);

    cols.slice(0, 3).forEach((col, i) => {
      const x = zone.x + i * (colW + gap);
      const fit = fitFontSizeToBox(`${col.heading}\n${col.points.join('\n')}`, colW - 0.24, colH - 0.24, 13.5, 9.5, 1.35, 0.25);

      const runs: PptxTextProps[] = [
        {
          text: col.heading,
          options: { fontSize: Math.min(18, fit.fontSize + 4), bold: true, color: hexNoHash(col.highlight ? theme.primary : theme.text), fontFace: headingFont, breakLine: true },
        },
        ...col.points.flatMap((pt, ptIdx) =>
          toPptxTextRuns(
            pt,
            { fontSize: fit.fontSize, color: hexNoHash(theme.text), fontFace: bodyFont, bullet: true },
            hexNoHash(theme.primary),
            ptIdx < col.points.length - 1,
          ),
        ),
      ];

      slide.addText(runs, {
        objectName: `comparison-col-${i}`,
        x,
        y: topY,
        w: colW,
        h: colH,
        valign: 'top',
        margin: 13,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(col.highlight ? theme.primary : theme.muted), width: col.highlight ? 2.2 : 1 },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.1,
        fit: PPTX_FIT_SHRINK,
      });
    });
  });

  registry.register('hero-metric', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const hm = spec.heroMetric ?? (spec.metrics?.[0]
      ? {
          value: spec.metrics[0].value,
          label: spec.metrics[0].label,
          delta: spec.metrics[0].delta,
          context: spec.subtitle,
          points: spec.bullets,
          morphId: spec.metrics[0].morphId,
        }
      : {
          value: '—',
          label: spec.title,
          context: spec.subtitle,
          points: spec.bullets,
        });

    const anchorW = zone.w * 0.4;
    const rightX = zone.x + anchorW + 0.35;
    const rightW = zone.w - anchorW - 0.35;
    const blockH = Math.max(2.4, slideH - topY - 0.9);

    const valFit = fitFontSizeToBox(hm.value, anchorW - 0.4, 1.5, 58, 28, 1.1, 0.1);
    slide.addText(
      [
        { text: `${hm.value}\n`, options: { fontSize: valFit.fontSize, bold: true, color: hexNoHash(theme.primary), fontFace: headingFont } },
        { text: `${hm.label}${hm.delta ? '\n' : ''}`, options: { fontSize: 16, bold: true, color: hexNoHash(theme.text), fontFace: bodyFont } },
        ...(hm.delta ? [{ text: hm.delta, options: { fontSize: 13, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont } }] : []),
      ],
      {
        objectName: morphObjectName('hero-metric-anchor', hm.morphId),
        x: zone.x,
        y: topY + 0.12,
        w: anchorW,
        h: blockH - 0.24,
        align: 'left',
        valign: 'middle',
        margin: 18,
        fill: { color: hexNoHash(theme.surface) },
        line: { color: hexNoHash(theme.primary), width: 2 },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.12,
        fit: PPTX_FIT_SHRINK,
      },
    );

    const runs: PptxTextProps[] = [];
    if (hm.context) {
      runs.push(
        ...toPptxTextRuns(
          hm.context,
          { fontSize: 16, bold: false, color: hexNoHash(theme.text), fontFace: bodyFont },
          hexNoHash(theme.primary),
          Boolean(hm.points?.length),
        ),
      );
    }
    (hm.points ?? []).forEach((p, idx, arr) => {
      runs.push(
        ...toPptxTextRuns(
          p,
          { fontSize: 14, color: hexNoHash(theme.muted), fontFace: bodyFont, bullet: true },
          hexNoHash(theme.primary),
          idx < arr.length - 1,
        ),
      );
    });
    if (runs.length > 0) {
      slide.addText(runs, {
        objectName: 'hero-metric-narrative',
        x: rightX,
        y: topY + 0.2,
        w: rightW,
        h: blockH - 0.35,
        valign: 'middle',
        fit: PPTX_FIT_SHRINK,
      });
    }
  });

  registry.register('callout', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH, language } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const mainW = zone.w * 0.6;
    const boxX = zone.x + mainW + 0.3;
    const boxW = zone.w - mainW - 0.3;
    const availH = Math.max(2.0, slideH - topY - 0.85);

    const bullets = (spec.bullets ?? []).slice(0, 6);
    if (bullets.length > 0) {
      const runs = bullets.flatMap((b, i) =>
        toPptxTextRuns(
          b,
          { fontSize: 14.5, color: hexNoHash(theme.text), fontFace: bodyFont, bullet: true },
          hexNoHash(theme.primary),
          i < bullets.length - 1,
        ),
      );
      slide.addText(runs, {
        objectName: 'callout-main-bullets',
        x: zone.x,
        y: topY + 0.1,
        w: mainW,
        h: availH - 0.15,
        valign: 'top',
        fit: PPTX_FIT_SHRINK,
      });
    }

    const c = spec.callout ?? {
      heading: language === 'vi' ? 'Kết luận điều hành' : 'Executive Takeaway',
      body: spec.subtitle ?? spec.title,
      tone: 'info' as const,
      points: undefined,
    };
    const toneBorder =
      c.tone === 'ok'
        ? '15803D'
        : c.tone === 'warn'
          ? 'B45309'
          : c.tone === 'risk'
            ? 'DC2626'
            : hexNoHash(theme.primary);

    const cRuns: PptxTextProps[] = [];
    if (c.heading) {
      cRuns.push({
        text: `${c.heading.toUpperCase()}\n`,
        options: { fontSize: 11.5, bold: true, color: toneBorder, fontFace: headingFont },
      });
    }
    cRuns.push(
      ...toPptxTextRuns(
        c.body,
        { fontSize: 14, color: hexNoHash(theme.text), fontFace: bodyFont },
        hexNoHash(theme.primary),
        Boolean(c.points?.length),
      ),
    );
    (c.points ?? []).forEach((pt, idx, arr) => {
      cRuns.push(
        ...toPptxTextRuns(
          pt,
          { fontSize: 12.5, color: hexNoHash(theme.muted), fontFace: bodyFont, bullet: true },
          hexNoHash(theme.primary),
          idx < arr.length - 1,
        ),
      );
    });

    slide.addText(cRuns, {
      objectName: 'callout-box',
      x: boxX,
      y: topY + 0.08,
      w: boxW,
      h: availH - 0.16,
      valign: 'top',
      margin: 14,
      fill: { color: hexNoHash(theme.surface) },
      line: { color: toneBorder, width: 2 },
      shape: pptx.ShapeType.roundRect,
      rectRadius: 0.1,
      fit: PPTX_FIT_SHRINK,
    });
  });

  registry.register('bullets', (ctx) => {
    const { pptx, slide, spec, theme, bodyFont, slideH, bulletStyle, hasBackdrop } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const visibleBullets = (spec.bullets ?? []).slice(0, 6);
    if (visibleBullets.length === 0) return;

    const textCol = hasBackdrop ? 'FAF5EA' : hexNoHash(theme.text);
    const availH = Math.max(1.5, slideH - topY - 0.78);

    if (bulletStyle === 'clean' || bulletStyle === 'numbered') {
      // Clean editorial list (no uniform rounded cards!): compute per-item wrapped height dynamically
      const gap = 0.12;
      const maxPerRow = (availH - gap * Math.max(0, visibleBullets.length - 1)) / visibleBullets.length;
      const combined = visibleBullets.map((b) => stripInlineMarkers(b)).join('\n');
      const uniformFit = fitFontSizeToBox(combined, zone.w - 0.45, availH, 16.5, 11.5, 1.38, 0.25);

      let curY = topY + 0.04;
      visibleBullets.forEach((item, i) => {
        const prefix = bulletStyle === 'numbered' ? `${String(i + 1).padStart(2, '0')}   ` : '';
        const textFit = fitFontSizeToBox(prefix + item, zone.w - 0.42, Math.max(0.45, maxPerRow), uniformFit.fontSize, 10.5, 1.32, 0.1);
        const itemH = Math.min(availH - (curY - topY), Math.max(0.42, (textFit.estimatedLines * textFit.fontSize * 1.34) / 72 + 0.14));

        // Left hairline accent bar (Braun / McKinsey editorial look)
        slide.addShape(pptx.ShapeType.rect, {
          objectName: `bullet-bar-${i}`,
          x: zone.x,
          y: curY + 0.08,
          w: 0.05,
          h: Math.max(0.24, itemH - 0.18),
          fill: { color: hexNoHash(theme.primary) },
          line: { color: hexNoHash(theme.primary), transparency: 100 },
        });

        const runs: PptxTextProps[] = [
          ...(bulletStyle === 'numbered'
            ? [{ text: prefix, options: { fontSize: textFit.fontSize, bold: true, color: hexNoHash(theme.accent), fontFace: 'Consolas' } }]
            : []),
          ...toPptxTextRuns(
            item,
            { fontSize: textFit.fontSize, color: textCol, fontFace: bodyFont },
            hexNoHash(theme.primary),
            false,
          ),
        ];

        slide.addText(runs, {
          objectName: `bullet-clean-${i}`,
          x: zone.x + 0.16,
          y: curY,
          w: zone.w - 0.18,
          h: itemH,
          valign: 'top',
          margin: 4,
          fit: PPTX_FIT_SHRINK,
        });
        curY += itemH + gap * 0.8;
      });
      return;
    }

    // Expressive 'cards' bullet style: proportional height allocation + fit: 'shrink' + valign top on long copy (fixes L6!)
    const gap = 0.1;
    const weights = visibleBullets.map((b) => Math.max(1, Math.ceil(stripInlineMarkers(b).length / 80)));
    const totalWeight = weights.reduce((a, w) => a + w, 0);
    const totalAvailBoxesH = availH - gap * Math.max(0, visibleBullets.length - 1);

    let curY = topY;
    visibleBullets.forEach((item, i) => {
      const proportionalH = (totalAvailBoxesH * weights[i]!) / totalWeight;
      const rowH = Math.max(0.5, Math.min(visibleBullets.length <= 3 ? 1.55 : 1.18, proportionalH));
      const fit = fitFontSizeToBox(item, zone.w - 0.25, rowH - 0.12, 15.5, 10, 1.32, 0.16);
      const isLong = stripInlineMarkers(item).length > 90;

      slide.addText(
        toPptxTextRuns(
          item,
          { fontSize: fit.fontSize, color: hexNoHash(theme.text), fontFace: bodyFont },
          hexNoHash(theme.primary),
          false,
        ),
        {
          objectName: `bullet-card-${i}`,
          x: zone.x,
          y: curY,
          w: zone.w,
          h: rowH,
          valign: isLong ? 'top' : 'middle',
          margin: 10,
          fill: { color: hexNoHash(theme.surface) },
          line: { color: hexNoHash(theme.primary), width: 1 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.08,
          fit: PPTX_FIT_SHRINK,
        },
      );
      curY += rowH + gap;
    });
  });
}
