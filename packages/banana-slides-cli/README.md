# banana-slides-cli

[![npm version](https://img.shields.io/npm/v/banana-slides-cli.svg)](https://www.npmjs.com/package/banana-slides-cli)
[![license](https://img.shields.io/npm/l/banana-slides-cli.svg)](./LICENSE)
[![node](https://img.shields.io/node/v/banana-slides-cli.svg)](https://nodejs.org)

> **Serverless CLI, TypeScript SDK, and AI-Chat Skill Toolkit** for building animated, parallax-rich **HTML5** and **100% editable native PowerPoint (`.pptx`)** presentations powered by the complete **UI/UX Pro Max** design intelligence library.

- **Official Docs (English):** [https://docs.bananaslides.app/npm-cli](https://docs.bananaslides.app/npm-cli)
- **Tài liệu Tiếng Việt:** [https://docs.bananaslides.app/vi/npm-cli](https://docs.bananaslides.app/vi/npm-cli)
- **Web App:** [https://bananaslides.app](https://bananaslides.app)
- **Repository:** [https://github.com/trunganhvu/banana-slides](https://github.com/trunganhvu/banana-slides)

---

## Why `banana-slides-cli`?

- **Zero LLM API Calls Inside:** Pure deterministic CLI + TypeScript SDK + offline Skill Pack. Your favorite AI assistant (ChatGPT, Gemini, Claude, Manus, Cursor, Windsurf) or your own code calls `banana-slides-cli` to query design intelligence and compile production decks.
- **Complete Offline Design & Visual Illustration Knowledge Engine:** Bundles all **57 unique CSV datasets** (52 UI/UX Pro Max datasets + 5 vendored **Visualize v4 Studio** datasets: Studio Color Lock, 6 zero-overlap Spreads, PBR/Rig Materials, Craft Rules, Primitives) plus **6 slide markdown playbooks** (`visual-illustration` included), searchable offline via BM25 in English and Vietnamese with **zero live GitHub/CDN dependencies**.
- **23+ Curated Animation, Transition & Parallax Styles (+ Custom Prompt Synthesis):** Full WCAG AA contrast verified across all 23 presets and interactive pills (`pickOnColor`), with zero-install OS-default Vietnamese-safe system fonts (`Segoe UI`, `Georgia`, `Cambria`, `Consolas`, `Trebuchet MS`) and tighter executive pacing (`cinema`, `watercolor`), plus new `whip-pan` and `depth-dolly` transitions.
- **Built-in Interactive Technical Diagrams (`layout: "diagram"`):**
  - **2-Engine Bilingual Topic Router (`route-visual`):** Deterministically routes English & Vietnamese topics (with homograph disambiguation) to **Engine A** (3D Physical CAD) or **Engine C** (2D Tactile Conceptual).
  - **Engine C Tactile 2D SVG (`mode: "tactile"`):** 5 locked Braun/Rams primitives (`strip`, `track`, `stageNode`, `flowPipe`, `arcLink`) with pure-Node A* obstacle-avoiding orthogonal routing & Bezier arcs.
  - **2.5D Isometric Architectural Rig (`mode: "isometric"`):** Extruded `tiers`, `hubs`, `blades`, `wafers`, `valves`, `vaults`, `conduits`, and synchronized Gantt/Budget inspector lenses using pure-TS baked OKLab `#RRGGBB` hex shading (zero `color-mix(in oklab)`).
  - **Offline Interactive 3D WebGL CAD (`mode: "3d"`):** Matte-clay KeyShot PBR studio lighting, Color Lock materials, orbit drag/zoom, Cutaway & Explode toggles, Dim & Illuminate step animations, and `@media print` / no-WebGL orthographic SVG fallback — **inlined into HTML5 only when a deck uses a 3D slide (0 bytes overhead for regular decks)**.
  - **Dual Export Behavior:** Interactive clickable step pills + step-aware keyboard navigation (`ArrowRight`/`Space`/`ArrowLeft`) in HTML5; **1 single clean, 100% editable static overview slide** per diagram in native `.pptx`.
- **Dual High-Craft Renderers (Zero External Fonts or CDN):**
  - **HTML5 Single-File Deck:** State-safe `SlideDeckController` (cancels overlapping animations on fast key presses), zero external CDN dependencies, **18 GPU-composite transitions** (`whip-pan` & `depth-dolly` included), 13 staggered entrance animations, **on-demand Spring Physics pointer parallax** (0% idle CPU), lazy-inlined **FLIP shared-element morphing (`morphId`)**, **Spatial Camera (`camera2d`)** on diagrams, inline SVG charts (`null` gap handling, deduplicated donut colors), **Micro Rich-Text (`**bold**`, `` `code` ``)**, semantic status table cells, localized Whisper-Quiet auto-hiding HUD, multi-page `@media print` PDF export (full-scale 3D fallback), and `prefers-reduced-motion`.
  - **100% Editable Native PowerPoint (`.pptx`):** Fitted anti-overflow text & clamped tables (`fit: 'shrink'`), zero-install OS font mapping (`Segoe UI`, `Georgia`, `Cambria`, `Trebuchet MS`, `Consolas`), **`split-left` / `split-right` & `story` scrim/quote/pills parity**, native charts (`null` gap support), semantic table tones, **16 layouts** (including `hero-metric` & `callout`, plus `bulletStyle: 'clean' | 'cards' | 'numbered'`), speaker notes, PowerPoint Morph `!!layer` / `!!morphId` objects, and strict ECMA-376 OOXML transitions (`p159:morph`, `p15:curtains`, `p15:pageCurlDouble`, `p14:prism`, `p14:flip` with safe `<mc:Fallback>`).
- **Works Everywhere AI Chats Live:** Export tailored skill bundles & `.skill`/`.zip` archives for **ChatGPT** (Custom GPT + offline Python Code Interpreter helper), **Google Gemini** (Gems + Canvas), **Claude** (Claude Code + Claude.ai Artifacts + `.skill`), **Manus** (Linux VM + `.skill`), and **Universal Agents**.

---

## Installation

```bash
# Run instantly with npx (no global install needed)
npx banana-slides-cli --help

# Or install globally (exposes both `banana-slides-cli` and `slide-cli`)
npm install -g banana-slides-cli
slide-cli --help

# Or add as a TypeScript / Node.js library dependency
npm install banana-slides-cli
```

---

## 60-Second Quick Start

```bash
# 1. Synthesize a complete UI/UX Pro Max presentation design system
banana-slides-cli design-system "AI Robotics Series A Pitch Deck" --slides 10 --motion science --json

# 2. Scaffold a starter DeckSpec JSON (supports --lang en | vi)
banana-slides-cli init deck.json --preset tech --topic "Autonomous Robotics 2026"

# 3. Validate schema & presentation readability guardrails
banana-slides-cli validate deck.json

# 4. Build both interactive HTML5 + native animated/Morph-parallax PPTX
banana-slides-cli build deck.json --format both --out ./slides-output

# 5. Override with any curated preset OR natural-language custom motion prompt
banana-slides-cli build deck.json --format both --out ./cinema-out --motion "dramatic cinema curtain slow heavy parallax"
```

---

## 23+ Curated Motion, Scene Transition & Parallax Styles

| Preset ID | Domain | HTML / PPTX Transition | Element Animation | Parallax Style |
|---|---|---|---|---|
| `historical` | Historical Archive / Lịch sử | `page-curl` / `pageCurlDouble` | `velvet-rise` | `archival-pan` |
| `cartoon` | Cartoon Cel / Hoạt hình | `zoom` / `zoom` | `bounce-pop` | `side-scroller` |
| `tech` | Tech HUD / Công nghệ | `morph` / `morph` | `type-scan` | `deep-3d` |
| `academic` | Academic / Học thuật | `fade` / `fade` | `fade-up` | `subtle` |
| `science` | Science Lab / Khoa học | `morph` / `morph` | `orbital-float` | `orbital` |
| `cinema` | Cinema / Phim ảnh | `curtain` / `curtain` | `velvet-rise` | `cinematic` |
| `lego` | Lego Bricks / Lắp ghép | `cube-3d` / `cube` | `brick-snap` | `stepped-blocks` |
| `minimalist` | Minimalist / Tối giản | `fade` / `morph` | `slide-glide` | `subtle` |
| `cyberpunk` | Cyberpunk Neon | `glitch` / `split` | `kinetic-reveal` | `deep-3d` |
| `botanical` | Organic Botanical | `ink-dissolve` / `dissolve` | `fade-scale` | `botanical-sway` |
| `editorial` | Avant-Garde Magazine | `wipe` / `wipe` | `kinetic-reveal` | `cinematic` |
| `origami` | Origami Paper Fold | `origami-fold` / `flip` | `fade-scale` | `deep-3d` |
| `retro-arcade` | Retro 8-Bit Arcade | `pixel-wipe` / `push` | `pixel-step` | `side-scroller` |
| `luxury-gold` | Luxury Noir & Gold | `iris` / `circle` | `velvet-rise` | `cinematic` |
| `blueprint` | Architectural CAD | `push` / `push` | `draft-draw` | `blueprint-grid` |
| `comic-book` | Comic Action Panel | `slash-panel` / `wipe` | `impact-slam` | `deep-3d` |
| `watercolor` | Watercolor Painterly | `ink-dissolve` / `dissolve` | `fade-scale` | `botanical-sway` |
| `brutalist-swiss` | Neo-Brutalist Swiss | `hard-cut` / `cut` | `impact-slam` | `stepped-blocks` |
| `corporate-board` | Corporate Boardroom / Doanh nghiệp lớn | `fade` / `fade` | `fade-up` | `none` (executive clean) |
| `mba-case` | MBA Strategy / Tư vấn Chiến lược | `wipe` / `wipe` | `slide-glide` | `none` (high-signal) |
| `keynote-seminar` | Keynote Seminar / Hội thảo | `morph` / `morph` | `fade-up` | `subtle` |
| `studio-clay` | Studio Clay CAD / Mô hình 3D Đất sét | `morph` / `morph` | `fade-scale` | `subtle` |
| `tactile-diagram` | Braun/Rams Tactile / Sơ đồ Cơ khí | `morph` / `morph` | `slide-glide` | `subtle` |

Need something unique? Describe any style in English or Vietnamese:

```bash
banana-slides-cli motions resolve "phong cách vũ trụ retro bay chậm có chiều sâu parallax mạnh và chuyển cảnh xoay 3D" --json
```

---

## Export Skills for ChatGPT, Gemini, Claude & Manus

```bash
# Export all platforms + ready-to-upload .skill / .zip bundles
banana-slides-cli export-skill --platform all --out ./ai-skills --zip

# Or target a single platform
banana-slides-cli export-skill --platform chatgpt --out ./ai-skills --zip
banana-slides-cli export-skill --platform gemini --out ./ai-skills
banana-slides-cli export-skill --platform claude --out ./ai-skills --zip
banana-slides-cli export-skill --platform manus --out ./ai-skills --zip
```

- **ChatGPT:** Includes `CHATGPT_INSTRUCTIONS.md`, `design-and-motion-catalog.json`, and standalone offline `banana_pptx_helper.py` for Code Interpreter (`python-pptx` + OOXML Morph transitions without internet).
- **Google Gemini:** Includes `GEMINI_GEM_INSTRUCTIONS.md` tailored for live interactive single-file HTML5 rendering in Gemini Canvas.
- **Claude:** Includes `SKILL.md` (Claude Code `npx`), `CLAUDE_ARTIFACTS_GUIDE.md` (Claude.ai Artifacts), and `banana-slides-cli-claude.skill`.
- **Manus:** Includes `SKILL.md` tuned for Manus's Linux VM (`npx banana-slides-cli build --format both`) and `banana-slides-cli-manus.skill`.

---

## TypeScript / Node.js SDK Usage

```ts
import fs from 'node:fs';
import {
  searchKnowledge,
  synthesizeDesignSystem,
  resolveMotion,
  renderHtmlDeck,
  renderPptxDeck,
  createStarterDeck,
} from 'banana-slides-cli';

// 1. Query UI/UX Pro Max datasets offline
const layouts = searchKnowledge('metrics dashboard pitch', {
  domain: 'slide-layout',
  limit: 3,
});

// 2. Synthesize a full presentation design system
const ds = synthesizeDesignSystem('Climate Tech Series A', {
  slides: 10,
  motion: 'botanical',
});

// 3. Resolve a custom prompt into deterministic motion tokens
const motionPrompt = 'slow cinematic origami with deep parallax';
const motion = resolveMotion(motionPrompt);

// 4. Build a DeckSpec into both HTML5 and native PPTX
const deck = createStarterDeck({ topic: 'Climate Tech 2026', preset: motionPrompt });
const html = renderHtmlDeck(deck);
const pptxBuffer = await renderPptxDeck(deck);

fs.writeFileSync('deck.html', html, 'utf-8');
fs.writeFileSync('deck.pptx', pptxBuffer);
```

---

## CLI Command Reference

| Command | Description |
|---|---|
| `search <query> [--domain] [--stack] [--limit] [--json]` | BM25 search across all 57 UI/UX Pro Max & Visualize v4 datasets |
| `route-visual <topic> [--engine A\|C\|3d\|2d] [--json]` | Deterministically route EN/VI topics to Engine A (3D CAD) or Engine C (2D Tactile) |
| `design-system <query> [--slides] [--motion] [--json]` | Synthesize palette, typography, layouts, charts, motion, `visualDirection` & `visualRouting` |
| `visual-briefs <file> [--all] [--motion] [--json]` | Compile style- & palette-locked image prompts + `visualRoute` metadata |
| `motions list \| inspect <id> \| resolve <prompt>` | Browse 23 presets or synthesize bespoke motion from text |
| `init [file] [-T\|--template] [--preset] [--topic] [--lang en\|vi]` | Scaffold a starter `DeckSpec` JSON (`default\|pitch\|report\|lesson\|story\|seminar`) |
| `validate <file> [--motion] [--json]` | Validate JSON schema, `diagram` specs, asset parity & full WCAG contrast |
| `build <file> [--format html\|pptx\|both] [--out] [-n\|--name] [--motion]` | Compile self-contained HTML5 (with on-demand 3D WebGL, SVG diagrams, Ken Burns) and/or native PPTX |
| `export-skill [--platform chatgpt\|gemini\|claude\|manus\|all] [--zip]` | Export AI chat platform instructions, helpers & `.skill` zips |
| `datasets [--json]` / `guide <name>` | Inspect all 57 datasets and 6 bundled slide markdown guides |

---

## License & Attribution

- Licensed under the **MIT License** (see [LICENSE](./LICENSE)).
- Bundles curated design datasets and slide guides adapted from [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT License) and vendored visual illustration datasets, routing, and diagram algorithms adapted from [`Aaryan1524/Visualize`](https://github.com/Aaryan1524/Visualize) (`v4.0.0`, MIT License — see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)).
