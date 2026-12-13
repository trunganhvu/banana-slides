/**
 * Knowledge engine types covering all 57 bundled CSV datasets
 * (52 UI/UX Pro Max + 5 Visualize v4 Studio) and 6 slide reference guides.
 */

export type KnowledgeDomain =
  | 'style'
  | 'color'
  | 'typography'
  | 'chart'
  | 'icons'
  | 'motion'
  | 'landing'
  | 'product'
  | 'ux'
  | 'reasoning'
  | 'web'
  | 'react-perf'
  | 'google-fonts'
  | 'slide-strategy'
  | 'slide-layout'
  | 'slide-chart'
  | 'slide-copy'
  | 'slide-background'
  | 'slide-color-logic'
  | 'slide-layout-logic'
  | 'slide-typography'
  | 'brand-cip-style'
  | 'brand-cip-industry'
  | 'brand-cip-deliverable'
  | 'brand-cip-mockup'
  | 'brand-icon-style'
  | 'brand-logo-color'
  | 'brand-logo-industry'
  | 'brand-logo-style'
  | 'visualize-color-lock'
  | 'visualize-spreads'
  | 'visualize-materials'
  | 'visualize-craft'
  | 'visualize-primitives';

export type StackName =
  | 'angular'
  | 'astro'
  | 'avalonia'
  | 'flutter'
  | 'html-tailwind'
  | 'javafx'
  | 'jetpack-compose'
  | 'laravel'
  | 'nextjs'
  | 'nuxt-ui'
  | 'nuxtjs'
  | 'pyside6-qss'
  | 'react-native'
  | 'react'
  | 'shadcn'
  | 'svelte'
  | 'swiftui'
  | 'threejs'
  | 'uno'
  | 'uwp'
  | 'vue'
  | 'winui'
  | 'wpf';

export interface DatasetEntry {
  id: string;
  group: 'core' | 'slides' | 'brand' | 'stacks' | 'visualize';
  relativePath: string;
  searchColumns: string[];
  titleColumn: string;
}

export interface SearchMatch {
  datasetId: string;
  group: DatasetEntry['group'];
  score: number;
  title: string;
  row: Record<string, string>;
}

export interface SearchResponse {
  query: string;
  domain: string;
  totalRowsScanned: number;
  matches: SearchMatch[];
}

export type VisualEngineCode = 'A' | 'C';

export type RecommendedDiagramMode = '3d' | 'tactile' | 'isometric';

export type VisualSpreadKind =
  | 'cutaway-vessel'
  | 'exploded-stack'
  | 'axial-cutaway'
  | 'linked-train'
  | 'concept-plate'
  | 'system-tiers';

export interface VisualTopicRouteResult {
  engine: VisualEngineCode;
  name: string;
  tagline: string;
  recommendedDiagramMode: RecommendedDiagramMode;
  recommendedSpread: VisualSpreadKind;
  recommendedMotionPreset: 'studio-clay' | 'tactile-diagram';
  reason: string;
  confidence: number;
  ambiguous: boolean;
  matchedSignals: string[];
  recommendedPrimitives: string[];
}

export interface DesignSystemRecommendation {
  query: string;
  slideCount: number;
  palette: {
    name: string;
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    muted: string;
    notes?: string;
  };
  typography: {
    pairingName: string;
    headingFont: string;
    bodyFont: string;
    googleFontsUrl?: string;
    mood?: string;
  };
  uiStyle: {
    name: string;
    category: string;
    keywords: string;
    effects: string;
  };
  slideStrategy: {
    name: string;
    structure: string;
    narrativeArc: string;
    tone: string;
  };
  recommendedLayouts: Array<{
    name: string;
    useCase: string;
    visualWeight: string;
  }>;
  recommendedCharts: Array<{
    chartType: string;
    bestFor: string;
    accessibilityNotes: string;
  }>;
  copywritingFormula: {
    name: string;
    components: string;
    exampleTemplate: string;
  };
  motionRecommendation: {
    presetId: string;
    name: string;
    transition: string;
    parallaxStyle: string;
  };
  visualDirection: VisualDirectionSpec;
  visualRouting: VisualTopicRouteResult;
  uxGuardrails: string[];
  antiPatterns: string[];
}

export interface VisualDirectionSpec {
  styleId: string;
  artMedium: string;
  lightingAndMood: string;
  colorGrading: string;
  compositionRules: string;
  negativePrompt: string;
  recommendedStorySlots: string;
}

export interface VisualBriefItem {
  slideNumber: number;
  slideId: string;
  layout: string;
  title: string;
  suggestedAssetPath: string;
  aspectRatio: '16:9' | '4:3';
  placement: 'full-bleed' | 'backdrop' | 'split-left' | 'split-right';
  recommendedKenBurns:
    | 'none'
    | 'zoom-in'
    | 'zoom-out'
    | 'pan-left'
    | 'pan-right'
    | 'sail-out'
    | 'sail-return';
  prompt: string;
  negativePrompt: string;
  visualRoute?: Pick<
    VisualTopicRouteResult,
    'engine' | 'name' | 'recommendedDiagramMode' | 'recommendedSpread' | 'confidence' | 'matchedSignals'
  >;
}

export interface DeckVisualBriefReport {
  deckTitle: string;
  aspectRatio: '16:9' | '4:3';
  motionPresetId: string;
  visualDirection: VisualDirectionSpec;
  briefs: VisualBriefItem[];
}
