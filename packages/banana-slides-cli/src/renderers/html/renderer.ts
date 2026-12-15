import {
  resolveDeckTheme,
  resolveDefaultBulletStyle,
  resolveSlideImage,
  type RenderedTheme,
} from '../../core/index.js';
import { resolveMotion, resolveSlideMotion } from '../../motion/resolver.js';
import type { DeckSpec } from '../../types/deck.js';
import { DeckSpecSchema } from '../../types/deck.js';
import { buildWebgl3dRuntimeScript, deckUses3dDiagram } from '../diagrams/index.js';
import { escapeHtml } from './chart-svg.js';
import { registerContentLayouts } from './layouts/content.js';
import { registerDataLayouts } from './layouts/data.js';
import { registerNarrativeLayouts, renderStoryMediaLayer } from './layouts/narrative.js';
import { HtmlLayoutRegistry } from './layouts/registry.js';
import { buildMotionCss, sanitizeCssValue } from './motion-css.js';
import { buildHtmlRuntimeScript } from './runtime-script.js';
import { buildDeckCss } from './styles.js';

export { resolveDeckTheme, type RenderedTheme };

export interface RenderHtmlOptions {
  /** Override deck-wide motion preset or natural-language motion prompt. */
  motionOverride?: string;
  /** Optional base directory used to resolve and inline relative local image paths as data URIs. */
  baseDir?: string;
}

const layoutRegistry = new HtmlLayoutRegistry();
registerNarrativeLayouts(layoutRegistry);
registerContentLayouts(layoutRegistry);
registerDataLayouts(layoutRegistry);

function deckHasMorphIds(deck: DeckSpec): boolean {
  return deck.slides.some(
    (s) =>
      Boolean(s.morphId) ||
      Boolean(s.image?.morphId) ||
      Boolean(s.heroMetric?.morphId) ||
      Boolean(s.metrics?.some((m) => m.morphId)) ||
      Boolean(s.cards?.some((c) => c.morphId)),
  );
}

/**
 * Renders a validated DeckSpec into a single self-contained HTML5 presentation file
 * with GPU-composite scene transitions, element animations, spring pointer parallax,
 * optional zero-dep FLIP shared-element morphing, interactive SVG/3D diagrams, and
 * Whisper-Quiet localized controls.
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
  const hasMorphIds = deckHasMorphIds(deck);
  const defaultBulletStyle = deck.bulletStyle ?? resolveDefaultBulletStyle(deckMotion);
  const isVi = deck.language === 'vi';

  const slidesMarkup = deck.slides
    .map((slide, index) => {
      const slideMotion = resolveSlideMotion(deckMotion, slide.motion);
      const bulletStyle = slide.bulletStyle ?? defaultBulletStyle;
      const resolvedImage = resolveSlideImage(slide.image, options.baseDir, `Slide ${index + 1}`);
      let idx = 1;
      const nextStagger = () => `--stagger-index:${idx++};`;

      const ctx = {
        slide,
        slideIndex: index,
        totalSlides: deck.slides.length,
        theme,
        language: deck.language,
        baseDir: options.baseDir,
        bulletStyle,
        resolvedImage,
        nextStagger,
      };

      const body = layoutRegistry.render(slide.layout, ctx);
      const { markup: mediaLayer, hasBackdrop } = renderStoryMediaLayer(ctx);
      const activeClass = index === 0 ? 'is-active' : 'is-next';
      const backdropClass = hasBackdrop && slide.layout !== 'story' ? ' has-dark-backdrop' : '';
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
        !hasBackdrop &&
        slideMotion.visualAtmosphere.showOrbs !== false &&
        slideParallaxIntensity > 0;
      const orbMarkup = showOrbs
        ? '<div class="parallax-orb orb-a parallax-mid" aria-hidden="true"></div>\n        <div class="parallax-orb orb-b parallax-accent" aria-hidden="true"></div>'
        : '';
      const sourceText = slide.source
        ? ` \u2022 ${isVi ? 'Ngu\u1ed3n' : 'Source'}: ${slide.source}`
        : '';

      const storyBackdropAttr =
        slide.layout === 'story' ? ` data-has-story-backdrop="${hasBackdrop ? 'true' : 'false'}"` : '';

      return `<section
        class="slide ${activeClass}${backdropClass}"${slideMotionStyle}
        data-index="${index}"
        data-layout="${escapeHtml(slide.layout)}"${storyBackdropAttr}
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

  const cssBlock = buildDeckCss({ deck, theme, motionCss, has3dDiagram });
  const runtimeScript = buildHtmlRuntimeScript({
    language: deck.language,
    defaultParallaxIntensity: deckMotion.parallax.enabled ? deckMotion.parallax.intensity : 0,
    has3dDiagram,
    hasMorphIds,
  });

  const hudLabels = isVi
    ? {
        navAria: 'Điều khiển trình chiếu',
        prevTitle: 'Slide trước (Mũi tên trái)',
        nextTitle: 'Slide tiếp theo (Mũi tên phải / Space)',
        notesTitle: 'Ghi chú thuyết trình (N)',
        notesBtn: 'Ghi chú',
        overviewTitle: 'Lưới tổng quan (O)',
        overviewBtn: 'Lưới',
        fsTitle: 'Toàn màn hình (F)',
        fsBtn: 'Toàn màn',
        modalAria: 'Tổng quan các slide',
        modalHeading: 'Tổng quan',
        closeBtn: 'Đóng (Esc)',
        motionBadge: deckMotion.nameVi,
      }
    : {
        navAria: 'Presentation controls',
        prevTitle: 'Previous (Left Arrow)',
        nextTitle: 'Next (Right Arrow / Space)',
        notesTitle: 'Speaker Notes (N)',
        notesBtn: 'Notes',
        overviewTitle: 'Overview Grid (O)',
        overviewBtn: 'Grid',
        fsTitle: 'Fullscreen (F)',
        fsBtn: 'Full',
        modalAria: 'Slide overview',
        modalHeading: 'Overview',
        closeBtn: 'Close (Esc)',
        motionBadge: deckMotion.name,
      };

  return `<!DOCTYPE html>
<html lang="${escapeHtml(deck.language)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(deck.title)}</title>
  <meta name="generator" content="banana-slides-cli" />
  <style>
${cssBlock}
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

  <nav class="hud-bar" aria-label="${escapeHtml(hudLabels.navAria)}">
    <button type="button" id="btnPrev" title="${escapeHtml(hudLabels.prevTitle)}">&larr;</button>
    <span class="hud-badge" id="hudCounter">1 / ${deck.slides.length}</span>
    <button type="button" id="btnNext" title="${escapeHtml(hudLabels.nextTitle)}">&rarr;</button>
    <button type="button" id="btnNotes" title="${escapeHtml(hudLabels.notesTitle)}">${escapeHtml(hudLabels.notesBtn)}</button>
    <button type="button" id="btnOverview" title="${escapeHtml(hudLabels.overviewTitle)}">${escapeHtml(hudLabels.overviewBtn)}</button>
    <button type="button" id="btnFs" title="${escapeHtml(hudLabels.fsTitle)}">${escapeHtml(hudLabels.fsBtn)}</button>
    <span class="hud-badge">${escapeHtml(hudLabels.motionBadge)}</span>
  </nav>

  <div class="overview-modal" id="overviewModal" role="dialog" aria-label="${escapeHtml(hudLabels.modalAria)}">
    <div style="display:flex;justify-content:space-between;align-items:center;max-width:1200px;margin:0 auto;color:#fff;">
      <h3>${escapeHtml(deck.title)} &mdash; ${escapeHtml(hudLabels.modalHeading)}</h3>
      <button type="button" id="btnCloseOverview" style="padding:8px 16px;border-radius:8px;border:0;cursor:pointer;">${escapeHtml(hudLabels.closeBtn)}</button>
    </div>
    <div class="overview-grid" id="overviewGrid"></div>
  </div>

  <script>
${runtimeScript}
  </script>
  ${has3dDiagram ? `<script>\n${buildWebgl3dRuntimeScript()}\n  </script>` : ''}
</body>
</html>`;
}
