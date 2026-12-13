import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createStarterDeck } from '../src/cli/scaffold.js';
import { renderHtmlDeck } from '../src/renderers/html/index.js';
import type { DeckSpec } from '../src/types/deck.js';

describe('HTML5 Presentation Renderer', () => {
  it('renders a self-contained single-file HTML5 presentation with parallax, transitions, and SVG charts', () => {
    const deck = createStarterDeck({ preset: 'cinema', topic: 'Cinema Launch', language: 'en' });
    const html = renderHtmlDeck(deck);

    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).toContain('data-motion-preset="cinema"');
    expect(html).toContain('data-transition="curtain"');
    expect(html).toContain('data-anim="velvet-rise"');
    expect(html).toContain('prefers-reduced-motion: reduce');
    expect(html).toContain('<svg viewBox=');
    // Must not depend on external CDN scripts
    expect(html).not.toMatch(/<script[^>]+src=/i);
  });

  it('supports all 12 layouts and per-slide motion overrides', () => {
    const fullDeck: DeckSpec = {
      title: 'All Layouts Showcase',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'lego',
      slides: [
        { layout: 'hero', title: 'Hero', subtitle: 'Sub', bullets: ['One', 'Two'] },
        { layout: 'section', title: 'Section Break' },
        { layout: 'bullets', title: 'Bullets', bullets: ['Alpha', 'Beta'], motion: 'historical' },
        {
          layout: 'two-column',
          title: 'Two Columns',
          leftColumn: { heading: 'Left', bullets: ['L1'] },
          rightColumn: { heading: 'Right', bullets: ['R1'] },
        },
        { layout: 'metrics', title: 'KPIs', metrics: [{ value: '99%', label: 'Uptime', delta: '+4%' }] },
        { layout: 'cards', title: 'Cards', cards: [{ tag: 'A', title: 'Card 1', body: 'Body 1' }] },
        { layout: 'timeline', title: 'Timeline', timeline: [{ period: '2026', title: 'Launch', detail: 'v1' }] },
        {
          layout: 'comparison',
          title: 'Compare',
          comparison: [
            { heading: 'Old', points: ['Slow'] },
            { heading: 'New', highlight: true, points: ['Fast'] },
          ],
        },
        { layout: 'quote', title: 'Quote', quote: { text: 'Simplicity wins.', author: 'Jane', role: 'CTO' } },
        {
          layout: 'chart',
          title: 'Line Chart',
          chart: { type: 'line', labels: ['Q1', 'Q2'], series: [{ name: 'Rev', values: [10, 25] }] },
        },
        {
          layout: 'table',
          title: 'Data Table',
          table: { headers: ['Tier', 'Price'], rows: [['Free', '$0'], ['Pro', '$29']] },
        },
        {
          layout: 'cta',
          title: 'Call to Action',
          cta: { label: 'Install Now', url: 'https://docs.bananaslides.app/npm-cli' },
          motion: 'cyberpunk',
        },
      ],
    };

    const html = renderHtmlDeck(fullDeck);
    expect(html).toContain('data-layout="hero"');
    expect(html).toContain('data-layout="table"');
    expect(html).toContain('data-layout="quote"');
    expect(html).toContain('data-transition="cube-3d"');
    expect(html).toContain('data-transition="page-curl"');
    expect(html).toContain('data-transition="glitch"');
  });

  it('escapes HTML/script payloads safely to prevent XSS', () => {
    const deck: DeckSpec = {
      title: 'Safe <script>alert(1)</script> Deck',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'minimalist',
      slides: [
        {
          layout: 'bullets',
          title: '<img src=x onerror=alert(1)>',
          bullets: ['<b>Bold</b> & "quoted"'],
          notes: 'Notes <script>evil()</script>',
        },
      ],
    };

    const html = renderHtmlDeck(deck);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    // Overview grid must never use innerHTML to prevent DOM XSS via decoded textContent
    expect(html).not.toContain('btn.innerHTML');
  });

  it('uses CSS translate for parallax (no transform collision), sanitizes CSS fonts/easing, and honors per-slide motion timing', () => {
    const deck: DeckSpec = {
      title: 'CSS & Per-Slide Timing Regression',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'minimalist',
      theme: {
        headingFont: 'Inter; }</style><script>evil()</script>',
        bodyFont: 'Arial<>{}',
      },
      slides: [
        {
          layout: 'hero',
          title: 'Hero',
          motion: {
            preset: 'cinema',
            transitionDurationMs: 1450,
            staggerMs: 210,
            easing: 'ease-out; }</style><script>bad()</script>',
          },
        },
        {
          layout: 'chart',
          title: 'All-Zero Donut',
          chart: {
            type: 'donut',
            labels: ['A', 'B', 'C'],
            series: [{ name: 'Empty', values: [0, 0, 0] }],
          },
        },
      ],
    };

    const html = renderHtmlDeck(deck);
    // Parallax uses individual CSS translate property (never collides with keyframe transform)
    expect(html).toContain('.parallax-fg {\n  translate:');
    // CSS/style breakout payloads stripped
    expect(html).not.toContain('<script>evil()</script>');
    expect(html).not.toContain('<script>bad()</script>');
    // Per-slide CSS custom properties emitted on the slide section
    expect(html).toContain('--transition-ms:1450ms;');
    expect(html).toContain('--stagger-ms:210ms;');
    // All-zero donut displays 0 in center, not 1
    expect(html).toContain('>0</text>');
  });

  it('supports negative/decimal charts, clean card 2x2 grids, source citations, per-slide parallax=0, and multi-page @media print PDF CSS', () => {
    const html = renderHtmlDeck({
      title: 'MBA & Board Financial Review',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'keynote-seminar',
      theme: {
        headingFont: 'Plus Jakarta Sans',
        bodyFont: 'IBM Plex Sans',
      },
      slides: [
        {
          layout: 'section',
          kicker: 'PHẦN I',
          title: 'Tổng quan dòng tiền',
          subtitle: 'Đánh giá quý 4/2026',
          source: 'BCTC Hợp nhất Q4/2026',
        },
        {
          layout: 'cards',
          title: '4 Trụ cột chiến lược',
          cards: [
            { title: 'C1', body: 'B1' },
            { title: 'C2', body: 'B2' },
            { title: 'C3', body: 'B3' },
            { title: 'C4', body: 'B4' },
          ],
          motion: { preset: 'corporate-board', parallaxEnabled: false },
        },
        {
          layout: 'chart',
          title: 'Biểu đồ FCF âm và Biên EBIT thập phân',
          chart: {
            type: 'bar',
            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
            series: [{ name: 'FCF ($B)', values: [0.31, -0.42, 0.85, 1.18] }],
          },
          bullets: ['Q2 âm do đầu tư hạ tầng AI', 'Phục hồi mạnh từ Q3'],
        },
        {
          layout: 'chart',
          title: 'Biên lợi nhuận ròng',
          chart: {
            type: 'line',
            labels: ['2024', '2025', '2026'],
            series: [{ name: 'EBIT Margin', values: [0.12, 0.19, 0.26] }],
          },
        },
        {
          layout: 'chart',
          title: 'Phân bổ giá trị cộng hưởng dài hạn',
          chart: {
            type: 'donut',
            labels: ['Tối ưu hóa chuỗi cung ứng & mua sắm tập trung toàn cầu', 'Cross-sell B2B'],
            series: [{ name: 'Value', values: [44, 38] }],
          },
        },
      ],
    });

    // Offline font fallback appended automatically
    expect(html).toContain('"Plus Jakarta Sans", "Segoe UI", "Inter", system-ui, sans-serif');
    // Distinct section markup & source citation
    expect(html).toContain('layout-section');
    expect(html).toContain('BCTC Hợp nhất Q4/2026');
    // 4-card 2x2 grid attribute & per-slide parallax=0 attribute
    expect(html).toContain('data-count="4"');
    expect(html).toContain('data-parallax-intensity="0"');
    // Negative bar chart preserves -0.42 & decimal line chart emits clean decimal ticks
    expect(html).toContain('>-0.42</text>');
    expect(html).toContain('>0.26</text>');
    expect(html).toContain('>0.1</text>');
    expect(html).toContain('>0.2</text>');
    expect(html).toContain('>0.3</text>');
    // Long donut legend truncated safely so it does not collide with values
    expect(html).toContain('\u2026</text>');
    // Multi-page @media print rules
    expect(html).toContain('@media print');
    expect(html).toContain('page-break-after: always;');
  });

  it('supports cinematic story layout, inlines local PNG images as base64, applies sail Ken Burns, letterbox bars, and blocks unsafe image schemes', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-story-html-'));
    try {
      const tinyPngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      fs.writeFileSync(path.join(tmpDir, 'scene.png'), Buffer.from(tinyPngBase64, 'base64'));

      const html = renderHtmlDeck(
        {
          title: 'Storytelling Cinema Deck',
          language: 'vi',
          aspectRatio: '16:9',
          motion: 'cinema',
          slides: [
            {
              layout: 'story',
              title: 'Hồi I: Con thuyền ra khơi',
              subtitle: 'Khởi hành khỏi cảng Athens',
              image: {
                src: 'scene.png',
                kenBurns: 'sail-out',
                caption: 'HỒI I · RA KHƠI',
                letterbox: true,
              },
            },
            {
              layout: 'story',
              title: 'Hồi III: Trở về an toàn',
              image: {
                src: 'javascript:alert(1)',
                kenBurns: 'sail-return',
                letterbox: false,
              },
            },
          ],
        },
        { baseDir: tmpDir },
      );

      expect(html).toContain('data-layout="story"');
      expect(html).toContain(`data:image/png;base64,${tinyPngBase64}`);
      expect(html).toContain('kb-sail-out');
      expect(html).toContain('cinema-letterbox top');
      expect(html).toContain('HỒI I · RA KHƠI');
      expect(html).not.toContain('javascript:alert(1)');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
