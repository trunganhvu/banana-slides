import fs from 'node:fs';
import path from 'node:path';
import { ensureFontStack, synthesizeDesignSystem } from '../../knowledge/design-system.js';
import { resolveMotion } from '../../motion/resolver.js';
import type { DeckSpec, SlideSpec } from '../../types/deck.js';
import { DeckSpecSchema } from '../../types/deck.js';
import type { ResolvedMotionConfig } from '../../types/motion.js';
import {
  buildWebgl3dRuntimeScript,
  deckUses3dDiagram,
  renderDiagramHtml,
} from '../diagrams/index.js';
import { escapeHtml, renderChartSvg } from './chart-svg.js';
import { buildMotionCss, sanitizeCssValue } from './motion-css.js';

export interface RenderHtmlOptions {
  /** Override deck-wide motion preset or natural-language motion prompt. */
  motionOverride?: string;
  /** Optional base directory used to resolve and inline relative local image paths as data URIs. */
  baseDir?: string;
}

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

export function resolveHtmlImageSrc(src: string, baseDir?: string): string {
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  // Reject unsafe schemes such as javascript:, vbscript:, data:text/*, file:
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(trimmed) && !/^[a-zA-Z]:[\\/]/.test(trimmed)) {
    return '';
  }

  const resolved = path.isAbsolute(trimmed)
    ? trimmed
    : baseDir
      ? path.resolve(baseDir, trimmed)
      : path.resolve(trimmed);

  try {
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return '';
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = IMAGE_MIME_BY_EXT[ext] ?? 'image/png';
    const b64 = fs.readFileSync(resolved).toString('base64');
    return `data:${mime};base64,${b64}`;
  } catch {
    return '';
  }
}

export interface RenderedTheme {
  background: string;
  surface: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
  headingFont: string;
  bodyFont: string;
}

export function resolveDeckTheme(
  deck: DeckSpec,
  motion: ResolvedMotionConfig,
): RenderedTheme {
  const ds = deck.theme?.designQuery
    ? synthesizeDesignSystem(deck.theme.designQuery, {
        slides: deck.slides.length,
        motion: motion.id,
      })
    : undefined;

  return {
    background: deck.theme?.background ?? ds?.palette.background ?? motion.suggestedPalette.background,
    surface: deck.theme?.surface ?? ds?.palette.surface ?? motion.suggestedPalette.surface,
    primary: deck.theme?.primary ?? ds?.palette.primary ?? motion.suggestedPalette.primary,
    accent: deck.theme?.accent ?? ds?.palette.accent ?? motion.suggestedPalette.accent,
    text: deck.theme?.text ?? ds?.palette.text ?? motion.suggestedPalette.text,
    muted: deck.theme?.muted ?? ds?.palette.muted ?? motion.suggestedPalette.muted,
    headingFont: ensureFontStack(
      deck.theme?.headingFont ?? ds?.typography.headingFont ?? motion.visualAtmosphere.headingFontFallback,
    ),
    bodyFont: ensureFontStack(
      deck.theme?.bodyFont ?? ds?.typography.bodyFont ?? motion.visualAtmosphere.bodyFontFallback,
    ),
  };
}

function renderStoryMediaLayer(
  slide: SlideSpec,
  options: RenderHtmlOptions,
): string {
  const img = slide.image;
  const placement = img?.placement ?? 'full-bleed';
  const isFullBackdrop = slide.layout === 'story' || (Boolean(img) && (placement === 'full-bleed' || placement === 'backdrop'));
  if (!isFullBackdrop || !img) {
    return '';
  }

  const resolvedSrc = resolveHtmlImageSrc(img.src, options.baseDir);
  const kbClass = `kb-${escapeHtml(img.kenBurns)}`;
  const alt = escapeHtml(img.alt ?? slide.title);
  const scrimOpacity = img.overlayOpacity ?? (slide.layout === 'story' ? 0.84 : 0.68);
  const showLetterbox = slide.layout === 'story' ? img.letterbox !== false : img.letterbox === true;
  const letterboxHtml = showLetterbox
    ? '<div class="cinema-letterbox top" aria-hidden="true"></div><div class="cinema-letterbox bottom" aria-hidden="true"></div>'
    : '';
  const imgHtml = resolvedSrc
    ? `<img class="story-img ${kbClass}" src="${escapeHtml(resolvedSrc)}" alt="${alt}" />`
    : '';

  return `<div class="story-media-layer parallax-bg">
    ${imgHtml}
    <div class="cinema-light-drift" aria-hidden="true"></div>
    <div class="story-scrim" style="--scrim-opacity:${scrimOpacity};" aria-hidden="true"></div>
  </div>
  ${letterboxHtml}`;
}

function renderSplitMediaFrame(slide: SlideSpec, options: RenderHtmlOptions): string {
  const img = slide.image;
  if (!img) return '';
  const resolvedSrc = resolveHtmlImageSrc(img.src, options.baseDir);
  if (!resolvedSrc) return '';
  const kbClass = `kb-${escapeHtml(img.kenBurns)}`;
  const alt = escapeHtml(img.alt ?? slide.title);
  return `<figure class="split-media-frame card anim-item parallax-mid" style="--stagger-index:1;">
    <div class="split-media-viewport">
      <img class="story-img ${kbClass}" src="${escapeHtml(resolvedSrc)}" alt="${alt}" />
    </div>
    ${img.caption ? `<figcaption class="split-media-caption">${escapeHtml(img.caption)}</figcaption>` : ''}
  </figure>`;
}

function renderSlideBody(
  slide: SlideSpec,
  slideIdx: number,
  theme: RenderedTheme,
  language: DeckSpec['language'],
  options: RenderHtmlOptions,
): string {
  const placement = slide.image?.placement;
  const hasSplitMedia =
    slide.layout !== 'story' &&
    Boolean(slide.image) &&
    (placement === 'split-left' || placement === 'split-right');
  const splitMediaHtml = hasSplitMedia ? renderSplitMediaFrame(slide, options) : '';

  let idx = 1;
  const nextStagger = () => `--stagger-index:${idx++};`;

  const combineHeaderAndBody = (headerHtml: string, innerHtml: string): string => {
    if (!splitMediaHtml) {
      return `${headerHtml}${innerHtml}`;
    }
    return `${headerHtml}<div class="split-media-layout ${placement === 'split-right' ? 'is-right' : 'is-left'}">
      ${placement === 'split-left' ? splitMediaHtml : ''}
      <div class="split-media-content">${innerHtml}</div>
      ${placement === 'split-right' ? splitMediaHtml : ''}
    </div>`;
  };

  switch (slide.layout) {
    case 'story': {
      const caption = slide.image?.caption;
      const titleStagger = nextStagger();
      const subtitleStagger = slide.subtitle ? nextStagger() : '';
      const quoteStagger = slide.quote ? nextStagger() : '';
      const bullets = slide.bullets?.length
        ? `<div class="hero-pills parallax-fg">${slide.bullets
            .map((b) => `<span class="pill anim-item" style="${nextStagger()}">${escapeHtml(b)}</span>`)
            .join('')}</div>`
        : '';
      const quoteHtml = slide.quote
        ? `<blockquote class="story-quote anim-item parallax-mid" style="${quoteStagger}">&ldquo;${escapeHtml(slide.quote.text)}&rdquo;${slide.quote.author ? ` <span>&mdash; ${escapeHtml(slide.quote.author)}</span>` : ''}</blockquote>`
        : '';
      return `<div class="layout-story">
        ${caption ? `<div class="story-caption anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(caption)}</div>` : ''}
        ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
        <h2 class="story-title anim-item parallax-fg" style="${titleStagger}">${escapeHtml(slide.title)}</h2>
        ${slide.subtitle ? `<p class="story-subtitle anim-item parallax-mid" style="${subtitleStagger}">${escapeHtml(slide.subtitle)}</p>` : ''}
        ${quoteHtml}
        ${bullets}
      </div>`;
    }

    case 'hero': {
      const titleStagger = nextStagger();
      const subtitleStagger = slide.subtitle ? nextStagger() : '';
      const bullets = slide.bullets?.length
        ? `<div class="hero-pills parallax-fg">${slide.bullets
            .map((b) => `<span class="pill anim-item" style="${nextStagger()}">${escapeHtml(b)}</span>`)
            .join('')}</div>`
        : '';
      return `<div class="layout-hero">
        ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
        <h1 class="hero-title anim-item parallax-fg" style="${titleStagger}">${escapeHtml(slide.title)}</h1>
        ${slide.subtitle ? `<p class="hero-subtitle anim-item parallax-mid" style="${subtitleStagger}">${escapeHtml(slide.subtitle)}</p>` : ''}
        ${bullets}
      </div>`;
    }

    case 'section': {
      return `<div class="layout-section">
        <div class="section-bar anim-item parallax-accent" style="--stagger-index:0;"></div>
        ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="${nextStagger()}">${escapeHtml(slide.kicker)}</div>` : ''}
        <h2 class="section-title anim-item parallax-fg" style="${nextStagger()}">${escapeHtml(slide.title)}</h2>
        ${slide.subtitle ? `<p class="section-subtitle anim-item parallax-mid" style="${nextStagger()}">${escapeHtml(slide.subtitle)}</p>` : ''}
      </div>`;
    }

    case 'metrics': {
      const items = (slide.metrics ?? []).map(
        (m) => `<div class="card metric-card anim-item parallax-fg" style="${nextStagger()}">
          <div class="metric-value">${escapeHtml(m.value)}</div>
          <div class="metric-label">${escapeHtml(m.label)}</div>
          ${m.delta ? `<div class="metric-delta">${escapeHtml(m.delta)}</div>` : ''}
        </div>`,
      );
      return `${renderHeader(slide)}<div class="grid-metrics">${items.join('')}</div>`;
    }

    case 'cards': {
      const cards = slide.cards ?? [];
      const items = cards.map(
        (c) => `<div class="card feature-card anim-item parallax-fg" style="${nextStagger()}">
          ${c.tag ? `<div class="card-tag">${escapeHtml(c.tag)}</div>` : ''}
          <h3 class="card-title">${escapeHtml(c.title)}</h3>
          <p class="card-body">${escapeHtml(c.body)}</p>
        </div>`,
      );
      return `${renderHeader(slide)}<div class="grid-cards" data-count="${cards.length}">${items.join('')}</div>`;
    }

    case 'two-column': {
      const left = slide.leftColumn;
      const right = slide.rightColumn;
      return `${renderHeader(slide)}
      <div class="grid-two-col">
        <div class="card col-card anim-item parallax-mid" style="${nextStagger()}">
          ${left?.heading ? `<h3 class="card-title">${escapeHtml(left.heading)}</h3>` : ''}
          <ul class="bullet-list">${(left?.bullets ?? []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        </div>
        <div class="card col-card anim-item parallax-fg" style="${nextStagger()}">
          ${right?.heading ? `<h3 class="card-title">${escapeHtml(right.heading)}</h3>` : ''}
          <ul class="bullet-list">${(right?.bullets ?? []).map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>
        </div>
      </div>`;
    }

    case 'timeline': {
      const steps = (slide.timeline ?? []).map(
        (step, i) => `<div class="timeline-step card anim-item parallax-fg" style="${nextStagger()}">
          <div class="timeline-badge">${escapeHtml(step.period || `0${i + 1}`)}</div>
          <h3 class="card-title">${escapeHtml(step.title)}</h3>
          ${step.detail ? `<p class="card-body">${escapeHtml(step.detail)}</p>` : ''}
        </div>`,
      );
      return `${renderHeader(slide)}<div class="timeline-track">${steps.join('')}</div>`;
    }

    case 'comparison': {
      const cols = (slide.comparison ?? []).map(
        (col) => `<div class="card compare-card ${col.highlight ? 'is-highlight' : ''} anim-item parallax-fg" style="${nextStagger()}">
          <h3 class="card-title">${escapeHtml(col.heading)}</h3>
          <ul class="bullet-list">${col.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul>
        </div>`,
      );
      return `${renderHeader(slide)}<div class="grid-compare">${cols.join('')}</div>`;
    }

    case 'quote': {
      const q = slide.quote;
      return `${renderHeader(slide)}
      <blockquote class="quote-box card anim-item parallax-fg" style="${nextStagger()}">
        <p class="quote-text">&ldquo;${escapeHtml(q?.text ?? slide.subtitle ?? slide.title)}&rdquo;</p>
        ${
          q?.author
            ? `<footer class="quote-author">&mdash; ${escapeHtml(q.author)}${q.role ? `, <span>${escapeHtml(q.role)}</span>` : ''}</footer>`
            : ''
        }
      </blockquote>`;
    }

    case 'chart': {
      const chartHtml = slide.chart
        ? renderChartSvg(slide.chart, {
            primary: theme.primary,
            accent: theme.accent,
            text: theme.text,
            muted: theme.muted,
            surface: theme.surface,
          })
        : '';
      const hasBullets = Boolean(slide.bullets?.length);
      const bulletsHtml = hasBullets
        ? `<ul class="bullet-list chart-notes">${slide.bullets!
            .map((b) => `<li class="anim-item" style="${nextStagger()}">${escapeHtml(b)}</li>`)
            .join('')}</ul>`
        : '';
      return `${renderHeader(slide)}<div class="chart-layout${hasBullets ? ' has-bullets' : ''}"><div class="card chart-card anim-item parallax-fg" style="${nextStagger()}">${chartHtml}</div>${bulletsHtml}</div>`;
    }

    case 'table': {
      const table = slide.table;
      const colCount = table?.headers.length ?? 0;
      const head = table
        ? `<thead><tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>`
        : '';
      const body = table
        ? `<tbody>${table.rows
            .map(
              (r) =>
                `<tr>${Array.from({ length: colCount }, (_, cIdx) => `<td>${escapeHtml(r[cIdx] ?? '')}</td>`).join('')}</tr>`,
            )
            .join('')}</tbody>`
        : '';
      return `${renderHeader(slide)}<div class="card table-wrap anim-item parallax-fg" style="${nextStagger()}"><table class="data-table">${head}${body}</table></div>`;
    }

    case 'diagram': {
      const diagramHtml = renderDiagramHtml(slide, slideIdx, theme.background, language);
      return `${renderHeader(slide)}<div class="diagram-shell anim-item" style="${nextStagger()}">${diagramHtml}</div>`;
    }

    case 'cta': {
      return `<div class="layout-hero">
        ${slide.kicker ? `<div class="kicker anim-item parallax-accent" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
        <h2 class="hero-title anim-item parallax-fg" style="${nextStagger()}">${escapeHtml(slide.title)}</h2>
        ${slide.subtitle ? `<p class="hero-subtitle anim-item parallax-mid" style="${nextStagger()}">${escapeHtml(slide.subtitle)}</p>` : ''}
        ${
          slide.cta
            ? `<div class="cta-wrap anim-item parallax-accent" style="${nextStagger()}">
                <span class="cta-btn">${escapeHtml(slide.cta.label)}</span>
                ${slide.cta.url ? `<div class="cta-url">${escapeHtml(slide.cta.url)}</div>` : ''}
                ${slide.cta.note ? `<div class="cta-note">${escapeHtml(slide.cta.note)}</div>` : ''}
              </div>`
            : ''
        }
      </div>`;
    }

    case 'bullets':
    default: {
      const items = (slide.bullets ?? []).map(
        (b) => `<li class="bullet-card anim-item parallax-fg" style="${nextStagger()}"><span class="bullet-dot"></span><span>${escapeHtml(b)}</span></li>`,
      );
      return combineHeaderAndBody(renderHeader(slide), `<ul class="bullet-cards">${items.join('')}</ul>`);
    }
  }
}

function renderHeader(slide: SlideSpec): string {
  return `<header class="slide-header parallax-mid">
    ${slide.kicker ? `<div class="kicker anim-item" style="--stagger-index:0;">${escapeHtml(slide.kicker)}</div>` : ''}
    <h2 class="slide-title anim-item" style="--stagger-index:0;">${escapeHtml(slide.title)}</h2>
    ${slide.subtitle ? `<p class="slide-subtitle anim-item" style="--stagger-index:1;">${escapeHtml(slide.subtitle)}</p>` : ''}
  </header>`;
}

/**
 * Renders a validated DeckSpec into a single self-contained HTML5 presentation file
 * with scene transitions, element animations, multi-layer parallax, inline SVG charts,
 * keyboard/touch controls, presenter notes, and overview mode.
 */
export function renderHtmlDeck(
  inputDeck: DeckSpec,
  options: RenderHtmlOptions = {},
): string {
  const deck = DeckSpecSchema.parse(inputDeck);
  const deckMotion = resolveMotion(options.motionOverride ?? deck.motion);
  const theme = resolveDeckTheme(deck, deckMotion);
  const motionCss = buildMotionCss(deckMotion);
  const has3dDiagram = deckUses3dDiagram(deck);

  const safeHeadingFont = sanitizeCssValue(theme.headingFont, 'system-ui, sans-serif');
  const safeBodyFont = sanitizeCssValue(theme.bodyFont, 'system-ui, sans-serif');

  const slidesMarkup = deck.slides
    .map((slide, index) => {
      const slideMotion = slide.motion ? resolveMotion(slide.motion) : deckMotion;
      const body = renderSlideBody(slide, index, theme, deck.language, options);
      const mediaLayer = renderStoryMediaLayer(slide, options);
      const activeClass = index === 0 ? 'is-active' : 'is-next';
      const notesAttr = slide.notes ? escapeHtml(slide.notes) : '';
      const slideMotionStyle = slide.motion
        ? ` style="--transition-ms:${slideMotion.transitionDurationMs}ms;--element-ms:${slideMotion.elementDurationMs}ms;--stagger-ms:${slideMotion.staggerMs}ms;--ease-motion:${escapeHtml(sanitizeCssValue(slideMotion.easing, 'cubic-bezier(0.22, 1, 0.36, 1)'))};"`
        : '';

      const slideParallaxIntensity =
        slide.layout === 'diagram'
          ? 0
          : slideMotion.parallax.enabled
            ? slideMotion.parallax.intensity
            : 0;
      const showOrbs =
        slide.layout !== 'story' &&
        slide.layout !== 'diagram' &&
        slideMotion.visualAtmosphere.showOrbs !== false &&
        slideParallaxIntensity > 0;
      const orbMarkup = showOrbs
        ? '<div class="parallax-orb orb-a parallax-mid" aria-hidden="true"></div>\n        <div class="parallax-orb orb-b parallax-accent" aria-hidden="true"></div>'
        : '';
      const sourceText = slide.source
        ? ` \u2022 ${deck.language === 'vi' ? 'Ngu\u1ed3n' : 'Source'}: ${slide.source}`
        : '';

      return `<section
        class="slide ${activeClass}"${slideMotionStyle}
        data-index="${index}"
        data-layout="${escapeHtml(slide.layout)}"
        data-transition="${escapeHtml(slideMotion.transition)}"
        data-anim="${escapeHtml(slideMotion.elementAnimation)}"
        data-motion-name="${escapeHtml(slideMotion.name)}"
        data-parallax-intensity="${slideParallaxIntensity}"
        data-notes="${notesAttr}"
        aria-label="${escapeHtml(`Slide ${index + 1}: ${slide.title}`)}"
      >
        <div class="backdrop-layer"></div>
        ${mediaLayer}
        ${orbMarkup}
        <div class="slide-inner">
          ${body}
        </div>
        <div class="slide-footer">
          <span>${escapeHtml(deck.title)}${escapeHtml(sourceText)}</span>
          <span>${index + 1} / ${deck.slides.length}</span>
        </div>
      </section>`;
    })
    .join('\n');

  const aspectW = deck.aspectRatio === '4:3' ? 1200 : 1280;
  const aspectH = deck.aspectRatio === '4:3' ? 900 : 720;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(deck.language)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(deck.title)}</title>
  <meta name="generator" content="banana-slides-cli" />
  <style>
    :root {
      --bg: ${escapeHtml(theme.background)};
      --surface: ${escapeHtml(theme.surface)};
      --primary: ${escapeHtml(theme.primary)};
      --accent: ${escapeHtml(theme.accent)};
      --text: ${escapeHtml(theme.text)};
      --muted: ${escapeHtml(theme.muted)};
      --font-heading: ${safeHeadingFont};
      --font-body: ${safeBodyFont};
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #05070d;
      color: var(--text);
      font-family: var(--font-body);
      -webkit-font-smoothing: antialiased;
    }

    .deck-viewport {
      width: 100vw;
      height: 100vh;
      display: grid;
      place-items: center;
      perspective: 1800px;
      position: relative;
    }

    .deck-stage {
      width: min(100vw, calc(100vh * (${aspectW} / ${aspectH})));
      height: min(100vh, calc(100vw * (${aspectH} / ${aspectW})));
      position: relative;
      overflow: hidden;
      background: var(--bg);
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.55);
      border-radius: 8px;
    }

    .slide {
      background: var(--bg);
      color: var(--text);
      padding: clamp(28px, 4.4vw, 60px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    .parallax-orb {
      position: absolute;
      border-radius: 999px;
      pointer-events: none;
      z-index: 0;
      filter: blur(42px);
      opacity: 0.24;
    }
    .orb-a { width: 320px; height: 320px; top: -90px; right: -70px; background: var(--primary); }
    .orb-b { width: 260px; height: 260px; bottom: -80px; left: -60px; background: var(--accent); }

    .slide-inner {
      position: relative;
      z-index: 2;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 20px;
      min-height: 0;
    }

    .slide-footer {
      position: relative;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      color: var(--muted);
      padding-top: 12px;
      border-top: 1px solid color-mix(in srgb, var(--muted) 22%, transparent);
    }

    .kicker {
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 6px;
    }

    .slide-title, .hero-title {
      font-family: var(--font-heading);
      font-weight: 800;
      line-height: 1.12;
      letter-spacing: -0.02em;
    }

    .hero-title { font-size: clamp(32px, 4.8vw, 62px); }
    .slide-title { font-size: clamp(24px, 3.2vw, 42px); }
    .hero-subtitle { font-size: clamp(16px, 1.8vw, 23px); color: var(--muted); max-width: 780px; line-height: 1.45; }
    .slide-subtitle { font-size: clamp(14px, 1.4vw, 18px); color: var(--muted); margin-top: 6px; }

    .layout-hero {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 16px;
      padding: 16px;
    }

    .layout-section {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      text-align: left;
      gap: 14px;
      padding: 24px 12px;
      max-width: 920px;
    }
    .section-bar {
      width: 72px;
      height: 6px;
      border-radius: 999px;
      background: var(--primary);
      margin-bottom: 4px;
    }
    .section-title {
      font-family: var(--font-heading);
      font-weight: 800;
      font-size: clamp(30px, 4.2vw, 54px);
      line-height: 1.14;
      letter-spacing: -0.02em;
    }
    .section-subtitle {
      font-size: clamp(16px, 1.7vw, 22px);
      color: var(--muted);
      line-height: 1.45;
      max-width: 760px;
    }

    .hero-pills { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin-top: 8px; }
    .pill {
      padding: 8px 16px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--primary) 16%, var(--surface));
      border: 1px solid color-mix(in srgb, var(--primary) 40%, transparent);
      font-size: 14px;
      font-weight: 600;
    }

    .card {
      background: var(--surface);
      border: 1px solid color-mix(in srgb, var(--muted) 24%, transparent);
      border-radius: var(--card-radius);
      box-shadow: var(--card-shadow);
      padding: clamp(16px, 2vw, 24px);
    }

    .bullet-cards { list-style: none; display: grid; gap: 12px; }
    .bullet-card {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      background: var(--surface);
      border: 1px solid color-mix(in srgb, var(--muted) 20%, transparent);
      border-radius: var(--card-radius);
      padding: 14px 18px;
      font-size: clamp(15px, 1.55vw, 20px);
      line-height: 1.42;
      box-shadow: var(--card-shadow);
    }
    .bullet-dot {
      width: 10px;
      height: 10px;
      margin-top: 8px;
      flex: 0 0 10px;
      border-radius: 999px;
      background: var(--primary);
    }

    .bullet-list { list-style: disc; padding-left: 20px; display: grid; gap: 10px; font-size: 16px; line-height: 1.45; }

    .grid-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; }
    .metric-card { text-align: center; display: flex; flex-direction: column; gap: 6px; }
    .metric-value { font-family: var(--font-heading); font-size: clamp(28px, 3.6vw, 48px); font-weight: 800; color: var(--primary); }
    .metric-label { font-size: 15px; color: var(--text); font-weight: 600; }
    .metric-delta { font-size: 13px; color: var(--accent); font-weight: 700; }

    .grid-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    .grid-cards[data-count="4"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .card-tag { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent); margin-bottom: 6px; }
    .card-title { font-family: var(--font-heading); font-size: 20px; font-weight: 700; margin-bottom: 8px; }
    .card-body { font-size: 15px; color: var(--muted); line-height: 1.45; }

    .grid-two-col, .grid-compare { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px; }
    .compare-card.is-highlight { border: 2px solid var(--primary); }

    .timeline-track { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
    .timeline-badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--primary);
      color: var(--bg);
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 10px;
    }

    .quote-box { padding: clamp(24px, 3.5vw, 44px); border-left: 6px solid var(--primary); }
    .quote-text { font-family: var(--font-heading); font-size: clamp(20px, 2.5vw, 32px); line-height: 1.38; font-style: italic; }
    .quote-author { margin-top: 18px; font-size: 15px; color: var(--muted); font-weight: 600; }

    .chart-layout { display: flex; flex-direction: column; gap: 12px; min-height: 0; }
    .chart-card { padding: clamp(12px, 1.6vw, 18px); }
    .chart-frame { width: 100%; }
    .chart-title { font-weight: 700; font-size: 16px; margin-bottom: 6px; }
    .chart-svg { width: 100%; height: auto; max-height: 295px; display: block; }
    .chart-layout.has-bullets .chart-svg { max-height: 230px; }
    .chart-notes { gap: 6px; font-size: 14.5px; line-height: 1.38; }
    .chart-legend { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; margin-top: 6px; font-size: 13px; }
    .chart-legend-item { display: inline-flex; align-items: center; gap: 6px; }
    .chart-legend-item i { width: 11px; height: 11px; border-radius: 3px; display: inline-block; }

    .table-wrap { overflow: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 15px; }
    .data-table th, .data-table td { text-align: left; padding: 10px 14px; border-bottom: 1px solid color-mix(in srgb, var(--muted) 22%, transparent); }
    .data-table th { color: var(--primary); font-weight: 700; }

    /* ============ VISUALIZE INTERACTIVE DIAGRAMS ============ */
    .slide[data-layout="diagram"] .backdrop-layer {
      display: none;
    }
    .slide[data-layout="diagram"] .slide-inner {
      justify-content: flex-start;
      gap: 12px;
    }
    .diagram-shell {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
    }
    .vz-diagram {
      flex: 1;
      min-height: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .vz-svg-stage,
    .vz-3d-stage {
      position: relative;
      flex: 1;
      min-height: 260px;
      border-radius: var(--card-radius);
      border: 1px solid color-mix(in srgb, var(--muted) 26%, transparent);
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .vz-svg {
      width: 100%;
      height: 100%;
      max-height: 100%;
      display: block;
    }${
      has3dDiagram
        ? `
    .vz-3d-canvas {
      width: 100%;
      height: 100%;
      display: block;
      cursor: grab;
      touch-action: none;
    }
    .vz-3d-canvas:active { cursor: grabbing; }
    .vz-3d-fallback {
      position: absolute;
      inset: 0;
      display: none;
      align-items: center;
      justify-content: center;
    }
    .vz-3d-stage.is-fallback .vz-3d-canvas,
    .vz-3d-stage.is-fallback .vz-3d-toolbar { display: none; }
    .vz-3d-stage.is-fallback .vz-3d-fallback { display: flex; }
    .vz-3d-toolbar {
      position: absolute;
      top: 10px;
      right: 12px;
      z-index: 4;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 8px;
      border-radius: 999px;
      background: rgba(17, 19, 23, 0.78);
      color: #f6f5f0;
      backdrop-filter: blur(8px);
      font-size: 11px;
    }
    .vz-3d-hint { opacity: 0.82; padding: 0 6px; }
    .vz-ctrl-btn {
      border: 1px solid rgba(255, 255, 255, 0.22);
      background: rgba(255, 255, 255, 0.1);
      color: #f6f5f0;
      border-radius: 999px;
      padding: 3px 10px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
    }
    .vz-ctrl-btn:hover { background: rgba(255, 255, 255, 0.22); }
    .vz-ctrl-btn.is-on {
      background: #e05a1e;
      border-color: #e05a1e;
      color: #ffffff;
    }`
        : ''
    }
    .vz-diagram-meta {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .vz-step-caption {
      font-size: 13.5px;
      color: var(--text);
      font-weight: 600;
      min-height: 1.35em;
    }
    .vz-diagram-footer-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .vz-step-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .vz-step-pill {
      border: 1px solid color-mix(in srgb, var(--muted) 32%, transparent);
      background: var(--surface);
      color: var(--text);
      padding: 5px 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      transition: background 180ms ease, border-color 180ms ease, color 180ms ease;
    }
    .vz-step-pill:hover {
      border-color: var(--primary);
    }
    .vz-step-pill.is-current {
      background: var(--primary);
      border-color: var(--primary);
      color: #ffffff;
    }
    .vz-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 12px;
      color: var(--muted);
    }
    .vz-legend-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
    }
    .vz-legend-chip i {
      width: 10px;
      height: 10px;
      border-radius: 3px;
      display: inline-block;
    }

    .cta-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 10px; }
    .cta-btn {
      display: inline-block;
      padding: 14px 32px;
      border-radius: var(--card-radius);
      background: var(--primary);
      color: var(--bg);
      font-weight: 800;
      font-size: 18px;
      box-shadow: var(--card-shadow);
    }
    .cta-url { font-family: monospace; font-size: 15px; color: var(--accent); }
    .cta-note { font-size: 14px; color: var(--muted); }

    /* ============ CINEMATIC STORY & MEDIA ============ */
    .story-media-layer {
      position: absolute;
      inset: 0;
      z-index: 0;
      overflow: hidden;
      pointer-events: none;
    }
    .story-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transform-origin: center center;
      will-change: transform;
    }
    .cinema-light-drift {
      position: absolute;
      inset: -20%;
      pointer-events: none;
      background: radial-gradient(circle at 28% 28%, rgba(255, 226, 168, 0.16), transparent 52%);
      opacity: 0;
      mix-blend-mode: screen;
    }
    .slide.is-active .cinema-light-drift {
      animation: cinema-light-drift 12s ease-in-out infinite alternate;
    }
    .story-scrim {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: linear-gradient(
        180deg,
        rgba(8, 6, 4, 0.30) 0%,
        rgba(8, 6, 4, 0.06) 24%,
        rgba(8, 6, 4, 0.24) 44%,
        rgba(8, 6, 4, calc(var(--scrim-opacity, 0.84) * 0.88)) 68%,
        rgba(8, 6, 4, 0.95) 100%
      );
    }
    .cinema-letterbox {
      position: absolute;
      left: 0;
      right: 0;
      height: 3.4%;
      background: #060504;
      z-index: 2;
      pointer-events: none;
    }
    .cinema-letterbox.top { top: 0; }
    .cinema-letterbox.bottom { bottom: 0; }

    .slide[data-layout="story"] {
      padding: clamp(34px, 4.5vw, 48px) clamp(32px, 4.8vw, 64px) clamp(36px, 4.6vw, 44px);
    }
    .slide[data-layout="story"] .slide-inner {
      z-index: 4;
      justify-content: flex-end;
      padding-bottom: 12px;
    }
    .slide[data-layout="story"] .slide-footer {
      z-index: 4;
      color: rgba(246, 240, 228, 0.86);
      border-top-color: rgba(246, 240, 228, 0.24);
    }
    .layout-story {
      max-width: 960px;
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
      text-shadow: 0 2px 18px rgba(0, 0, 0, 0.78);
    }
    .layout-story .kicker {
      color: #f4b68c;
      margin-bottom: 2px;
    }
    .layout-story .hero-pills {
      justify-content: flex-start;
    }
    .layout-story .pill {
      background: rgba(14, 11, 8, 0.76);
      border-color: color-mix(in srgb, var(--primary) 55%, transparent);
      color: #f6f0e4;
      backdrop-filter: blur(6px);
    }
    .story-caption {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px;
      border-radius: 999px;
      background: rgba(14, 11, 8, 0.72);
      border: 1px solid color-mix(in srgb, var(--primary) 65%, transparent);
      color: var(--primary);
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      backdrop-filter: blur(6px);
    }
    .story-title {
      font-family: var(--font-heading);
      font-weight: 800;
      font-size: clamp(28px, 3.8vw, 50px);
      line-height: 1.12;
      letter-spacing: -0.02em;
      color: #faf5ea;
    }
    .story-subtitle {
      font-size: clamp(15px, 1.55vw, 20px);
      line-height: 1.48;
      color: rgba(244, 236, 221, 0.92);
      max-width: 820px;
    }
    .story-quote {
      font-family: var(--font-heading);
      font-style: italic;
      font-size: clamp(16px, 1.6vw, 21px);
      color: var(--primary);
      border-left: 3px solid var(--primary);
      padding-left: 14px;
    }
    .story-quote span {
      font-family: var(--font-body);
      font-style: normal;
      font-size: 14px;
      color: rgba(244, 236, 221, 0.8);
    }

    .split-media-layout {
      display: grid;
      grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.15fr);
      gap: 20px;
      align-items: stretch;
      min-height: 0;
    }
    .split-media-layout.is-right {
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.05fr);
    }
    .split-media-frame {
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow: hidden;
    }
    .split-media-viewport {
      width: 100%;
      flex: 1;
      min-height: 240px;
      max-height: 410px;
      border-radius: calc(var(--card-radius) - 2px);
      overflow: hidden;
    }
    .split-media-caption {
      font-size: 12px;
      color: var(--muted);
      letter-spacing: 0.04em;
    }
    .split-media-content {
      display: flex;
      flex-direction: column;
      justify-content: center;
      min-width: 0;
    }

    @keyframes kb-sail-out {
      0% { transform: scale(1.03) translate(1.8%, 0.6%); }
      100% { transform: scale(1.16) translate(-4.5%, -1.4%); }
    }
    @keyframes kb-sail-return {
      0% { transform: scale(1.16) translate(-4%, -1.2%); }
      100% { transform: scale(1.03) translate(2.2%, 0.6%); }
    }
    @keyframes kb-zoom-in {
      0% { transform: scale(1.02); }
      100% { transform: scale(1.14); }
    }
    @keyframes kb-zoom-out {
      0% { transform: scale(1.14); }
      100% { transform: scale(1.02); }
    }
    @keyframes kb-pan-left {
      0% { transform: scale(1.1) translateX(3.5%); }
      100% { transform: scale(1.1) translateX(-3.5%); }
    }
    @keyframes kb-pan-right {
      0% { transform: scale(1.1) translateX(-3.5%); }
      100% { transform: scale(1.1) translateX(3.5%); }
    }
    @keyframes cinema-light-drift {
      0% { opacity: 0.16; transform: translate(-4%, -2%) scale(1); }
      100% { opacity: 0.42; transform: translate(6%, 3%) scale(1.08); }
    }

    .slide.is-active .story-img.kb-sail-out { animation: kb-sail-out 14s ease-out forwards; }
    .slide.is-active .story-img.kb-sail-return { animation: kb-sail-return 14s ease-out forwards; }
    .slide.is-active .story-img.kb-zoom-in { animation: kb-zoom-in 13s ease-out forwards; }
    .slide.is-active .story-img.kb-zoom-out { animation: kb-zoom-out 13s ease-out forwards; }
    .slide.is-active .story-img.kb-pan-left { animation: kb-pan-left 13s ease-out forwards; }
    .slide.is-active .story-img.kb-pan-right { animation: kb-pan-right 13s ease-out forwards; }

    @media (prefers-reduced-motion: reduce) {
      .slide.is-active .story-img,
      .slide.is-active .cinema-light-drift {
        animation: none !important;
        transform: scale(1.02) !important;
      }
    }

    /* ============ CONTROLS & HUD ============ */
    .hud-progress {
      position: fixed;
      top: 0;
      left: 0;
      height: 4px;
      background: var(--primary);
      z-index: 40;
      transition: width 260ms ease;
    }

    .hud-bar {
      position: fixed;
      bottom: 14px;
      right: 18px;
      z-index: 40;
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(10, 14, 24, 0.78);
      color: #f8fafc;
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      padding: 6px 12px;
      font-size: 12px;
    }

    .hud-bar button {
      border: 0;
      background: rgba(255, 255, 255, 0.12);
      color: #fff;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
    .hud-bar button:hover { background: rgba(255, 255, 255, 0.24); }
    .hud-badge { opacity: 0.85; padding: 0 6px; }

    .notes-drawer {
      position: fixed;
      left: 18px;
      bottom: 14px;
      max-width: min(520px, 78vw);
      z-index: 40;
      background: rgba(10, 14, 24, 0.9);
      color: #f8fafc;
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 12px;
      padding: 12px 16px;
      font-size: 13px;
      line-height: 1.5;
      display: none;
    }
    .notes-drawer.open { display: block; }

    .overview-modal {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(5, 7, 13, 0.92);
      padding: 32px;
      overflow-y: auto;
      display: none;
    }
    .overview-modal.open { display: block; }
    .overview-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px;
      max-width: 1200px;
      margin: 24px auto;
    }
    .overview-item {
      background: var(--surface);
      color: var(--text);
      border: 2px solid color-mix(in srgb, var(--muted) 25%, transparent);
      border-radius: 10px;
      padding: 16px;
      cursor: pointer;
      text-align: left;
    }
    .overview-item.current { border-color: var(--primary); }

    ${motionCss}

    @media print {
      @page {
        size: ${deck.aspectRatio === '4:3' ? '10in 7.5in' : '13.333in 7.5in'};
        margin: 0;
      }
      html, body {
        width: 100%;
        height: auto !important;
        overflow: visible !important;
        background: var(--bg) !important;
      }
      .hud-bar, .hud-progress, .notes-drawer, .overview-modal {
        display: none !important;
      }
      .deck-viewport, .deck-stage {
        display: block !important;
        width: 100% !important;
        height: auto !important;
        overflow: visible !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        perspective: none !important;
      }
      .slide {
        position: relative !important;
        inset: auto !important;
        opacity: 1 !important;
        visibility: visible !important;
        transform: none !important;
        width: 100% !important;
        height: calc(100vh - 1px) !important;
        overflow: hidden !important;
        page-break-after: always;
        break-after: page;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .slide:last-child {
        page-break-after: auto;
        break-after: auto;
      }
      .anim-item {
        opacity: 1 !important;
        animation: none !important;
        transform: none !important;
        translate: none !important;
      }
      .story-img,
      .cinema-light-drift {
        animation: none !important;
        transform: scale(1.02) !important;
      }
      .vz-step-bar {
        display: none !important;
      }${
        has3dDiagram
          ? `
      .vz-3d-toolbar,
      .vz-3d-canvas {
        display: none !important;
      }
      .vz-3d-fallback {
        display: flex !important;
        position: relative !important;
      }`
          : ''
      }
      .vz-diagram[data-has-focus="true"] .vz-part:not(.vz-focused) {
        opacity: 1 !important;
        filter: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="hud-progress" id="hudProgress"></div>
  <main class="deck-viewport" id="deckViewport" data-motion-preset="${escapeHtml(deckMotion.id)}" data-parallax-style="${escapeHtml(deckMotion.parallax.style)}">
    <div class="deck-stage" id="deckStage">
      ${slidesMarkup}
    </div>
  </main>

  <aside class="notes-drawer" id="notesDrawer" aria-live="polite"></aside>

  <nav class="hud-bar" aria-label="Presentation controls">
    <button type="button" id="btnPrev" title="Previous (Left Arrow)">&larr;</button>
    <span class="hud-badge" id="hudCounter">1 / ${deck.slides.length}</span>
    <button type="button" id="btnNext" title="Next (Right Arrow / Space)">&rarr;</button>
    <button type="button" id="btnNotes" title="Speaker Notes (N)">Notes</button>
    <button type="button" id="btnOverview" title="Overview Grid (O)">Grid</button>
    <button type="button" id="btnFs" title="Fullscreen (F)">Full</button>
    <span class="hud-badge">${escapeHtml(deckMotion.name)}</span>
  </nav>

  <div class="overview-modal" id="overviewModal" role="dialog" aria-label="Slide overview">
    <div style="display:flex;justify-content:space-between;align-items:center;max-width:1200px;margin:0 auto;color:#fff;">
      <h3>${escapeHtml(deck.title)} &mdash; Overview</h3>
      <button type="button" id="btnCloseOverview" style="padding:8px 16px;border-radius:8px;border:0;cursor:pointer;">Close (Esc)</button>
    </div>
    <div class="overview-grid" id="overviewGrid"></div>
  </div>

  <script>
    (function () {
      const slides = Array.from(document.querySelectorAll('.slide'));
      const stage = document.getElementById('deckStage');
      const progress = document.getElementById('hudProgress');
      const counter = document.getElementById('hudCounter');
      const notesDrawer = document.getElementById('notesDrawer');
      const overviewModal = document.getElementById('overviewModal');
      const overviewGrid = document.getElementById('overviewGrid');
      const defaultParallaxIntensity = ${deckMotion.parallax.enabled ? deckMotion.parallax.intensity : 0};
      const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let activeParallaxIntensity = defaultParallaxIntensity;
      let current = 0;
      let targetX = 0, targetY = 0, curX = 0, curY = 0;

      const VZ_ACCENTS_LIGHT = {
        orange: '#e05a1e',
        cobalt: '#2563eb',
        forest: '#15803d',
        teal: '#15803d',
        amber: '#b45309',
        gold: '#b45309',
        crimson: '#dc2626',
        ember: '#dc2626'
      };
      const VZ_ACCENTS_DARK = {
        orange: '#f2733b',
        cobalt: '#60a5fa',
        forest: '#22c55e',
        teal: '#22c55e',
        amber: '#eab308',
        gold: '#eab308',
        crimson: '#f87171',
        ember: '#f87171'
      };

      function getDiagramEl(slideEl) {
        return slideEl ? slideEl.querySelector('.vz-diagram[data-steps]') : null;
      }

      function applyDiagramStep(diagEl, stepIndex) {
        if (!diagEl) return;
        let steps = [];
        try { steps = JSON.parse(diagEl.getAttribute('data-steps') || '[]'); } catch (e) { steps = []; }
        const clamped = Math.max(-1, Math.min(steps.length - 1, stepIndex));
        diagEl.setAttribute('data-active-step', String(clamped));

        const pills = Array.from(diagEl.querySelectorAll('.vz-step-pill'));
        pills.forEach((pill) => {
          const idx = Number(pill.getAttribute('data-step-index'));
          const isCur = idx === clamped;
          pill.classList.toggle('is-current', isCur);
          pill.setAttribute('aria-selected', isCur ? 'true' : 'false');
        });

        const step = clamped >= 0 ? steps[clamped] : null;
        const captionEl = diagEl.querySelector('.vz-step-caption');
        if (captionEl) {
          captionEl.textContent = (step && step.caption) ? step.caption : (captionEl.getAttribute('data-default-caption') || '');
        }

        const focusIds = step && Array.isArray(step.focusIds) ? step.focusIds : [];
        const hasFocus = focusIds.length > 0;
        diagEl.setAttribute('data-has-focus', hasFocus ? 'true' : 'false');
        const isDarkDiag = diagEl.getAttribute('data-diagram-theme') === 'dark';
        const accentPalette = isDarkDiag ? VZ_ACCENTS_DARK : VZ_ACCENTS_LIGHT;
        const accentHex = accentPalette[(step && step.accent) || 'orange'] || accentPalette.orange;
        diagEl.style.setProperty('--vz-focus-accent', accentHex);

        const parts = Array.from(diagEl.querySelectorAll('.vz-part[data-vz-id]'));
        parts.forEach((el) => {
          const id = el.getAttribute('data-vz-id');
          const parentId = el.getAttribute('data-vz-parent');
          const isDirect = hasFocus && focusIds.indexOf(id) !== -1;
          const isParentLit = hasFocus && Boolean(parentId) && focusIds.indexOf(parentId) !== -1;
          el.classList.toggle('vz-focused', isDirect || isParentLit);
        });${
          has3dDiagram
            ? `
        const stageId = diagEl.getAttribute('data-stage-id');
        if (stageId && window.__bsDiagram3d && window.__bsDiagram3d[stageId]) {
          window.__bsDiagram3d[stageId].applyStep(step);
        }`
            : ''
        }
      }

      function stepForward() {
        const diagEl = getDiagramEl(slides[current]);
        if (diagEl) {
          let steps = [];
          try { steps = JSON.parse(diagEl.getAttribute('data-steps') || '[]'); } catch (e) { steps = []; }
          const curStep = Number(diagEl.getAttribute('data-active-step'));
          if (curStep < steps.length - 1) {
            applyDiagramStep(diagEl, curStep + 1);
            return;
          }
        }
        updateSlides(current + 1);
      }

      function stepBackward() {
        const diagEl = getDiagramEl(slides[current]);
        if (diagEl) {
          const curStep = Number(diagEl.getAttribute('data-active-step'));
          if (curStep > -1) {
            applyDiagramStep(diagEl, curStep - 1);
            return;
          }
        }
        updateSlides(current - 1);
      }

      document.querySelectorAll('.vz-diagram[data-steps]').forEach((diagEl) => {
        diagEl.querySelectorAll('.vz-step-pill').forEach((pill) => {
          pill.addEventListener('click', (e) => {
            e.stopPropagation();
            applyDiagramStep(diagEl, Number(pill.getAttribute('data-step-index')));
          });
        });
      });

      function updateSlides(nextIdx) {
        current = Math.max(0, Math.min(slides.length - 1, nextIdx));
        slides.forEach((slide, i) => {
          slide.classList.remove('is-active', 'is-prev', 'is-next');
          if (i === current) slide.classList.add('is-active');
          else if (i < current) slide.classList.add('is-prev');
          else slide.classList.add('is-next');
        });
        const pct = slides.length > 1 ? ((current + 1) / slides.length) * 100 : 100;
        progress.style.width = pct + '%';
        counter.textContent = (current + 1) + ' / ' + slides.length;
        const notes = slides[current].getAttribute('data-notes') || 'No speaker notes for this slide.';
        notesDrawer.textContent = 'Notes: ' + notes;
        const rawSlideParallax = slides[current].getAttribute('data-parallax-intensity');
        activeParallaxIntensity = rawSlideParallax !== null ? Number(rawSlideParallax) || 0 : defaultParallaxIntensity;
        targetX = 0; targetY = 0; curX = 0; curY = 0;
        stage.style.setProperty('--px', '0px');
        stage.style.setProperty('--py', '0px');
        const activeDiag = getDiagramEl(slides[current]);
        if (activeDiag) {
          applyDiagramStep(activeDiag, Number(activeDiag.getAttribute('data-active-step') || -1));
        }${
          has3dDiagram
            ? ` else {
          const stage3d = slides[current].querySelector('.vz-3d-stage');
          const sid = stage3d && stage3d.getAttribute('data-stage-id');
          if (sid && window.__bsDiagram3d && window.__bsDiagram3d[sid]) {
            window.__bsDiagram3d[sid].renderNow();
          }
        }`
            : ''
        }
      }

      function buildOverview() {
        overviewGrid.textContent = '';
        slides.forEach((slide, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'overview-item' + (i === current ? ' current' : '');
          const heading = slide.querySelector('h1, h2');
          const numDiv = document.createElement('div');
          numDiv.style.cssText = 'font-size:12px;opacity:0.7;margin-bottom:6px;';
          numDiv.textContent = 'Slide ' + (i + 1);
          const titleDiv = document.createElement('div');
          titleDiv.style.fontWeight = '700';
          titleDiv.textContent = heading ? (heading.textContent || 'Slide ' + (i + 1)) : 'Slide ' + (i + 1);
          btn.appendChild(numDiv);
          btn.appendChild(titleDiv);
          btn.addEventListener('click', () => {
            updateSlides(i);
            overviewModal.classList.remove('open');
          });
          overviewGrid.appendChild(btn);
        });
      }

      document.getElementById('btnPrev').addEventListener('click', () => stepBackward());
      document.getElementById('btnNext').addEventListener('click', () => stepForward());
      document.getElementById('btnNotes').addEventListener('click', () => notesDrawer.classList.toggle('open'));
      document.getElementById('btnOverview').addEventListener('click', () => {
        buildOverview();
        overviewModal.classList.toggle('open');
      });
      document.getElementById('btnCloseOverview').addEventListener('click', () => overviewModal.classList.remove('open'));
      document.getElementById('btnFs').addEventListener('click', () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
        else document.exitFullscreen?.();
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { overviewModal.classList.remove('open'); return; }
        if (overviewModal.classList.contains('open')) return;
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); stepForward(); }
        else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); stepBackward(); }
        else if (e.key === 'Home') updateSlides(0);
        else if (e.key === 'End') updateSlides(slides.length - 1);
        else if (e.key === 'n' || e.key === 'N') notesDrawer.classList.toggle('open');
        else if (e.key === 'o' || e.key === 'O') { buildOverview(); overviewModal.classList.toggle('open'); }
        else if (e.key === 'f' || e.key === 'F') {
          if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
          else document.exitFullscreen?.();
        }
      });

      // Touch swipe navigation (yields to 3D orbit canvas interactions)
      let touchStartX = 0;
      let touchIn3d = false;
      stage.addEventListener('touchstart', (e) => {
        touchIn3d = Boolean(e.target && e.target.closest && e.target.closest('.vz-3d-stage'));
        touchStartX = e.touches[0].clientX;
      }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (touchIn3d) { touchIn3d = false; return; }
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (Math.abs(dx) > 45) updateSlides(dx < 0 ? current + 1 : current - 1);
      }, { passive: true });

      // Multi-layer pointer parallax (respects per-slide parallax settings)
      if (!prefersReducedMotion) {
        window.addEventListener('pointermove', (e) => {
          if (activeParallaxIntensity <= 0) {
            targetX = 0;
            targetY = 0;
            return;
          }
          const maxShift = 28 * activeParallaxIntensity;
          const nx = (e.clientX / window.innerWidth) - 0.5;
          const ny = (e.clientY / window.innerHeight) - 0.5;
          targetX = -nx * maxShift;
          targetY = -ny * maxShift;
        }, { passive: true });

        function tick() {
          if (activeParallaxIntensity <= 0) {
            if (curX !== 0 || curY !== 0) {
              curX = 0; curY = 0;
              stage.style.setProperty('--px', '0px');
              stage.style.setProperty('--py', '0px');
            }
          } else {
            curX += (targetX - curX) * 0.1;
            curY += (targetY - curY) * 0.1;
            stage.style.setProperty('--px', curX.toFixed(2) + 'px');
            stage.style.setProperty('--py', curY.toFixed(2) + 'px');
          }
          requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }

      updateSlides(0);
    })();
  </script>
  ${has3dDiagram ? `<script>\n${buildWebgl3dRuntimeScript()}\n  </script>` : ''}
</body>
</html>`;
}
