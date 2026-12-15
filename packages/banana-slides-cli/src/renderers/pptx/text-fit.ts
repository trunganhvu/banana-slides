import type PptxGenJSType from 'pptxgenjs';
import { stripInlineMarkers } from '../../core/rich-text.js';
import type { TableCellSpec } from '../../types/deck.js';

/**
 * Estimates wrapped line count for a text block inside a PowerPoint box in inches.
 */
export function estimateWrappedLines(
  rawText: string,
  boxWIn: number,
  fontSizePt: number,
  horizontalMarginIn = 0.28,
): number {
  const usablePt = Math.max(36, (boxWIn - horizontalMarginIn) * 72);
  // Average glyph width ~ 0.54 * fontSize (conservative for Vietnamese diacritics & bold headings)
  const charsPerLine = Math.max(8, Math.floor(usablePt / (fontSizePt * 0.54)));
  const paragraphs = stripInlineMarkers(rawText).split(/\r?\n/);
  let total = 0;
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      total += 1;
      continue;
    }
    const words = trimmed.split(/\s+/);
    let lineLen = 0;
    let lines = 1;
    for (const w of words) {
      if (lineLen === 0) {
        lineLen = w.length;
      } else if (lineLen + 1 + w.length <= charsPerLine) {
        lineLen += 1 + w.length;
      } else {
        lines += 1;
        lineLen = w.length;
      }
      while (lineLen > charsPerLine) {
        lines += 1;
        lineLen -= charsPerLine;
      }
    }
    total += lines;
  }
  return Math.max(1, total);
}

/**
 * Computes a fitted font size that keeps wrapped lines inside the available box height.
 */
export function fitFontSizeToBox(
  text: string,
  boxWIn: number,
  boxHIn: number,
  preferredPt: number,
  minPt = 8.5,
  lineHeightRatio = 1.32,
  verticalMarginIn = 0.2,
): { fontSize: number; estimatedLines: number; overflows: boolean } {
  const usableHPt = Math.max(18, (boxHIn - verticalMarginIn) * 72);
  let pt = preferredPt;
  while (pt > minPt) {
    const lines = estimateWrappedLines(text, boxWIn, pt);
    if (lines * pt * lineHeightRatio <= usableHPt) {
      return { fontSize: Number(pt.toFixed(1)), estimatedLines: lines, overflows: false };
    }
    pt -= 0.75;
  }
  const finalLines = estimateWrappedLines(text, boxWIn, minPt);
  return {
    fontSize: minPt,
    estimatedLines: finalLines,
    overflows: finalLines * minPt * lineHeightRatio > usableHPt,
  };
}

export interface ClampedTableResult {
  visibleRows: TableCellSpec[][];
  bodyFontSize: number;
  headerFontSize: number;
  rowHeightsIn: number[];
  truncated: boolean;
}

function cellText(cell: TableCellSpec | undefined): string {
  if (cell === undefined) return '';
  return typeof cell === 'string' ? cell : cell.text;
}

/**
 * Estimates per-row wrapped heights and clamps table rows/font size so PPTX tables
 * never collide with the slide footer or fall off the bottom of the slide.
 */
export function clampTableLayout(
  headers: string[],
  rows: TableCellSpec[][],
  tableWIn: number,
  availHIn: number,
): ClampedTableResult {
  const colCount = Math.max(1, headers.length);
  const colW = tableWIn / colCount;
  const maxCandidateRows = Math.min(10, rows.length);

  const fontCandidates = [12, 10.5, 9.5, 8.5];
  for (const bodyPt of fontCandidates) {
    const headerPt = Math.min(13, bodyPt + 0.5);
    const headerLines = Math.max(
      1,
      ...headers.map((h) => estimateWrappedLines(h, colW, headerPt, 0.14)),
    );
    const headerH = Math.max(0.36, (headerLines * headerPt * 1.28) / 72 + 0.14);

    const candidateRowHeights: number[] = [];
    for (let r = 0; r < maxCandidateRows; r++) {
      const row = rows[r] ?? [];
      const lines = Math.max(
        1,
        ...Array.from({ length: colCount }, (_, cIdx) =>
          estimateWrappedLines(cellText(row[cIdx]), colW, bodyPt, 0.14),
        ),
      );
      candidateRowHeights.push(Math.max(0.3, (lines * bodyPt * 1.28) / 72 + 0.12));
    }

    const totalHAll = headerH + candidateRowHeights.reduce((acc, h) => acc + h, 0);
    if (totalHAll <= availHIn) {
      return {
        visibleRows: rows.slice(0, maxCandidateRows),
        bodyFontSize: bodyPt,
        headerFontSize: headerPt,
        rowHeightsIn: [headerH, ...candidateRowHeights],
        truncated: rows.length > maxCandidateRows,
      };
    }
  }

  // Even at 8.5pt, rows are tall: drop excess trailing rows cleanly so footer stays untouched
  const bodyPt = 8.5;
  const headerPt = 9.0;
  const headerLines = Math.max(
    1,
    ...headers.map((h) => estimateWrappedLines(h, colW, headerPt, 0.14)),
  );
  const headerH = Math.max(0.34, (headerLines * headerPt * 1.28) / 72 + 0.12);
  let usedH = headerH;
  const keptRows: TableCellSpec[][] = [];
  const rowHeightsIn: number[] = [headerH];

  for (let r = 0; r < maxCandidateRows; r++) {
    const row = rows[r] ?? [];
    const lines = Math.max(
      1,
      ...Array.from({ length: colCount }, (_, cIdx) =>
        estimateWrappedLines(cellText(row[cIdx]), colW, bodyPt, 0.14),
      ),
    );
    const h = Math.max(0.28, (lines * bodyPt * 1.28) / 72 + 0.1);
    if (keptRows.length >= 1 && usedH + h > availHIn) {
      break;
    }
    keptRows.push(row);
    rowHeightsIn.push(h);
    usedH += h;
  }

  return {
    visibleRows: keptRows,
    bodyFontSize: bodyPt,
    headerFontSize: headerPt,
    rowHeightsIn,
    truncated: rows.length > keptRows.length,
  };
}

/**
 * Sizes CTA buttons generously to fit long labels without clipping or ugly multi-line wrapping.
 */
export function sizeCtaButton(
  label: string,
  slideWIn: number,
): { w: number; h: number; fontSize: number } {
  const cleanLen = stripInlineMarkers(label).length;
  const maxW = Math.min(slideWIn - 1.6, 10.6);
  const estW = Math.max(4.4, Math.min(maxW, cleanLen * 0.145 + 0.9));
  const fit = fitFontSizeToBox(label, estW, 0.85, 18, 12.5, 1.25, 0.16);
  const h = fit.estimatedLines > 1 ? 0.96 : 0.82;
  return { w: Number(estW.toFixed(2)), h, fontSize: fit.fontSize };
}

export function morphObjectName(fallbackName: string, morphId?: string): string {
  return morphId && morphId.trim() ? `!!${morphId.trim()}` : fallbackName;
}

export const PPTX_FIT_SHRINK: PptxGenJSType.default.TextPropsOptions['fit'] = 'shrink';
