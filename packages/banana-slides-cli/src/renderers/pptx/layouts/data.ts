import { dedupeChartPalette, hexNoHash } from '../../../core/color.js';
import { toPptxTextRuns } from '../../../core/rich-text.js';
import type { TableCellSpec } from '../../../types/deck.js';
import { clampTableLayout, fitFontSizeToBox, PPTX_FIT_SHRINK } from '../text-fit.js';
import { renderPptxDiagram } from './diagram-pptx.js';
import { addPptxHeader } from './narrative.js';
import type { PptxLayoutRegistry, PptxTableRow, PptxTextProps } from './registry.js';

function semanticCellColors(
  tone: 'default' | 'ok' | 'warn' | 'risk' | 'muted',
  themeSurface: string,
  themeText: string,
  themeMuted: string,
): { fill: string; text: string } {
  switch (tone) {
    case 'ok':
      return { fill: 'DCFCE7', text: '166534' };
    case 'warn':
      return { fill: 'FEF3C7', text: '92400E' };
    case 'risk':
      return { fill: 'FEE2E2', text: '991B1B' };
    case 'muted':
      return { fill: hexNoHash(themeSurface), text: hexNoHash(themeMuted) };
    case 'default':
    default:
      return { fill: hexNoHash(themeSurface), text: hexNoHash(themeText) };
  }
}

export function registerPptxDataLayouts(registry: PptxLayoutRegistry): void {
  registry.register('chart', (ctx) => {
    const { pptx, slide, spec, theme, headingFont, bodyFont, slideW, slideH, contentW, language } = ctx;
    const topY = addPptxHeader(ctx);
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
      const defaultPalette = dedupeChartPalette(
        [theme.primary, theme.accent],
        ['#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4', '#E11D48'],
        Math.max(6, labels.length, spec.chart.series.length),
      ).map((c) => hexNoHash(c));

      const isPieLike = spec.chart.type === 'pie' || spec.chart.type === 'donut';
      const isLine = spec.chart.type === 'line';

      const data = spec.chart.series.map((s) => {
        const normalized = labels.map((_, i) => {
          const raw = s.values[i];
          if (typeof raw === 'number' && Number.isFinite(raw)) {
            return isPieLike ? Math.max(0, raw) : raw;
          }
          // Preserve null gaps on line/bar charts instead of plotting false 0s (fixes L3!)
          return isPieLike ? 0 : (isLine ? null : 0);
        });
        return {
          name: s.name,
          labels,
          // Cast through unknown because pptxgenjs@4.0.1 TS type says number[] though runtime handles null cleanly
          values: normalized as unknown as number[],
        };
      });

      const chartColors = isPieLike
        ? defaultPalette
        : spec.chart.series.map((s, idx) =>
            s.color && /^#?[0-9a-fA-F]{6}$/.test(s.color.trim())
              ? hexNoHash(s.color)
              : defaultPalette[idx % defaultPalette.length]!,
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
        ...(isLine ? { displayBlanksAs: 'gap' } : {}),
      } as unknown as Record<string, unknown>);
    }

    if (hasTakeaways) {
      const takeaways = spec.bullets!.slice(0, 4);
      const noteX = 0.65 + chartW + 0.3;
      const noteW = contentW - chartW - 0.3;
      const fit = fitFontSizeToBox(takeaways.join('\n'), noteW - 0.25, chartH - 0.55, 12.5, 9.5, 1.32, 0.2);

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
        ...takeaways.flatMap((b, bIdx) =>
          toPptxTextRuns(
            b,
            { fontSize: fit.fontSize, color: hexNoHash(theme.text), fontFace: bodyFont, bullet: true },
            hexNoHash(theme.primary),
            bIdx < takeaways.length - 1,
          ),
        ),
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
        fit: PPTX_FIT_SHRINK,
      });
    }
  });

  registry.register('table', (ctx) => {
    const { slide, spec, theme, headingFont, bodyFont, slideH, contentW } = ctx;
    const topY = addPptxHeader(ctx);
    if (!spec.table) return;

    const colCount = spec.table.headers.length;
    const availH = Math.max(1.6, slideH - topY - 0.65);
    const clamped = clampTableLayout(spec.table.headers, spec.table.rows, contentW, availH);

    const buildBodyCell = (rawCell: TableCellSpec | undefined) => {
      if (rawCell === undefined || typeof rawCell === 'string') {
        return {
          text: rawCell ?? '',
          options: {
            color: hexNoHash(theme.text),
            fill: { color: hexNoHash(theme.surface) },
            fontFace: bodyFont,
            fontSize: clamped.bodyFontSize,
          },
        };
      }
      const colors = semanticCellColors(rawCell.tone ?? 'default', theme.surface, theme.text, theme.muted);
      return {
        text: rawCell.text,
        options: {
          color: colors.text,
          fill: { color: colors.fill },
          bold: Boolean(rawCell.bold || (rawCell.tone && rawCell.tone !== 'default')),
          fontFace: bodyFont,
          fontSize: clamped.bodyFontSize,
        },
      };
    };

    const tableRows: PptxTableRow[] = [
      spec.table.headers.map((h) => ({
        text: h,
        options: {
          bold: true,
          color: hexNoHash(theme.onPrimary),
          fill: { color: hexNoHash(theme.primary) },
          fontFace: headingFont,
          fontSize: clamped.headerFontSize,
        },
      })),
      ...clamped.visibleRows.map((r) =>
        Array.from({ length: colCount }, (_, colIdx) => buildBodyCell(r[colIdx])),
      ),
    ];

    slide.addTable(tableRows, {
      x: 0.65,
      y: topY,
      w: contentW,
      rowH: clamped.rowHeightsIn,
      border: { pt: 0.75, color: hexNoHash(theme.muted) },
      margin: 4,
    });
  });

  registry.register('diagram', renderPptxDiagram);
}
