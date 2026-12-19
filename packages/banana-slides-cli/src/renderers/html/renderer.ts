import {
  resolveDeckTheme,
  resolveDefaultBulletStyle,
  resolveSlideImage,
  type RenderedTheme,
} from '../../core/index.js';
import { resolveMotion, resolveSlideMotion } from '../../motion/resolver.js';
import type { DeckSpec, PresentationMode } from '../../types/deck.js';
import { DeckSpecSchema } from '../../types/deck.js';
import { buildWebgl3dRuntimeScript, deckUses3dDiagram } from '../diagrams/index.js';
import { escapeHtml } from './chart-svg.js';
import { buildEditorialRuntimeScript } from './editorial-runtime.js';
import { buildEditorialComponentsCss, buildEditorialShellCss } from './editorial-styles.js';
import { registerContentLayouts } from './layouts/content.js';
import { registerDataLayouts } from './layouts/data.js';
import {
  registerEditorialLayouts,
  renderSlideViewsBody,
  resolvePortalStyles,
} from './layouts/editorial.js';
import { registerNarrativeLayouts, renderStoryMediaLayer } from './layouts/narrative.js';
import { HtmlLayoutRegistry } from './layouts/registry.js';
import { buildMotionCss, sanitizeCssValue } from './motion-css.js';
import { buildHtmlRuntimeScript } from './runtime-script.js';
import { buildDeckCss } from './styles.js';

export { resolveDeckTheme, type RenderedTheme };

export interface RenderHtmlOptions {
  /** Override deck-wide motion preset or natural-language motion prompt. */
  motionOverride?: string;
  /** Override presentation mode ('slides' | 'editorial'). */
  modeOverride?: PresentationMode;
  /** Optional base directory used to resolve and inline relative local image paths as data URIs. */
  baseDir?: string;
}

const EDITORIAL_LAYOUTS = new Set([
  'glyph-hero',
  'chapter-grid',
  'flow-stream',
  'leaderboard',
  'timeline-scrubber',
  'scrollytelling',
]);

const layoutRegistry = new HtmlLayoutRegistry();
registerNarrativeLayouts(layoutRegistry);
registerContentLayouts(layoutRegistry);
registerDataLayouts(layoutRegistry);
registerEditorialLayouts(layoutRegistry);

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
  const presentationMode = options.modeOverride ?? deck.presentationMode ?? 'slides';
  const isEditorialMode = presentationMode === 'editorial';
  const usesEditorialPrimitives =
    isEditorialMode ||
    deck.slides.some(
      (s) =>
        EDITORIAL_LAYOUTS.has(s.layout) ||
        Boolean(s.portal) ||
        Boolean(s.views?.length) ||
        Boolean(s.methodology),
    );
  const deckMotion = resolveMotion(options.motionOverride ?? deck.motion);
  const theme = resolveDeckTheme(deck, deckMotion);
  const motionCss = isEditorialMode ? '' : buildMotionCss(deckMotion);
  const has3dDiagram = deckUses3dDiagram(deck);
  const hasMorphIds = !isEditorialMode && deckHasMorphIds(deck);
  const defaultBulletStyle = deck.bulletStyle ?? resolveDefaultBulletStyle(deckMotion);
  const isVi = deck.language === 'vi';

  const renderedSections = deck.slides.map((slide, index) => {
    const slideMotion = resolveSlideMotion(deckMotion, slide.motion);
    const bulletStyle = slide.bulletStyle ?? defaultBulletStyle;
    const resolvedImage = resolveSlideImage(slide.image, options.baseDir, `Slide ${index + 1}`);
    const portal = slide.portal ? resolvePortalStyles(slide.portal) : null;
    const slideTheme: RenderedTheme = portal
      ? {
          ...theme,
          background: portal.bg,
          surface: portal.bg,
          primary: portal.accent,
          accent: portal.accent,
          text: portal.text,
          muted: portal.muted,
          isDark: true,
        }
      : theme;
    let idx = 1;
    const nextStagger = () => `--stagger-index:${idx++};`;

    const ctx = {
      slide,
      slideIndex: index,
      totalSlides: deck.slides.length,
      theme: slideTheme,
      language: deck.language,
      baseDir: options.baseDir,
      bulletStyle,
      resolvedImage,
      nextStagger,
    };

    const body =
      slide.views && slide.views.length > 0
        ? renderSlideViewsBody(ctx)
        : layoutRegistry.render(slide.layout, ctx);
    const { markup: mediaLayer, hasBackdrop } = renderStoryMediaLayer(ctx);
    const sourceText = slide.source
      ? ` \u2022 ${isVi ? 'Ngu\u1ed3n' : 'Source'}: ${slide.source}`
      : '';
    const portalStyleVars = portal
      ? `--portal-bg:${escapeHtml(portal.bg)};--portal-bg-css:${escapeHtml(portal.backgroundCss)};--portal-text:${escapeHtml(portal.text)};--portal-muted:${escapeHtml(portal.muted)};--portal-accent:${escapeHtml(portal.accent)};--portal-rule:${escapeHtml(portal.rule)};--portal-surface:${escapeHtml(portal.surface)};`
      : '';
    const portalClasses = portal
      ? `portal-motif-${escapeHtml(portal.motif)}${portal.horizonBlend ? ' portal-horizon-blend' : ''}`
      : '';
    const portalAttrs = portal ? ` data-portal="${escapeHtml(portal.preset)}"` : '';

    return {
      slide,
      index,
      slideMotion,
      body,
      mediaLayer,
      hasBackdrop,
      sourceText,
      portalStyleVars,
      portalClasses,
      portalAttrs,
    };
  });

  const expandModalHtml = usesEditorialPrimitives
    ? `<div class="ed-expand-modal" id="edExpandModal" role="dialog" aria-modal="true" aria-label="${escapeHtml(isVi ? 'Xem phóng to' : 'Expanded view')}">
    <div class="ed-expand-dialog" id="edExpandDialog">
      <div class="ed-expand-top">
        <h3 id="edExpandTitle"></h3>
        <button type="button" class="ed-expand-close" id="edExpandClose">${escapeHtml(isVi ? 'Đóng (Esc)' : 'Close (Esc)')}</button>
      </div>
      <div id="edExpandBody"></div>
    </div>
  </div>`
    : '';

  if (isEditorialMode) {
    const edMeta = deck.editorial;
    const defaultColorMode = edMeta?.defaultColorMode ?? (theme.isDark ? 'dark' : 'light');
    const brandName = edMeta?.brand ?? deck.title;
    const badgeName = edMeta?.badge ?? deck.subtitle ?? '';
    const allowToggle = edMeta?.allowColorToggle !== false;
    const cssBlock = `${buildDeckCss({ deck, theme, motionCss: '', has3dDiagram })}\n${buildEditorialComponentsCss()}\n${buildEditorialShellCss(theme)}`;
    const editorialScript = buildEditorialRuntimeScript({
      isEditorialMode: true,
      language: deck.language,
      defaultColorMode,
    });

    // Build branch-tree chapter groups preserving first-seen chapter order
    const chapterMap = new Map<string, Array<{ index: number; title: string; idAttr: string }>>();
    const fallbackChapter = isVi ? 'Tổng quan' : 'Overview';
    renderedSections.forEach(({ slide, index }) => {
      const chap = slide.chapter?.trim() || fallbackChapter;
      if (!chapterMap.has(chap)) chapterMap.set(chap, []);
      chapterMap.get(chap)!.push({
        index,
        title: slide.title,
        idAttr: slide.id ?? `section-${index + 1}`,
      });
    });

    const drawerGroupsHtml = Array.from(chapterMap.entries())
      .map(
        ([chap, items]) => `<div class="ed-drawer-group">
          <div class="ed-drawer-chap">${escapeHtml(chap)}</div>
          <div class="ed-drawer-branch">
            ${items
              .map(
                (it) =>
                  `<button type="button" class="ed-drawer-item" data-slide-idx="${it.index}" data-jump-target="${escapeHtml(String(it.index + 1))}">${escapeHtml(it.title)}</button>`,
              )
              .join('')}
          </div>
        </div>`,
      )
      .join('');

    const sectionsHtml = renderedSections
      .map(({ slide, index, body, mediaLayer, sourceText, portalStyleVars, portalClasses, portalAttrs }) => {
        const idAttr = escapeHtml(slide.id ?? `section-${index + 1}`);
        const styleAttr = portalStyleVars ? ` style="${portalStyleVars}"` : '';
        return `<section class="ed-section${portalClasses ? ` ${portalClasses}` : ''}" id="${idAttr}" data-index="${index}" data-slide-id="${idAttr}" data-layout="${escapeHtml(slide.layout)}"${portalAttrs}${styleAttr} aria-label="${escapeHtml(slide.title)}">
          ${mediaLayer}
          <div class="ed-section-inner">
            ${body}
            <div class="ed-section-meta">
              <span>${escapeHtml(slide.chapter ?? deck.title)}${escapeHtml(sourceText)}</span>
              <span>${String(index + 1).padStart(2, '0')} / ${String(deck.slides.length).padStart(2, '0')}</span>
            </div>
          </div>
        </section>`;
      })
      .join('\n');

    return `<!DOCTYPE html>
<html lang="${escapeHtml(deck.language)}" data-mode="${escapeHtml(defaultColorMode)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(deck.title)}</title>
  <meta name="generator" content="banana-slides-cli" />
  <style>
${cssBlock}
  </style>
  <script>try{var _m=localStorage.getItem('bs-editorial-mode');if(_m==='light'||_m==='dark')document.documentElement.setAttribute('data-mode',_m);}catch(e){}</script>
</head>
<body class="ed-body">
  <header class="ed-header" id="edHeader">
    <div class="ed-header-left">
      <button type="button" class="ed-pill-btn" id="btnContents" aria-label="${escapeHtml(isVi ? 'Mục lục' : 'Contents')}">&#9776; ${escapeHtml(isVi ? 'Mục lục' : 'Contents')}</button>
    </div>
    <div class="ed-brand">
      <span class="ed-brand-mark" aria-hidden="true"></span>
      <span>${escapeHtml(brandName)}</span>
      ${badgeName ? `<span style="opacity:0.65;font-weight:500;">${escapeHtml(badgeName)}</span>` : ''}
    </div>
    <div class="ed-header-right">
      ${
        allowToggle
          ? `<button type="button" class="ed-pill-btn" id="btnThemeMode" aria-pressed="${defaultColorMode === 'dark' ? 'true' : 'false'}" data-light-label="${escapeHtml(isVi ? 'Sáng' : 'Light')}" data-dark-label="${escapeHtml(isVi ? 'Tối' : 'Dark')}">${escapeHtml(defaultColorMode === 'dark' ? (isVi ? 'Tối' : 'Dark') : (isVi ? 'Sáng' : 'Light'))}</button>`
          : ''
      }
    </div>
  </header>

  <div class="ed-drawer-backdrop" id="contentsBackdrop"></div>
  <aside class="ed-drawer" id="contentsDrawer" role="dialog" aria-modal="true" aria-hidden="true" aria-label="${escapeHtml(isVi ? 'Mục lục bài trình bày' : 'Presentation contents')}">
    <div class="ed-drawer-head">
      <strong>${escapeHtml(deck.title)}</strong>
      <button type="button" class="ed-pill-btn" id="btnCloseContents" aria-label="${escapeHtml(isVi ? 'Đóng mục lục' : 'Close contents')}">&times;</button>
    </div>
    <div class="ed-drawer-kicker">${escapeHtml(isVi ? 'MỤC LỤC' : 'CONTENTS')}</div>
    ${drawerGroupsHtml}
  </aside>

  <main class="ed-main" id="edMain">
    ${sectionsHtml}
  </main>

  <button type="button" class="ed-back-top" id="btnBackTop" aria-label="${escapeHtml(isVi ? 'Lên đầu trang' : 'Back to top')}">
    <svg class="ed-ring" viewBox="0 0 46 46" aria-hidden="true">
      <circle class="ed-ring-track" cx="23" cy="23" r="19"/>
      <circle class="ed-ring-prog" id="edRingProg" cx="23" cy="23" r="19"/>
    </svg>
    <span>&uarr;</span>
  </button>

  ${expandModalHtml}

  <script>
${editorialScript}
  </script>
  ${has3dDiagram ? `<script>\n${buildWebgl3dRuntimeScript()}\n  </script>` : ''}
</body>
</html>`;
  }

  const slidesMarkup = renderedSections
    .map(({ slide, index, slideMotion, body, mediaLayer, hasBackdrop, sourceText, portalStyleVars, portalClasses, portalAttrs }) => {
      const activeClass = index === 0 ? 'is-active' : 'is-next';
      const backdropClass = hasBackdrop && slide.layout !== 'story' ? ' has-dark-backdrop' : '';
      const notesAttr = slide.notes ? escapeHtml(slide.notes) : '';
      const motionVars = slide.motion
        ? `--transition-ms:${slideMotion.transitionDurationMs}ms;--element-ms:${slideMotion.elementDurationMs}ms;--stagger-ms:${slideMotion.staggerMs}ms;--ease-motion:${escapeHtml(sanitizeCssValue(slideMotion.easing, 'cubic-bezier(0.22, 1, 0.36, 1)'))};`
        : '';
      const combinedStyle = `${motionVars}${portalStyleVars}`;
      const slideStyleAttr = combinedStyle ? ` style="${combinedStyle}"` : '';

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
        !portalAttrs &&
        slideMotion.visualAtmosphere.showOrbs !== false &&
        slideParallaxIntensity > 0;
      const orbMarkup = showOrbs
        ? '<div class="parallax-orb orb-a parallax-mid" aria-hidden="true"></div>\n        <div class="parallax-orb orb-b parallax-accent" aria-hidden="true"></div>'
        : '';

      const storyBackdropAttr =
        slide.layout === 'story' ? ` data-has-story-backdrop="${hasBackdrop ? 'true' : 'false'}"` : '';

      return `<section
        class="slide ${activeClass}${backdropClass}${portalClasses ? ` ${portalClasses}` : ''}"${slideStyleAttr}
        data-index="${index}"
        data-layout="${escapeHtml(slide.layout)}"${storyBackdropAttr}${portalAttrs}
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

  const cssBlock = usesEditorialPrimitives
    ? `${buildDeckCss({ deck, theme, motionCss, has3dDiagram })}\n${buildEditorialComponentsCss()}`
    : buildDeckCss({ deck, theme, motionCss, has3dDiagram });
  const runtimeScript = buildHtmlRuntimeScript({
    language: deck.language,
    defaultParallaxIntensity: deckMotion.parallax.enabled ? deckMotion.parallax.intensity : 0,
    has3dDiagram,
    hasMorphIds,
  });
  const editorialComponentScript = usesEditorialPrimitives
    ? `<script>\n${buildEditorialRuntimeScript({ isEditorialMode: false, language: deck.language, defaultColorMode: theme.isDark ? 'dark' : 'light' })}\n  </script>`
    : '';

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
  <div class="sr-only" id="slideLive" role="status" aria-live="polite" aria-atomic="true"></div>

  <nav class="hud-bar" aria-label="${escapeHtml(hudLabels.navAria)}">
    <button type="button" id="btnPrev" aria-label="${escapeHtml(hudLabels.prevTitle)}" title="${escapeHtml(hudLabels.prevTitle)}">&larr;</button>
    <span class="hud-badge" id="hudCounter">1 / ${deck.slides.length}</span>
    <button type="button" id="btnNext" aria-label="${escapeHtml(hudLabels.nextTitle)}" title="${escapeHtml(hudLabels.nextTitle)}">&rarr;</button>
    <button type="button" id="btnNotes" title="${escapeHtml(hudLabels.notesTitle)}">${escapeHtml(hudLabels.notesBtn)}</button>
    <button type="button" id="btnOverview" title="${escapeHtml(hudLabels.overviewTitle)}">${escapeHtml(hudLabels.overviewBtn)}</button>
    <button type="button" id="btnFs" title="${escapeHtml(hudLabels.fsTitle)}">${escapeHtml(hudLabels.fsBtn)}</button>
    <span class="hud-badge">${escapeHtml(hudLabels.motionBadge)}</span>
  </nav>

  <div class="overview-modal" id="overviewModal" role="dialog" aria-modal="true" aria-label="${escapeHtml(hudLabels.modalAria)}">
    <div style="display:flex;justify-content:space-between;align-items:center;max-width:1200px;margin:0 auto;color:#fff;">
      <h3>${escapeHtml(deck.title)} &mdash; ${escapeHtml(hudLabels.modalHeading)}</h3>
      <button type="button" id="btnCloseOverview" style="padding:8px 16px;border-radius:8px;border:1px solid rgba(255,255,255,0.28);background:rgba(255,255,255,0.16);color:#f8fafc;cursor:pointer;font-weight:600;">${escapeHtml(hudLabels.closeBtn)}</button>
    </div>
    <div class="overview-grid" id="overviewGrid"></div>
  </div>

  ${expandModalHtml}

  <script>
${runtimeScript}
  </script>
  ${editorialComponentScript}
  ${has3dDiagram ? `<script>\n${buildWebgl3dRuntimeScript()}\n  </script>` : ''}
</body>
</html>`;
}
