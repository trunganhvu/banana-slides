import { describe, expect, it } from 'vitest';
import {
  ALL_DATASETS,
  AVAILABLE_STACKS,
  SLIDE_GUIDE_NAMES,
  loadDataset,
  loadSlideGuide,
  searchKnowledge,
  synthesizeDesignSystem,
} from '../src/knowledge/index.js';

describe('UI/UX Pro Max Knowledge Engine', () => {
  it('loads all 52 unique CSV datasets cleanly with non-empty rows', () => {
    expect(ALL_DATASETS.length).toBe(52);
    for (const entry of ALL_DATASETS) {
      const loaded = loadDataset(entry.id);
      expect(loaded.rows.length, `Dataset ${entry.id} should have rows`).toBeGreaterThan(0);
    }
  });

  it('loads all 5 bundled UI/UX Pro Max slide markdown guides', () => {
    expect(SLIDE_GUIDE_NAMES.length).toBe(5);
    for (const name of SLIDE_GUIDE_NAMES) {
      const text = loadSlideGuide(name);
      expect(text.length, `Guide ${name} should be non-empty`).toBeGreaterThan(100);
    }
  });

  it('ranks relevant styles, colors, and slide strategies via BM25', () => {
    const styleRes = searchKnowledge('glassmorphism dashboard dark', { domain: 'style', limit: 3 });
    expect(styleRes.matches.length).toBeGreaterThan(0);
    expect(styleRes.totalRowsScanned).toBeGreaterThan(50);

    const slideRes = searchKnowledge('yc seed investor pitch deck', { domain: 'slide-strategy', limit: 3 });
    expect(slideRes.matches.length).toBeGreaterThan(0);
    expect(slideRes.matches[0]!.title.toLowerCase()).toContain('yc');
  });

  it('expands Vietnamese domain queries into UI/UX Pro Max matches', () => {
    const res = searchKnowledge('tài chính ngân hàng công nghệ', { domain: 'color', limit: 3 });
    expect(res.matches.length).toBeGreaterThan(0);
    expect(res.matches[0]!.score).toBeGreaterThan(0);
  });

  it('searches across all 23 framework stacks cleanly', () => {
    expect(AVAILABLE_STACKS.length).toBe(23);
    const reactRes = searchKnowledge('memoization state render', { stack: 'react', limit: 3 });
    expect(reactRes.matches.length).toBeGreaterThan(0);
    expect(reactRes.domain).toBe('stack:react');

    const twRes = searchKnowledge('responsive grid spacing', { stack: 'html-tailwind', limit: 3 });
    expect(twRes.matches.length).toBeGreaterThan(0);
  });

  it('synthesizes a complete deterministic Design System recommendation', () => {
    const ds = synthesizeDesignSystem('AI fintech startup pitch deck', {
      slides: 12,
      motion: 'tech',
    });

    expect(ds.slideCount).toBe(12);
    expect(ds.palette.primary).toMatch(/^#[0-9A-F]{6}$/);
    expect(ds.palette.background).toMatch(/^#[0-9A-F]{6}$/);
    expect(ds.typography.headingFont.length).toBeGreaterThan(0);
    expect(ds.recommendedLayouts.length).toBeGreaterThan(0);
    expect(ds.recommendedCharts.length).toBeGreaterThan(0);
    expect(ds.uxGuardrails.length).toBeGreaterThan(0);
    expect(ds.motionRecommendation.presetId).toBe('tech');
  });

  it('handles empty query safely without crashing', () => {
    const res = searchKnowledge('   ', { domain: 'all', limit: 5 });
    expect(res.matches).toEqual([]);
  });
});
