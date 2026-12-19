import {
  contrastRatio,
  pickOnColor,
  resolveAdaptiveTextTokens,
  resolveDeckTheme,
  resolveSlideImage,
  stripInlineMarkers,
} from '../core/index.js';
import { resolveMotion, resolveSlideMotion } from '../motion/resolver.js';
import { DeckSpecSchema, type DeckMotionInput, type DeckSpec, type TableCellSpec } from '../types/deck.js';

export interface ValidateDeckOptions {
  /** Optional directory containing the deck JSON to verify relative local slide.image paths. */
  baseDir?: string;
  /** Optional CLI motion override (--motion) so WCAG & transition checks validate the real target motion. */
  motionOverride?: DeckMotionInput;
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

function tableCellLen(cell: TableCellSpec | undefined): number {
  if (cell === undefined) return 0;
  return stripInlineMarkers(typeof cell === 'string' ? cell : cell.text).length;
}

/**
 * Validates a raw JSON object against DeckSpecSchema and runs presentation
 * UX, asset parity, and full WCAG 2.1 contrast guardrails.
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
  const motion = resolveMotion(options.motionOverride ?? deck.motion);
  const theme = resolveDeckTheme(deck, motion);

  deck.slides.forEach((slide, idx) => {
    const label = `Slide ${idx + 1}`;
    layouts.add(slide.layout);

    if (slide.title.length > 90) {
      warnings.push(`${label}: title exceeds 90 characters (${slide.title.length}); consider tightening for slide legibility.`);
    }
    if ((slide.bullets?.length ?? 0) > 6) {
      warnings.push(`${label}: has ${slide.bullets!.length} bullets; keep <= 6 bullets per slide to avoid visual clutter.`);
    }
    if (slide.bullets) {
      slide.bullets.forEach((b, bIdx) => {
        const cleanLen = stripInlineMarkers(b).length;
        if (cleanLen > 160) {
          warnings.push(`${label}: bullet ${bIdx + 1} has ${cleanLen} characters (> 160); shorten so audience can scan in 3 seconds.`);
        }
      });
    }
    if (slide.layout === 'hero' && (slide.bullets?.length ?? 0) > 4) {
      warnings.push(`${label}: hero layout has ${slide.bullets!.length} bullets; PPTX displays at most 4 hero pills.`);
    }
    if (slide.layout === 'chart' && !slide.views?.length) {
      if (!slide.chart) {
        warnings.push(`${label}: layout is "chart" but no chart specification was provided.`);
      } else {
        const expectedLen = slide.chart.labels.length;
        for (const series of slide.chart.series) {
          if (series.values.length !== expectedLen) {
            warnings.push(
              `${label}: chart series "${series.name}" has ${series.values.length} values for ${expectedLen} labels; renderers will preserve gaps or truncate to match.`,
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
    if (slide.layout === 'hero-metric' && !slide.heroMetric && (!slide.metrics || slide.metrics.length === 0)) {
      warnings.push(`${label}: layout is "hero-metric" without heroMetric or metrics[0].`);
    }
    if (slide.layout === 'callout' && !slide.callout) {
      warnings.push(`${label}: layout is "callout" without callout specification.`);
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
    if (slide.layout === 'table' && !slide.views?.length) {
      if (!slide.table) {
        warnings.push(`${label}: layout is "table" but no table specification was provided.`);
      } else {
        const expectedCols = slide.table.headers.length;
        if (expectedCols > 6) {
          warnings.push(`${label}: table has ${expectedCols} columns (> 6); split or summarize for readable slide density.`);
        }
        if (slide.table.rows.length > 10) {
          warnings.push(`${label}: table has ${slide.table.rows.length} rows; PPTX renders at most 10 body rows.`);
        }
        slide.table.rows.forEach((row, rIdx) => {
          if (row.length !== expectedCols) {
            warnings.push(
              `${label}: table row ${rIdx + 1} has ${row.length} cells vs ${expectedCols} headers; renderers will normalize cell count.`,
            );
          }
          if (row.some((c) => tableCellLen(c) > 95)) {
            warnings.push(`${label}: table row ${rIdx + 1} has a cell exceeding 95 characters; consider trimming for compact tabular alignment.`);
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
    if (!slide.views?.length) {
      if (slide.layout === 'glyph-hero' && !slide.glyphHero) {
        warnings.push(`${label}: layout is "glyph-hero" without glyphHero specification.`);
      }
      if (slide.layout === 'chapter-grid' && (!slide.chapters || slide.chapters.length === 0)) {
        warnings.push(`${label}: layout is "chapter-grid" without chapters array.`);
      }
      if (slide.layout === 'flow-stream' && !slide.flowStream) {
        warnings.push(`${label}: layout is "flow-stream" without flowStream specification.`);
      }
      if (slide.layout === 'leaderboard' && (!slide.leaderboard || slide.leaderboard.items.length === 0)) {
        warnings.push(`${label}: layout is "leaderboard" without leaderboard.items.`);
      }
      if (slide.layout === 'timeline-scrubber' && (!slide.timelineScrubber || slide.timelineScrubber.frames.length < 2)) {
        warnings.push(`${label}: layout is "timeline-scrubber" without timelineScrubber (>= 2 frames).`);
      }
      if (slide.layout === 'scrollytelling' && (!slide.scrollytelling || slide.scrollytelling.steps.length < 2)) {
        warnings.push(`${label}: layout is "scrollytelling" without scrollytelling.steps (>= 2 steps).`);
      }
    }

    if (slide.image?.src) {
      const resolved = resolveSlideImage(slide.image, options.baseDir, label);
      if (resolved.warning) {
        warnings.push(resolved.warning);
      }
    }

    if (slide.motion) {
      // Touch resolver so malformed partial slide motions are verified cleanly
      resolveSlideMotion(motion, slide.motion);
    }
  });

  if (deck.slides.length >= 4 && layouts.size === 1) {
    warnings.push(
      `All ${deck.slides.length} slides use the same layout ("${Array.from(layouts)[0]}"); vary layouts for stronger audience engagement.`,
    );
  }
  if (deck.presentationMode === 'editorial' && deck.slides.length >= 5) {
    const hasPortal = deck.slides.some((s) => Boolean(s.portal));
    const hasInteractive = deck.slides.some(
      (s) =>
        Boolean(s.views?.length) ||
        ['leaderboard', 'timeline-scrubber', 'flow-stream', 'scrollytelling'].includes(s.layout),
    );
    if (!hasPortal && !hasInteractive) {
      warnings.push(
        'Editorial deck has no thematic portal overrides or interactive data views; consider adding portal sections or segmented views/leaderboards/scrubbers for pacing.',
      );
    }
  }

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
  const mutedBgContrast = contrastRatio(theme.muted, theme.background);
  if (mutedBgContrast < 4.5) {
    warnings.push(
      `WCAG contrast warning: theme muted (${theme.muted}) vs background (${theme.background}) is ${mutedBgContrast}:1 (< 4.5:1 AA minimum).`,
    );
  }
  const primaryBgContrast = contrastRatio(theme.primary, theme.background);
  if (primaryBgContrast < 3.0) {
    warnings.push(
      `WCAG contrast warning: theme primary (${theme.primary}) vs background (${theme.background}) is ${primaryBgContrast}:1 (< 3.0:1 UI contrast minimum).`,
    );
  }
  const accentBgContrast = contrastRatio(theme.accent, theme.background);
  if (accentBgContrast < 4.5) {
    warnings.push(
      `WCAG contrast warning: theme accent (${theme.accent}) vs background (${theme.background}) is ${accentBgContrast}:1 (< 4.5:1 small kicker/tag AA minimum).`,
    );
  }
  const accentSurfaceContrast = contrastRatio(theme.accent, theme.surface);
  if (accentSurfaceContrast < 4.5) {
    warnings.push(
      `WCAG contrast warning: theme accent (${theme.accent}) vs surface (${theme.surface}) is ${accentSurfaceContrast}:1 (< 4.5:1 small tag AA minimum).`,
    );
  }
  const onPrimary = pickOnColor(theme.primary);
  const onPrimaryContrast = contrastRatio(onPrimary, theme.primary);
  if (onPrimaryContrast < 4.5) {
    warnings.push(
      `WCAG contrast warning: computed button/pill foreground (${onPrimary}) vs primary (${theme.primary}) is ${onPrimaryContrast}:1 (< 4.5:1 AA minimum).`,
    );
  }
  const adaptive = resolveAdaptiveTextTokens(theme);
  for (const [label, fg] of [
    ['small primary text', adaptive.primaryText],
    ['callout tone-ok', adaptive.toneOk],
    ['callout tone-warn', adaptive.toneWarn],
    ['callout tone-risk', adaptive.toneRisk],
  ] as const) {
    const bgCr = contrastRatio(fg, theme.background);
    if (bgCr < 4.5) {
      warnings.push(
        `WCAG contrast warning: ${label} (${fg}) vs background (${theme.background}) is ${bgCr}:1 (< 4.5:1 AA minimum).`,
      );
    }
    const sfCr = contrastRatio(fg, theme.surface);
    if (sfCr < 4.5) {
      warnings.push(
        `WCAG contrast warning: ${label} (${fg}) vs surface (${theme.surface}) is ${sfCr}:1 (< 4.5:1 AA minimum).`,
      );
    }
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
