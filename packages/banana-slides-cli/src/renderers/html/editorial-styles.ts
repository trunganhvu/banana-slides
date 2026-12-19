import { contrastRatio, ensureTextContrast } from '../../core/color.js';
import type { RenderedTheme } from '../../core/index.js';

/**
 * Component CSS for Cloudflare Radar-inspired primitives:
 * portals, glyph-hero, chapter-grid, flow-stream, leaderboard, timeline-scrubber,
 * segmented pill tabs, methodology popover, and expand lightbox.
 * Injected lazily ONLY when editorial mode or editorial primitives are used.
 */
export function buildEditorialComponentsCss(): string {
  return `
    /* ============ PORTAL OVERRIDES (PER-SLIDE THEMATIC WORLDS) ============ */
    [data-portal] {
      position: relative;
      background: var(--portal-bg-css, var(--portal-bg, #071630));
      color: var(--portal-text, #f8fafc);
      --bg: var(--portal-bg, #071630);
      --surface: var(--portal-surface, rgba(255, 255, 255, 0.06));
      --text: var(--portal-text, #f8fafc);
      --muted: var(--portal-muted, rgba(248, 250, 252, 0.78));
      --accent: var(--portal-accent, #ff7a3d);
      --primary: var(--portal-accent, #ff7a3d);
      --primary-text: var(--portal-accent, #ff7a3d);
      --ed-bg: var(--portal-bg, #071630);
      --ed-surface: var(--portal-surface, rgba(255, 255, 255, 0.06));
      --ed-card: var(--portal-surface, rgba(255, 255, 255, 0.06));
      --ed-text: var(--portal-text, #f8fafc);
      --ed-muted: var(--portal-muted, rgba(248, 250, 252, 0.78));
      --ed-accent: var(--portal-accent, #ff7a3d);
      --ed-rule: var(--portal-rule, rgba(255, 255, 255, 0.16));
      overflow: hidden;
    }
    [data-portal] .card {
      background: var(--portal-surface, rgba(255, 255, 255, 0.06));
      border-color: var(--portal-rule, rgba(255, 255, 255, 0.16));
      box-shadow: none;
    }
    [data-portal].portal-motif-dots::before {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image: radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 1px);
      background-size: 16px 16px;
      z-index: 0;
    }
    [data-portal].portal-motif-stars::before {
      content: '';
      position: absolute;
      inset: 0;
      pointer-events: none;
      background-image:
        radial-gradient(1.5px 1.5px at 14% 22%, rgba(255, 255, 255, 0.75) 50%, transparent 100%),
        radial-gradient(1px 1px at 36% 14%, rgba(255, 255, 255, 0.55) 50%, transparent 100%),
        radial-gradient(1.8px 1.8px at 68% 18%, rgba(255, 255, 255, 0.7) 50%, transparent 100%),
        radial-gradient(1px 1px at 84% 34%, rgba(255, 255, 255, 0.5) 50%, transparent 100%),
        radial-gradient(1.4px 1.4px at 22% 72%, rgba(255, 255, 255, 0.6) 50%, transparent 100%),
        radial-gradient(1.2px 1.2px at 78% 78%, rgba(255, 255, 255, 0.65) 50%, transparent 100%);
      background-size: 420px 320px;
      z-index: 0;
    }
    [data-portal].portal-motif-pitch-arc::before {
      content: '';
      position: absolute;
      left: -12%;
      right: -12%;
      top: -120px;
      height: 220px;
      border-radius: 50%;
      border-bottom: 1.5px solid rgba(255, 255, 255, 0.22);
      background: radial-gradient(ellipse at 50% 100%, rgba(255, 255, 255, 0.08), transparent 65%);
      pointer-events: none;
      z-index: 0;
    }
    [data-portal].portal-horizon-blend::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 76px;
      pointer-events: none;
      background: linear-gradient(180deg, transparent 0%, rgba(160, 196, 255, 0.22) 55%, var(--ed-shell-bg, var(--bg)) 100%);
      z-index: 1;
    }
    [data-portal] > * { position: relative; z-index: 2; }
    .slide[data-portal] .backdrop-layer { display: none; }

    /* ============ MODULE HEADER & CHROME ((i) + EXPAND) ============ */
    .ed-module-header { position: relative; margin-bottom: 18px; }
    .ed-title-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .ed-chrome { display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0; }
    .ed-icon-btn {
      width: 28px;
      height: 28px;
      border-radius: 999px;
      border: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 28%, transparent));
      background: transparent;
      color: var(--muted);
      font-family: Consolas, ui-monospace, monospace;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: border-color 160ms ease, color 160ms ease, background 160ms ease;
    }
    .ed-icon-btn:hover,
    .ed-icon-btn[aria-expanded="true"] {
      color: var(--text);
      border-color: var(--accent);
      background: color-mix(in srgb, var(--accent) 12%, transparent);
    }
    .ed-method-popover {
      margin-top: 10px;
      padding: 10px 14px;
      border-radius: 8px;
      border: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 26%, transparent));
      background: var(--ed-surface, var(--surface));
      color: var(--text);
      font-size: 13px;
      line-height: 1.5;
    }

    /* ============ 1. GLYPH HERO ============ */
    .ed-glyph-hero {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 14px;
      padding: 12px 0;
    }
    .ed-glyph-heading {
      font-family: var(--font-heading);
      font-size: clamp(28px, 3.6vw, 44px);
      font-weight: 500;
      letter-spacing: -0.02em;
      color: var(--text);
      text-wrap: balance;
    }
    .ed-glyph-stage { width: 100%; max-width: 820px; }
    .ed-glyph-svg { width: 100%; height: auto; display: block; }
    .ed-glyph-sub { max-width: 640px; font-size: 17px; line-height: 1.5; color: var(--muted); text-wrap: pretty; }
    .ed-scroll-cue {
      margin-top: 6px;
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11px;
      letter-spacing: 0.14em;
      color: var(--muted);
    }

    /* ============ 2. CHAPTER GRID (HAIRLINE DIVIDED) ============ */
    .ed-chapter-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      border-top: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 24%, transparent));
    }
    .ed-chapter-grid[data-count="2"],
    .ed-chapter-grid[data-count="4"] {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .ed-chapter-card {
      appearance: none;
      background: transparent;
      border: 0;
      border-right: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 24%, transparent));
      border-bottom: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 24%, transparent));
      padding: 22px 20px;
      text-align: left;
      color: var(--text);
      display: flex;
      flex-direction: column;
      gap: 10px;
      cursor: pointer;
      transition: background 180ms ease;
    }
    div.ed-chapter-card { cursor: default; }
    button.ed-chapter-card:hover {
      background: color-mix(in srgb, var(--accent) 6%, transparent);
    }
    .ed-chapter-icon { color: var(--muted); }
    .ed-chapter-head { display: flex; align-items: baseline; gap: 8px; }
    .ed-chapter-num {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 12px;
      font-weight: 700;
      color: var(--accent);
    }
    .ed-chapter-title { font-family: var(--font-heading); font-size: 19px; font-weight: 700; color: var(--text); }
    .ed-chapter-sum { font-size: 14px; line-height: 1.5; color: var(--muted); text-wrap: pretty; }

    /* ============ 3. FLOW STREAM (BEZIER DOTS + COUNTERS) ============ */
    .ed-flow-wrap { display: flex; flex-direction: column; gap: 18px; padding: 20px; }
    .ed-flow-counters { display: flex; flex-wrap: wrap; gap: 36px; }
    .ed-flow-num {
      font-family: Consolas, ui-monospace, monospace;
      font-size: clamp(28px, 3vw, 40px);
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--text);
    }
    .ed-flow-lbl {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13.5px;
      color: var(--muted);
    }
    .ed-dot { width: 9px; height: 9px; border-radius: 3px; background: var(--muted); display: inline-block; }
    .ed-flow-counter.is-primary .ed-dot { background: var(--accent); }
    .ed-flow-svg { width: 100%; height: auto; max-height: 310px; display: block; color: var(--text); }
    .ed-flow-path {
      stroke-dasharray: 4 7;
      animation: edFlowDash 1.8s linear infinite;
    }
    .ed-flow-wrap:not([data-onscreen="true"]) .ed-flow-path {
      animation-play-state: paused;
    }
    @keyframes edFlowDash {
      from { stroke-dashoffset: 22; }
      to { stroke-dashoffset: 0; }
    }

    /* ============ 4. LEADERBOARD (MONOSPACE RANKS + EXPANDABLE SPARKLINE) ============ */
    .ed-lb-wrap { padding: 12px 18px; }
    .ed-lb-hint { font-size: 12.5px; color: var(--accent); margin-bottom: 8px; font-weight: 600; }
    .ed-lb-list { display: flex; flex-direction: column; }
    .ed-lb-row { border-top: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 20%, transparent)); }
    .ed-lb-row:first-child { border-top: 0; }
    .ed-lb-trigger,
    .ed-lb-static {
      width: 100%;
      background: transparent;
      border: 0;
      color: var(--text);
      padding: 12px 4px;
      display: grid;
      grid-template-columns: 38px 1fr auto;
      align-items: center;
      gap: 12px;
      text-align: left;
      font-family: inherit;
    }
    .ed-lb-trigger { cursor: pointer; }
    .ed-lb-trigger:hover { background: color-mix(in srgb, var(--accent) 5%, transparent); }
    .ed-lb-rank { font-family: Consolas, ui-monospace, monospace; font-size: 13px; color: var(--muted); }
    .ed-lb-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .ed-lb-title { font-weight: 700; font-size: 15.5px; color: var(--text); }
    .ed-lb-sub { font-size: 13px; color: var(--muted); }
    .ed-lb-right { display: flex; align-items: baseline; gap: 14px; flex-shrink: 0; }
    .ed-lb-meta { font-size: 12.5px; color: var(--muted); }
    .ed-lb-metric {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 15px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      color: var(--text);
    }
    .ed-lb-delta { margin-left: 8px; font-size: 12px; color: var(--accent); }
    .ed-lb-detail {
      padding: 4px 10px 14px 38px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
    }
    .ed-lb-detail[hidden] { display: none; }
    .ed-sparkline { width: 220px; height: 44px; flex-shrink: 0; }
    .ed-lb-detail-text { font-size: 13.5px; line-height: 1.5; color: var(--muted); max-width: 580px; text-wrap: pretty; }

    /* ============ 5. TIMELINE SCRUBBER ============ */
    .ed-scrubber { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
    .ed-scrub-legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12.5px; color: var(--muted); }
    .ed-scrub-legend-item { display: inline-flex; align-items: center; gap: 6px; }
    .ed-scrub-legend-item i { width: 10px; height: 10px; border-radius: 2px; display: inline-block; }
    .ed-scrub-bars {
      height: 190px;
      display: flex;
      align-items: flex-end;
      gap: 4px;
      border-bottom: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 25%, transparent));
      padding-bottom: 22px;
      position: relative;
    }
    .ed-scrub-col {
      flex: 1;
      height: 100%;
      background: transparent;
      border: 0;
      padding: 0;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: flex-end;
      align-items: center;
      position: relative;
      opacity: 0.34;
      transition: opacity 150ms ease;
    }
    .ed-scrub-col.is-active { opacity: 1; }
    .ed-scrub-col.is-current .ed-scrub-seg { filter: brightness(1.18); }
    .ed-scrub-col.is-current .ed-scrub-xlbl { color: var(--accent); font-weight: 800; }
    .ed-scrub-stack {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column-reverse;
      gap: 1px;
    }
    .ed-scrub-seg { display: block; width: 100%; border-radius: 1px; }
    .ed-scrub-xlbl {
      position: absolute;
      bottom: -20px;
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11px;
      color: var(--muted);
      white-space: nowrap;
    }
    .ed-scrub-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
    .ed-scrub-play {
      width: 34px;
      height: 34px;
      border-radius: 999px;
      border: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 30%, transparent));
      background: var(--ed-surface, var(--surface));
      color: var(--text);
      cursor: pointer;
      font-size: 12px;
    }
    .ed-scrub-range { flex: 1; min-width: 160px; accent-color: var(--accent); cursor: pointer; }
    .ed-scrub-waypoints { display: flex; flex-wrap: wrap; gap: 6px; }
    .ed-scrub-wp {
      padding: 3px 9px;
      border-radius: 999px;
      border: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 25%, transparent));
      background: transparent;
      color: var(--muted);
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11.5px;
      cursor: pointer;
    }
    .ed-scrub-wp.is-active { border-color: var(--accent); color: var(--text); font-weight: 700; }
    .ed-scrub-readout {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 10px;
      font-size: 14px;
    }
    .ed-scrub-readout-title { font-family: Consolas, ui-monospace, monospace; color: var(--text); }
    .ed-scrub-badge {
      padding: 2px 8px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 16%, transparent);
      color: var(--accent);
      font-size: 12px;
      font-weight: 700;
    }
    .ed-scrub-caption { width: 100%; font-size: 13.5px; color: var(--muted); line-height: 1.45; text-wrap: pretty; }

    /* ============ SEGMENTED PILL TABS ============ */
    .ed-tabs-module { display: flex; flex-direction: column; gap: 14px; }
    .ed-tablist {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 4px;
      padding: 4px;
      border-radius: 999px;
      border: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 24%, transparent));
      background: var(--ed-surface, var(--surface));
      align-self: flex-start;
    }
    .ed-tab {
      border: 0;
      background: transparent;
      color: var(--muted);
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 13.5px;
      font-weight: 600;
      cursor: pointer;
      transition: background 180ms cubic-bezier(0.2, 0.8, 0.2, 1), color 180ms ease;
    }
    .ed-tab.is-active {
      background: var(--ed-card, var(--surface));
      color: var(--text);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.14);
    }
    .ed-tab-panel[hidden] { display: none; }
    .ed-view-caption { font-size: 14px; color: var(--muted); margin-bottom: 10px; line-height: 1.45; }

    /* ============ EXPAND LIGHTBOX MODAL ============ */
    .ed-expand-modal {
      position: fixed;
      inset: 0;
      z-index: 80;
      background: rgba(5, 7, 13, 0.88);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 28px;
    }
    .ed-expand-modal.open { display: flex; }
    .ed-expand-dialog {
      width: min(1120px, 94vw);
      max-height: 90vh;
      overflow: auto;
      border-radius: 14px;
      padding: 24px;
      background: var(--ed-bg, var(--bg));
      color: var(--ed-text, var(--text));
      border: 1px solid var(--ed-rule, rgba(255, 255, 255, 0.18));
    }
    .ed-expand-top { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; }
    .ed-expand-close {
      padding: 6px 14px;
      border-radius: 8px;
      border: 1px solid var(--ed-rule, rgba(128, 128, 128, 0.35));
      background: var(--ed-surface, var(--surface));
      color: var(--text);
      cursor: pointer;
      font-weight: 600;
    }

    .ed-expand-dialog[data-portal] {
      background: var(--portal-bg-css, var(--portal-bg, #071630));
      color: var(--portal-text, #f8fafc);
      border-color: var(--portal-rule, rgba(255, 255, 255, 0.2));
      --bg: var(--portal-bg, #071630);
      --surface: var(--portal-surface, rgba(255, 255, 255, 0.06));
      --text: var(--portal-text, #f8fafc);
      --muted: var(--portal-muted, rgba(248, 250, 252, 0.78));
      --accent: var(--portal-accent, #ff7a3d);
      --ed-bg: var(--portal-bg, #071630);
      --ed-surface: var(--portal-surface, rgba(255, 255, 255, 0.06));
      --ed-card: var(--portal-surface, rgba(255, 255, 255, 0.06));
      --ed-text: var(--portal-text, #f8fafc);
      --ed-muted: var(--portal-muted, rgba(248, 250, 252, 0.78));
      --ed-accent: var(--portal-accent, #ff7a3d);
      --ed-rule: var(--portal-rule, rgba(255, 255, 255, 0.2));
    }

    /* ============ POINTER-TYPE-AWARE INTERACTIVE CHART OVERLAY ============ */
    .chart-frame { position: relative; }
    .ed-chart-hit { cursor: crosshair; touch-action: pan-y; }
    .ed-chart-crosshair {
      stroke: var(--accent);
      stroke-width: 1.25;
      stroke-dasharray: 3 3;
      pointer-events: none;
    }
    .ed-chart-tooltip {
      position: absolute;
      top: 12px;
      left: 12px;
      z-index: 12;
      pointer-events: none;
      min-width: 138px;
      max-width: 240px;
      padding: 8px 11px;
      border-radius: 8px;
      background: color-mix(in srgb, var(--ed-card, var(--surface)) 94%, transparent);
      -webkit-backdrop-filter: blur(8px);
      backdrop-filter: blur(8px);
      border: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 32%, transparent));
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
      color: var(--ed-text, var(--text));
      font-size: 12.5px;
      line-height: 1.4;
      font-variant-numeric: tabular-nums;
    }
    .ed-chart-tooltip[hidden] { display: none; }
    .ed-tt-title { font-family: Consolas, ui-monospace, monospace; font-weight: 700; margin-bottom: 4px; }
    .ed-tt-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
    .ed-tt-name { display: inline-flex; align-items: center; gap: 6px; color: var(--ed-muted, var(--muted)); }
    .ed-tt-swatch { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
    .ed-tt-val { font-family: Consolas, ui-monospace, monospace; font-weight: 700; color: var(--ed-text, var(--text)); }

    /* ============ STICKY SCROLLYTELLING (62% STAGE / 38% NARRATIVE + 1lh FOLD) ============ */
    .ed-scrolly {
      display: grid;
      grid-template-columns: minmax(0, 1.55fr) minmax(260px, 1fr);
      gap: clamp(20px, 3vw, 40px);
      align-items: start;
    }
    .ed-scrolly-stage {
      position: sticky;
      top: 84px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 0;
    }
    .ed-scrolly-stage-title {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11.5px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--ed-muted, var(--muted));
    }
    .ed-scrolly-stage-banner {
      padding: 12px 16px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .ed-scrolly-metric { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
    .ed-scrolly-metric[hidden] { display: none; }
    .ed-scrolly-metric-val {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 26px;
      font-weight: 800;
      font-variant-numeric: tabular-nums;
      color: var(--ed-accent, var(--accent));
    }
    .ed-scrolly-metric-lbl { font-size: 13.5px; font-weight: 600; color: var(--ed-text, var(--text)); }
    .ed-scrolly-metric-delta {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 12px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--ed-accent, var(--accent)) 16%, transparent);
      color: var(--ed-accent, var(--accent));
    }
    .ed-scrolly-caption { font-size: 13.5px; color: var(--ed-muted, var(--muted)); line-height: 1.45; text-wrap: pretty; }
    .ed-scrolly-steps { display: flex; flex-direction: column; gap: 16px; padding-bottom: 18vh; }
    .ed-scrolly-step {
      padding: 16px 18px;
      border-radius: 10px;
      border: 1px solid var(--ed-rule, color-mix(in srgb, var(--muted) 24%, transparent));
      border-left: 3px solid transparent;
      background: var(--ed-card, var(--surface));
      cursor: pointer;
      transition: border-color var(--ed-base, 200ms) ease, opacity var(--ed-base, 200ms) ease, background-color var(--ed-base, 200ms) ease;
    }
    .ed-scrolly-step.is-active {
      border-left-color: var(--ed-accent, var(--accent));
      opacity: 1;
    }
    .ed-scrolly-step-head { display: flex; align-items: baseline; gap: 10px; margin-bottom: 6px; }
    .ed-scrolly-num { font-family: Consolas, ui-monospace, monospace; font-size: 12px; font-weight: 700; color: var(--ed-accent, var(--accent)); }
    .ed-scrolly-step-title { font-family: var(--font-heading); font-size: 17px; font-weight: 700; color: var(--ed-text, var(--text)); text-wrap: balance; }
    .ed-scrolly-body {
      font-size: 14.5px;
      line-height: 1.5;
      color: var(--ed-muted, var(--muted));
      text-wrap: pretty;
      transition: max-height var(--ed-medium, 300ms) ease, opacity var(--ed-base, 200ms) ease, clip-path var(--ed-medium, 300ms) ease;
    }
    .ed-scrolly-step.is-past .ed-scrolly-body:not(:has(.ed-scrolly-pin)) {
      clip-path: inset(0 0 calc(100% - 1lh));
      max-height: 1.6em;
      overflow: hidden;
      opacity: 0.65;
    }

    /* Native View Transitions for Expand Lightbox */
    ::view-transition-group(ed-expand-view) {
      animation-duration: var(--ed-medium, 300ms);
      animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
    }
    ::view-transition-old(ed-expand-view),
    ::view-transition-new(ed-expand-view) {
      object-fit: none;
      object-position: top left;
      mix-blend-mode: normal;
      width: 100%;
      height: 100%;
    }

    @media (max-width: 860px) {
      .ed-scrolly { grid-template-columns: 1fr; }
      .ed-scrolly-stage { position: relative; top: auto; }
      .ed-scrolly-steps { padding-bottom: 0; }
    }
    @media (max-width: 780px) {
      .ed-chapter-grid,
      .ed-chapter-grid[data-count="2"],
      .ed-chapter-grid[data-count="4"] { grid-template-columns: 1fr; }
      .ed-lb-trigger,
      .ed-lb-static { grid-template-columns: 32px 1fr; }
      .ed-lb-right { grid-column: 2; justify-content: space-between; }
    }
    @media (prefers-reduced-motion: reduce) {
      .ed-flow-path { animation: none !important; }
      ::view-transition-group(ed-expand-view),
      ::view-transition-old(ed-expand-view),
      ::view-transition-new(ed-expand-view) { animation-duration: 0s !important; }
      .ed-scrolly-step.is-past .ed-scrolly-body:not(:has(.ed-scrolly-pin)) { transition: none !important; }
    }
  `;
}

/**
 * Generates Editorial Scrollytelling shell CSS (sticky header, branch-tree contents drawer,
 * light/dark mode tokens, scroll reveal, and circular scroll-progress back-to-top button).
 */
export function buildEditorialShellCss(theme: RenderedTheme): string {
  const accentLight = ensureTextContrast(theme.accent, ['#ffffff', '#fafafa'], '#111111', 4.5);
  const accentDark = ensureTextContrast(theme.accent, ['#111111', '#1c1c1c'], '#ffffff', 4.5);
  const accentLightFill = theme.accent;

  return `
    @property --ed-bg { syntax: '<color>'; inherits: true; initial-value: #ffffff; }
    @property --ed-surface { syntax: '<color>'; inherits: true; initial-value: #fafafa; }
    @property --ed-card { syntax: '<color>'; inherits: true; initial-value: #ffffff; }
    @property --ed-text { syntax: '<color>'; inherits: true; initial-value: #262626; }
    @property --ed-muted { syntax: '<color>'; inherits: true; initial-value: #595959; }
    @property --ed-rule { syntax: '<color>'; inherits: true; initial-value: rgba(38, 38, 38, 0.09); }

    :root,
    html[data-mode="light"] {
      --ed-fast: 150ms;
      --ed-base: 200ms;
      --ed-medium: 300ms;
      --ed-slow: 400ms;
      --ed-in: 700ms;
      --ed-in-step: 60ms;
      --ed-draw: 950ms;
      --ed-switch: 900ms;
      --ed-ease: cubic-bezier(0.2, 0, 0, 1);
      --ed-in-ease: cubic-bezier(0.22, 1, 0.36, 1);
      --ed-bg: #ffffff;
      --ed-shell-bg: #ffffff;
      --ed-surface: #fafafa;
      --ed-card: #ffffff;
      --ed-text: #262626;
      --ed-muted: #595959;
      --ed-rule: rgba(38, 38, 38, 0.09);
      --ed-accent: ${accentLight};
      --ed-accent-fill: ${accentLightFill};
      --bg: var(--ed-bg);
      --surface: var(--ed-card);
      --text: var(--ed-text);
      --muted: var(--ed-muted);
      --accent: var(--ed-accent);
      --primary: var(--ed-accent);
      --primary-text: var(--ed-accent);
      --tone-ok: #166534;
      --tone-warn: #9a3412;
      --tone-risk: #b91c1c;
    }

    html[data-mode="dark"] {
      --ed-bg: #111111;
      --ed-shell-bg: #111111;
      --ed-surface: #181818;
      --ed-card: #1c1c1c;
      --ed-text: #ededed;
      --ed-muted: #a6a6a6;
      --ed-rule: rgba(237, 237, 237, 0.12);
      --ed-accent: ${accentDark};
      --ed-accent-fill: ${accentDark};
      --bg: var(--ed-bg);
      --surface: var(--ed-card);
      --text: var(--ed-text);
      --muted: var(--ed-muted);
      --accent: var(--ed-accent);
      --primary: var(--ed-accent);
      --primary-text: var(--ed-accent);
      --tone-ok: #4ade80;
      --tone-warn: #facc15;
      --tone-risk: #f87171;
    }

    html, body {
      height: auto !important;
      min-height: 100%;
      overflow-x: hidden !important;
      overflow-y: auto !important;
      background: var(--ed-bg) !important;
      color: var(--ed-text);
      scroll-behavior: smooth;
      transition: background-color var(--ed-switch) var(--ed-ease), color var(--ed-switch) var(--ed-ease), border-color var(--ed-switch) var(--ed-ease);
    }

    /* Sticky 64px editorial header */
    .ed-header {
      position: sticky;
      top: 0;
      z-index: 50;
      height: 64px;
      padding: 0 clamp(16px, 4vw, 48px);
      display: grid;
      grid-template-columns: 1fr auto 1fr;
      align-items: center;
      background: color-mix(in srgb, var(--ed-bg) 86%, transparent);
      -webkit-backdrop-filter: blur(12px);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--ed-rule);
      transition: background-color var(--ed-slow) var(--ed-ease), color var(--ed-slow) var(--ed-ease), border-color var(--ed-slow) var(--ed-ease);
    }
    .ed-header[data-over-portal="true"] {
      background: rgba(8, 12, 22, 0.72);
      color: #f8fafc;
      border-bottom-color: rgba(255, 255, 255, 0.14);
    }
    .ed-header[data-over-portal="true"] .ed-brand { color: #f8fafc; }
    .ed-header[data-over-portal="true"] .ed-pill-btn {
      background: rgba(255, 255, 255, 0.08);
      border-color: rgba(255, 255, 255, 0.2);
      color: #f8fafc;
    }
    .ed-header-left { display: flex; align-items: center; gap: 10px; justify-self: start; }
    .ed-brand {
      justify-self: center;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-heading);
      font-weight: 700;
      font-size: 16px;
      letter-spacing: -0.01em;
      color: var(--ed-text);
    }
    .ed-brand-mark { width: 10px; height: 10px; border-radius: 3px; background: var(--ed-accent-fill); display: inline-block; }
    .ed-header-right { justify-self: end; display: flex; align-items: center; gap: 8px; }
    .ed-pill-btn {
      height: 34px;
      padding: 0 12px;
      border-radius: 999px;
      border: 1px solid var(--ed-rule);
      background: var(--ed-surface);
      color: var(--ed-text);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .ed-pill-btn:hover { border-color: var(--ed-accent); }
    .ed-pill-btn:focus-visible,
    .ed-drawer-item:focus-visible,
    .ed-back-top:focus-visible { outline: 2px solid var(--ed-accent); outline-offset: 2px; }

    /* Slide-over branch-tree Contents Drawer */
    .ed-drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 55;
      background: rgba(0, 0, 0, 0.36);
      display: none;
    }
    .ed-drawer-backdrop.open { display: block; }
    .ed-drawer {
      position: fixed;
      top: 0;
      left: 0;
      bottom: 0;
      width: min(340px, 86vw);
      z-index: 57;
      background: var(--ed-bg);
      color: var(--ed-text);
      border-right: 1px solid var(--ed-rule);
      padding: 20px 22px;
      overflow-y: auto;
      transform: translateX(-100%);
      transition: transform 240ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .ed-drawer.open { transform: translateX(0); }
    .ed-drawer-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--ed-rule);
      margin-bottom: 14px;
    }
    .ed-drawer-kicker {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: var(--ed-muted);
      margin-bottom: 10px;
    }
    .ed-drawer-group { margin-bottom: 16px; }
    .ed-drawer-chap {
      font-family: Consolas, ui-monospace, monospace;
      font-size: 12px;
      font-weight: 700;
      color: var(--ed-accent);
      margin-bottom: 6px;
    }
    .ed-drawer-branch {
      border-left: 1px solid var(--ed-rule);
      margin-left: 6px;
      padding-left: 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .ed-drawer-item {
      border: 0;
      background: transparent;
      color: var(--ed-muted);
      text-align: left;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 13.5px;
      cursor: pointer;
      position: relative;
    }
    .ed-drawer-item::before {
      content: '';
      position: absolute;
      left: -13px;
      top: 50%;
      width: 9px;
      height: 1px;
      background: var(--ed-rule);
    }
    .ed-drawer-item:hover,
    .ed-drawer-item.is-active {
      color: var(--ed-text);
      background: color-mix(in srgb, var(--ed-accent) 10%, transparent);
      font-weight: 600;
    }

    /* Editorial Sections Spine */
    .ed-main { width: 100%; }
    .ed-section {
      width: 100%;
      border-bottom: 1px solid var(--ed-rule);
      position: relative;
    }
    .ed-section-inner {
      max-width: 1080px;
      margin: 0 auto;
      padding: clamp(52px, 6.5vw, 88px) clamp(20px, 4vw, 48px);
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .ed-section.ed-reveal {
      opacity: 0;
      transform: translateY(18px);
      transition: opacity var(--ed-in) var(--ed-in-ease), transform var(--ed-in) var(--ed-in-ease);
    }
    .ed-section.ed-reveal.ed-visible {
      opacity: 1;
      transform: none;
    }
    .ed-section.ed-reveal .anim-item {
      opacity: 0;
      transform: translateY(14px);
    }
    .ed-section.ed-visible .anim-item {
      opacity: 1;
      transform: none;
      transition:
        opacity var(--ed-in) var(--ed-in-ease) calc(var(--stagger-index, 0) * var(--ed-in-step)),
        transform var(--ed-in) var(--ed-in-ease) calc(var(--stagger-index, 0) * var(--ed-in-step));
    }
    .ed-section.ed-reveal .ed-chart-line {
      stroke-dasharray: 100;
      stroke-dashoffset: 100;
    }
    .ed-section.ed-visible .ed-chart-line {
      stroke-dasharray: 100;
      stroke-dashoffset: 0;
      transition: stroke-dashoffset var(--ed-draw) cubic-bezier(0.4, 0, 0.2, 1);
    }
    .ed-section:not([data-portal]) {
      transition: background-color var(--ed-switch) var(--ed-ease), color var(--ed-switch) var(--ed-ease), border-color var(--ed-switch) var(--ed-ease);
    }
    .ed-section .slide-title,
    .ed-section .hero-title { font-size: clamp(28px, 3.2vw, 40px); letter-spacing: -0.02em; }
    .ed-section .slide-subtitle,
    .ed-section .hero-subtitle { font-size: 16.5px; max-width: 720px; }
    .ed-section .card {
      background: var(--ed-card);
      border: 1px solid var(--ed-rule);
      box-shadow: none;
      border-radius: 10px;
    }
    .ed-section[data-portal] .card {
      background: var(--portal-surface, rgba(255, 255, 255, 0.06));
      border-color: var(--portal-rule, rgba(255, 255, 255, 0.16));
    }
    .ed-section-meta {
      display: flex;
      justify-content: space-between;
      font-family: Consolas, ui-monospace, monospace;
      font-size: 11.5px;
      color: var(--ed-muted);
      margin-top: 8px;
    }

    /* Keep non-portal SVG charts readable when user toggles dark mode live */
    html[data-mode="dark"] .ed-section:not([data-portal]) .chart-svg text { fill: var(--ed-text); }
    html[data-mode="dark"] .ed-section:not([data-portal]) .chart-svg circle[fill="#ffffff"],
    html[data-mode="dark"] .ed-section:not([data-portal]) .chart-svg circle[fill="#fafafa"],
    html[data-mode="dark"] .ed-section:not([data-portal]) .chart-svg circle[fill="#FFFFFF"] { fill: var(--ed-card); }

    /* Floating circular Back-to-Top with progress ring */
    .ed-back-top {
      position: fixed;
      right: 22px;
      bottom: 22px;
      z-index: 45;
      width: 46px;
      height: 46px;
      border-radius: 999px;
      border: 1px solid var(--ed-rule);
      background: var(--ed-card);
      color: var(--ed-text);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.16);
      cursor: pointer;
      display: grid;
      place-items: center;
      padding: 0;
      transition: transform var(--ed-base) var(--ed-ease);
    }
    .ed-back-top[data-over-player="true"] {
      transform: translateY(-64px);
    }
    .ed-back-top svg.ed-ring { position: absolute; inset: 0; width: 46px; height: 46px; transform: rotate(-90deg); }
    .ed-ring-track { fill: none; stroke: var(--ed-rule); stroke-width: 2.5; }
    .ed-ring-prog { fill: none; stroke: var(--ed-accent-fill); stroke-width: 2.5; stroke-linecap: round; }

    @media (prefers-reduced-motion: reduce) {
      :root { --ed-in: 0ms; --ed-in-step: 0ms; --ed-draw: 0ms; --ed-switch: 0ms; }
      html, body { scroll-behavior: auto; transition: none !important; }
      .ed-section.ed-reveal, .ed-section .anim-item { opacity: 1 !important; transform: none !important; transition: none !important; }
      .ed-section .ed-chart-line { stroke-dashoffset: 0 !important; transition: none !important; }
      .ed-drawer { transition: none !important; }
      .ed-back-top { transition: none !important; }
    }

    @media print {
      .ed-header, .ed-drawer, .ed-drawer-backdrop, .ed-back-top, .ed-expand-modal { display: none !important; }
      .ed-section, .ed-section .anim-item { opacity: 1 !important; transform: none !important; transition: none !important; break-inside: avoid; }
      .ed-section .ed-chart-line { stroke-dashoffset: 0 !important; }
    }
  `;
}
