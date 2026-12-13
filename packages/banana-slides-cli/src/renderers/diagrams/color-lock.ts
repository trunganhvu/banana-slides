import type { DiagramAccent } from '../../types/deck.js';

/**
 * Canonical Visualize v4 Studio Color Lock tokens.
 * Single source of truth across Engine A (3D CAD), Engine C (2D Tactile),
 * 2.5D Isometric Architectural Rig, HTML5, and PPTX renderers.
 */

export const STUDIO_BACKDROPS = {
  light: '#f6f5f0',
  dark: '#111317',
} as const;

export const ENGINE_A_CLAY_HEX = {
  clayLight: '#f1f0ea',
  clayMid: '#d6d4cc',
  clayDark: '#9b9991',
  graphite: '#4b4e54',
} as const;

export const ENGINE_A_CLAY_NUM = {
  clayLight: 0xf1f0ea,
  clayMid: 0xd6d4cc,
  clayDark: 0x9b9991,
  graphite: 0x4b4e54,
} as const;

export const ENGINE_C_SURFACES = {
  clayLight: '#f7f6f2',
  clayMid: '#ebe9e2',
  clayDark: '#d4d1c7',
  graphite: '#2d3036',
  ceramicTileLight: '#fbfaf6',
  ceramicTileDark: '#eceae2',
} as const;

/** 5 Canonical v4 Semantic Accents (reserved for active focus & invisible forces). */
export const STUDIO_SEMANTIC_ACCENTS = {
  orange: '#e05a1e',
  cobalt: '#2563eb',
  forest: '#15803d',
  amber: '#b45309',
  crimson: '#dc2626',
} as const;

export const STUDIO_SEMANTIC_ACCENTS_DARK = {
  orange: '#f2733b',
  cobalt: '#60a5fa',
  forest: '#22c55e',
  amber: '#eab308',
  crimson: '#f87171',
} as const;

export type CanonicalAccentKey = keyof typeof STUDIO_SEMANTIC_ACCENTS;
export type StudioThemeMode = 'light' | 'dark';

export function normalizeAccentKey(accent?: DiagramAccent | string): CanonicalAccentKey {
  switch (accent) {
    case 'cobalt':
      return 'cobalt';
    case 'forest':
    case 'teal':
      return 'forest';
    case 'amber':
    case 'gold':
      return 'amber';
    case 'crimson':
    case 'ember':
    case 'ruby':
      return 'crimson';
    case 'orange':
    case 'subject':
    default:
      return 'orange';
  }
}

export function resolveAccentHex(
  accent: DiagramAccent | string | undefined,
  theme: StudioThemeMode = 'light',
): string {
  const key = normalizeAccentKey(accent);
  return theme === 'dark' ? STUDIO_SEMANTIC_ACCENTS_DARK[key] : STUDIO_SEMANTIC_ACCENTS[key];
}

export interface TactileThemePalette {
  stage: string;
  plateFill: string;
  plateStroke: string;
  wellFill: string;
  wellStroke: string;
  wellInsetLine: string;
  wellNumeral: string;
  tileFill: string;
  tileStroke: string;
  tileTopHighlight: string;
  tileInk: string;
  tileSubInk: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  eyebrowInk: string;
  threadInactive: string;
  pipeTrack: string;
  evictEdgeLine: string;
  dotColor: string;
  dotMajorColor: string;
  shadowColor: string;
  shadowOpacity: number;
}

export const TACTILE_THEMES: Record<StudioThemeMode, TactileThemePalette> = {
  light: {
    stage: STUDIO_BACKDROPS.light,
    plateFill: '#f0eee6',
    plateStroke: '#d4d1c7',
    wellFill: '#ebe9e2',
    wellStroke: '#d4d1c7',
    wellInsetLine: '#c9c6bc',
    wellNumeral: '#9e9b92',
    tileFill: ENGINE_C_SURFACES.ceramicTileLight,
    tileStroke: '#d1cec3',
    tileTopHighlight: '#ffffff',
    tileInk: '#1b1b19',
    tileSubInk: '#6a6963',
    ink: '#16171a',
    inkSecondary: '#5b5e66',
    inkMuted: '#81858f',
    eyebrowInk: '#6b6a64',
    threadInactive: '#c8c6be',
    pipeTrack: '#dad7ce',
    evictEdgeLine: '#a9a69d',
    dotColor: '#dedcd4',
    dotMajorColor: '#cac7bd',
    shadowColor: '#121418',
    shadowOpacity: 0.1,
  },
  dark: {
    stage: STUDIO_BACKDROPS.dark,
    plateFill: '#171b22',
    plateStroke: '#2b313d',
    wellFill: '#1c2029',
    wellStroke: '#2e3442',
    wellInsetLine: '#0d0f14',
    wellNumeral: '#626878',
    tileFill: ENGINE_C_SURFACES.ceramicTileDark,
    tileStroke: '#8f929c',
    tileTopHighlight: '#ffffff',
    tileInk: '#1b1b19',
    tileSubInk: '#585751',
    ink: '#f2f2ef',
    inkSecondary: '#a3a7b2',
    inkMuted: '#747986',
    eyebrowInk: '#9ea3b0',
    threadInactive: '#393f4e',
    pipeTrack: '#2a303d',
    evictEdgeLine: '#5a6070',
    dotColor: '#1f232c',
    dotMajorColor: '#2d3340',
    shadowColor: '#000000',
    shadowOpacity: 0.42,
  },
};

/** Material lit/dark hex pairs for the 2.5D architectural isometric rig. */
export const RIG_MATERIAL_PAIRS: Record<string, { lit: string; dark: string }> = {
  steel: { lit: '#e3e5e8', dark: '#3a3e44' },
  alloy: { lit: '#f6f7f8', dark: '#767b82' },
  chain: { lit: '#71747a', dark: '#17181b' },
  subject: { lit: '#ffad86', dark: '#a83a12' },
  orange: { lit: '#ffad86', dark: '#a83a12' },
  slate: { lit: '#a3b0bf', dark: '#232c38' },
  frame: { lit: '#e9e9e6', dark: '#9c9b95' },
  cell: { lit: '#fafaf8', dark: '#a6a59f' },
  card: { lit: '#ffffff', dark: '#a2a19b' },
  ceramic: { lit: '#fdfdfc', dark: '#b0afa9' },
  obsidian: { lit: '#737a85', dark: '#1a1e25' },
  brass: { lit: '#f2d991', dark: '#7a560f' },
  cobalt: { lit: '#b9d2fb', dark: '#1c479c' },
  teal: { lit: '#a6e3d9', dark: '#0b675d' },
  forest: { lit: '#86efac', dark: '#15803d' },
  amber: { lit: '#fcd896', dark: '#9a5e0e' },
  ruby: { lit: '#f38ba3', dark: '#991b1b' },
  crimson: { lit: '#f38ba3', dark: '#991b1b' },
  graphite: { lit: '#868a91', dark: '#1d1f23' },
  clayLight: { lit: '#f1f0ea', dark: '#9b9991' },
  clayMid: { lit: '#d6d4cc', dark: '#737168' },
  clayDark: { lit: '#9b9991', dark: '#4b4e54' },
  glass: { lit: '#e4f1f8', dark: '#82a8c0' },
};

export function resolveRigMaterialPair(name: string): { lit: string; dark: string } {
  return RIG_MATERIAL_PAIRS[name] ?? RIG_MATERIAL_PAIRS['frame']!;
}
