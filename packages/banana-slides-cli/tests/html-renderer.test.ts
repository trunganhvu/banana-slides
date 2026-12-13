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
  });
});
