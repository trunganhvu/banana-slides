import { renderInlineHtml } from '../../../core/rich-text.js';
import type { TableCellSpec } from '../../../types/deck.js';
import { renderDiagramHtml } from '../../diagrams/index.js';
import { escapeHtml, renderChartSvg } from '../chart-svg.js';
import { renderHeader } from './narrative.js';
import type { HtmlLayoutRegistry } from './registry.js';

function renderTableCell(cell: TableCellSpec | undefined): string {
  if (cell === undefined) return '<td></td>';
  if (typeof cell === 'string') {
    return `<td>${renderInlineHtml(cell, escapeHtml)}</td>`;
  }
  const tone = cell.tone ?? 'default';
  const cls = [
    tone !== 'default' ? `cell-tone-${escapeHtml(tone)}` : '',
    cell.bold ? 'cell-bold' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const content =
    tone === 'ok' || tone === 'warn' || tone === 'risk'
      ? `<span class="status-pill tone-${escapeHtml(tone)}">${renderInlineHtml(cell.text, escapeHtml)}</span>`
      : renderInlineHtml(cell.text, escapeHtml);
  return `<td${cls ? ` class="${cls}"` : ''}>${content}</td>`;
}

export function renderTableMarkup(table: NonNullable<import('../../../types/deck.js').SlideSpec['table']>): string {
  const colCount = table.headers.length;
  const head = `<thead><tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`;
  const body = `<tbody>${table.rows
    .map(
      (r) =>
        `<tr>${Array.from({ length: colCount }, (_, cIdx) => renderTableCell(r[cIdx])).join('')}</tr>`,
    )
    .join('')}</tbody>`;
  return `<table class="data-table">${head}${body}</table>`;
}

export function registerDataLayouts(registry: HtmlLayoutRegistry): void {
  registry.register('chart', (ctx) => {
    const { slide, theme, language, nextStagger } = ctx;
    const chartHtml = slide.chart
      ? renderChartSvg(slide.chart, {
          primary: theme.primary,
          accent: theme.accent,
          text: theme.text,
          muted: theme.muted,
          surface: theme.surface,
        }, language)
      : '';
    const hasBullets = Boolean(slide.bullets?.length);
    const bulletsHtml = hasBullets
      ? `<ul class="bullet-list chart-notes">${slide.bullets!
          .map((b) => `<li class="anim-item" style="${nextStagger()}">${renderInlineHtml(b, escapeHtml)}</li>`)
          .join('')}</ul>`
      : '';
    return `${renderHeader(slide)}<div class="chart-layout${hasBullets ? ' has-bullets' : ''}"><div class="card chart-card anim-item parallax-fg" style="${nextStagger()}">${chartHtml}</div>${bulletsHtml}</div>`;
  });

  registry.register('table', (ctx) => {
    const { slide, nextStagger } = ctx;
    const inner = slide.table ? renderTableMarkup(slide.table) : '';
    return `${renderHeader(slide)}<div class="card table-wrap anim-item parallax-fg" style="${nextStagger()}">${inner}</div>`;
  });

  registry.register('diagram', (ctx) => {
    const { slide, slideIndex, theme, language, nextStagger } = ctx;
    const diagramHtml = renderDiagramHtml(slide, slideIndex, theme.background, language);
    return `${renderHeader(slide)}<div class="diagram-shell anim-item" style="${nextStagger()}">${diagramHtml}</div>`;
  });
}
