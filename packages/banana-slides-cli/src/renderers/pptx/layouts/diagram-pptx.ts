import { hexNoHash } from '../../../core/color.js';
import {
  STUDIO_BACKDROPS,
  TACTILE_THEMES,
  resolveAccentHex,
  resolveDiagramMode,
  resolveDiagramThemeMode,
} from '../../diagrams/index.js';
import { addPptxHeader } from './narrative.js';
import type { PptxSlideContext } from './registry.js';

interface Box2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

function boxCenter(b: Box2D): { x: number; y: number } {
  return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
}

/**
 * Computes edge-to-edge port coordinates (so PPTX lines & arrowheads stop cleanly
 * outside tile/node borders instead of cutting through centers, fixes L2!).
 */
function pickEdgePorts(a: Box2D, b: Box2D): { from: { x: number; y: number }; to: { x: number; y: number } } {
  const ca = boxCenter(a);
  const cb = boxCenter(b);
  const dx = cb.x - ca.x;
  const dy = cb.y - ca.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { from: { x: a.x + a.w, y: ca.y }, to: { x: b.x, y: cb.y } }
      : { from: { x: a.x, y: ca.y }, to: { x: b.x + b.w, y: cb.y } };
  }
  return dy >= 0
    ? { from: { x: ca.x, y: a.y + a.h }, to: { x: cb.x, y: b.y } }
    : { from: { x: ca.x, y: a.y }, to: { x: cb.x, y: b.y + b.h } };
}

export function renderPptxDiagram(ctx: PptxSlideContext): void {
  const { pptx, slide, spec, theme, headingFont, bodyFont, slideW, slideH, contentW, language } = ctx;
  const topY = addPptxHeader(ctx);
  const diag = spec.diagram;
  const mode = resolveDiagramMode(spec);
  const themeMode = resolveDiagramThemeMode(diag, theme.background);
  const pal = TACTILE_THEMES[themeMode];
  const stageFill = hexNoHash(STUDIO_BACKDROPS[themeMode]);
  const tileFill = hexNoHash(pal.tileFill);
  const tileStroke = hexNoHash(pal.tileStroke);
  const tileInk = hexNoHash(pal.tileInk);
  const tileSubInk = hexNoHash(pal.tileSubInk);
  const wellInk = hexNoHash(themeMode === 'dark' ? '#a3a7b2' : pal.wellNumeral);
  const stageInk = hexNoHash(pal.ink);
  const mutedInk = hexNoHash(pal.inkSecondary);
  const steps = diag?.steps ?? [];

  const stepStripH = steps.length > 0 ? 0.68 : diag?.caption ? 0.38 : 0;
  const stageX = 0.65;
  const stageY = topY;
  const stageW = contentW;
  const stageH = Math.max(2.2, slideH - topY - 0.68 - stepStripH);

  slide.addShape(pptx.ShapeType.roundRect, {
    objectName: 'bg-diagram-stage',
    x: stageX,
    y: stageY,
    w: stageW,
    h: stageH,
    fill: { color: stageFill },
    line: { color: hexNoHash(pal.plateStroke), width: 1 },
    rectRadius: 0.08,
  });

  if (mode === 'tactile' && diag?.tactile) {
    const tac = diag.tactile;
    const srcW = tac.width ?? 960;
    const srcH = tac.height ?? 460;
    const sx = (px: number) => stageX + 0.2 + (px / srcW) * (stageW - 0.4);
    const sy = (py: number) => stageY + 0.18 + (py / srcH) * (stageH - 0.36);
    const sw = (pw: number) => Math.max(0.35, (pw / srcW) * (stageW - 0.4));
    const sh = (ph: number) => Math.max(0.28, (ph / srcH) * (stageH - 0.36));

    const anchorBoxes = new Map<string, Box2D>();

    for (const strip of tac.strips ?? []) {
      const itemW = strip.itemW ?? 68;
      const itemH = strip.itemH ?? 52;
      const gap = strip.gap ?? 10;
      const pad = 12;
      const totalW = strip.items.length * itemW + Math.max(0, strip.items.length - 1) * gap + pad * 2;
      const totalH = itemH + pad * 2;
      anchorBoxes.set(strip.id, { x: sx(strip.x), y: sy(strip.y), w: sw(totalW), h: sh(totalH) });
      strip.items.forEach((item, idx) => {
        const box = {
          x: sx(strip.x + pad + idx * (itemW + gap)),
          y: sy(strip.y + pad),
          w: sw(itemW),
          h: sh(itemH),
        };
        anchorBoxes.set(item.id, box);
        anchorBoxes.set(`${strip.id}:${item.id}`, box);
      });
    }
    for (const track of tac.tracks ?? []) {
      const slotW = track.slotW ?? 112;
      const slotH = track.slotH ?? 74;
      const gap = track.gap ?? 14;
      const pad = 14;
      const totalW = track.slots * slotW + Math.max(0, track.slots - 1) * gap + pad * 2;
      const totalH = slotH + pad * 2;
      anchorBoxes.set(track.id, { x: sx(track.x), y: sy(track.y), w: sw(totalW), h: sh(totalH) });
      for (let i = 0; i < track.slots; i++) {
        const box = {
          x: sx(track.x + pad + i * (slotW + gap)),
          y: sy(track.y + pad),
          w: sw(slotW),
          h: sh(slotH),
        };
        anchorBoxes.set(`${track.id}:slot-${i}`, box);
        const tile = track.tiles[i];
        if (tile) anchorBoxes.set(tile.id, box);
      }
    }
    for (const node of tac.nodes ?? []) {
      const isCircle = node.shape === 'circle';
      const rx = isCircle ? sx(node.x - (node.r ?? 38)) : sx(node.x);
      const ry = isCircle ? sy(node.y - (node.r ?? 38)) : sy(node.y);
      const rw = isCircle ? sw((node.r ?? 38) * 2) : sw(node.w ?? 156);
      const rh = isCircle ? sh((node.r ?? 38) * 2) : sh(node.h ?? 72);
      anchorBoxes.set(node.id, { x: rx, y: ry, w: rw, h: rh });
    }

    const connectors = [
      ...(tac.pipes ?? []).map((p) => ({ id: p.id, from: p.from, to: p.to, active: p.active, accent: p.accent, label: p.label })),
      ...(tac.arcs ?? []).map((a) => ({ id: a.id, from: a.from, to: a.to, active: a.active, accent: a.accent, label: a.label })),
    ];

    const pendingLabels: Array<{ text: string; x: number; y: number; color: string; border: string }> = [];

    for (const conn of connectors) {
      const fromBox =
        typeof conn.from === 'string'
          ? anchorBoxes.get(conn.from)
          : { x: sx(conn.from.x), y: sy(conn.from.y), w: 0.02, h: 0.02 };
      const toBox =
        typeof conn.to === 'string'
          ? anchorBoxes.get(conn.to)
          : { x: sx(conn.to.x), y: sy(conn.to.y), w: 0.02, h: 0.02 };
      if (!fromBox || !toBox) continue;

      const { from: fromPt, to: toPt } = pickEdgePorts(fromBox, toBox);
      const minX = Math.min(fromPt.x, toPt.x);
      const minY = Math.min(fromPt.y, toPt.y);
      const wLine = Math.max(0.03, Math.abs(toPt.x - fromPt.x));
      const hLine = Math.max(0.03, Math.abs(toPt.y - fromPt.y));
      const col = conn.active ? hexNoHash(resolveAccentHex(conn.accent ?? 'cobalt', themeMode)) : mutedInk;

      slide.addShape(pptx.ShapeType.line, {
        objectName: `diagram-link-${conn.id}`,
        x: minX,
        y: minY,
        w: wLine,
        h: hLine,
        flipH: toPt.x < fromPt.x,
        flipV: toPt.y < fromPt.y,
        line: { color: col, width: conn.active ? 1.8 : 1, endArrowType: 'triangle' },
      });

      if (conn.label) {
        pendingLabels.push({
          text: conn.label,
          x: (fromPt.x + toPt.x) / 2,
          y: (fromPt.y + toPt.y) / 2,
          color: col,
          border: conn.active ? col : hexNoHash(pal.plateStroke),
        });
      }
    }

    for (const strip of tac.strips ?? []) {
      const itemW = strip.itemW ?? 68;
      const itemH = strip.itemH ?? 52;
      const gap = strip.gap ?? 10;
      const pad = 12;
      const totalW = strip.items.length * itemW + Math.max(0, strip.items.length - 1) * gap + pad * 2;
      const totalH = itemH + pad * 2;
      const rx = sx(strip.x);
      const ry = sy(strip.y);
      const rw = sw(totalW);
      const rh = sh(totalH);

      if (strip.eyebrow) {
        slide.addText(strip.eyebrow.toUpperCase(), {
          objectName: `diagram-strip-lbl-${strip.id}`,
          x: rx,
          y: Math.max(stageY + 0.04, ry - 0.22),
          w: rw,
          h: 0.2,
          fontFace: bodyFont,
          fontSize: 8.5,
          bold: true,
          color: mutedInk,
        });
      }
      slide.addShape(pptx.ShapeType.roundRect, {
        objectName: `diagram-strip-${strip.id}`,
        x: rx,
        y: ry,
        w: rw,
        h: rh,
        fill: { color: hexNoHash(pal.plateFill) },
        line: { color: hexNoHash(pal.plateStroke), width: 1 },
        rectRadius: 0.08,
      });
      strip.items.forEach((item, idx) => {
        const ix = sx(strip.x + pad + idx * (itemW + gap));
        const iy = sy(strip.y + pad);
        const iw = sw(itemW);
        const ih = sh(itemH);
        const isOccupied = item.occupied !== false;
        const borderCol = item.active ? hexNoHash(resolveAccentHex(item.accent, themeMode)) : tileStroke;
        const keyTextCol = item.active
          ? hexNoHash(resolveAccentHex(item.accent, isOccupied ? 'light' : themeMode))
          : isOccupied
            ? tileInk
            : wellInk;
        slide.addText(item.key, {
          objectName: `diagram-key-${item.id}`,
          x: ix,
          y: iy,
          w: iw,
          h: ih,
          align: 'center',
          valign: 'middle',
          fontFace: 'Consolas',
          fontSize: 10.5,
          bold: true,
          color: keyTextCol,
          fill: { color: isOccupied ? tileFill : hexNoHash(pal.wellFill) },
          line: { color: borderCol, width: item.active ? 1.8 : 0.9 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.08,
        });
      });
    }

    for (const track of tac.tracks ?? []) {
      const slotW = track.slotW ?? 112;
      const slotH = track.slotH ?? 74;
      const gap = track.gap ?? 14;
      const pad = 14;
      const totalW = track.slots * slotW + Math.max(0, track.slots - 1) * gap + pad * 2;
      const totalH = slotH + pad * 2;
      const rx = sx(track.x);
      const ry = sy(track.y);
      const rw = sw(totalW);
      const rh = sh(totalH);

      if (track.eyebrow) {
        slide.addText(track.eyebrow.toUpperCase(), {
          objectName: `diagram-track-lbl-${track.id}`,
          x: rx,
          y: Math.max(stageY + 0.04, ry - 0.22),
          w: rw,
          h: 0.2,
          fontFace: bodyFont,
          fontSize: 8.5,
          bold: true,
          color: mutedInk,
        });
      }
      slide.addShape(pptx.ShapeType.roundRect, {
        objectName: `diagram-track-${track.id}`,
        x: rx,
        y: ry,
        w: rw,
        h: rh,
        fill: { color: hexNoHash(pal.plateFill) },
        line: { color: hexNoHash(pal.plateStroke), width: 1 },
        rectRadius: 0.08,
      });
      for (let i = 0; i < track.slots; i++) {
        const ix = sx(track.x + pad + i * (slotW + gap));
        const iy = sy(track.y + pad);
        const iw = sw(slotW);
        const ih = sh(slotH);
        const tile = track.tiles[i];
        if (tile) {
          const isLit = tile.state === 'active' || tile.state === 'promoted' || tile.state === 'evicting';
          const borderCol = isLit
            ? hexNoHash(resolveAccentHex(tile.accent ?? (tile.state === 'evicting' ? 'crimson' : 'orange'), themeMode))
            : tileStroke;
          slide.addText(
            [
              { text: tile.key, options: { fontSize: 11, bold: true, color: tileInk, fontFace: 'Consolas', breakLine: Boolean(tile.sublabel) } },
              ...(tile.sublabel ? [{ text: tile.sublabel, options: { fontSize: 8.5, color: tileSubInk, fontFace: bodyFont } }] : []),
            ],
            {
              objectName: `diagram-tile-${tile.id}`,
              x: ix,
              y: iy,
              w: iw,
              h: ih,
              align: 'center',
              valign: 'middle',
              fill: { color: tileFill },
              line: { color: borderCol, width: isLit ? 1.8 : 0.9 },
              shape: pptx.ShapeType.roundRect,
              rectRadius: 0.08,
            },
          );
        } else {
          slide.addShape(pptx.ShapeType.roundRect, {
            objectName: `diagram-slot-${track.id}-${i}`,
            x: ix,
            y: iy,
            w: iw,
            h: ih,
            fill: { color: hexNoHash(pal.wellFill) },
            line: { color: hexNoHash(pal.wellStroke), width: 0.75 },
            rectRadius: 0.08,
          });
        }
      }
      if (track.leftTick || track.rightTick) {
        slide.addText([track.leftTick, track.rightTick].filter(Boolean).join('   <--->   '), {
          objectName: `diagram-track-ticks-${track.id}`,
          x: rx,
          y: Math.min(stageY + stageH - 0.24, ry + rh + 0.04),
          w: rw,
          h: 0.2,
          fontFace: 'Consolas',
          fontSize: 8.5,
          color: mutedInk,
        });
      }
    }

    for (const node of tac.nodes ?? []) {
      const isCircle = node.shape === 'circle';
      const rx = isCircle ? sx(node.x - (node.r ?? 38)) : sx(node.x);
      const ry = isCircle ? sy(node.y - (node.r ?? 38)) : sy(node.y);
      const rw = isCircle ? sw((node.r ?? 38) * 2) : sw(node.w ?? 156);
      const rh = isCircle ? sh((node.r ?? 38) * 2) : sh(node.h ?? 72);
      const isLit = node.state === 'active';
      const borderCol = isLit ? hexNoHash(resolveAccentHex(node.accent, themeMode)) : tileStroke;

      slide.addText(
        [
          { text: node.value, options: { fontSize: 11.5, bold: true, color: tileInk, fontFace: headingFont, breakLine: Boolean(node.sublabel) } },
          ...(node.sublabel ? [{ text: node.sublabel, options: { fontSize: 8.5, color: tileSubInk, fontFace: 'Consolas' } }] : []),
        ],
        {
          objectName: `diagram-node-${node.id}`,
          x: rx,
          y: ry,
          w: rw,
          h: rh,
          align: 'center',
          valign: 'middle',
          fill: { color: tileFill },
          line: { color: borderCol, width: isLit ? 1.8 : 1 },
          shape: isCircle ? pptx.ShapeType.ellipse : pptx.ShapeType.roundRect,
          rectRadius: isCircle ? undefined : 0.1,
        },
      );
    }

    // Draw pipe/arc labels LAST (top-most layer, matching SVG label pill elevation)
    pendingLabels.forEach((lbl, idx) => {
      const lw = Math.max(0.7, Math.min(1.8, lbl.text.length * 0.085 + 0.25));
      const lx = Math.max(stageX + 0.1, Math.min(stageX + stageW - lw - 0.1, lbl.x - lw / 2));
      const ly = Math.max(stageY + 0.08, Math.min(stageY + stageH - 0.3, lbl.y - 0.12));
      slide.addText(lbl.text, {
        objectName: `diagram-link-lbl-${idx}`,
        x: lx,
        y: ly,
        w: lw,
        h: 0.24,
        align: 'center',
        valign: 'middle',
        fontFace: 'Consolas',
        fontSize: 8.5,
        bold: true,
        color: lbl.color,
        fill: { color: stageFill },
        line: { color: lbl.border, width: 0.8 },
        shape: pptx.ShapeType.roundRect,
        rectRadius: 0.12,
      });
    });
  } else if (mode === 'isometric' && diag?.isometric) {
    const iso = diag.isometric;
    const rawEntities: Array<{ id: string; kind: string; title: string; detail: string; accent: string }> = [
      ...(iso.tiers ?? []).map((t) => ({ id: t.id, kind: 'TIER', title: t.label ?? t.id, detail: `${t.w}x${t.d} plane`, accent: 'cobalt' })),
      ...(iso.hubs ?? []).map((h) => ({ id: h.id, kind: 'HUB', title: h.label ?? h.id, detail: 'Orchestrator chassis', accent: 'orange' })),
      ...(iso.blades ?? []).map((b) => ({ id: b.id, kind: 'BLADE', title: b.label ?? b.id, detail: 'Compute worker', accent: b.beaconMaterial ?? 'cobalt' })),
      ...(iso.wafers ?? []).map((w) => ({ id: w.id, kind: 'WAFER', title: w.label ?? w.id, detail: `${w.count}/${w.capCount} capacity`, accent: w.count > w.capCount ? 'crimson' : 'cobalt' })),
      ...(iso.valves ?? []).map((v) => ({ id: v.id, kind: 'VALVE', title: v.label ?? v.id, detail: 'Tool / API gate', accent: 'amber' })),
      ...(iso.vaults ?? []).map((v) => ({ id: v.id, kind: 'VAULT', title: v.label ?? v.id, detail: 'Shared artifact store', accent: 'forest' })),
    ];
    if (iso.inspector?.budget) {
      rawEntities.push({
        id: 'budget-inspector',
        kind: 'BUDGET',
        title: iso.inspector.title,
        detail: iso.inspector.budget.rows.slice(0, 3).map((r) => `${r.label}: ${r.value}`).join(' · '),
        accent: 'amber',
      });
    }
    const entities = (
      rawEntities.length > 0
        ? rawEntities
        : (iso.conduits ?? []).map((c) => ({
            id: c.id,
            kind: 'CONDUIT',
            title: c.id,
            detail: `${c.points.length}-point architectural bus`,
            accent: c.tone ?? 'cobalt',
          }))
    ).slice(0, 9);

    const cols = entities.length <= 2 ? Math.max(1, entities.length) : entities.length <= 4 ? 2 : 3;
    const rows = Math.ceil(entities.length / cols) || 1;
    const padX = 0.28;
    const padY = 0.24;
    const gapX = 0.22;
    const gapY = 0.2;
    const cardW = (stageW - padX * 2 - gapX * (cols - 1)) / cols;
    const cardH = Math.min(1.55, (stageH - padY * 2 - gapY * (rows - 1)) / rows);

    entities.forEach((ent, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const ex = stageX + padX + col * (cardW + gapX);
      const ey = stageY + padY + row * (cardH + gapY);
      const borderHex = hexNoHash(resolveAccentHex(ent.accent, themeMode));
      const labelAccentHex = hexNoHash(resolveAccentHex(ent.accent, 'light'));
      slide.addText(
        [
          { text: `${ent.kind}\n`, options: { fontSize: 8.5, bold: true, color: labelAccentHex, fontFace: 'Consolas' } },
          { text: `${ent.title}\n`, options: { fontSize: 13, bold: true, color: tileInk, fontFace: headingFont } },
          { text: ent.detail, options: { fontSize: 10.5, color: tileSubInk, fontFace: bodyFont } },
        ],
        {
          objectName: `diagram-iso-${ent.id}`,
          x: ex,
          y: ey,
          w: cardW,
          h: cardH,
          valign: 'middle',
          margin: 10,
          fill: { color: tileFill },
          line: { color: borderHex, width: 1.4 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.1,
        },
      );
    });
  } else {
    const parts3d = diag?.scene3d?.parts ?? [];
    const badgeLabel =
      mode === '3d'
        ? language === 'vi'
          ? 'SƠ ĐỒ MÔ HÌNH 3D CAD (XEM TƯƠNG TÁC TRONG BẢN HTML5)'
          : '3D CAD SCHEMATIC OVERVIEW (INTERACTIVE ORBIT IN HTML5)'
        : language === 'vi'
          ? 'TỔNG QUAN SƠ ĐỒ HỆ THỐNG'
          : 'SYSTEM DIAGRAM OVERVIEW';

    slide.addText(badgeLabel, {
      objectName: 'diagram-3d-badge',
      x: stageX + 0.24,
      y: stageY + 0.14,
      w: stageW - 0.48,
      h: 0.28,
      fontFace: 'Consolas',
      fontSize: 9.5,
      bold: true,
      color: hexNoHash(resolveAccentHex('orange', themeMode)),
    });

    const visibleParts = parts3d.slice(0, 8);
    if (visibleParts.length > 0) {
      const cols = visibleParts.length <= 2 ? visibleParts.length : visibleParts.length <= 4 ? 2 : 4;
      const rows = Math.ceil(visibleParts.length / cols);
      const padX = 0.24;
      const startY = stageY + 0.48;
      const availH = Math.max(1.2, stageH - 0.66);
      const gapX = 0.2;
      const gapY = 0.18;
      const cardW = (stageW - padX * 2 - gapX * (cols - 1)) / cols;
      const cardH = Math.min(1.65, (availH - gapY * (rows - 1)) / rows);

      visibleParts.forEach((p, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const px = stageX + padX + col * (cardW + gapX);
        const py = startY + row * (cardH + gapY);
        const borderHex = p.accent ? hexNoHash(resolveAccentHex(p.accent, themeMode)) : tileStroke;
        const kindHex = p.accent ? hexNoHash(resolveAccentHex(p.accent, 'light')) : tileSubInk;

        slide.addText(
          [
            { text: `${p.type.toUpperCase()}\n`, options: { fontSize: 8.5, bold: true, color: kindHex, fontFace: 'Consolas' } },
            { text: `${p.label ?? p.id}\n`, options: { fontSize: 12.5, bold: true, color: tileInk, fontFace: headingFont } },
            { text: p.cutawayCapable ? 'Cutaway shell' : p.tone ?? 'clayLight', options: { fontSize: 9.5, color: tileSubInk, fontFace: bodyFont } },
          ],
          {
            objectName: `diagram-3d-part-${p.id}`,
            x: px,
            y: py,
            w: cardW,
            h: cardH,
            valign: 'middle',
            margin: 9,
            fill: { color: tileFill },
            line: { color: borderHex, width: p.accent ? 1.8 : 1 },
            shape: pptx.ShapeType.roundRect,
            rectRadius: 0.1,
          },
        );
      });
    } else {
      const fallbackItems = (spec.bullets ?? [spec.title]).slice(0, 4);
      const cardW = (stageW - 0.6 - 0.2 * Math.max(0, fallbackItems.length - 1)) / Math.max(1, fallbackItems.length);
      fallbackItems.forEach((txt, i) => {
        slide.addText(txt, {
          objectName: `diagram-fallback-${i}`,
          x: stageX + 0.3 + i * (cardW + 0.2),
          y: stageY + stageH * 0.32,
          w: cardW,
          h: 1.1,
          align: 'center',
          valign: 'middle',
          fontFace: headingFont,
          fontSize: 13,
          bold: true,
          color: tileInk,
          fill: { color: tileFill },
          line: { color: hexNoHash(theme.primary), width: 1.2 },
          shape: pptx.ShapeType.roundRect,
          rectRadius: 0.1,
        });
      });
    }
  }

  // Strip redundant leading numbering from step labels ("1. Fan Intake" -> no "1. 1. Fan Intake", matches up to 7 steps)
  if (steps.length > 0) {
    const cleanStepLabel = (raw: string) => raw.replace(/^\d+\.\s*/, '');
    const slice = steps.slice(0, 7);
    const detailed = slice
      .map((st, idx) => `${idx + 1}. ${cleanStepLabel(st.label)}${st.caption ? ` — ${st.caption}` : ''}`)
      .join('  |  ');
    const compact = slice
      .map((st, idx) => `${idx + 1}. ${cleanStepLabel(st.label)}`)
      .join('  |  ');
    const rawSummary = detailed.length <= 165 ? detailed : compact;
    const summaryText = rawSummary.length > 205 ? `${rawSummary.slice(0, 202)}...` : rawSummary;
    slide.addText(summaryText, {
      objectName: 'diagram-steps-summary',
      x: stageX,
      y: stageY + stageH + 0.08,
      w: stageW,
      h: 0.56,
      valign: 'middle',
      margin: 8,
      fontFace: bodyFont,
      fontSize: summaryText.length <= 130 ? 10.5 : 9.2,
      color: stageInk,
      fill: { color: hexNoHash(pal.plateFill) },
      line: { color: hexNoHash(pal.plateStroke), width: 0.8 },
      shape: pptx.ShapeType.roundRect,
      rectRadius: 0.08,
    });
  } else if (diag?.caption) {
    slide.addText(diag.caption, {
      objectName: 'diagram-caption',
      x: stageX,
      y: stageY + stageH + 0.06,
      w: stageW,
      h: 0.32,
      fontFace: bodyFont,
      fontSize: 11,
      italic: true,
      color: hexNoHash(theme.muted),
    });
  }
}
