import type { Scene3dDiagramSpec, Scene3dPartSpec } from '../../types/deck.js';
import { escapeHtml } from '../html/chart-svg.js';
import {
  ENGINE_A_CLAY_HEX,
  resolveAccentHex,
  STUDIO_BACKDROPS,
  STUDIO_SEMANTIC_ACCENTS_DARK,
  type StudioThemeMode,
} from './color-lock.js';
import {
  axesOf,
  chamferPlate,
  drawMesh,
  fitCamera,
  planeOf,
  regularPolygon,
  rod,
  roundedRect,
  screenOf,
  turned,
  type P2,
  type V3,
} from './isometric.js';

/**
 * Generates a crisp static 2.5D orthographic SVG rendering of a declarative 3D CAD scene
 * using baked OKLab `#RRGGBB` shading. Used automatically for `@media print` and as a
 * graceful no-WebGL fallback inside HTML5 slides.
 */
export function render3dFallbackSvg(
  scene: Scene3dDiagramSpec,
  themeMode: StudioThemeMode = 'light',
): string {
  const width = 960;
  const height = 460;
  const stageHex = STUDIO_BACKDROPS[themeMode];
  const inkHex = themeMode === 'dark' ? '#f2f2ef' : '#16171a';
  const labelBg = themeMode === 'dark' ? '#1a1e27' : '#fbfaf6';
  const labelStroke = themeMode === 'dark' ? '#363d4d' : '#c9c6bc';

  const azimuth = scene.camera?.azimuth ?? 232;
  const elevation = scene.camera?.elevation ?? 24;

  // Map 3D Y-up coordinates (x, y, z) to rig Z-up coordinates (x, -z, y)
  const toRig = (p: readonly [number, number, number]): V3 => [p[0], -p[2], p[1]];

  const bounds: V3[] = [];
  for (const part of scene.parts) {
    const pos = part.position ?? [0, 0, 0];
    const [cx, cy, cz] = toRig(pos);
    const span =
      Math.max(
        part.length ?? 0,
        (part.rOuter ?? part.rTip ?? part.r ?? 0.5) * 2,
        part.w ?? 0,
        part.h ?? 0,
        part.d ?? 0,
      ) * 0.65 || 0.8;
    bounds.push([cx - span, cy - span, cz - span], [cx + span, cy + span, cz + span]);
    if (part.points) {
      for (const pt of part.points) bounds.push(toRig(pt));
    }
  }
  if (bounds.length === 0) {
    bounds.push([-2, -2, -2], [2, 2, 2]);
  }

  const cam = fitCamera(bounds, { x: 64, y: 36, w: width - 128, h: height - 76 }, azimuth, elevation);
  const ax = axesOf(cam.azimuth, cam.elevation);

  const axisVec = (axis: 'x' | 'y' | 'z' | undefined): V3 => {
    if (axis === 'y') return [0, 0, 1]; // Y-up -> rig Z
    if (axis === 'z') return [0, -1, 0];
    return [1, 0, 0];
  };

  const mapMaterial = (part: Scene3dPartSpec): string => {
    if (part.accent) return part.accent;
    return part.tone ?? 'clayLight';
  };

  const renderedParts = scene.parts.map((part) => {
    const pos = toRig(part.position ?? [0, 0, 0]);
    const mat = mapMaterial(part);
    const axis = axisVec(part.axis);
    let geomSvg = '';

    if (part.type === 'flow-ribbon' || part.type === 'pipe') {
      const pts = (part.points ?? [[0, 0, 0], [1, 0, 0]]).map((p) => screenOf(cam, toRig(p), ax));
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
      const col = part.accent ? resolveAccentHex(part.accent, themeMode) : ENGINE_A_CLAY_HEX.graphite;
      const w = part.type === 'flow-ribbon' ? 4.2 : 5.5;
      geomSvg = `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${part.type === 'flow-ribbon' ? ' stroke-dasharray="8 4"' : ''} data-vz-stroke="primary"/>`;
    } else if (part.type === 'box') {
      const w = part.w ?? 1.2;
      const h = part.h ?? 0.8;
      const d = part.d ?? 1.0;
      const pl = planeOf([pos[0], pos[1], pos[2] - h / 2], [0, 0, 1], [1, 0, 0]);
      const mesh = chamferPlate(pl, roundedRect(w, d, Math.min(w, d) * 0.08), 0, h, Math.min(w, h, d) * 0.08);
      geomSvg = drawMesh(mesh, cam, { material: mat, shine: mat === 'graphite', stageHex });
    } else if (part.type === 'gear' || part.type === 'blade-ring') {
      const r = part.rTip ?? part.r ?? 0.9;
      const th = part.thickness ?? part.chord ?? 0.24;
      const sides = Math.min(20, Math.max(8, part.teeth ?? part.blades ?? 12));
      const pl = planeOf(
        [pos[0] - axis[0] * (th / 2), pos[1] - axis[1] * (th / 2), pos[2] - axis[2] * (th / 2)],
        axis,
        axis[0] > 0.9 ? [0, 0, 1] : [1, 0, 0],
      );
      const mesh = chamferPlate(pl, regularPolygon(sides, r), 0, th, Math.min(th * 0.2, 0.05));
      geomSvg = drawMesh(mesh, cam, { material: mat, shine: true, stageHex });
    } else if (part.type === 'sphere' || part.type === 'torus') {
      const r = part.r ?? 0.6;
      const prof: P2[] = [];
      for (let i = 0; i <= 10; i++) {
        const a = -Math.PI / 2 + (Math.PI * i) / 10;
        prof.push([r * Math.sin(a), Math.max(0.01, r * Math.cos(a))]);
      }
      const mesh = turned(pos, [0, 0, 1], prof, 20);
      geomSvg = drawMesh(mesh, cam, { material: mat, shine: true, stageHex });
    } else {
      // cylinder, cutaway-cylinder, shaft, spring, cone
      const len = part.length ?? 1.6;
      const r0 = part.rOuter ?? part.rBottom ?? part.r ?? 0.55;
      const r1 = part.rOuterEnd ?? part.rTop ?? (part.type === 'cone' ? 0.08 : r0);
      const start: V3 = [pos[0] - axis[0] * (len / 2), pos[1] - axis[1] * (len / 2), pos[2] - axis[2] * (len / 2)];
      const mesh =
        Math.abs(r0 - r1) < 1e-4
          ? rod(start, [pos[0] + axis[0] * (len / 2), pos[1] + axis[1] * (len / 2), pos[2] + axis[2] * (len / 2)], r0, 22)
          : turned(start, axis, [[0, r0], [len, r1]], 22);
      geomSvg = drawMesh(mesh, cam, {
        material: mat,
        shine: mat === 'graphite' || part.type === 'shaft',
        stageHex,
      });
    }

    const labelPt = screenOf(cam, [pos[0], pos[1], pos[2] + (part.rOuter ?? part.rTip ?? part.h ?? part.r ?? 0.6) + 0.28], ax);
    const labelSvg = part.label
      ? `<g class="vz-iso-label">
          <rect x="${(labelPt[0] - Math.max(36, part.label.length * 3.6 + 8)).toFixed(1)}" y="${(labelPt[1] - 11).toFixed(1)}" width="${(Math.max(72, part.label.length * 7.2 + 16)).toFixed(1)}" height="19" rx="5" fill="${labelBg}" stroke="${labelStroke}" stroke-width="1"/>
          <text x="${labelPt[0].toFixed(1)}" y="${(labelPt[1] + 2.5).toFixed(1)}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10.5" font-weight="700" fill="${inkHex}">${escapeHtml(part.label)}</text>
        </g>`
      : '';

    return `<g class="vz-part" data-vz-id="${escapeHtml(part.id)}" data-vz-kind="cad3dFallback">${geomSvg}${labelSvg}</g>`;
  });

  return `<svg class="vz-svg vz-3d-fallback-svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" role="img" aria-label="3D CAD schematic overview">
    <rect x="0" y="0" width="${width}" height="${height}" rx="12" fill="${stageHex}"/>
    ${renderedParts.join('')}
  </svg>`;
}

/**
 * Returns a self-contained, zero-CDN, pure WebGL 1.0 matte-clay Studio CAD runtime script.
 * Inlined into HTML5 decks ONLY when the deck contains at least one 3D diagram slide
 * (0 bytes overhead for regular non-3D decks).
 */
function darkAccentFloatTable(): Record<string, [number, number, number]> {
  const toFloats = (hex: string): [number, number, number] => {
    const n = Number.parseInt(hex.slice(1), 16);
    return [
      Number((((n >> 16) & 0xff) / 255).toFixed(3)),
      Number((((n >> 8) & 0xff) / 255).toFixed(3)),
      Number(((n & 0xff) / 255).toFixed(3)),
    ];
  };
  const d = STUDIO_SEMANTIC_ACCENTS_DARK;
  return {
    orange: toFloats(d.orange),
    cobalt: toFloats(d.cobalt),
    forest: toFloats(d.forest),
    teal: toFloats(d.forest),
    amber: toFloats(d.amber),
    gold: toFloats(d.amber),
    crimson: toFloats(d.crimson),
    ember: toFloats(d.crimson),
  };
}

export function buildWebgl3dRuntimeScript(): string {
  return `(function () {
  var stages = Array.from(document.querySelectorAll('.vz-3d-stage'));
  if (!stages.length) return;

  var CLAY_HEX = {
    clayLight: [0.945, 0.941, 0.918],
    clayMid: [0.839, 0.831, 0.800],
    clayDark: [0.608, 0.600, 0.569],
    graphite: [0.294, 0.306, 0.329]
  };
  var ACCENT_HEX = {
    orange: [0.878, 0.353, 0.118],
    cobalt: [0.145, 0.388, 0.922],
    forest: [0.082, 0.502, 0.239],
    teal: [0.082, 0.502, 0.239],
    amber: [0.706, 0.325, 0.035],
    gold: [0.706, 0.325, 0.035],
    crimson: [0.863, 0.149, 0.149],
    ember: [0.863, 0.149, 0.149]
  };
  var ACCENT_HEX_DARK = ${JSON.stringify(darkAccentFloatTable())};
  var BG_RGB = {
    light: [0.965, 0.961, 0.941],
    dark: [0.067, 0.075, 0.090]
  };
  var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mat4Identity() {
    return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
  }
  function mat4Mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3];
      }
    }
    return o;
  }
  function mat4Perspective(fovRad, aspect, near, far) {
    var f = 1.0 / Math.tan(fovRad * 0.5);
    var nf = 1.0 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, (2 * far * near) * nf, 0
    ]);
  }
  function mat4LookAt(eye, target, up) {
    var zx = eye[0]-target[0], zy = eye[1]-target[1], zz = eye[2]-target[2];
    var zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    var xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx;
    var xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    var yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
    return new Float32Array([
      xx, yx, zx, 0,
      xy, yy, zy, 0,
      xz, yz, zz, 0,
      -(xx*eye[0]+xy*eye[1]+xz*eye[2]),
      -(yx*eye[0]+yy*eye[1]+yz*eye[2]),
      -(zx*eye[0]+zy*eye[1]+zz*eye[2]),
      1
    ]);
  }
  function mat4TRS(pos, rot, scl) {
    var cx = Math.cos(rot[0]), sx = Math.sin(rot[0]);
    var cy = Math.cos(rot[1]), sy = Math.sin(rot[1]);
    var cz = Math.cos(rot[2]), sz = Math.sin(rot[2]);
    var rx = new Float32Array([1,0,0,0, 0,cx,sx,0, 0,-sx,cx,0, 0,0,0,1]);
    var ry = new Float32Array([cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, 0,0,0,1]);
    var rz = new Float32Array([cz,sz,0,0, -sz,cz,0,0, 0,0,1,0, 0,0,0,1]);
    var r = mat4Mul(rz, mat4Mul(ry, rx));
    var s = new Float32Array([scl[0],0,0,0, 0,scl[1],0,0, 0,0,scl[2],0, 0,0,0,1]);
    var m = mat4Mul(r, s);
    m[12] = pos[0]; m[13] = pos[1]; m[14] = pos[2];
    return m;
  }

  function norm3(v) {
    var l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0]/l, v[1]/l, v[2]/l];
  }
  function cross3(a, b) {
    return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  }
  function sub3(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }

  function orientAxis(x, y, z, axis) {
    if (axis === 'y') return [-y, x, z];
    if (axis === 'z') return [z, y, -x];
    return [x, y, z];
  }

  function buildGeoBuffers(posArr, normArr, idxArr, edgeArr) {
    return {
      positions: new Float32Array(posArr),
      normals: new Float32Array(normArr),
      indices: new Uint16Array(idxArr),
      edges: new Float32Array(edgeArr || [])
    };
  }

  function pushQuad(pos, norm, idx, p0, p1, p2, p3, n) {
    var base = pos.length / 3;
    pos.push(p0[0],p0[1],p0[2], p1[0],p1[1],p1[2], p2[0],p2[1],p2[2], p3[0],p3[1],p3[2]);
    norm.push(n[0],n[1],n[2], n[0],n[1],n[2], n[0],n[1],n[2], n[0],n[1],n[2]);
    idx.push(base, base+1, base+2, base, base+2, base+3);
  }

  function makeBox(w, h, d) {
    var hw = w*0.5, hh = h*0.5, hd = d*0.5;
    var pos = [], norm = [], idx = [], edges = [];
    var faces = [
      [[ hw,-hh, hd],[ hw, hh, hd],[-hw, hh, hd],[-hw,-hh, hd],[0,0,1]],
      [[-hw,-hh,-hd],[-hw, hh,-hd],[ hw, hh,-hd],[ hw,-hh,-hd],[0,0,-1]],
      [[-hw, hh, hd],[ hw, hh, hd],[ hw, hh,-hd],[-hw, hh,-hd],[0,1,0]],
      [[-hw,-hh,-hd],[ hw,-hh,-hd],[ hw,-hh, hd],[-hw,-hh, hd],[0,-1,0]],
      [[ hw,-hh,-hd],[ hw, hh,-hd],[ hw, hh, hd],[ hw,-hh, hd],[1,0,0]],
      [[-hw,-hh, hd],[-hw, hh, hd],[-hw, hh,-hd],[-hw,-hh,-hd],[-1,0,0]]
    ];
    for (var i = 0; i < faces.length; i++) {
      var f = faces[i];
      pushQuad(pos, norm, idx, f[0], f[1], f[2], f[3], f[4]);
    }
    var c = [
      [-hw,-hh,-hd],[hw,-hh,-hd],[hw,hh,-hd],[-hw,hh,-hd],
      [-hw,-hh, hd],[hw,-hh, hd],[hw,hh, hd],[-hw,hh, hd]
    ];
    var pairs = [[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    for (var e = 0; e < pairs.length; e++) {
      var a = c[pairs[e][0]], b = c[pairs[e][1]];
      edges.push(a[0],a[1],a[2], b[0],b[1],b[2]);
    }
    return buildGeoBuffers(pos, norm, idx, edges);
  }

  function makeRevolvedCylinder(len, roA, riA, roB, riB, openDeg, axis, segs) {
    segs = segs || 36;
    var xA = -len*0.5, xB = len*0.5;
    var isCut = openDeg > 0.5;
    var sweep = (360 - (isCut ? openDeg : 0)) * Math.PI / 180;
    var tStart = isCut ? (45 + openDeg * 0.5) * Math.PI / 180 : 0;
    var pos = [], norm = [], idx = [], edges = [];
    var thetas = [];
    for (var i = 0; i <= segs; i++) {
      thetas.push(tStart + (i / segs) * sweep);
    }
    var oSlope = -(roB - roA), oL = Math.hypot(oSlope, len) || 1;
    var oNx = oSlope/oL, oNr = len/oL;
    var iSlope = (riB - riA), iL = Math.hypot(iSlope, len) || 1;
    var iNx = iSlope/iL, iNr = -len/iL;

    function addRing(rA, rB, nx, nr, flip) {
      var base = pos.length / 3;
      for (var i = 0; i <= segs; i++) {
        var t = thetas[i], s = Math.sin(t), c = Math.cos(t);
        var pA = orientAxis(xA, rA*s, rA*c, axis);
        var pB = orientAxis(xB, rB*s, rB*c, axis);
        var nV = orientAxis(nx, nr*s, nr*c, axis);
        pos.push(pA[0],pA[1],pA[2], pB[0],pB[1],pB[2]);
        norm.push(nV[0],nV[1],nV[2], nV[0],nV[1],nV[2]);
        if (i < segs) {
          var t2 = thetas[i+1], s2 = Math.sin(t2), c2 = Math.cos(t2);
          var pA2 = orientAxis(xA, rA*s2, rA*c2, axis);
          var pB2 = orientAxis(xB, rB*s2, rB*c2, axis);
          edges.push(pA[0],pA[1],pA[2], pA2[0],pA2[1],pA2[2]);
          edges.push(pB[0],pB[1],pB[2], pB2[0],pB2[1],pB2[2]);
        }
      }
      for (var i = 0; i < segs; i++) {
        var a = base + i*2, b = a+1, c = a+2, d = a+3;
        if (flip) idx.push(a, d, b, a, c, d);
        else idx.push(a, b, d, a, d, c);
      }
    }

    addRing(roA, roB, oNx, oNr, false);
    if (riA > 0.001 || riB > 0.001) {
      addRing(riA, riB, iNx, iNr, true);
    }

    // End caps
    function addCap(xVal, rIn, rOut, dirSign) {
      var base = pos.length / 3;
      var nV = orientAxis(dirSign, 0, 0, axis);
      for (var i = 0; i <= segs; i++) {
        var t = thetas[i], s = Math.sin(t), c = Math.cos(t);
        var pI = orientAxis(xVal, rIn*s, rIn*c, axis);
        var pO = orientAxis(xVal, rOut*s, rOut*c, axis);
        pos.push(pI[0],pI[1],pI[2], pO[0],pO[1],pO[2]);
        norm.push(nV[0],nV[1],nV[2], nV[0],nV[1],nV[2]);
      }
      for (var i = 0; i < segs; i++) {
        var a = base + i*2, b = a+1, c = a+2, d = a+3;
        if (dirSign < 0) idx.push(a, b, d, a, d, c);
        else idx.push(a, d, b, a, c, d);
      }
    }
    addCap(xA, riA, roA, -1);
    addCap(xB, riB, roB, 1);

    // Cutaway longitudinal faces
    if (isCut) {
      var ends = [[thetas[0], -1], [thetas[segs], 1]];
      for (var k = 0; k < 2; k++) {
        var th = ends[k][0], sg = ends[k][1];
        var s = Math.sin(th), c = Math.cos(th);
        var p0 = orientAxis(xA, riA*s, riA*c, axis);
        var p1 = orientAxis(xA, roA*s, roA*c, axis);
        var p2 = orientAxis(xB, roB*s, roB*c, axis);
        var p3 = orientAxis(xB, riB*s, riB*c, axis);
        var nCut = orientAxis(0, sg*c, -sg*s, axis);
        if (sg > 0) pushQuad(pos, norm, idx, p0, p1, p2, p3, nCut);
        else pushQuad(pos, norm, idx, p0, p3, p2, p1, nCut);
        edges.push(p1[0],p1[1],p1[2], p2[0],p2[1],p2[2]);
        edges.push(p0[0],p0[1],p0[2], p3[0],p3[1],p3[2]);
      }
    }
    return buildGeoBuffers(pos, norm, idx, edges);
  }

  function makeSphere(r) {
    var pos = [], norm = [], idx = [];
    var lat = 16, lon = 24;
    for (var y = 0; y <= lat; y++) {
      var v = y / lat, phi = v * Math.PI;
      for (var x = 0; x <= lon; x++) {
        var u = x / lon, th = u * Math.PI * 2;
        var nx = Math.sin(phi)*Math.cos(th), ny = Math.cos(phi), nz = Math.sin(phi)*Math.sin(th);
        pos.push(r*nx, r*ny, r*nz);
        norm.push(nx, ny, nz);
      }
    }
    for (var y = 0; y < lat; y++) {
      for (var x = 0; x < lon; x++) {
        var a = y*(lon+1)+x, b = a+lon+1;
        idx.push(a, b, a+1, b, b+1, a+1);
      }
    }
    return buildGeoBuffers(pos, norm, idx, []);
  }

  function makeTorus(R, tubeR) {
    var pos = [], norm = [], idx = [];
    var uSeg = 32, vSeg = 16;
    for (var i = 0; i <= uSeg; i++) {
      var u = (i / uSeg) * Math.PI * 2, cu = Math.cos(u), su = Math.sin(u);
      for (var j = 0; j <= vSeg; j++) {
        var v = (j / vSeg) * Math.PI * 2, cv = Math.cos(v), sv = Math.sin(v);
        var x = (R + tubeR*cv)*cu, y = tubeR*sv, z = (R + tubeR*cv)*su;
        pos.push(x, y, z);
        norm.push(cv*cu, sv, cv*su);
      }
    }
    for (var i = 0; i < uSeg; i++) {
      for (var j = 0; j < vSeg; j++) {
        var a = i*(vSeg+1)+j, b = a+vSeg+1;
        idx.push(a, b, a+1, b, b+1, a+1);
      }
    }
    return buildGeoBuffers(pos, norm, idx, []);
  }

  function makeGear(teeth, radius, thickness, boreR, axis) {
    teeth = Math.max(6, Math.min(48, Math.round(teeth || 16)));
    var pos = [], norm = [], idx = [], edges = [];
    var rTip = radius * 1.09, rRoot = radius * 0.90;
    var step = (Math.PI * 2) / teeth;
    var pts = [];
    for (var t = 0; t < teeth; t++) {
      var a = t * step;
      var prof = [[-0.44, rRoot], [-0.24, rRoot], [-0.14, rTip], [0.14, rTip], [0.24, rRoot], [0.44, rRoot]];
      for (var k = 0; k < prof.length; k++) {
        var ang = a + prof[k][0] * step;
        pts.push([Math.sin(ang)*prof[k][1], Math.cos(ang)*prof[k][1]]);
      }
    }
    var x0 = -thickness*0.5, x1 = thickness*0.5;
    var n = pts.length;
    var inner = Math.max(0.05, Math.min(rRoot*0.75, boreR || radius*0.28));
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n;
      var a0 = pts[i], a1 = pts[j];
      var p0 = orientAxis(x0, a0[0], a0[1], axis);
      var p1 = orientAxis(x0, a1[0], a1[1], axis);
      var p2 = orientAxis(x1, a1[0], a1[1], axis);
      var p3 = orientAxis(x1, a0[0], a0[1], axis);
      var wn = norm3(cross3(sub3(p1, p0), sub3(p3, p0)));
      pushQuad(pos, norm, idx, p0, p1, p2, p3, wn);
      edges.push(p0[0],p0[1],p0[2], p1[0],p1[1],p1[2]);
      edges.push(p3[0],p3[1],p3[2], p2[0],p2[1],p2[2]);
      // Side cap ring strips
      var ang0 = Math.atan2(a0[0], a0[1]), ang1 = Math.atan2(a1[0], a1[1]);
      var i0 = orientAxis(x1, Math.sin(ang0)*inner, Math.cos(ang0)*inner, axis);
      var i1 = orientAxis(x1, Math.sin(ang1)*inner, Math.cos(ang1)*inner, axis);
      pushQuad(pos, norm, idx, i0, p3, p2, i1, orientAxis(1, 0, 0, axis));
      var b0 = orientAxis(x0, Math.sin(ang0)*inner, Math.cos(ang0)*inner, axis);
      var b1 = orientAxis(x0, Math.sin(ang1)*inner, Math.cos(ang1)*inner, axis);
      pushQuad(pos, norm, idx, b0, b1, p1, p0, orientAxis(-1, 0, 0, axis));
    }
    return buildGeoBuffers(pos, norm, idx, edges);
  }

  function makeBladeRing(rHub, rTip, blades, chord, axis) {
    blades = Math.max(3, Math.min(36, Math.round(blades || 16)));
    chord = chord || (rTip - rHub) * 0.28;
    var hub = makeRevolvedCylinder(chord * 1.15, rHub, 0, rHub * 0.92, 0, 0, axis, 24);
    var pos = Array.from(hub.positions), norm = Array.from(hub.normals), idx = Array.from(hub.indices), edges = Array.from(hub.edges);
    var thick = chord * 0.14;
    for (var b = 0; b < blades; b++) {
      var ang = (b / blades) * Math.PI * 2;
      var s = Math.sin(ang), c = Math.cos(ang);
      var ts = Math.cos(ang), tc = -Math.sin(ang);
      var pitch = 0.42;
      var xLead = -chord*0.5*Math.cos(pitch), xTrail = chord*0.5*Math.cos(pitch);
      var off = chord*0.5*Math.sin(pitch);
      var p0 = orientAxis(xLead, rHub*s + ts*off, rHub*c + tc*off, axis);
      var p1 = orientAxis(xTrail, rHub*s - ts*off, rHub*c - tc*off, axis);
      var p2 = orientAxis(xTrail*0.8, rTip*s - ts*off*1.2, rTip*c - tc*off*1.2, axis);
      var p3 = orientAxis(xLead*0.8, rTip*s + ts*off*1.2, rTip*c + tc*off*1.2, axis);
      var n1 = norm3(cross3(sub3(p1, p0), sub3(p3, p0)));
      var tOff = [n1[0]*thick, n1[1]*thick, n1[2]*thick];
      var q0 = [p0[0]+tOff[0], p0[1]+tOff[1], p0[2]+tOff[2]];
      var q1 = [p1[0]+tOff[0], p1[1]+tOff[1], p1[2]+tOff[2]];
      var q2 = [p2[0]+tOff[0], p2[1]+tOff[1], p2[2]+tOff[2]];
      var q3 = [p3[0]+tOff[0], p3[1]+tOff[1], p3[2]+tOff[2]];
      pushQuad(pos, norm, idx, q0, q1, q2, q3, n1);
      pushQuad(pos, norm, idx, p0, p3, p2, p1, [-n1[0], -n1[1], -n1[2]]);
      edges.push(q0[0],q0[1],q0[2], q3[0],q3[1],q3[2], q3[0],q3[1],q3[2], q2[0],q2[1],q2[2]);
    }
    return buildGeoBuffers(pos, norm, idx, edges);
  }

  function makeTube(pts, r, segs) {
    segs = segs || 10;
    if (!pts || pts.length < 2) pts = [[-1,0,0],[1,0,0]];
    var pos = [], norm = [], idx = [];
    var rings = [];
    for (var i = 0; i < pts.length; i++) {
      var prev = pts[Math.max(0, i-1)], next = pts[Math.min(pts.length-1, i+1)];
      var T = norm3(sub3(next, prev));
      var ref = Math.abs(T[1]) > 0.92 ? [1,0,0] : [0,1,0];
      var U = norm3(cross3(T, ref));
      var V = cross3(T, U);
      var ring = [];
      for (var s = 0; s <= segs; s++) {
        var a = (s / segs) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        var nx = U[0]*ca + V[0]*sa, ny = U[1]*ca + V[1]*sa, nz = U[2]*ca + V[2]*sa;
        ring.push(pos.length / 3);
        pos.push(pts[i][0] + nx*r, pts[i][1] + ny*r, pts[i][2] + nz*r);
        norm.push(nx, ny, nz);
      }
      rings.push(ring);
    }
    for (var i = 0; i < rings.length - 1; i++) {
      for (var s = 0; s < segs; s++) {
        var a = rings[i][s], b = rings[i][s+1], c = rings[i+1][s+1], d = rings[i+1][s];
        idx.push(a, b, c, a, c, d);
      }
    }
    return buildGeoBuffers(pos, norm, idx, []);
  }

  function makeSpring(radius, len, turns, wireR, axis) {
    turns = Math.max(2, turns || 6);
    var steps = Math.round(turns * 14);
    var pts = [];
    for (var i = 0; i <= steps; i++) {
      var u = i / steps, a = u * turns * Math.PI * 2;
      pts.push(orientAxis(-len*0.5 + u*len, radius*Math.sin(a), radius*Math.cos(a), axis));
    }
    return makeTube(pts, wireR || radius*0.14, 8);
  }

  function buildPartGeometry(part) {
    var axis = part.axis || 'x';
    switch (part.type) {
      case 'box': return makeBox(part.w || 1.2, part.h || 0.8, part.d || 1.0);
      case 'sphere': return makeSphere(part.r || 0.55);
      case 'torus': return makeTorus(part.r || 0.7, part.tubeR || 0.14);
      case 'gear': return makeGear(part.teeth || 16, part.r || 0.85, part.thickness || 0.24, part.boreR || 0.22, axis);
      case 'blade-ring': return makeBladeRing(part.rHub || 0.35, part.rTip || 1.05, part.blades || 16, part.chord || 0.26, axis);
      case 'shaft': return makeRevolvedCylinder(part.length || 2.8, part.r || 0.14, 0, part.r || 0.14, 0, 0, axis, 24);
      case 'spring': return makeSpring(part.r || 0.45, part.length || 1.6, part.turns || 6, part.wireR || 0.06, axis);
      case 'pipe': return makeTube(part.points || [[-1,0,0],[1,0,0]], part.r || 0.08, 10);
      case 'flow-ribbon': return makeTube(part.points || [[-1.6,0,0],[1.6,0,0]], part.r || 0.055, 8);
      case 'cone': return makeRevolvedCylinder(part.length || 1.2, part.rBottom || part.r || 0.65, 0, part.rTop || 0.04, 0, 0, axis, 28);
      case 'cutaway-cylinder': return makeRevolvedCylinder(part.length || 2.0, part.rOuter || 0.9, part.rInner || 0.75, part.rOuterEnd || part.rOuter || 0.9, part.rInnerEnd || part.rInner || 0.75, part.openDeg != null ? part.openDeg : 125, axis, 40);
      case 'cylinder':
      default:
        return makeRevolvedCylinder(part.length || 1.6, part.rOuter || part.r || 0.6, part.rInner || 0, part.rOuterEnd || part.rOuter || part.r || 0.6, part.rInnerEnd || part.rInner || 0, 0, axis, 32);
    }
  }

  var VS = 'attribute vec3 aPos; attribute vec3 aNorm; uniform mat4 uMVP; uniform mat4 uModel; varying vec3 vNorm; varying vec3 vWorld; varying vec3 vLocal; void main(){ vLocal = aPos; vec4 w = uModel * vec4(aPos,1.0); vWorld = w.xyz; vNorm = normalize((uModel * vec4(aNorm,0.0)).xyz); gl_Position = uMVP * vec4(aPos,1.0); }';
  var FS = 'precision mediump float; varying vec3 vNorm; varying vec3 vWorld; varying vec3 vLocal; uniform vec3 uBase; uniform vec3 uBg; uniform vec3 uCamPos; uniform float uRough; uniform float uMetal; uniform float uRecede; uniform float uFocus; uniform vec3 uFocusCol; uniform float uCutaway; uniform float uOpacity; void main(){ if(uCutaway > 0.5 && vLocal.y > 0.02 && vLocal.z > 0.02) discard; vec3 N = normalize(vNorm); if(!gl_FrontFacing) N = -N; vec3 V = normalize(uCamPos - vWorld); vec3 L1 = normalize(vec3(-0.48, 0.78, 0.52)); vec3 L2 = normalize(vec3(0.72, 0.25, 0.45)); vec3 L3 = normalize(vec3(0.42, -0.25, -0.78)); float ndl1 = max(dot(N, L1), 0.0); float ndl2 = max(dot(N, L2), 0.0); float ndl3 = max(dot(N, L3), 0.0); vec3 H1 = normalize(L1 + V); float specPow = mix(64.0, 10.0, uRough); float spec = pow(max(dot(N, H1), 0.0), specPow) * mix(0.18, 0.55, uMetal); float hemi = N.y * 0.5 + 0.5; vec3 amb = mix(vec3(0.32,0.31,0.30), vec3(0.56,0.55,0.53), hemi); float ao = clamp(0.78 + 0.22 * hemi, 0.65, 1.0); vec3 col = uBase * (amb * ao + ndl1 * 0.66 + ndl2 * 0.22 + ndl3 * 0.16) + vec3(1.0) * spec; float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0); col += mix(vec3(0.85,0.90,0.96) * 0.08, uFocusCol * 0.48, uFocus) * fres; col = mix(col, uBg, clamp(uRecede, 0.0, 0.74)); gl_FragColor = vec4(col, uOpacity); }';
  var E_VS = 'attribute vec3 aPos; uniform mat4 uMVP; uniform mat4 uModel; varying vec3 vLocal; void main(){ vLocal = aPos; gl_Position = uMVP * vec4(aPos,1.0); }';
  var E_FS = 'precision mediump float; varying vec3 vLocal; uniform vec4 uCol; uniform float uCutaway; void main(){ if(uCutaway > 0.5 && vLocal.y > 0.02 && vLocal.z > 0.02) discard; gl_FragColor = uCol; }';

  function compileShader(gl, type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  }
  function createProg(gl, vsSrc, fsSrc) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var p = gl.createProgram();
    gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return p;
  }

  window.__bsDiagram3d = window.__bsDiagram3d || {};

  stages.forEach(function (container) {
    var canvas = container.querySelector('canvas.vz-3d-canvas');
    var rawJson = container.getAttribute('data-scene3d');
    var theme = container.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    if (!canvas || !rawJson) { container.classList.add('is-fallback'); return; }

    var scene;
    try { scene = JSON.parse(rawJson); } catch (e) { container.classList.add('is-fallback'); return; }

    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true }) ||
             canvas.getContext('experimental-webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
    if (!gl) { container.classList.add('is-fallback'); return; }

    var prog = createProg(gl, VS, FS);
    var eProg = createProg(gl, E_VS, E_FS);
    if (!prog || !eProg) { container.classList.add('is-fallback'); return; }

    var bg = BG_RGB[theme] || BG_RGB.light;
    var accentTable = theme === 'dark' ? ACCENT_HEX_DARK : ACCENT_HEX;
    var camInit = scene.camera || {};
    var defAz = (camInit.azimuth != null ? camInit.azimuth : 42) * Math.PI / 180;
    var defEl = (camInit.elevation != null ? camInit.elevation : 24) * Math.PI / 180;
    var defDist = camInit.distance || 6.2;
    var defTarget = camInit.target || [0, -0.1, 0];
    var fovRad = (camInit.fov || 30) * Math.PI / 180;

    var state = {
      az: defAz, el: defEl, dist: defDist, target: defTarget.slice(),
      tAz: defAz, tEl: defEl, tDist: defDist, tTarget: defTarget.slice(),
      cutaway: Boolean(scene.cutawayDefault),
      explode: scene.explodeDefault || 0,
      tExplode: scene.explodeDefault || 0,
      focusIds: null,
      focusAccent: accentTable.orange,
      time: 0
    };

    var meshes = (scene.parts || []).map(function (part) {
      var geo = buildPartGeometry(part);
      var pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, geo.positions, gl.STATIC_DRAW);
      var nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb); gl.bufferData(gl.ARRAY_BUFFER, geo.normals, gl.STATIC_DRAW);
      var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);
      var eb = null;
      if (geo.edges.length > 0) {
        eb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, eb); gl.bufferData(gl.ARRAY_BUFFER, geo.edges, gl.STATIC_DRAW);
      }
      var baseCol = part.accent ? (accentTable[part.accent] || accentTable.orange) : (CLAY_HEX[part.tone || 'clayLight'] || CLAY_HEX.clayLight);
      var isGraphite = part.tone === 'graphite';
      return {
        part: part,
        pb: pb, nb: nb, ib: ib, eb: eb,
        count: geo.indices.length,
        edgeCount: geo.edges.length / 3,
        baseCol: baseCol,
        rough: part.accent ? 0.42 : (isGraphite ? 0.52 : 0.78),
        metal: isGraphite ? 0.34 : (part.accent ? 0.14 : 0.06),
        opacity: part.opacity != null ? part.opacity : 1.0
      };
    });

    // Ground contact ring anchored neatly below scene geometry
    var minY = 0;
    (scene.parts || []).forEach(function (part) {
      var py = (part.position && part.position[1]) || 0;
      var radY = Math.max(part.rOuter || 0, part.rTip || 0, (part.h || 0) * 0.5, part.r || 0, 0.5);
      minY = Math.min(minY, py - radY);
    });
    var ringY = Math.max(-2.8, Math.min(-0.85, minY - 0.18));
    var ringPts = [];
    for (var i = 0; i < 48; i++) {
      var a1 = (i / 48) * Math.PI * 2, a2 = ((i + 1) / 48) * Math.PI * 2;
      ringPts.push(Math.cos(a1)*2.4, ringY, Math.sin(a1)*2.4, Math.cos(a2)*2.4, ringY, Math.sin(a2)*2.4);
    }
    var ringBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ringPts), gl.STATIC_DRAW);

    var loc = {
      aPos: gl.getAttribLocation(prog, 'aPos'),
      aNorm: gl.getAttribLocation(prog, 'aNorm'),
      uMVP: gl.getUniformLocation(prog, 'uMVP'),
      uModel: gl.getUniformLocation(prog, 'uModel'),
      uBase: gl.getUniformLocation(prog, 'uBase'),
      uBg: gl.getUniformLocation(prog, 'uBg'),
      uCamPos: gl.getUniformLocation(prog, 'uCamPos'),
      uRough: gl.getUniformLocation(prog, 'uRough'),
      uMetal: gl.getUniformLocation(prog, 'uMetal'),
      uRecede: gl.getUniformLocation(prog, 'uRecede'),
      uFocus: gl.getUniformLocation(prog, 'uFocus'),
      uFocusCol: gl.getUniformLocation(prog, 'uFocusCol'),
      uCutaway: gl.getUniformLocation(prog, 'uCutaway'),
      uOpacity: gl.getUniformLocation(prog, 'uOpacity')
    };
    var eLoc = {
      aPos: gl.getAttribLocation(eProg, 'aPos'),
      uMVP: gl.getUniformLocation(eProg, 'uMVP'),
      uModel: gl.getUniformLocation(eProg, 'uModel'),
      uCol: gl.getUniformLocation(eProg, 'uCol'),
      uCutaway: gl.getUniformLocation(eProg, 'uCutaway')
    };

    var rafId = 0, lastT = 0;
    // Layout size is cached and refreshed by ResizeObserver (no per-frame layout reads).
    var cssW = canvas.clientWidth, cssH = canvas.clientHeight, sizeDirty = true;
    var sizeObserver = typeof ResizeObserver === 'function'
      ? new ResizeObserver(function (entries) {
          var box = entries[entries.length - 1].contentRect;
          cssW = box.width; cssH = box.height; sizeDirty = true; wake();
        })
      : null;
    if (sizeObserver) sizeObserver.observe(canvas);

    function resizeCanvas() {
      if (!sizeObserver) { cssW = canvas.clientWidth; cssH = canvas.clientHeight; sizeDirty = true; }
      if (!sizeDirty) return;
      sizeDirty = false;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      var w = Math.max(300, Math.round((cssW || 800) * dpr));
      var h = Math.max(180, Math.round((cssH || 400) * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w; canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    function drawFrame(dt) {
      resizeCanvas();
      var lerp = prefersReduced ? 1 : Math.min(1, dt * 8.5);
      state.az += (state.tAz - state.az) * lerp;
      state.el += (state.tEl - state.el) * lerp;
      state.dist += (state.tDist - state.dist) * lerp;
      state.explode += (state.tExplode - state.explode) * lerp;
      for (var t = 0; t < 3; t++) state.target[t] += (state.tTarget[t] - state.target[t]) * lerp;
      state.residual = Math.abs(state.tAz - state.az) + Math.abs(state.tEl - state.el) + Math.abs(state.tDist - state.dist) +
        Math.abs(state.tExplode - state.explode) + Math.abs(state.tTarget[0] - state.target[0]) +
        Math.abs(state.tTarget[1] - state.target[1]) + Math.abs(state.tTarget[2] - state.target[2]);
      if (!prefersReduced) state.time += dt;

      gl.clearColor(bg[0], bg[1], bg[2], 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      var eye = [
        state.target[0] + state.dist * Math.cos(state.el) * Math.sin(state.az),
        state.target[1] + state.dist * Math.sin(state.el),
        state.target[2] + state.dist * Math.cos(state.el) * Math.cos(state.az)
      ];
      var aspect = canvas.width / Math.max(1, canvas.height);
      var proj = mat4Perspective(fovRad, aspect, 0.1, 60.0);
      var view = mat4LookAt(eye, state.target, [0, 1, 0]);
      var vp = mat4Mul(proj, view);

      // Ground architectural ring
      gl.useProgram(eProg);
      gl.uniformMatrix4fv(eLoc.uMVP, false, vp);
      gl.uniformMatrix4fv(eLoc.uModel, false, mat4Identity());
      gl.uniform4f(eLoc.uCol, theme === 'dark' ? 0.92 : 0.17, theme === 'dark' ? 0.92 : 0.18, theme === 'dark' ? 0.90 : 0.21, 0.14);
      gl.uniform1f(eLoc.uCutaway, 0.0);
      gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
      gl.enableVertexAttribArray(eLoc.aPos);
      gl.vertexAttribPointer(eLoc.aPos, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, 96);

      // Two-pass rendering: draw opaque parts first with depth writes ON, then translucent parts back-to-front with depth writes OFF
      var drawList = meshes.map(function (m) {
        var p = m.part;
        var pos = (p.position || [0,0,0]).slice();
        var exp = p.explodeOffset || [0,0,0];
        pos[0] += exp[0] * state.explode;
        pos[1] += exp[1] * state.explode;
        pos[2] += exp[2] * state.explode;
        var rot = (p.rotation || [0,0,0]).slice();
        if (p.spinAxis && p.spinSpeed && !prefersReduced) {
          var idxA = p.spinAxis === 'x' ? 0 : (p.spinAxis === 'y' ? 1 : 2);
          rot[idxA] += state.time * p.spinSpeed;
        }
        var scl = p.scale || [1,1,1];
        var model = mat4TRS(pos, rot, scl);
        var mvp = mat4Mul(vp, model);
        var dx = pos[0] - eye[0], dy = pos[1] - eye[1], dz = pos[2] - eye[2];
        return { m: m, model: model, mvp: mvp, dist2: dx*dx + dy*dy + dz*dz };
      });

      var opaqueList = drawList.filter(function (d) { return d.m.opacity >= 0.99; });
      var transList = drawList.filter(function (d) { return d.m.opacity < 0.99; }).sort(function (a, b) { return b.dist2 - a.dist2; });

      function drawItem(item) {
        var m = item.m;
        var p = m.part;
        var hasFocus = state.focusIds && state.focusIds.length > 0;
        var isFocused = hasFocus && state.focusIds.indexOf(p.id) !== -1;
        var recede = hasFocus && !isFocused ? 0.62 : 0.0;
        var cut = (state.cutaway && p.cutawayCapable) ? 1.0 : 0.0;

        gl.useProgram(prog);
        gl.uniformMatrix4fv(loc.uMVP, false, item.mvp);
        gl.uniformMatrix4fv(loc.uModel, false, item.model);
        gl.uniform3fv(loc.uBase, isFocused && !p.accent ? state.focusAccent : m.baseCol);
        gl.uniform3fv(loc.uBg, bg);
        gl.uniform3fv(loc.uCamPos, eye);
        gl.uniform1f(loc.uRough, m.rough);
        gl.uniform1f(loc.uMetal, m.metal);
        gl.uniform1f(loc.uRecede, recede);
        gl.uniform1f(loc.uFocus, isFocused ? 1.0 : 0.0);
        gl.uniform3fv(loc.uFocusCol, state.focusAccent);
        gl.uniform1f(loc.uCutaway, cut);
        gl.uniform1f(loc.uOpacity, m.opacity);

        gl.bindBuffer(gl.ARRAY_BUFFER, m.pb);
        gl.enableVertexAttribArray(loc.aPos);
        gl.vertexAttribPointer(loc.aPos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, m.nb);
        gl.enableVertexAttribArray(loc.aNorm);
        gl.vertexAttribPointer(loc.aNorm, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib);
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);

        if (m.eb && m.edgeCount > 0) {
          gl.useProgram(eProg);
          gl.uniformMatrix4fv(eLoc.uMVP, false, item.mvp);
          gl.uniformMatrix4fv(eLoc.uModel, false, item.model);
          var edgeR = theme === 'dark' ? 0.78 : 0.176;
          var edgeG = theme === 'dark' ? 0.80 : 0.188;
          var edgeB = theme === 'dark' ? 0.84 : 0.212;
          gl.uniform4f(eLoc.uCol, edgeR, edgeG, edgeB, (hasFocus && !isFocused ? 0.08 : 0.26) * m.opacity);
          gl.uniform1f(eLoc.uCutaway, cut);
          gl.bindBuffer(gl.ARRAY_BUFFER, m.eb);
          gl.enableVertexAttribArray(eLoc.aPos);
          gl.vertexAttribPointer(eLoc.aPos, 3, gl.FLOAT, false, 0, 0);
          gl.drawArrays(gl.LINES, 0, m.edgeCount);
        }
      }

      gl.depthMask(true);
      opaqueList.forEach(drawItem);
      if (transList.length > 0) {
        gl.depthMask(false);
        transList.forEach(drawItem);
        gl.depthMask(true);
      }
    }

    // Orbit drag + zoom controls
    var dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', function (e) {
      dragging = true; lastX = e.clientX; lastY = e.clientY;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
      e.stopPropagation();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      state.tAz -= dx * 0.009;
      state.tEl = Math.max(-1.25, Math.min(1.25, state.tEl + dy * 0.008));
      wake();
      e.stopPropagation();
    });
    window.addEventListener('pointerup', function () { dragging = false; });
    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      state.tDist = Math.max(2.2, Math.min(16.0, state.tDist * (1 + Math.sign(e.deltaY) * 0.09)));
      wake();
    }, { passive: false });

    // Toolbar actions
    var btnCut = container.querySelector('[data-action="cutaway"]');
    var btnExp = container.querySelector('[data-action="explode"]');
    var btnReset = container.querySelector('[data-action="reset"]');
    function syncButtons() {
      if (btnCut) btnCut.classList.toggle('is-on', state.cutaway);
      if (btnExp) btnExp.classList.toggle('is-on', state.tExplode > 0.05);
      wake();
    }
    if (btnCut) btnCut.addEventListener('click', function () { state.cutaway = !state.cutaway; syncButtons(); });
    if (btnExp) btnExp.addEventListener('click', function () { state.tExplode = state.tExplode > 0.05 ? 0 : 1; syncButtons(); });
    if (btnReset) btnReset.addEventListener('click', function () {
      state.tAz = defAz; state.tEl = defEl; state.tDist = defDist; state.tTarget = defTarget.slice();
      state.cutaway = Boolean(scene.cutawayDefault); state.tExplode = scene.explodeDefault || 0;
      syncButtons();
    });
    syncButtons();

    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      container.classList.add('is-fallback');
    });

    var slideEl = container.closest('.slide');
    var stageKey = container.getAttribute('data-stage-id') || '';
    window.__bsDiagram3d[stageKey] = {
      applyStep: function (step) {
        if (!step) {
          state.focusIds = null;
          state.tAz = defAz; state.tEl = defEl; state.tDist = defDist; state.tTarget = defTarget.slice();
          state.cutaway = Boolean(scene.cutawayDefault);
          state.tExplode = scene.explodeDefault || 0;
        } else {
          state.focusIds = step.focusIds || null;
          state.focusAccent = accentTable[step.accent || 'orange'] || accentTable.orange;
          if (step.camera) {
            if (step.camera.azimuth != null) state.tAz = step.camera.azimuth * Math.PI / 180;
            if (step.camera.elevation != null) state.tEl = step.camera.elevation * Math.PI / 180;
            if (step.camera.distance != null) state.tDist = step.camera.distance;
            if (step.camera.target) state.tTarget = step.camera.target.slice();
          }
          if (step.explode != null) state.tExplode = step.explode;
          if (step.cutaway != null) state.cutaway = Boolean(step.cutaway);
        }
        syncButtons();
        drawFrame(0.016);
        wake();
      },
      renderNow: function () { drawFrame(0.016); wake(); }
    };

    // On-demand rAF: runs only while the slide is active and the camera has not converged
    // (or a part spins continuously); wake() restarts it after any interaction or resize.
    var hasSpin = !prefersReduced && (scene.parts || []).some(function (p) { return p.spinAxis && p.spinSpeed; });
    function loop(now) {
      rafId = 0;
      if (slideEl && !slideEl.classList.contains('is-active')) { lastT = 0; return; }
      var dt = lastT ? Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)) : 0.016;
      lastT = now;
      drawFrame(dt);
      if (hasSpin || state.residual > 0.001) rafId = requestAnimationFrame(loop);
      else lastT = 0;
    }
    function wake() {
      if (rafId) return;
      if (slideEl && !slideEl.classList.contains('is-active')) return;
      rafId = requestAnimationFrame(loop);
    }
    drawFrame(0.016);
    wake();
  });
})();`;
}
