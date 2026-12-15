import { relativeLuminance } from '../../core/color.js';
import { routeVisualTopic } from '../../knowledge/visual-router.js';
import type { DeckSpec, DiagramSpec, SlideSpec } from '../../types/deck.js';
import { escapeHtml } from '../html/chart-svg.js';
import {
  resolveAccentHex,
  STUDIO_BACKDROPS,
  type StudioThemeMode,
} from './color-lock.js';
import { renderIsometricDiagramSvg } from './isometric.js';
import { renderTactileDiagramSvg } from './tactile.js';
import { buildWebgl3dRuntimeScript, render3dFallbackSvg } from './webgl3d-runtime.js';

export * from './color-lock.js';
export * from './oklab.js';
export * from './tactile.js';
export * from './isometric.js';
export * from './webgl3d-runtime.js';

export type ResolvedDiagramMode = 'tactile' | 'isometric' | '3d';

export function resolveDiagramMode(slide: SlideSpec): ResolvedDiagramMode {
  const diag = slide.diagram;
  if (!diag) return 'tactile';
  if (diag.mode === '3d' && diag.scene3d?.parts?.length) return '3d';
  if (diag.mode === 'isometric') return 'isometric';
  if (diag.mode === 'tactile') return 'tactile';

  // Auto resolution: honor explicit payloads first, then deterministic 2-Engine topic router
  if (diag.scene3d?.parts?.length) return '3d';
  if (
    diag.isometric &&
    ((diag.isometric.tiers?.length ?? 0) > 0 ||
      (diag.isometric.hubs?.length ?? 0) > 0 ||
      (diag.isometric.blades?.length ?? 0) > 0 ||
      (diag.isometric.wafers?.length ?? 0) > 0 ||
      (diag.isometric.valves?.length ?? 0) > 0 ||
      (diag.isometric.vaults?.length ?? 0) > 0 ||
      (diag.isometric.conduits?.length ?? 0) > 0)
  ) {
    return 'isometric';
  }
  if (diag.tactile) return 'tactile';

  const routed = routeVisualTopic(`${slide.title} ${slide.subtitle ?? ''}`);
  if (routed.recommendedDiagramMode === '3d' && diag.scene3d?.parts?.length) return '3d';
  if (routed.recommendedDiagramMode === 'isometric') return 'isometric';
  return 'tactile';
}

export function resolveDiagramThemeMode(
  diag: DiagramSpec | undefined,
  deckBgHex: string,
): StudioThemeMode {
  if (diag?.theme === 'light' || diag?.theme === 'dark') {
    return diag.theme;
  }
  return relativeLuminance(deckBgHex) < 0.28 ? 'dark' : 'light';
}

/**
 * Returns true ONLY when the deck contains at least one diagram slide that resolves to
 * interactive WebGL 3D mode — ensuring zero bytes of WebGL runtime overhead in regular HTML decks.
 */
export function deckUses3dDiagram(deck: DeckSpec): boolean {
  return deck.slides.some(
    (s) => s.layout === 'diagram' && resolveDiagramMode(s) === '3d' && Boolean(s.diagram?.scene3d?.parts?.length),
  );
}

/**
 * Escapes JSON safely for embedding inside an HTML attribute or script context.
 */
function safeAttrJson(value: unknown): string {
  return escapeHtml(JSON.stringify(value));
}

function buildSynthesizedFallbackTactile(slide: SlideSpec): NonNullable<DiagramSpec['tactile']> {
  const bullets = (slide.bullets ?? []).slice(0, 4);
  const items =
    bullets.length > 0
      ? bullets
      : [slide.title, slide.subtitle ?? 'System Overview'];
  const count = items.length;
  const w = Math.min(190, Math.floor((860 - (count - 1) * 32) / count));
  const totalW = count * w + (count - 1) * 32;
  const startX = Math.round((960 - totalW) / 2);

  const nodes = items.map((label, i) => ({
    id: `node-${i + 1}`,
    x: startX + i * (w + 32),
    y: 186,
    w,
    h: 82,
    value: label.length > 26 ? `${label.slice(0, 24)}...` : label,
    sublabel: `0${i + 1}`,
    state: (i === 0 ? 'active' : 'idle') as 'active' | 'idle',
    accent: 'orange' as const,
  }));

  const pipes = nodes.slice(0, -1).map((n, i) => ({
    id: `pipe-${i + 1}`,
    from: n.id,
    to: nodes[i + 1]!.id,
    active: i === 0,
    accent: 'cobalt' as const,
    orthogonal: true,
    arrowhead: true,
  }));

  return { width: 960, height: 440, nodes, pipes };
}

export function renderDiagramHtml(
  slide: SlideSpec,
  slideIdx: number,
  deckBgHex: string,
  language: 'en' | 'vi',
): string {
  const diag = slide.diagram;
  const mode = resolveDiagramMode(slide);
  const themeMode = resolveDiagramThemeMode(diag, deckBgHex);
  const stageBg = STUDIO_BACKDROPS[themeMode];
  const stageId = `diagram-${slideIdx}`;

  let visualStageHtml = '';
  if (mode === '3d' && diag?.scene3d?.parts?.length) {
    const showControls = diag.scene3d.showControls !== false;
    const fallbackSvg = render3dFallbackSvg(diag.scene3d, themeMode);
    const orbitHint =
      language === 'vi'
        ? 'Kéo để xoay 3D · Cuộn để thu phóng'
        : 'Drag to orbit · Scroll to zoom';
    const cutLabel = language === 'vi' ? 'Cắt bổ' : 'Cutaway';
    const expLabel = language === 'vi' ? 'Tách lớp' : 'Explode';
    const rstLabel = language === 'vi' ? 'Đặt lại' : 'Reset';

    visualStageHtml = `<div class="vz-3d-stage" data-stage-id="${stageId}" data-theme="${themeMode}" data-scene3d="${safeAttrJson(diag.scene3d)}" style="background:${stageBg};">
      <canvas class="vz-3d-canvas" aria-label="${escapeHtml(slide.title)} 3D CAD viewer"></canvas>
      <div class="vz-3d-fallback">${fallbackSvg}</div>
      ${
        showControls
          ? `<div class="vz-3d-toolbar" aria-label="3D CAD Controls">
              <span class="vz-3d-hint">${escapeHtml(orbitHint)}</span>
              <button type="button" class="vz-ctrl-btn" data-action="cutaway">${escapeHtml(cutLabel)}</button>
              <button type="button" class="vz-ctrl-btn" data-action="explode">${escapeHtml(expLabel)}</button>
              <button type="button" class="vz-ctrl-btn" data-action="reset">${escapeHtml(rstLabel)}</button>
            </div>`
          : ''
      }
    </div>`;
  } else if (mode === 'isometric' && diag?.isometric) {
    visualStageHtml = `<div class="vz-svg-stage" style="background:${stageBg};"><div class="vz-camera-stage">${renderIsometricDiagramSvg(diag.isometric, themeMode)}</div></div>`;
  } else {
    const tactileSpec = diag?.tactile ?? buildSynthesizedFallbackTactile(slide);
    visualStageHtml = `<div class="vz-svg-stage" style="background:${stageBg};"><div class="vz-camera-stage">${renderTactileDiagramSvg(tactileSpec, themeMode, stageId)}</div></div>`;
  }

  const legendHtml = diag?.legend?.length
    ? `<div class="vz-legend">${diag.legend
        .map(
          (item) =>
            `<span class="vz-legend-chip"><i style="background:${resolveAccentHex(item.accent, themeMode)};"></i>${escapeHtml(item.label)}</span>`,
        )
        .join('')}</div>`
    : '';

  const steps = diag?.steps ?? [];
  const overviewLabel = language === 'vi' ? 'Tổng quan' : 'Overview';
  const defaultCaption = diag?.caption ?? '';
  const stepsHtml =
    steps.length > 0
      ? `<div class="vz-step-bar" role="tablist" aria-label="Diagram steps">
          <button type="button" class="vz-step-pill is-current" data-step-index="-1" role="tab" aria-selected="true">${escapeHtml(overviewLabel)}</button>
          ${steps
            .map(
              (st, idx) =>
                `<button type="button" class="vz-step-pill" data-step-index="${idx}" role="tab" aria-selected="false">${escapeHtml(st.label)}</button>`,
            )
            .join('')}
        </div>`
      : '';

  const captionHtml =
    defaultCaption || steps.some((s) => s.caption)
      ? `<div class="vz-step-caption" data-default-caption="${escapeHtml(defaultCaption)}">${escapeHtml(defaultCaption)}</div>`
      : '';

  const stepsDataAttr = steps.length > 0 ? ` data-steps="${safeAttrJson(steps)}"` : '';

  return `<div class="vz-diagram" data-diagram-mode="${mode}" data-diagram-theme="${themeMode}" data-stage-id="${stageId}" data-has-focus="false" data-active-step="-1"${stepsDataAttr}>
    ${visualStageHtml}
    <div class="vz-diagram-meta">
      ${captionHtml}
      <div class="vz-diagram-footer-row">
        ${stepsHtml}
        ${legendHtml}
      </div>
    </div>
  </div>`;
}

export { buildWebgl3dRuntimeScript };
