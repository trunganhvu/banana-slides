import { describe, expect, it } from 'vitest';
import {
  MOTION_PRESETS,
  findMotionPreset,
  listMotionPresets,
  resolveMotion,
} from '../src/motion/index.js';
import { createStarterDeck } from '../src/cli/scaffold.js';

describe('Motion, Transition, Animation & Parallax Engine', () => {
  it('provides at least 18 curated presets covering all requested domains', () => {
    const presets = listMotionPresets();
    expect(presets.length).toBeGreaterThanOrEqual(18);
    expect(MOTION_PRESETS.length).toBe(presets.length);

    const requiredIds = [
      'historical',
      'cartoon',
      'tech',
      'academic',
      'science',
      'cinema',
      'lego',
      'minimalist',
      'corporate-board',
      'mba-case',
      'keynote-seminar',
    ];
    expect(presets.length).toBeGreaterThanOrEqual(21);
    for (const id of requiredIds) {
      expect(findMotionPreset(id), `Missing preset: ${id}`).toBeDefined();
    }
  });

  it('resolves bilingual Vietnamese and English aliases accurately', () => {
    expect(resolveMotion('lịch sử').id).toBe('historical');
    expect(resolveMotion('hoạt hình').id).toBe('cartoon');
    expect(resolveMotion('công nghệ').id).toBe('tech');
    expect(resolveMotion('học thuật').id).toBe('academic');
    expect(resolveMotion('khoa học').id).toBe('science');
    expect(resolveMotion('phim ảnh').id).toBe('cinema');
    expect(resolveMotion('lắp ghép').id).toBe('lego');
    expect(resolveMotion('tối giản').id).toBe('minimalist');
  });

  it('synthesizes custom motion from free-text Vietnamese & English prompts', () => {
    const viCustom = resolveMotion(
      'phong cách vũ trụ retro bay chậm có chiều sâu parallax mạnh và chuyển cảnh xoay 3d',
    );
    expect(viCustom.source).toBe('prompt-synthesized');
    expect(viCustom.transition).toBe('cube-3d');
    expect(viCustom.pptxTransition).toBe('cube');
    expect(viCustom.parallax.enabled).toBe(true);
    expect(viCustom.parallax.intensity).toBeGreaterThanOrEqual(0.85);
    expect(viCustom.matchedSignals).toContain('tempo:slow');

    const enCustom = resolveMotion('fast glitch hacker presentation with no parallax');
    expect(enCustom.source).toBe('prompt-synthesized');
    expect(enCustom.transition).toBe('glitch');
    expect(enCustom.parallax.enabled).toBe(false);
    expect(enCustom.parallax.intensity).toBe(0);
    expect(enCustom.matchedSignals).toContain('tempo:fast');
  });

  it('applies structured CustomMotionSpec overrides cleanly', () => {
    const custom = resolveMotion({
      preset: 'historical',
      transition: 'origami-fold',
      transitionDurationMs: 1200,
      elementAnimation: 'brick-snap',
      parallaxIntensity: 0.92,
      pptxMorphParallax: true,
    });

    expect(custom.source).toBe('custom-override');
    expect(custom.transition).toBe('origami-fold');
    expect(custom.pptxTransition).toBe('flip');
    expect(custom.transitionDurationMs).toBe(1200);
    expect(custom.elementAnimation).toBe('brick-snap');
    expect(custom.parallax.intensity).toBe(0.92);
    expect(custom.parallax.pptxMorphParallax).toBe(true);
  });

  it('falls back gracefully to minimalist on empty/null inputs', () => {
    expect(resolveMotion(undefined).id).toBe('minimalist');
    expect(resolveMotion(null).id).toBe('minimalist');
    expect(resolveMotion('   ').id).toBe('minimalist');
  });

  it('does not false-trigger on Vietnamese homographs (nhiều/này/khởi nghiệp) or English "slide"/"side-scrolling"', () => {
    const viStartup = resolveMotion('slide này có nhiều hiệu ứng đẹp cho dự án khởi nghiệp');
    expect(viStartup.transition).not.toBe('glitch');
    expect(viStartup.transition).not.toBe('push');
    expect(viStartup.elementAnimation).not.toBe('bounce-pop');
    expect(viStartup.parallax.style).not.toBe('stepped-blocks');

    const enMinimal = resolveMotion('minimalist slide deck with calm feel');
    expect(enMinimal.transition).toBe('fade');

    const enArcade = resolveMotion('side-scrolling retro arcade pixel game');
    expect(enArcade.transition).toBe('pixel-wipe');
    expect(enArcade.parallax.style).toBe('side-scroller');

    // createStarterDeck preserves custom motion prompt string rather than degrading to 'custom-*'
    const customPrompt = 'slow cinematic origami with heavy parallax';
    const deck = createStarterDeck({ topic: 'Test', preset: customPrompt });
    expect(deck.motion).toBe(customPrompt);
    const reResolved = resolveMotion(deck.motion);
    expect(reResolved.matchedSignals).toContain('tempo:slow');
    expect(reResolved.parallax.intensity).toBeGreaterThanOrEqual(0.85);
  });

  it('prevents substring hijacks on Enterprise/MBA/Seminar prompts and honors per-slide parallax/click triggers', () => {
    // Previously "sustainable" -> "ai" (tech) and "ecosystem" -> "stem"/"eco" tied with "executive"
    const seminar = resolveMotion('Executive Seminar on Sustainable Ecosystem Growth');
    expect(seminar.id).toBe('custom-keynote-seminar');
    expect(seminar.transition).not.toBe('glitch');

    // Previously "bài" & "đại" matched "ai" -> tech
    const agm = resolveMotion('Bài thuyết trình đại hội cổ đông thường niên');
    expect(agm.id).toBe('custom-corporate-board');

    const mba = resolveMotion('MBA Case Study Valuation and Strategic Options');
    expect(mba.id).toBe('custom-mba-case');

    // parallaxEnabled: false MUST also turn off PPTX Morph parallax unless explicitly overridden
    const noParallax = resolveMotion({
      preset: 'tech',
      parallaxEnabled: false,
      pptxTrigger: 'click',
    });
    expect(noParallax.parallax.enabled).toBe(false);
    expect(noParallax.parallax.pptxMorphParallax).toBe(false);
    expect(noParallax.pptxTrigger).toBe('click');
  });
});
