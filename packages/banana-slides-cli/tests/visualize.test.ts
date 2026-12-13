import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import {
  buildWebgl3dRuntimeScript,
  compileDeckVisualBriefs,
  contrastRatio,
  deckUses3dDiagram,
  extractSlideShapeRefs,
  findMotionPreset,
  loadSlideGuide,
  mixOklabHex,
  renderHtmlDeck,
  renderIsometricDiagramSvg,
  renderPptxDeck,
  renderTactileDiagramSvg,
  resolveMotion,
  routeOrthogonal,
  routeVisualTopic,
  searchKnowledge,
  segmentIntersectsRect,
  synthesizeDesignSystem,
  validateDeckSpec,
} from '../src/index.js';
import type { DeckSpec } from '../src/types/deck.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');

describe('Visualize v4 Tier 1 — Knowledge, Router, Presets & Provenance', () => {
  it('ships vendored upstream manifest, 5 Visualize CSV datasets, and visual-illustration guide offline', () => {
    const manifestPath = path.join(PKG_ROOT, 'data', 'visualize', 'upstream-manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    expect(manifest.pinnedCommit).toBe('3f2a18f54fc928a9a3f51983cf61a6bbefd2f9da');
    expect(manifest.license).toBe('MIT');
    expect(manifest.offlineSelfContained).toBe(true);

    const colorLockRes = searchKnowledge('ceramic tile accent orange #f6f5f0', {
      domain: 'visualize-color-lock',
      limit: 3,
    });
    expect(colorLockRes.matches.length).toBeGreaterThan(0);

    const groupRes = searchKnowledge('axial cutaway turbofan', {
      domain: 'visualize',
      limit: 5,
    });
    expect(groupRes.matches.length).toBeGreaterThan(0);

    const guide = loadSlideGuide('visual-illustration');
    expect(guide).toContain('Studio Color Lock');
    expect(guide).toContain('#f6f5f0');
  });

  it('routes English & Vietnamese topics deterministically with homograph disambiguation', () => {
    // Physical vs Conceptual homographs — English
    expect(routeVisualTopic('How a pin tumbler lock works').engine).toBe('A');
    expect(routeVisualTopic('How a mutex lock prevents race conditions').engine).toBe('C');

    expect(routeVisualTopic('How a power grid transformer steps down voltage').engine).toBe('A');
    expect(routeVisualTopic('Transformer self-attention architecture').engine).toBe('C');

    expect(routeVisualTopic('DNA replication helicase mechanism').engine).toBe('A');
    expect(routeVisualTopic('Raft log replication across replicas').engine).toBe('C');

    expect(routeVisualTopic('How a car differential splits wheel torque').engine).toBe('A');
    expect(routeVisualTopic('Solving an ordinary differential equation').engine).toBe('C');

    expect(routeVisualTopic('Suspension bridge cable load path').engine).toBe('A');
    expect(routeVisualTopic('Wheatstone bridge and bridge rectifier circuit').engine).toBe('C');

    // Physical vs Conceptual homographs — Vietnamese
    expect(routeVisualTopic('Cơ chế ổ khóa bi cơ học').engine).toBe('A');
    expect(routeVisualTopic('Cơ chế khóa đồng bộ mutex trong hệ điều hành').engine).toBe('C');

    expect(routeVisualTopic('Nguyên lý máy biến áp điện lực').engine).toBe('A');
    expect(routeVisualTopic('Kiến trúc Transformer tự chú ý trong LLM').engine).toBe('C');

    expect(routeVisualTopic('Quá trình nhân đôi DNA trong tế bào').engine).toBe('A');
    expect(routeVisualTopic('Cơ chế sao chép dữ liệu log trong cơ sở dữ liệu').engine).toBe('C');

    expect(routeVisualTopic('Cấu tạo bộ vi sai ô tô').engine).toBe('A');
    expect(routeVisualTopic('Giải phương trình vi phân bậc hai').engine).toBe('C');

    // Software lock & Vietnamese homograph edge cases
    expect(routeVisualTopic('Distributed lock coordination with Redis').engine).toBe('C');
    expect(routeVisualTopic('Optimistic lock vs pessimistic lock in Postgres').engine).toBe('C');
    const viLock = routeVisualTopic('Cơ chế khóa phân tán trong hệ thống');
    expect(viLock.engine).toBe('C');
    expect(viLock.matchedSignals.length).toBeGreaterThan(0);
    const viTf = routeVisualTopic('Mô hình transformer trong xử lý ngôn ngữ');
    expect(viTf.engine).toBe('C');
    expect(viTf.matchedSignals.length).toBeGreaterThan(0);
    const viBridge = routeVisualTopic('Mạch cầu Wheatstone đo điện trở');
    expect(viBridge.engine).toBe('C');
    expect(viBridge.matchedSignals.length).toBeGreaterThan(0);

    // System tiers hint -> isometric
    const maRoute = routeVisualTopic('Multi-agent orchestration microservices architecture');
    expect(maRoute.engine).toBe('C');
    expect(maRoute.recommendedDiagramMode).toBe('isometric');
    expect(maRoute.recommendedSpread).toBe('system-tiers');

    // Overrides & Engine B retirement
    expect(routeVisualTopic('anything', { engine: '3d' }).engine).toBe('A');
    expect(routeVisualTopic('anything', { engine: '2d' }).engine).toBe('C');
    expect(() => routeVisualTopic('anything', { engine: 'B' })).toThrow(/Engine B has been retired/i);

    // Empty topic falls back safely
    const emptyRoute = routeVisualTopic('   ');
    expect(emptyRoute.engine).toBe('C');
    expect(emptyRoute.ambiguous).toBe(true);
  });

  it('registers studio-clay and tactile-diagram presets with WCAG AA contrast and upgrades design-system & visual-briefs', () => {
    for (const id of ['studio-clay', 'tactile-diagram'] as const) {
      const preset = findMotionPreset(id);
      expect(preset, `Missing preset ${id}`).toBeDefined();
      expect(contrastRatio(preset!.suggestedPalette.text, preset!.suggestedPalette.background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset!.suggestedPalette.text, preset!.suggestedPalette.surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(preset!.suggestedPalette.primary, preset!.suggestedPalette.background)).toBeGreaterThanOrEqual(3.0);
    }

    expect(resolveMotion('đất sét').id).toBe('studio-clay');
    expect(resolveMotion('sơ đồ tương tác').id).toBe('tactile-diagram');

    const ds = synthesizeDesignSystem('Turbofan Jet Engine Cutaway', { motion: 'studio-clay' });
    expect(ds.visualRouting.engine).toBe('A');
    expect(ds.visualRouting.recommendedDiagramMode).toBe('3d');
    expect(ds.visualDirection.artMedium).toContain('#f1f0ea');

    const briefs = compileDeckVisualBriefs({
      title: 'LRU Cache Deck',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'tactile-diagram',
      slides: [
        { layout: 'story', title: 'LRU Cache Eviction Flow', visualPrompt: 'Tactile hardware rail' },
      ],
    });
    expect(briefs.briefs[0]!.visualRoute?.engine).toBe('C');
    expect(briefs.briefs[0]!.visualRoute?.recommendedDiagramMode).toBe('tactile');
  });
});

describe('Visualize v4 Tier 2 — Pure-TS OKLab, A* Orthogonal Routing, Tactile & Isometric SVGs', () => {
  it('computes pure-TS OKLab hex blends accurately and emits zero color-mix(in oklab)', () => {
    expect(mixOklabHex('#f1f0ea', '#4b4e54', 1)).toBe('#f1f0ea');
    expect(mixOklabHex('#f1f0ea', '#4b4e54', 0)).toBe('#4b4e54');
    const mid = mixOklabHex('#ffad86', '#a83a12', 0.5);
    expect(mid).toMatch(/^#[0-9a-f]{6}$/);
    expect(mid).not.toBe('#ffad86');
    expect(mid).not.toBe('#a83a12');
  });

  it('routes orthogonal connectors around intermediate obstacles using deterministic A*', () => {
    const fromBox = { x: 40, y: 180, w: 120, h: 60 };
    const toBox = { x: 460, y: 180, w: 120, h: 60 };
    const blocker = { x: 240, y: 140, w: 140, h: 140 };

    const routed = routeOrthogonal(fromBox, toBox, [blocker], { padding: 12, radius: 10 });
    expect(routed.points.length).toBeGreaterThanOrEqual(4);
    expect(routed.path).toContain('Q ');

    // Every routed segment must strictly clear the obstacle box
    for (let i = 0; i < routed.points.length - 1; i++) {
      expect(
        segmentIntersectsRect(routed.points[i]!, routed.points[i + 1]!, blocker),
        `Segment ${i} intersected blocker`,
      ).toBe(false);
    }
  });

  it('auto-selects unobstructed port sides when routing flowPipes to interior or sibling-flanked strip keycaps', () => {
    // 3-key horizontal strip (itemW=68, itemH=52, gap=10, pad=12 at x=60, y=44)
    const stripPlate = { x: 60, y: 44, w: 248, h: 76 };
    const keyA = { x: 72, y: 56, w: 68, h: 52 };
    const keyB = { x: 150, y: 56, w: 68, h: 52 };
    const keyC = { x: 228, y: 56, w: 68, h: 52 };
    const rightNode = { x: 460, y: 60, w: 150, h: 68 };
    const allObstacles = [stripPlate, keyA, keyB, keyC, rightNode];

    // 1. Right-side node -> leftmost key A with explicit 'auto' sides must NOT exit into sibling key B
    const routedToA = routeOrthogonal(rightNode, keyA, allObstacles, {
      fromSide: 'auto',
      toSide: 'auto',
      padding: 12,
      stub: 16,
      radius: 10,
    });
    expect(routedToA.toSide).not.toBe('right');
    expect(['top', 'bottom']).toContain(routedToA.toSide);
    for (let i = 0; i < routedToA.points.length - 1; i++) {
      const a = routedToA.points[i]!;
      const b = routedToA.points[i + 1]!;
      expect(segmentIntersectsRect(a, b, keyB), `Segment ${i} crossed sibling key B`).toBe(false);
      expect(segmentIntersectsRect(a, b, keyC), `Segment ${i} crossed sibling key C`).toBe(false);
      expect(segmentIntersectsRect(a, b, keyA), `Segment ${i} crossed target key A`).toBe(false);
      expect(segmentIntersectsRect(a, b, rightNode), `Segment ${i} crossed source node`).toBe(false);
    }

    // 2. End-to-end SVG check: flowPipe with fromSide: 'auto', toSide: 'auto' in renderTactileDiagramSvg
    const svg = renderTactileDiagramSvg(
      {
        width: 720,
        height: 220,
        strips: [
          {
            id: 'keys',
            x: 60,
            y: 44,
            itemW: 68,
            itemH: 52,
            gap: 10,
            items: [
              { id: 'k-a', key: 'A', active: true },
              { id: 'k-b', key: 'B', occupied: true },
              { id: 'k-c', key: 'C', occupied: true },
            ],
          },
        ],
        nodes: [{ id: 'client', x: 460, y: 60, w: 150, h: 68, value: 'Client' }],
        pipes: [
          {
            id: 'req-to-ka',
            from: 'client',
            to: 'k-a',
            fromSide: 'auto',
            toSide: 'auto',
            active: true,
            orthogonal: true,
          },
        ],
      },
      'light',
    );
    const pipeMatch = svg.match(
      /data-vz-id="req-to-ka"[\s\S]*?<path d="([^"]+)"[^>]*data-vz-stroke="primary"/,
    );
    expect(pipeMatch).not.toBeNull();
    const dAttr = pipeMatch![1]!;
    // Extract M/L/Q corner & endpoint vertices from the rounded SVG path and confirm none cross keyB or keyC
    const svgVerts: Array<{ x: number; y: number }> = [];
    for (const m of dAttr.matchAll(/([MLQ])\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)(?:\s+(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?))?/g)) {
      const cmd = m[1]!;
      const x1 = Number(m[2]);
      const y1 = Number(m[3]);
      svgVerts.push({ x: x1, y: y1 });
      if (cmd === 'Q' && m[4] !== undefined && m[5] !== undefined) {
        svgVerts.push({ x: Number(m[4]), y: Number(m[5]) });
      }
    }
    expect(svgVerts.length).toBeGreaterThanOrEqual(4);
    for (let i = 0; i < svgVerts.length - 1; i++) {
      expect(segmentIntersectsRect(svgVerts[i]!, svgVerts[i + 1]!, keyB)).toBe(false);
      expect(segmentIntersectsRect(svgVerts[i]!, svgVerts[i + 1]!, keyC)).toBe(false);
    }

    // 3. Interior middle key B (flanked on both left & right) and key A -> key C across B (omitted sides)
    const routedToB = routeOrthogonal(rightNode, keyB, allObstacles, { padding: 12, stub: 16 });
    expect(['top', 'bottom']).toContain(routedToB.toSide);
    for (let i = 0; i < routedToB.points.length - 1; i++) {
      expect(segmentIntersectsRect(routedToB.points[i]!, routedToB.points[i + 1]!, keyA)).toBe(false);
      expect(segmentIntersectsRect(routedToB.points[i]!, routedToB.points[i + 1]!, keyC)).toBe(false);
    }

    const routedAtoC = routeOrthogonal(keyA, keyC, allObstacles, { padding: 12, stub: 16 });
    expect(['top', 'bottom']).toContain(routedAtoC.fromSide);
    expect(['top', 'bottom']).toContain(routedAtoC.toSide);
    for (let i = 0; i < routedAtoC.points.length - 1; i++) {
      expect(segmentIntersectsRect(routedAtoC.points[i]!, routedAtoC.points[i + 1]!, keyB)).toBe(false);
    }

    // 4. Explicit user-specified sides are strictly honored (never overridden by auto-selection)
    const forced = routeOrthogonal(rightNode, keyA, allObstacles, {
      fromSide: 'left',
      toSide: 'right',
      padding: 12,
      stub: 16,
    });
    expect(forced.fromSide).toBe('left');
    expect(forced.toSide).toBe('right');

    // 5. Tight-layout fallback (padding larger than half-width + gap) still clears raw siblings;
    //    fully boxed-in target falls back gracefully without throwing
    const narrowA = { x: 100, y: 100, w: 16, h: 40 };
    const narrowB = { x: 118, y: 100, w: 16, h: 40 };
    const narrowDest = { x: 260, y: 100, w: 60, h: 40 };
    const tightRouted = routeOrthogonal(narrowDest, narrowA, [narrowA, narrowB, narrowDest], {
      padding: 14,
      stub: 12,
    });
    expect(tightRouted.toSide).not.toBe('right');
    for (let i = 0; i < tightRouted.points.length - 1; i++) {
      expect(segmentIntersectsRect(tightRouted.points[i]!, tightRouted.points[i + 1]!, narrowB)).toBe(false);
    }

    const boxedTarget = { x: 200, y: 200, w: 40, h: 40 };
    const walls = [
      { x: 140, y: 180, w: 58, h: 80 },
      { x: 242, y: 180, w: 58, h: 80 },
      { x: 180, y: 140, w: 80, h: 58 },
      { x: 180, y: 242, w: 80, h: 58 },
    ];
    const boxedFallback = routeOrthogonal({ x: 420, y: 200, w: 60, h: 40 }, boxedTarget, walls, {
      padding: 10,
      stub: 16,
    });
    expect(boxedFallback.points.length).toBeGreaterThanOrEqual(2);
    expect(boxedFallback.path.startsWith('M ')).toBe(true);

    // 6. Middle narrow key flanked on both sides genuinely exercises Tier 2 (uninflated fallback)
    const narrowLeft = { x: 82, y: 100, w: 16, h: 40 };
    const tier2Routed = routeOrthogonal(
      narrowDest,
      narrowA,
      [narrowLeft, narrowA, narrowB, narrowDest],
      { padding: 14, stub: 12 },
    );
    expect(['top', 'bottom']).toContain(tier2Routed.toSide);
    for (let i = 0; i < tier2Routed.points.length - 1; i++) {
      expect(segmentIntersectsRect(tier2Routed.points[i]!, tier2Routed.points[i + 1]!, narrowLeft)).toBe(false);
      expect(segmentIntersectsRect(tier2Routed.points[i]!, tier2Routed.points[i + 1]!, narrowB)).toBe(false);
    }

    // 7. Tangential alignment (from center Y === to top Y): must enter vertically (+90 deg), never skim top edge
    const tangFrom = { x: 100, y: 100, w: 80, h: 40 };
    const tangTo = { x: 300, y: 120, w: 80, h: 40 };
    const tangBlocker = { x: 250, y: 135, w: 46, h: 40 };
    const tangAuto = routeOrthogonal(tangFrom, tangTo, [tangFrom, tangTo, tangBlocker], {
      fromSide: 'auto',
      toSide: 'auto',
    });
    expect(tangAuto.toSide).toBe('top');
    expect(tangAuto.endAngle).toBeCloseTo(Math.PI / 2, 3);
    expect(tangAuto.points.length).toBeGreaterThanOrEqual(4);

    // 8. Explicit sides blocked only by inflation still retry raw obstacles to clear intermediate blockers
    const midBlk = { x: 180, y: 70, w: 40, h: 40 };
    const explicitTier2 = routeOrthogonal(
      narrowDest,
      narrowA,
      [narrowA, narrowB, midBlk, narrowDest],
      { fromSide: 'top', toSide: 'top', padding: 14, stub: 12 },
    );
    expect(explicitTier2.fromSide).toBe('top');
    expect(explicitTier2.toSide).toBe('top');
    for (let i = 0; i < explicitTier2.points.length - 1; i++) {
      expect(segmentIntersectsRect(explicitTier2.points[i]!, explicitTier2.points[i + 1]!, midBlk)).toBe(false);
    }

    // 9. Parent plate -> node with padding > plate pad excludes contained child keycaps so Tier 1 preserves padding
    const midObs = { x: 350, y: 40, w: 60, h: 90 };
    const midObsInflated = { x: 336, y: 26, w: 88, h: 118 };
    const plateToNode = routeOrthogonal(
      stripPlate,
      rightNode,
      [stripPlate, keyA, keyB, keyC, midObs, rightNode],
      { padding: 14, stub: 16 },
    );
    for (let i = 0; i < plateToNode.points.length - 1; i++) {
      expect(segmentIntersectsRect(plateToNode.points[i]!, plateToNode.points[i + 1]!, midObsInflated)).toBe(false);
    }

    // 10. A* near-coincident obstacle edge & tight facing gap remain 100% strictly orthogonal
    const nearObs1 = { x: 189.2, y: 140, w: 60, h: 140 };
    const nearObs2 = { x: 300, y: 221.2, w: 80, h: 60 };
    const astarOrtho = routeOrthogonal(
      { x: 40, y: 180, w: 120, h: 60 },
      { x: 460, y: 180, w: 120, h: 60 },
      [nearObs1, nearObs2],
      { padding: 12, stub: 18 },
    );
    expect(astarOrtho.endAngle).toBeCloseTo(0, 3);
    for (let i = 0; i < astarOrtho.points.length - 1; i++) {
      const a = astarOrtho.points[i]!;
      const b = astarOrtho.points[i + 1]!;
      expect(Math.abs(a.x - b.x) < 1e-2 || Math.abs(a.y - b.y) < 1e-2).toBe(true);
    }

    const tightA = { x: 100, y: 100, w: 60, h: 40 };
    const tightB = { x: 165, y: 115, w: 60, h: 40 };
    const tightGap = routeOrthogonal(tightA, tightB, [tightA, tightB], {
      fromSide: 'right',
      toSide: 'left',
      padding: 12,
      stub: 16,
    });
    expect(tightGap.endAngle).toBeCloseTo(0, 3);
    for (let i = 0; i < tightGap.points.length - 1; i++) {
      const a = tightGap.points[i]!;
      const b = tightGap.points[i + 1]!;
      expect(Math.abs(a.x - b.x) < 1e-2 || Math.abs(a.y - b.y) < 1e-2).toBe(true);
      expect(segmentIntersectsRect(a, b, tightA)).toBe(false);
      expect(segmentIntersectsRect(a, b, tightB)).toBe(false);
    }

    // 11. Vertical stack (top/bottom blocked) selects unobstructed left/right port side
    const vA = { x: 100, y: 50, w: 80, h: 40 };
    const vB = { x: 100, y: 100, w: 80, h: 40 };
    const vC = { x: 100, y: 150, w: 80, h: 40 };
    const vBottom = { x: 100, y: 300, w: 80, h: 40 };
    const vRouted = routeOrthogonal(vBottom, vA, [vA, vB, vC, vBottom], { padding: 12, stub: 16 });
    expect(['left', 'right']).toContain(vRouted.toSide);
    for (let i = 0; i < vRouted.points.length - 1; i++) {
      expect(segmentIntersectsRect(vRouted.points[i]!, vRouted.points[i + 1]!, vB)).toBe(false);
      expect(segmentIntersectsRect(vRouted.points[i]!, vRouted.points[i + 1]!, vC)).toBe(false);
    }
  });

  it('renders Engine C Tactile SVG with all 5 locked primitives and zero color-mix(in oklab)', () => {
    const svg = renderTactileDiagramSvg(
      {
        width: 960,
        height: 460,
        strips: [
          {
            id: 'hash-index',
            x: 60,
            y: 44,
            eyebrow: 'Hash Index O(1)',
            items: [
              { id: 'k-a', key: 'A', active: true, accent: 'orange' },
              { id: 'k-b', key: 'B', occupied: true },
              { id: 'k-c', key: 'C', occupied: false },
            ],
          },
        ],
        tracks: [
          {
            id: 'lru-rail',
            x: 60,
            y: 190,
            eyebrow: 'Recency Rail',
            slots: 4,
            leftTick: 'MRU',
            rightTick: 'LRU',
            evictLabel: 'EVICT',
            tiles: [
              { id: 't-a', key: 'A', sublabel: 'hit', state: 'promoted', accent: 'orange' },
              { id: 't-b', key: 'B', sublabel: 'warm', state: 'idle' },
              { id: 't-d', key: 'D', sublabel: 'cold', state: 'evicting', accent: 'crimson' },
            ],
          },
        ],
        nodes: [
          { id: 'client', x: 740, y: 80, w: 150, h: 68, value: 'Client', sublabel: 'GET A', state: 'active', accent: 'cobalt' },
          { id: 'clock', x: 815, y: 270, r: 38, shape: 'circle', value: 'TTL', sublabel: '60s', state: 'idle' },
        ],
        pipes: [
          { id: 'req-pipe', from: 'client', to: 'hash-index', label: 'GET A', active: true, accent: 'cobalt', orthogonal: true },
          { id: 'resp-pipe', from: 'hash-index', to: 'client', label: '200 OK', laneOffset: 16, accent: 'forest', orthogonal: false },
        ],
        arcs: [
          { id: 'ptr-a', from: 'k-a', to: 't-a', active: true, accent: 'orange', label: 'ptr' },
        ],
      },
      'light',
    );

    expect(svg).toContain('<svg');
    expect(svg).toContain('data-vz-id="hash-index"');
    expect(svg).toContain('data-vz-id="lru-rail"');
    expect(svg).toContain('data-vz-id="client"');
    expect(svg).toContain('data-vz-id="req-pipe"');
    expect(svg).toContain('data-vz-id="ptr-a"');
    expect(svg).not.toContain('color-mix(in oklab');
  });

  it('renders 2.5D Isometric Architectural SVG with baked OKLab hex fills and inspector lens', () => {
    const svg = renderIsometricDiagramSvg(
      {
        azimuth: 235,
        elevation: 26,
        tiers: [
          { id: 'tier-control', label: 'Control Plane', center: [0, 0, 28], w: 96, d: 58, gridStep: 12, standoffs: true, standoffH: 22 },
          { id: 'tier-exec', label: 'Execution Plane', center: [0, 0, 0], w: 96, d: 58, material: 'frame' },
        ],
        hubs: [{ id: 'orch', label: 'Orchestrator', at: [0, 0, 28], phase: 0.7 }],
        blades: [{ id: 'worker-1', label: 'Worker A', at: [-24, 0, 0], beaconMaterial: 'cobalt' }],
        wafers: [{ id: 'ctx-mem', label: 'Context', at: [26, -8, 0], count: 5, capCount: 4 }],
        valves: [{ id: 'api-valve', label: 'Tool Gate', at: [24, 14, 0] }],
        vaults: [{ id: 'ledger', label: 'Artifact Vault', at: [-22, 16, 28] }],
        conduits: [{ id: 'bus-1', points: [[0, 0, 28], [0, 0, 14], [-24, 0, 10]], active: true, tone: 'cobalt', shuttleAt: 0.5 }],
        inspector: {
          title: 'Token Budget',
          subtitle: 'k tokens',
          budget: {
            cap: 80,
            maxScale: 120,
            unit: 'k',
            rows: [
              { label: 'Worker A', value: 48, tone: 'cobalt' },
              { label: 'Context', value: 96, tone: 'ruby' },
            ],
          },
        },
      },
      'light',
    );

    expect(svg).toContain('<svg');
    expect(svg).toContain('data-vz-id="tier-control"');
    expect(svg).toContain('data-vz-id="orch"');
    expect(svg).toContain('data-vz-id="worker-1"');
    expect(svg).toContain('data-vz-id="ctx-mem"');
    expect(svg).toContain('data-vz-id="api-valve"');
    expect(svg).toContain('data-vz-id="ledger"');
    expect(svg).toContain('Token Budget');
    // Strictly baked flat #rrggbb fills — zero color-mix(in oklab)
    expect(svg).toMatch(/fill="#[0-9a-f]{6}"/);
    expect(svg).not.toContain('color-mix(in oklab');
  });
});

describe('Visualize v4 Tier 3 — Zero-Overhead Interactive HTML5 3D WebGL CAD & Single-Slide Editable PPTX', () => {
  const sampleDiagramDeck: DeckSpec = {
    title: 'Visualize Full-Tier Demo',
    language: 'en',
    aspectRatio: '16:9',
    motion: 'studio-clay',
    slides: [
      {
        layout: 'diagram',
        title: 'Turbofan Jet Engine Cutaway',
        subtitle: 'Interactive 3D matte-clay CAD assembly',
        diagram: {
          mode: '3d',
          spread: 'axial-cutaway',
          caption: 'Drag to orbit, scroll to zoom, or step through each stage.',
          legend: [
            { label: 'Intake Airflow', accent: 'cobalt' },
            { label: 'Combustion Core', accent: 'orange' },
          ],
          steps: [
            {
              label: '1. Fan Intake',
              caption: 'Front fan blades draw bypass and core air.',
              focusIds: ['fan', 'intake-flow'],
              accent: 'cobalt',
              camera: { azimuth: 35, elevation: 20, distance: 5.8 },
              cutaway: false,
              explode: 0,
            },
            {
              label: '2. Core Cutaway',
              caption: 'Cutaway reveals coaxial shaft and combustor.',
              focusIds: ['shaft', 'combustor'],
              accent: 'orange',
              camera: { azimuth: 52, elevation: 26, distance: 5.2 },
              cutaway: true,
              explode: 0.4,
            },
          ],
          scene3d: {
            camera: { azimuth: 42, elevation: 24, distance: 6.2 },
            cutawayDefault: true,
            explodeDefault: 0,
            parts: [
              { id: 'nacelle', label: 'Outer Nacelle', type: 'cutaway-cylinder', rOuter: 1.25, rInner: 1.1, length: 3.0, openDeg: 130, tone: 'clayLight', cutawayCapable: true, explodeOffset: [0, 0.5, 0] },
              { id: 'fan', label: 'Fan Blades', type: 'blade-ring', position: [-1.1, 0, 0], rHub: 0.3, rTip: 1.02, blades: 16, tone: 'clayMid', spinAxis: 'x', spinSpeed: 1.4, explodeOffset: [-0.8, 0, 0] },
              { id: 'shaft', label: 'Drive Shaft', type: 'shaft', r: 0.14, length: 3.1, tone: 'graphite' },
              { id: 'combustor', label: 'Combustor', type: 'torus', position: [0.25, 0, 0], r: 0.52, tubeR: 0.16, accent: 'orange' },
              { id: 'gear-aux', label: 'Accessory Gear', type: 'gear', position: [0.95, 0, 0], teeth: 14, r: 0.45, thickness: 0.18, tone: 'clayDark', explodeOffset: [0.6, 0, 0] },
              { id: 'intake-flow', label: 'Bypass Stream', type: 'flow-ribbon', points: [[-2.0, 0.6, 0], [0, 0.72, 0], [2.0, 0.5, 0]], accent: 'cobalt' },
            ],
          },
        },
      },
      {
        layout: 'diagram',
        title: 'LRU Cache Tactile Instrument',
        diagram: {
          mode: 'tactile',
          steps: [
            { label: 'Lookup A', caption: 'O(1) hash index points to slot 1.', focusIds: ['k-a', 'ptr-a', 't-a'], accent: 'orange' },
            { label: 'Evict Cold', caption: 'Overflow evicts rightmost LRU tile.', focusIds: ['t-d'], accent: 'crimson' },
          ],
          tactile: {
            strips: [{ id: 'idx', x: 80, y: 46, eyebrow: 'Hash Map', items: [{ id: 'k-a', key: 'A', active: true }] }],
            tracks: [
              {
                id: 'rail',
                x: 80,
                y: 210,
                eyebrow: 'Cache Rail',
                slots: 3,
                tiles: [
                  { id: 't-a', key: 'A', state: 'active' },
                  { id: 't-d', key: 'D', state: 'evicting', accent: 'crimson' },
                ],
              },
            ],
            arcs: [{ id: 'ptr-a', from: 'k-a', to: 't-a', active: true, accent: 'orange' }],
          },
        },
      },
      {
        layout: 'diagram',
        title: 'Multi-Agent System Tiers',
        diagram: {
          mode: 'isometric',
          steps: [
            { label: 'Orchestrate', caption: 'Control hub dispatches worker blade.', focusIds: ['hub-1', 'bus-1'], accent: 'cobalt' },
          ],
          isometric: {
            tiers: [{ id: 't1', label: 'Control', center: [0, 0, 20], w: 80, d: 50 }],
            hubs: [{ id: 'hub-1', label: 'Router', at: [0, 0, 20] }],
            conduits: [{ id: 'bus-1', points: [[0, 0, 20], [20, 0, 20]], active: true }],
          },
        },
      },
    ],
  };

  it('validates the embedded zero-CDN WebGL 3D runtime script syntax and inlines it ONLY when 3D slides exist', () => {
    const runtimeJs = buildWebgl3dRuntimeScript();
    expect(runtimeJs.length).toBeGreaterThan(5_000);
    // Strict JS syntax verification in Node
    expect(() => new Function(runtimeJs)).not.toThrow();

    // Non-3D deck has strictly 0 bytes of WebGL runtime overhead
    const non3dDeck: DeckSpec = {
      title: 'Standard 2D Deck',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'tactile-diagram',
      slides: [sampleDiagramDeck.slides[1]!, sampleDiagramDeck.slides[2]!],
    };
    expect(deckUses3dDiagram(non3dDeck)).toBe(false);
    const html2d = renderHtmlDeck(non3dDeck);
    expect(html2d).not.toContain('window.__bsDiagram3d');
    expect(html2d).not.toContain('vz-3d-canvas');
    expect(html2d).toContain('vz-step-pill');
    expect(html2d).toContain('stepForward()');
    expect(html2d).not.toContain('color-mix(in oklab');

    // 3D deck inlines self-contained WebGL runtime + Cutaway/Explode/Reset + static print fallback, zero CDN
    expect(deckUses3dDiagram(sampleDiagramDeck)).toBe(true);
    const html3d = renderHtmlDeck(sampleDiagramDeck);
    expect(html3d).toContain('window.__bsDiagram3d');
    expect(html3d).toContain('vz-3d-canvas');
    expect(html3d).toContain('vz-3d-fallback-svg');
    expect(html3d).toContain('data-action="cutaway"');
    expect(html3d).toContain('data-action="explode"');
    expect(html3d).not.toMatch(/<script[^>]+src=/i);
    expect(html3d).not.toContain('color-mix(in oklab');
  });

  it('exports strictly 1 single static editable overview slide per diagram slide in PPTX (including graceful 3D fallback)', async () => {
    const val = validateDeckSpec(sampleDiagramDeck);
    expect(val.valid).toBe(true);
    expect(val.errors).toEqual([]);

    const buf = await renderPptxDeck(sampleDiagramDeck);
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.length).toBeGreaterThan(20_000);

    const zip = await JSZip.loadAsync(buf);
    const slideFiles = Object.keys(zip.files).filter((k) => /^ppt\/slides\/slide\d+\.xml$/.test(k));
    // Strictly 3 slides — NO Morph step expansion
    expect(slideFiles.length).toBe(3);

    for (let i = 1; i <= 3; i++) {
      const xml = await zip.file(`ppt/slides/slide${i}.xml`)!.async('string');
      expect(xml).toContain('diagram-steps-summary');
      const refs = extractSlideShapeRefs(xml.slice(0, xml.indexOf('</p:cSld>')));
      const ids = refs.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
      const validIds = new Set(ids);
      for (const m of xml.matchAll(/<p:spTgt\s+spid="(\d+)"\s*\/>/g)) {
        expect(validIds.has(Number.parseInt(m[1]!, 10))).toBe(true);
      }
    }

    // Slide 1 (3D) gracefully emitted editable schematic shapes
    const s1 = await zip.file('ppt/slides/slide1.xml')!.async('string');
    expect(s1).toContain('diagram-3d-part-nacelle');
    expect(s1).toContain('diagram-3d-part-fan');
  });

  it('handles edge cases safely: empty diagram slide, missing scene3d, and XSS payloads', async () => {
    const edgeDeck: DeckSpec = {
      title: 'Edge & XSS Diagram Deck',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'tactile-diagram',
      slides: [
        { layout: 'diagram', title: 'Fallback Without Diagram Spec', bullets: ['Step A', 'Step B'] },
        {
          layout: 'diagram',
          title: 'XSS <script>alert(9)</script>',
          diagram: {
            mode: '3d',
            caption: '<img src=x onerror=evil()>',
          },
        },
      ],
    };

    const val = validateDeckSpec(edgeDeck);
    expect(val.valid).toBe(true);
    expect(val.warnings.length).toBeGreaterThanOrEqual(2);

    const html = renderHtmlDeck(edgeDeck);
    expect(html).not.toContain('<script>alert(9)</script>');
    expect(html).not.toContain('<img src=x onerror=evil()>');
    expect(html).not.toContain('window.__bsDiagram3d');

    const pptxBuf = await renderPptxDeck(edgeDeck);
    const zip = await JSZip.loadAsync(pptxBuf);
    expect(zip.file('ppt/slides/slide1.xml')).not.toBeNull();
    expect(zip.file('ppt/slides/slide2.xml')).not.toBeNull();
  });

  it('prevents nested vz-part opacity bugs, duplicate SVG pattern IDs, dark-mode tile low contrast, and WebGL depth-culling regressions', async () => {
    // 1. Tactile flat sibling vz-part + dynamic arc label width + dark-mode ceramic tile contrast
    const darkSvg = renderTactileDiagramSvg(
      {
        strips: [
          {
            id: 'strip-1',
            x: 40,
            y: 44,
            items: [
              { id: 'k-amber', key: 'AMBER', active: true, accent: 'amber' },
              { id: 'k-empty', key: 'EMPTY', occupied: false },
            ],
          },
        ],
        tracks: [
          {
            id: 'track-1',
            x: 40,
            y: 200,
            slots: 2,
            tiles: [{ id: 'tile-1', key: 'T1', sublabel: 'hot', state: 'active', accent: 'orange' }],
          },
        ],
        arcs: [
          { id: 'arc-1', from: 'k-amber', to: 'tile-1', active: true, accent: 'orange', label: 'O(1) Direct Pointer' },
        ],
      },
      'dark',
      'slide-dark',
    );
    // Child stripItem & trackTile must be siblings with data-vz-parent, NOT nested inside container .vz-part
    expect(darkSvg).toContain('data-vz-id="k-amber" data-vz-parent="strip-1"');
    expect(darkSvg).toContain('data-vz-id="tile-1" data-vz-parent="track-1"');
    // Active amber text on light ivory #eceae2 ceramic tile uses dark amber #b45309 (NOT unreadable #eab308)
    expect(darkSvg).toContain('fill="#b45309">AMBER</text>');
    // Long arc label pill stretches wider than 72px
    expect(darkSvg).toMatch(/width="152\.8" height="18" rx="9"/);

    // 2. Two tactile slides in the same HTML deck must have strictly unique SVG pattern IDs
    const multiTactileDeck: DeckSpec = {
      title: 'Multi Tactile Unique IDs',
      language: 'en',
      aspectRatio: '16:9',
      motion: 'tactile-diagram',
      slides: [
        {
          layout: 'diagram',
          title: 'Tactile A',
          diagram: {
            mode: 'tactile',
            theme: 'dark',
            tactile: {
              strips: [{ id: 's1', x: 40, y: 40, items: [{ id: 'k1', key: 'A', active: true, accent: 'amber' }, { id: 'k2', key: 'E', occupied: false }] }],
              nodes: [{ id: 'n1', x: 420, y: 120, value: 'Node', sublabel: 'sub' }],
              pipes: [{ id: 'p1', from: 'k1', to: 'n1', active: true }],
            },
          },
        },
        {
          layout: 'diagram',
          title: 'Tactile B',
          diagram: {
            mode: 'tactile',
            theme: 'dark',
            tactile: {
              nodes: [{ id: 'n2', x: 100, y: 100, value: 'Second' }],
            },
          },
        },
      ],
    };
    const multiHtml = renderHtmlDeck(multiTactileDeck);
    const patIds = Array.from(multiHtml.matchAll(/<pattern id="([^"]+)"/g), (m) => m[1]!);
    expect(patIds.length).toBe(2);
    expect(new Set(patIds).size).toBe(2);

    // 3. WebGL 3D runtime enforces two-pass depthMask for translucent parts & part-local cutaway
    const runtimeJs = buildWebgl3dRuntimeScript();
    expect(() => new Function(runtimeJs)).not.toThrow();
    expect(runtimeJs).toContain('gl.depthMask(false)');
    expect(runtimeJs).toContain('vLocal.y > 0.02 && vLocal.z > 0.02');

    // 4. PPTX dark tactile: connectors emitted before strip/node shapes, unoccupied well readable, active amber high-contrast
    const pptxBuf = await renderPptxDeck(multiTactileDeck);
    const zip = await JSZip.loadAsync(pptxBuf);
    const s1Xml = await zip.file('ppt/slides/slide1.xml')!.async('string');
    expect(s1Xml.indexOf('diagram-link-p1')).toBeGreaterThan(-1);
    expect(s1Xml.indexOf('diagram-link-p1')).toBeLessThan(s1Xml.indexOf('diagram-node-n1'));
    // High-contrast #B45309 on ivory ceramic tile, and light-muted #A3A7B2 on dark unoccupied well (never invisible #1B1B19 on #1C2029)
    expect(s1Xml).toContain('B45309');
    expect(s1Xml).toContain('A3A7B2');
  });
});
