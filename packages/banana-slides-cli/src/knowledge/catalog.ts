import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  DatasetEntry,
  KnowledgeDomain,
  SearchMatch,
  SearchResponse,
  StackName,
} from '../types/knowledge.js';
import { Bm25Index } from './bm25.js';
import { parseCsv } from './csv-parser.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Resolves the bundled `data/` directory whether executed from `src/` (dev/tests)
 * or `dist/` (compiled npm package).
 */
export function resolveDataRoot(): string {
  const candidates = [
    path.resolve(__dirname, '../../data'),
    path.resolve(__dirname, '../../../data'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'core', 'styles.csv'))) {
      return dir;
    }
  }
  throw new Error(
    `Could not locate banana-slides-cli data directory. Checked: ${candidates.join(', ')}`,
  );
}

const STACK_NAMES: readonly StackName[] = [
  'angular',
  'astro',
  'avalonia',
  'flutter',
  'html-tailwind',
  'javafx',
  'jetpack-compose',
  'laravel',
  'nextjs',
  'nuxt-ui',
  'nuxtjs',
  'pyside6-qss',
  'react-native',
  'react',
  'shadcn',
  'svelte',
  'swiftui',
  'threejs',
  'uno',
  'uwp',
  'vue',
  'winui',
  'wpf',
];

export const AVAILABLE_STACKS: readonly StackName[] = STACK_NAMES;

export const CORE_AND_EXTENDED_DATASETS: readonly DatasetEntry[] = [
  // 13 core UI/UX Pro Max CSV datasets
  {
    id: 'style',
    group: 'core',
    relativePath: 'core/styles.csv',
    searchColumns: ['Style ID', 'Style Category', 'Aliases', 'Keywords', 'Best For', 'Type', 'AI Prompt Keywords', 'Effects & Animation'],
    titleColumn: 'Style Category',
  },
  {
    id: 'color',
    group: 'core',
    relativePath: 'core/colors.csv',
    searchColumns: ['Product Type', 'Notes'],
    titleColumn: 'Product Type',
  },
  {
    id: 'typography',
    group: 'core',
    relativePath: 'core/typography.csv',
    searchColumns: ['Font Pairing Name', 'Category', 'Mood/Style Keywords', 'Best For', 'Heading Font', 'Body Font'],
    titleColumn: 'Font Pairing Name',
  },
  {
    id: 'chart',
    group: 'core',
    relativePath: 'core/charts.csv',
    searchColumns: ['Data Type', 'Keywords', 'Best Chart Type', 'When to Use', 'Accessibility Notes'],
    titleColumn: 'Best Chart Type',
  },
  {
    id: 'icons',
    group: 'core',
    relativePath: 'core/icons.csv',
    searchColumns: ['Category', 'Icon Name', 'Keywords', 'Best For', 'Library', 'Semantic Role'],
    titleColumn: 'Icon Name',
  },
  {
    id: 'motion',
    group: 'core',
    relativePath: 'core/motion.csv',
    searchColumns: ['Category', 'Intensity Tier', 'Keywords', 'Trigger', 'Easing', 'Framework Notes'],
    titleColumn: 'Category',
  },
  {
    id: 'landing',
    group: 'core',
    relativePath: 'core/landing.csv',
    searchColumns: ['Pattern ID', 'Pattern Name', 'Aliases', 'Keywords', 'Section Order', 'Conversion Optimization'],
    titleColumn: 'Pattern Name',
  },
  {
    id: 'product',
    group: 'core',
    relativePath: 'core/products.csv',
    searchColumns: ['Product Type', 'Keywords', 'Primary Style Recommendation', 'Secondary Styles', 'Key Considerations'],
    titleColumn: 'Product Type',
  },
  {
    id: 'ux',
    group: 'core',
    relativePath: 'core/ux-guidelines.csv',
    searchColumns: ['Category', 'Issue', 'Description', 'Platform', 'Do', "Don't"],
    titleColumn: 'Issue',
  },
  {
    id: 'reasoning',
    group: 'core',
    relativePath: 'core/ui-reasoning.csv',
    searchColumns: ['UI_Category', 'Recommended_Pattern', 'Style_Priority', 'Color_Mood', 'Typography_Mood', 'Key_Effects', 'Anti_Patterns'],
    titleColumn: 'UI_Category',
  },
  {
    id: 'web',
    group: 'core',
    relativePath: 'core/app-interface.csv',
    searchColumns: ['Category', 'Issue', 'Keywords', 'Description', 'Do'],
    titleColumn: 'Issue',
  },
  {
    id: 'react-perf',
    group: 'core',
    relativePath: 'core/react-performance.csv',
    searchColumns: ['Category', 'Issue', 'Keywords', 'Description', 'Do'],
    titleColumn: 'Issue',
  },
  {
    id: 'google-fonts',
    group: 'core',
    relativePath: 'core/google-fonts.csv',
    searchColumns: ['Family', 'Category', 'Stroke', 'Classifications', 'Keywords', 'Subsets', 'Designers'],
    titleColumn: 'Family',
  },

  // 8 Slide-specific datasets
  {
    id: 'slide-strategy',
    group: 'slides',
    relativePath: 'slides/slide-strategies.csv',
    searchColumns: ['strategy_name', 'keywords', 'goal', 'audience', 'tone', 'narrative_arc', 'structure'],
    titleColumn: 'strategy_name',
  },
  {
    id: 'slide-layout',
    group: 'slides',
    relativePath: 'slides/slide-layouts.csv',
    searchColumns: ['layout_name', 'keywords', 'use_case', 'recommended_for', 'content_zones'],
    titleColumn: 'layout_name',
  },
  {
    id: 'slide-chart',
    group: 'slides',
    relativePath: 'slides/slide-charts.csv',
    searchColumns: ['chart_type', 'keywords', 'best_for', 'data_type', 'when_to_use', 'slide_context'],
    titleColumn: 'chart_type',
  },
  {
    id: 'slide-copy',
    group: 'slides',
    relativePath: 'slides/slide-copy.csv',
    searchColumns: ['formula_name', 'keywords', 'components', 'use_case', 'emotion_trigger', 'slide_type'],
    titleColumn: 'formula_name',
  },
  {
    id: 'slide-background',
    group: 'slides',
    relativePath: 'slides/slide-backgrounds.csv',
    searchColumns: ['slide_type', 'image_category', 'overlay_style', 'search_keywords'],
    titleColumn: 'slide_type',
  },
  {
    id: 'slide-color-logic',
    group: 'slides',
    relativePath: 'slides/slide-color-logic.csv',
    searchColumns: ['emotion', 'background', 'accent_usage', 'card_style'],
    titleColumn: 'emotion',
  },
  {
    id: 'slide-layout-logic',
    group: 'slides',
    relativePath: 'slides/slide-layout-logic.csv',
    searchColumns: ['goal', 'emotion', 'layout_pattern', 'direction', 'visual_weight'],
    titleColumn: 'layout_pattern',
  },
  {
    id: 'slide-typography',
    group: 'slides',
    relativePath: 'slides/slide-typography.csv',
    searchColumns: ['content_type', 'primary_size', 'weight_contrast', 'letter_spacing'],
    titleColumn: 'content_type',
  },

  // 8 Brand / CIP / Logo / Icon datasets
  {
    id: 'brand-cip-style',
    group: 'brand',
    relativePath: 'brand/cip/styles.csv',
    searchColumns: ['Style Name', 'Category', 'Keywords', 'Description', 'Mood', 'Best For'],
    titleColumn: 'Style Name',
  },
  {
    id: 'brand-cip-industry',
    group: 'brand',
    relativePath: 'brand/cip/industries.csv',
    searchColumns: ['Industry', 'Keywords', 'CIP Style', 'Mood', 'Key Deliverables'],
    titleColumn: 'Industry',
  },
  {
    id: 'brand-cip-deliverable',
    group: 'brand',
    relativePath: 'brand/cip/deliverables.csv',
    searchColumns: ['Deliverable', 'Category', 'Keywords', 'Description', 'Best Practices'],
    titleColumn: 'Deliverable',
  },
  {
    id: 'brand-cip-mockup',
    group: 'brand',
    relativePath: 'brand/cip/mockup-contexts.csv',
    searchColumns: ['Context Name', 'Category', 'Keywords', 'Scene Description', 'Best For'],
    titleColumn: 'Context Name',
  },
  {
    id: 'brand-icon-style',
    group: 'brand',
    relativePath: 'brand/icon/styles.csv',
    searchColumns: ['name', 'description', 'best_for', 'keywords'],
    titleColumn: 'name',
  },
  {
    id: 'brand-logo-color',
    group: 'brand',
    relativePath: 'brand/logo/colors.csv',
    searchColumns: ['Palette Name', 'Category', 'Keywords', 'Psychology', 'Best For'],
    titleColumn: 'Palette Name',
  },
  {
    id: 'brand-logo-industry',
    group: 'brand',
    relativePath: 'brand/logo/industries.csv',
    searchColumns: ['Industry', 'Keywords', 'Recommended Styles', 'Common Symbols', 'Mood'],
    titleColumn: 'Industry',
  },
  {
    id: 'brand-logo-style',
    group: 'brand',
    relativePath: 'brand/logo/styles.csv',
    searchColumns: ['Style Name', 'Category', 'Keywords', 'Best For', 'Era'],
    titleColumn: 'Style Name',
  },

  // 5 Vendored Visualize v4 Studio datasets
  {
    id: 'visualize-color-lock',
    group: 'visualize',
    relativePath: 'visualize/color-lock.csv',
    searchColumns: ['Token ID', 'Group', 'Engine', 'Light Hex', 'Dark Hex', 'Albedo Hex', 'Semantic Role', 'Usage Guidance'],
    titleColumn: 'Token ID',
  },
  {
    id: 'visualize-spreads',
    group: 'visualize',
    relativePath: 'visualize/spreads.csv',
    searchColumns: ['Spread ID', 'Best For', 'Keywords', 'Overview Box', 'Callout Rails'],
    titleColumn: 'Spread ID',
  },
  {
    id: 'visualize-materials',
    group: 'visualize',
    relativePath: 'visualize/materials.csv',
    searchColumns: ['Material ID', 'Family', 'Finish Type', 'Best For', 'Keywords'],
    titleColumn: 'Material ID',
  },
  {
    id: 'visualize-craft',
    group: 'visualize',
    relativePath: 'visualize/craft-rules.csv',
    searchColumns: ['Rule ID', 'Category', 'Rule', 'Rationale', 'Keywords'],
    titleColumn: 'Rule ID',
  },
  {
    id: 'visualize-primitives',
    group: 'visualize',
    relativePath: 'visualize/primitives.csv',
    searchColumns: ['Primitive ID', 'Engine', 'Mode', 'Purpose', 'Key Parameters', 'Best For'],
    titleColumn: 'Primitive ID',
  },
];

export const STACK_DATASETS: readonly DatasetEntry[] = STACK_NAMES.map((stack) => ({
  id: `stack:${stack}`,
  group: 'stacks' as const,
  relativePath: `stacks/${stack}.csv`,
  searchColumns: ['Category', 'Guideline', 'Description', 'Do', "Don't", 'Code Good'],
  titleColumn: 'Guideline',
}));

export const ALL_DATASETS: readonly DatasetEntry[] = [
  ...CORE_AND_EXTENDED_DATASETS,
  ...STACK_DATASETS,
];

export const SLIDE_GUIDE_NAMES = [
  'copywriting-formulas',
  'create',
  'html-template',
  'layout-patterns',
  'slide-strategies',
  'visual-illustration',
] as const;

export type SlideGuideName = (typeof SLIDE_GUIDE_NAMES)[number];

interface LoadedDataset {
  entry: DatasetEntry;
  rows: Record<string, string>[];
  index: Bm25Index<Record<string, string>>;
}

const datasetCache = new Map<string, LoadedDataset>();

function getDatasetEntry(id: string): DatasetEntry | undefined {
  return ALL_DATASETS.find((d) => d.id === id);
}

export function loadDataset(id: string): LoadedDataset {
  const cached = datasetCache.get(id);
  if (cached) return cached;

  const entry = getDatasetEntry(id);
  if (!entry) {
    throw new Error(`Unknown knowledge dataset "${id}".`);
  }

  const fullPath = path.join(resolveDataRoot(), entry.relativePath);
  const raw = fs.readFileSync(fullPath, 'utf-8');
  const rows = parseCsv(raw);
  const index = new Bm25Index(rows, (row) =>
    entry.searchColumns.map((col) => row[col] ?? '').join(' '),
  );

  const loaded: LoadedDataset = { entry, rows, index };
  datasetCache.set(id, loaded);
  return loaded;
}

export function loadSlideGuide(name: SlideGuideName): string {
  const fullPath = path.join(resolveDataRoot(), 'slides', 'guides', `${name}.md`);
  return fs.readFileSync(fullPath, 'utf-8');
}

export function listDatasets(): Array<{
  id: string;
  group: DatasetEntry['group'];
  relativePath: string;
}> {
  return ALL_DATASETS.map((d) => ({
    id: d.id,
    group: d.group,
    relativePath: d.relativePath,
  }));
}

export interface SearchOptions {
  domain?: KnowledgeDomain | 'all' | 'slides' | 'core' | 'brand' | 'visualize';
  stack?: StackName;
  limit?: number;
}

export function searchKnowledge(query: string, options: SearchOptions = {}): SearchResponse {
  const limit = Math.max(1, Math.min(25, options.limit ?? 5));
  const domainLabel = options.stack ? `stack:${options.stack}` : options.domain ?? 'all';

  let targetEntries: readonly DatasetEntry[];

  if (options.stack) {
    const entry = getDatasetEntry(`stack:${options.stack}`);
    if (!entry) {
      throw new Error(`Unknown stack "${options.stack}".`);
    }
    targetEntries = [entry];
  } else if (!options.domain || options.domain === 'all') {
    targetEntries = CORE_AND_EXTENDED_DATASETS;
  } else if (
    options.domain === 'slides' ||
    options.domain === 'core' ||
    options.domain === 'brand' ||
    options.domain === 'visualize'
  ) {
    targetEntries = CORE_AND_EXTENDED_DATASETS.filter((d) => d.group === options.domain);
  } else {
    const single = getDatasetEntry(options.domain);
    if (!single) {
      throw new Error(`Unknown knowledge domain "${options.domain}".`);
    }
    targetEntries = [single];
  }

  let totalRowsScanned = 0;
  const allMatches: SearchMatch[] = [];

  for (const entry of targetEntries) {
    const loaded = loadDataset(entry.id);
    totalRowsScanned += loaded.rows.length;
    const hits = loaded.index.search(query, limit);
    for (const hit of hits) {
      allMatches.push({
        datasetId: entry.id,
        group: entry.group,
        score: hit.score,
        title: hit.item[entry.titleColumn] || Object.values(hit.item)[0] || entry.id,
        row: hit.item,
      });
    }
  }

  allMatches.sort((a, b) => b.score - a.score);

  return {
    query,
    domain: domainLabel,
    totalRowsScanned,
    matches: allMatches.slice(0, limit),
  };
}
