import { describe, expect, it } from 'vitest';
import {
  ALL_DATASETS,
  AVAILABLE_STACKS,
  SLIDE_GUIDE_NAMES,
  compileDeckVisualBriefs,
  contrastRatio,
  loadDataset,
  loadSlideGuide,
  searchKnowledge,
  synthesizeDesignSystem,
} from '../src/knowledge/index.js';

describe('UI/UX Pro Max Knowledge Engine', () => {
  it('loads all 57 unique CSV datasets cleanly with non-empty rows', () => {
    expect(ALL_DATASETS.length).toBe(57);
    for (const entry of ALL_DATASETS) {
      const loaded = loadDataset(entry.id);
      expect(loaded.rows.length, `Dataset ${entry.id} should have rows`).toBeGreaterThan(0);
    }
  });

  it('loads all 6 bundled UI/UX Pro Max & Visualize slide markdown guides', () => {
    expect(SLIDE_GUIDE_NAMES.length).toBe(6);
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

  it('keeps Enterprise, MBA, and Seminar prompts free of Bitcoin DeFi / CJK font / substring hijacks with WCAG AA contrast', () => {
    const qbr = synthesizeDesignSystem('Quarterly Business Review and Market Share Chart');
    expect(qbr.typography.headingFont.toLowerCase()).not.toContain('noto sans sc');
    expect(qbr.typography.headingFont).toMatch(/(sans-serif|serif|monospace)/i);
    expect(contrastRatio(qbr.palette.text, qbr.palette.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(qbr.palette.text, qbr.palette.surface)).toBeGreaterThanOrEqual(4.5);

    const corpVi = synthesizeDesignSystem('Báo cáo tài chính quý 4 tập đoàn hội đồng quản trị');
    expect(corpVi.uiStyle.name.toLowerCase()).not.toContain('bitcoin');
    expect(corpVi.palette.name.toLowerCase()).not.toContain('bitcoin');
    expect(corpVi.motionRecommendation.presetId).toContain('corporate-board');
    expect(contrastRatio(corpVi.palette.text, corpVi.palette.background)).toBeGreaterThanOrEqual(4.5);

    const agmVi = synthesizeDesignSystem('Bài thuyết trình đại hội cổ đông thường niên');
    expect(agmVi.motionRecommendation.presetId).toContain('corporate-board');
    expect(agmVi.slideStrategy.name.length).toBeGreaterThan(0);

    const mba = synthesizeDesignSystem('MBA Case Study Valuation Synergy Strategy Consulting');
    expect(mba.motionRecommendation.presetId).toContain('mba-case');
    expect(mba.slideStrategy.name.toLowerCase()).toMatch(/case study|competitive analysis/);

    const viHealthcareSearch = searchKnowledge('chính sách bảo mật ứng dụng', { domain: 'style', limit: 5 });
    const hasMedicalMisindex = viHealthcareSearch.matches.some((m) =>
      m.title.toLowerCase().includes('claymorphism'),
    );
    expect(hasMedicalMisindex).toBe(false);
  });

  it('synthesizes palette-locked visualDirection and compiles style- & content-matched image briefs', () => {
    const ds = synthesizeDesignSystem('Theseus Ship Innovation Governance', {
      slides: 12,
      motion: 'cinema',
    });
    expect(ds.visualDirection.styleId).toBe('cinema');
    expect(ds.visualDirection.artMedium.toLowerCase()).toContain('35mm');
    expect(ds.visualDirection.colorGrading).toContain(ds.palette.background);
    expect(ds.visualDirection.colorGrading).toContain(ds.palette.primary);
    expect(ds.visualDirection.negativePrompt).toContain('no text');

    const cinemaBriefs = compileDeckVisualBriefs({
      title: 'Theseus Cinema Deck',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'cinema',
      theme: {
        background: '#16120E',
        surface: '#241E18',
        primary: '#D4A359',
        accent: '#E07A5F',
        text: '#F6F0E4',
        muted: '#B8AA96',
      },
      slides: [
        {
          id: 's1',
          layout: 'story',
          title: 'Hồi I: Con thuyền ra khơi',
          subtitle: 'Khởi hành khỏi cảng Athens',
          visualPrompt: 'Ancient Greek wooden trireme departing Athens harbor at golden sunrise',
        },
        {
          id: 's2',
          layout: 'bullets',
          title: 'Normal Bullets Slide',
          bullets: ['Ignored by default'],
        },
        {
          id: 's3',
          layout: 'story',
          title: 'Hồi III: Con thuyền trở về',
          subtitle: 'Quay về vịnh Athens lúc hoàng hôn',
        },
      ],
    });

    expect(cinemaBriefs.briefs.length).toBe(2);
    expect(cinemaBriefs.briefs[0]!.recommendedKenBurns).toBe('sail-out');
    expect(cinemaBriefs.briefs[1]!.recommendedKenBurns).toBe('sail-return');
    expect(cinemaBriefs.briefs[0]!.suggestedAssetPath).toMatch(/^assets\/scene-01-/);
    expect(cinemaBriefs.briefs[0]!.prompt).toContain('Ancient Greek wooden trireme');
    expect(cinemaBriefs.briefs[0]!.prompt).toContain('#16120E');
    expect(cinemaBriefs.briefs[0]!.prompt).toContain('#D4A359');
    expect(cinemaBriefs.briefs[0]!.prompt.toLowerCase()).toContain('no text');

    // Contrasting style (lego) changes artMedium distinctly
    const legoBriefs = compileDeckVisualBriefs(
      {
        title: 'Lego Deck',
        language: 'en',
        aspectRatio: '16:9',
        motion: 'lego',
        slides: [{ layout: 'story', title: 'Modular City Build' }],
      },
      { allSlides: true },
    );
    expect(legoBriefs.briefs[0]!.prompt.toLowerCase()).toContain('toy bricks');
    expect(legoBriefs.briefs[0]!.prompt).not.toContain('35mm');
  });
});
