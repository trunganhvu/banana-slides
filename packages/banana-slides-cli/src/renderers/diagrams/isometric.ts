import type { IsometricDiagramSpec } from '../../types/deck.js';
import { escapeHtml } from '../html/chart-svg.js';
import {
  resolveRigMaterialPair,
  STUDIO_BACKDROPS,
  STUDIO_SEMANTIC_ACCENTS,
  type StudioThemeMode,
} from './color-lock.js';
import { mixOklabHex } from './oklab.js';

/**
 * Lean 2.5D Isometric Architectural SVG Rig ported from Visualize v4
 * (`vec`, `camera`, `shapes`, `draw` with pure-TS baked OKLab `#RRGGBB` hex shading,
 * and `concept`: tiers, hubs, worker blades, wafer stacks, valves, vaults, conduits,
 * Gantt trace & budget meter lenses).
 *
 * Strictly emits flat `#RRGGBB` presentation attributes — ZERO `color-mix(in oklab)`.
 */

export type V3 = readonly [number, number, number];
export type P2 = readonly [number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const length = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
export const unit = (a: V3): V3 => scale(a, 1 / (length(a) || 1));
export const along = (a: V3, b: V3, k: number): V3 => [
  a[0] + b[0] * k,
  a[1] + b[1] * k,
  a[2] + b[2] * k,
];

export function area2(loop: readonly P2[]): number {
  let s = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i]!;
    const b = loop[(i + 1) % loop.length]!;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s;
}

export const n1 = (v: number): string => {
  const t = (Math.round(v * 10) / 10).toFixed(1);
  return t.endsWith('.0') ? t.slice(0, -2) : t === '-0' ? '0' : t;
};

export function convexOutline(points: readonly P2[]): P2[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const turn = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: P2[] = [];
  const upper: P2[] = [];
  for (const q of p) {
    while (lower.length > 1 && turn(lower[lower.length - 2]!, lower[lower.length - 1]!, q) <= 0) lower.pop();
    lower.push(q);
  }
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]!;
    while (upper.length > 1 && turn(upper[upper.length - 2]!, upper[upper.length - 1]!, q) <= 0) upper.pop();
    upper.push(q);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export function pathThrough(points: readonly P2[], closed = true): string {
  if (!points.length) return '';
  let d = `M${n1(points[0]![0])} ${n1(points[0]![1])}`;
  for (let i = 1; i < points.length; i++) d += `L${n1(points[i]![0])} ${n1(points[i]![1])}`;
  return closed ? `${d}Z` : d;
}

// ---------------------------------------------------------------- Camera

export interface RigCamera {
  azimuth: number;
  elevation: number;
  scale: number;
  origin: P2;
}

export interface RigAxes {
  right: V3;
  up: V3;
  toward: V3;
}

export interface RigBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

const rad = (d: number) => (d * Math.PI) / 180;

export function axesOf(azimuth: number, elevation: number): RigAxes {
  const a = rad(azimuth);
  const e = rad(elevation);
  const toward: V3 = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
  const right: V3 = [-Math.sin(a), Math.cos(a), 0];
  return { right, up: cross(toward, right), toward };
}

export function screenOf(cam: RigCamera, p: V3, ax: RigAxes = axesOf(cam.azimuth, cam.elevation)): P2 {
  return [cam.origin[0] + cam.scale * dot(p, ax.right), cam.origin[1] - cam.scale * dot(p, ax.up)];
}

export function nearness(cam: RigCamera, p: V3, ax: RigAxes = axesOf(cam.azimuth, cam.elevation)): number {
  return dot(p, ax.toward);
}

export function fitCamera(points: readonly V3[], box: RigBox, azimuth: number, elevation: number): RigCamera {
  const ax = axesOf(azimuth, elevation);
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const p of points) {
    const x = dot(p, ax.right);
    const y = -dot(p, ax.up);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const sc = Math.min(box.w / Math.max(1e-9, x1 - x0), box.h / Math.max(1e-9, y1 - y0));
  return {
    azimuth,
    elevation,
    scale: sc,
    origin: [
      box.x + box.w / 2 - (sc * (x0 + x1)) / 2,
      box.y + box.h / 2 - (sc * (y0 + y1)) / 2,
    ],
  };
}

// ---------------------------------------------------------------- Shapes

export type FaceRole = 'cap' | 'wall' | 'band' | 'end';
export type FaceSort = 'bucket' | 'face';

export interface RigFace {
  loops: number[][];
  normal: V3;
  role: FaceRole;
  bevel?: 'high' | 'low';
}

export interface RigMesh {
  verts: V3[];
  faces: RigFace[];
  sort?: FaceSort;
}

export interface RigPlane {
  origin: V3;
  u: V3;
  v: V3;
  n: V3;
}

export function planeOf(origin: V3, normal: V3, uHint: V3): RigPlane {
  const n = unit(normal);
  const u = unit(sub(uHint, scale(n, dot(uHint, n))));
  return { origin, u, v: cross(n, u), n };
}

export const pointOn = (pl: RigPlane, a: number, b: number, t = 0): V3 =>
  along(along(along(pl.origin, pl.u, a), pl.v, b), pl.n, t);

export interface RigOutline {
  outer: readonly P2[];
  holes?: readonly (readonly P2[])[];
}

export function plate(pl: RigPlane, outline: RigOutline, t0: number, t1: number): RigMesh {
  const ccw = (loop: readonly P2[], want: boolean) =>
    area2(loop) > 0 === want ? [...loop] : [...loop].reverse();
  const loops = [ccw(outline.outer, true), ...(outline.holes ?? []).map((h) => ccw(h, false))];
  const verts: V3[] = [];
  const low: number[][] = [];
  const high: number[][] = [];
  for (const loop of loops) {
    low.push(loop.map(([a, b]) => verts.push(pointOn(pl, a, b, t0)) - 1));
    high.push(loop.map(([a, b]) => verts.push(pointOn(pl, a, b, t1)) - 1));
  }
  const faces: RigFace[] = [
    { loops: high.map((l) => [...l]), normal: pl.n, role: 'cap' },
    { loops: low.map((l) => [...l].reverse()), normal: scale(pl.n, -1), role: 'cap' },
  ];
  loops.forEach((loop, k) => {
    for (let i = 0; i < loop.length; i++) {
      const j = (i + 1) % loop.length;
      const da = loop[j]![0] - loop[i]![0];
      const db = loop[j]![1] - loop[i]![1];
      const normal = unit(add(scale(pl.u, db), scale(pl.v, -da)));
      faces.push({
        loops: [[low[k]![i]!, low[k]![j]!, high[k]![j]!, high[k]![i]!]],
        normal,
        role: 'wall',
      });
    }
  });
  return { verts, faces };
}

export function turned(
  origin: V3,
  axis: V3,
  profile: readonly P2[],
  segments = 28,
  uHint: V3 = [0, 0, 1],
): RigMesh {
  const a = unit(axis);
  const helper: V3 = Math.abs(dot(unit(uHint), a)) > 0.95 ? [1, 0, 0] : uHint;
  const pl = planeOf(origin, a, helper);
  const verts: V3[] = [];
  const rings = profile.map(([s, r]) =>
    Array.from({ length: segments }, (_, i) => {
      const t = (2 * Math.PI * i) / segments;
      return verts.push(along(along(along(origin, a, s), pl.u, r * Math.cos(t)), pl.v, r * Math.sin(t))) - 1;
    }),
  );
  const faces: RigFace[] = [];
  for (let k = 0; k + 1 < profile.length; k++) {
    const [s0, r0] = profile[k]!;
    const [s1, r1] = profile[k + 1]!;
    const ds = s1 - s0;
    const dr = r1 - r0;
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      const t = (2 * Math.PI * (i + 0.5)) / segments;
      const radial = add(scale(pl.u, Math.cos(t)), scale(pl.v, Math.sin(t)));
      const normal = unit(add(scale(radial, ds), scale(a, -dr)));
      faces.push({
        loops: [[rings[k]![i]!, rings[k]![j]!, rings[k + 1]![j]!, rings[k + 1]![i]!]],
        normal,
        role: 'band',
      });
    }
  }
  if (profile[0]![1] > 1e-9) {
    faces.push({ loops: [[...rings[0]!].reverse()], normal: scale(a, -1), role: 'end' });
  }
  if (profile[profile.length - 1]![1] > 1e-9) {
    faces.push({ loops: [[...rings[rings.length - 1]!]], normal: a, role: 'end' });
  }
  return { verts, faces };
}

export const rod = (a: V3, b: V3, r: number, segments = 16): RigMesh => {
  const d = sub(b, a);
  const L = Math.hypot(d[0], d[1], d[2]);
  return turned(a, d, [[0, r], [L, r]], segments);
};

export const circlePoints = (r: number, n = 32, cx = 0, cy = 0, phase = 0): P2[] =>
  Array.from({ length: n }, (_, i) => [
    cx + r * Math.cos(phase + (2 * Math.PI * i) / n),
    cy + r * Math.sin(phase + (2 * Math.PI * i) / n),
  ]);

export const regularPolygon = (sides: number, r: number, cx = 0, cy = 0, phase = 0): P2[] =>
  Array.from({ length: sides }, (_, i) => {
    const a = phase + (2 * Math.PI * i) / sides;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as P2;
  });

export function roundedRect(w: number, h: number, r: number, cx = 0, cy = 0, cornerSegs = 4): P2[] {
  const cr = Math.max(0, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4));
  const hw = w / 2 - cr;
  const hh = h / 2 - cr;
  if (cr <= 1e-6) {
    return [
      [cx - w / 2, cy - h / 2],
      [cx + w / 2, cy - h / 2],
      [cx + w / 2, cy + h / 2],
      [cx - w / 2, cy + h / 2],
    ];
  }
  const corners: readonly [number, number, number, number][] = [
    [cx + hw, cy + hh, 0, Math.PI / 2],
    [cx - hw, cy + hh, Math.PI / 2, Math.PI],
    [cx - hw, cy - hh, Math.PI, 1.5 * Math.PI],
    [cx + hw, cy - hh, 1.5 * Math.PI, 2 * Math.PI],
  ];
  const out: P2[] = [];
  for (const [ox, oy, a0, a1] of corners) {
    for (let i = 0; i <= cornerSegs; i++) {
      const a = a0 + ((a1 - a0) * i) / cornerSegs;
      out.push([ox + cr * Math.cos(a), oy + cr * Math.sin(a)]);
    }
  }
  return out;
}

function insetLoop(loop: readonly P2[], d: number): P2[] {
  const n = loop.length;
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const prev = loop[(i - 1 + n) % n]!;
    const cur = loop[i]!;
    const next = loop[(i + 1) % n]!;
    const e0x = cur[0] - prev[0];
    const e0y = cur[1] - prev[1];
    const l0 = Math.hypot(e0x, e0y) || 1;
    const e1x = next[0] - cur[0];
    const e1y = next[1] - cur[1];
    const l1 = Math.hypot(e1x, e1y) || 1;
    const n0x = -e0y / l0;
    const n0y = e0x / l0;
    const n1x = -e1y / l1;
    const n1y = e1x / l1;
    const bx = n0x + n1x;
    const by = n0y + n1y;
    const bl = Math.hypot(bx, by);
    if (bl < 1e-6) {
      out.push([cur[0] + n0x * d, cur[1] + n0y * d]);
    } else {
      const ux = bx / bl;
      const uy = by / bl;
      const cosHalf = Math.max(0.35, ux * n0x + uy * n0y);
      const step = Math.min(d / cosHalf, d * 2.2);
      out.push([cur[0] + ux * step, cur[1] + uy * step]);
    }
  }
  return out;
}

export function isConvex(loop: readonly P2[]): boolean {
  const n = loop.length;
  let span = 0;
  for (const p of loop) span = Math.max(span, Math.abs(p[0]), Math.abs(p[1]));
  const tol = 1e-9 * Math.max(1, span * span);
  let sign = 0;
  for (let i = 0; i < n; i++) {
    const a = loop[i]!;
    const b = loop[(i + 1) % n]!;
    const c = loop[(i + 2) % n]!;
    const t = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(t) <= tol) continue;
    if (sign === 0) sign = Math.sign(t);
    else if (Math.sign(t) !== sign) return false;
  }
  return true;
}

export function chamferPlate(pl: RigPlane, outer: readonly P2[], t0: number, t1: number, bevel: number): RigMesh {
  const loop = area2(outer) > 0 ? [...outer] : [...outer].reverse();
  const h = t1 - t0;
  const b = Math.max(0, Math.min(bevel, h * 0.42));
  if (b <= 1e-5) return plate(pl, { outer: loop }, t0, t1);
  const inner = insetLoop(loop, b);
  const n = loop.length;
  const verts: V3[] = [];
  const pushRing = (pts: readonly P2[], t: number) => pts.map(([x, y]) => verts.push(pointOn(pl, x, y, t)) - 1);
  const r0 = pushRing(inner, t0);
  const r1 = pushRing(loop, t0 + b);
  const r2 = pushRing(loop, t1 - b);
  const r3 = pushRing(inner, t1);

  const faces: RigFace[] = [
    { loops: [[...r3]], normal: pl.n, role: 'cap' },
    { loops: [[...r0].reverse()], normal: scale(pl.n, -1), role: 'cap' },
  ];
  const quadNormal = (a: number, bIdx: number, c: number): V3 =>
    unit(cross(sub(verts[bIdx]!, verts[a]!), sub(verts[c]!, verts[a]!)));
  const connect = (lo: number[], hi: number[], role: FaceRole) => {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const q = [lo[i]!, lo[j]!, hi[j]!, hi[i]!];
      faces.push({ loops: [q], normal: quadNormal(q[0]!, q[1]!, q[2]!), role });
    }
  };
  let at = faces.length;
  connect(r0, r1, 'wall');
  for (const f of faces.slice(at)) f.bevel = 'low';
  connect(r1, r2, 'wall');
  at = faces.length;
  connect(r2, r3, 'wall');
  for (const f of faces.slice(at)) f.bevel = 'high';
  return isConvex(loop) ? { verts, faces } : { verts, faces, sort: 'face' };
}

// ---------------------------------------------------------------- Baked OKLab Drawing

export type RigFinish = 'metal' | 'satin' | 'glass' | 'matte';

export interface RigLook {
  material: string;
  finish?: RigFinish;
  shine?: boolean;
  crease?: number;
  sort?: FaceSort;
  recede?: number;
  stageHex?: string;
}

export function keyLight(ax: RigAxes): V3 {
  return unit(add(add(scale(ax.up, 0.72), scale(ax.right, -0.45)), scale(ax.toward, 0.55)));
}

export function rimLight(ax: RigAxes): V3 {
  return unit(add(add(scale(ax.right, 0.78), scale(ax.up, -0.25)), scale(ax.toward, -0.35)));
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

export function studioShade(normal: V3, light: V3, rim: V3, toward: V3, finish: RigFinish = 'satin'): number {
  const n = unit(normal);
  const key = Math.max(0, dot(n, light));
  const bounce = Math.max(0, dot(n, rim)) * (1 - key);
  const half = unit(add(light, toward));
  const nh = Math.max(0, dot(n, half));
  let ambient: number;
  let diffuse: number;
  let rimGain: number;
  let specGain: number;
  let specExp: number;
  switch (finish) {
    case 'metal':
      ambient = 0.15; diffuse = 0.85; rimGain = 0.06; specGain = 0.22; specExp = 20;
      break;
    case 'glass':
      ambient = 0.16; diffuse = 0.80; rimGain = 0.08; specGain = 0.28; specExp = 24;
      break;
    case 'matte':
      ambient = 0.16; diffuse = 0.84; rimGain = 0.02; specGain = 0; specExp = 1;
      break;
    default:
      ambient = 0.16; diffuse = 0.84; rimGain = 0.02; specGain = 0.03; specExp = 22;
      break;
  }
  const spec = specGain > 0 ? specGain * Math.pow(nh, specExp) : 0;
  return clamp(ambient + diffuse * key + rimGain * bounce + spec, 0.12, 1);
}

/**
 * Draws a 3D mesh to crisp orthographic SVG using pure-TS baked OKLab `#RRGGBB` hex fills.
 */
export function drawMesh(mesh: RigMesh, cam: RigCamera, look: RigLook): string {
  const finish: RigFinish = look.finish ?? (look.shine ? 'metal' : look.material === 'glass' ? 'glass' : 'satin');
  const ax = axesOf(cam.azimuth, cam.elevation);
  const light = keyLight(ax);
  const rim = rimLight(ax);
  const half = unit(add(light, ax.toward));
  const pts = mesh.verts.map((v) => screenOf(cam, v, ax));
  const z = mesh.verts.map((v) => nearness(cam, v, ax));
  const seen = mesh.faces.map((f) => dot(f.normal, ax.toward) > 1e-6);
  const shade = mesh.faces.map((f) => Math.round(studioShade(f.normal, light, rim, ax.toward, finish) * 28) / 28);
  const seenCaps = mesh.faces.filter((f, i) => seen[i] && f.role === 'cap');
  const tier = mesh.faces.map((f) =>
    f.role === 'cap' ? 2 : f.bevel && seenCaps.some((c) => dot(c.normal, f.normal) > 0) ? 1 : 0,
  );
  const depth = (i: number) => {
    const l = mesh.faces[i]!.loops[0]!;
    return l.reduce((s, k) => s + z[k]!, 0) / l.length + (mesh.faces[i]!.role === 'cap' ? 1e3 : 0);
  };
  const order = mesh.faces.map((_, i) => i).filter((i) => seen[i]);
  order.sort((a, b) => depth(a) - depth(b));

  const sort = look.sort ?? mesh.sort ?? 'bucket';
  const single = (i: number) => mesh.faces[i]!.loops.length === 1;
  const groups: number[][] = [];
  if (sort === 'face') {
    order.sort((a, b) => tier[a]! - tier[b]! || depth(a) - depth(b));
    for (const i of order) {
      const g = groups[groups.length - 1];
      const j = g?.[g.length - 1];
      if (
        g &&
        j !== undefined &&
        single(i) &&
        single(j) &&
        tier[i] === tier[j] &&
        shade[i] === shade[j] &&
        mesh.faces[i]!.role === mesh.faces[j]!.role &&
        mesh.faces[i]!.role !== 'end'
      ) {
        g.push(i);
      } else {
        groups.push([i]);
      }
    }
  } else {
    const tail: number[][] = [];
    for (const t of [0, 1]) {
      const buckets = new Map<number, { faces: number[]; depth: number }>();
      for (const i of order) {
        const f = mesh.faces[i]!;
        if (f.role === 'cap' || f.role === 'end' || !single(i)) {
          if (t === 0) tail.push([i]);
          continue;
        }
        if (tier[i] !== t) continue;
        const bk = buckets.get(shade[i]!) ?? { faces: [], depth: 0 };
        bk.faces.push(i);
        bk.depth += depth(i);
        buckets.set(shade[i]!, bk);
      }
      for (const [, bk] of [...buckets].sort(
        (x, y) => x[1].depth / x[1].faces.length - y[1].depth / y[1].faces.length,
      )) {
        groups.push(bk.faces);
      }
    }
    groups.push(...tail);
  }

  const pair = resolveRigMaterialPair(look.material);
  const stageHex = look.stageHex ?? STUDIO_BACKDROPS.light;
  const rec = clamp(look.recede ?? 0, 0, 1);
  const litHex = rec > 0 ? mixOklabHex(pair.lit, stageHex, 1 - rec) : pair.lit;
  const darkHex = rec > 0 ? mixOklabHex(pair.dark, stageHex, 1 - rec) : pair.dark;
  const inkHex = rec > 0 ? mixOklabHex('#1b1b19', stageHex, 1 - rec) : '#1b1b19';

  const faceSvg = (g: number[]): string => {
    const f0 = mesh.faces[g[0]!]!;
    const s = shade[g[0]!]!;
    const fillHex = mixOklabHex(litHex, darkHex, s);
    if (g.length === 1 && (f0.role === 'cap' || f0.role === 'end' || f0.loops.length > 1)) {
      return `<path fill="${fillHex}" stroke="none" fill-rule="evenodd" d="${f0.loops.map((l) => pathThrough(l.map((k) => pts[k]!))).join('')}"/>`;
    }
    let d = '';
    for (const i of g) {
      const l = mesh.faces[i]!.loops[0]!.map((k) => pts[k]!);
      d += pathThrough(area2(l) < 0 ? [...l].reverse() : l);
    }
    return `<path fill="${fillHex}" stroke="none" d="${d}"/>`;
  };

  const cosCrease = Math.cos(((look.crease ?? 28) * Math.PI) / 180);
  const edges = new Map<string, number[]>();
  mesh.faces.forEach((f, i) => {
    for (const l of f.loops) {
      for (let k = 0; k < l.length; k++) {
        const a = l[k]!;
        const b = l[(k + 1) % l.length]!;
        const key = a < b ? `${a}|${b}` : `${b}|${a}`;
        const list = edges.get(key);
        if (list) list.push(i);
        else edges.set(key, [i]);
      }
    }
  });

  const groupOf = new Map<number, number>();
  groups.forEach((g, k) => g.forEach((i) => groupOf.set(i, k)));
  const perGroup = sort === 'face';
  const glossy = finish === 'metal' || finish === 'glass' || Boolean(look.shine);
  const lines = Array.from({ length: perGroup ? groups.length : 1 }, () => ({
    sil: '',
    crease: '',
    shine: '',
  }));

  for (const [key, fs] of edges) {
    const nSeen = fs.filter((i) => seen[i]).length;
    if (!nSeen) continue;
    const at = lines[perGroup ? Math.max(...fs.filter((i) => seen[i]).map((i) => groupOf.get(i)!)) : 0]!;
    const [a, b] = key.split('|').map(Number) as [number, number];
    const seg = `M${n1(pts[a]![0])} ${n1(pts[a]![1])}L${n1(pts[b]![0])} ${n1(pts[b]![1])}`;
    const isSil = nSeen < fs.length || fs.length === 1;
    const isCrease = !isSil && fs.length === 2 && dot(mesh.faces[fs[0]!]!.normal, mesh.faces[fs[1]!]!.normal) < cosCrease;
    if (isSil) at.sil += seg;
    else if (isCrease) at.crease += seg;
    if (
      glossy &&
      fs.some((i) => seen[i] && mesh.faces[i]!.role !== 'cap' && mesh.faces[i]!.role !== 'end' && dot(mesh.faces[i]!.normal, half) > 0.93)
    ) {
      at.shine += seg;
    }
  }

  const lineSvg = (l: { sil: string; crease: string; shine: string }) =>
    `${l.crease ? `<path fill="none" stroke="${inkHex}" stroke-width="0.65" stroke-opacity="0.58" stroke-linecap="round" stroke-linejoin="round" d="${l.crease}"/>` : ''}` +
    `${l.shine ? `<path fill="none" stroke="#ffffff" stroke-width="1.15" stroke-opacity="${(0.88 - rec * 0.6).toFixed(2)}" stroke-linecap="round" d="${l.shine}"/>` : ''}` +
    `${l.sil ? `<path fill="none" stroke="${inkHex}" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" data-vz-stroke="primary" d="${l.sil}"/>` : ''}`;

  let body = '';
  if (perGroup) groups.forEach((g, k) => (body += faceSvg(g) + lineSvg(lines[k]!)));
  else body = groups.map(faceSvg).join('') + lineSvg(lines[0]!);
  return `<g class="rig-solid">${body}</g>`;
}

export function contactShadow(mesh: RigMesh, cam: RigCamera, offset: V3, shadowHex = '#16181c'): string {
  const ax = axesOf(cam.azimuth, cam.elevation);
  const pts: P2[] = mesh.verts.map((v) => screenOf(cam, add(v, offset), ax));
  return `<path fill="${shadowHex}" fill-opacity="0.16" stroke="none" d="${pathThrough(convexOutline(pts))}"/>`;
}

export function linesOn(
  cam: RigCamera,
  segments: readonly (readonly [V3, V3])[],
  strokeHex: string,
  strokeWidth = 0.7,
  strokeOpacity = 0.45,
): string {
  const ax = axesOf(cam.azimuth, cam.elevation);
  const d = segments.map(([a, b]) => pathThrough([screenOf(cam, a, ax), screenOf(cam, b, ax)], false)).join('');
  return d
    ? `<path fill="none" stroke="${strokeHex}" stroke-width="${strokeWidth}" stroke-opacity="${strokeOpacity}" stroke-linecap="round" d="${d}"/>`
    : '';
}

// ---------------------------------------------------------------- Architectural Concept Primitives

const Z_UP: V3 = [0, 0, 1];
const X_DIR: V3 = [1, 0, 0];
export const floorPlane = (z = 0, ox = 0, oy = 0): RigPlane => planeOf([ox, oy, z], Z_UP, X_DIR);

export function shadowVector(cam: RigCamera, dist = 2.6): V3 {
  return scale(keyLight(axesOf(cam.azimuth, cam.elevation)), -dist);
}

export function samplePath(pts: readonly V3[], u: number): { point: V3; dir: V3 } {
  if (pts.length < 2) return { point: pts[0] ?? [0, 0, 0], dir: [1, 0, 0] };
  const segs: number[] = [];
  let total = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const d = sub(pts[i + 1]!, pts[i]!);
    const L = Math.hypot(d[0], d[1], d[2]);
    segs.push(L);
    total += L;
  }
  const target = clamp(u, 0, 1) * total;
  let acc = 0;
  for (let i = 0; i < segs.length; i++) {
    const L = segs[i]!;
    if (acc + L >= target - 1e-9 || i === segs.length - 1) {
      const f = L > 1e-9 ? clamp((target - acc) / L, 0, 1) : 0;
      const a = pts[i]!;
      const b = pts[i + 1]!;
      const d = sub(b, a);
      const inv = 1 / (L || 1);
      return {
        point: [a[0] + d[0] * f, a[1] + d[1] * f, a[2] + d[2] * f],
        dir: [d[0] * inv, d[1] * inv, d[2] * inv],
      };
    }
    acc += L;
  }
  return { point: pts[pts.length - 1]!, dir: [1, 0, 0] };
}

export function deckTier(
  cam: RigCamera,
  o: {
    center: V3;
    w: number;
    d: number;
    thickness?: number;
    bevel?: number;
    corner?: number;
    material?: string;
    gridStep?: number;
    standoffs?: boolean;
    standoffH?: number;
    stageHex?: string;
  },
): string {
  const th = o.thickness ?? 3.6;
  const bev = o.bevel ?? 0.9;
  const r = o.corner ?? 4.5;
  const pl = floorPlane(o.center[2] - th, o.center[0], o.center[1]);
  const slab = chamferPlate(pl, roundedRect(o.w, o.d, r, 0, 0, 4), 0, th, bev);
  let out = contactShadow(slab, cam, shadowVector(cam, 3.0));
  if (o.standoffs) {
    const sh = o.standoffH ?? 16;
    const ox = o.w / 2 - 7;
    const oy = o.d / 2 - 7;
    for (const [sx, sy] of [[-ox, -oy], [ox, -oy], [-ox, oy], [ox, oy]] as const) {
      const p0: V3 = [o.center[0] + sx, o.center[1] + sy, o.center[2] - th - sh];
      const p1: V3 = [o.center[0] + sx, o.center[1] + sy, o.center[2] - th];
      out += drawMesh(rod(p0, p1, 1.3, 12), cam, { material: 'steel', shine: true, stageHex: o.stageHex });
    }
  }
  out += drawMesh(slab, cam, { material: o.material ?? 'frame', shine: false, crease: 26, stageHex: o.stageHex });
  if (o.gridStep && o.gridStep > 0) {
    const segs: [V3, V3][] = [];
    const zTop = o.center[2] + 0.05;
    const hw = o.w / 2 - bev - 3;
    const hd = o.d / 2 - bev - 3;
    for (let x = -Math.floor(hw / o.gridStep) * o.gridStep; x <= hw; x += o.gridStep) {
      segs.push([[o.center[0] + x, o.center[1] - hd, zTop], [o.center[0] + x, o.center[1] + hd, zTop]]);
    }
    for (let y = -Math.floor(hd / o.gridStep) * o.gridStep; y <= hd; y += o.gridStep) {
      segs.push([[o.center[0] - hw, o.center[1] + y, zTop], [o.center[0] + hw, o.center[1] + y, zTop]]);
    }
    out += linesOn(cam, segs, '#1b1b19', 0.55, 0.16);
  }
  return out;
}

export function hubChassis(
  cam: RigCamera,
  base: V3,
  o: { r?: number; h?: number; material?: string; bezelMaterial?: string; coreMaterial?: string; phase?: number; stageHex?: string } = {},
): string {
  const r = o.r ?? 17;
  const h = o.h ?? 11;
  const pl = floorPlane(base[2], base[0], base[1]);
  const body = chamferPlate(pl, regularPolygon(8, r, 0, 0, Math.PI / 8), 0, h, 1.8);
  const collar = turned(add(base, [0, 0, h]), Z_UP, [[0, r * 0.7], [1.4, r * 0.7], [2.4, r * 0.58], [2.4, r * 0.44]], 24);
  const dome = turned(add(base, [0, 0, h + 1.0]), Z_UP, [[0, r * 0.43], [1.8, r * 0.43], [2.8, r * 0.3], [3.0, 0.2]], 22);
  const ticks: [V3, V3][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ticks.push([
      add(base, [Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, h + 0.1]),
      add(base, [Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88, h + 0.1]),
    ]);
  }
  const ph = o.phase ?? 0;
  const needle: [V3, V3][] = [[
    add(base, [0, 0, h + 4.1]),
    add(base, [Math.cos(ph) * r * 0.52, Math.sin(ph) * r * 0.52, h + 4.1]),
  ]];
  return (
    contactShadow(body, cam, shadowVector(cam, 2.8)) +
    drawMesh(body, cam, { material: o.material ?? 'obsidian', shine: true, stageHex: o.stageHex }) +
    linesOn(cam, ticks, '#1b1b19', 0.7, 0.55) +
    drawMesh(collar, cam, { material: o.bezelMaterial ?? 'alloy', shine: true, stageHex: o.stageHex }) +
    drawMesh(dome, cam, { material: o.coreMaterial ?? 'cobalt', shine: true, stageHex: o.stageHex }) +
    linesOn(cam, needle, STUDIO_SEMANTIC_ACCENTS.orange, 2.1, 0.95)
  );
}

export function agentBlade(
  cam: RigCamera,
  base: V3,
  o: { w?: number; d?: number; h?: number; material?: string; hoodMaterial?: string; beaconMaterial?: string; fins?: number; stageHex?: string } = {},
): string {
  const w = o.w ?? 26;
  const d = o.d ?? 18;
  const h = o.h ?? 9;
  const plinth = chamferPlate(floorPlane(base[2], base[0], base[1]), roundedRect(w, d, 2.8), 0, 2.6, 0.6);
  const hood = chamferPlate(floorPlane(base[2] + 2.6, base[0], base[1]), roundedRect(w - 2.6, d - 2.6, 2.2), 0, h - 2.6, 1.3);
  const beacon = turned(add(base, [-w * 0.28, 0, h]), Z_UP, [[0, 3.1], [0.9, 3.1], [1.9, 2.5], [2.2, 0.2]], 20);
  const fins = o.fins ?? 4;
  const ribs: [V3, V3][] = [];
  for (let i = 0; i < fins; i++) {
    const u = (i / Math.max(1, fins - 1)) * 2 - 1;
    const x = base[0] + w * 0.04 + u * (w * 0.24);
    ribs.push([[x, base[1] - d * 0.28, base[2] + h + 0.05], [x, base[1] + d * 0.28, base[2] + h + 0.05]]);
  }
  return (
    contactShadow(plinth, cam, shadowVector(cam, 2.4)) +
    drawMesh(plinth, cam, { material: o.material ?? 'slate', shine: false, stageHex: o.stageHex }) +
    drawMesh(hood, cam, { material: o.hoodMaterial ?? 'ceramic', shine: true, stageHex: o.stageHex }) +
    linesOn(cam, ribs, '#1b1b19', 0.7, 0.5) +
    drawMesh(beacon, cam, { material: o.beaconMaterial ?? 'cobalt', shine: true, stageHex: o.stageHex })
  );
}

export function waferStack(
  cam: RigCamera,
  base: V3,
  o: { count: number; capCount: number; w?: number; d?: number; sliceH?: number; gap?: number; material?: string; overMaterial?: string; stageHex?: string },
): string {
  const w = o.w ?? 12;
  const d = o.d ?? 12;
  const sh = o.sliceH ?? 2.0;
  const gap = o.gap ?? 0.7;
  const pitch = sh + gap;
  const tray = chamferPlate(floorPlane(base[2], base[0], base[1]), roundedRect(w + 2.4, d + 2.4, 1.8), 0, 1.8, 0.45);
  const capZ = base[2] + 1.8 + o.capCount * pitch;
  const postH = Math.max(capZ - base[2] + 2.5, 1.8 + o.count * pitch + 1.5);
  const postAt = add(base, [-(w / 2 + 2.6), 0, 0]);
  const post = rod(postAt, add(postAt, [0, 0, postH]), 0.85, 10);
  const collar = turned(add(postAt, [0, 0, capZ - base[2] - 0.7]), Z_UP, [[0, 1.8], [1.4, 1.8]], 14);

  let out =
    contactShadow(tray, cam, shadowVector(cam, 1.8)) +
    drawMesh(tray, cam, { material: 'steel', shine: false, stageHex: o.stageHex }) +
    drawMesh(post, cam, { material: 'alloy', shine: true, stageHex: o.stageHex }) +
    drawMesh(collar, cam, { material: 'ruby', shine: true, stageHex: o.stageHex });

  for (let i = 0; i < o.count; i++) {
    const z = base[2] + 1.9 + i * pitch;
    const mat = i >= o.capCount ? (o.overMaterial ?? 'ruby') : (o.material ?? 'cobalt');
    const wafer = chamferPlate(floorPlane(z, base[0], base[1]), roundedRect(w, d, 1.4), 0, sh, 0.35);
    out += drawMesh(wafer, cam, { material: mat, shine: true, crease: 35, stageHex: o.stageHex });
  }
  return out;
}

export function portValve(
  cam: RigCamera,
  base: V3,
  o: { r?: number; h?: number; bodyMaterial?: string; collarMaterial?: string; capMaterial?: string; stageHex?: string } = {},
): string {
  const r = o.r ?? 8.5;
  const h = o.h ?? 9;
  const flangeZ = Math.min(1.8, h * 0.25);
  const flangeH = 0.9;
  const lowerBody = turned(base, Z_UP, [[0, r], [flangeZ, r]], 22);
  const upperBody = turned(
    add(base, [0, 0, flangeZ + flangeH * 0.65]),
    Z_UP,
    [[0, r * 0.78], [Math.max(0.8, h - flangeZ - flangeH * 0.65 - 1.5), r * 0.78], [Math.max(1.2, h - flangeZ - flangeH * 0.65 - 0.8), r * 0.9], [Math.max(1.6, h - flangeZ - flangeH * 0.65), r * 0.9]],
    22,
  );
  const cap = turned(add(base, [0, 0, h]), Z_UP, [[0, r * 0.62], [1.4, r * 0.62], [2.2, r * 0.45], [2.4, 0.2]], 20);
  const flange = plate(
    floorPlane(base[2] + flangeZ, base[0], base[1]),
    { outer: circlePoints(r * 1.06, 22), holes: [circlePoints(r * 0.74, 18)] },
    0,
    flangeH,
  );
  return (
    contactShadow(lowerBody, cam, shadowVector(cam, 2.0)) +
    drawMesh(lowerBody, cam, { material: o.bodyMaterial ?? 'steel', shine: true, stageHex: o.stageHex }) +
    drawMesh(flange, cam, { material: o.collarMaterial ?? 'brass', shine: true, stageHex: o.stageHex }) +
    drawMesh(upperBody, cam, { material: o.bodyMaterial ?? 'steel', shine: true, stageHex: o.stageHex }) +
    drawMesh(cap, cam, { material: o.capMaterial ?? 'amber', shine: true, stageHex: o.stageHex })
  );
}

export function vaultCore(
  cam: RigCamera,
  base: V3,
  o: { r?: number; h?: number; material?: string; capMaterial?: string; stageHex?: string } = {},
): string {
  const r = o.r ?? 13;
  const h = o.h ?? 13;
  const prof: P2[] = [
    [0, r], [2.2, r], [2.6, r * 0.88], [5.4, r * 0.88], [5.8, r * 0.96],
    [8.6, r * 0.96], [9.0, r * 0.86], [h - 1.4, r * 0.86], [h, r * 0.76],
  ];
  const body = turned(base, Z_UP, prof, 24);
  const seal = turned(add(base, [0, 0, h]), Z_UP, [[0, r * 0.56], [1.6, r * 0.56], [2.2, r * 0.42]], 20);
  return (
    contactShadow(body, cam, shadowVector(cam, 2.4)) +
    drawMesh(body, cam, { material: o.material ?? 'alloy', shine: true, stageHex: o.stageHex }) +
    drawMesh(seal, cam, { material: o.capMaterial ?? 'teal', shine: true, stageHex: o.stageHex })
  );
}

export function conduitSvg(
  cam: RigCamera,
  pts: readonly V3[],
  opts: { active?: boolean; tone?: string; stageHex?: string } = {},
): string {
  const ax = axesOf(cam.azimuth, cam.elevation);
  const spts = pts.map((p) => screenOf(cam, p, ax));
  const d = pathThrough(spts, false);
  const toneColorMap: Record<string, string> = {
    cobalt: STUDIO_SEMANTIC_ACCENTS.cobalt,
    orange: STUDIO_SEMANTIC_ACCENTS.orange,
    subject: STUDIO_SEMANTIC_ACCENTS.orange,
    teal: STUDIO_SEMANTIC_ACCENTS.forest,
    forest: STUDIO_SEMANTIC_ACCENTS.forest,
    amber: STUDIO_SEMANTIC_ACCENTS.amber,
    ruby: STUDIO_SEMANTIC_ACCENTS.crimson,
    crimson: STUDIO_SEMANTIC_ACCENTS.crimson,
  };
  const activeHex = toneColorMap[opts.tone ?? 'cobalt'] ?? STUDIO_SEMANTIC_ACCENTS.cobalt;
  const outerStroke = mixOklabHex('#1b1b19', opts.stageHex ?? STUDIO_BACKDROPS.light, opts.active ? 0.34 : 0.2);
  const innerStroke = opts.active ? activeHex : mixOklabHex('#1b1b19', opts.stageHex ?? STUDIO_BACKDROPS.light, 0.4);
  const dash = opts.active && (opts.tone === 'ruby' || opts.tone === 'crimson') ? ' stroke-dasharray="6 4"' : '';
  return (
    `<path fill="none" stroke="${outerStroke}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>` +
    `<path fill="none" stroke="${innerStroke}" stroke-width="${opts.active ? '2.4' : '1.4'}"${dash} stroke-linecap="round" stroke-linejoin="round" data-vz-stroke="primary" d="${d}"/>`
  );
}

export function shuttleSvg(cam: RigCamera, at: V3, opts: { r?: number; h?: number; material?: string; stageHex?: string } = {}): string {
  const r = opts.r ?? 3.6;
  const h = opts.h ?? 3.2;
  const mesh = chamferPlate(floorPlane(at[2] - h / 2, at[0], at[1]), regularPolygon(6, r, 0, 0, 0), 0, h, 0.9);
  return contactShadow(mesh, cam, shadowVector(cam, 1.5)) + drawMesh(mesh, cam, { material: opts.material ?? 'subject', shine: true, stageHex: opts.stageHex });
}

function renderInspectorOverlay(
  inspector: NonNullable<IsometricDiagramSpec['inspector']>,
  box: RigBox,
  themeMode: StudioThemeMode,
): string {
  const isDark = themeMode === 'dark';
  const stageHex = STUDIO_BACKDROPS[themeMode];
  const ink = isDark ? '#f2f2ef' : '#16171a';
  const muted = isDark ? '#9ea3b0' : '#5b5e66';
  const cardBg = isDark ? '#181c24' : '#fbfaf6';
  const border = isDark ? '#323846' : '#c9c6bc';
  const ghostBg = isDark ? '#232834' : '#ebe9e2';

  const { x, y, w, h } = box;
  const hdrH = 34;
  const parts: string[] = [
    `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="10" fill="${cardBg}" stroke="${border}" stroke-width="1.2"/>`,
    `<line x1="${n1(x)}" y1="${n1(y + hdrH)}" x2="${n1(x + w)}" y2="${n1(y + hdrH)}" stroke="${border}" stroke-width="1"/>`,
    `<text x="${n1(x + 12)}" y="${n1(y + 22)}" font-family="system-ui, sans-serif" font-size="11.5" font-weight="700" fill="${ink}">${escapeHtml(inspector.title)}</text>`,
  ];
  if (inspector.subtitle) {
    parts.push(
      `<text x="${n1(x + w - 12)}" y="${n1(y + 22)}" text-anchor="end" font-family="ui-monospace, Consolas, monospace" font-size="10" fill="${muted}">${escapeHtml(inspector.subtitle)}</text>`,
    );
  }

  const innerY = y + hdrH + 12;
  const innerH = h - hdrH - 20;

  if (inspector.gantt) {
    const g = inspector.gantt;
    const labelW = Math.min(82, w * 0.3);
    const plotX = x + labelW;
    const plotW = w - labelW - 14;
    const rowH = innerH / Math.max(1, g.lanes.length);
    const barH = Math.min(18, rowH * 0.56);
    const sx = (t: number) => plotX + (clamp(t, 0, g.tMax) / Math.max(1e-6, g.tMax)) * plotW;
    const kindColors: Record<string, string> = {
      think: STUDIO_SEMANTIC_ACCENTS.cobalt,
      tool: STUDIO_SEMANTIC_ACCENTS.amber,
      retry: STUDIO_SEMANTIC_ACCENTS.crimson,
      verify: STUDIO_SEMANTIC_ACCENTS.forest,
      synth: STUDIO_SEMANTIC_ACCENTS.orange,
    };
    g.lanes.forEach((lane, i) => {
      const cy = innerY + (i + 0.5) * rowH;
      parts.push(`<text x="${n1(plotX - 8)}" y="${n1(cy + 4)}" text-anchor="end" font-family="system-ui, sans-serif" font-size="10.5" fill="${ink}">${escapeHtml(lane.name)}</text>`);
      for (const seg of lane.segments) {
        const x0 = sx(seg.t0);
        const x1 = sx(seg.t1);
        const bw = Math.max(4, x1 - x0);
        parts.push(`<rect x="${n1(x0)}" y="${n1(cy - barH / 2)}" width="${n1(bw)}" height="${n1(barH)}" rx="3" fill="${ghostBg}" stroke="${border}" stroke-width="0.7"/>`);
        if (g.tNow > seg.t0) {
          const fw = Math.max(3, sx(Math.min(g.tNow, seg.t1)) - x0);
          const col = mixOklabHex(kindColors[seg.kind] ?? STUDIO_SEMANTIC_ACCENTS.cobalt, stageHex, 0.85);
          parts.push(`<rect x="${n1(x0)}" y="${n1(cy - barH / 2)}" width="${n1(fw)}" height="${n1(barH)}" rx="3" fill="${col}"/>`);
        }
      }
    });
    const px = sx(g.tNow);
    parts.push(`<line x1="${n1(px)}" y1="${n1(innerY - 4)}" x2="${n1(px)}" y2="${n1(innerY + innerH)}" stroke="${STUDIO_SEMANTIC_ACCENTS.orange}" stroke-width="1.6"/>`);
  } else if (inspector.budget) {
    const b = inspector.budget;
    const labelW = Math.min(82, w * 0.3);
    const valW = 46;
    const plotX = x + labelW;
    const plotW = Math.max(30, w - labelW - valW - 10);
    const rowH = innerH / Math.max(1, b.rows.length);
    const barH = Math.min(16, rowH * 0.55);
    const sx = (v: number) => plotX + (clamp(v, 0, b.maxScale) / Math.max(1e-6, b.maxScale)) * plotW;
    const capX = sx(b.cap);
    parts.push(`<line x1="${n1(capX)}" y1="${n1(innerY)}" x2="${n1(capX)}" y2="${n1(innerY + innerH)}" stroke="${STUDIO_SEMANTIC_ACCENTS.crimson}" stroke-width="1.3" stroke-dasharray="4 3"/>`);
    const toneMap: Record<string, string> = {
      cobalt: STUDIO_SEMANTIC_ACCENTS.cobalt,
      teal: STUDIO_SEMANTIC_ACCENTS.forest,
      amber: STUDIO_SEMANTIC_ACCENTS.amber,
      ruby: STUDIO_SEMANTIC_ACCENTS.crimson,
      subject: STUDIO_SEMANTIC_ACCENTS.orange,
    };
    b.rows.forEach((row, i) => {
      const cy = innerY + (i + 0.5) * rowH;
      const over = row.value > b.cap;
      const col = over ? STUDIO_SEMANTIC_ACCENTS.crimson : (toneMap[row.tone ?? 'cobalt'] ?? STUDIO_SEMANTIC_ACCENTS.cobalt);
      const fw = Math.max(0, sx(row.value) - plotX);
      parts.push(`<text x="${n1(plotX - 8)}" y="${n1(cy + 4)}" text-anchor="end" font-family="system-ui, sans-serif" font-size="10.5" fill="${ink}">${escapeHtml(row.label)}</text>`);
      parts.push(`<rect x="${n1(plotX)}" y="${n1(cy - barH / 2)}" width="${n1(plotW)}" height="${n1(barH)}" rx="3" fill="${ghostBg}"/>`);
      if (fw > 1) parts.push(`<rect x="${n1(plotX)}" y="${n1(cy - barH / 2)}" width="${n1(fw)}" height="${n1(barH)}" rx="3" fill="${col}"/>`);
      parts.push(`<text x="${n1(plotX + plotW + 6)}" y="${n1(cy + 4)}" font-family="ui-monospace, Consolas, monospace" font-size="10" font-weight="600" fill="${over ? STUDIO_SEMANTIC_ACCENTS.crimson : muted}">${escapeHtml(`${row.value}${b.unit ?? ''}`)}</text>`);
    });
  }

  return `<g class="vz-inspector">${parts.join('')}</g>`;
}

/**
 * Renders a declarative 2.5D Isometric Architectural diagram to self-contained inline SVG
 * with pure-TS baked OKLab `#RRGGBB` shading (zero `color-mix(in oklab)`).
 */
export function renderIsometricDiagramSvg(
  spec: IsometricDiagramSpec,
  themeMode: StudioThemeMode = 'light',
): string {
  const width = 960;
  const height = 460;
  const stageHex = STUDIO_BACKDROPS[themeMode];
  const inkHex = themeMode === 'dark' ? '#f2f2ef' : '#16171a';
  const labelBg = themeMode === 'dark' ? '#1a1e27' : '#fbfaf6';
  const labelStroke = themeMode === 'dark' ? '#363d4d' : '#c9c6bc';

  const azimuth = spec.azimuth ?? 236;
  const elevation = spec.elevation ?? 26;

  // Collect world bounding points to auto-fit camera cleanly
  const bounds: V3[] = [];
  for (const t of spec.tiers ?? []) {
    const hw = t.w / 2;
    const hd = t.d / 2;
    const z = t.center[2];
    bounds.push(
      [t.center[0] - hw, t.center[1] - hd, z - (t.thickness ?? 3.6)],
      [t.center[0] + hw, t.center[1] + hd, z + 6],
    );
  }
  for (const h of spec.hubs ?? []) {
    const r = h.r ?? 17;
    bounds.push([h.at[0] - r, h.at[1] - r, h.at[2]], [h.at[0] + r, h.at[1] + r, h.at[2] + (h.h ?? 11) + 6]);
  }
  for (const b of spec.blades ?? []) {
    const hw = (b.w ?? 26) / 2;
    const hd = (b.d ?? 18) / 2;
    bounds.push([b.at[0] - hw, b.at[1] - hd, b.at[2]], [b.at[0] + hw, b.at[1] + hd, b.at[2] + (b.h ?? 9) + 4]);
  }
  for (const w of spec.wafers ?? []) {
    const hw = (w.w ?? 12) / 2 + 4;
    const hd = (w.d ?? 12) / 2 + 2;
    const zh = Math.max(w.count, w.capCount) * 2.8 + 6;
    bounds.push([w.at[0] - hw, w.at[1] - hd, w.at[2]], [w.at[0] + hw, w.at[1] + hd, w.at[2] + zh]);
  }
  for (const v of spec.valves ?? []) {
    const r = v.r ?? 8.5;
    bounds.push([v.at[0] - r, v.at[1] - r, v.at[2]], [v.at[0] + r, v.at[1] + r, v.at[2] + (v.h ?? 9) + 4]);
  }
  for (const v of spec.vaults ?? []) {
    const r = v.r ?? 13;
    bounds.push([v.at[0] - r, v.at[1] - r, v.at[2]], [v.at[0] + r, v.at[1] + r, v.at[2] + (v.h ?? 13) + 4]);
  }
  for (const c of spec.conduits ?? []) {
    for (const p of c.points) bounds.push(p);
  }
  if (bounds.length === 0) {
    bounds.push([-40, -30, 0], [40, 30, 30]);
  }

  const hasInspector = Boolean(spec.inspector);
  const rigBox: RigBox = hasInspector
    ? { x: 26, y: 24, w: width - 310, h: height - 56 }
    : { x: 40, y: 24, w: width - 80, h: height - 56 };
  const cam = fitCamera(bounds, rigBox, azimuth, elevation);
  const ax = axesOf(cam.azimuth, cam.elevation);

  interface PendingLabel {
    id: string;
    text: string;
    x: number;
    y: number;
    w: number;
    h: number;
  }
  const pendingLabels: PendingLabel[] = [];
  const queueLabel = (id: string, worldPt: V3, text: string | undefined): void => {
    if (!text) return;
    const [sx, sy] = screenOf(cam, worldPt, ax);
    const padW = Math.max(46, text.length * 6.8 + 16);
    const maxRight = hasInspector ? width - 284 : width - 8;
    const ly = Math.max(16, Math.min(height - 14, sy));
    const lx = Math.max(padW / 2 + 8, Math.min(maxRight - padW / 2, sx));
    pendingLabels.push({ id, text, x: lx, y: ly, w: padW, h: 20 });
  };

  interface DrawItem {
    zBand: number;
    layerOrder: number; // 0 = tier slab, 1 = conduit, 2 = solid object resting on slab
    depth: number;
    svg: string;
  }

  const allDrawItems: DrawItem[] = [];

  for (const t of spec.tiers ?? []) {
    queueLabel(t.id, [t.center[0] - t.w * 0.48, t.center[1] + t.d * 0.48, t.center[2] + 2], t.label);
    allDrawItems.push({
      zBand: t.center[2],
      layerOrder: 0,
      depth: nearness(cam, t.center, ax),
      svg: `<g class="vz-part" data-vz-id="${escapeHtml(t.id)}" data-vz-kind="deckTier">${deckTier(cam, {
        ...t,
        stageHex,
      })}</g>`,
    });
  }

  for (const h of spec.hubs ?? []) {
    queueLabel(h.id, [h.at[0], h.at[1], h.at[2] + (h.h ?? 11) + 9], h.label);
    allDrawItems.push({
      zBand: h.at[2],
      layerOrder: 2,
      depth: nearness(cam, h.at, ax),
      svg: `<g class="vz-part" data-vz-id="${escapeHtml(h.id)}" data-vz-kind="hubChassis">${hubChassis(cam, h.at, { ...h, stageHex })}</g>`,
    });
  }
  for (const b of spec.blades ?? []) {
    queueLabel(b.id, [b.at[0], b.at[1], b.at[2] + (b.h ?? 9) + 8], b.label);
    allDrawItems.push({
      zBand: b.at[2],
      layerOrder: 2,
      depth: nearness(cam, b.at, ax),
      svg: `<g class="vz-part" data-vz-id="${escapeHtml(b.id)}" data-vz-kind="agentBlade">${agentBlade(cam, b.at, { ...b, stageHex })}</g>`,
    });
  }
  for (const w of spec.wafers ?? []) {
    const topZ = w.at[2] + Math.max(w.count, w.capCount) * 2.7 + 7;
    queueLabel(w.id, [w.at[0], w.at[1], topZ], w.label);
    allDrawItems.push({
      zBand: w.at[2],
      layerOrder: 2,
      depth: nearness(cam, w.at, ax),
      svg: `<g class="vz-part" data-vz-id="${escapeHtml(w.id)}" data-vz-kind="waferStack">${waferStack(cam, w.at, { ...w, stageHex })}</g>`,
    });
  }
  for (const v of spec.valves ?? []) {
    queueLabel(v.id, [v.at[0], v.at[1], v.at[2] + (v.h ?? 9) + 7], v.label);
    allDrawItems.push({
      zBand: v.at[2],
      layerOrder: 2,
      depth: nearness(cam, v.at, ax),
      svg: `<g class="vz-part" data-vz-id="${escapeHtml(v.id)}" data-vz-kind="portValve">${portValve(cam, v.at, { ...v, stageHex })}</g>`,
    });
  }
  for (const v of spec.vaults ?? []) {
    queueLabel(v.id, [v.at[0], v.at[1], v.at[2] + (v.h ?? 13) + 7], v.label);
    allDrawItems.push({
      zBand: v.at[2],
      layerOrder: 2,
      depth: nearness(cam, v.at, ax),
      svg: `<g class="vz-part" data-vz-id="${escapeHtml(v.id)}" data-vz-kind="vaultCore">${vaultCore(cam, v.at, { ...v, stageHex })}</g>`,
    });
  }

  for (const c of spec.conduits ?? []) {
    let inner = conduitSvg(cam, c.points, { active: c.active, tone: c.tone, stageHex });
    if (c.shuttleAt !== undefined) {
      const pt = samplePath(c.points, c.shuttleAt).point;
      inner += shuttleSvg(cam, pt, { material: c.shuttleMaterial ?? 'subject', stageHex });
    }
    const maxZ = Math.max(...c.points.map((p) => p[2]));
    const midPt = samplePath(c.points, 0.5).point;
    allDrawItems.push({
      zBand: maxZ,
      layerOrder: 1,
      depth: nearness(cam, midPt, ax),
      svg: `<g class="vz-part" data-vz-id="${escapeHtml(c.id)}" data-vz-kind="conduit">${inner}</g>`,
    });
  }

  // Exact painter's order: lower z-tier slabs -> lower objects -> upper z-tier slabs -> conduits -> upper objects
  allDrawItems.sort((a, b) => a.zBand - b.zBand || a.layerOrder - b.layerOrder || a.depth - b.depth);

  // Lightweight 2D collision repulsion on top-most label pills so standoffs & adjacent tags never overlap
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < pendingLabels.length; i++) {
      for (let j = i + 1; j < pendingLabels.length; j++) {
        const a = pendingLabels[i]!;
        const b = pendingLabels[j]!;
        const overlapX = (a.w + b.w) * 0.5 + 4 - Math.abs(a.x - b.x);
        const overlapY = (a.h + b.h) * 0.5 + 4 - Math.abs(a.y - b.y);
        if (overlapX > 0 && overlapY > 0) {
          const shift = overlapY * 0.55;
          if (a.y <= b.y) {
            a.y = Math.max(16, a.y - shift);
            b.y = Math.min(height - 14, b.y + shift);
          } else {
            b.y = Math.max(16, b.y - shift);
            a.y = Math.min(height - 14, a.y + shift);
          }
        }
      }
    }
  }

  const labelsMarkup = pendingLabels
    .map(
      (lb) => `<g class="vz-part vz-iso-label" data-vz-id="${escapeHtml(lb.id)}" data-vz-kind="label">
        <rect x="${n1(lb.x - lb.w / 2)}" y="${n1(lb.y - 11)}" width="${n1(lb.w)}" height="20" rx="5" fill="${labelBg}" stroke="${labelStroke}" stroke-width="1"/>
        <text x="${n1(lb.x)}" y="${n1(lb.y + 3)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="${inkHex}">${escapeHtml(lb.text)}</text>
      </g>`,
    )
    .join('');

  const inspectorMarkup = spec.inspector
    ? renderInspectorOverlay(spec.inspector, { x: width - 274, y: 24, w: 252, h: 210 }, themeMode)
    : '';

  return `<svg class="vz-svg vz-iso-svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="img" aria-label="2.5D Isometric architectural diagram">
    <rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="${stageHex}"/>
    ${allDrawItems.map((i) => i.svg).join('')}
    ${labelsMarkup}
    ${inspectorMarkup}
  </svg>`;
}
