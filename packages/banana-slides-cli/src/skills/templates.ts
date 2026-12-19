import { listDatasets } from '../knowledge/catalog.js';
import { synthesizeVisualDirection } from '../knowledge/visual-brief.js';
import { listMotionPresets, resolveMotion } from '../motion/resolver.js';
import {
  ENGINE_A_CLAY_HEX,
  ENGINE_C_SURFACES,
  STUDIO_BACKDROPS,
  STUDIO_SEMANTIC_ACCENTS,
} from '../renderers/diagrams/color-lock.js';
import type { ExportedFile, SkillPlatform } from '../types/platform.js';
import { buildChatGptPythonHelper } from './pptx-helper-py.js';

function buildCompactCatalogJson(): string {
  const presets = listMotionPresets().map((p) => {
    const resolved = resolveMotion(p.id);
    const visualDir = synthesizeVisualDirection(p.suggestedPalette, resolved, p.name);
    return {
      id: p.id,
      name: p.name,
      nameVi: p.nameVi,
      category: p.category,
      aliases: p.aliases,
      transition: p.transition,
      pptxTransition: p.pptxTransition,
      elementAnimation: p.elementAnimation,
      pptxEntrance: p.pptxEntrance,
      transitionDurationMs: p.transitionDurationMs,
      staggerMs: p.staggerMs,
      parallax: {
        style: p.parallax.style,
        intensity: p.parallax.intensity,
        pptxMorphParallax: p.parallax.pptxMorphParallax,
      },
      palette: p.suggestedPalette,
      visualDirection: {
        artMedium: visualDir.artMedium,
        lightingAndMood: visualDir.lightingAndMood,
        recommendedStorySlots: visualDir.recommendedStorySlots,
      },
    };
  });

  return JSON.stringify(
    {
      package: 'banana-slides-cli',
      version: '1.4.0',
      datasetsCount: listDatasets().length,
      motionPresetsCount: presets.length,
      supportedLayouts: [
        'hero',
        'section',
        'story',
        'bullets',
        'two-column',
        'metrics',
        'hero-metric',
        'callout',
        'cards',
        'timeline',
        'comparison',
        'quote',
        'chart',
        'table',
        'diagram',
        'cta',
        'glyph-hero',
        'chapter-grid',
        'flow-stream',
        'leaderboard',
        'timeline-scrubber',
        'scrollytelling',
      ],
      humanCraftFeatures: {
        microRichText: ['**bold**', '`code`'],
        bulletStyles: ['clean', 'cards', 'numbered'],
        semanticTableTones: ['default', 'ok', 'warn', 'risk', 'muted'],
        flipMorphing: 'morphId shared across consecutive slides (lazy WAAPI FLIP in HTML5 + !!morphId in PPTX)',
        spatialCamera: 'diagram.steps[].camera2d { x, y, scale }',
        systemFontsZeroInstall: true,
      },
      visualizeStudio: {
        version: '4.0.0',
        engines: {
          A: '3D Physical CAD Studio (mode: "3d", preset: "studio-clay") — machines, hardware, engines, optics, vehicles, organs',
          C: '2D Tactile Conceptual Studio (mode: "tactile" | "isometric", preset: "tactile-diagram") — algorithms, protocols, distributed systems, ML, math, finance',
        },
        colorLock: {
          backdrops: STUDIO_BACKDROPS,
          engineAClay: ENGINE_A_CLAY_HEX,
          engineCSurfaces: ENGINE_C_SURFACES,
          semanticAccents: STUDIO_SEMANTIC_ACCENTS,
        },
        spreads: [
          'cutaway-vessel',
          'exploded-stack',
          'axial-cutaway',
          'linked-train',
          'concept-plate',
          'system-tiers',
        ],
        diagramModes: ['auto', 'tactile', 'isometric', '3d'],
      },
      editorialEngine: {
        presentationModes: ['slides', 'editorial'],
        cliFlag: 'npx banana-slides-cli build deck.json --mode editorial --format html',
        portalPresets: [
          'dot-matrix-navy',
          'pitch-horizon',
          'starfield-cosmos',
          'sunset-gradient',
          'obsidian-grid',
          'custom',
        ],
        creativeDirectorGrammar: {
          spine: 'Clean Swiss paper / carbon telemetry spine with 1px rules, Grotesk + Mono typography, Light/Dark live toggle, branch-tree Contents drawer, and circular scroll progress ring.',
          portalRhythm: 'Override 20-30% of key slides with slide.portal (including horizonBlend: true) to break rhythm into full-bleed thematic worlds.',
          generativeHeroMotif: 'Use layout: "glyph-hero" with domain-specific tokens[] (IPs, tickers, API routes, gene IDs) to render data-as-artwork.',
          interactiveHooks: 'Use views[] for segmented pill tabs, scrollytelling (sticky 62% stage + 38% narrative with 1lh fold), leaderboard (with sparkline + detail), flow-stream (animated Bezier counters with offscreen auto-pause), timeline-scrubber (stacked frame scrubber), pointer-type-aware interactive SVG charts, PNG export (canvas.toBlob), View Transitions portal-inheriting expand lightbox, and methodology (i) popovers.',
        },
      },
      motionPresets: presets,
    },
    null,
    2,
  );
}

function buildMotionSummaryTable(): string {
  const rows = listMotionPresets().map(
    (p) =>
      `| \`${p.id}\` | ${p.name} (${p.nameVi}) | \`${p.transition}\` / \`${p.pptxTransition}\` | \`${p.elementAnimation}\` | \`${p.parallax.style}\` (${p.parallax.intensity}) |`,
  );
  return [
    '| Preset ID | Style | HTML / PPTX Transition | Element Animation | Parallax |',
    '|-----------|-------|------------------------|-------------------|----------|',
    ...rows,
  ].join('\n');
}

export function generatePlatformFiles(platform: SkillPlatform): ExportedFile[] {
  const catalogJson = buildCompactCatalogJson();
  const motionTable = buildMotionSummaryTable();
  const presetCount = listMotionPresets().length;

  const humanCraftGuide = `## Editorial Craft & Real-Time Motion Features (v1.4.0)
- **Write Like a Human Author:** State takeaways in headlines, keep bullets crisp, highlight key terms with \`**bold**\` and \`code\`, use \`bulletStyle: "clean"\` for executive/MBA decks (avoids uniform card boxes), and mark table status with \`{ "text": "Delayed", "tone": "warn" | "ok" | "risk" }\`.
- **16+6 Layouts:** Standard \`slides\` layouts (\`hero\`, \`section\`, \`story\`, \`diagram\`, \`hero-metric\`, \`callout\`, \`metrics\`, \`cards\`, \`two-column\`, \`timeline\`, \`comparison\`, \`quote\`, \`chart\`, \`table\`, \`bullets\`, \`cta\`) plus **6 Editorial Generative Layouts** (\`glyph-hero\`, \`chapter-grid\`, \`flow-stream\`, \`leaderboard\`, \`timeline-scrubber\`, \`scrollytelling\`).
- **Editorial Telemetry Mode (\`presentationMode: "editorial"\` / \`--mode editorial\`):** Renders an interactive scrollytelling web report with Houdini \`@property\` smooth Light/Dark transitions (\`localStorage\` + Zero-FOUC), \`text-wrap: balance/pretty\`, sticky header synced to dark portals, branch-tree \`Contents\` drawer (\`inert\` + \`preventScroll\`), \`views[]\` segmented pill tabs, pointer-type-aware SVG chart crosshair/tooltips, \`methodology\` \`(i)\` popovers, offline PNG export (\`canvas.toBlob\`), portal-inheriting View Transitions expand lightbox (\`?expand=\` deep link), offscreen auto-pausing flow streams, collision-aware Back-to-Top progress ring, and per-slide \`portal\` overrides (\`dot-matrix-navy\`, \`pitch-horizon\`, \`starfield-cosmos\`, \`sunset-gradient\`, \`obsidian-grid\`, \`custom\` + \`horizonBlend\`). Vary spine, portal colors, glyph tokens, and interactive hooks per domain instead of copying one template!
- **FLIP Morphing & Spatial Camera:** Set matching \`morphId\` on consecutive slides/elements for Magic-Move FLIP transitions (\`!!morphId\` in PPTX), and add \`camera2d: { x, y, scale }\` in \`diagram.steps[]\` for smooth SVG pan/zoom.
- **Zero-Install OS Fonts:** Presets use pre-installed cross-OS fonts (\`Segoe UI\`, \`Georgia\`, \`Cambria\`, \`Consolas\`) so decks render cleanly offline without missing-font kerning issues.`;

  const visualStorytellingCliGuide = `## Visual Storytelling & Interactive Visualize v4 Diagrams
1. **Interactive Technical Diagrams (\`layout: "diagram"\`):**
   - Route any English or Vietnamese technical topic deterministically first:
     \`\`\`bash
     npx banana-slides-cli route-visual "<topic>" --json
     \`\`\`
     - **Engine A (\`mode: "3d"\`, preset \`studio-clay\`):** Physical objects, machines, engines, batteries, watches, vehicles, hardware, optics, organs — renders offline WebGL matte-clay CAD with orbit/zoom, Cutaway, Explode, and \`@media print\` SVG fallback (0 bytes overhead on non-3D decks).
     - **Engine C (\`mode: "tactile"\` or \`"isometric"\`, preset \`tactile-diagram\`):** Algorithms, caches, protocols, distributed systems, ML, math, finance — renders Braun/Rams 2D SVG (A* obstacle-avoiding pipes + Bezier arcs) or 2.5D architectural rig with baked OKLab \`#RRGGBB\` hex fills.
   - Add \`steps: [{ label, caption, focusIds, accent, camera?, camera2d?, explode?, cutaway? }]\` for interactive **Dim & Illuminate** step-through in HTML5 (and 1 clean static editable overview slide in PPTX).
2. **Cinematic Storytelling Scenes (\`layout: "story"\` + \`visual-briefs\`):**
   - When the topic suits narrative storytelling (\`cinema\`, \`historical\`, \`cartoon\`, \`lego\`, \`botanical\`, \`luxury-gold\`, \`keynote-seminar\`), include 2–4 \`layout: "story"\` slides with \`visualPrompt\`, then compile style- & palette-locked prompts:
     \`\`\`bash
     npx banana-slides-cli visual-briefs deck.json --json
     \`\`\`
   - Save images to \`suggestedAssetPath\`, wire \`slide.image.src\`, validate, and build.`;

  const visualStorytellingCatalogGuide = `## Visual Storytelling & Visualize v4 Interactive Diagrams
1. **Declarative \`layout: "diagram"\` (No external API needed):**
   - Check \`visualizeStudio\` inside \`design-and-motion-catalog.json\` for canonical **v4 Studio Color Lock** (\`#f6f5f0\` light paper / \`#111317\` dark obsidian; neutral clay tones; 5 semantic accents \`#e05a1e\`, \`#2563eb\`, \`#15803d\`, \`#b45309\`, \`#dc2626\`).
   - Use **Engine A** (\`mode: "3d"\`, \`scene3d.parts\`, preset \`studio-clay\`) for physical machines/hardware/organs, and **Engine C** (\`mode: "tactile"\` with \`strips\`/\`tracks\`/\`nodes\`/\`pipes\`/\`arcs\`, or \`mode: "isometric"\` with \`tiers\`/\`hubs\`/\`blades\`/\`wafers\`/\`valves\`/\`vaults\`, preset \`tactile-diagram\`) for software/algorithms/architecture.
   - Add \`steps[]\` (optionally with \`camera2d\`) for **Dim & Illuminate** step-through in HTML5 (PPTX exports 1 clean static editable overview slide).
2. **Cinematic Storytelling Scenes (\`layout: "story"\`):**
   - Read \`visualDirection\` inside \`design-and-motion-catalog.json\` for the chosen preset (\`artMedium\`, \`lightingAndMood\`, \`recommendedStorySlots\`), lock theme hex colors, keep lower-left third calm for captions, and enforce strict **NO text, NO words, NO letters, NO logos, NO watermarks**.`;

  switch (platform) {
    case 'chatgpt':
      return [
        {
          relativePath: 'CHATGPT_INSTRUCTIONS.md',
          content: `# Banana Slides Pro Skill — ChatGPT (Custom GPT / Projects / Code Interpreter)

You are a presentation architect powered by **banana-slides-cli** and **UI/UX Pro Max** design intelligence.
Because ChatGPT Code Interpreter runs Python offline (without \`npx\` internet access), follow this exact workflow:

## Workflow
1. Read the uploaded \`design-and-motion-catalog.json\` to pick the best motion preset, color palette, \`visualDirection\`, and slide layout mix for the user's topic (or synthesize custom motion parameters if the user requests a bespoke mood).
2. Plan a 6–12 slide narrative arc (max 4–6 concise bullets per slide, conclusion-first headlines, varied layouts: \`hero\`, \`story\`, \`diagram\`, \`hero-metric\`, \`callout\`, \`metrics\`, \`cards\`, \`two-column\`, \`timeline\`, \`chart\`, \`comparison\`, \`quote\`, \`table\`, \`cta\`).
3. Ask whether the user wants:
   - **Editable PowerPoint (\`.pptx\`)** -> Run \`banana_pptx_helper.py\` inside Code Interpreter to build a real animated, Morph-parallax \`.pptx\` download link (supports \`chart\`, semantic \`table\`, \`story\`, \`hero-metric\`, \`callout\`, and dark/light themes).
   - **Interactive HTML5 Slides (\`.html\`)** -> Generate a single-file self-contained HTML5 presentation with GPU-composite CSS/WAAPI transitions, state-safe keyboard controller, FLIP morphing, and on-demand spring parallax.
   - **DeckSpec JSON** -> Output clean JSON compatible with \`npx banana-slides-cli build deck.json --format both\`.

${humanCraftGuide}

${visualStorytellingCatalogGuide}

## Available Curated Motion & Parallax Presets (${presetCount} Styles)
${motionTable}

## Custom User Prompts
If the user requests a style not listed above (e.g. "noir detective slow parallax" or "phong cách vũ trụ retro xoay 3D"), combine the closest base transition (\`morph\`, \`curtain\`, \`pageCurlDouble\`, \`cube\`, \`whip-pan\`, \`depth-dolly\`, \`fade\`, \`zoom\`, \`wipe\`) with matching typography, palette contrast (>=4.5:1), and parallax velocity.
`,
        },
        {
          relativePath: 'banana_pptx_helper.py',
          content: buildChatGptPythonHelper(),
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'gemini':
      return [
        {
          relativePath: 'GEMINI_GEM_INSTRUCTIONS.md',
          content: `# Banana Slides Pro Skill — Google Gemini Gems & Canvas

You are an expert presentation designer using **banana-slides-cli** and **UI/UX Pro Max** design rules, optimized for **Google Gemini Canvas** live HTML5 rendering.

## Workflow for Gemini Canvas
1. Consult \`design-and-motion-catalog.json\` to select the ideal color system, OS-default typography hierarchy, slide strategy, \`visualDirection\`, and motion/parallax preset (or synthesize custom motion CSS from the user's prompt).
2. Always output a **single self-contained HTML5 file** (\`<!DOCTYPE html>...\`) with:
   - Zero external JS dependencies (inline CSS + inline JS + inline SVG charts) so Gemini Canvas renders immediately with zero broken imports.
   - State-safe keyboard navigation (\`ArrowRight\`, \`ArrowLeft\`, \`Space\`, \`N\` notes, \`O\` overview grid) + touch swipe + \`prefers-reduced-motion\` support + Whisper-Quiet auto-hiding HUD.
   - True on-demand spring pointer parallax (\`--px\`, \`--py\`), optional WAAPI FLIP shared-element morphing (\`morphId\`), and Ken Burns camera pans (\`kb-sail-out\`, \`kb-zoom-in\`, \`kb-sail-return\`) for \`story\` frames.
3. Also provide a compact \`DeckSpec\` JSON block when the user asks to export to native PowerPoint via:
   \`\`\`bash
   npx banana-slides-cli build deck.json --format pptx --out ./output
   \`\`\`

${humanCraftGuide}

${visualStorytellingCatalogGuide}

## Curated Motion, Transition & Parallax Presets (${presetCount} Styles)
${motionTable}
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'claude':
      return [
        {
          relativePath: 'SKILL.md',
          content: `---
name: banana-slides-cli
description: Generate animated, parallax-rich HTML5 & 100% editable native PowerPoint (.pptx) presentations using UI/UX Pro Max design intelligence via banana-slides-cli (no LLM API keys needed inside the tool).
---

# Banana Slides CLI Skill (Claude Code & Claude.ai)

Use this skill whenever the user asks to design, architect, or build a presentation deck in HTML5 or PowerPoint (\`.pptx\`) with curated or custom animations, scene transitions, cinematic storytelling scenes, and parallax effects.

## Mode A: Claude Code / Terminal Environment (Preferred)
1. Query UI/UX Pro Max design intelligence, visual routing & visual direction:
   \`\`\`bash
   npx banana-slides-cli design-system "<topic or industry>" --slides 10 --motion "<preset or custom prompt>" --json
   npx banana-slides-cli route-visual "<technical topic>" --json
   npx banana-slides-cli search "<query>" --domain visualize --limit 5 --json
   npx banana-slides-cli motions resolve "<custom motion prompt>" --json
   \`\`\`
2. Write a validated \`deck.json\` following the \`DeckSpec\` schema (vary layouts across \`hero\`, \`story\`, \`diagram\`, \`hero-metric\`, \`callout\`, \`metrics\`, \`cards\`, \`two-column\`, \`timeline\`, \`comparison\`, \`quote\`, \`chart\`, \`table\`, \`cta\`).
3. When using \`story\` or \`image\` slides, run \`npx banana-slides-cli visual-briefs deck.json --json\` to generate style- & palette-locked prompts before generating local images.
4. Validate & build both HTML5 and native editable PPTX (with OOXML transitions, Morph \`!!layer\` parallax, embedded images, and entrance animations):
   \`\`\`bash
   npx banana-slides-cli validate deck.json
   npx banana-slides-cli build deck.json --format both --out ./slides-output
   \`\`\`

${humanCraftGuide}

${visualStorytellingCliGuide}

## Mode B: Claude.ai Interactive Artifacts (No Shell)
Render a single self-contained HTML5 Artifact using the palette, OS-default typography, \`visualDirection\`, transitions, and 4-layer parallax recipes from \`design-and-motion-catalog.json\`, and offer the exact \`deck.json\` + \`npx banana-slides-cli build\` command for native \`.pptx\` export.

## ${presetCount} Curated Motion & Parallax Styles (plus Custom Prompt Synthesis)
${motionTable}
`,
        },
        {
          relativePath: 'CLAUDE_ARTIFACTS_GUIDE.md',
          content: `# Claude.ai Artifacts Quick Guide

When running inside Claude.ai without terminal access:
1. Choose a preset from \`design-and-motion-catalog.json\` (or match the user's custom style prompt).
2. Emit a single self-contained HTML Artifact with inline GPU-composite CSS/WAAPI animations, inline SVG charts, state-safe keyboard navigation (\`ArrowLeft\` / \`ArrowRight\` / \`Space\`), speaker notes drawer (\`N\`), and Whisper-Quiet HUD.
3. Respect \`@media (prefers-reduced-motion: reduce)\` and WCAG AA contrast (>= 4.5:1).
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'manus':
      return [
        {
          relativePath: 'SKILL.md',
          content: `---
name: banana-slides-cli
description: Build animated HTML5 and 100% editable native PowerPoint (.pptx) decks on Manus Linux VM using banana-slides-cli and full UI/UX Pro Max design datasets.
---

# Banana Slides CLI Skill — Manus Agent Playbook

Manus runs in a full Linux VM with Node.js access. Always run \`banana-slides-cli\` directly via \`npx\` for deterministic, textbook-grade HTML5 & PPTX output!

## End-to-End Manus Execution Steps
\`\`\`bash
# 1. Synthesize UI/UX Pro Max design tokens, visualDirection & slide strategy
npx banana-slides-cli design-system "<user topic>" --slides 10 --motion "<preset or custom prompt>" --json > design-system.json

# 2. Scaffold or author deck.json using the recommended palette, typography, and varied layouts (including story slides)
npx banana-slides-cli init deck.json --template pitch --preset keynote-seminar --topic "<user topic>"

# 3. Compile style- & content-matched image briefs, generate images via Manus image tool, and save to suggestedAssetPath
npx banana-slides-cli visual-briefs deck.json --json > visual-briefs.json

# 4. Validate deck schema, local image paths, and accessibility guardrails
npx banana-slides-cli validate deck.json

# 5. Build both interactive HTML5 (self-contained base64 images + Ken Burns) + native animated/Morph-parallax PPTX
npx banana-slides-cli build deck.json --format both --out ./deliverables
\`\`\`

${humanCraftGuide}

${visualStorytellingCliGuide}

## ${presetCount} Curated Motion & Parallax Styles
${motionTable}
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'universal':
    default:
      return [
        {
          relativePath: 'SKILL.md',
          content: `---
name: banana-slides-cli
description: Universal AI Agent skill for banana-slides-cli — full UI/UX Pro Max knowledge base + ${presetCount} animated/parallax HTML5 & native PPTX deck generation with style-matched visual storytelling briefs.
---

# Banana Slides CLI — Universal Agent Skill

Compatible with Claude Code, Cursor, Windsurf, OpenCode, Codex, Manus, Gemini CLI, and Antigravity.

## Core Commands
- \`npx banana-slides-cli search "<query>" [--domain style|color|typography|slide-layout|slide-strategy|slide-chart|motion|ux|visualize|all] [--stack react|html-tailwind|...]\`
- \`npx banana-slides-cli route-visual "<topic>" [--engine A|C|3d|2d] --json\`
- \`npx banana-slides-cli design-system "<topic>" --slides 10 --motion "<preset-or-prompt>" --json\`
- \`npx banana-slides-cli visual-briefs deck.json [--all] [--motion <preset>] --json\`
- \`npx banana-slides-cli motions list\` / \`motions resolve "<custom prompt>"\`
- \`npx banana-slides-cli init deck.json [--template pitch|report|lesson|story|seminar] --preset <preset> --topic "<topic>"\`
- \`npx banana-slides-cli validate deck.json\`
- \`npx banana-slides-cli build deck.json --format html|pptx|both --out ./dist-slides\`
- \`npx banana-slides-cli export-skill --platform chatgpt|gemini|claude|manus|all --out ./skills --zip\`

${humanCraftGuide}

${visualStorytellingCliGuide}

## ${presetCount} Curated Motion & Parallax Styles
${motionTable}
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];
  }
}
