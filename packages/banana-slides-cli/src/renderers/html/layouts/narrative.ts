import { renderInlineHtml } from '../../../core/rich-text.js';
import type { SlideSpec } from '../../../types/deck.js';
import { escapeHtml } from '../chart-svg.js';
import type { HtmlLayoutRegistry, HtmlSlideContext } from './registry.js';

export function morphAttr(morphId?: string): string {
  return morphId ? ` data-morph-id="${escapeHtml(morphId)}"` : '';
}

export function renderHeader(slide: SlideSpec): string {
  return `<header class="slide-header parallax-mid">
    ${slide.kicker ? `<div class="kicker anim-item" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
    <h2 class="slide-title anim-item" style="--stagger-index:0;"${morphAttr(slide.morphId)}>${renderInlineHtml(slide.title, escapeHtml)}</h2>
    ${slide.subtitle ? `<p class="slide-subtitle anim-item" style="--stagger-index:1;">${renderInlineHtml(slide.subtitle, escapeHtml)}</p>` : ''}
  </header>`;
}

export function renderSplitMediaFrame(ctx: HtmlSlideContext): string {
  const { slide, resolvedImage } = ctx;
  const img = slide.image;
  if (!img || !resolvedImage.htmlSrc) return '';
  const kbClass = `kb-${escapeHtml(img.kenBurns)}`;
  const alt = escapeHtml(img.alt ?? slide.title);
  return `<figure class="split-media-frame card anim-item parallax-mid" style="--stagger-index:1;"${morphAttr(img.morphId)}>
    <div class="split-media-viewport">
      <img class="story-img ${kbClass}" src="${escapeHtml(resolvedImage.htmlSrc)}" alt="${alt}" />
    </div>
    ${img.caption ? `<figcaption class="split-media-caption">${escapeHtml(img.caption)}</figcaption>` : ''}
  </figure>`;
}

export function combineSplitMedia(
  ctx: HtmlSlideContext,
  headerHtml: string,
  innerHtml: string,
): string {
  const placement = ctx.slide.image?.placement;
  const isSplit =
    Boolean(ctx.slide.image) &&
    (placement === 'split-left' || placement === 'split-right');
  if (!isSplit) {
    return `${headerHtml}${innerHtml}`;
  }
  const splitMediaHtml = renderSplitMediaFrame(ctx);
  if (!splitMediaHtml) {
    return `${headerHtml}${innerHtml}`;
  }
  return `${headerHtml}<div class="split-media-layout ${placement === 'split-right' ? 'is-right' : 'is-left'}">
    ${placement === 'split-left' ? splitMediaHtml : ''}
    <div class="split-media-content">${innerHtml}</div>
    ${placement === 'split-right' ? splitMediaHtml : ''}
  </div>`;
}

export function renderStoryMediaLayer(ctx: HtmlSlideContext): {
  markup: string;
  hasBackdrop: boolean;
} {
  const { slide, resolvedImage } = ctx;
  const img = slide.image;
  if (!img) {
    return { markup: '', hasBackdrop: false };
  }

  const placement = img.placement ?? 'full-bleed';
  const isBackdropPlacement =
    (slide.layout === 'story' && placement !== 'split-left' && placement !== 'split-right') ||
    placement === 'full-bleed' ||
    placement === 'backdrop';

  if (!isBackdropPlacement) {
    return { markup: '', hasBackdrop: false };
  }

  const hasImage = Boolean(resolvedImage.htmlSrc);
  if (!hasImage && slide.layout !== 'story') {
    return { markup: '', hasBackdrop: false };
  }

  const kbClass = `kb-${escapeHtml(img.kenBurns)}`;
  const alt = escapeHtml(img.alt ?? slide.title);
  const defaultOpacity = slide.layout === 'story' ? 0.84 : 0.72;
  const scrimOpacity = img.overlayOpacity ?? defaultOpacity;
  const showLetterbox =
    hasImage && (slide.layout === 'story' ? img.letterbox !== false : img.letterbox === true);
  const letterboxHtml = showLetterbox
    ? '<div class="cinema-letterbox top" aria-hidden="true"></div><div class="cinema-letterbox bottom" aria-hidden="true"></div>'
    : '';
  const imgHtml = resolvedImage.htmlSrc
    ? `<img class="story-img ${kbClass}" src="${escapeHtml(resolvedImage.htmlSrc)}" alt="${alt}"${morphAttr(img.morphId)} />`
    : '';
  const scrimHtml =
    scrimOpacity > 0
      ? `<div class="story-scrim" style="--scrim-opacity:${scrimOpacity};" aria-hidden="true"></div>`
      : '';

  return {
    hasBackdrop: true,
    markup: `<div class="story-media-layer parallax-bg">
    ${imgHtml}
    ${hasImage ? '<div class="cinema-light-drift" aria-hidden="true"></div>' : ''}
    ${scrimHtml}
  </div>
  ${letterboxHtml}`,
  };
}

function safeHttpUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

export function registerNarrativeLayouts(registry: HtmlLayoutRegistry): void {
  registry.register('story', (ctx) => {
    const { slide, nextStagger } = ctx;
    const caption = slide.image?.caption;
    const titleStagger = nextStagger();
    const subtitleStagger = slide.subtitle ? nextStagger() : '';
    const quoteStagger = slide.quote ? nextStagger() : '';
    const bullets = slide.bullets?.length
      ? `<div class="hero-pills parallax-fg">${slide.bullets
          .map((b) => `<span class="pill anim-item" style="${nextStagger()}">${renderInlineHtml(b, escapeHtml)}</span>`)
          .join('')}</div>`
      : '';
    const quoteHtml = slide.quote
      ? `<blockquote class="story-quote anim-item parallax-mid" style="${quoteStagger}">&ldquo;${escapeHtml(slide.quote.text)}&rdquo;${slide.quote.author ? ` <span>&mdash; ${escapeHtml(slide.quote.author)}</span>` : ''}</blockquote>`
      : '';
    const storyCore = `<div class="layout-story">
      ${caption ? `<div class="story-caption anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(caption)}</div>` : ''}
      ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
      <h2 class="story-title anim-item parallax-fg" style="${titleStagger}"${morphAttr(slide.morphId)}>${renderInlineHtml(slide.title, escapeHtml)}</h2>
      ${slide.subtitle ? `<p class="story-subtitle anim-item parallax-mid" style="${subtitleStagger}">${renderInlineHtml(slide.subtitle, escapeHtml)}</p>` : ''}
      ${quoteHtml}
      ${bullets}
    </div>`;
    return combineSplitMedia(ctx, '', storyCore);
  });

  registry.register('hero', (ctx) => {
    const { slide, nextStagger } = ctx;
    const titleStagger = nextStagger();
    const subtitleStagger = slide.subtitle ? nextStagger() : '';
    const bullets = slide.bullets?.length
      ? `<div class="hero-pills parallax-fg">${slide.bullets
          .map((b) => `<span class="pill anim-item" style="${nextStagger()}">${renderInlineHtml(b, escapeHtml)}</span>`)
          .join('')}</div>`
      : '';
    return `<div class="layout-hero">
      ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
      <h1 class="hero-title anim-item parallax-fg" style="${titleStagger}"${morphAttr(slide.morphId)}>${renderInlineHtml(slide.title, escapeHtml)}</h1>
      ${slide.subtitle ? `<p class="hero-subtitle anim-item parallax-mid" style="${subtitleStagger}">${renderInlineHtml(slide.subtitle, escapeHtml)}</p>` : ''}
      ${bullets}
    </div>`;
  });

  registry.register('section', (ctx) => {
    const { slide, nextStagger } = ctx;
    return `<div class="layout-section">
      <div class="section-bar anim-item parallax-accent" style="--stagger-index:0;"></div>
      ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="${nextStagger()}">${escapeHtml(slide.kicker)}</div>` : ''}
      <h2 class="section-title anim-item parallax-fg" style="${nextStagger()}"${morphAttr(slide.morphId)}>${renderInlineHtml(slide.title, escapeHtml)}</h2>
      ${slide.subtitle ? `<p class="section-subtitle anim-item parallax-mid" style="${nextStagger()}">${renderInlineHtml(slide.subtitle, escapeHtml)}</p>` : ''}
    </div>`;
  });

  registry.register('quote', (ctx) => {
    const { slide, nextStagger } = ctx;
    const q = slide.quote;
    const body = `<blockquote class="quote-box card anim-item parallax-fg" style="${nextStagger()}"${morphAttr(slide.morphId)}>
      <p class="quote-text">&ldquo;${escapeHtml(q?.text ?? slide.subtitle ?? slide.title)}&rdquo;</p>
      ${
        q?.author
          ? `<footer class="quote-author">&mdash; ${escapeHtml(q.author)}${q.role ? `, <span>${escapeHtml(q.role)}</span>` : ''}</footer>`
          : ''
      }
    </blockquote>`;
    return combineSplitMedia(ctx, renderHeader(slide), body);
  });

  registry.register('cta', (ctx) => {
    const { slide, nextStagger } = ctx;
    return `<div class="layout-hero">
      ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
      <h2 class="hero-title anim-item parallax-fg" style="${nextStagger()}"${morphAttr(slide.morphId)}>${renderInlineHtml(slide.title, escapeHtml)}</h2>
      ${slide.subtitle ? `<p class="hero-subtitle anim-item parallax-mid" style="${nextStagger()}">${renderInlineHtml(slide.subtitle, escapeHtml)}</p>` : ''}
      ${
        slide.cta
          ? `<div class="cta-wrap anim-item parallax-accent" style="${nextStagger()}">
              ${
                safeHttpUrl(slide.cta.url)
                  ? `<a class="cta-btn" href="${escapeHtml(safeHttpUrl(slide.cta.url)!)}" target="_blank" rel="noopener noreferrer">${escapeHtml(slide.cta.label)}</a>`
                  : `<span class="cta-btn">${escapeHtml(slide.cta.label)}</span>`
              }
              ${slide.cta.url ? `<div class="cta-url">${escapeHtml(slide.cta.url)}</div>` : ''}
              ${slide.cta.note ? `<div class="cta-note">${escapeHtml(slide.cta.note)}</div>` : ''}
            </div>`
          : ''
      }
    </div>`;
  });
}
