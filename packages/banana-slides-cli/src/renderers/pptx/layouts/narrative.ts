import { hexNoHash } from '../../../core/color.js';
import { stripInlineMarkers, toPptxTextRuns } from '../../../core/rich-text.js';
import { fitFontSizeToBox, morphObjectName, PPTX_FIT_SHRINK, sizeCtaButton } from '../text-fit.js';
import type { PptxLayoutRegistry, PptxSlideContext, PptxTextProps } from './registry.js';

export function addPptxHeader(ctx: PptxSlideContext): number {
  const { slide, spec, theme, headingFont, bodyFont, slideW, hasBackdrop } = ctx;
  const textHex = hasBackdrop ? 'FAF5EA' : hexNoHash(theme.text);
  const mutedHex = hasBackdrop ? 'F4ECDD' : hexNoHash(theme.muted);
  const accentHex = hasBackdrop ? 'F4B68C' : hexNoHash(theme.accent);

  let cursorY = 0.4;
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
      color: accentHex,
      charSpacing: 2,
    });
    cursorY += 0.28;
  }

  const titleText = stripInlineMarkers(spec.title);
  const titleFit = fitFontSizeToBox(titleText, slideW - 1.3, 1.35, titleText.length > 56 ? 24 : 28, 20, 1.24, 0.1);
  const titleH = Math.max(0.48, titleFit.estimatedLines * (titleFit.fontSize * 1.28 / 72) + 0.12);

  slide.addText(
    toPptxTextRuns(spec.title, {
      fontFace: headingFont,
      fontSize: titleFit.fontSize,
      bold: true,
      color: textHex,
    }),
    {
      objectName: morphObjectName('slide-title', spec.morphId),
      x: 0.65,
      y: cursorY,
      w: slideW - 1.3,
      h: titleH,
      valign: 'top',
      fit: PPTX_FIT_SHRINK,
    },
  );
  cursorY += titleH + 0.04;

  if (spec.subtitle) {
    const subFit = fitFontSizeToBox(spec.subtitle, slideW - 1.3, 0.78, 13.5, 11, 1.25, 0.06);
    const subH = Math.max(0.32, subFit.estimatedLines * (subFit.fontSize * 1.28 / 72) + 0.08);
    slide.addText(
      toPptxTextRuns(spec.subtitle, {
        fontFace: bodyFont,
        fontSize: subFit.fontSize,
        color: mutedHex,
      }),
      {
        objectName: 'slide-subtitle',
        x: 0.65,
        y: cursorY,
        w: slideW - 1.3,
        h: subH,
        valign: 'top',
        fit: PPTX_FIT_SHRINK,
      },
    );
    cursorY += subH + 0.06;
  }

  return cursorY + 0.08;
}

/**
 * Adds background full-bleed / backdrop media + dark scrim when placement is backdrop/full-bleed.
 * Returns whether dark-backdrop white typography should be used for readable contrast (L1/L12).
 */
export function applyPptxBackdropMedia(ctx: PptxSlideContext): boolean {
  const { pptx, slide, spec, slideW, slideH, resolvedImage } = ctx;
  const img = spec.image;
  if (!img) return false;
  const placement = img.placement ?? 'full-bleed';
  const isBackdrop =
    (spec.layout === 'story' && placement !== 'split-left' && placement !== 'split-right') ||
    placement === 'full-bleed' ||
    placement === 'backdrop';

  if (!isBackdrop || !resolvedImage.pptxSource) {
    return false;
  }

  slide.addImage({
    ...resolvedImage.pptxSource,
    objectName: morphObjectName('bg-backdrop-image', img.morphId),
    x: 0,
    y: 0,
    w: slideW,
    h: slideH,
    sizing: { type: 'cover', w: slideW, h: slideH },
  });

  const opacity = img.overlayOpacity ?? (spec.layout === 'story' ? 0.84 : 0.72);
  if (opacity > 0) {
    const transparency = Math.max(4, Math.min(92, Math.round((1 - opacity) * 100)));
    const scrimY = spec.layout === 'story' ? slideH * 0.44 : 0;
    const scrimH = spec.layout === 'story' ? slideH * 0.56 : slideH;
    // Always use fixed deep noir scrim ('080604') — never light theme.background (fixes L1!)
    slide.addShape(pptx.ShapeType.rect, {
      objectName: 'bg-story-scrim',
      x: 0,
      y: scrimY,
      w: slideW,
      h: scrimH,
      fill: { color: '080604', transparency },
      line: { color: '080604', transparency: 100 },
    });
  }

  if (spec.layout === 'story' ? img.letterbox !== false : img.letterbox === true) {
    slide.addShape(pptx.ShapeType.rect, {
      objectName: 'bg-letterbox-top',
      x: 0,
      y: 0,
      w: slideW,
      h: 0.3,
      fill: { color: '060504' },
      line: { color: '060504', transparency: 100 },
    });
    slide.addShape(pptx.ShapeType.rect, {
      objectName: 'bg-letterbox-bottom',
      x: 0,
      y: slideH - 0.3,
      w: slideW,
      h: 0.3,
      fill: { color: '060504' },
      line: { color: '060504', transparency: 100 },
    });
  }

  return true;
}

/**
 * Reserves a 42% split media frame when placement is split-left or split-right (HTML5-PPTX parity, L11).
 */
export function resolveContentZoneWithSplitMedia(
  ctx: PptxSlideContext,
  topY: number,
  bottomMargin = 0.68,
): { x: number; w: number } {
  const { pptx, slide, spec, theme, bodyFont, slideW, slideH, contentW, resolvedImage } = ctx;
  const placement = spec.image?.placement;
  const isSplit =
    Boolean(spec.image) &&
    (placement === 'split-left' || placement === 'split-right') &&
    Boolean(resolvedImage.pptxSource);

  if (!isSplit || !resolvedImage.pptxSource) {
    return { x: 0.65, w: contentW };
  }

  const gap = 0.32;
  const imgW = contentW * 0.42;
  const availH = Math.max(2.0, slideH - topY - bottomMargin);
  const imgX = placement === 'split-right' ? slideW - 0.65 - imgW : 0.65;
  const contentX = placement === 'split-right' ? 0.65 : 0.65 + imgW + gap;
  const innerW = contentW - imgW - gap;

  slide.addShape(pptx.ShapeType.roundRect, {
    objectName: 'split-media-frame',
    x: imgX,
    y: topY,
    w: imgW,
    h: availH,
    fill: { color: hexNoHash(theme.surface) },
    line: { color: hexNoHash(theme.muted), transparency: 65, width: 1 },
    rectRadius: 0.1,
  });

  const capH = spec.image?.caption ? 0.34 : 0;
  slide.addImage({
    ...resolvedImage.pptxSource,
    objectName: morphObjectName('split-media-image', spec.image?.morphId),
    x: imgX + 0.1,
    y: topY + 0.1,
    w: imgW - 0.2,
    h: Math.max(1.2, availH - 0.2 - capH),
    sizing: { type: 'contain', w: imgW - 0.2, h: Math.max(1.2, availH - 0.2 - capH) },
  });

  if (spec.image?.caption) {
    slide.addText(spec.image.caption, {
      objectName: 'split-media-caption',
      x: imgX + 0.12,
      y: topY + availH - 0.34,
      w: imgW - 0.24,
      h: 0.28,
      fontFace: bodyFont,
      fontSize: 9.5,
      color: hexNoHash(theme.muted),
      fit: PPTX_FIT_SHRINK,
    });
  }

  return { x: contentX, w: innerW };
}

export function registerPptxNarrativeLayouts(registry: PptxLayoutRegistry): void {
  registry.register('story', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH, hasBackdrop } = ctx;
    const placement = spec.image?.placement;
    const isSplit = placement === 'split-left' || placement === 'split-right';
    const zone = isSplit
      ? resolveContentZoneWithSplitMedia(ctx, 0.55)
      : { x: 0.65, w: ctx.contentW };

    const titleCol = hasBackdrop ? 'FAF5EA' : hexNoHash(theme.text);
    const subCol = hasBackdrop ? 'F4ECDD' : hexNoHash(theme.muted);
    const kickerCol = hasBackdrop ? 'F4B68C' : hexNoHash(theme.accent);
    const quoteBorder = hasBackdrop ? 'F4B68C' : hexNoHash(theme.primary);

    let cursorY = isSplit ? 0.8 : hasBackdrop ? 3.85 : 1.5;

    if (spec.image?.caption && !isSplit) {
      const capText = spec.image.caption.toUpperCase();
      const capW = Math.max(2.1, Math.min(zone.w, capText.length * 0.115 + 0.65));
      slide.addText(capText, {
        objectName: 'story-caption',
        x: zone.x,
        y: cursorY,
        w: capW,
        h: 0.34,
        margin: 6,
        fontFace: bodyFont,
        fontSize: 10.5,
        bold: true,
        color: 'FAF5EA',
        fill: { color: '0E0B08', transparency: 14 },
        line: { color: hasBackdrop ? 'F4B68C' : hexNoHash(theme.primary), width: 1 },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.16,
        charSpacing: 1.5,
        fit: PPTX_FIT_SHRINK,
      });
      cursorY += 0.42;
    }

    if (spec.kicker) {
      slide.addText(spec.kicker.toUpperCase(), {
        objectName: 'story-kicker',
        x: zone.x,
        y: cursorY,
        w: zone.w,
        h: 0.28,
        fontFace: bodyFont,
        fontSize: 10.5,
        bold: true,
        color: kickerCol,
        charSpacing: 2,
      });
      cursorY += 0.28;
    }

    const titleFit = fitFontSizeToBox(
      spec.title,
      zone.w,
      1.1,
      spec.title.length > 52 ? 28 : 34,
      22,
      1.2,
      0.08,
    );
    const titleH = Math.max(0.62, titleFit.estimatedLines * (titleFit.fontSize * 1.24 / 72) + 0.12);
    slide.addText(
      toPptxTextRuns(spec.title, {
        fontFace: headingFont,
        fontSize: titleFit.fontSize,
        bold: true,
        color: titleCol,
      }),
      {
        objectName: morphObjectName('story-title', spec.morphId),
        x: zone.x,
        y: cursorY,
        w: zone.w,
        h: titleH,
        fit: PPTX_FIT_SHRINK,
      },
    );
    cursorY += titleH + 0.08;

    if (spec.subtitle) {
      const maxSubH = Math.max(0.45, slideH - 1.15 - cursorY);
      const subFit = fitFontSizeToBox(spec.subtitle, zone.w - 0.3, maxSubH, 15.5, 11.5, 1.25, 0.06);
      const subH = Math.min(maxSubH, Math.max(0.42, subFit.estimatedLines * (subFit.fontSize * 1.28 / 72) + 0.08));
      slide.addText(
        toPptxTextRuns(spec.subtitle, {
          fontFace: bodyFont,
          fontSize: subFit.fontSize,
          color: subCol,
        }),
        {
          objectName: 'story-subtitle',
          x: zone.x,
          y: cursorY,
          w: zone.w - 0.2,
          h: subH,
          valign: 'top',
          fit: PPTX_FIT_SHRINK,
        },
      );
      cursorY += subH + 0.1;
    }

    if (spec.quote && cursorY < slideH - 1.25) {
      const qStr = `"${spec.quote.text}"${spec.quote.author ? ` — ${spec.quote.author}` : ''}`;
      slide.addShape(pptx.ShapeType.rect, {
        objectName: 'story-quote-bar',
        x: zone.x,
        y: cursorY,
        w: 0.06,
        h: 0.48,
        fill: { color: quoteBorder },
        line: { color: quoteBorder, transparency: 100 },
      });
      slide.addText(qStr, {
        objectName: 'story-quote',
        x: zone.x + 0.16,
        y: cursorY,
        w: zone.w - 0.2,
        h: 0.52,
        fontFace: headingFont,
        fontSize: 13.5,
        italic: true,
        color: titleCol,
        fit: PPTX_FIT_SHRINK,
      });
      cursorY += 0.58;
    }

    if (spec.bullets?.length && cursorY < slideH - 0.95) {
      const pillCount = Math.min(4, spec.bullets.length);
      const gap = 0.16;
      const pillW = Math.min(2.7, (zone.w - gap * (pillCount - 1)) / pillCount);
      spec.bullets.slice(0, pillCount).forEach((b, i) => {
        slide.addText(stripInlineMarkers(b), {
          objectName: `story-pill-${i}`,
          x: zone.x + i * (pillW + gap),
          y: cursorY,
          w: pillW,
          h: 0.38,
          align: 'center',
          valign: 'middle',
          fontFace: bodyFont,
          fontSize: 10.5,
          bold: true,
          color: hasBackdrop ? 'FAF5EA' : hexNoHash(theme.text),
          fill: hasBackdrop
            ? { color: '0E0B08', transparency: 18 }
            : { color: hexNoHash(theme.surface) },
          line: { color: quoteBorder, width: 1 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.18,
          fit: PPTX_FIT_SHRINK,
        });
      });
    }
  });

  registry.register('hero', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideW, contentW, hasBackdrop } = ctx;
    const textCol = hasBackdrop ? 'FAF5EA' : hexNoHash(theme.text);
    const mutedCol = hasBackdrop ? 'F4ECDD' : hexNoHash(theme.muted);
    const accentCol = hasBackdrop ? 'F4B68C' : hexNoHash(theme.accent);

    if (spec.kicker) {
      slide.addText(spec.kicker.toUpperCase(), {
        objectName: 'hero-kicker',
        x: 1.0,
        y: 1.65,
        w: slideW - 2.0,
        h: 0.38,
        align: 'center',
        fontFace: bodyFont,
        fontSize: 13,
        bold: true,
        color: accentCol,
        charSpacing: 3,
      });
    }

    const titleFit = fitFontSizeToBox(spec.title, slideW - 1.8, 1.8, 42, 26, 1.2, 0.1);
    slide.addText(
      toPptxTextRuns(spec.title, {
        fontFace: headingFont,
        fontSize: titleFit.fontSize,
        bold: true,
        color: textCol,
      }),
      {
        objectName: morphObjectName('hero-title', spec.morphId),
        x: 0.9,
        y: 2.15,
        w: slideW - 1.8,
        h: 1.7,
        align: 'center',
        valign: 'middle',
        fit: PPTX_FIT_SHRINK,
      },
    );

    if (spec.subtitle) {
      const subFit = fitFontSizeToBox(spec.subtitle, slideW - 2.8, 1.0, 18, 13, 1.3, 0.08);
      slide.addText(
        toPptxTextRuns(spec.subtitle, {
          fontFace: bodyFont,
          fontSize: subFit.fontSize,
          color: mutedCol,
        }),
        {
          objectName: 'hero-subtitle',
          x: 1.4,
          y: 3.98,
          w: slideW - 2.8,
          h: 0.96,
          align: 'center',
          valign: 'top',
          fit: PPTX_FIT_SHRINK,
        },
      );
    }

    if (spec.bullets?.length) {
      const pillCount = Math.min(4, spec.bullets.length);
      const pillW = Math.min(2.7, (contentW - (pillCount - 1) * 0.2) / pillCount);
      const totalW = pillCount * pillW + (pillCount - 1) * 0.2;
      const startX = (slideW - totalW) / 2;

      spec.bullets.slice(0, pillCount).forEach((b, i) => {
        slide.addText(stripInlineMarkers(b), {
          objectName: `hero-pill-${i}`,
          x: startX + i * (pillW + 0.2),
          y: 5.2,
          w: pillW,
          h: 0.52,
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
          fit: PPTX_FIT_SHRINK,
        });
      });
    }
  });

  registry.register('section', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideW, hasBackdrop } = ctx;
    const textCol = hasBackdrop ? 'FAF5EA' : hexNoHash(theme.text);
    const mutedCol = hasBackdrop ? 'F4ECDD' : hexNoHash(theme.muted);
    const accentCol = hasBackdrop ? 'F4B68C' : hexNoHash(theme.accent);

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
        color: accentCol,
        charSpacing: 2.5,
      });
    }
    const titleFit = fitFontSizeToBox(spec.title, slideW - 2.0, 1.6, 38, 24, 1.22, 0.1);
    slide.addText(
      toPptxTextRuns(spec.title, {
        fontFace: headingFont,
        fontSize: titleFit.fontSize,
        bold: true,
        color: textCol,
      }),
      {
        objectName: morphObjectName('section-title', spec.morphId),
        x: 1.15,
        y: 2.5,
        w: slideW - 2.0,
        h: 1.55,
        valign: 'top',
        fit: PPTX_FIT_SHRINK,
      },
    );
    if (spec.subtitle) {
      slide.addText(
        toPptxTextRuns(spec.subtitle, {
          fontFace: bodyFont,
          fontSize: 17,
          color: mutedCol,
        }),
        {
          objectName: 'section-subtitle',
          x: 1.15,
          y: 4.1,
          w: slideW - 2.2,
          h: 0.95,
          valign: 'top',
          fit: PPTX_FIT_SHRINK,
        },
      );
    }
  });

  registry.register('quote', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideH } = ctx;
    const topY = addPptxHeader(ctx);
    const zone = resolveContentZoneWithSplitMedia(ctx, topY);
    const q = spec.quote;
    const quoteText = `"${q?.text ?? spec.subtitle ?? spec.title}"`;
    const qH = Math.max(2.0, slideH - topY - 1.35);
    const fit = fitFontSizeToBox(quoteText, zone.w - 0.6, qH - 0.6, 24, 15, 1.32, 0.35);

    const runs: PptxTextProps[] = [
      {
        text: `${quoteText}${q?.author ? '\n\n' : ''}`,
        options: { fontSize: fit.fontSize, italic: true, color: hexNoHash(theme.text), fontFace: headingFont },
      },
      ...(q?.author
        ? [
            {
              text: `— ${q.author}${q.role ? `, ${q.role}` : ''}`,
              options: { fontSize: 14, bold: true, color: hexNoHash(theme.accent), fontFace: bodyFont },
            },
          ]
        : []),
    ];

    slide.addText(runs, {
      objectName: morphObjectName('quote-block', spec.morphId),
      x: zone.x + (zone.w > 9 ? 0.3 : 0),
      y: topY + 0.22,
      w: zone.w > 9 ? zone.w - 0.6 : zone.w,
      h: qH,
      valign: 'middle',
      margin: 22,
      fill: { color: hexNoHash(theme.surface) },
      line: { color: hexNoHash(theme.primary), width: 2 },
      shape: pptx.ShapeType.roundRect,
      rectRadius: 0.12,
      fit: PPTX_FIT_SHRINK,
    });
  });

  registry.register('cta', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideW, hasBackdrop } = ctx;
    const textCol = hasBackdrop ? 'FAF5EA' : hexNoHash(theme.text);
    const mutedCol = hasBackdrop ? 'F4ECDD' : hexNoHash(theme.muted);
    const accentCol = hasBackdrop ? 'F4B68C' : hexNoHash(theme.accent);

    if (spec.kicker) {
      slide.addText(spec.kicker.toUpperCase(), {
        objectName: 'cta-kicker',
        x: 1.0,
        y: 1.35,
        w: slideW - 2.0,
        h: 0.36,
        align: 'center',
        fontFace: bodyFont,
        fontSize: 12,
        bold: true,
        color: accentCol,
        charSpacing: 2.5,
      });
    }
    const titleFit = fitFontSizeToBox(spec.title, slideW - 2.0, 1.5, 38, 24, 1.22, 0.1);
    slide.addText(spec.title, {
      objectName: morphObjectName('cta-title', spec.morphId),
      x: 1.0,
      y: 1.85,
      w: slideW - 2.0,
      h: 1.45,
      align: 'center',
      valign: 'middle',
      fontFace: headingFont,
      fontSize: titleFit.fontSize,
      bold: true,
      color: textCol,
      fit: PPTX_FIT_SHRINK,
    });
    if (spec.subtitle) {
      slide.addText(spec.subtitle, {
        objectName: 'cta-subtitle',
        x: 1.4,
        y: 3.38,
        w: slideW - 2.8,
        h: 0.85,
        align: 'center',
        fontFace: bodyFont,
        fontSize: 17,
        color: mutedCol,
        fit: PPTX_FIT_SHRINK,
      });
    }
    if (spec.cta) {
      const btn = sizeCtaButton(spec.cta.label, slideW);
      slide.addText(spec.cta.label, {
        objectName: 'cta-button',
        x: (slideW - btn.w) / 2,
        y: 4.46,
        w: btn.w,
        h: btn.h,
        align: 'center',
        valign: 'middle',
        fontFace: headingFont,
        fontSize: btn.fontSize,
        bold: true,
        color: hexNoHash(theme.onPrimary),
        fill: { color: hexNoHash(theme.primary) },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.2,
        fit: PPTX_FIT_SHRINK,
      });
      if (spec.cta.url || spec.cta.note) {
        slide.addText([spec.cta.url, spec.cta.note].filter(Boolean).join('  •  '), {
          objectName: 'cta-meta',
          x: 1.0,
          y: 5.55,
          w: slideW - 2.0,
          h: 0.5,
          align: 'center',
          fontFace: bodyFont,
          fontSize: 13,
          color: accentCol,
          fit: PPTX_FIT_SHRINK,
        });
      }
    }
  });
}
