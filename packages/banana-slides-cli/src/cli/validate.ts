import fs from 'node:fs';
import path from 'node:path';
import { contrastRatio } from '../knowledge/design-system.js';
import { resolveMotion } from '../motion/resolver.js';
import { resolveDeckTheme } from '../renderers/html/renderer.js';
import { DeckSpecSchema, type DeckSpec } from '../types/deck.js';

export interface ValidateDeckOptions {
  /** Optional directory containing the deck JSON to verify relative local slide.image paths. */
  baseDir?: string;
}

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
export function validateDeckSpec(
  raw: unknown,
  options: ValidateDeckOptions = {},
): DeckValidationReport {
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
    if (slide.layout === 'hero' && (slide.bullets?.length ?? 0) > 4) {
      warnings.push(`${label}: hero layout has ${slide.bullets!.length} bullets; PPTX displays at most 4 hero pills.`);
    }
    if (slide.layout === 'chart') {
      if (!slide.chart) {
        warnings.push(`${label}: layout is "chart" but no chart specification was provided.`);
      } else {
        const expectedLen = slide.chart.labels.length;
        for (const series of slide.chart.series) {
          if (series.values.length !== expectedLen) {
            warnings.push(
              `${label}: chart series "${series.name}" has ${series.values.length} values for ${expectedLen} labels; renderers will pad/truncate to match.`,
            );
          }
        }
      }
    }
    if (slide.layout === 'metrics') {
      if (!slide.metrics || slide.metrics.length === 0) {
        warnings.push(`${label}: layout is "metrics" but metrics array is empty.`);
      } else if (slide.metrics.length > 4) {
        warnings.push(`${label}: has ${slide.metrics.length} metrics; PPTX displays at most 4 metric cards.`);
      }
    }
    if (slide.layout === 'cards') {
      if (!slide.cards || slide.cards.length === 0) {
        warnings.push(`${label}: layout is "cards" but cards array is empty.`);
      } else if (slide.cards.length > 6) {
        warnings.push(`${label}: has ${slide.cards.length} cards; PPTX displays at most 6 cards.`);
      }
    }
    if (slide.layout === 'timeline') {
      if (!slide.timeline || slide.timeline.length === 0) {
        warnings.push(`${label}: layout is "timeline" but timeline array is empty.`);
      } else if (slide.timeline.length > 5) {
        warnings.push(`${label}: has ${slide.timeline.length} timeline steps; PPTX displays at most 5 steps.`);
      }
    }
    if (slide.layout === 'comparison') {
      if (!slide.comparison || slide.comparison.length === 0) {
        warnings.push(`${label}: layout is "comparison" but comparison array is empty.`);
      } else if (slide.comparison.length > 3) {
        warnings.push(`${label}: has ${slide.comparison.length} comparison columns; PPTX displays at most 3 columns.`);
      }
    }
    if (slide.layout === 'table') {
      if (!slide.table) {
        warnings.push(`${label}: layout is "table" but no table specification was provided.`);
      } else {
        const expectedCols = slide.table.headers.length;
        if (slide.table.rows.length > 10) {
          warnings.push(`${label}: table has ${slide.table.rows.length} rows; PPTX renders at most 10 body rows.`);
        }
        slide.table.rows.forEach((row, rIdx) => {
          if (row.length !== expectedCols) {
            warnings.push(
              `${label}: table row ${rIdx + 1} has ${row.length} cells vs ${expectedCols} headers; renderers will normalize cell count.`,
            );
          }
        });
      }
    }
    if (slide.layout === 'two-column' && !slide.leftColumn && !slide.rightColumn) {
      warnings.push(`${label}: layout is "two-column" but neither leftColumn nor rightColumn was provided.`);
    }
    if (slide.layout === 'diagram') {
      if (!slide.diagram) {
        warnings.push(`${label}: layout is "diagram" but no diagram specification was provided; renderer will synthesize a basic fallback.`);
      } else {
        const d = slide.diagram;
        if (d.mode === '3d' && (!d.scene3d || d.scene3d.parts.length === 0)) {
          warnings.push(`${label}: diagram.mode is "3d" without scene3d.parts; renderer will fall back to a static schematic.`);
        }
        if (d.mode === 'isometric' && !d.isometric) {
          warnings.push(`${label}: diagram.mode is "isometric" without an isometric payload.`);
        }
        if (d.mode === 'tactile' && !d.tactile) {
          warnings.push(`${label}: diagram.mode is "tactile" without a tactile payload.`);
        }
        if (d.steps && d.steps.length > 7) {
          warnings.push(`${label}: diagram has ${d.steps.length} steps; Visualize craft rules recommend 3-7 crisp Dim & Illuminate steps.`);
        }
      }
    }
    if (slide.layout === 'story' && !slide.image) {
      warnings.push(
        `${label}: layout is "story" without an image; generate style-matched artwork via "banana-slides-cli visual-briefs <deck.json> --json" and set slide.image.src.`,
      );
    }
    if (slide.image?.src) {
      const src = slide.image.src.trim();
      const isRemoteOrData = /^(https?:|data:)/i.test(src);
      const isUnsafeScheme =
        /^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(src) && !/^[a-zA-Z]:[\\/]/.test(src);
      if (isUnsafeScheme && !isRemoteOrData) {
        warnings.push(`${label}: unsafe image URI scheme in slide.image.src ("${src}") will be ignored.`);
      } else if (!isRemoteOrData && options.baseDir) {
        const resolvedImg = path.isAbsolute(src) ? src : path.resolve(options.baseDir, src);
        if (!fs.existsSync(resolvedImg)) {
          warnings.push(
            `${label}: image file not found at "${src}" (expected ${resolvedImg}); generate it using "banana-slides-cli visual-briefs <deck.json> --json".`,
          );
        }
      }
    }
  });

  if (deck.slides.length >= 4 && layouts.size === 1) {
    warnings.push(
      `All ${deck.slides.length} slides use the same layout ("${Array.from(layouts)[0]}"); vary layouts for stronger audience engagement.`,
    );
  }

  const motion = resolveMotion(deck.motion);
  const theme = resolveDeckTheme(deck, motion);

  const textBgContrast = contrastRatio(theme.text, theme.background);
  if (textBgContrast < 4.5) {
    warnings.push(
      `WCAG contrast warning: theme text (${theme.text}) vs background (${theme.background}) is ${textBgContrast}:1 (< 4.5:1 AA minimum).`,
    );
  }
  const textSurfaceContrast = contrastRatio(theme.text, theme.surface);
  if (textSurfaceContrast < 4.5) {
    warnings.push(
      `WCAG contrast warning: theme text (${theme.text}) vs surface (${theme.surface}) is ${textSurfaceContrast}:1 (< 4.5:1 AA minimum).`,
    );
  }
  const primaryBgContrast = contrastRatio(theme.primary, theme.background);
  if (primaryBgContrast < 3.0) {
    warnings.push(
      `WCAG contrast warning: theme primary (${theme.primary}) vs background (${theme.background}) is ${primaryBgContrast}:1 (< 3.0:1 UI contrast minimum).`,
    );
  }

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
