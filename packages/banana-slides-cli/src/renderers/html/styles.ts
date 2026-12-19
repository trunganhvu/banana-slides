import type { RenderedTheme } from '../../core/index.js';
import type { DeckSpec } from '../../types/deck.js';
import { resolveAdaptiveTextTokens } from '../../core/color.js';
import { escapeHtml } from './chart-svg.js';
import { sanitizeCssValue } from './motion-css.js';

export interface HtmlStyleOptions {
  deck: DeckSpec;
  theme: RenderedTheme;
  motionCss: string;
  has3dDiagram: boolean;
}

/**
 * Generates complete responsive CSS, Whisper-Quiet HUD styles, component themes,
 * semantic table/bullet treatments, Visualize diagram stages, and @media print rules.
 */
export function buildDeckCss(opts: HtmlStyleOptions): string {
  const { deck, theme, motionCss, has3dDiagram } = opts;
  const safeHeadingFont = sanitizeCssValue(theme.headingFont, 'system-ui, sans-serif');
  const safeBodyFont = sanitizeCssValue(theme.bodyFont, 'system-ui, sans-serif');
  const { primaryText, toneOk, toneWarn, toneRisk } = resolveAdaptiveTextTokens(theme);

  return `    :root {
      --bg: ${escapeHtml(theme.background)};
      --surface: ${escapeHtml(theme.surface)};
      --primary: ${escapeHtml(theme.primary)};
      --primary-text: ${escapeHtml(primaryText)};
      --tone-ok: ${toneOk};
      --tone-warn: ${toneWarn};
      --tone-risk: ${toneRisk};
      --accent: ${escapeHtml(theme.accent)};
      --text: ${escapeHtml(theme.text)};
      --muted: ${escapeHtml(theme.muted)};
      --on-primary: ${escapeHtml(theme.onPrimary)};
      --on-accent: ${escapeHtml(theme.onAccent)};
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
      width: min(100vw, calc(100vh * (${deck.aspectRatio === '4:3' ? 1200 : 1280} / ${deck.aspectRatio === '4:3' ? 900 : 720})));
      height: min(100vh, calc(100vw * (${deck.aspectRatio === '4:3' ? 900 : 720} / ${deck.aspectRatio === '4:3' ? 1200 : 1280})));
      position: relative;
      overflow: hidden;
      background: var(--bg);
      box-shadow: 0 28px 80px rgba(0, 0, 0, 0.55);
      border-radius: 8px;
    }

    .slide {
      background: var(--bg);
      color: var(--text);
      padding: clamp(26px, 3.8vw, 52px) clamp(28px, 4.4vw, 60px);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }

    /* High-contrast light text lock when placement:"backdrop" covers a light-theme slide */
    .slide.has-dark-backdrop:not([data-layout="story"]) {
      --text: #faf5ea;
      --muted: rgba(244, 236, 221, 0.92);
      --accent: #f4b68c;
      --surface: rgba(14, 17, 24, 0.78);
      --primary: #7dd3fc;
      --primary-text: #7dd3fc;
      --tone-ok: #4ade80;
      --tone-warn: #facc15;
      --tone-risk: #f87171;
      color: #faf5ea;
    }
    .slide.has-dark-backdrop:not([data-layout="story"]) .card,
    .slide.has-dark-backdrop:not([data-layout="story"]) .pill {
      -webkit-backdrop-filter: blur(8px);
      backdrop-filter: blur(8px);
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
      gap: 18px;
      min-height: 0;
    }

    /* Header-bearing slides anchor cleanly near the top (eliminates top/bottom dead space & top overflow) */
    .slide[data-layout="bullets"] .slide-inner,
    .slide[data-layout="two-column"] .slide-inner,
    .slide[data-layout="metrics"] .slide-inner,
    .slide[data-layout="cards"] .slide-inner,
    .slide[data-layout="timeline"] .slide-inner,
    .slide[data-layout="comparison"] .slide-inner,
    .slide[data-layout="chart"] .slide-inner,
    .slide[data-layout="table"] .slide-inner,
    .slide[data-layout="diagram"] .slide-inner,
    .slide[data-layout="hero-metric"] .slide-inner,
    .slide[data-layout="callout"] .slide-inner {
      justify-content: flex-start;
      padding-top: 6px;
    }

    .slide-footer {
      position: relative;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      color: var(--muted);
      padding-top: 10px;
      margin-top: 8px;
      border-top: 1px solid color-mix(in srgb, var(--muted) 22%, transparent);
    }

    .kicker {
      display: inline-block;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 4px;
    }

    .slide-title, .hero-title {
      font-family: var(--font-heading);
      font-weight: 800;
      line-height: 1.12;
      letter-spacing: -0.02em;
      text-wrap: balance;
    }

    .hero-title { font-size: clamp(32px, 4.8vw, 60px); }
    .slide-title { font-size: clamp(24px, 3vw, 40px); }
    .hero-subtitle { font-size: clamp(16px, 1.8vw, 22px); color: var(--muted); max-width: 780px; line-height: 1.45; text-wrap: pretty; }
    .slide-subtitle { font-size: clamp(14px, 1.35vw, 18px); color: var(--muted); margin-top: 5px; line-height: 1.4; text-wrap: pretty; }

    .inline-code {
      font-family: Consolas, "Cascadia Mono", ui-monospace, monospace;
      font-size: 0.9em;
      padding: 1px 6px;
      border-radius: 5px;
      -webkit-box-decoration-break: clone;
      box-decoration-break: clone;
      background: color-mix(in srgb, var(--primary) 13%, var(--surface));
      border: 1px solid color-mix(in srgb, var(--muted) 24%, transparent);
    }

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
      text-wrap: balance;
    }
    .section-subtitle {
      font-size: clamp(16px, 1.7vw, 22px);
      color: var(--muted);
      line-height: 1.45;
      max-width: 760px;
      text-wrap: pretty;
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

    /* Bullet styles: clean (executive default), cards (expressive), numbered */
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

    .bullet-clean { list-style: none; display: grid; gap: 14px; margin-top: 4px; }
    .bullet-clean-item {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 8px 4px;
      border-bottom: 1px solid color-mix(in srgb, var(--muted) 16%, transparent);
      font-size: clamp(16px, 1.6vw, 21px);
      line-height: 1.48;
    }
    .bullet-clean-item:last-child { border-bottom: 0; }
    .bullet-bar {
      width: 4px;
      height: 1.25em;
      margin-top: 2px;
      flex: 0 0 4px;
      border-radius: 999px;
      background: var(--primary);
    }

    .bullet-numbered { list-style: none; display: grid; gap: 12px; margin-top: 4px; }
    .bullet-numbered-item {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 10px 14px;
      border-left: 3px solid var(--primary);
      background: color-mix(in srgb, var(--surface) 75%, transparent);
      border-radius: 0 var(--card-radius) var(--card-radius) 0;
      font-size: clamp(15.5px, 1.55vw, 20px);
      line-height: 1.44;
    }
    .bullet-num {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 14px;
      font-weight: 800;
      color: var(--accent);
      padding-top: 2px;
      flex: 0 0 auto;
    }

    .bullet-list { list-style: disc; padding-left: 20px; display: grid; gap: 10px; font-size: 16px; line-height: 1.45; }

    .grid-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-top: 6px; }
    .metric-card { text-align: center; display: flex; flex-direction: column; gap: 6px; justify-content: center; }
    .metric-value { font-family: var(--font-heading); font-size: clamp(32px, 4vw, 56px); font-weight: 800; color: var(--primary); }
    .metric-label { font-size: 15px; color: var(--text); font-weight: 600; }
    .metric-delta { font-size: 13px; color: var(--accent); font-weight: 700; }

    .grid-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    .grid-cards[data-count="4"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .card-tag-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
    .card-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 2px 7px;
      border-radius: 6px;
      background: color-mix(in srgb, var(--primary) 16%, transparent);
      color: var(--primary-text);
      font-family: Consolas, ui-monospace, monospace;
      font-size: 12px;
      font-weight: 800;
    }
    .card-tag { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--accent); }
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
      color: var(--on-primary);
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 10px;
    }

    .quote-box { padding: clamp(24px, 3.5vw, 44px); border-left: 6px solid var(--primary); }
    .quote-text { font-family: var(--font-heading); font-size: clamp(20px, 2.5vw, 32px); line-height: 1.38; font-style: italic; }
    .quote-author { margin-top: 18px; font-size: 15px; color: var(--muted); font-weight: 600; }

    /* Hero-Metric & Callout Editorial Layouts */
    .layout-hero-metric {
      display: grid;
      grid-template-columns: minmax(260px, 0.9fr) minmax(0, 1.35fr);
      gap: 24px;
      align-items: center;
      flex: 1;
    }
    .hero-metric-anchor {
      display: flex;
      flex-direction: column;
      justify-content: center;
      gap: 10px;
      padding: clamp(24px, 3vw, 40px);
      border-left: 6px solid var(--primary);
    }
    .hero-metric-value {
      font-family: var(--font-heading);
      font-size: clamp(54px, 6.8vw, 96px);
      font-weight: 800;
      line-height: 1.02;
      color: var(--primary);
      letter-spacing: -0.03em;
    }
    .hero-metric-label { font-size: clamp(16px, 1.6vw, 22px); font-weight: 700; color: var(--text); }
    .hero-metric-narrative { display: flex; flex-direction: column; gap: 14px; }
    .hero-metric-context { font-size: clamp(16px, 1.6vw, 21px); line-height: 1.5; color: var(--text); }

    .layout-callout {
      display: grid;
      grid-template-columns: minmax(0, 1.45fr) minmax(260px, 0.95fr);
      gap: 22px;
      align-items: start;
      flex: 1;
    }
    .callout-main { min-width: 0; }
    .callout-box {
      border-left: 5px solid var(--primary);
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .callout-box.tone-ok { border-left-color: var(--tone-ok); }
    .callout-box.tone-warn { border-left-color: var(--tone-warn); }
    .callout-box.tone-risk { border-left-color: var(--tone-risk); }
    .callout-heading { font-family: var(--font-heading); font-size: 16px; font-weight: 800; color: var(--primary-text); text-transform: uppercase; letter-spacing: 0.06em; }
    .callout-box.tone-ok .callout-heading { color: var(--tone-ok); }
    .callout-box.tone-warn .callout-heading { color: var(--tone-warn); }
    .callout-box.tone-risk .callout-heading { color: var(--tone-risk); }
    .callout-body { font-size: 16px; line-height: 1.5; color: var(--text); }
    .callout-points { list-style: disc; padding-left: 18px; display: grid; gap: 6px; font-size: 14.5px; color: var(--muted); }

    /* Charts — Larger readable canvas (>=14px SVG labels) */
    .chart-layout { display: flex; flex-direction: column; gap: 12px; min-height: 0; flex: 1; }
    .chart-card { padding: clamp(12px, 1.6vw, 18px); }
    .chart-frame { width: 100%; }
    .chart-title { font-weight: 700; font-size: 16px; margin-bottom: 6px; }
    .chart-svg { width: 100%; height: auto; max-height: 390px; display: block; }
    .chart-layout.has-bullets .chart-svg { max-height: 300px; }
    .chart-notes { gap: 6px; font-size: 15px; line-height: 1.4; }
    .chart-legend { display: flex; flex-wrap: wrap; gap: 14px; justify-content: center; margin-top: 6px; font-size: 13.5px; }
    .chart-legend-item { display: inline-flex; align-items: center; gap: 6px; }
    .chart-legend-item i { width: 11px; height: 11px; border-radius: 3px; display: inline-block; }

    /* Tables & Semantic Status Pills */
    .table-wrap { overflow: auto; min-height: 0; }
    .data-table { width: 100%; border-collapse: collapse; font-size: clamp(14px, 1.3vw, 16px); }
    .data-table th, .data-table td { text-align: left; padding: 10px 14px; border-bottom: 1px solid color-mix(in srgb, var(--muted) 22%, transparent); }
    .data-table th { color: var(--primary-text); font-weight: 700; }
    .data-table td.cell-bold { font-weight: 700; }
    .data-table td.cell-tone-muted { color: var(--muted); }
    .status-pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
    }
    .status-pill.tone-ok { background: #dcfce7; color: #166534; }
    .status-pill.tone-warn { background: #fef3c7; color: #92400e; }
    .status-pill.tone-risk { background: #fee2e2; color: #991b1b; }

    /* ============ VISUALIZE INTERACTIVE DIAGRAMS ============ */
    .slide[data-layout="diagram"] .backdrop-layer { display: none; }
    .slide[data-layout="diagram"] .slide-inner { gap: 12px; }
    .diagram-shell { flex: 1; min-height: 0; display: flex; flex-direction: column; }
    .vz-diagram { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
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
    .vz-svg { width: 100%; height: 100%; max-height: 100%; display: block; }${
      has3dDiagram
        ? `
    .vz-3d-canvas { width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
    .vz-3d-canvas:active { cursor: grabbing; }
    .vz-3d-fallback { position: absolute; inset: 0; display: none; align-items: center; justify-content: center; }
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
    .vz-ctrl-btn.is-on { background: #e05a1e; border-color: #e05a1e; color: #ffffff; }`
        : ''
    }
    .vz-diagram-meta { display: flex; flex-direction: column; gap: 6px; }
    .vz-step-caption { font-size: 13.5px; color: var(--text); font-weight: 600; min-height: 1.35em; }
    .vz-diagram-footer-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }
    .vz-step-bar { display: flex; flex-wrap: wrap; gap: 6px; }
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
    .vz-step-pill:hover { border-color: var(--primary); }
    .vz-step-pill.is-current {
      background: var(--primary);
      border-color: var(--primary);
      color: var(--on-primary);
    }
    .vz-legend { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12px; color: var(--muted); }
    .vz-legend-chip { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
    .vz-legend-chip i { width: 10px; height: 10px; border-radius: 3px; display: inline-block; }

    .cta-wrap { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 10px; }
    .cta-btn {
      display: inline-block;
      padding: 14px 32px;
      border-radius: var(--card-radius);
      background: var(--primary);
      color: var(--on-primary);
      font-weight: 800;
      font-size: 18px;
      box-shadow: var(--card-shadow);
      text-decoration: none;
    }
    a.cta-btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
    .cta-url { font-family: Consolas, ui-monospace, monospace; font-size: 15px; color: var(--accent); }
    .cta-note { font-size: 14px; color: var(--muted); }

    /* ============ CINEMATIC STORY & MEDIA ============ */
    .story-media-layer { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
    .story-img { width: 100%; height: 100%; object-fit: cover; display: block; transform-origin: center center; will-change: transform; }
    .cinema-light-drift {
      position: absolute;
      inset: -20%;
      pointer-events: none;
      background: radial-gradient(circle at 28% 28%, rgba(255, 226, 168, 0.16), transparent 52%);
      opacity: 0;
      mix-blend-mode: screen;
    }
    .slide.is-active .cinema-light-drift { animation: cinema-light-drift 12s ease-in-out infinite alternate; }
    .story-scrim {
      position: absolute;
      inset: 0;
      pointer-events: none;
      background: linear-gradient(
        180deg,
        rgba(8, 6, 4, calc(var(--scrim-opacity, 0.84) * 0.36)) 0%,
        rgba(8, 6, 4, calc(var(--scrim-opacity, 0.84) * 0.08)) 24%,
        rgba(8, 6, 4, calc(var(--scrim-opacity, 0.84) * 0.32)) 46%,
        rgba(8, 6, 4, calc(var(--scrim-opacity, 0.84) * 0.88)) 70%,
        rgba(8, 6, 4, min(0.96, calc(var(--scrim-opacity, 0.84) * 1.12))) 100%
      );
    }
    .cinema-letterbox { position: absolute; left: 0; right: 0; height: 3.4%; background: #060504; z-index: 2; pointer-events: none; }
    .cinema-letterbox.top { top: 0; }
    .cinema-letterbox.bottom { bottom: 0; }

    .slide[data-layout="story"] {
      padding: clamp(32px, 4.2vw, 48px) clamp(32px, 4.8vw, 64px) clamp(48px, 5.4vw, 58px);
    }
    .slide[data-layout="story"] .slide-inner {
      z-index: 4;
      padding-bottom: 10px;
    }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .slide-inner {
      justify-content: flex-end;
    }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .slide-footer {
      z-index: 4;
      color: rgba(246, 240, 228, 0.9);
      border-top-color: rgba(246, 240, 228, 0.26);
    }
    .slide[data-layout="story"][data-has-story-backdrop="false"] .slide-footer {
      z-index: 4;
      color: var(--muted);
    }
    .layout-story { max-width: 960px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .layout-story {
      text-shadow: 0 2px 18px rgba(0, 0, 0, 0.78);
    }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .layout-story .kicker { color: #f4b68c; margin-bottom: 2px; }
    .layout-story .hero-pills { justify-content: flex-start; }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .layout-story .pill {
      background: rgba(14, 11, 8, 0.76);
      border-color: rgba(244, 182, 140, 0.55);
      color: #faf5ea;
      backdrop-filter: blur(6px);
    }
    .story-caption {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 5px 14px;
      border-radius: 999px;
      background: rgba(14, 11, 8, 0.84);
      border: 1px solid rgba(250, 245, 234, 0.35);
      color: #faf5ea;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      backdrop-filter: blur(6px);
    }
    .story-title { font-family: var(--font-heading); font-weight: 800; font-size: clamp(28px, 3.8vw, 50px); line-height: 1.12; letter-spacing: -0.02em; color: var(--text); text-wrap: balance; }
    .story-subtitle { font-size: clamp(15px, 1.55vw, 20px); line-height: 1.48; color: var(--muted); max-width: 820px; text-wrap: pretty; }
    .story-quote { font-family: var(--font-heading); font-style: italic; font-size: clamp(16px, 1.6vw, 21px); color: var(--text); border-left: 3px solid var(--primary); padding-left: 14px; }
    .story-quote span { font-family: var(--font-body); font-style: normal; font-size: 14px; color: var(--muted); }

    .slide[data-layout="story"][data-has-story-backdrop="true"] .story-title { color: #faf5ea; }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .story-subtitle { color: rgba(244, 236, 221, 0.94); }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .story-quote { color: #faf5ea; border-left-color: #f4b68c; }
    .slide[data-layout="story"][data-has-story-backdrop="true"] .story-quote span { color: rgba(244, 236, 221, 0.84); }

    .split-media-layout { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1.15fr); gap: 20px; align-items: stretch; min-height: 0; }
    .split-media-layout.is-right { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.05fr); }
    .split-media-frame { padding: 10px; display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
    .split-media-viewport { width: 100%; flex: 1; min-height: 240px; max-height: 410px; border-radius: calc(var(--card-radius) - 2px); overflow: hidden; }
    .split-media-caption { font-size: 12px; color: var(--muted); letter-spacing: 0.04em; }
    .split-media-content { display: flex; flex-direction: column; justify-content: center; min-width: 0; }

    @keyframes kb-sail-out { 0% { transform: scale(1.03) translate(1.8%, 0.6%); } 100% { transform: scale(1.16) translate(-4.5%, -1.4%); } }
    @keyframes kb-sail-return { 0% { transform: scale(1.16) translate(-4%, -1.2%); } 100% { transform: scale(1.03) translate(2.2%, 0.6%); } }
    @keyframes kb-zoom-in { 0% { transform: scale(1.02); } 100% { transform: scale(1.14); } }
    @keyframes kb-zoom-out { 0% { transform: scale(1.14); } 100% { transform: scale(1.02); } }
    @keyframes kb-pan-left { 0% { transform: scale(1.1) translateX(3.5%); } 100% { transform: scale(1.1) translateX(-3.5%); } }
    @keyframes kb-pan-right { 0% { transform: scale(1.1) translateX(-3.5%); } 100% { transform: scale(1.1) translateX(3.5%); } }
    @keyframes cinema-light-drift { 0% { opacity: 0.16; transform: translate(-4%, -2%) scale(1); } 100% { opacity: 0.42; transform: translate(6%, 3%) scale(1.08); } }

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

    /* ============ WHISPER-QUIET HUD & CONTROLS ============ */
    .hud-progress {
      position: fixed;
      top: 0;
      left: 0;
      height: 3px;
      background: var(--primary);
      z-index: 40;
      transition: width 260ms ease;
    }

    .hud-bar {
      position: fixed;
      bottom: 10px;
      right: 16px;
      z-index: 40;
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(10, 14, 24, 0.8);
      color: #f8fafc;
      backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: 999px;
      padding: 5px 11px;
      font-size: 12px;
      opacity: 0.92;
      transition: opacity 280ms ease;
    }
    .hud-bar.is-idle { opacity: 0.14; }
    .hud-bar:hover,
    .hud-bar:focus-within { opacity: 1 !important; }

    .hud-bar button {
      border: 0;
      background: rgba(255, 255, 255, 0.14);
      color: #fff;
      padding: 4px 10px;
      border-radius: 999px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
    }
    .hud-bar button:hover { background: rgba(255, 255, 255, 0.26); }
    .hud-bar button:focus-visible,
    .overview-item:focus-visible,
    .overview-modal button:focus-visible {
      outline: 2px solid #7dd3fc;
      outline-offset: 2px;
    }
    .hud-badge { opacity: 0.88; padding: 0 6px; }

    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: -1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
      border: 0;
    }

    .notes-drawer {
      position: fixed;
      left: 18px;
      bottom: 14px;
      max-width: min(520px, 78vw);
      max-height: min(42vh, 320px);
      overflow-y: auto;
      overscroll-behavior: contain;
      z-index: 40;
      background: rgba(10, 14, 24, 0.92);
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
        clip-path: none !important;
        filter: none !important;
        transition: none !important;
        animation: none !important;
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
      .table-wrap {
        overflow: visible !important;
      }
      .data-table {
        font-size: 12px !important;
      }
      .data-table th, .data-table td {
        padding: 6px 10px !important;
      }
      .vz-step-bar {
        display: none !important;
      }
      .vz-camera-stage {
        transform: none !important;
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
        width: 100% !important;
        height: 100% !important;
      }
      .vz-3d-fallback svg {
        width: 100%;
        height: 100%;
      }`
          : ''
      }
      .vz-diagram[data-has-focus="true"] .vz-part:not(.vz-focused) {
        opacity: 1 !important;
        filter: none !important;
      }
    }`;
}
