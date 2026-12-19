import { contrastRatio, ensureTextContrast } from '../../../core/color.js';
import { renderInlineHtml } from '../../../core/rich-text.js';
import type {
  ChapterIcon,
  FlowStreamSpec,
  GlyphHeroSpec,
  LeaderboardSpec,
  PortalThemeSpec,
  SlideSpec,
  SlideViewItem,
  TimelineScrubberSpec,
} from '../../../types/deck.js';
import { escapeHtml, renderChartSvg } from '../chart-svg.js';
import { sanitizeCssValue } from '../motion-css.js';
import { renderTableMarkup } from './data.js';
import { morphAttr } from './narrative.js';
import type { HtmlLayoutRegistry, HtmlSlideContext } from './registry.js';

export interface ResolvedPortalTheme {
  preset: NonNullable<PortalThemeSpec['preset']>;
  bg: string;
  backgroundCss: string;
  text: string;
  muted: string;
  accent: string;
  rule: string;
  surface: string;
  motif: 'none' | 'dots' | 'pitch-arc' | 'stars';
  horizonBlend: boolean;
}

const PORTAL_PRESETS: Record<
  Exclude<NonNullable<PortalThemeSpec['preset']>, 'custom'>,
  Omit<ResolvedPortalTheme, 'preset' | 'horizonBlend'>
> = {
  'dot-matrix-navy': {
    bg: '#071630',
    backgroundCss: '#071630',
    text: '#f8fafc',
    muted: 'rgba(248, 250, 252, 0.78)',
    accent: '#ff7a3d',
    rule: 'rgba(255, 255, 255, 0.16)',
    surface: 'rgba(255, 255, 255, 0.06)',
    motif: 'dots',
  },
  'pitch-horizon': {
    bg: '#1a4221',
    backgroundCss: '#1a4221',
    text: '#ffffff',
    muted: 'rgba(255, 255, 255, 0.84)',
    accent: '#ff8a4c',
    rule: 'rgba(255, 255, 255, 0.18)',
    surface: 'rgba(255, 255, 255, 0.08)',
    motif: 'pitch-arc',
  },
  'starfield-cosmos': {
    bg: '#070919',
    backgroundCss:
      'radial-gradient(140% 24% at 50% 110%, rgba(255,140,80,0.22), transparent 72%), linear-gradient(180deg, #04050f 0%, #070919 45%, #0e1029 68%, #16153a 84%, #2d1e48 100%)',
    text: '#f5f3ff',
    muted: 'rgba(232, 226, 255, 0.80)',
    accent: '#ff8a4c',
    rule: 'rgba(255, 255, 255, 0.16)',
    surface: 'rgba(255, 255, 255, 0.07)',
    motif: 'stars',
  },
  'sunset-gradient': {
    bg: '#3f45c6',
    backgroundCss:
      'linear-gradient(168deg, #1d3fcf 0%, #4e46c4 30%, #8a51b6 62%, #c95aa9 86%, #df5298 100%)',
    text: '#ffffff',
    muted: 'rgba(255, 255, 255, 0.88)',
    accent: '#fde047',
    rule: 'rgba(255, 255, 255, 0.22)',
    surface: 'rgba(10, 14, 32, 0.34)',
    motif: 'none',
  },
  'obsidian-grid': {
    bg: '#0d0f14',
    backgroundCss: '#0d0f14',
    text: '#f4f4f5',
    muted: 'rgba(228, 228, 231, 0.80)',
    accent: '#ff7a3d',
    rule: 'rgba(255, 255, 255, 0.14)',
    surface: 'rgba(255, 255, 255, 0.06)',
    motif: 'dots',
  },
};

/**
 * Resolves a per-slide Thematic Portal theme with sanitized CSS custom properties and AA contrast checks.
 */
export function resolvePortalStyles(portal: PortalThemeSpec): ResolvedPortalTheme {
  const preset = portal.preset ?? 'dot-matrix-navy';
  const base =
    preset === 'custom'
      ? PORTAL_PRESETS['obsidian-grid']
      : PORTAL_PRESETS[preset];

  const bg = portal.background ? sanitizeCssValue(portal.background, base.bg) : base.bg;
  const gradient = portal.gradient ? sanitizeCssValue(portal.gradient, '') : '';
  const backgroundCss = gradient || (portal.background ? bg : base.backgroundCss);
  const rawText = portal.text ? sanitizeCssValue(portal.text, base.text) : base.text;
  const text = /^#[0-9a-fA-F]{6}$/.test(bg) && /^#[0-9a-fA-F]{6}$/.test(rawText)
    ? ensureTextContrast(rawText, [bg], contrastRatio('#FFFFFF', bg) >= 4.5 ? '#FFFFFF' : '#111111', 4.5)
    : rawText;
  const muted = portal.muted ? sanitizeCssValue(portal.muted, base.muted) : base.muted;
  const rawAccent = portal.accent ? sanitizeCssValue(portal.accent, base.accent) : base.accent;
  const accent = /^#[0-9a-fA-F]{6}$/.test(bg) && /^#[0-9a-fA-F]{6}$/.test(rawAccent)
    ? ensureTextContrast(rawAccent, [bg], text, 4.5)
    : rawAccent;

  return {
    preset,
    bg,
    backgroundCss,
    text,
    muted,
    accent,
    rule: base.rule,
    surface: base.surface,
    motif: portal.motif ?? base.motif,
    horizonBlend: Boolean(portal.horizonBlend),
  };
}

// 5x7 crisp bitmap glyphs for generative data-token typography
const GLYPH_FONT_5X7: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '%': ['11001', '11010', '00100', '00100', '01011', '10011', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

const DEFAULT_GLYPH_TOKENS = [
  '1.1.1.1',
  '2606:4700::',
  '104.18.8.19',
  '2405::85',
  '198.41.212.97',
  '172.64.155.8',
  '2a06:98c1::',
  '1.0.0.1',
];

/**
 * Generates an inline SVG where oversized characters are constructed from domain-specific monospace tokens.
 */
export function renderGlyphHeroSvg(
  spec: GlyphHeroSpec,
  fallbackTitle: string,
  accentHex: string,
): string {
  const rawText = (spec.text || fallbackTitle).toUpperCase().slice(0, 12);
  const chars = Array.from(rawText);
  const tokens = spec.tokens && spec.tokens.length > 0 ? spec.tokens : DEFAULT_GLYPH_TOKENS;
  const accent = sanitizeCssValue(spec.accent ?? accentHex, '#ff7a3d');

  const cellW = 46;
  const cellH = 30;
  const charGap = 34;
  const charCols = 5;
  const charRows = 7;
  const charWidth = charCols * cellW;
  const totalW = Math.max(420, chars.length * charWidth + Math.max(0, chars.length - 1) * charGap + 36);
  const totalH = charRows * cellH + 28;

  const nodes: string[] = [];
  let tokenIdx = 0;

  chars.forEach((ch, cIdx) => {
    const bitmap = GLYPH_FONT_5X7[ch] ?? GLYPH_FONT_5X7[' ']!;
    const baseX = 18 + cIdx * (charWidth + charGap);
    for (let row = 0; row < charRows; row += 1) {
      const line = bitmap[row] ?? '00000';
      for (let col = 0; col < charCols; col += 1) {
        if (line[col] !== '1') continue;
        const tok = tokens[tokenIdx % tokens.length]!;
        const x = baseX + col * cellW + cellW / 2;
        const y = 18 + row * cellH + cellH / 2 + 2;
        const op = (0.62 + ((tokenIdx * 17) % 38) / 100).toFixed(2);
        const fill = tokenIdx % 5 === 0 ? '#fbad41' : accent;
        const label = tok.length > 9 ? tok.slice(0, 9) : tok;
        nodes.push(
          `<text x="${x}" y="${y}" text-anchor="middle" fill="${escapeHtml(fill)}" fill-opacity="${op}" font-family="Consolas, ui-monospace, monospace" font-size="6.4" font-weight="700">${escapeHtml(label)}</text>`,
        );
        tokenIdx += 1;
      }
    }
  });

  return `<svg class="ed-glyph-svg" viewBox="0 0 ${totalW} ${totalH}" role="img" aria-label="${escapeHtml(rawText)}">
    ${nodes.join('')}
  </svg>`;
}

/**
 * Minimal geometric editorial icons inspired by Cloudflare Radar chapter cards.
 */
export function renderChapterIconSvg(icon: ChapterIcon = 'web'): string {
  const s = 'stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const body = (() => {
    switch (icon) {
      case 'bot':
        return `<rect x="7" y="10" width="18" height="14" rx="3" ${s}/><circle cx="13" cy="17" r="1.5" fill="var(--ed-accent, #ff5e1f)"/><circle cx="19" cy="17" r="1.5" fill="currentColor"/><path d="M16 6v4M12 6h8" ${s}/>`;
      case 'network':
        return `<circle cx="8" cy="16" r="2.5" ${s}/><circle cx="24" cy="9" r="2.5" ${s}/><circle cx="24" cy="23" r="2.5" fill="var(--ed-accent, #ff5e1f)" stroke="var(--ed-accent, #ff5e1f)" stroke-width="1.5"/><path d="M10.4 14.8l11.2-4.6M10.4 17.2l11.2 4.6" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.5 2.5"/>`;
      case 'shield':
        return `<path d="M16 4l9 3.5V15c0 5.5-3.8 9.8-9 12-5.2-2.2-9-6.5-9-12V7.5L16 4z" ${s}/><path d="M12.5 16l2.5 2.5 4.8-5" stroke="var(--ed-accent, #ff5e1f)" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      case 'bolt':
        return `<rect x="5" y="5" width="22" height="22" rx="4" ${s}/><path d="M17.5 8.5L11.5 17h4.5l-1.5 6.5 6-8.5h-4.5l1.5-6.5z" fill="var(--ed-accent, #ff5e1f)"/>`;
      case 'globe':
        return `<circle cx="16" cy="16" r="10.5" ${s}/><ellipse cx="16" cy="16" rx="4.5" ry="10.5" ${s}/><path d="M6 16h20M16 5.5v21" stroke="var(--ed-accent, #ff5e1f)" stroke-width="1.3" opacity="0.8"/>`;
      case 'chart':
        return `<path d="M6 25h20M9 22v-6M16 22V10M23 22v-9" ${s}/><circle cx="16" cy="10" r="2.2" fill="var(--ed-accent, #ff5e1f)"/>`;
      case 'layers':
        return `<path d="M16 6l10 5-10 5-10-5 10-5z" fill="var(--ed-accent, #ff5e1f)" fill-opacity="0.22" stroke="var(--ed-accent, #ff5e1f)" stroke-width="1.5"/><path d="M6 16l10 5 10-5M6 21l10 5 10-5" ${s}/>`;
      case 'spark':
        return `<path d="M16 5l2.5 8.5L27 16l-8.5 2.5L16 27l-2.5-8.5L5 16l8.5-2.5L16 5z" ${s}/><circle cx="16" cy="16" r="2" fill="var(--ed-accent, #ff5e1f)"/>`;
      case 'cpu':
        return `<rect x="9" y="9" width="14" height="14" rx="2" ${s}/><rect x="13" y="13" width="6" height="6" fill="var(--ed-accent, #ff5e1f)"/><path d="M12 5v4M20 5v4M12 23v4M20 23v4M5 12h4M5 20h4M23 12h4M23 20h4" ${s}/>`;
      case 'web':
      default:
        return `<rect x="7" y="5" width="18" height="22" rx="3" ${s}/><path d="M11 11h10M11 16h6" ${s}/><circle cx="20" cy="19" r="2.5" fill="var(--ed-accent, #ff5e1f)"/>`;
    }
  })();
  return `<svg class="ed-chapter-icon" width="38" height="38" viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
}

/**
 * Renders standardized Cloudflare-style module header + (i) methodology popover + expand toggle.
 */
export function renderDataModuleHeader(
  slide: SlideSpec,
  language: 'en' | 'vi',
  nextStagger: () => string,
  hasExpandableContent = false,
): string {
  const isVi = language === 'vi';
  const methodLabel = isVi ? 'Phương pháp & nguồn' : 'Methodology';
  const expandLabel = isVi ? 'Phóng to' : 'Expand view';
  const pngLabel = isVi ? 'Tải ảnh PNG' : 'Export PNG';
  const hasChrome = Boolean(slide.methodology) || hasExpandableContent;

  const chromeHtml = hasChrome
    ? `<div class="ed-chrome" role="group" aria-label="${escapeHtml(isVi ? 'Công cụ biểu đồ' : 'Module controls')}">
        ${
          slide.methodology
            ? `<button type="button" class="ed-icon-btn ed-method-btn" aria-expanded="false" title="${escapeHtml(methodLabel)}" aria-label="${escapeHtml(methodLabel)}">i</button>`
            : ''
        }
        ${
          hasExpandableContent
            ? `<button type="button" class="ed-icon-btn ed-png-btn" title="${escapeHtml(pngLabel)}" aria-label="${escapeHtml(pngLabel)}">&#x2913;</button><button type="button" class="ed-icon-btn ed-expand-btn" title="${escapeHtml(expandLabel)}" aria-label="${escapeHtml(expandLabel)}">&#x26F6;</button>`
            : ''
        }
      </div>`
    : '';

  const methodPanel = slide.methodology
    ? `<div class="ed-method-popover" hidden>
        <strong>${escapeHtml(methodLabel)}:</strong> ${renderInlineHtml(slide.methodology, escapeHtml)}
      </div>`
    : '';

  return `<header class="slide-header ed-module-header parallax-mid">
    ${slide.kicker ? `<div class="kicker anim-item" style="${nextStagger()}">${escapeHtml(slide.kicker)}</div>` : ''}
    <div class="ed-title-row">
      <h2 class="slide-title anim-item" style="${nextStagger()}"${morphAttr(slide.morphId)}>${renderInlineHtml(slide.title, escapeHtml)}</h2>
      ${chromeHtml}
    </div>
    ${methodPanel}
    ${slide.subtitle ? `<p class="slide-subtitle anim-item" style="${nextStagger()}">${renderInlineHtml(slide.subtitle, escapeHtml)}</p>` : ''}
  </header>`;
}

export function renderFlowStreamBody(spec: FlowStreamSpec): string {
  const streams = spec.streams;
  const totalRows = streams.length;
  const svgH = Math.max(200, totalRows * 42 + 24);
  const srcX = 112;
  const srcY = svgH / 2;
  const endX = 468;

  const paths = streams
    .map((item, idx) => {
      const targetY = 26 + idx * ((svgH - 52) / Math.max(1, totalRows - 1));
      const c1x = srcX + 145;
      const c2x = endX - 135;
      const isLeft = item.group === 'left';
      const stroke = isLeft ? 'var(--ed-accent, #ff5e1f)' : 'var(--ed-muted, #707070)';
      const strokeW = Math.min(4.2, Math.max(1.8, (item.weight ?? 1) * 1.6));
      const delay = (idx * 0.25).toFixed(2);
      const baseDur = isLeft ? 1.1 : 2.0;
      const dur = Math.max(0.75, Math.min(2.8, baseDur - ((item.weight ?? 1) - 1) * 0.14)).toFixed(2);
      const badgeFill = isLeft ? 'var(--ed-accent, #ff5e1f)' : 'var(--ed-muted, #707070)';
      return `<path class="ed-flow-path" d="M ${srcX} ${srcY} C ${c1x} ${srcY}, ${c2x} ${targetY}, ${endX} ${targetY}" stroke="${stroke}" stroke-width="${strokeW.toFixed(1)}" style="animation-duration:${dur}s;animation-delay:-${delay}s" fill="none"/>
        <circle cx="${endX + 10}" cy="${targetY}" r="4.5" fill="${badgeFill}"/>
        <text x="${endX + 22}" y="${targetY + 4}" fill="currentColor" font-size="12.5" font-weight="600">${escapeHtml(item.label)}</text>`;
    })
    .join('');

  const srcBox = `<rect x="8" y="${srcY - 34}" width="104" height="68" rx="10" fill="var(--ed-surface, var(--surface))" stroke="var(--ed-rule, rgba(128,128,128,0.28))"/>
    <text x="60" y="${srcY + 4}" text-anchor="middle" fill="currentColor" font-family="Consolas, ui-monospace, monospace" font-size="11.5" font-weight="700">${escapeHtml(spec.sourceLabel ?? 'STREAM')}</text>`;

  const renderCounter = (c: FlowStreamSpec['leftCounter'], isPrimary: boolean) =>
    `<div class="ed-flow-counter ${isPrimary ? 'is-primary' : 'is-secondary'}">
      <div class="ed-flow-num" data-count-to="${c.value}" data-count-suffix="${escapeHtml(c.suffix ?? '')}">${escapeHtml(c.value.toLocaleString('en-US'))}${escapeHtml(c.suffix ?? '')}</div>
      <div class="ed-flow-lbl"><span class="ed-dot"></span>${escapeHtml(c.label)}</div>
    </div>`;

  return `<div class="ed-flow-wrap card" data-flow-wrap data-onscreen="false">
    <div class="ed-flow-counters">
      ${renderCounter(spec.leftCounter, true)}
      ${renderCounter(spec.rightCounter, false)}
    </div>
    <svg class="ed-flow-svg" viewBox="0 0 640 ${svgH}" role="img" aria-label="${escapeHtml(spec.sourceLabel ?? 'Flow stream diagram')}">
      ${srcBox}
      ${paths}
    </svg>
  </div>`;
}

function renderSparklineSvg(values: number[]): string {
  if (values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const w = 220;
  const h = 44;
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * (w - 12) + 6;
      const y = h - 6 - ((v - min) / span) * (h - 12);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return `<svg class="ed-sparkline" viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <polyline fill="none" stroke="var(--ed-accent, #ff5e1f)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${pts}"/>
  </svg>`;
}

export function renderLeaderboardBody(spec: LeaderboardSpec, language: 'en' | 'vi'): string {
  const hint =
    spec.hint ??
    (language === 'vi'
      ? 'Nhấp vào một dòng để xem diễn biến chi tiết.'
      : 'Select a row to inspect its trend details.');
  const hasAnyDetail = spec.items.some((item) => Boolean(item.detail || (item.sparkline && item.sparkline.length >= 2)));

  const rows = spec.items
    .map((item, idx) => {
      const rank = item.rank ?? String(idx + 1).padStart(2, '0');
      const expandable = Boolean(item.detail || (item.sparkline && item.sparkline.length >= 2));
      const sparkHtml = item.sparkline && item.sparkline.length >= 2 ? renderSparklineSvg(item.sparkline) : '';
      const deltaHtml = item.delta ? `<span class="ed-lb-delta">${escapeHtml(item.delta)}</span>` : '';
      const detailBlock = expandable
        ? `<div class="ed-lb-detail" hidden>
            ${sparkHtml}
            ${item.detail ? `<p class="ed-lb-detail-text">${renderInlineHtml(item.detail, escapeHtml)}</p>` : ''}
          </div>`
        : '';

      if (expandable) {
        return `<div class="ed-lb-row is-expandable">
          <button type="button" class="ed-lb-trigger" aria-expanded="false">
            <span class="ed-lb-rank">${escapeHtml(rank)}</span>
            <span class="ed-lb-main">
              <span class="ed-lb-title">${renderInlineHtml(item.title, escapeHtml)}</span>
              ${item.subtitle ? `<span class="ed-lb-sub">${escapeHtml(item.subtitle)}</span>` : ''}
            </span>
            <span class="ed-lb-right">
              ${item.meta ? `<span class="ed-lb-meta">${escapeHtml(item.meta)}</span>` : ''}
              <span class="ed-lb-metric">${escapeHtml(item.metric)}${deltaHtml}</span>
            </span>
          </button>
          ${detailBlock}
        </div>`;
      }

      return `<div class="ed-lb-row">
        <div class="ed-lb-static">
          <span class="ed-lb-rank">${escapeHtml(rank)}</span>
          <span class="ed-lb-main">
            <span class="ed-lb-title">${renderInlineHtml(item.title, escapeHtml)}</span>
            ${item.subtitle ? `<span class="ed-lb-sub">${escapeHtml(item.subtitle)}</span>` : ''}
          </span>
          <span class="ed-lb-right">
            ${item.meta ? `<span class="ed-lb-meta">${escapeHtml(item.meta)}</span>` : ''}
            <span class="ed-lb-metric">${escapeHtml(item.metric)}${deltaHtml}</span>
          </span>
        </div>
      </div>`;
    })
    .join('');

  return `<div class="ed-lb-wrap card">
    ${hasAnyDetail ? `<div class="ed-lb-hint">${escapeHtml(hint)}</div>` : ''}
    <div class="ed-lb-list">${rows}</div>
  </div>`;
}

const SCRUBBER_COLORS = ['#991b1b', '#d97706', '#f59e0b', '#0284c7', '#475569'];

export function renderTimelineScrubberBody(spec: TimelineScrubberSpec, language: 'en' | 'vi'): string {
  const isVi = language === 'vi';
  const frames = spec.frames;
  const maxTotal = Math.max(
    1,
    ...frames.map((f) => f.values.reduce((acc, v) => acc + v, 0)),
  );
  const seriesColors = spec.series.map(
    (s, i) => sanitizeCssValue(s.color ?? SCRUBBER_COLORS[i % SCRUBBER_COLORS.length]!, '#ff5e1f'),
  );

  const legend = spec.series
    .map(
      (s, i) =>
        `<span class="ed-scrub-legend-item"><i style="background:${escapeHtml(seriesColors[i]!)}"></i>${escapeHtml(s.name)}</span>`,
    )
    .join('');

  const bars = frames
    .map((f, fIdx) => {
      const segs = f.values
        .map((v, sIdx) => {
          const pct = Math.max(0, (v / maxTotal) * 100);
          return `<span class="ed-scrub-seg" style="height:${pct.toFixed(2)}%;background:${escapeHtml(seriesColors[sIdx % seriesColors.length]!)};"></span>`;
        })
        .join('');
      const isLast = fIdx === frames.length - 1;
      const showLabel = frames.length <= 10 || fIdx === 0 || isLast || fIdx % Math.ceil(frames.length / 6) === 0;
      return `<button type="button" class="ed-scrub-col is-active" data-frame-idx="${fIdx}" aria-label="${escapeHtml(f.label)}">
        <span class="ed-scrub-stack">${segs}</span>
        <span class="ed-scrub-xlbl">${showLabel ? escapeHtml(f.label) : ''}</span>
      </button>`;
    })
    .join('');

  const waypoints = frames
    .filter((_, idx) => frames.length <= 8 || idx === 0 || idx === frames.length - 1 || idx % Math.ceil(frames.length / 5) === 0)
    .map((f) => {
      const idx = frames.indexOf(f);
      return `<button type="button" class="ed-scrub-wp" data-frame-idx="${idx}">${escapeHtml(f.label)}</button>`;
    })
    .join('');

  const lastIdx = frames.length - 1;
  const lastFrame = frames[lastIdx]!;
  const lastTotal = lastFrame.values.reduce((a, b) => a + b, 0);
  const unitStr = spec.unit ? ` ${spec.unit}` : '';

  const framesData = escapeHtml(
    JSON.stringify(
      frames.map((f) => ({
        label: f.label,
        highlight: f.highlight ?? '',
        caption: f.caption ?? '',
        total: `${f.values.reduce((a, b) => a + b, 0).toLocaleString('en-US')}${unitStr}`,
      })),
    ),
  );

  return `<div class="ed-scrubber card" data-ed-scrubber data-frames="${framesData}" data-active-frame="${lastIdx}">
    <div class="ed-scrub-legend">${legend}</div>
    <div class="ed-scrub-bars">${bars}</div>
    <div class="ed-scrub-controls">
      <button type="button" class="ed-scrub-play" aria-label="${escapeHtml(isVi ? 'Phát / Tạm dừng' : 'Play / Pause')}">&#9654;</button>
      <input type="range" class="ed-scrub-range" min="0" max="${lastIdx}" value="${lastIdx}" aria-label="${escapeHtml(isVi ? 'Mốc thời gian' : 'Timeline frame')}" />
      <div class="ed-scrub-waypoints">${waypoints}</div>
    </div>
    <div class="ed-scrub-readout">
      <strong class="ed-scrub-readout-title">${escapeHtml(lastFrame.label)} &mdash; ${escapeHtml(lastTotal.toLocaleString('en-US'))}${escapeHtml(unitStr)}</strong>
      ${lastFrame.highlight ? `<span class="ed-scrub-badge">${escapeHtml(lastFrame.highlight)}</span>` : ''}
      ${lastFrame.caption ? `<p class="ed-scrub-caption">${escapeHtml(lastFrame.caption)}</p>` : `<p class="ed-scrub-caption"></p>`}
    </div>
  </div>`;
}

function renderViewItemPayload(view: SlideViewItem, ctx: HtmlSlideContext): string {
  const { theme, language } = ctx;
  const parts: string[] = [];
  if (view.caption) {
    parts.push(`<p class="ed-view-caption">${renderInlineHtml(view.caption, escapeHtml)}</p>`);
  }
  if (view.chart) {
    parts.push(
      `<div class="card chart-card">${renderChartSvg(view.chart, {
        primary: theme.primary,
        accent: theme.accent,
        text: theme.text,
        muted: theme.muted,
        surface: theme.surface,
      }, language)}</div>`,
    );
  }
  if (view.table) {
    parts.push(`<div class="card table-wrap">${renderTableMarkup(view.table)}</div>`);
  }
  if (view.leaderboard) {
    parts.push(renderLeaderboardBody(view.leaderboard, language));
  }
  if (view.flowStream) {
    parts.push(renderFlowStreamBody(view.flowStream));
  }
  if (view.timelineScrubber) {
    parts.push(renderTimelineScrubberBody(view.timelineScrubber, language));
  }
  return parts.join('');
}

/**
 * Renders Cloudflare-style segmented pill tabs (`views[]`) with accessible tabpanels.
 */
export function renderViewsTabs(views: SlideViewItem[], ctx: HtmlSlideContext): string {
  const tabsHtml = views
    .map(
      (v, i) =>
        `<button type="button" class="ed-tab${i === 0 ? ' is-active' : ''}" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" data-tab-idx="${i}">${escapeHtml(v.label)}</button>`,
    )
    .join('');

  const panelsHtml = views
    .map(
      (v, i) =>
        `<div class="ed-tab-panel${i === 0 ? ' is-active' : ''}" role="tabpanel" data-panel-idx="${i}"${i === 0 ? '' : ' hidden'}>${renderViewItemPayload(v, ctx)}</div>`,
    )
    .join('');

  return `<div class="ed-tabs-module" data-ed-tabs>
    <div class="ed-tablist" role="tablist">${tabsHtml}</div>
    <div class="ed-tab-panels">${panelsHtml}</div>
  </div>`;
}

/**
 * Renders a full multi-view slide body when `slide.views` is supplied.
 */
export function renderSlideViewsBody(ctx: HtmlSlideContext): string {
  const { slide, language, nextStagger } = ctx;
  const views = slide.views ?? [];
  return `${renderDataModuleHeader(slide, language, nextStagger, true)}${renderViewsTabs(views, ctx)}`;
}

export function registerEditorialLayouts(registry: HtmlLayoutRegistry): void {
  registry.register('glyph-hero', (ctx) => {
    const { slide, theme, language, nextStagger } = ctx;
    const spec: GlyphHeroSpec = slide.glyphHero ?? { text: slide.title.slice(0, 8) };
    const portalAccent = slide.portal ? resolvePortalStyles(slide.portal).accent : theme.accent;
    const svg = renderGlyphHeroSvg(spec, slide.title, portalAccent);
    const scrollHint = spec.scrollHint ?? (language === 'vi' ? 'CUỘN XUỐNG' : 'SCROLL');

    return `<div class="ed-glyph-hero">
      ${slide.kicker ? `<div class="kicker anim-item" style="${nextStagger()}">${escapeHtml(slide.kicker)}</div>` : ''}
      <h1 class="ed-glyph-heading anim-item" style="${nextStagger()}"${morphAttr(slide.morphId)}>${renderInlineHtml(slide.title, escapeHtml)}</h1>
      <div class="ed-glyph-stage anim-item" style="${nextStagger()}">${svg}</div>
      ${slide.subtitle ? `<p class="ed-glyph-sub anim-item" style="${nextStagger()}">${renderInlineHtml(slide.subtitle, escapeHtml)}</p>` : ''}
      <div class="ed-scroll-cue anim-item" style="${nextStagger()}" aria-hidden="true"><span>${escapeHtml(scrollHint)}</span><span>&darr;</span></div>
    </div>`;
  });

  registry.register('chapter-grid', (ctx) => {
    const { slide, nextStagger } = ctx;
    const items = slide.chapters ?? [];
    const cardsHtml = items
      .map((item, idx) => {
        const jumpAttr =
          item.targetSlide !== undefined
            ? ` data-jump-target="${escapeHtml(String(item.targetSlide))}"`
            : '';
        const iconHtml = renderChapterIconSvg(item.icon ?? 'web');
        const inner = `${iconHtml}
          <div class="ed-chapter-head">
            <span class="ed-chapter-num">${escapeHtml(item.number)}</span>
            <span class="ed-chapter-title">${escapeHtml(item.title)}</span>
          </div>
          <p class="ed-chapter-sum">${renderInlineHtml(item.summary, escapeHtml)}</p>`;
        return item.targetSlide !== undefined
          ? `<button type="button" class="ed-chapter-card anim-item" style="${nextStagger()}"${jumpAttr}>${inner}</button>`
          : `<div class="ed-chapter-card anim-item" style="${nextStagger()}" data-item-idx="${idx}">${inner}</div>`;
      })
      .join('');

    return `${renderDataModuleHeader(slide, ctx.language, nextStagger, false)}
      <div class="ed-chapter-grid" data-count="${items.length}">${cardsHtml}</div>`;
  });

  registry.register('flow-stream', (ctx) => {
    const { slide, language, nextStagger } = ctx;
    const body = slide.flowStream
      ? renderFlowStreamBody(slide.flowStream)
      : `<div class="card"><p class="slide-subtitle">${escapeHtml(slide.subtitle ?? slide.title)}</p></div>`;
    return `${renderDataModuleHeader(slide, language, nextStagger, Boolean(slide.flowStream))}
      <div class="ed-module-body anim-item" style="${nextStagger()}">${body}</div>`;
  });

  registry.register('leaderboard', (ctx) => {
    const { slide, language, nextStagger } = ctx;
    const body = slide.leaderboard
      ? renderLeaderboardBody(slide.leaderboard, language)
      : '';
    return `${renderDataModuleHeader(slide, language, nextStagger, Boolean(slide.leaderboard))}
      <div class="ed-module-body anim-item" style="${nextStagger()}">${body}</div>`;
  });

  registry.register('timeline-scrubber', (ctx) => {
    const { slide, language, nextStagger } = ctx;
    const body = slide.timelineScrubber
      ? renderTimelineScrubberBody(slide.timelineScrubber, language)
      : '';
    return `${renderDataModuleHeader(slide, language, nextStagger, Boolean(slide.timelineScrubber))}
      <div class="ed-module-body anim-item" style="${nextStagger()}">${body}</div>`;
  });

  registry.register('scrollytelling', (ctx) => {
    const { slide, theme, language, nextStagger } = ctx;
    const spec = slide.scrollytelling;
    const steps = spec?.steps ?? [];
    const stageVisual = slide.chart
      ? `<div class="card chart-card">${renderChartSvg(slide.chart, {
          primary: theme.primary,
          accent: theme.accent,
          text: theme.text,
          muted: theme.muted,
          surface: theme.surface,
        }, language)}</div>`
      : slide.flowStream
        ? renderFlowStreamBody(slide.flowStream)
        : slide.timelineScrubber
          ? renderTimelineScrubberBody(slide.timelineScrubber, language)
          : slide.leaderboard
            ? renderLeaderboardBody(slide.leaderboard, language)
            : slide.table
              ? `<div class="card table-wrap">${renderTableMarkup(slide.table)}</div>`
              : '';

    const first = steps[0];
    const bannerMetric = first?.metric
      ? `<div class="ed-scrolly-metric"><span class="ed-scrolly-metric-val">${escapeHtml(first.metric.value)}</span><span class="ed-scrolly-metric-lbl">${escapeHtml(first.metric.label)}</span>${first.metric.delta ? `<span class="ed-scrolly-metric-delta">${escapeHtml(first.metric.delta)}</span>` : ''}</div>`
      : `<div class="ed-scrolly-metric" hidden></div>`;
    const bannerCap = `<p class="ed-scrolly-caption">${escapeHtml(first?.caption ?? '')}</p>`;

    const stepsHtml = steps
      .map((step, i) => {
        const metricAttr = step.metric ? escapeHtml(JSON.stringify(step.metric)) : '';
        const hlAttr = step.highlightIndex !== undefined ? ` data-highlight-index="${step.highlightIndex}"` : '';
        const focusAttr = step.focusSeries ? ` data-focus-series="${escapeHtml(step.focusSeries)}"` : '';
        const stepLabel = step.label ?? String(i + 1).padStart(2, '0');
        return `<article class="ed-scrolly-step${i === 0 ? ' is-active' : ''}" tabindex="0" role="button" data-step-idx="${i}"${hlAttr}${focusAttr} data-metric-json="${metricAttr}" data-caption="${escapeHtml(step.caption ?? '')}">
          <div class="ed-scrolly-step-head">
            <span class="ed-scrolly-num">${escapeHtml(stepLabel)}</span>
            <h3 class="ed-scrolly-step-title">${renderInlineHtml(step.title, escapeHtml)}</h3>
          </div>
          <div class="ed-scrolly-body">
            <p>${renderInlineHtml(step.body, escapeHtml)}</p>
          </div>
        </article>`;
      })
      .join('');

    const hasExpandable = Boolean(slide.chart || slide.flowStream || slide.timelineScrubber || slide.leaderboard || slide.table);
    return `${renderDataModuleHeader(slide, language, nextStagger, hasExpandable)}
      <div class="ed-scrolly" data-ed-scrolly>
        <div class="ed-scrolly-stage anim-item" style="${nextStagger()}">
          ${spec?.stageTitle ? `<div class="ed-scrolly-stage-title">${escapeHtml(spec.stageTitle)}</div>` : ''}
          ${stageVisual}
          <div class="ed-scrolly-stage-banner card">
            ${bannerMetric}
            ${bannerCap}
          </div>
        </div>
        <div class="ed-scrolly-steps">
          ${stepsHtml}
        </div>
      </div>`;
  });
}
