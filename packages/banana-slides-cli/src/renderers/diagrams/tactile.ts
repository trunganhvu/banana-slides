import type { DiagramEndpointSchema, TactileDiagramSpec } from '../../types/deck.js';
import type { z } from 'zod';
import { escapeHtml } from '../html/chart-svg.js';
import {
  resolveAccentHex,
  TACTILE_THEMES,
  type StudioThemeMode,
} from './color-lock.js';

/**
 * Engine C — Braun/Rams 2D Tactile Conceptual Diagram Renderer
 *
 * Ports Visualize v4's deterministic A* obstacle-avoiding orthogonal connector router,
 * S-curve cubic Bezier threads, parallel opposing FlowPipe geometry, and 5 locked
 * hardware-instrument primitives (`strip`, `track`, `stageNode`, `flowPipe`, `arcLink`).
 * Pure Node/TypeScript — produces flat, self-contained inline `<svg>` with zero CDN
 * dependencies and zero `color-mix(in oklab)` CSS dependencies.
 */

export interface Point2D {
  x: number;
  y: number;
}

export interface Rect2D {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PortSide = 'auto' | 'left' | 'right' | 'top' | 'bottom';
export type ResolvedPortSide = 'left' | 'right' | 'top' | 'bottom';

export interface RouteOrthogonalOptions {
  fromSide?: PortSide;
  toSide?: PortSide;
  radius?: number;
  padding?: number;
  stub?: number;
  bendOffset?: number;
}

export interface RoutedOrthogonalPath {
  points: Point2D[];
  path: string;
  length: number;
  midpoint: Point2D;
  fromSide: ResolvedPortSide;
  toSide: ResolvedPortSide;
  endAngle: number;
  arrowPath: string;
}

export interface CubicBezierCurve {
  p0: Point2D;
  p1: Point2D;
  p2: Point2D;
  p3: Point2D;
  d: string;
  midpoint: Point2D;
}

export interface FlowPipeGeometry {
  start: Point2D;
  p1: Point2D;
  p2: Point2D;
  end: Point2D;
  d: string;
  midpoint: Point2D;
  normal: Point2D;
  labelPos: Point2D;
  endAngle: number;
  arrowPath: string;
}

function toRect(input: Rect2D | Point2D): Rect2D {
  if ('w' in input && 'h' in input) {
    return { x: input.x, y: input.y, w: Math.max(0, input.w), h: Math.max(0, input.h) };
  }
  return { x: input.x, y: input.y, w: 0, h: 0 };
}

function rectCenter(r: Rect2D): Point2D {
  return { x: r.x + r.w * 0.5, y: r.y + r.h * 0.5 };
}

function inflateRect(r: Rect2D, pad: number): Rect2D {
  return { x: r.x - pad, y: r.y - pad, w: r.w + pad * 2, h: r.h + pad * 2 };
}

function rectsNearlyEqual(a: Rect2D, b: Rect2D): boolean {
  return (
    Math.abs(a.x - b.x) < 1 &&
    Math.abs(a.y - b.y) < 1 &&
    Math.abs(a.w - b.w) < 1 &&
    Math.abs(a.h - b.h) < 1
  );
}

function pointInsideRect(p: Point2D, r: Rect2D, eps = 1e-4): boolean {
  return p.x > r.x + eps && p.x < r.x + r.w - eps && p.y > r.y + eps && p.y < r.y + r.h - eps;
}

function rectContainsRect(outer: Rect2D, inner: Rect2D, eps = 1e-3): boolean {
  if (outer.w <= 0 || outer.h <= 0 || inner.w <= 0 || inner.h <= 0) return false;
  return (
    inner.x >= outer.x - eps &&
    inner.y >= outer.y - eps &&
    inner.x + inner.w <= outer.x + outer.w + eps &&
    inner.y + inner.h <= outer.y + outer.h + eps
  );
}

export function segmentIntersectsRect(a: Point2D, b: Point2D, r: Rect2D): boolean {
  const eps = 1e-3;
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);

  if (maxX <= r.x + eps || minX >= r.x + r.w - eps) return false;
  if (maxY <= r.y + eps || minY >= r.y + r.h - eps) return false;

  if (Math.abs(a.y - b.y) <= eps) {
    return a.y > r.y + eps && a.y < r.y + r.h - eps && maxX > r.x + eps && minX < r.x + r.w - eps;
  }
  if (Math.abs(a.x - b.x) <= eps) {
    return a.x > r.x + eps && a.x < r.x + r.w - eps && maxY > r.y + eps && minY < r.y + r.h - eps;
  }

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  const checks: [number, number][] = [
    [-dx, a.x - (r.x + eps)],
    [dx, r.x + r.w - eps - a.x],
    [-dy, a.y - (r.y + eps)],
    [dy, r.y + r.h - eps - a.y],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

function resolvePortSide(
  from: Rect2D,
  to: Rect2D,
  side: PortSide | undefined,
  isTarget: boolean,
): ResolvedPortSide {
  if (side && side !== 'auto') return side;
  const fc = rectCenter(from);
  const tc = rectCenter(to);
  const dx = tc.x - fc.x;
  const dy = tc.y - fc.y;

  if (Math.abs(dx) >= Math.abs(dy)) {
    if (!isTarget) return dx >= 0 ? 'right' : 'left';
    return dx >= 0 ? 'left' : 'right';
  }
  if (!isTarget) return dy >= 0 ? 'bottom' : 'top';
  return dy >= 0 ? 'top' : 'bottom';
}

function candidatePortSides(
  from: Rect2D,
  to: Rect2D,
  side: PortSide | undefined,
  isTarget: boolean,
): ResolvedPortSide[] {
  if (side && side !== 'auto') return [side];

  const primary = resolvePortSide(from, to, 'auto', isTarget);
  const fc = rectCenter(from);
  const tc = rectCenter(to);
  const dx = isTarget ? fc.x - tc.x : tc.x - fc.x;
  const dy = isTarget ? fc.y - tc.y : tc.y - fc.y;

  const secondaryOrder: ResolvedPortSide[] =
    primary === 'left' || primary === 'right'
      ? [
          dy >= 0 ? 'bottom' : 'top',
          dy >= 0 ? 'top' : 'bottom',
          primary === 'right' ? 'left' : 'right',
        ]
      : [
          dx >= 0 ? 'right' : 'left',
          dx >= 0 ? 'left' : 'right',
          primary === 'bottom' ? 'top' : 'bottom',
        ];

  return [primary, ...secondaryOrder];
}

function isStubObstructed(anchor: Point2D, stubEnd: Point2D, rects: Rect2D[]): boolean {
  for (const r of rects) {
    if (
      pointInsideRect(anchor, r) ||
      pointInsideRect(stubEnd, r) ||
      segmentIntersectsRect(anchor, stubEnd, r)
    ) {
      return true;
    }
  }
  return false;
}

function hasValidPortDirections(pts: Point2D[], nStart: Point2D, nEnd: Point2D): boolean {
  if (pts.length < 2) return false;
  const sdx = pts[1]!.x - pts[0]!.x;
  const sdy = pts[1]!.y - pts[0]!.y;
  const startAlong = sdx * nStart.x + sdy * nStart.y;
  const startPerp = Math.abs(sdx * nStart.y - sdy * nStart.x);
  if (startAlong <= 1e-3 || startPerp > 0.5) return false;

  const last = pts[pts.length - 1]!;
  const prev = pts[pts.length - 2]!;
  const edx = last.x - prev.x;
  const edy = last.y - prev.y;
  const endAlong = edx * -nEnd.x + edy * -nEnd.y;
  const endPerp = Math.abs(edx * nEnd.y - edy * nEnd.x);
  if (endAlong <= 1e-3 || endPerp > 0.5) return false;

  return true;
}

function portAnchor(rect: Rect2D, side: ResolvedPortSide): Point2D {
  switch (side) {
    case 'left':
      return { x: rect.x, y: rect.y + rect.h * 0.5 };
    case 'right':
      return { x: rect.x + rect.w, y: rect.y + rect.h * 0.5 };
    case 'top':
      return { x: rect.x + rect.w * 0.5, y: rect.y };
    case 'bottom':
      return { x: rect.x + rect.w * 0.5, y: rect.y + rect.h };
  }
}

function sideNormal(side: ResolvedPortSide): Point2D {
  switch (side) {
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
    case 'top':
      return { x: 0, y: -1 };
    case 'bottom':
      return { x: 0, y: 1 };
  }
}

function simplifyOrthogonalPoints(raw: Point2D[]): Point2D[] {
  const dedup: Point2D[] = [];
  for (const pt of raw) {
    const prev = dedup[dedup.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 1e-3) {
      dedup.push({ x: pt.x, y: pt.y });
    }
  }
  if (dedup.length <= 2) return dedup;

  const out: Point2D[] = [dedup[0]!];
  for (let i = 1; i < dedup.length - 1; i++) {
    const a = out[out.length - 1]!;
    const b = dedup[i]!;
    const c = dedup[i + 1]!;
    const sameX = Math.abs(a.x - b.x) < 1e-3 && Math.abs(b.x - c.x) < 1e-3;
    const sameY = Math.abs(a.y - b.y) < 1e-3 && Math.abs(b.y - c.y) < 1e-3;
    if (!sameX && !sameY) {
      out.push(b);
    }
  }
  out.push(dedup[dedup.length - 1]!);
  return out;
}

function pathHitsAnyRect(pts: Point2D[], rects: Rect2D[]): boolean {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    for (const r of rects) {
      if (segmentIntersectsRect(a, b, r)) return true;
    }
  }
  return false;
}

function polylineLength(pts: Point2D[]): number {
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    total += Math.hypot(pts[i + 1]!.x - pts[i]!.x, pts[i + 1]!.y - pts[i]!.y);
  }
  return total;
}

function countBends(pts: Point2D[]): number {
  return Math.max(0, pts.length - 2);
}

export function buildRoundedOrthogonalPath(points: Point2D[], radius = 10): string {
  if (points.length === 0) return '';
  const p0 = points[0]!;
  if (points.length === 1) return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)}`;

  const rMax = Math.max(0, radius);
  const parts: string[] = [`M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)}`];

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const next = points[i + 1]!;
    const dx1 = curr.x - prev.x;
    const dy1 = curr.y - prev.y;
    const len1 = Math.hypot(dx1, dy1);
    const dx2 = next.x - curr.x;
    const dy2 = next.y - curr.y;
    const len2 = Math.hypot(dx2, dy2);

    if (len1 < 1e-4 || len2 < 1e-4 || rMax <= 0.1) {
      parts.push(`L ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`);
      continue;
    }

    const r = Math.min(rMax, len1 * 0.45, len2 * 0.45);
    const inX = curr.x - (dx1 / len1) * r;
    const inY = curr.y - (dy1 / len1) * r;
    const outX = curr.x + (dx2 / len2) * r;
    const outY = curr.y + (dy2 / len2) * r;

    parts.push(`L ${inX.toFixed(2)} ${inY.toFixed(2)}`);
    parts.push(`Q ${curr.x.toFixed(2)} ${curr.y.toFixed(2)} ${outX.toFixed(2)} ${outY.toFixed(2)}`);
  }

  const last = points[points.length - 1]!;
  parts.push(`L ${last.x.toFixed(2)} ${last.y.toFixed(2)}`);
  return parts.join(' ');
}

export function samplePolyline(
  points: Point2D[],
  t: number,
): { x: number; y: number; angle: number } {
  if (points.length === 0) return { x: 0, y: 0, angle: 0 };
  if (points.length === 1) return { x: points[0]!.x, y: points[0]!.y, angle: 0 };

  const clamped = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;
  const lengths: number[] = [];
  let total = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const len = Math.hypot(points[i + 1]!.x - points[i]!.x, points[i + 1]!.y - points[i]!.y);
    lengths.push(len);
    total += len;
  }

  if (total <= 1e-6) return { x: points[0]!.x, y: points[0]!.y, angle: 0 };

  const targetDist = clamped * total;
  let accum = 0;
  for (let i = 0; i < lengths.length; i++) {
    const segLen = lengths[i]!;
    const a = points[i]!;
    const b = points[i + 1]!;
    if (accum + segLen >= targetDist || i === lengths.length - 1) {
      const localT = segLen > 1e-6 ? Math.max(0, Math.min(1, (targetDist - accum) / segLen)) : 0;
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      };
    }
    accum += segLen;
  }
  const last = points[points.length - 1]!;
  const prev = points[points.length - 2]!;
  return { x: last.x, y: last.y, angle: Math.atan2(last.y - prev.y, last.x - prev.x) };
}

export function sampleCubicBezier(
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number,
): { x: number; y: number; angle: number } {
  const u = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;
  const inv = 1 - u;
  const inv2 = inv * inv;
  const inv3 = inv2 * inv;
  const u2 = u * u;
  const u3 = u2 * u;

  const x = inv3 * p0.x + 3 * inv2 * u * p1.x + 3 * inv * u2 * p2.x + u3 * p3.x;
  const y = inv3 * p0.y + 3 * inv2 * u * p1.y + 3 * inv * u2 * p2.y + u3 * p3.y;

  const dx =
    3 * inv2 * (p1.x - p0.x) + 6 * inv * u * (p2.x - p1.x) + 3 * u2 * (p3.x - p2.x);
  const dy =
    3 * inv2 * (p1.y - p0.y) + 6 * inv * u * (p2.y - p1.y) + 3 * u2 * (p3.y - p2.y);

  const angle = Math.abs(dx) < 1e-7 && Math.abs(dy) < 1e-7 ? 0 : Math.atan2(dy, dx);
  return { x, y, angle };
}

export function buildArcBezier(from: Point2D, to: Point2D, curveDip?: number): CubicBezierCurve {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const sign = dy >= 0 ? 1 : -1;
  const handle =
    curveDip != null && Number.isFinite(curveDip) && curveDip > 0
      ? curveDip
      : Math.max(36, Math.min(126, Math.abs(dy) * 0.52 + Math.abs(dx) * 0.08));

  const p0: Point2D = { x: from.x, y: from.y };
  const p1: Point2D = { x: from.x, y: from.y + sign * handle };
  const p2: Point2D = { x: to.x, y: to.y - sign * handle };
  const p3: Point2D = { x: to.x, y: to.y };

  const d = `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} C ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}, ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`;
  const mid = sampleCubicBezier(p0, p1, p2, p3, 0.5);
  return { p0, p1, p2, p3, d, midpoint: { x: mid.x, y: mid.y } };
}

function buildChevron(end: Point2D, angle: number, arrowLen = 7.5, arrowWing = 4.2): string {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const lx = end.x - cos * arrowLen - sin * arrowWing;
  const ly = end.y - sin * arrowLen + cos * arrowWing;
  const rx = end.x - cos * arrowLen + sin * arrowWing;
  const ry = end.y - sin * arrowLen - cos * arrowWing;
  return `M ${lx.toFixed(2)} ${ly.toFixed(2)} L ${end.x.toFixed(2)} ${end.y.toFixed(2)} L ${rx.toFixed(2)} ${ry.toFixed(2)}`;
}

export function computeFlowPipeGeometry(
  from: Point2D,
  to: Point2D,
  laneOffset = 0,
): FlowPipeGeometry {
  const rawDx = to.x - from.x;
  const rawDy = to.y - from.y;
  const dist = Math.hypot(rawDx, rawDy);
  const safeOffset = Number.isFinite(laneOffset) ? laneOffset : 0;

  let cdx = rawDx;
  let cdy = rawDy;
  if (cdx < -1e-6 || (Math.abs(cdx) <= 1e-6 && cdy < 0)) {
    cdx = -cdx;
    cdy = -cdy;
  }
  const normal: Point2D = dist > 1e-6 ? { x: -cdy / dist, y: cdx / dist } : { x: 0, y: 1 };

  const start: Point2D = { x: from.x + normal.x * safeOffset, y: from.y + normal.y * safeOffset };
  const end: Point2D = { x: to.x + normal.x * safeOffset, y: to.y + normal.y * safeOffset };

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  let p1: Point2D;
  let p2: Point2D;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const h = Math.max(28, Math.abs(dx) * 0.42);
    const s = dx >= 0 ? 1 : -1;
    p1 = { x: start.x + s * h, y: start.y };
    p2 = { x: end.x - s * h, y: end.y };
  } else {
    const h = Math.max(28, Math.abs(dy) * 0.42);
    const s = dy >= 0 ? 1 : -1;
    p1 = { x: start.x, y: start.y + s * h };
    p2 = { x: end.x, y: end.y - s * h };
  }

  const d = `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} C ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}, ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  const midSample = sampleCubicBezier(start, p1, p2, end, 0.5);
  const midpoint: Point2D = { x: midSample.x, y: midSample.y };

  let labelPos: Point2D;
  if (Math.abs(safeOffset) < 1e-6) {
    labelPos = { x: midpoint.x, y: midpoint.y - 10 };
  } else {
    const dir = safeOffset > 0 ? 1 : -1;
    const ox = normal.x * dir;
    const oy = normal.y * dir;
    labelPos =
      Math.abs(oy) >= Math.abs(ox)
        ? { x: midpoint.x, y: midpoint.y + (oy > 0 ? 15 : -10) }
        : { x: midpoint.x + ox * 16, y: midpoint.y + 3 };
  }

  const nearEnd = sampleCubicBezier(start, p1, p2, end, 0.995);
  const endAngle =
    dist > 1e-6
      ? Math.hypot(end.x - nearEnd.x, end.y - nearEnd.y) > 1e-6
        ? nearEnd.angle
        : Math.atan2(dy, dx)
      : 0;

  return {
    start,
    p1,
    p2,
    end,
    d,
    midpoint,
    normal,
    labelPos,
    endAngle,
    arrowPath: buildChevron(end, endAngle),
  };
}

function dedupeSorted(values: number[], tol = 1.5, pinned: number[] = []): number[] {
  const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  const out: number[] = [];
  for (const v of sorted) {
    const prev = out[out.length - 1];
    if (prev === undefined || Math.abs(v - prev) > tol) out.push(v);
  }
  for (const p of pinned) {
    if (!Number.isFinite(p)) continue;
    if (!out.some((v) => Math.abs(v - p) <= 1e-3)) {
      out.push(p);
    }
  }
  out.sort((a, b) => a - b);
  return out;
}

function routeOrthogonalVisibilityAStar(
  start: Point2D,
  end: Point2D,
  inflatedObstacles: Rect2D[],
  fromRect: Rect2D,
  toRect: Rect2D,
  margin: number,
): Point2D[] | null {
  const rawXs: number[] = [start.x, end.x, (start.x + end.x) * 0.5];
  const rawYs: number[] = [start.y, end.y, (start.y + end.y) * 0.5];

  let minX = Math.min(start.x, end.x, fromRect.x, toRect.x);
  let maxX = Math.max(start.x, end.x, fromRect.x + fromRect.w, toRect.x + toRect.w);
  let minY = Math.min(start.y, end.y, fromRect.y, toRect.y);
  let maxY = Math.max(start.y, end.y, fromRect.y + fromRect.h, toRect.y + toRect.h);

  for (const r of inflatedObstacles) {
    rawXs.push(r.x, r.x + r.w);
    rawYs.push(r.y, r.y + r.h);
    minX = Math.min(minX, r.x);
    maxX = Math.max(maxX, r.x + r.w);
    minY = Math.min(minY, r.y);
    maxY = Math.max(maxY, r.y + r.h);
  }

  rawXs.push(minX - margin, maxX + margin);
  rawYs.push(minY - margin, maxY + margin);

  const xs = dedupeSorted(rawXs, 1.5, [start.x, end.x]);
  const ys = dedupeSorted(rawYs, 1.5, [start.y, end.y]);

  const findNearest = (arr: number[], v: number): number => {
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < arr.length; i++) {
      const d = Math.abs(arr[i]! - v);
      if (d < bestDiff) {
        bestDiff = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const sx = findNearest(xs, start.x);
  const sy = findNearest(ys, start.y);
  const gx = findNearest(xs, end.x);
  const gy = findNearest(ys, end.y);

  const strideY = xs.length;
  const strideD = xs.length * ys.length;
  const encode = (ix: number, iy: number, d: number): number => d * strideD + iy * strideY + ix;

  const gScore = new Map<number, number>();
  const fScore = new Map<number, number>();
  const cameFrom = new Map<number, number>();
  const openSet: number[] = [];
  const inOpen = new Set<number>();
  const closed = new Set<number>();

  const startKey = encode(sx, sy, 0);
  gScore.set(startKey, 0);
  fScore.set(startKey, Math.abs(xs[gx]! - xs[sx]!) + Math.abs(ys[gy]! - ys[sy]!));
  openSet.push(startKey);
  inOpen.add(startKey);

  const BEND_PENALTY = 28;
  const dirs: [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 2],
    [0, -1, 2],
  ];

  let foundKey = -1;
  let iter = 0;
  const maxIter = Math.min(12000, strideD * 6 + 200);

  while (openSet.length > 0 && iter++ < maxIter) {
    let bestPos = 0;
    let bestF = fScore.get(openSet[0]!) ?? Infinity;
    for (let i = 1; i < openSet.length; i++) {
      const f = fScore.get(openSet[i]!) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const currKey = openSet.splice(bestPos, 1)[0]!;
    inOpen.delete(currKey);
    if (closed.has(currKey)) continue;
    closed.add(currKey);

    const d = Math.floor(currKey / strideD);
    const rem = currKey % strideD;
    const iy = Math.floor(rem / strideY);
    const ix = rem % strideY;

    if (ix === gx && iy === gy) {
      foundKey = currKey;
      break;
    }

    const currPt: Point2D = { x: xs[ix]!, y: ys[iy]! };
    const currG = gScore.get(currKey) ?? Infinity;

    for (const [dx, dy, nextDir] of dirs) {
      const nx = ix + dx;
      const ny = iy + dy;
      if (nx < 0 || nx >= xs.length || ny < 0 || ny >= ys.length) continue;

      const nextPt: Point2D = { x: xs[nx]!, y: ys[ny]! };
      let blocked = false;
      for (const obs of inflatedObstacles) {
        if (segmentIntersectsRect(currPt, nextPt, obs)) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;

      const nextKey = encode(nx, ny, nextDir);
      if (closed.has(nextKey)) continue;

      const dist = Math.abs(nextPt.x - currPt.x) + Math.abs(nextPt.y - currPt.y);
      const bendCost = d !== 0 && d !== nextDir ? BEND_PENALTY : 0;
      const tentativeG = currG + dist + bendCost;

      if (tentativeG < (gScore.get(nextKey) ?? Infinity)) {
        cameFrom.set(nextKey, currKey);
        gScore.set(nextKey, tentativeG);
        const h = Math.abs(xs[gx]! - nextPt.x) + Math.abs(ys[gy]! - nextPt.y);
        fScore.set(nextKey, tentativeG + h);
        if (!inOpen.has(nextKey)) {
          openSet.push(nextKey);
          inOpen.add(nextKey);
        }
      }
    }
  }

  if (foundKey < 0) return null;

  const rev: Point2D[] = [];
  let k: number | undefined = foundKey;
  while (k !== undefined) {
    const rem = k % strideD;
    const iy = Math.floor(rem / strideY);
    const ix = rem % strideY;
    rev.push({ x: xs[ix]!, y: ys[iy]! });
    k = cameFrom.get(k);
  }
  rev.reverse();
  return rev;
}

interface PortPairRouteResult {
  points: Point2D[];
  fromSide: ResolvedPortSide;
  toSide: ResolvedPortSide;
  collisionFree: boolean;
  score: number;
}

function attemptRouteForPortPair(
  fromRect: Rect2D,
  toRectBox: Rect2D,
  fromSide: ResolvedPortSide,
  toSide: ResolvedPortSide,
  obstacles: Rect2D[],
  params: { padding: number; stub: number; bendOffset: number },
  useInflatedObstacles: boolean,
): PortPairRouteResult {
  const { padding, stub, bendOffset } = params;

  const pStart = portAnchor(fromRect, fromSide);
  const pEnd = portAnchor(toRectBox, toSide);
  const nStart = sideNormal(fromSide);
  const nEnd = sideNormal(toSide);

  const rawObstacles = obstacles.filter(
    (o) =>
      o.w > 0 &&
      o.h > 0 &&
      !rectsNearlyEqual(o, fromRect) &&
      !rectsNearlyEqual(o, toRectBox) &&
      !rectContainsRect(fromRect, o) &&
      !rectContainsRect(toRectBox, o) &&
      !rectContainsRect(o, fromRect) &&
      !rectContainsRect(o, toRectBox) &&
      !pointInsideRect(pStart, o) &&
      !pointInsideRect(pEnd, o),
  );
  const activeObstacles = useInflatedObstacles
    ? rawObstacles.map((o) => inflateRect(o, padding))
    : rawObstacles;

  const selfBlockers: Rect2D[] = [];
  if (fromRect.w > 0 && fromRect.h > 0 && !pointInsideRect(pEnd, fromRect)) {
    selfBlockers.push(fromRect);
  }
  if (toRectBox.w > 0 && toRectBox.h > 0 && !pointInsideRect(pStart, toRectBox)) {
    selfBlockers.push(toRectBox);
  }
  const collisionRects = [...activeObstacles, ...selfBlockers];

  const rawGap = Math.hypot(pEnd.x - pStart.x, pEnd.y - pStart.y);
  let maxStubForGap = rawGap * 0.35;
  if (fromSide === 'right' && toSide === 'left' && pEnd.x > pStart.x) {
    maxStubForGap = Math.min(maxStubForGap, (pEnd.x - pStart.x) * 0.45);
  } else if (fromSide === 'left' && toSide === 'right' && pStart.x > pEnd.x) {
    maxStubForGap = Math.min(maxStubForGap, (pStart.x - pEnd.x) * 0.45);
  } else if (fromSide === 'bottom' && toSide === 'top' && pEnd.y > pStart.y) {
    maxStubForGap = Math.min(maxStubForGap, (pEnd.y - pStart.y) * 0.45);
  } else if (fromSide === 'top' && toSide === 'bottom' && pStart.y > pEnd.y) {
    maxStubForGap = Math.min(maxStubForGap, (pStart.y - pEnd.y) * 0.45);
  }
  const effStub = Math.min(stub, maxStubForGap);

  const sStart: Point2D = { x: pStart.x + nStart.x * effStub, y: pStart.y + nStart.y * effStub };
  const sEnd: Point2D = { x: pEnd.x + nEnd.x * effStub, y: pEnd.y + nEnd.y * effStub };

  const midX = (sStart.x + sEnd.x) * 0.5 + bendOffset;
  const midY = (sStart.y + sEnd.y) * 0.5 + bendOffset;

  const candidates: Point2D[][] = [];
  const isDirectVertical =
    Math.abs(pStart.x - pEnd.x) < 1e-2 &&
    ((fromSide === 'bottom' && toSide === 'top' && pEnd.y > pStart.y) ||
      (fromSide === 'top' && toSide === 'bottom' && pEnd.y < pStart.y));
  const isDirectHorizontal =
    Math.abs(pStart.y - pEnd.y) < 1e-2 &&
    ((fromSide === 'right' && toSide === 'left' && pEnd.x > pStart.x) ||
      (fromSide === 'left' && toSide === 'right' && pEnd.x < pStart.x));
  if (isDirectVertical || isDirectHorizontal) {
    candidates.push([pStart, pEnd]);
  }

  const stubObstructed =
    effStub <= 1e-2 ||
    isStubObstructed(pStart, sStart, collisionRects) ||
    isStubObstructed(pEnd, sEnd, collisionRects);

  if (!stubObstructed) {
    if (fromSide === 'top' || fromSide === 'bottom') {
      candidates.push([pStart, sStart, { x: sStart.x, y: midY }, { x: sEnd.x, y: midY }, sEnd, pEnd]);
      candidates.push([pStart, sStart, { x: sEnd.x, y: sStart.y }, sEnd, pEnd]);
      candidates.push([pStart, sStart, { x: sStart.x, y: sEnd.y }, sEnd, pEnd]);
      candidates.push([pStart, sStart, { x: midX, y: sStart.y }, { x: midX, y: sEnd.y }, sEnd, pEnd]);
    } else {
      candidates.push([pStart, sStart, { x: midX, y: sStart.y }, { x: midX, y: sEnd.y }, sEnd, pEnd]);
      candidates.push([pStart, sStart, { x: sStart.x, y: sEnd.y }, sEnd, pEnd]);
      candidates.push([pStart, sStart, { x: sEnd.x, y: sStart.y }, sEnd, pEnd]);
      candidates.push([pStart, sStart, { x: sStart.x, y: midY }, { x: sEnd.x, y: midY }, sEnd, pEnd]);
    }
  }

  let bestPoints: Point2D[] | null = null;
  let bestScore = Infinity;

  for (const cand of candidates) {
    const simplified = simplifyOrthogonalPoints(cand);
    if (!hasValidPortDirections(simplified, nStart, nEnd)) continue;
    if (pathHitsAnyRect(simplified, collisionRects)) continue;
    const score = polylineLength(simplified) + countBends(simplified) * 26;
    if (score < bestScore) {
      bestScore = score;
      bestPoints = simplified;
    }
  }

  if (!bestPoints && !stubObstructed) {
    const aStarObstacles = [...activeObstacles];
    for (const sr of selfBlockers) {
      if (!pointInsideRect(sStart, sr) && !pointInsideRect(sEnd, sr)) {
        aStarObstacles.push(sr);
      }
    }
    const aStar = routeOrthogonalVisibilityAStar(
      sStart,
      sEnd,
      aStarObstacles,
      fromRect,
      toRectBox,
      Math.max(padding + 12, 24),
    );
    if (aStar && aStar.length >= 2) {
      const full = simplifyOrthogonalPoints([pStart, ...aStar, pEnd]);
      if (hasValidPortDirections(full, nStart, nEnd) && !pathHitsAnyRect(full, collisionRects)) {
        bestPoints = full;
        bestScore = polylineLength(full) + countBends(full) * 26;
      }
    }
  }

  if (!bestPoints && !stubObstructed) {
    let minX = Math.min(pStart.x, pEnd.x, fromRect.x, toRectBox.x);
    let maxX = Math.max(pStart.x, pEnd.x, fromRect.x + fromRect.w, toRectBox.x + toRectBox.w);
    let minY = Math.min(pStart.y, pEnd.y, fromRect.y, toRectBox.y);
    let maxY = Math.max(pStart.y, pEnd.y, fromRect.y + fromRect.h, toRectBox.y + toRectBox.h);
    for (const r of activeObstacles) {
      minX = Math.min(minX, r.x);
      maxX = Math.max(maxX, r.x + r.w);
      minY = Math.min(minY, r.y);
      maxY = Math.max(maxY, r.y + r.h);
    }
    const padOut = Math.max(20, padding + 10);
    const detours: Point2D[][] = [
      [pStart, sStart, { x: sStart.x, y: minY - padOut }, { x: sEnd.x, y: minY - padOut }, sEnd, pEnd],
      [pStart, sStart, { x: sStart.x, y: maxY + padOut }, { x: sEnd.x, y: maxY + padOut }, sEnd, pEnd],
      [pStart, sStart, { x: minX - padOut, y: sStart.y }, { x: minX - padOut, y: sEnd.y }, sEnd, pEnd],
      [pStart, sStart, { x: maxX + padOut, y: sStart.y }, { x: maxX + padOut, y: sEnd.y }, sEnd, pEnd],
    ];
    for (const d of detours) {
      const sim = simplifyOrthogonalPoints(d);
      if (hasValidPortDirections(sim, nStart, nEnd) && !pathHitsAnyRect(sim, collisionRects)) {
        const score = polylineLength(sim) + countBends(sim) * 26;
        if (score < bestScore) {
          bestScore = score;
          bestPoints = sim;
        }
      }
    }
  }

  if (bestPoints) {
    return {
      points: bestPoints,
      fromSide,
      toSide,
      collisionFree: true,
      score: bestScore,
    };
  }

  return {
    points: simplifyOrthogonalPoints([
      pStart,
      sStart,
      { x: sStart.x, y: midY },
      { x: sEnd.x, y: midY },
      sEnd,
      pEnd,
    ]),
    fromSide,
    toSide,
    collisionFree: false,
    score: Infinity,
  };
}

/**
 * Pure-Node deterministic A* obstacle-avoiding orthogonal connector router.
 */
export function routeOrthogonal(
  fromBox: Rect2D | Point2D,
  toBox: Rect2D | Point2D,
  obstacles: Rect2D[] = [],
  opts: RouteOrthogonalOptions = {},
): RoutedOrthogonalPath {
  const fromRect = toRect(fromBox);
  const toRectBox = toRect(toBox);

  const radius = opts.radius ?? 10;
  const padding = opts.padding ?? 12;
  const stub = opts.stub ?? 18;
  const bendOffset = opts.bendOffset ?? 0;

  const fromSides = candidatePortSides(fromRect, toRectBox, opts.fromSide, false);
  const toSides = candidatePortSides(fromRect, toRectBox, opts.toSide, true);
  const params = { padding, stub, bendOffset };

  let chosen = attemptRouteForPortPair(
    fromRect,
    toRectBox,
    fromSides[0]!,
    toSides[0]!,
    obstacles,
    params,
    true,
  );

  const canSearchAlternatives = fromSides.length > 1 || toSides.length > 1;
  if (!chosen.collisionFree && canSearchAlternatives) {
    // Tier 1: evaluate unobstructed port pairs against inflated obstacles
    let bestTier1: PortPairRouteResult | null = null;
    let bestTier1Score = Infinity;

    for (let fi = 0; fi < fromSides.length; fi++) {
      for (let ti = 0; ti < toSides.length; ti++) {
        if (fi === 0 && ti === 0) continue;
        const attempt = attemptRouteForPortPair(
          fromRect,
          toRectBox,
          fromSides[fi]!,
          toSides[ti]!,
          obstacles,
          params,
          true,
        );
        if (!attempt.collisionFree) continue;
        const rankedScore = attempt.score + (fi + ti) * 8;
        if (rankedScore < bestTier1Score) {
          bestTier1Score = rankedScore;
          bestTier1 = attempt;
        }
      }
    }

    if (bestTier1) {
      chosen = bestTier1;
    }
  }

  if (!chosen.collisionFree) {
    // Tier 2: tight-layout fallback — prefer any route clearing raw (uninflated) obstacles
    // (also retries explicit port pairs when only obstacle padding inflation blocked Tier 1)
    let bestTier2: PortPairRouteResult | null = null;
    let bestTier2Score = Infinity;

    for (let fi = 0; fi < fromSides.length; fi++) {
      for (let ti = 0; ti < toSides.length; ti++) {
        const attempt = attemptRouteForPortPair(
          fromRect,
          toRectBox,
          fromSides[fi]!,
          toSides[ti]!,
          obstacles,
          params,
          false,
        );
        if (!attempt.collisionFree) continue;
        const rankedScore = attempt.score + (fi + ti) * 8;
        if (rankedScore < bestTier2Score) {
          bestTier2Score = rankedScore;
          bestTier2 = attempt;
        }
      }
    }

    if (bestTier2) {
      chosen = bestTier2;
    }
  }

  const bestPoints = chosen.points;
  const fromSide = chosen.fromSide;
  const toSide = chosen.toSide;

  const length = polylineLength(bestPoints);
  const mid = samplePolyline(bestPoints, 0.5);
  const last = bestPoints[bestPoints.length - 1]!;
  const prev = bestPoints[Math.max(0, bestPoints.length - 2)]!;
  const endAngle = Math.atan2(last.y - prev.y, last.x - prev.x);

  return {
    points: bestPoints,
    path: buildRoundedOrthogonalPath(bestPoints, radius),
    length,
    midpoint: { x: mid.x, y: mid.y },
    fromSide,
    toSide,
    endAngle,
    arrowPath: buildChevron(last, endAngle),
  };
}

type EndpointInput = z.infer<typeof DiagramEndpointSchema>;

let tactilePatternSeq = 0;

/**
 * Renders a declarative Engine C Braun/Rams 2D Tactile Conceptual Diagram into a
 * self-contained inline SVG string with baked hex/rgba styling (no color-mix(in oklab)).
 */
export function renderTactileDiagramSvg(
  spec: TactileDiagramSpec,
  themeMode: StudioThemeMode = 'light',
  idSuffix?: string,
): string {
  const width = spec.width ?? 960;
  const height = spec.height ?? 460;
  const pal = TACTILE_THEMES[themeMode];

  const anchors = new Map<string, Rect2D>();
  const obstacles: Rect2D[] = [];

  // 1. Pre-index geometry bounds for strips, tracks, and nodes so pipes/arcs resolve IDs & obstacles cleanly
  for (const strip of spec.strips ?? []) {
    const itemW = strip.itemW ?? 68;
    const itemH = strip.itemH ?? 52;
    const gap = strip.gap ?? 10;
    const pad = 12;
    const totalW = strip.items.length * itemW + Math.max(0, strip.items.length - 1) * gap + pad * 2;
    const totalH = itemH + pad * 2;
    const plateRect: Rect2D = { x: strip.x, y: strip.y, w: totalW, h: totalH };
    anchors.set(strip.id, plateRect);
    obstacles.push(plateRect);
    strip.items.forEach((item, idx) => {
      const ix = strip.x + pad + idx * (itemW + gap);
      const iy = strip.y + pad;
      const itemRect: Rect2D = { x: ix, y: iy, w: itemW, h: itemH };
      anchors.set(item.id, itemRect);
      anchors.set(`${strip.id}:${item.id}`, itemRect);
      obstacles.push(itemRect);
    });
  }

  for (const track of spec.tracks ?? []) {
    const slotW = track.slotW ?? 112;
    const slotH = track.slotH ?? 74;
    const gap = track.gap ?? 14;
    const pad = 14;
    const totalW = track.slots * slotW + Math.max(0, track.slots - 1) * gap + pad * 2;
    const totalH = slotH + pad * 2;
    const railRect: Rect2D = { x: track.x, y: track.y, w: totalW, h: totalH };
    anchors.set(track.id, railRect);
    obstacles.push(railRect);
    for (let i = 0; i < track.slots; i++) {
      const sx = track.x + pad + i * (slotW + gap);
      const sy = track.y + pad;
      const slotRect: Rect2D = { x: sx, y: sy, w: slotW, h: slotH };
      anchors.set(`${track.id}:slot-${i}`, slotRect);
      obstacles.push(slotRect);
      const tile = track.tiles[i];
      if (tile) {
        anchors.set(tile.id, slotRect);
      }
    }
  }

  for (const node of spec.nodes ?? []) {
    const shape = node.shape ?? 'tile';
    const rect: Rect2D =
      shape === 'circle'
        ? {
            x: node.x - (node.r ?? 38),
            y: node.y - (node.r ?? 38),
            w: (node.r ?? 38) * 2,
            h: (node.r ?? 38) * 2,
          }
        : {
            x: node.x,
            y: node.y,
            w: node.w ?? 156,
            h: node.h ?? 72,
          };
    anchors.set(node.id, rect);
    obstacles.push(rect);
  }

  const resolveEndpoint = (ep: EndpointInput): Rect2D | Point2D => {
    if (typeof ep === 'string') {
      return anchors.get(ep) ?? { x: width * 0.5, y: height * 0.5 };
    }
    return ep;
  };

  const resolveCenter = (ep: EndpointInput): Point2D => {
    const resolved = resolveEndpoint(ep);
    return 'w' in resolved ? rectCenter(resolved) : resolved;
  };

  const uniqueTag = (idSuffix ?? `s${++tactilePatternSeq}`).replace(/[^a-zA-Z0-9_-]/g, '');
  const patternId = `vz-dot-${themeMode}-${width}x${height}-${uniqueTag}`;
  const parts: string[] = [];
  const labelParts: string[] = [];

  // Background stage + architectural 24px dot grid (flat matte paper/obsidian, no banded gradient)
  parts.push(`<defs>
    <pattern id="${patternId}" width="24" height="24" patternUnits="userSpaceOnUse">
      <circle cx="12" cy="12" r="1.15" fill="${pal.dotColor}" />
    </pattern>
  </defs>`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="${pal.stage}" />`);
  parts.push(`<rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="url(#${patternId})" />`);

  // 2. Render ArcLinks (underneath nodes/tiles for clean layering)
  for (const arc of spec.arcs ?? []) {
    const fromRect = resolveEndpoint(arc.from);
    const toRect = resolveEndpoint(arc.to);
    const fromPt: Point2D =
      'w' in fromRect
        ? { x: fromRect.x + fromRect.w * 0.5, y: fromRect.y + fromRect.h }
        : fromRect;
    const toPt: Point2D =
      'w' in toRect
        ? { x: toRect.x + toRect.w * 0.5, y: toRect.y }
        : toRect;
    const curve = buildArcBezier(fromPt, toPt, arc.curveDip);
    const accentHex = resolveAccentHex(arc.accent ?? 'orange', themeMode);
    const stroke = arc.active ? accentHex : pal.threadInactive;
    const strokeW = arc.active ? 2.2 : 1.35;
    const dash = arc.active ? '' : ' stroke-dasharray="4 4"';

    const arcLabelW = arc.label ? Math.max(46, arc.label.length * 7.2 + 16) : 0;

    parts.push(`<g class="vz-part" data-vz-id="${escapeHtml(arc.id)}" data-vz-kind="arcLink">
      <path d="${curve.d}" fill="none" stroke="${stroke}" stroke-width="${strokeW}"${dash} stroke-linecap="round" data-vz-stroke="primary" />
      <circle cx="${fromPt.x.toFixed(1)}" cy="${fromPt.y.toFixed(1)}" r="3.2" fill="${stroke}" />
      <circle cx="${toPt.x.toFixed(1)}" cy="${toPt.y.toFixed(1)}" r="3.2" fill="${stroke}" />
      ${
        arc.active
          ? `<circle class="vz-pulse-dot" cx="${curve.midpoint.x.toFixed(1)}" cy="${curve.midpoint.y.toFixed(1)}" r="4.5" fill="${accentHex}" stroke="${pal.stage}" stroke-width="1.5" />`
          : ''
      }
    </g>`);
    if (arc.label) {
      labelParts.push(`<g class="vz-part vz-label-pill" data-vz-id="${escapeHtml(arc.id)}-lbl" data-vz-parent="${escapeHtml(arc.id)}" data-vz-kind="label">
        <rect x="${(curve.midpoint.x - arcLabelW / 2).toFixed(1)}" y="${(curve.midpoint.y - 22).toFixed(1)}" width="${arcLabelW.toFixed(1)}" height="18" rx="9" fill="${pal.stage}" stroke="${pal.plateStroke}" stroke-width="1" />
        <text x="${curve.midpoint.x.toFixed(1)}" y="${(curve.midpoint.y - 10).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="600" fill="${arc.active ? accentHex : pal.inkSecondary}">${escapeHtml(arc.label)}</text>
      </g>`);
    }
  }

  // 3. Render FlowPipes (A* orthogonal obstacle-avoiding OR parallel lane-offset Bezier conduits)
  for (const pipe of spec.pipes ?? []) {
    const accentHex = resolveAccentHex(pipe.accent ?? 'cobalt', themeMode);
    const stroke = pipe.active ? accentHex : pal.inkMuted;
    const strokeW = pipe.active ? 2.4 : 1.6;
    const useOrthogonal =
      pipe.orthogonal !== false &&
      (pipe.orthogonal === true || (pipe.laneOffset ?? 0) === 0);

    let d: string;
    let arrowPath: string;
    let labelPos: Point2D;
    let midPt: Point2D;

    if (useOrthogonal) {
      const fromRef = resolveEndpoint(pipe.from);
      const toRef = resolveEndpoint(pipe.to);
      const routed = routeOrthogonal(fromRef, toRef, obstacles, {
        fromSide: pipe.fromSide ?? 'auto',
        toSide: pipe.toSide ?? 'auto',
        radius: 10,
        padding: 12,
        stub: 16,
      });
      d = routed.path;
      arrowPath = routed.arrowPath;
      midPt = routed.midpoint;
      labelPos = { x: routed.midpoint.x, y: routed.midpoint.y - 10 };
    } else {
      const fromPt = resolveCenter(pipe.from);
      const toPt = resolveCenter(pipe.to);
      const geom = computeFlowPipeGeometry(fromPt, toPt, pipe.laneOffset ?? 0);
      d = geom.d;
      arrowPath = geom.arrowPath;
      midPt = geom.midpoint;
      labelPos = geom.labelPos;
    }

    const showArrow = pipe.arrowhead !== false;
    const labelW = pipe.label ? Math.max(46, pipe.label.length * 7.2 + 16) : 0;

    parts.push(`<g class="vz-part" data-vz-id="${escapeHtml(pipe.id)}" data-vz-kind="flowPipe">
      <path d="${d}" fill="none" stroke="${pal.stage}" stroke-width="${strokeW + 4}" stroke-linecap="round" stroke-linejoin="round" opacity="0.88" />
      <path d="${d}" fill="none" stroke="${pal.pipeTrack}" stroke-width="${strokeW + 1.5}" stroke-linecap="round" stroke-linejoin="round" />
      <path d="${d}" fill="none" stroke="${stroke}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round" data-vz-stroke="primary" />
      ${showArrow ? `<path d="${arrowPath}" fill="none" stroke="${stroke}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round" />` : ''}
      ${pipe.active ? `<circle class="vz-pulse-dot" cx="${midPt.x.toFixed(1)}" cy="${midPt.y.toFixed(1)}" r="4" fill="${accentHex}" stroke="${pal.stage}" stroke-width="1.5" />` : ''}
    </g>`);
    if (pipe.label) {
      labelParts.push(`<g class="vz-part vz-label-pill" data-vz-id="${escapeHtml(pipe.id)}-lbl" data-vz-parent="${escapeHtml(pipe.id)}" data-vz-kind="label">
        <rect x="${(labelPos.x - labelW / 2).toFixed(1)}" y="${(labelPos.y - 12).toFixed(1)}" width="${labelW.toFixed(1)}" height="18" rx="9" fill="${pal.stage}" stroke="${pipe.active ? accentHex : pal.plateStroke}" stroke-width="1" />
        <text x="${labelPos.x.toFixed(1)}" y="${(labelPos.y + 0.5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="600" fill="${pipe.active ? accentHex : pal.inkSecondary}">${escapeHtml(pipe.label)}</text>
      </g>`);
    }
  }

  // 4. Render Switchboard Strips (Braun/Rams mechanical keycap strips — flat sibling .vz-part groups to prevent nested opacity multiplication)
  for (const strip of spec.strips ?? []) {
    const itemW = strip.itemW ?? 68;
    const itemH = strip.itemH ?? 52;
    const gap = strip.gap ?? 10;
    const pad = 12;
    const totalW = strip.items.length * itemW + Math.max(0, strip.items.length - 1) * gap + pad * 2;
    const totalH = itemH + pad * 2;
    const safeStripId = escapeHtml(strip.id);

    const itemMarkup = strip.items
      .map((item, idx) => {
        const ix = strip.x + pad + idx * (itemW + gap);
        const iy = strip.y + pad;
        const isOccupied = item.occupied !== false;
        // Ceramic tiles are always light ivory (#fbfaf6 / #eceae2), so use light-surface accents for crisp contrast on occupied tiles
        const tileAccentHex = resolveAccentHex(item.accent ?? 'orange', isOccupied ? 'light' : themeMode);
        const borderAccentHex = resolveAccentHex(item.accent ?? 'orange', themeMode);
        const isLit = Boolean(item.active);
        const fill = isOccupied ? pal.tileFill : pal.wellFill;
        const stroke = isLit ? borderAccentHex : isOccupied ? pal.tileStroke : pal.wellStroke;
        const strokeW = isLit ? 2.2 : 1.1;
        const textFill = isLit ? tileAccentHex : isOccupied ? pal.tileInk : pal.wellNumeral;
        const pressY = isLit ? 2 : 0;

        return `<g class="vz-part" data-vz-id="${escapeHtml(item.id)}" data-vz-parent="${safeStripId}" data-vz-kind="stripItem" opacity="${item.dimmed ? '0.45' : '1'}">
          <rect x="${ix.toFixed(1)}" y="${(iy + 2).toFixed(1)}" width="${itemW}" height="${itemH}" rx="7" fill="${pal.wellInsetLine}" opacity="0.35" />
          <rect x="${ix.toFixed(1)}" y="${(iy + pressY).toFixed(1)}" width="${itemW}" height="${itemH}" rx="7" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" data-vz-stroke="primary" />
          ${isOccupied ? `<line x1="${(ix + 6).toFixed(1)}" y1="${(iy + pressY + 1.5).toFixed(1)}" x2="${(ix + itemW - 6).toFixed(1)}" y2="${(iy + pressY + 1.5).toFixed(1)}" stroke="${pal.tileTopHighlight}" stroke-width="1.2" opacity="0.8" />` : ''}
          ${isLit ? `<circle cx="${(ix + itemW - 10).toFixed(1)}" cy="${(iy + pressY + 10).toFixed(1)}" r="3.2" fill="${tileAccentHex}" />` : ''}
          <text x="${(ix + itemW / 2).toFixed(1)}" y="${(iy + pressY + itemH / 2 + 5).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="14" font-weight="700" fill="${textFill}">${escapeHtml(item.key)}</text>
        </g>`;
      })
      .join('');

    parts.push(`<g class="vz-strip-group">
      <g class="vz-part" data-vz-id="${safeStripId}" data-vz-kind="strip" data-vz-container="true">
        ${strip.eyebrow ? `<text x="${(strip.x + 2).toFixed(1)}" y="${(strip.y - 10).toFixed(1)}" font-family="ui-monospace, Consolas, monospace" font-size="11" font-weight="700" letter-spacing="0.09em" fill="${pal.eyebrowInk}">${escapeHtml(strip.eyebrow.toUpperCase())}</text>` : ''}
        <rect x="${strip.x.toFixed(1)}" y="${strip.y.toFixed(1)}" width="${totalW.toFixed(1)}" height="${totalH.toFixed(1)}" rx="12" fill="${pal.plateFill}" stroke="${pal.plateStroke}" stroke-width="1.2" data-vz-stroke="primary" />
      </g>
      ${itemMarkup}
    </g>`);
  }

  // 5. Render Milled Sliding Tracks (numbered cavities + matte-ivory ceramic tiles — flat sibling .vz-part groups)
  for (const track of spec.tracks ?? []) {
    const slotW = track.slotW ?? 112;
    const slotH = track.slotH ?? 74;
    const gap = track.gap ?? 14;
    const pad = 14;
    const totalW = track.slots * slotW + Math.max(0, track.slots - 1) * gap + pad * 2;
    const totalH = slotH + pad * 2;
    const safeTrackId = escapeHtml(track.id);

    const cavityMarkup: string[] = [];
    const tileMarkup: string[] = [];
    for (let i = 0; i < track.slots; i++) {
      const sx = track.x + pad + i * (slotW + gap);
      const sy = track.y + pad;
      cavityMarkup.push(
        `<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="${slotW}" height="${slotH}" rx="8" fill="${pal.wellFill}" stroke="${pal.wellStroke}" stroke-width="1" />` +
          `<text x="${(sx + 8).toFixed(1)}" y="${(sy + 15).toFixed(1)}" font-family="ui-monospace, Consolas, monospace" font-size="10" font-weight="600" fill="${pal.wellNumeral}">0${i + 1}</text>`,
      );

      const tile = track.tiles[i];
      if (tile) {
        const isActive = tile.state === 'active' || tile.state === 'promoted';
        const isEvicting = tile.state === 'evicting';
        const tileAccent = tile.accent ?? (isEvicting ? 'crimson' : 'orange');
        const accentHex = resolveAccentHex(tileAccent, themeMode);
        const indicatorHex = resolveAccentHex(tileAccent, 'light');
        const tileStroke = isActive || isEvicting ? accentHex : pal.tileStroke;
        const tileStrokeW = isActive || isEvicting ? 2.2 : 1.1;
        const liftY = tile.state === 'promoted' ? -5 : 0;

        tileMarkup.push(`<g class="vz-part" data-vz-id="${escapeHtml(tile.id)}" data-vz-parent="${safeTrackId}" data-vz-kind="trackTile">
          <rect x="${(sx + 4).toFixed(1)}" y="${(sy + 6).toFixed(1)}" width="${slotW - 8}" height="${slotH - 8}" rx="7" fill="${pal.shadowColor}" opacity="${pal.shadowOpacity}" />
          <rect x="${(sx + 3).toFixed(1)}" y="${(sy + 3 + liftY).toFixed(1)}" width="${slotW - 6}" height="${slotH - 6}" rx="7" fill="${pal.tileFill}" stroke="${tileStroke}" stroke-width="${tileStrokeW}" data-vz-stroke="primary" />
          <line x1="${(sx + 10).toFixed(1)}" y1="${(sy + 4.5 + liftY).toFixed(1)}" x2="${(sx + slotW - 10).toFixed(1)}" y2="${(sy + 4.5 + liftY).toFixed(1)}" stroke="${pal.tileTopHighlight}" stroke-width="1.2" opacity="0.85" />
          ${isActive || isEvicting ? `<rect x="${(sx + 10).toFixed(1)}" y="${(sy + 10 + liftY).toFixed(1)}" width="16" height="4" rx="2" fill="${indicatorHex}" />` : ''}
          <text x="${(sx + slotW / 2).toFixed(1)}" y="${(sy + slotH / 2 + (tile.sublabel ? -1 : 5) + liftY).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="15" font-weight="700" fill="${pal.tileInk}">${escapeHtml(tile.key)}</text>
          ${tile.sublabel ? `<text x="${(sx + slotW / 2).toFixed(1)}" y="${(sy + slotH / 2 + 16 + liftY).toFixed(1)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="500" fill="${pal.tileSubInk}">${escapeHtml(tile.sublabel)}</text>` : ''}
        </g>`);
      }
    }

    const tickY = track.y + totalH + 17;
    parts.push(`<g class="vz-track-group">
      <g class="vz-part" data-vz-id="${safeTrackId}" data-vz-kind="track" data-vz-container="true">
        ${track.eyebrow ? `<text x="${(track.x + 2).toFixed(1)}" y="${(track.y - 10).toFixed(1)}" font-family="ui-monospace, Consolas, monospace" font-size="11" font-weight="700" letter-spacing="0.09em" fill="${pal.eyebrowInk}">${escapeHtml(track.eyebrow.toUpperCase())}</text>` : ''}
        <rect x="${track.x.toFixed(1)}" y="${track.y.toFixed(1)}" width="${totalW.toFixed(1)}" height="${totalH.toFixed(1)}" rx="12" fill="${pal.plateFill}" stroke="${pal.plateStroke}" stroke-width="1.2" data-vz-stroke="primary" />
        ${cavityMarkup.join('')}
        ${track.leftTick ? `<text x="${(track.x + 6).toFixed(1)}" y="${tickY.toFixed(1)}" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="600" fill="${pal.inkSecondary}">${escapeHtml(track.leftTick)}</text>` : ''}
        ${track.rightTick ? `<text x="${(track.x + totalW - 6).toFixed(1)}" y="${tickY.toFixed(1)}" text-anchor="end" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="600" fill="${pal.inkSecondary}">${escapeHtml(track.rightTick)}</text>` : ''}
        ${
          track.evictLabel
            ? `<line x1="${(track.x + totalW + 10).toFixed(1)}" y1="${(track.y + 8).toFixed(1)}" x2="${(track.x + totalW + 10).toFixed(1)}" y2="${(track.y + totalH - 8).toFixed(1)}" stroke="${pal.evictEdgeLine}" stroke-width="1.5" stroke-dasharray="4 3" />
               <text x="${(track.x + totalW + 18).toFixed(1)}" y="${(track.y + totalH / 2 + 4).toFixed(1)}" font-family="ui-monospace, Consolas, monospace" font-size="10.5" font-weight="700" fill="${resolveAccentHex('crimson', themeMode)}">${escapeHtml(track.evictLabel)}</text>`
            : ''
        }
      </g>
      ${tileMarkup.join('')}
    </g>`);
  }

  // 6. Render StageNodes (ceramic tiles or circular instrument dials)
  for (const node of spec.nodes ?? []) {
    const shape = node.shape ?? 'tile';
    const isActive = node.state === 'active';
    const isMuted = node.state === 'muted';
    const accentHex = resolveAccentHex(node.accent ?? 'orange', themeMode);
    const stroke = isActive ? accentHex : pal.tileStroke;
    const strokeW = isActive ? 2.4 : 1.2;

    if (shape === 'circle') {
      const r = node.r ?? 38;
      parts.push(`<g class="vz-part" data-vz-id="${escapeHtml(node.id)}" data-vz-kind="stageNode" opacity="${isMuted ? '0.58' : '1'}">
        <circle cx="${node.x.toFixed(1)}" cy="${(node.y + 3).toFixed(1)}" r="${r}" fill="${pal.shadowColor}" opacity="${pal.shadowOpacity}" />
        <circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${r}" fill="${pal.tileFill}" stroke="${stroke}" stroke-width="${strokeW}" data-vz-stroke="primary" />
        <circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${Math.max(4, r - 6)}" fill="none" stroke="${pal.plateStroke}" stroke-width="0.9" stroke-dasharray="2 3" />
        <text x="${node.x.toFixed(1)}" y="${(node.y + (node.sublabel ? -1 : 5)).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="13.5" font-weight="700" fill="${pal.tileInk}">${escapeHtml(node.value)}</text>
        ${node.sublabel ? `<text x="${node.x.toFixed(1)}" y="${(node.y + 15).toFixed(1)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" fill="${pal.tileSubInk}">${escapeHtml(node.sublabel)}</text>` : ''}
      </g>`);
    } else {
      const w = node.w ?? 156;
      const h = node.h ?? 72;
      parts.push(`<g class="vz-part" data-vz-id="${escapeHtml(node.id)}" data-vz-kind="stageNode" opacity="${isMuted ? '0.58' : '1'}">
        <rect x="${(node.x + 1).toFixed(1)}" y="${(node.y + 4).toFixed(1)}" width="${w}" height="${h}" rx="10" fill="${pal.shadowColor}" opacity="${pal.shadowOpacity}" />
        <rect x="${node.x.toFixed(1)}" y="${node.y.toFixed(1)}" width="${w}" height="${h}" rx="10" fill="${pal.tileFill}" stroke="${stroke}" stroke-width="${strokeW}" data-vz-stroke="primary" />
        <line x1="${(node.x + 10).toFixed(1)}" y1="${(node.y + 1.5).toFixed(1)}" x2="${(node.x + w - 10).toFixed(1)}" y2="${(node.y + 1.5).toFixed(1)}" stroke="${pal.tileTopHighlight}" stroke-width="1.3" opacity="0.85" />
        ${isActive ? `<rect x="${(node.x + 12).toFixed(1)}" y="${(node.y + 10).toFixed(1)}" width="18" height="4" rx="2" fill="${accentHex}" />` : ''}
        <text x="${(node.x + w / 2).toFixed(1)}" y="${(node.y + h / 2 + (node.sublabel ? -2 : 5)).toFixed(1)}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="14.5" font-weight="700" fill="${pal.tileInk}">${escapeHtml(node.value)}</text>
        ${node.sublabel ? `<text x="${(node.x + w / 2).toFixed(1)}" y="${(node.y + h / 2 + 16).toFixed(1)}" text-anchor="middle" font-family="ui-monospace, Consolas, monospace" font-size="11" fill="${pal.tileSubInk}">${escapeHtml(node.sublabel)}</text>` : ''}
      </g>`);
    }
  }

  if (labelParts.length > 0) {
    parts.push(`<g class="vz-labels-layer">${labelParts.join('')}</g>`);
  }

  return `<svg class="vz-svg vz-tactile-svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="img" aria-label="Tactile conceptual diagram">${parts.join('')}</svg>`;
}
