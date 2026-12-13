import { resolveMotion } from '../motion/resolver.js';
import { DeckSpecSchema, type DeckSpec } from '../types/deck.js';

export interface DeckValidationReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
  stats?: {
    slideCount: number;
    uniqueLayouts: string[];
    resolvedMotionId: string;
    pptxTransition: string;
    parallaxStyle: string;
  };
}

/**
 * Validates a raw JSON object against DeckSpecSchema and runs presentation
 * UX/readability checks (headline length, bullet density, layout variety).
 */
export function validateDeckSpec(raw: unknown): DeckValidationReport {
  const parsed = DeckSpecSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map(
        (issue) => `${issue.path.join('.') || '<root>'}: ${issue.message}`,
      ),
      warnings: [],
    };
  }

  const deck: DeckSpec = parsed.data;
  const warnings: string[] = [];
  const layouts = new Set<string>();

  deck.slides.forEach((slide, idx) => {
    const label = `Slide ${idx + 1}`;
    layouts.add(slide.layout);

    if (slide.title.length > 90) {
      warnings.push(`${label}: title exceeds 90 characters (${slide.title.length}); consider tightening for slide legibility.`);
    }
    if ((slide.bullets?.length ?? 0) > 6) {
      warnings.push(`${label}: has ${slide.bullets!.length} bullets; keep <= 6 bullets per slide to avoid visual clutter.`);
    }
    if (slide.layout === 'chart' && !slide.chart) {
      warnings.push(`${label}: layout is "chart" but no chart specification was provided.`);
    }
    if (slide.layout === 'table' && !slide.table) {
      warnings.push(`${label}: layout is "table" but no table specification was provided.`);
    }
    if (slide.layout === 'metrics' && (!slide.metrics || slide.metrics.length === 0)) {
      warnings.push(`${label}: layout is "metrics" but metrics array is empty.`);
    }
  });

  if (deck.slides.length >= 4 && layouts.size === 1) {
    warnings.push(
      `All ${deck.slides.length} slides use the same layout ("${Array.from(layouts)[0]}"); vary layouts for stronger audience engagement.`,
    );
  }

  const motion = resolveMotion(deck.motion);

  return {
    valid: true,
    errors: [],
    warnings,
    stats: {
      slideCount: deck.slides.length,
      uniqueLayouts: Array.from(layouts),
      resolvedMotionId: motion.id,
      pptxTransition: motion.pptxTransition,
      parallaxStyle: motion.parallax.style,
    },
  };
}
