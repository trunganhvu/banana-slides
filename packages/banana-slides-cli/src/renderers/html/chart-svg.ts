import { dedupeChartPalette } from '../../core/color.js';
import type { ChartSpec } from '../../types/deck.js';

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates crisp, responsive, zero-dependency inline SVG charts for HTML5 slides
 * with deduplicated accessible palettes, null-safe line gaps, and readable >=14px labels.
 */
export function renderChartSvg(
  chart: ChartSpec,
  palette: { primary: string; accent: string; text: string; muted: string; surface: string },
  language?: string,
): string {
  const targetCount = Math.max(
    6,
    chart.type === 'pie' || chart.type === 'donut' ? chart.labels.length : chart.series.length,
  );
  const colors = dedupeChartPalette(
    [palette.primary, palette.accent],
    ['#10B981', '#F59E0B', '#EC4899', '#8B5CF6', '#06B6D4', '#E11D48'],
    targetCount,
  );

  if (chart.type === 'pie' || chart.type === 'donut') {
    return renderPieOrDonut(chart, colors, palette, language === 'vi' ? 'TỔNG' : 'TOTAL');
  }
  if (chart.type === 'line') {
    return renderLineChart(chart, colors, palette);
  }
  return renderBarChart(chart, colors, palette);
}

function safeSvgColor(color: string | undefined, fallback: string): string {
  if (!color) return fallback;
  const trimmed = color.trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback;
}

interface NiceScale {
  min: number;
  max: number;
  ticks: number[];
}

function computeNiceScale(rawMin: number, rawMax: number, intervals = 4): NiceScale {
  if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax)) {
    return { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1] };
  }
  if (rawMin === 0 && rawMax === 0) {
    return { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1] };
  }

  let lo = Math.min(rawMin, rawMax);
  let hi = Math.max(rawMin, rawMax);
  if (lo === hi) {
    if (hi > 0) lo = 0;
    else hi = 0;
  }

  const rawStep = Math.max(1e-6, (hi - lo) / intervals);
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const norm = rawStep / mag;
  const niceFactor = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  const step = niceFactor * mag;

  const niceMin = Number((Math.floor(lo / step) * step).toPrecision(10));
  const niceMax = Number((Math.ceil(hi / step) * step).toPrecision(10));
  const count = Math.max(1, Math.min(10, Math.round((niceMax - niceMin) / step)));
  const ticks = Array.from({ length: count + 1 }, (_, i) =>
    Number((niceMin + i * step).toPrecision(10)),
  );

  return { min: niceMin, max: niceMax, ticks };
}

function formatTickValue(val: number): string {
  if (Math.abs(val) < 1e-9) return '0';
  return String(Number(val.toFixed(4)));
}

function formatDataValue(val: number): string {
  if (Math.abs(val) < 1e-9) return '0';
  return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
}

function renderBarChart(
  chart: ChartSpec,
  colors: string[],
  palette: { text: string; muted: string },
): string {
  const width = 760;
  const height = 340;
  const pad = { top: 32, right: 24, bottom: 56, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const groupCount = chart.labels.length;
  const numericVals: number[] = [];
  for (const s of chart.series) {
    for (let idx = 0; idx < groupCount; idx++) {
      const v = s.values[idx];
      if (typeof v === 'number' && Number.isFinite(v)) numericVals.push(v);
    }
  }
  const scale = computeNiceScale(Math.min(0, ...numericVals), Math.max(0, ...numericVals));
  const span = Math.max(1e-6, scale.max - scale.min);
  const yZero = pad.top + plotH - ((0 - scale.min) / span) * plotH;

  const seriesCount = chart.series.length;
  const groupW = plotW / Math.max(1, groupCount);
  const barW = Math.max(12, Math.min(46, (groupW * 0.72) / Math.max(1, seriesCount)));

  const gridLines = scale.ticks.map((val) => {
    const y = pad.top + plotH - ((val - scale.min) / span) * plotH;
    const isZero = Math.abs(val) < 1e-9;
    return (
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="${palette.muted}" stroke-opacity="${isZero ? '0.55' : '0.22'}"${isZero ? ' stroke-width="1.2"' : ' stroke-dasharray="4 4"'}/>` +
      `<text x="${pad.left - 10}" y="${(y + 5).toFixed(1)}" text-anchor="end" fill="${palette.muted}" font-size="14">${formatTickValue(val)}</text>`
    );
  });

  const bars: string[] = [];
  chart.labels.forEach((label, gIdx) => {
    const groupCenter = pad.left + gIdx * groupW + groupW / 2;
    const totalGroupBarsW = seriesCount * barW + (seriesCount - 1) * 4;
    const startX = groupCenter - totalGroupBarsW / 2;

    chart.series.forEach((series, sIdx) => {
      const rawVal = series.values[gIdx];
      if (typeof rawVal !== 'number' || !Number.isFinite(rawVal)) {
        return; // Null/missing point: omit bar instead of plotting a misleading 0
      }
      const val = rawVal;
      const yVal = pad.top + plotH - ((val - scale.min) / span) * plotH;
      const x = startX + sIdx * (barW + 4);
      const fill = safeSvgColor(series.color, colors[sIdx % colors.length]!);

      if (val >= 0) {
        const drawH = val > 0 ? Math.max(2, yZero - yVal) : 0;
        const yTop = val > 0 ? Math.min(yVal, yZero - drawH) : yZero;
        bars.push(
          (drawH > 0
            ? `<rect x="${x.toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${drawH.toFixed(1)}" rx="6" fill="${escapeHtml(fill)}"/>`
            : '') +
            `<text x="${(x + barW / 2).toFixed(1)}" y="${(yTop - 7).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="13.5" font-weight="700">${formatDataValue(val)}</text>`,
        );
      } else {
        const drawH = Math.max(2, yVal - yZero);
        bars.push(
          `<rect x="${x.toFixed(1)}" y="${yZero.toFixed(1)}" width="${barW.toFixed(1)}" height="${drawH.toFixed(1)}" rx="6" fill="${escapeHtml(fill)}"/>` +
            `<text x="${(x + barW / 2).toFixed(1)}" y="${(yZero + drawH + 15).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="13.5" font-weight="700">${formatDataValue(val)}</text>`,
        );
      }
    });

    const xLbl = label.length > 16 && groupCount > 6 ? `${label.slice(0, 14)}\u2026` : label;
    bars.push(
      `<text x="${groupCenter.toFixed(1)}" y="${height - 16}" text-anchor="middle" fill="${palette.text}" font-size="14">${escapeHtml(xLbl)}</text>`,
    );
  });

  const legend = renderLegend(chart, colors, palette.text);
  const meta = {
    type: 'bar',
    width,
    height,
    pad,
    labels: chart.labels,
    series: chart.series.map((s, i) => ({
      name: s.name,
      color: safeSvgColor(s.color, colors[i % colors.length]!),
      values: s.values,
    })),
  };

  return `<div class="chart-frame" data-chart-meta="${escapeHtml(JSON.stringify(meta))}">
    ${chart.title ? `<div class="chart-title">${escapeHtml(chart.title)}</div>` : ''}
    <svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="${escapeHtml(chart.title || 'Bar chart')}">
      ${gridLines.join('')}
      ${bars.join('')}
    </svg>
    ${legend}
  </div>`;
}

function renderLineChart(
  chart: ChartSpec,
  colors: string[],
  palette: { text: string; muted: string },
): string {
  const width = 760;
  const height = 340;
  const pad = { top: 34, right: 34, bottom: 56, left: 68 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const numericVals: number[] = [];
  for (const s of chart.series) {
    for (let idx = 0; idx < chart.labels.length; idx++) {
      const v = s.values[idx];
      if (typeof v === 'number' && Number.isFinite(v)) numericVals.push(v);
    }
  }
  const rawMin = numericVals.length > 0 ? Math.min(0, ...numericVals) : 0;
  const rawMax = numericVals.length > 0 ? Math.max(0, ...numericVals) : 1;
  const scale = computeNiceScale(rawMin, rawMax);
  const span = Math.max(1e-6, scale.max - scale.min);
  const stepX = chart.labels.length > 1 ? plotW / (chart.labels.length - 1) : 0;

  const gridLines = scale.ticks.map((val) => {
    const y = pad.top + plotH - ((val - scale.min) / span) * plotH;
    const isZero = Math.abs(val) < 1e-9;
    return (
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="${palette.muted}" stroke-opacity="${isZero ? '0.55' : '0.22'}"${isZero ? ' stroke-width="1.2"' : ' stroke-dasharray="4 4"'}/>` +
      `<text x="${pad.left - 10}" y="${(y + 5).toFixed(1)}" text-anchor="end" fill="${palette.muted}" font-size="14">${formatTickValue(val)}</text>`
    );
  });

  const xLabels = chart.labels
    .map((label, idx) => {
      const x = pad.left + (chart.labels.length > 1 ? idx * stepX : plotW / 2);
      const xLbl = label.length > 14 && chart.labels.length > 6 ? `${label.slice(0, 12)}\u2026` : label;
      return `<text x="${x.toFixed(1)}" y="${height - 16}" text-anchor="middle" fill="${palette.text}" font-size="14">${escapeHtml(xLbl)}</text>`;
    })
    .join('');

  // Track placed labels at each x index so close multi-series values don't collide
  const placedLabelsByX = new Map<number, number[]>();

  const paths = chart.series
    .map((series, sIdx) => {
      const stroke = safeSvgColor(series.color, colors[sIdx % colors.length]!);
      const segments: Array<Array<{ x: number; y: number; val: number; idx: number }>> = [];
      let currentSegment: Array<{ x: number; y: number; val: number; idx: number }> = [];

      chart.labels.forEach((_, idx) => {
        const rawVal = series.values[idx];
        if (typeof rawVal !== 'number' || !Number.isFinite(rawVal)) {
          if (currentSegment.length > 0) {
            segments.push(currentSegment);
            currentSegment = [];
          }
          return;
        }
        const x = pad.left + (chart.labels.length > 1 ? idx * stepX : plotW / 2);
        const y = pad.top + plotH - ((rawVal - scale.min) / span) * plotH;
        currentSegment.push({ x, y, val: rawVal, idx });
      });
      if (currentSegment.length > 0) {
        segments.push(currentSegment);
      }

      const pathSvg = segments
        .filter((seg) => seg.length >= 2)
        .map((seg) =>
          `<path d="${seg.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}" fill="none" stroke="${escapeHtml(stroke)}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" class="ed-chart-line" pathLength="100"/>`,
        )
        .join('');

      const dots = segments
        .flat()
        .map((p) => {
          const prevYs = placedLabelsByX.get(p.idx) ?? [];
          let labelY = p.y - 11;
          for (const py of prevYs) {
            if (Math.abs(labelY - py) < 16) {
              labelY = py + 17;
            }
          }
          labelY = Math.max(16, Math.min(height - 32, labelY));
          prevYs.push(labelY);
          placedLabelsByX.set(p.idx, prevYs);

          return (
            `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${escapeHtml(stroke)}"/>` +
            `<text x="${p.x.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="13.5" font-weight="700">${formatDataValue(p.val)}</text>`
          );
        })
        .join('');

      return `${pathSvg}${dots}`;
    })
    .join('');

  const meta = {
    type: 'line',
    width,
    height,
    pad,
    labels: chart.labels,
    series: chart.series.map((s, i) => ({
      name: s.name,
      color: safeSvgColor(s.color, colors[i % colors.length]!),
      values: s.values,
    })),
  };

  return `<div class="chart-frame" data-chart-meta="${escapeHtml(JSON.stringify(meta))}">
    ${chart.title ? `<div class="chart-title">${escapeHtml(chart.title)}</div>` : ''}
    <svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="${escapeHtml(chart.title || 'Line chart')}">
      ${gridLines.join('')}
      ${paths}
      ${xLabels}
    </svg>
    ${renderLegend(chart, colors, palette.text)}
  </div>`;
}

function truncateLabelAtWord(label: string, maxLen = 36): string {
  if (label.length <= maxLen) return label;
  const sliced = label.slice(0, maxLen).trimEnd();
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace >= Math.floor(maxLen * 0.55) ? sliced.slice(0, lastSpace).trimEnd() : sliced;
  return `${cut}\u2026`;
}

function renderPieOrDonut(
  chart: ChartSpec,
  colors: string[],
  palette: { text: string; muted: string; surface: string },
  totalLabel: string,
): string {
  const rawSeriesValues = chart.series[0]?.values ?? [];
  const alignedValues = chart.labels.map((_, idx) => {
    const raw = rawSeriesValues[idx];
    return typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, raw) : 0;
  });
  const rawTotal = alignedValues.reduce((acc, v) => acc + v, 0);
  const safeTotal = rawTotal > 0 ? rawTotal : 1;
  const legendStep = chart.labels.length > 7 ? 28 : 36;
  const legendStartY = chart.labels.length > 7 ? 38 : 58;
  const svgHeight = Math.max(320, legendStartY + chart.labels.length * legendStep + 18);
  const cx = 165;
  const cy = Math.round(svgHeight / 2);
  const r = 114;
  let angle = -Math.PI / 2;

  const emptyRing =
    rawTotal === 0
      ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${escapeHtml(palette.muted)}" fill-opacity="0.22"/>`
      : '';

  const slices = chart.labels
    .map((label, idx) => {
      const val = alignedValues[idx] ?? 0;
      const frac = rawTotal > 0 ? val / safeTotal : 0;
      const nextAngle = angle + frac * Math.PI * 2;
      const x1 = cx + r * Math.cos(angle);
      const y1 = cy + r * Math.sin(angle);
      const x2 = cx + r * Math.cos(nextAngle);
      const y2 = cy + r * Math.sin(nextAngle);
      const largeArc = frac > 0.5 ? 1 : 0;
      const fill = colors[idx % colors.length]!;
      const pct = Math.round(frac * 100);
      angle = nextAngle;

      const slicePath =
        frac <= 0
          ? ''
          : frac >= 0.999
            ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${escapeHtml(fill)}" data-slice-idx="${idx}"/>`
            : `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${escapeHtml(fill)}" data-slice-idx="${idx}"/>`;

      const displayLabel = truncateLabelAtWord(label, 36);
      const legendY = legendStartY + idx * legendStep;
      const legendRow =
        `<rect x="326" y="${legendY - 13}" width="15" height="15" rx="4" fill="${escapeHtml(fill)}"/>` +
        `<text x="350" y="${legendY}" fill="${palette.text}" font-size="14.5" font-weight="600">${escapeHtml(displayLabel)}</text>` +
        `<text x="742" y="${legendY}" text-anchor="end" fill="${palette.muted}" font-size="14.5">${formatDataValue(val)} (${pct}%)</text>`;

      return slicePath + legendRow;
    })
    .join('');

  const centerText = chart.centerLabel?.trim()
    ? chart.centerLabel.trim()
    : rawTotal === 0
      ? '0'
      : Math.abs(rawTotal - 100) < 0.01 && /%|percent|share|tỷ trọng|phần trăm/i.test(`${chart.title ?? ''} ${chart.series[0]?.name ?? ''}`)
        ? '100%'
        : formatDataValue(rawTotal);

  const hole =
    chart.type === 'donut'
      ? `<circle cx="${cx}" cy="${cy}" r="60" fill="${escapeHtml(palette.surface)}"/>` +
        `<text x="${cx}" y="${rawTotal === 0 ? cy + 7 : cy + 4}" text-anchor="middle" fill="${palette.text}" font-size="${centerText.length > 6 ? 18 : 24}" font-weight="800">${escapeHtml(centerText)}</text>` +
        (rawTotal > 0 && !chart.centerLabel
          ? `<text x="${cx}" y="${cy + 22}" text-anchor="middle" fill="${palette.muted}" font-size="10.5" font-weight="700" letter-spacing="0.08em">${escapeHtml(totalLabel)}</text>`
          : '')
      : '';

  const meta = {
    type: chart.type,
    labels: chart.labels,
    values: alignedValues,
    colors: chart.labels.map((_, i) => colors[i % colors.length]!),
    total: rawTotal,
  };

  return `<div class="chart-frame" data-chart-meta="${escapeHtml(JSON.stringify(meta))}">
    ${chart.title ? `<div class="chart-title">${escapeHtml(chart.title)}</div>` : ''}
    <svg viewBox="0 0 760 ${svgHeight}" class="chart-svg" role="img" aria-label="${escapeHtml(chart.title || 'Pie chart')}">
      ${emptyRing}
      ${slices}
      ${hole}
    </svg>
  </div>`;
}

function renderLegend(chart: ChartSpec, colors: string[], textColor: string): string {
  if (chart.series.length <= 1) return '';
  const items = chart.series
    .map((s, idx) => {
      const fill = safeSvgColor(s.color, colors[idx % colors.length]!);
      return `<span class="chart-legend-item"><i style="background:${escapeHtml(fill)}"></i><span style="color:${escapeHtml(textColor)}">${escapeHtml(s.name)}</span></span>`;
    })
    .join('');
  return `<div class="chart-legend">${items}</div>`;
}
