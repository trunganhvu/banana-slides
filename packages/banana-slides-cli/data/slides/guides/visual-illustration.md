# Visual Illustration & Interactive Diagram Playbook (Visualize v4 Studio)

`banana-slides-cli` vendors the **Visualize v4 Studio** visual illustration system (MIT License, pinned offline) so every presentation can pair crisp editorial typography with interactive, studio-grade technical illustrations — with **zero CDN links, zero live GitHub dependencies, and zero LLM API keys**.

---

## 1. Strict 2-Engine Visual Routing

Never guess whether a slide needs a 3D cutaway or a 2D tactile diagram. Run:

```bash
npx banana-slides-cli route-visual "<slide or deck topic>" --json
```

| Engine | Target Topics | Recommended `diagram.mode` | Recommended Motion Preset |
|---|---|---|---|
| **Engine A — 3D Physical CAD Studio** | Machines, engines, turbines, watches, batteries, vehicles, hardware, optics, fluid/thermal devices, instruments, organs, astronomy | `3d` (interactive offline WebGL CAD) or `isometric` | `studio-clay` |
| **Engine C — 2D Tactile Conceptual Studio** | Algorithms, caches, data structures, protocols, distributed systems, ML/transformers, circuits/logic, math, finance, workflows | `tactile` (Braun/Rams 2D SVG) or `isometric` (`system-tiers`) | `tactile-diagram` |

Homographs are disambiguated deterministically in both **English and Vietnamese**:
- `pin tumbler lock` / `ổ khóa bi` -> **Engine A** vs `mutex lock` / `khóa đồng bộ` / `deadlock` -> **Engine C**
- `power grid transformer` / `máy biến áp` -> **Engine A** vs `transformer self-attention` / `kiến trúc transformer` -> **Engine C**
- `DNA replication` / `nhân đôi DNA` -> **Engine A** vs `log replication` / `sao chép dữ liệu` -> **Engine C**
- `car differential` / `bộ vi sai ô tô` -> **Engine A** vs `differential equation` / `phương trình vi phân` -> **Engine C**

---

## 2. Canonical v4 Studio Color Lock

Maintain monochrome structural restraint so semantic accents carry immediate meaning:

- **Stage Backdrops:** Light warm gallery paper `#f6f5f0` · Dark studio obsidian `#111317` (always flat, never banded radial gradients).
- **Engine A Clay Albedos (3D CAD):** `clayLight` `#f1f0ea` · `clayMid` `#d6d4cc` · `clayDark` `#9b9991` · `graphite` `#4b4e54`.
- **Engine C 2D Tactile Surfaces:** `#f7f6f2`, `#ebe9e2`, `#d4d1c7`, `#2d3036` + high-contrast matte-ivory ceramic tiles (`#fbfaf6` light / `#eceae2` dark).
- **5 Semantic Accents (Focus & Forces Only):**
  - `orange` `#e05a1e` — Primary focus, drive, energy, active step
  - `cobalt` `#2563eb` — Cool flow, data reads, active requests
  - `forest` `#15803d` — Verified state, clean signal, passing check
  - `amber` `#b45309` — Compression, torque, tool wait, caution
  - `crimson` `#dc2626` — Heat, pressure, fault, overflow cliff, eviction

---

## 3. Declarative `layout: "diagram"` Modes

Use `layout: "diagram"` with a `diagram` object inside any slide of `deck.json`:

1. **`mode: "tactile"` (Engine C Braun/Rams 2D SVG):**
   - Composed from 5 locked primitives: `strips` (switchboard keycap strips), `tracks` (milled capacity rails with eviction edge), `nodes` (`stageNode` tiles/dials), `pipes` (`flowPipe` with pure-Node A* obstacle-avoiding orthogonal routing or opposing `±laneOffset` lanes), and `arcs` (`arcLink` S-curve Bezier pointers).
2. **`mode: "isometric"` (2.5D Architectural SVG Rig):**
   - Composed from orthographic 3D extruded meshes with **pure-TS baked OKLab `#RRGGBB` hex shading** (zero `color-mix(in oklab)`): `tiers` (`deckTier`), `hubs` (`hubChassis`), `blades` (`agentBlade`), `wafers` (`waferStack`), `valves` (`portValve`), `vaults` (`vaultCore`), `conduits` (with optional hexagonal shuttles), and synchronized `inspector` (`gantt` / `budget` meters).
3. **`mode: "3d"` (HTML5 Interactive WebGL CAD Studio):**
   - Declarative `scene3d.parts` (`cutaway-cylinder`, `blade-ring`, `gear`, `shaft`, `spring`, `pipe`, `flow-ribbon`, `box`, `cylinder`, `sphere`, `torus`, `cone`) rendered in a zero-CDN matte-clay KeyShot PBR WebGL stage with orbit drag, zoom, Cutaway toggle, Explode slider, and smooth Dim & Illuminate camera/focus transitions.
   - **Zero-overhead optimization:** The WebGL runtime is inlined into HTML5 **only** when a deck includes at least one 3D diagram slide.
   - **Print & No-WebGL fallback:** Every 3D slide embeds a crisp static SVG fallback automatically shown in `@media print` or non-WebGL environments.

---

## 4. Dim & Illuminate Step-Through

Add `steps: [{ label, caption, focusIds, accent, camera?, explode?, cutaway? }]` to any `diagram` slide:
- **HTML5:** Renders interactive step pills + step-aware `ArrowRight` / `Space` / `ArrowLeft` keyboard navigation. Active `focusIds` illuminate with semantic accent highlights while inactive parts cleanly recede. `@media print` automatically restores the full un-dimmed overview.
- **PowerPoint (`.pptx`):** Always exports **1 single static, 100% editable native overview slide** per diagram slide (including graceful editable schematic overviews for `mode: "3d"`).
