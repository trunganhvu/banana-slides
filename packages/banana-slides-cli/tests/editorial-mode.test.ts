import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import {
  createStarterDeck,
  exportPlatformSkill,
  renderHtmlDeck,
  renderPptxDeck,
  validateDeckSpec,
} from '../src/index.js';
import type { DeckSpec } from '../src/types/deck.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLI_ENTRY = path.resolve(__dirname, '../dist/cli/index.js');

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-editorial-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

function buildEditorialSampleDeck(): DeckSpec {
  return {
    title: 'Telemetry Year in Review 2026',
    subtitle: '2026',
    language: 'vi',
    aspectRatio: '16:9',
    presentationMode: 'editorial',
    motion: 'minimalist',
    editorial: {
      brand: 'Signal Radar',
      badge: '2026',
      defaultColorMode: 'light',
      allowColorToggle: true,
    },
    slides: [
      {
        id: 'hero-2026',
        chapter: '00 Mở đầu',
        layout: 'glyph-hero',
        title: 'Báo cáo Toàn cảnh 2026',
        subtitle: 'Cách hạ tầng mạng và AI thay đổi trong một năm.',
        portal: { preset: 'dot-matrix-navy', horizonBlend: true },
        glyphHero: {
          text: '2026',
          tokens: ['1.1.1.1', '2606:4700::', '104.18.8.19', '2405::85'],
          scrollHint: 'CUỘN XUỐNG',
        },
      },
      {
        id: 'chapters',
        chapter: '00 Mở đầu',
        layout: 'chapter-grid',
        title: 'Bốn trụ cột trong năm 2026',
        chapters: [
          { number: '01', title: 'Lưu lượng Web', summary: 'Thay đổi hành vi truy cập toàn cầu.', targetSlide: 3, icon: 'web' },
          { number: '02', title: 'Bot & Tác nhân AI', summary: 'Tăng trưởng tác nhân tự động.', targetSlide: 4, icon: 'bot' },
          { number: '03', title: 'Hạ tầng Mạng', summary: 'Vệ tinh & định tuyến.', targetSlide: 5, icon: 'network' },
          { number: '04', title: 'An ninh Mạng', summary: 'Biến động lỗ hổng CVE.', targetSlide: 6, icon: 'shield' },
        ],
      },
      {
        id: 'world-cup',
        chapter: '01 Lưu lượng Web',
        layout: 'chart',
        title: 'Lưu lượng theo sự kiện thể thao',
        methodology: 'Tổng hợp theo múi giờ quốc gia trước và trong giờ nghỉ giữa hiệp.',
        portal: { preset: 'pitch-horizon' },
        views: [
          {
            label: 'Tăng vọt',
            caption: 'Các khu vực có lưu lượng tăng mạnh ở giờ nghỉ.',
            chart: {
              type: 'line',
              labels: ['00m', '30m', '45m', '60m', '90m'],
              series: [{ name: 'Trung bình', values: [1.0, 1.3, 2.6, 1.7, 1.2] }],
            },
          },
          {
            label: 'Giảm sâu',
            caption: 'Các khu vực tạm ngưng truy cập trong trận.',
            chart: {
              type: 'bar',
              labels: ['AR', 'ES', 'BR'],
              series: [{ name: 'Biến động %', values: [-28, -22, -19] }],
            },
          },
        ],
      },
      {
        id: 'bots-flow',
        chapter: '02 Bot & Tác nhân AI',
        layout: 'flow-stream',
        title: 'Bot và Người dùng thật',
        methodology: 'Đo lường từ tỷ lệ yêu cầu được xác thực trên mạng biên.',
        flowStream: {
          sourceLabel: 'EDGE TRAFFIC',
          leftCounter: { label: 'Yêu cầu Bot', value: 4280, suffix: 'M' },
          rightCounter: { label: 'Người dùng', value: 8910, suffix: 'M' },
          streams: [
            { label: 'AI Crawlers', group: 'left', weight: 2.2 },
            { label: 'Search Indexers', group: 'left', weight: 1.5 },
            { label: 'Trình duyệt Web', group: 'right', weight: 2.4 },
            { label: 'Ứng dụng Di động', group: 'right', weight: 1.8 },
          ],
        },
      },
      {
        id: 'starlink-lb',
        chapter: '03 Hạ tầng Mạng',
        layout: 'leaderboard',
        title: 'Bảng xếp hạng Tăng trưởng Mạng',
        portal: { preset: 'starfield-cosmos' },
        leaderboard: {
          items: [
            {
              rank: '01',
              title: 'Vùng Đông Nam Á',
              subtitle: 'Mạng vệ tinh quỹ đạo thấp',
              metric: '3.99x',
              delta: '+165%',
              meta: '47 điểm',
              sparkline: [12, 18, 29, 44, 62],
              detail: 'Tăng trưởng liên tục từ quý II đến quý IV.',
            },
            {
              rank: '02',
              title: 'Bắc Âu',
              subtitle: 'Cáp quang xuyên lục địa',
              metric: '1.85x',
              delta: '+42%',
              meta: '19 điểm',
            },
          ],
        },
      },
      {
        id: 'cve-scrubber',
        chapter: '04 An ninh Mạng',
        layout: 'timeline-scrubber',
        title: 'Diễn biến lỗ hổng CVE (2020–2026)',
        methodology: 'Phân loại theo mức độ CVSS v3.1.',
        portal: {
          preset: 'custom',
          background: '#161b22',
          accent: '#f97316',
          text: '#f0f6fc',
          motif: 'dots',
        },
        timelineScrubber: {
          unit: 'CVE',
          series: [
            { name: 'Nghiêm trọng', color: '#dc2626' },
            { name: 'Cao', color: '#f59e0b' },
          ],
          frames: [
            { label: '2022', highlight: 'Mốc nền', caption: 'Tăng nhẹ ở hạ tầng đám mây.', values: [3800, 9100] },
            { label: '2024', highlight: 'Bùng nổ', caption: 'Nhiều lỗ hổng chuỗi cung ứng.', values: [5400, 14200] },
            { label: '2026', highlight: 'Kỷ lục mới', caption: 'Số lượng vượt mốc 100k nhờ kiểm toán AI.', values: [12100, 31500] },
          ],
        },
      },
    ],
  };
}

describe('Editorial Telemetry Mode, Portals & Generative Primitives', () => {
  it('incurs zero editorial shell/component overhead on standard slides-mode decks', () => {
    const html = renderHtmlDeck(createStarterDeck({ preset: 'corporate-board', language: 'en' }));
    expect(html).not.toContain('contentsDrawer');
    expect(html).not.toContain('ed-scrubber');
    expect(html).not.toContain('ed-tabs-module');
    expect(html).not.toContain('ed-header');
  });

  it('renders full Editorial Mode with sticky header, branch-tree drawer, portals, and all 5 generative layouts', () => {
    const deck = buildEditorialSampleDeck();
    const html = renderHtmlDeck(deck);

    expect(html).toContain('<html lang="vi" data-mode="light">');
    expect(html).toContain('id="btnContents"');
    expect(html).toContain('id="contentsDrawer"');
    expect(html).toContain('id="btnThemeMode"');
    expect(html).toContain('id="btnBackTop"');
    expect(html).toContain('01 Lưu lượng Web');
    expect(html).toContain('data-portal="dot-matrix-navy"');
    expect(html).toContain('portal-horizon-blend');
    expect(html).toContain('data-portal="pitch-horizon"');
    expect(html).toContain('data-portal="starfield-cosmos"');
    expect(html).toContain('data-portal="custom"');
    expect(html).toContain('1.1.1.1');
    expect(html).toContain('ed-chapter-grid');
    expect(html).toContain('ed-flow-path');
    expect(html).toContain('ed-lb-trigger');
    expect(html).toContain('ed-sparkline');
    expect(html).toContain('data-ed-scrubber');
    expect(html).toContain('role="tablist"');
    expect(html).toContain('ed-method-btn');
    expect(html).toContain('ed-expand-btn');
  });

  it('supports CLI build --mode editorial --format html and graceful PPTX fallback rendering', async () => {
    const deck = buildEditorialSampleDeck();
    const report = validateDeckSpec(deck);
    expect(report.valid).toBe(true);
    expect(report.warnings).toEqual([]);

    const pptxBuf = await renderPptxDeck(deck);
    const zip = await JSZip.loadAsync(pptxBuf);
    const slideFiles = Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
    expect(slideFiles.length).toBe(deck.slides.length);

    const tmp = makeTempDir();
    const deckPath = path.join(tmp, 'editorial.json');
    const slidesModeDeck = { ...deck, presentationMode: 'slides' as const };
    fs.writeFileSync(deckPath, JSON.stringify(slidesModeDeck), 'utf-8');

    const res = JSON.parse(
      execFileSync(
        process.execPath,
        [CLI_ENTRY, 'build', deckPath, '--format', 'html', '--mode', 'editorial', '--out', path.join(tmp, 'out'), '--json'],
        { encoding: 'utf-8', timeout: 25_000 },
      ),
    );
    expect(res.status).toBe('ok');
    const outHtml = fs.readFileSync(res.outputs.html, 'utf-8');
    expect(outHtml).toContain('id="contentsDrawer"');
  });

  it('warns on missing editorial layout payloads and documents editorialEngine in exported skills', async () => {
    const incomplete = validateDeckSpec({
      title: 'Missing Editorial Payloads',
      language: 'en',
      aspectRatio: '16:9',
      presentationMode: 'editorial',
      slides: [
        { layout: 'glyph-hero', title: 'G' },
        { layout: 'chapter-grid', title: 'C' },
        { layout: 'flow-stream', title: 'F' },
        { layout: 'leaderboard', title: 'L' },
        { layout: 'timeline-scrubber', title: 'T' },
      ],
    });
    expect(incomplete.warnings.some((w) => w.includes('glyphHero'))).toBe(true);
    expect(incomplete.warnings.some((w) => w.includes('chapters array'))).toBe(true);
    expect(incomplete.warnings.some((w) => w.includes('flowStream'))).toBe(true);
    expect(incomplete.warnings.some((w) => w.includes('leaderboard.items'))).toBe(true);
    expect(incomplete.warnings.some((w) => w.includes('timelineScrubber'))).toBe(true);

    const tmp = makeTempDir();
    const exported = await exportPlatformSkill({ platform: 'claude', outputDir: tmp, createZip: false });
    const catalog = JSON.parse(
      fs.readFileSync(exported.files.find((f) => f.endsWith('design-and-motion-catalog.json'))!, 'utf-8'),
    );
    expect(catalog.supportedLayouts).toContain('glyph-hero');
    expect(catalog.supportedLayouts).toContain('timeline-scrubber');
    expect(catalog.supportedLayouts).toContain('scrollytelling');
    expect(catalog.editorialEngine.portalPresets).toContain('starfield-cosmos');
    expect(catalog.editorialEngine.creativeDirectorGrammar.portalRhythm.length).toBeGreaterThan(20);
  });

  it('includes Radar-grade upgrades: @property, stagger, view transitions, 1lh scrollytelling, pointer-aware chart meta, PNG export, offscreen pause, preventScroll & localStorage theme', async () => {
    const deck = buildEditorialSampleDeck();
    deck.slides.push({
      id: 'scrolly-demo',
      chapter: '04 An ninh Mạng',
      layout: 'scrollytelling',
      title: 'Phân tích theo bước cuộn',
      chart: {
        type: 'line',
        labels: ['Q1', 'Q2', 'Q3', 'Q4'],
        series: [{ name: 'Latency', values: [42, 38, 29, 24] }],
      },
      scrollytelling: {
        stageTitle: 'Diễn biến hiệu năng',
        steps: [
          {
            label: 'Bước 01',
            title: 'Khởi điểm đầu năm',
            body: 'Độ trễ trung bình ở mức 42ms trên các cụm máy chủ khu vực.',
            metric: { value: '42ms', label: 'Độ trễ P50' },
            caption: 'Giai đoạn nền trước tối ưu.',
            highlightIndex: 0,
          },
          {
            label: 'Bước 02',
            title: 'Giảm 43% sau khi bật cache biên',
            body: 'Chuyển lưu lượng tĩnh ra edge giảm tải mạnh cho origin.',
            metric: { value: '24ms', label: 'Độ trễ P50', delta: '-43%' },
            caption: 'Đạt ngưỡng mục tiêu quý IV.',
            highlightIndex: 3,
          },
        ],
      },
    });

    const html = renderHtmlDeck(deck);
    expect(html).toContain('@property --ed-bg');
    expect(html).toContain('text-wrap: balance');
    expect(html).toContain('text-wrap: pretty');
    expect(html).toContain('::view-transition-group(ed-expand-view)');
    expect(html).toContain('clip-path: inset(0 0 calc(100% - 1lh))');
    expect(html).toContain('data-onscreen="false"');
    expect(html).toContain('data-chart-meta=');
    expect(html).toContain('ed-png-btn');
    expect(html).toContain('preventScroll: true');
    expect(html).toContain('bs-editorial-mode');
    expect(html).toContain('data-ed-scrolly');
    expect(html).toContain('startViewTransition');
    expect(html).toContain('canvas.toBlob');
    expect(html).toContain('data-over-player');
    expect(html).toContain('data-over-portal');
    expect(html).toContain('ed-chart-line');

    const report = validateDeckSpec(deck);
    expect(report.valid).toBe(true);
    expect(report.warnings).toEqual([]);

    const missingScrolly = validateDeckSpec({
      title: 'Missing Scrolly',
      language: 'en',
      aspectRatio: '16:9',
      presentationMode: 'editorial',
      slides: [{ layout: 'scrollytelling', title: 'S' }],
    });
    expect(missingScrolly.warnings.some((w) => w.includes('scrollytelling.steps'))).toBe(true);

    const pptxBuf = await renderPptxDeck(deck);
    const zip = await JSZip.loadAsync(pptxBuf);
    const slideFiles = Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
    expect(slideFiles.length).toBe(deck.slides.length);
  });
});
