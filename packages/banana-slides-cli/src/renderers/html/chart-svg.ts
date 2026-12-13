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
 * (works offline and inside Gemini Canvas / Claude Artifacts sandboxes).
 */
export function renderChartSvg(
  chart: ChartSpec,
  palette: { primary: string; accent: string; text: string; muted: string; surface: string },
): string {
  const colors = [
    palette.primary,
    palette.accent,
    '#10B981',
    '#F59E0B',
    '#EC4899',
    '#8B5CF6',
  ];

  if (chart.type === 'pie' || chart.type === 'donut') {
    return renderPieOrDonut(chart, colors, palette);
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
  const rounded = Number(val.toFixed(4));
  return String(rounded);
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
  const pad = { top: 28, right: 24, bottom: 52, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const groupCount = chart.labels.length;
  const allVals = chart.series.flatMap((s) =>
    chart.labels.map((_, idx) => {
      const v = s.values[idx];
      return typeof v === 'number' && Number.isFinite(v) ? v : 0;
    }),
  );
  const scale = computeNiceScale(Math.min(0, ...allVals), Math.max(0, ...allVals));
  const span = Math.max(1e-6, scale.max - scale.min);
  const yZero = pad.top + plotH - ((0 - scale.min) / span) * plotH;

  const seriesCount = chart.series.length;
  const groupW = plotW / Math.max(1, groupCount);
  const barW = Math.max(10, Math.min(44, (groupW * 0.72) / Math.max(1, seriesCount)));

  const gridLines = scale.ticks.map((val) => {
    const y = pad.top + plotH - ((val - scale.min) / span) * plotH;
    const isZero = Math.abs(val) < 1e-9;
    return (
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="${palette.muted}" stroke-opacity="${isZero ? '0.55' : '0.22'}"${isZero ? ' stroke-width="1.2"' : ' stroke-dasharray="4 4"'}/>` +
      `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${palette.muted}" font-size="12">${formatTickValue(val)}</text>`
    );
  });

  const bars: string[] = [];
  chart.labels.forEach((label, gIdx) => {
    const groupCenter = pad.left + gIdx * groupW + groupW / 2;
    const totalGroupBarsW = seriesCount * barW + (seriesCount - 1) * 4;
    const startX = groupCenter - totalGroupBarsW / 2;

    chart.series.forEach((series, sIdx) => {
      const rawVal = series.values[gIdx];
      const val = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : 0;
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
            `<text x="${(x + barW / 2).toFixed(1)}" y="${(yTop - 6).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="11" font-weight="600">${formatDataValue(val)}</text>`,
        );
      } else {
        const drawH = Math.max(2, yVal - yZero);
        bars.push(
          `<rect x="${x.toFixed(1)}" y="${yZero.toFixed(1)}" width="${barW.toFixed(1)}" height="${drawH.toFixed(1)}" rx="6" fill="${escapeHtml(fill)}"/>` +
            `<text x="${(x + barW / 2).toFixed(1)}" y="${(yZero + drawH + 13).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="11" font-weight="600">${formatDataValue(val)}</text>`,
        );
      }
    });

    bars.push(
      `<text x="${groupCenter.toFixed(1)}" y="${height - 16}" text-anchor="middle" fill="${palette.text}" font-size="12">${escapeHtml(label)}</text>`,
    );
  });

  const legend = renderLegend(chart, colors, palette.text);

  return `<div class="chart-frame">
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
  const pad = { top: 28, right: 32, bottom: 52, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = chart.series.flatMap((s) =>
    chart.labels.map((_, idx) => {
      const v = s.values[idx];
      return typeof v === 'number' && Number.isFinite(v) ? v : 0;
    }),
  );
  const scale = computeNiceScale(Math.min(0, ...allVals), Math.max(0, ...allVals));
  const span = Math.max(1e-6, scale.max - scale.min);
  const stepX = chart.labels.length > 1 ? plotW / (chart.labels.length - 1) : 0;

  const gridLines = scale.ticks.map((val) => {
    const y = pad.top + plotH - ((val - scale.min) / span) * plotH;
    const isZero = Math.abs(val) < 1e-9;
    return (
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="${palette.muted}" stroke-opacity="${isZero ? '0.55' : '0.22'}"${isZero ? ' stroke-width="1.2"' : ' stroke-dasharray="4 4"'}/>` +
      `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${palette.muted}" font-size="12">${formatTickValue(val)}</text>`
    );
  });

  const xLabels = chart.labels
    .map((label, idx) => {
      const x = pad.left + (chart.labels.length > 1 ? idx * stepX : plotW / 2);
      return `<text x="${x.toFixed(1)}" y="${height - 16}" text-anchor="middle" fill="${palette.text}" font-size="12">${escapeHtml(label)}</text>`;
    })
    .join('');

  const paths = chart.series
    .map((series, sIdx) => {
      const stroke = safeSvgColor(series.color, colors[sIdx % colors.length]!);
      const pts = chart.labels.map((_, idx) => {
        const rawVal = series.values[idx];
        const val = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : 0;
        const x = pad.left + (chart.labels.length > 1 ? idx * stepX : plotW / 2);
        const y = pad.top + plotH - ((val - scale.min) / span) * plotH;
        return { x, y, val };
      });
      const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const dots = pts
        .map(
          (p) =>
            `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${escapeHtml(stroke)}"/>` +
            `<text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="11" font-weight="600">${formatDataValue(p.val)}</text>`,
        )
        .join('');
      return `<path d="${d}" fill="none" stroke="${escapeHtml(stroke)}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
    })
    .join('');

  return `<div class="chart-frame">
    ${chart.title ? `<div class="chart-title">${escapeHtml(chart.title)}</div>` : ''}
    <svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="${escapeHtml(chart.title || 'Line chart')}">
      ${gridLines.join('')}
      ${paths}
      ${xLabels}
    </svg>
    ${renderLegend(chart, colors, palette.text)}
  </div>`;
}

function renderPieOrDonut(
  chart: ChartSpec,
  colors: string[],
  palette: { text: string; muted: string; surface: string },
): string {
  const rawSeriesValues = chart.series[0]?.values ?? [];
  const alignedValues = chart.labels.map((_, idx) => Math.max(0, rawSeriesValues[idx] ?? 0));
  const rawTotal = alignedValues.reduce((acc, v) => acc + v, 0);
  const safeTotal = rawTotal > 0 ? rawTotal : 1;
  const legendStep = chart.labels.length > 7 ? 26 : 34;
  const legendStartY = chart.labels.length > 7 ? 38 : 58;
  const svgHeight = Math.max(320, legendStartY + chart.labels.length * legendStep + 18);
  const cx = 165;
  const cy = Math.round(svgHeight / 2);
  const r = 112;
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
            ? `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${escapeHtml(fill)}"/>`
            : `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${escapeHtml(fill)}"/>`;

      const displayLabel = label.length > 28 ? `${label.slice(0, 27).trimEnd()}\u2026` : label;
      const legendY = legendStartY + idx * legendStep;
      const legendRow =
        `<rect x="330" y="${legendY - 12}" width="14" height="14" rx="4" fill="${escapeHtml(fill)}"/>` +
        `<text x="354" y="${legendY}" fill="${palette.text}" font-size="14" font-weight="600">${escapeHtml(displayLabel)}</text>` +
        `<text x="740" y="${legendY}" text-anchor="end" fill="${palette.muted}" font-size="14">${formatDataValue(val)} (${pct}%)</text>`;

      return slicePath + legendRow;
    })
    .join('');

  const hole =
    chart.type === 'donut'
      ? `<circle cx="${cx}" cy="${cy}" r="58" fill="${escapeHtml(palette.surface)}"/>` +
        `<text x="${cx}" y="${cy + 6}" text-anchor="middle" fill="${palette.text}" font-size="22" font-weight="700">${formatDataValue(rawTotal)}</text>`
      : '';

  return `<div class="chart-frame">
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
