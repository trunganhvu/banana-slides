import { describe, expect, it } from 'vitest';
import {
  MOTION_PRESETS,
  colorDistance,
  contrastRatio,
  createStarterDeck,
  dedupeChartPalette,
  ensureTextContrast,
  renderHtmlDeck,
  validateDeckSpec,
} from '../src/index.js';
import { TACTILE_THEMES } from '../src/renderers/diagrams/color-lock.js';
import { buildWebgl3dRuntimeScript } from '../src/renderers/diagrams/webgl3d-runtime.js';
import type { DeckSpec } from '../src/types/deck.js';

function cssVar(html: string, name: string): string {
  const m = html.match(new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`));
  expect(m, `${name} must be a hex custom property`).not.toBeNull();
  return m![1]!;
}

describe('Phase 1 HTML renderer fixes (print, contrast, a11y, FLIP, WebGL, quick wins)', () => {
  it('keeps small primary-colored text AA (4.5:1) on bg and surface for all presets via --primary-text', () => {
    for (const p of MOTION_PRESETS) {
      const html = renderHtmlDeck(createStarterDeck({ preset: p.id, topic: 'Contrast', language: 'en' }));
      const pt = cssVar(html, '--primary-text');
      expect(contrastRatio(pt, cssVar(html, '--bg')), `${p.id} primary-text/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pt, cssVar(html, '--surface')), `${p.id} primary-text/surface`).toBeGreaterThanOrEqual(4.5);
      expect(html).toMatch(/\.data-table th \{ color: var\(--primary-text\)/);
      expect(html).toMatch(/\.callout-box\.tone-risk \.callout-heading \{ color: var\(--tone-risk\)/);
    }
    expect(ensureTextContrast('not-a-color', ['#ffffff'], '#000000')).toBe('not-a-color');
  });

  it('uses theme-aware callout tone colors that meet AA on both bg and surface across all 23 presets', () => {
    for (const p of MOTION_PRESETS) {
      const html = renderHtmlDeck(createStarterDeck({ preset: p.id, topic: 'T', language: 'en' }));
      const bg = cssVar(html, '--bg');
      const surface = cssVar(html, '--surface');
      for (const t of ['--tone-ok', '--tone-warn', '--tone-risk']) {
        const fg = cssVar(html, t);
        expect(contrastRatio(fg, bg), `${p.id} ${t}/bg`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(fg, surface), `${p.id} ${t}/surface`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('resets clip-path/filter/transition/animation on slides in @media print so PDF export is never blank/clipped', () => {
    const html = renderHtmlDeck(createStarterDeck({ preset: 'cinema', topic: 'Print', language: 'en' }));
    const print = html.slice(html.indexOf('@media print'));
    const slideRule = print.slice(print.indexOf('.slide {'), print.indexOf('.slide:last-child'));
    for (const decl of ['clip-path: none !important', 'filter: none !important', 'transition: none !important', 'animation: none !important']) {
      expect(slideRule).toContain(decl);
    }
  });

  it('overrides surface/primary on dark backdrops so light text never sits on a light card', () => {
    const html = renderHtmlDeck(createStarterDeck({ preset: 'brutalist-swiss', topic: 'T', language: 'en' }));
    const rule = html.slice(html.indexOf('.slide.has-dark-backdrop:not([data-layout="story"]) {'));
    expect(rule.slice(0, 600)).toContain('--surface: rgba(14, 17, 24, 0.78)');
    expect(rule.slice(0, 600)).toContain('--primary: #7dd3fc');
  });

  it('exposes accessible navigation: aria-labels, modal semantics, live region, inert hidden slides, scrollable notes', () => {
    const html = renderHtmlDeck(createStarterDeck({ preset: 'cinema', topic: 'A11y', language: 'en' }));
    expect(html).toMatch(/id="btnPrev" aria-label="[^"]+"/);
    expect(html).toMatch(/id="btnNext" aria-label="[^"]+"/);
    expect(html).toContain('role="dialog" aria-modal="true"');
    expect(html).toContain('id="slideLive"');
    expect(html).toContain("setAttribute('inert'");
    expect(html).toContain('max-height: min(42vh, 320px)');
    expect(html).toContain(':focus-visible');
    expect(html).toContain("['BUTTON', 'A'].includes(activeTag)");
  });

  it('keeps story+split from bottom-aligning unless a story backdrop exists, and drops flex:1 on table-wrap', () => {
    const html = renderHtmlDeck(createStarterDeck({ preset: 'cinema', topic: 'T', language: 'en' }));
    expect(html).toContain('[data-layout="story"][data-has-story-backdrop="true"] .slide-inner');
    expect(html).not.toMatch(/\.table-wrap \{[^}]*flex: 1/);
    expect(html).toMatch(/\.inline-code \{[^}]*box-decoration-break: clone/s);
  });

  it('orders FLIP capture after cancelling the outgoing slide and settles incoming rects, only when morphIds exist', () => {
    const deck: DeckSpec = {
      title: 'Morph',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'cinema',
      slides: [
        { layout: 'hero', title: 'A', morphId: 'hero-title' },
        { layout: 'hero', title: 'B', morphId: 'hero-title' },
      ],
    };
    const html = renderHtmlDeck(deck);
    const cancelIdx = html.indexOf('this.cancelActiveAnimations(prevSlide)');
    const captureIdx = html.indexOf('captureMorphRects(prevSlide) : null');
    expect(cancelIdx).toBeGreaterThan(-1);
    expect(captureIdx).toBeGreaterThan(cancelIdx);
    expect(html).toContain('measureSettledRect');
    expect(html).toContain("fill: 'none'");
    const plain = renderHtmlDeck(createStarterDeck({ preset: 'cinema', topic: 'T', language: 'en' }));
    expect(plain).not.toContain('measureSettledRect');
  });

  it('renders CTA as a real link only for http(s) URLs and never for javascript: URLs', () => {
    const mk = (url: string): string =>
      renderHtmlDeck({
        title: 'CTA',
        language: 'en',
        aspectRatio: '16:9',
        motion: 'cinema',
        slides: [{ layout: 'cta', title: 'Go', cta: { label: 'Open', url } }],
      } as DeckSpec);
    expect(mk('https://example.com/a?b=1')).toContain('<a class="cta-btn" href="https://example.com/a?b=1"');
    const bad = mk('javascript:alert(1)');
    expect(bad).not.toContain('href="javascript');
    expect(bad).toContain('<span class="cta-btn">Open</span>');
  });

  it('localizes the donut center label and defines .parallax-bg without competing CSS transitions', () => {
    const mk = (language: 'vi' | 'en'): string =>
      renderHtmlDeck({
        title: 'Donut',
        language,
        aspectRatio: '16:9',
        motion: 'cinema',
        slides: [
          { layout: 'chart', title: 'Share', chart: { type: 'donut', labels: ['A', 'B'], series: [{ name: 'S', values: [30, 70] }] } },
        ],
      } as DeckSpec);
    expect(mk('vi')).toContain('>TỔNG</text>');
    expect(mk('en')).toContain('>TOTAL</text>');
    const html = mk('en');
    expect(html).toContain('.parallax-bg {');
    expect(html).not.toMatch(/transition: translate \d+ms/);
  });

  it('meets AA contrast for tactile diagram muted ink and well numerals', () => {
    for (const [mode, t] of Object.entries(TACTILE_THEMES)) {
      expect(contrastRatio(t.inkMuted, t.stage), `${mode} inkMuted/stage`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.inkMuted, t.plateFill), `${mode} inkMuted/plate`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.inkMuted, t.wellFill), `${mode} inkMuted/well`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(t.wellNumeral, t.wellFill), `${mode} wellNumeral/well`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('emits an on-demand, observer-driven WebGL runtime with a dark accent table that parses', () => {
    const js = buildWebgl3dRuntimeScript();
    expect(() => new Function(js)).not.toThrow();
    expect(js).toContain('ResizeObserver');
    expect(js).toContain('ACCENT_HEX_DARK');
    expect(js).not.toMatch(/getBoundingClientRect/);
    expect(js).toContain('function wake()');
  });

  it('separates science chart palette colors >= 115, hides orbs on geometric presets, truncates donut labels on word boundaries, and flags unfixable small-text contrast in validateDeckSpec', () => {
    const science = MOTION_PRESETS.find((p) => p.id === 'science')!;
    const palette = dedupeChartPalette([science.suggestedPalette.primary, science.suggestedPalette.accent], undefined, 4);
    for (let i = 0; i < palette.length; i += 1) {
      for (let j = i + 1; j < palette.length; j += 1) {
        expect(colorDistance(palette[i]!, palette[j]!), `science pair ${i}-${j}`).toBeGreaterThanOrEqual(115);
      }
    }

    for (const pid of ['brutalist-swiss', 'blueprint', 'editorial']) {
      const html = renderHtmlDeck(createStarterDeck({ preset: pid, topic: 'Geo', language: 'en' }));
      expect(html, `${pid} should not render orbs`).not.toContain('<div class="parallax-orb');
    }

    const donutHtml = renderHtmlDeck({
      title: 'Word Boundary',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'corporate-board',
      slides: [
        {
          layout: 'chart',
          title: 'Tỷ trọng',
          chart: {
            type: 'donut',
            labels: ['Chi phí vận hành hạ tầng đám mây khu vực Đông Nam Á', 'Khác'],
            series: [{ name: 'S', values: [80, 20] }],
          },
        },
      ],
    });
    expect(donutHtml).toContain('Chi phí vận hành hạ tầng đám mây\u2026');
    expect(donutHtml).not.toContain('khu v\u2026');

    const badSmallText = validateDeckSpec({
      title: 'Low Contrast Small Text',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'corporate-board',
      theme: {
        background: '#808080',
        surface: '#7a7a7a',
        primary: '#808080',
        accent: '#808080',
        text: '#7f7f7f',
        muted: '#7f7f7f',
      },
      slides: [{ layout: 'hero', title: 'Test' }],
    });
    expect(badSmallText.warnings.some((w) => w.includes('small primary text'))).toBe(true);
    expect(badSmallText.warnings.some((w) => w.includes('callout tone-ok'))).toBe(true);
  });
});
