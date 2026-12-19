import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ALL_DATASETS,
  MOTION_PRESETS,
  contrastRatio,
  createStarterDeck,
  isDarkColor,
  mapPptxFontFamily,
  parseInlineRuns,
  pickOnColor,
  renderHtmlDeck,
  renderInlineHtml,
  renderPptxDeck,
  resolveAdaptiveTextTokens,
  resolveMotion,
  resolveSlideMotion,
  routeVisualTopic,
  searchKnowledge,
  synthesizeDesignSystem,
  validateDeckSpec,
} from '../src/index.js';
import type { DeckSpec } from '../src/types/deck.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLI_ENTRY = path.resolve(__dirname, '../dist/cli/index.js');

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-v130-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('v1.3.0 Quality, SOLID Architecture, P0/P1 Fixes & Human Craft', () => {
  it('passes full WCAG AA contrast matrix and uses zero-install OS-default fonts across all 23 presets', () => {
    expect(MOTION_PRESETS.length).toBe(23);
    const uninstalledRe = /\b(inter|space grotesk|plus jakarta sans|ibm plex|lora|fredoka|nunito|cinzel|merriweather|orbitron|fraunces|playfair|cormorant|bangers|syne|press start|calistoga)\b/i;

    for (const p of MOTION_PRESETS) {
      const pal = p.suggestedPalette;
      const onP = pickOnColor(pal.primary);
      expect(contrastRatio(pal.text, pal.background), `${p.id} text/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pal.text, pal.surface), `${p.id} text/surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pal.muted, pal.background), `${p.id} muted/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pal.muted, pal.surface), `${p.id} muted/surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pal.primary, pal.background), `${p.id} primary/bg`).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(pal.primary, pal.surface), `${p.id} primary/surface`).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(pal.accent, pal.background), `${p.id} accent/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(pal.accent, pal.surface), `${p.id} accent/surface`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(onP, pal.primary), `${p.id} onPrimary/primary`).toBeGreaterThanOrEqual(4.5);

      const adaptive = resolveAdaptiveTextTokens({
        background: pal.background,
        surface: pal.surface,
        primary: pal.primary,
        text: pal.text,
        isDark: isDarkColor(pal.background),
      });
      expect(contrastRatio(adaptive.primaryText, pal.background), `${p.id} primaryText/bg`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(adaptive.primaryText, pal.surface), `${p.id} primaryText/surface`).toBeGreaterThanOrEqual(4.5);
      for (const [k, fg] of [
        ['toneOk', adaptive.toneOk],
        ['toneWarn', adaptive.toneWarn],
        ['toneRisk', adaptive.toneRisk],
      ] as const) {
        expect(contrastRatio(fg, pal.background), `${p.id} ${k}/bg`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(fg, pal.surface), `${p.id} ${k}/surface`).toBeGreaterThanOrEqual(4.5);
      }

      expect(p.visualAtmosphere.headingFontFallback).not.toMatch(uninstalledRe);
      expect(p.visualAtmosphere.bodyFontFallback).not.toMatch(uninstalledRe);
      expect(['Segoe UI', 'Georgia', 'Cambria', 'Trebuchet MS', 'Consolas']).toContain(
        mapPptxFontFamily(p.visualAtmosphere.headingFontFallback),
      );
      expect(['Segoe UI', 'Georgia', 'Cambria', 'Trebuchet MS', 'Consolas']).toContain(
        mapPptxFontFamily(p.visualAtmosphere.bodyFontFallback),
      );
    }

    // Design system defaults are OS-native, never emit Consolas on serif headings, and filter pitch palettes cleanly
    const qbr = synthesizeDesignSystem('SaaS fintech QBR');
    expect(qbr.typography.headingFont.toLowerCase()).not.toContain('consolas');
    expect(qbr.typography.headingFont).not.toMatch(uninstalledRe);

    const pitch = synthesizeDesignSystem('Startup pitch deck AI');
    expect(pitch.palette.name.toLowerCase()).not.toContain('avatar');
    expect(pitch.motionRecommendation.presetId).not.toBe('tech');
    expect(resolveMotion('startup-pitch').id).toBe('keynote-seminar');
  });

  it('preserves deck motion preset on partial per-slide motion override in both HTML5 and PPTX (L14)', async () => {
    const base = resolveMotion('cinema');
    const partial = resolveSlideMotion(base, { transitionDurationMs: 1200 });
    expect(partial.id).toBe('cinema');
    expect(partial.transition).toBe('curtain');
    expect(partial.elementAnimation).toBe('velvet-rise');
    expect(partial.transitionDurationMs).toBe(1200);

    const deck: DeckSpec = {
      title: 'Partial Motion Inheritance',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'cinema',
      slides: [
        { layout: 'hero', title: 'Slide 1' },
        { layout: 'bullets', title: 'Slide 2', bullets: ['A', 'B'], motion: { transitionDurationMs: 1200 } },
      ],
    };
    const html = renderHtmlDeck(deck);
    expect(html).not.toContain('data-motion-name="Minimalist Precision"');
    expect(html).toContain('data-transition="curtain"');
    expect(html).toContain('--transition-ms:1200ms;');

    const pptx = await renderPptxDeck(deck);
    const zip = await JSZip.loadAsync(pptx);
    const s2 = await zip.file('ppt/slides/slide2.xml')!.async('string');
    expect(s2).toContain('prst="curtains"');
    expect(s2).toContain('p14:dur="1200"');
  });

  it('handles null chart data without dropping to 0, deduplicates donut colors, and emits valid chart XML (L3)', async () => {
    const deck: DeckSpec = {
      title: 'Charts Accuracy',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'cartoon',
      slides: [
        {
          layout: 'chart',
          title: 'Quarterly Actuals vs Plan',
          chart: {
            type: 'line',
            labels: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5'],
            series: [
              { name: 'Plan', values: [10, 20, 30, 40, 50] },
              { name: 'Actual', values: [12, 22, null, 38, 42] },
            ],
          },
        },
        {
          layout: 'chart',
          title: 'Budget Share (%)',
          chart: {
            type: 'donut',
            labels: ['Eng', 'Sales', 'Ops', 'R&D'],
            series: [{ name: 'Share', values: [40, 25, 20, 15] }],
          },
        },
      ],
    };

    const html = renderHtmlDeck(deck);
    // Null at Q3 splits Actual into 2 contiguous segments (1 Plan path + 2 Actual paths = 3 <path>s) & 9 data dots (not 10)
    const lineSection = html.slice(html.indexOf('Quarterly Actuals vs Plan'), html.indexOf('Budget Share (%)'));
    expect((lineSection.match(/<path d="M /g) ?? []).length).toBe(3);
    expect((lineSection.match(/<circle /g) ?? []).length).toBe(9);
    expect(html).toContain('>100%</text>');
    // Donut paths have 4 unique fill hexes
    const donutSection = html.slice(html.indexOf('Budget Share (%)'));
    const rectFills = [...donutSection.matchAll(/<rect x="326"[^>]*fill="(#[0-9A-Fa-f]{6})"/g)].map((m) => m[1]);
    expect(rectFills.length).toBe(4);
    expect(new Set(rectFills).size).toBe(4);

    const pptxBuf = await renderPptxDeck(deck);
    const zip = await JSZip.loadAsync(pptxBuf);
    const chartFiles = Object.keys(zip.files).filter((k) => /^ppt\/charts\/chart\d+\.xml$/.test(k));
    expect(chartFiles.length).toBe(2);
    const lineXml = await zip.file(chartFiles[0]!)!.async('string');
    expect(lineXml).not.toContain('NaN');
    expect(lineXml).toContain('<c:dispBlanksAs val="gap"/>');
  });

  it('fixes light-theme story scrim & backdrop contrast, split-right parity across HTML5/PPTX, and https image warnings (L1, L11, L12)', async () => {
    const tmp = makeTempDir();
    const tinyPng =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    fs.writeFileSync(path.join(tmp, 'scene.png'), Buffer.from(tinyPng, 'base64'));

    const deck: DeckSpec = {
      title: 'Story & Split Parity',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'watercolor',
      slides: [
        {
          layout: 'story',
          title: 'Cảnh 1 có ảnh trên nền sáng',
          subtitle: 'Phụ đề phải đọc rõ trên màn che tối',
          quote: { text: 'Bản sắc nằm ở nhịp kể.', author: 'Biên tập' },
          bullets: ['Ý 1', 'Ý 2'],
          image: { src: 'scene.png', caption: 'HỒI I', overlayOpacity: 0.8 },
        },
        {
          layout: 'story',
          title: 'Cảnh 2 không có ảnh',
          subtitle: 'Không bị chữ trắng trên nền kem',
        },
        {
          layout: 'hero',
          title: 'Hero nền ảnh mờ',
          subtitle: 'Phụ đề đọc rõ trên backdrop',
          image: { src: 'scene.png', placement: 'backdrop' },
        },
        {
          layout: 'bullets',
          title: 'Split right trên bullets',
          bullets: ['**Điểm 1:** đồng bộ HTML5 và PPTX', 'Dùng mã `split-right`'],
          image: { src: 'scene.png', placement: 'split-right', caption: 'Hình minh họa' },
        },
        {
          layout: 'story',
          title: 'Remote HTTPS image check',
          image: { src: 'https://example.com/demo.jpg' },
        },
      ],
    };

    const report = validateDeckSpec(deck, { baseDir: tmp });
    expect(report.valid).toBe(true);
    expect(report.warnings.some((w) => w.includes('remote image URL'))).toBe(true);

    const html = renderHtmlDeck(deck, { baseDir: tmp });
    expect(html).toContain('data-has-story-backdrop="true"');
    expect(html).toContain('data-has-story-backdrop="false"');
    expect(html).toContain('class="slide is-next has-dark-backdrop"');
    // Localized Vietnamese HUD
    expect(html).toContain('>Ghi chú</button>');
    expect(html).toContain('>Lưới</button>');
    expect(html).toContain('Chưa có ghi chú thuyết trình cho slide này.');

    const pptxBuf = await renderPptxDeck(deck, { baseDir: tmp });
    const zip = await JSZip.loadAsync(pptxBuf);
    // Scrim on light theme must be dark #080604 (NEVER watercolor bg #FDF7F2)
    const s1 = await zip.file('ppt/slides/slide1.xml')!.async('string');
    const scrimMatch = s1.match(/name="bg-story-scrim"[\s\S]*?<\/p:sp>/);
    expect(scrimMatch).not.toBeNull();
    expect(scrimMatch![0]).toContain('val="080604"');
    expect(scrimMatch![0]).not.toContain('val="FDF7F2"');
    expect(s1).toContain('name="story-quote"');
    expect(s1).toContain('name="story-pill-0"');
    expect(s1).toContain('val="EDE5D6"'); // light footer on dark scrim

    // Slide 4 split-right bullets MUST embed a real picture in PPTX too
    const s4 = await zip.file('ppt/slides/slide4.xml')!.async('string');
    expect(s4).toContain('name="split-media-frame"');
    expect(s4).toContain('<p:pic>');
  });

  it('supports Micro Rich-Text (XSS-safe), Semantic Tables, bulletStyle, hero-metric, callout, FLIP morphId, whip-pan/depth-dolly & camera2d', async () => {
    const htmlWithMorph = renderHtmlDeck({
      title: 'Human Craft & Real-Time Engine',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'corporate-board',
      slides: [
        {
          layout: 'hero',
          morphId: 'deck-anchor',
          title: 'Launch **Readiness** `<v2>`',
          motion: { transition: 'whip-pan' },
        },
        {
          layout: 'hero-metric',
          morphId: 'deck-anchor',
          title: 'Latency improved by **38%**',
          heroMetric: {
            value: '840ms',
            label: 'P99 Latency',
            delta: '-38% vs Q3',
            context: 'Target SLA is `1000ms` across EU & APAC.',
            points: ['**Zero** critical incidents in load test'],
          },
          motion: { transition: 'depth-dolly' },
        },
        {
          layout: 'callout',
          title: 'Decision Required by **Thursday**',
          bullets: ['Keep **scope A** <script>alert(1)</script> fixed'],
          callout: {
            heading: 'Recommendation',
            tone: 'warn',
            body: 'Approve **bridge release** with `feature-flag` off by default.',
          },
        },
        {
          layout: 'table',
          title: 'Module Status',
          table: {
            headers: ['Module', 'Owner', 'Status'],
            rows: [
              ['Auth', 'Minh', { text: 'Ready', tone: 'ok', bold: true }],
              ['VAT Engine', 'Hanh', { text: 'Blocked', tone: 'risk' }],
            ],
          },
        },
        {
          layout: 'diagram',
          title: 'Spatial Camera Diagram',
          diagram: {
            mode: 'tactile',
            tactile: {
              nodes: [{ id: 'n1', x: 100, y: 120, value: 'Client' }],
            },
            steps: [
              {
                label: '1. Focus Client',
                caption: 'Zoom in on client',
                focusIds: ['n1'],
                camera2d: { x: 40, y: 20, scale: 1.25 },
              },
            ],
          },
        },
      ],
    });

    // Executive preset defaults to bulletStyle: 'clean'
    expect(htmlWithMorph).toContain('bullet-clean-item');
    // Micro rich-text parsed & XSS neutralized
    expect(htmlWithMorph).toContain('<strong>Readiness</strong>');
    expect(htmlWithMorph).toContain('<code class="inline-code">&lt;v2&gt;</code>');
    expect(htmlWithMorph).not.toContain('<script>alert(1)</script>');
    expect(htmlWithMorph).toContain('<strong>scope A</strong> &lt;script&gt;alert(1)&lt;/script&gt;');
    // New layouts & transitions & camera2d & lazy FLIP
    expect(htmlWithMorph).toContain('data-layout="hero-metric"');
    expect(htmlWithMorph).toContain('data-layout="callout"');
    expect(htmlWithMorph).toContain('status-pill tone-ok');
    expect(htmlWithMorph).toContain('status-pill tone-risk');
    expect(htmlWithMorph).toContain('data-transition="whip-pan"');
    expect(htmlWithMorph).toContain('data-transition="depth-dolly"');
    expect(htmlWithMorph).toContain('playFlipMorph');
    expect(htmlWithMorph).toContain('camera2d');
    expect(htmlWithMorph).toContain('width: 100% !important;');

    // Non-morph deck has ZERO FLIP helper bytes inlined!
    const htmlNoMorph = renderHtmlDeck(createStarterDeck({ preset: 'lego', language: 'en' }));
    expect(htmlNoMorph).not.toContain('playFlipMorph');

    // Check core rich-text parser & PPTX !!morphId + redundant step numbering fix
    expect(parseInlineRuns('Hi **world** and `code`')).toEqual([
      { text: 'Hi ' },
      { text: 'world', bold: true },
      { text: ' and ' },
      { text: 'code', code: true },
    ]);
    expect(renderInlineHtml('<a>**ok**</a>', (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;'))).toBe(
      '&lt;a&gt;<strong>ok</strong>&lt;/a&gt;',
    );

    const pptxBuf = await renderPptxDeck({
      title: 'Morph & Step Dedupe PPTX',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'corporate-board',
      slides: [
        { layout: 'hero', morphId: 'shared-hero', title: 'Mở đầu' },
        {
          layout: 'diagram',
          title: 'Bước sơ đồ',
          diagram: {
            mode: '3d',
            scene3d: { parts: [{ id: 'p1', type: 'box', label: 'Core' }] },
            steps: [{ label: '1. Kiểm tra lõi', focusIds: ['p1'] }],
          },
        },
      ],
    });
    const zip = await JSZip.loadAsync(pptxBuf);
    const s1 = await zip.file('ppt/slides/slide1.xml')!.async('string');
    const s2 = await zip.file('ppt/slides/slide2.xml')!.async('string');
    expect(s1).toContain('name="!!shared-hero"');
    expect(s2).toContain('1. Kiểm tra lõi');
    expect(s2).not.toContain('1. 1. Kiểm tra lõi');
  });

  it('updates scaffold counts dynamically (57/23), expands VI BM25/route-visual, and handles BOM + --motion in CLI', () => {
    const starter = createStarterDeck({ preset: 'lego', language: 'vi', template: 'report' });
    expect(starter.bulletStyle).toBe('clean');
    const defStarter = createStarterDeck({ language: 'en' });
    expect(JSON.stringify(defStarter)).toContain(String(ALL_DATASETS.length));
    expect(JSON.stringify(defStarter)).toContain(String(MOTION_PRESETS.length));
    expect(JSON.stringify(defStarter)).not.toContain('textbook');

    expect(searchKnowledge('chuyển cảnh mượt', { domain: 'all', limit: 3 }).matches.length).toBeGreaterThan(0);
    expect(routeVisualTopic('Cơ chế phanh đĩa thủy lực xe máy').engine).toBe('A');
    expect(routeVisualTopic('Mạng lưới truyền tải điện cao áp 500kV').engine).toBe('A');

    // BOM JSON + build --motion cartoon -> triggers WCAG warning if applicable or runs cleanly without JSON crash
    const tmp = makeTempDir();
    const bomPath = path.join(tmp, 'bom.json');
    const rawDeck = {
      title: 'BOM Test',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'corporate-board',
      theme: {
        background: '#FFF8E7',
        surface: '#FFFFFF',
        primary: '#FF5A5F',
        accent: '#FF5A5F',
        text: '#1F2430',
        muted: '#5A6275',
      },
      slides: [{ layout: 'hero', title: 'BOM Safe Slide' }],
    };
    fs.writeFileSync(bomPath, `\uFEFF${JSON.stringify(rawDeck)}`, 'utf-8');
    const buildOut = JSON.parse(
      execFileSync(
        process.execPath,
        [CLI_ENTRY, 'build', bomPath, '--format', 'html', '--out', path.join(tmp, 'out'), '--motion', 'cartoon', '--json'],
        { encoding: 'utf-8', timeout: 25_000 },
      ),
    );
    expect(buildOut.status).toBe('ok');
    expect(buildOut.warnings.some((w: string) => w.includes('WCAG contrast warning'))).toBe(true);
  });
});
