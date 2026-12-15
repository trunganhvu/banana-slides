---
title: "banana-slides-cli (npm Package, CLI & AI Chat Skills)"
description: "Install banana-slides-cli from npm to build animated, parallax-rich HTML5 & 100% editable native PowerPoint (.pptx) presentations with full UI/UX Pro Max design intelligence across CLI, TypeScript SDK, ChatGPT, Gemini, Claude, and Manus."
head:
  - - link
    - rel: alternate
      hreflang: en
      href: https://docs.bananaslides.app/npm-cli
  - - link
    - rel: alternate
      hreflang: vi
      href: https://docs.bananaslides.app/vi/npm-cli
  - - link
    - rel: alternate
      hreflang: x-default
      href: https://docs.bananaslides.app/npm-cli
  - - script
    - type: application/ld+json
    - '{"@context":"https://schema.org","@type":"SoftwareApplication","name":"banana-slides-cli","applicationCategory":"DeveloperApplication","operatingSystem":"Windows, macOS, Linux","softwareVersion":"1.3.0","license":"https://opensource.org/licenses/MIT","url":"https://docs.bananaslides.app/npm-cli","codeRepository":"https://github.com/trunganhvu/banana-slides","description":"Serverless CLI, TypeScript SDK, and AI-chat skill toolkit for animated, parallax-rich HTML5 and 100% editable native PowerPoint (.pptx) decks powered by UI/UX Pro Max design intelligence.","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}'
---

# `banana-slides-cli` — Serverless CLI, SDK & AI Chat Skill Toolkit

`banana-slides-cli` is the standalone, **MIT-licensed npm package** (`banana-slides-cli` / `slide-cli`) that brings the entire **UI/UX Pro Max** design intelligence library, vendored **Visualize v4 Studio** technical illustration & interactive 2D/2.5D/3D diagram engines, **23+ animation & parallax styles** (plus custom natural-language motion synthesis), and deterministic **HTML5 + 100% editable PowerPoint (`.pptx`)** rendering to any terminal, Node.js codebase, or AI chat platform — **with zero LLM API calls, zero CDN dependencies, or backend server required**.

> Looking for the REST API automation CLI that controls a running Banana Slides server? See [Backend CLI Tool (`banana-cli`)](/cli).

## Key Capabilities

- **Zero LLM Calls Inside:** Deterministic library + CLI + offline Skill Pack. Your AI assistant (ChatGPT, Gemini, Claude, Manus, Cursor, Windsurf) or application script invokes `banana-slides-cli` to query design rules and compile production decks.
- **Full Offline Design & Visual Illustration Knowledge Base:** Ships all **57 unique CSV datasets** (52 UI/UX Pro Max datasets + 5 vendored **Visualize v4 Studio** datasets: Color Lock, 6 Spreads, Materials, Craft Rules, Primitives) plus **6 slide markdown playbooks** (including `visual-illustration`), searchable offline with BM25 in English and Vietnamese.
- **23+ Motion, Scene Transition & Parallax Presets + Custom Prompts:** Full WCAG AA contrast verified across all 23 presets and interactive pills (`pickOnColor`), using zero-install OS-default Vietnamese-safe fonts (`Segoe UI`, `Georgia`, `Cambria`, `Consolas`, `Trebuchet MS`) and tighter executive pacing (`cinema`, `watercolor`), plus `whip-pan` and `depth-dolly` transitions.
- **Built-in Interactive Technical Diagrams (`layout: "diagram"`):** Declarative `tactile` (Engine C Braun/Rams 2D SVG with pure-Node A* obstacle-avoiding orthogonal routing & Bezier arcs), `isometric` (compact 2.5D architectural SVG rig with pure-TS baked OKLab `#RRGGBB` hex shading — zero `color-mix(in oklab)`), and `3d` (100% offline zero-CDN WebGL matte-clay CAD with orbit/zoom, Cutaway/Explode toggles, Dim & Illuminate steps with optional `camera2d` Spatial Camera, and full-width `@media print` SVG fallback — **inlined only when a deck uses a 3D slide**, 0 bytes overhead otherwise). PPTX exports **1 single static editable overview slide** per diagram with port-to-port connectors.
- **Self-Contained HTML5 Slides (Real-Time Engine):** State-safe `SlideDeckController` (prevents overlapping transitions on rapid arrow navigation), zero external CDN dependencies, **18 GPU-composite transitions**, 13 staggered animations, **on-demand Spring Physics pointer parallax** (0% idle CPU), lazy-inlined **FLIP shared-element morphing (`morphId`)**, inline SVG charts (`null` gap handling, deduplicated donut colors), **Micro Rich-Text (`**bold**`, `` `code` ``)**, semantic status table cells, localized Whisper-Quiet auto-hiding HUD, multi-page `@media print` PDF export, and `prefers-reduced-motion`.
- **100% Editable Native PowerPoint (`.pptx`):** Fitted anti-overflow text & clamped tables (`fit: 'shrink'`), zero-install OS font mapping, full `split-left` / `split-right` & `story` scrim/quote/pills parity, native charts (`null` gaps + deduped palettes), semantic table colors, `bulletStyle: "clean" | "cards" | "numbered"`, speaker notes, `source` citations, PowerPoint Morph `!!layer` / `!!morphId` objects, `pptxTrigger: "auto" | "click"` sequencing, and strict ECMA-376 OOXML transitions (`p159:morph`, `p15:curtains`, `p15:pageCurlDouble`, `p14:prism`, `p14:flip` with safe `<mc:Fallback>`).
- **AI Chat Platform Skill Export:** One command exports tailored bundles and `.skill`/`.zip` archives for **ChatGPT**, **Google Gemini**, **Claude**, **Manus**, and **Universal Agents**.

---

## Installation

Requires **Node.js 18+**.

```bash
# Run directly without installing globally
npx banana-slides-cli --help

# Install globally (provides both `banana-slides-cli` and `slide-cli`)
npm install -g banana-slides-cli
slide-cli --help

# Install as a TypeScript / Node.js library
npm install banana-slides-cli
```

---

## Quick Start (60 Seconds)

```bash
# 1. Query UI/UX Pro Max to synthesize a presentation design system
banana-slides-cli design-system "Fintech AI Series A Pitch Deck" --slides 10 --motion tech --json

# 2. Scaffold a ready-to-edit starter DeckSpec JSON (--template report|pitch|lesson|story|seminar)
banana-slides-cli init deck.json --template pitch --preset keynote-seminar --topic "AI Payments 2026" --lang en

# 3. Validate JSON schema and presentation readability rules
banana-slides-cli validate deck.json

# 4. Build BOTH interactive HTML5 + 100% editable native PPTX
banana-slides-cli build deck.json --format both --out ./slides-output

# 5. Re-render with any other curated style or custom motion prompt
banana-slides-cli build deck.json --format both --out ./cinema-deck \
  --motion "dramatic cinema curtain slow with heavy parallax"
```

---

## Querying UI/UX Pro Max Design Intelligence

Search any of the **57 bundled CSV datasets** offline via BM25:

```bash
# Search slide layout patterns
banana-slides-cli search "metrics dashboard comparison" --domain slide-layout --limit 5

# Search investor pitch deck strategies
banana-slides-cli search "yc seed startup pitch" --domain slide-strategy --limit 3

# Search UI styles, color palettes, typography, or chart rules
banana-slides-cli search "dark glassmorphism fintech" --domain style
banana-slides-cli search "healthcare clean accessible" --domain color
banana-slides-cli search "editorial serif modern" --domain typography
banana-slides-cli search "time series revenue trend" --domain slide-chart

# Search any of the 23 bundled framework stacks
banana-slides-cli search "responsive grid layout" --stack html-tailwind
banana-slides-cli search "memoization rendering" --stack react

# Search vendored Visualize v4 Studio datasets & route technical topics (EN/VI)
banana-slides-cli search "studio color lock ceramic tile" --domain visualize-color-lock
banana-slides-cli route-visual "How a turbofan jet engine works" --json
banana-slides-cli route-visual "Cơ chế bộ nhớ đệm LRU Cache" --json

# List all 57 datasets and read any of the 6 bundled slide guides
banana-slides-cli datasets
banana-slides-cli guide visual-illustration
```

---

## 23+ Motion, Transition & Parallax Presets

List or inspect all curated presets from the terminal:

```bash
banana-slides-cli motions list
banana-slides-cli motions inspect historical
banana-slides-cli motions inspect lego
```

| Preset ID | Style | HTML / PPTX Transition | Element Animation | Parallax Style |
|---|---|---|---|---|
| `historical` | Historical Archive | `page-curl` / `pageCurlDouble` | `velvet-rise` | `archival-pan` |
| `cartoon` | Cartoon Cel Bounce | `zoom` / `zoom` | `bounce-pop` | `side-scroller` |
| `tech` | Tech HUD & Hologram | `morph` / `morph` | `type-scan` | `deep-3d` |
| `academic` | Academic Monograph | `fade` / `fade` | `fade-up` | `subtle` |
| `science` | Science Observatory | `morph` / `morph` | `orbital-float` | `orbital` |
| `cinema` | Cinema Widescreen | `curtain` / `curtain` | `velvet-rise` | `cinematic` |
| `lego` | Lego Modular Bricks | `cube-3d` / `cube` | `brick-snap` | `stepped-blocks` |
| `minimalist` | Minimalist Precision | `fade` / `morph` | `slide-glide` | `subtle` |
| `cyberpunk` | Cyberpunk Glitch | `glitch` / `split` | `kinetic-reveal` | `deep-3d` |
| `botanical` | Organic Botanical | `ink-dissolve` / `dissolve` | `fade-scale` | `botanical-sway` |
| `editorial` | Avant-Garde Editorial | `wipe` / `wipe` | `kinetic-reveal` | `cinematic` |
| `origami` | Origami Paper Fold | `origami-fold` / `flip` | `fade-scale` | `deep-3d` |
| `retro-arcade` | Retro 8-Bit Arcade | `pixel-wipe` / `push` | `pixel-step` | `side-scroller` |
| `luxury-gold` | Luxury Noir & Gold | `iris` / `circle` | `velvet-rise` | `cinematic` |
| `blueprint` | Architectural Blueprint | `push` / `push` | `draft-draw` | `blueprint-grid` |
| `comic-book` | Comic Action Panel | `slash-panel` / `wipe` | `impact-slam` | `deep-3d` |
| `watercolor` | Watercolor Painterly | `ink-dissolve` / `dissolve` | `fade-scale` | `botanical-sway` |
| `brutalist-swiss` | Neo-Brutalist Swiss | `hard-cut` / `cut` | `impact-slam` | `stepped-blocks` |
| `corporate-board` | Corporate Boardroom | `fade` / `fade` | `fade-up` | `none` |
| `mba-case` | MBA Strategy & Consulting | `wipe` / `wipe` | `slide-glide` | `none` |
| `keynote-seminar` | Executive Keynote & Seminar | `morph` / `morph` | `fade-up` | `subtle` |
| `studio-clay` | Studio Clay CAD | `morph` / `morph` | `fade-scale` | `subtle` |
| `tactile-diagram` | Braun/Rams Tactile Instrument | `morph` / `morph` | `slide-glide` | `subtle` |

### Custom User-Requested Motion Prompts

Users and AI agents are not limited to the 23 presets. Pass **any English or Vietnamese description** (or a structured `CustomMotionSpec` object inside `deck.json`) and `banana-slides-cli` deterministically synthesizes transitions, easing curves, stagger timings, and parallax velocities:

```bash
banana-slides-cli motions resolve "slow dramatic space orbital with 3d cube transition and heavy parallax" --json
banana-slides-cli motions resolve "hoạt hình vui nhộn tốc độ nhanh không parallax" --json
```

You can also override motion **per individual slide** by setting `"motion": "cinema"` or a `CustomMotionSpec` object (including `"parallaxEnabled": false` or `"pptxTrigger": "click"` for Q&A reveals) on any slide inside `deck.json`, and attach `"source": "..."` for footer citations. HTML5 outputs include landscape `@media print` rules for clean multi-page Print-to-PDF handouts.

### Cinematic Storytelling Scenes (`layout: "story"` + `visual-briefs`)

To add movie-like visual storytelling scenes without embedding external image APIs in the CLI, use `layout: "story"` and `slide.image` (`placement`, `kenBurns`: `sail-out | sail-return | zoom-in | zoom-out | pan-left | pan-right`, `letterbox: true`), then compile style- & palette-locked prompts for your AI agent's image generator:

```bash
banana-slides-cli visual-briefs deck.json --json
```

Local image paths referenced in `slide.image.src` are validated by `validate` and automatically embedded as self-contained base64 inside HTML5 (or native slide media inside `.pptx`) during `build`.

### Interactive Technical Diagrams (`layout: "diagram"` + `route-visual`)

Use `route-visual` to route any English or Vietnamese technical topic deterministically to **Engine A** (3D Physical CAD) or **Engine C** (2D Tactile Conceptual), then author a declarative `layout: "diagram"` slide:

- **`mode: "tactile"`:** Braun/Rams 2D SVG (`strips`, `tracks`, `nodes`, `pipes` with A* obstacle-avoiding routing, `arcs`).
- **`mode: "isometric"`:** Lean 2.5D architectural SVG rig (`tiers`, `hubs`, `blades`, `wafers`, `valves`, `vaults`, `conduits`, Gantt/Budget inspector) with pure-TS baked OKLab `#RRGGBB` hex shading.
- **`mode: "3d"`:** Zero-CDN offline WebGL matte-clay CAD (`scene3d.parts`, orbit drag/zoom, Cutaway & Explode controls, Dim & Illuminate step camera animations, and `@media print`/no-WebGL SVG fallback). Inlined only when a deck includes a 3D slide (0 bytes overhead on regular decks).
- **Dim & Illuminate `steps[]`:** Clickable step pills + step-aware `ArrowRight`/`Space`/`ArrowLeft` navigation in HTML5; **1 single static editable overview slide** in `.pptx`.

---

## Using with AI Chat Platforms (ChatGPT, Gemini, Claude, Manus)

Export ready-to-install skill packs tailored to each AI platform's real execution capabilities:

```bash
banana-slides-cli export-skill --platform all --out ./ai-skills --zip
```

| Platform | Exported Files | How to Install & Use |
|---|---|---|
| **ChatGPT** (Custom GPT / Projects) | `CHATGPT_INSTRUCTIONS.md`, `design-and-motion-catalog.json`, `banana_pptx_helper.py`, `.zip` | Paste `CHATGPT_INSTRUCTIONS.md` into Custom GPT / Project Instructions, upload `design-and-motion-catalog.json` and `banana_pptx_helper.py` to Knowledge, and enable **Code Interpreter**. ChatGPT generates downloadable animated/Morph-parallax `.pptx` files offline using `python-pptx`! |
| **Google Gemini** (Gems / Canvas) | `GEMINI_GEM_INSTRUCTIONS.md`, `design-and-motion-catalog.json` | Create a new **Gem**, paste `GEMINI_GEM_INSTRUCTIONS.md`, attach `design-and-motion-catalog.json`, and open outputs in **Gemini Canvas** for instant live HTML5 preview with parallax and keyboard controls. |
| **Claude** (Claude Code & Claude.ai) | `SKILL.md`, `CLAUDE_ARTIFACTS_GUIDE.md`, `design-and-motion-catalog.json`, `banana-slides-cli-claude.skill` | Upload `banana-slides-cli-claude.skill` in Claude Skills, or place `SKILL.md` in `.claude/skills/banana-slides-cli/`. Claude Code runs `npx banana-slides-cli build` directly; Claude.ai renders interactive HTML5 Artifacts. |
| **Manus** (Linux VM Agent) | `SKILL.md`, `design-and-motion-catalog.json`, `banana-slides-cli-manus.skill` | Upload `banana-slides-cli-manus.skill` to Manus Skills. Manus uses its Linux VM to run `npx banana-slides-cli design-system` and `npx banana-slides-cli build --format both`. |
| **Universal** (Cursor, Windsurf, Codex, OpenCode) | `SKILL.md`, `design-and-motion-catalog.json` | Copy into `.agents/skills/banana-slides-cli/` or `.cursor/rules/`. |

---

## TypeScript / Node.js SDK Reference

```ts
import fs from 'node:fs';
import {
  searchKnowledge,
  synthesizeDesignSystem,
  resolveMotion,
  createStarterDeck,
  validateDeckSpec,
  renderHtmlDeck,
  renderPptxDeck,
  exportPlatformSkill,
} from 'banana-slides-cli';

// Search any UI/UX Pro Max dataset
const chartAdvice = searchKnowledge('quarterly comparison growth', {
  domain: 'slide-chart',
  limit: 3,
});

// Synthesize design tokens + motion recommendation
const system = synthesizeDesignSystem('Clean Energy Investor Deck', {
  slides: 10,
  motion: 'botanical',
});

// Build HTML5 & native PowerPoint (.pptx)
const deck = createStarterDeck({
  topic: 'Clean Energy 2026',
  preset: system.motionRecommendation.presetId,
});

const report = validateDeckSpec(deck);
if (!report.valid) throw new Error(report.errors.join('\n'));

fs.writeFileSync('clean-energy.html', renderHtmlDeck(deck), 'utf-8');
fs.writeFileSync('clean-energy.pptx', await renderPptxDeck(deck));

// Export a platform skill programmatically
await exportPlatformSkill({
  platform: 'claude',
  outputDir: './exported-skills',
  createZip: true,
});
```

---

## Supported `DeckSpec` Slide Layouts

`banana-slides-cli` supports **16 structured layouts** across both HTML5 and native editable PPTX:

`hero` · `section` · `story` · `diagram` (`tactile`, `isometric`, `3d`) · `hero-metric` · `callout` · `bullets` (`clean` | `cards` | `numbered`) · `two-column` · `metrics` · `cards` · `timeline` · `comparison` · `quote` · `chart` (`bar`, `line`, `pie`, `donut`) · `table` (plain or semantic `ok`/`warn`/`risk` cells) · `cta`

---

## License & Attribution

`banana-slides-cli` is open-source under the **MIT License**. It incorporates curated design datasets and slide reference guides adapted from [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT License) and vendored visual illustration datasets, topic routing, and diagram engines adapted from [`Aaryan1524/Visualize`](https://github.com/Aaryan1524/Visualize) (`v4.0.0`, MIT License).
