import { renderInlineHtml } from '../../../core/rich-text.js';
import { escapeHtml } from '../chart-svg.js';
import { combineSplitMedia, morphAttr, renderHeader } from './narrative.js';
import type { HtmlLayoutRegistry } from './registry.js';

export function registerContentLayouts(registry: HtmlLayoutRegistry): void {
  registry.register('metrics', (ctx) => {
    const { slide, nextStagger } = ctx;
    const items = (slide.metrics ?? []).map(
      (m) => `<div class="card metric-card anim-item parallax-fg" style="${nextStagger()}"${morphAttr(m.morphId)}>
        <div class="metric-value">${escapeHtml(m.value)}</div>
        <div class="metric-label">${escapeHtml(m.label)}</div>
        ${m.delta ? `<div class="metric-delta">${escapeHtml(m.delta)}</div>` : ''}
      </div>`,
    );
    return combineSplitMedia(ctx, renderHeader(slide), `<div class="grid-metrics">${items.join('')}</div>`);
  });

  registry.register('cards', (ctx) => {
    const { slide, nextStagger } = ctx;
    const cards = slide.cards ?? [];
    const items = cards.map(
      (c) => `<div class="card feature-card anim-item parallax-fg" style="${nextStagger()}"${morphAttr(c.morphId)}>
        ${c.tag || c.icon ? `<div class="card-tag-row">${c.icon ? `<span class="card-icon">${escapeHtml(c.icon)}</span>` : ''}${c.tag ? `<span class="card-tag">${escapeHtml(c.tag)}</span>` : ''}</div>` : ''}
        <h3 class="card-title">${renderInlineHtml(c.title, escapeHtml)}</h3>
        <p class="card-body">${renderInlineHtml(c.body, escapeHtml)}</p>
      </div>`,
    );
    return combineSplitMedia(
      ctx,
      renderHeader(slide),
      `<div class="grid-cards" data-count="${cards.length}">${items.join('')}</div>`,
    );
  });

  registry.register('two-column', (ctx) => {
    const { slide, nextStagger } = ctx;
    const left = slide.leftColumn;
    const right = slide.rightColumn;
    const body = `<div class="grid-two-col">
      <div class="card col-card anim-item parallax-mid" style="${nextStagger()}">
        ${left?.heading ? `<h3 class="card-title">${escapeHtml(left.heading)}</h3>` : ''}
        <ul class="bullet-list">${(left?.bullets ?? []).map((b) => `<li>${renderInlineHtml(b, escapeHtml)}</li>`).join('')}</ul>
      </div>
      <div class="card col-card anim-item parallax-fg" style="${nextStagger()}">
        ${right?.heading ? `<h3 class="card-title">${escapeHtml(right.heading)}</h3>` : ''}
        <ul class="bullet-list">${(right?.bullets ?? []).map((b) => `<li>${renderInlineHtml(b, escapeHtml)}</li>`).join('')}</ul>
      </div>
    </div>`;
    return combineSplitMedia(ctx, renderHeader(slide), body);
  });

  registry.register('timeline', (ctx) => {
    const { slide, nextStagger } = ctx;
    const steps = (slide.timeline ?? []).map(
      (step, i) => `<div class="timeline-step card anim-item parallax-fg" style="${nextStagger()}">
        <div class="timeline-badge">${escapeHtml(step.period || `0${i + 1}`)}</div>
        <h3 class="card-title">${renderInlineHtml(step.title, escapeHtml)}</h3>
        ${step.detail ? `<p class="card-body">${renderInlineHtml(step.detail, escapeHtml)}</p>` : ''}
      </div>`,
    );
    return combineSplitMedia(ctx, renderHeader(slide), `<div class="timeline-track">${steps.join('')}</div>`);
  });

  registry.register('comparison', (ctx) => {
    const { slide, nextStagger } = ctx;
    const cols = (slide.comparison ?? []).map(
      (col) => `<div class="card compare-card ${col.highlight ? 'is-highlight' : ''} anim-item parallax-fg" style="${nextStagger()}">
        <h3 class="card-title">${escapeHtml(col.heading)}</h3>
        <ul class="bullet-list">${col.points.map((p) => `<li>${renderInlineHtml(p, escapeHtml)}</li>`).join('')}</ul>
      </div>`,
    );
    return combineSplitMedia(ctx, renderHeader(slide), `<div class="grid-compare">${cols.join('')}</div>`);
  });

  registry.register('hero-metric', (ctx) => {
    const { slide, nextStagger } = ctx;
    const hm = slide.heroMetric ?? (slide.metrics?.[0]
      ? {
          value: slide.metrics[0].value,
          label: slide.metrics[0].label,
          delta: slide.metrics[0].delta,
          context: slide.subtitle,
          points: slide.bullets,
          morphId: slide.metrics[0].morphId,
        }
      : {
          value: '—',
          label: slide.title,
          context: slide.subtitle,
          points: slide.bullets,
        });
    const pointsHtml = hm.points?.length
      ? `<ul class="bullet-clean hero-metric-points">${hm.points
          .map((p) => `<li class="bullet-clean-item anim-item" style="${nextStagger()}"><span class="bullet-bar"></span><span>${renderInlineHtml(p, escapeHtml)}</span></li>`)
          .join('')}</ul>`
      : '';
    const body = `<div class="layout-hero-metric">
      <div class="card hero-metric-anchor anim-item parallax-fg" style="${nextStagger()}"${morphAttr(hm.morphId)}>
        <div class="hero-metric-value">${escapeHtml(hm.value)}</div>
        <div class="hero-metric-label">${escapeHtml(hm.label)}</div>
        ${hm.delta ? `<div class="metric-delta">${escapeHtml(hm.delta)}</div>` : ''}
      </div>
      <div class="hero-metric-narrative">
        ${hm.context ? `<p class="hero-metric-context anim-item" style="${nextStagger()}">${renderInlineHtml(hm.context, escapeHtml)}</p>` : ''}
        ${pointsHtml}
      </div>
    </div>`;
    return combineSplitMedia(ctx, renderHeader(slide), body);
  });

  registry.register('callout', (ctx) => {
    const { slide, nextStagger } = ctx;
    const c = slide.callout ?? {
      heading: ctx.language === 'vi' ? 'Kết luận điều hành' : 'Executive Takeaway',
      body: slide.subtitle ?? slide.title,
      tone: 'info' as const,
      points: undefined,
    };
    const tone = c.tone ?? 'info';
    const bulletsHtml = (slide.bullets ?? []).length > 0
      ? `<ul class="bullet-clean">${slide.bullets!
          .map((b) => `<li class="bullet-clean-item anim-item" style="${nextStagger()}"><span class="bullet-bar"></span><span>${renderInlineHtml(b, escapeHtml)}</span></li>`)
          .join('')}</ul>`
      : '';
    const calloutPoints = c.points?.length
      ? `<ul class="callout-points">${c.points.map((p) => `<li>${renderInlineHtml(p, escapeHtml)}</li>`).join('')}</ul>`
      : '';
    const body = `<div class="layout-callout">
      <div class="callout-main">${bulletsHtml}</div>
      <aside class="callout-box tone-${escapeHtml(tone)} card anim-item parallax-fg" style="${nextStagger()}">
        ${c.heading ? `<div class="callout-heading">${escapeHtml(c.heading)}</div>` : ''}
        <p class="callout-body">${renderInlineHtml(c.body, escapeHtml)}</p>
        ${calloutPoints}
      </aside>
    </div>`;
    return combineSplitMedia(ctx, renderHeader(slide), body);
  });

  registry.register('bullets', (ctx) => {
    const { slide, bulletStyle, nextStagger } = ctx;
    const bullets = slide.bullets ?? [];
    if (bulletStyle === 'clean') {
      const items = bullets.map(
        (b) => `<li class="bullet-clean-item anim-item parallax-fg" style="${nextStagger()}"><span class="bullet-bar"></span><span>${renderInlineHtml(b, escapeHtml)}</span></li>`,
      );
      return combineSplitMedia(ctx, renderHeader(slide), `<ul class="bullet-clean">${items.join('')}</ul>`);
    }
    if (bulletStyle === 'numbered') {
      const items = bullets.map(
        (b, i) => `<li class="bullet-numbered-item anim-item parallax-fg" style="${nextStagger()}"><span class="bullet-num">${String(i + 1).padStart(2, '0')}</span><span>${renderInlineHtml(b, escapeHtml)}</span></li>`,
      );
      return combineSplitMedia(ctx, renderHeader(slide), `<ol class="bullet-numbered">${items.join('')}</ol>`);
    }
    const items = bullets.map(
      (b) => `<li class="bullet-card anim-item parallax-fg" style="${nextStagger()}"><span class="bullet-dot"></span><span>${renderInlineHtml(b, escapeHtml)}</span></li>`,
    );
    return combineSplitMedia(ctx, renderHeader(slide), `<ul class="bullet-cards">${items.join('')}</ul>`);
  });
}
