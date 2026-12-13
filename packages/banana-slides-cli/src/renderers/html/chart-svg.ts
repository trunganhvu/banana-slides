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

function renderBarChart(
  chart: ChartSpec,
  colors: string[],
  palette: { text: string; muted: string },
): string {
  const width = 760;
  const height = 340;
  const pad = { top: 28, right: 24, bottom: 52, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const groupCount = chart.labels.length;
  const allVals = chart.series.flatMap((s) =>
    chart.labels.map((_, idx) => Math.max(0, s.values[idx] ?? 0)),
  );
  const maxVal = Math.max(1, ...allVals);
  const seriesCount = chart.series.length;
  const groupW = plotW / Math.max(1, groupCount);
  const barW = Math.max(10, Math.min(44, (groupW * 0.72) / Math.max(1, seriesCount)));

  const gridLines: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const val = Math.round((maxVal * i) / 4);
    const y = pad.top + plotH - (plotH * i) / 4;
    gridLines.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="${palette.muted}" stroke-opacity="0.22" stroke-dasharray="4 4"/>` +
        `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${palette.muted}" font-size="12">${val}</text>`,
    );
  }

  const bars: string[] = [];
  chart.labels.forEach((label, gIdx) => {
    const groupCenter = pad.left + gIdx * groupW + groupW / 2;
    const totalGroupBarsW = seriesCount * barW + (seriesCount - 1) * 4;
    const startX = groupCenter - totalGroupBarsW / 2;

    chart.series.forEach((series, sIdx) => {
      const val = Math.max(0, series.values[gIdx] ?? 0);
      const rawH = (val / maxVal) * plotH;
      const drawH = val > 0 ? Math.max(2, rawH) : 0;
      const x = startX + sIdx * (barW + 4);
      const y = pad.top + plotH - drawH;
      const fill = safeSvgColor(series.color, colors[sIdx % colors.length]!);
      bars.push(
        (drawH > 0
          ? `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${drawH.toFixed(1)}" rx="6" fill="${escapeHtml(fill)}"/>`
          : '') +
          `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="11" font-weight="600">${val}</text>`,
      );
    });

    bars.push(
      `<text x="${groupCenter.toFixed(1)}" y="${height - 18}" text-anchor="middle" fill="${palette.text}" font-size="12">${escapeHtml(label)}</text>`,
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
  const pad = { top: 28, right: 32, bottom: 52, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = chart.series.flatMap((s) =>
    chart.labels.map((_, idx) => s.values[idx] ?? 0),
  );
  const maxVal = Math.max(1, ...allVals);
  const minVal = Math.min(0, ...allVals);
  const span = Math.max(1, maxVal - minVal);
  const stepX = chart.labels.length > 1 ? plotW / (chart.labels.length - 1) : 0;

  const gridLines: string[] = [];
  for (let i = 0; i <= 4; i++) {
    const val = Math.round(minVal + (span * i) / 4);
    const y = pad.top + plotH - (plotH * i) / 4;
    gridLines.push(
      `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="${palette.muted}" stroke-opacity="0.22" stroke-dasharray="4 4"/>` +
        `<text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="${palette.muted}" font-size="12">${val}</text>`,
    );
  }

  const xLabels = chart.labels
    .map((label, idx) => {
      const x = pad.left + (chart.labels.length > 1 ? idx * stepX : plotW / 2);
      return `<text x="${x.toFixed(1)}" y="${height - 18}" text-anchor="middle" fill="${palette.text}" font-size="12">${escapeHtml(label)}</text>`;
    })
    .join('');

  const paths = chart.series
    .map((series, sIdx) => {
      const stroke = safeSvgColor(series.color, colors[sIdx % colors.length]!);
      const pts = chart.labels.map((_, idx) => {
        const val = series.values[idx] ?? 0;
        const x = pad.left + (chart.labels.length > 1 ? idx * stepX : plotW / 2);
        const y = pad.top + plotH - ((val - minVal) / span) * plotH;
        return { x, y, val };
      });
      const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const dots = pts
        .map(
          (p) =>
            `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="${escapeHtml(stroke)}"/>` +
            `<text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}" text-anchor="middle" fill="${palette.text}" font-size="11" font-weight="600">${p.val}</text>`,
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
  const cx = 180;
  const cy = Math.round(svgHeight / 2);
  const r = 120;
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

      const legendY = legendStartY + idx * legendStep;
      const legendRow =
        `<rect x="360" y="${legendY - 12}" width="14" height="14" rx="4" fill="${escapeHtml(fill)}"/>` +
        `<text x="384" y="${legendY}" fill="${palette.text}" font-size="14" font-weight="600">${escapeHtml(label)}</text>` +
        `<text x="640" y="${legendY}" text-anchor="end" fill="${palette.muted}" font-size="14">${val} (${pct}%)</text>`;

      return slicePath + legendRow;
    })
    .join('');

  const hole =
    chart.type === 'donut'
      ? `<circle cx="${cx}" cy="${cy}" r="62" fill="${escapeHtml(palette.surface)}"/>` +
        `<text x="${cx}" y="${cy + 6}" text-anchor="middle" fill="${palette.text}" font-size="22" font-weight="700">${rawTotal}</text>`
      : '';

  return `<div class="chart-frame">
    ${chart.title ? `<div class="chart-title">${escapeHtml(chart.title)}</div>` : ''}
    <svg viewBox="0 0 680 ${svgHeight}" class="chart-svg" role="img" aria-label="${escapeHtml(chart.title || 'Pie chart')}">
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
