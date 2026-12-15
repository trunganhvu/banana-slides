import fs from 'node:fs';
import path from 'node:path';
import type { SlideImage } from '../types/deck-core.js';

export type ResolvedImageKind =
  | 'none'
  | 'data-uri'
  | 'remote-url'
  | 'missing'
  | 'unsafe'
  | 'unsupported-pptx';

export interface ResolvedImageAsset {
  kind: ResolvedImageKind;
  htmlSrc?: string;
  pptxSource?: { path?: string; data?: string };
  mime?: string;
  resolvedPath?: string;
  warning?: string;
}

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
};

/**
 * Single source of truth for resolving slide.image across Validate, HTML5, and PPTX.
 * Eliminates silent drops and conflicting URI rules between HTML5 and PPTX.
 */
export function resolveSlideImage(
  image: SlideImage | undefined,
  baseDir?: string,
  slideLabel = 'Slide',
): ResolvedImageAsset {
  const raw = image?.src?.trim();
  if (!raw) {
    return { kind: 'none' };
  }

  // Inline data URIs
  const dataMatch = raw.match(/^data:image\/(png|jpe?g|webp|gif|svg\+xml);/i);
  if (dataMatch) {
    const subtype = dataMatch[1]!.toLowerCase();
    const isSvg = subtype === 'svg+xml';
    return {
      kind: isSvg ? 'unsupported-pptx' : 'data-uri',
      htmlSrc: raw,
      pptxSource: isSvg ? undefined : { data: raw },
      mime: `image/${subtype}`,
      warning: isSvg
        ? `${slideLabel}: data:image/svg+xml renders in HTML5 but cannot be embedded directly into native PPTX (use PNG/JPG for full HTML5+PPTX parity).`
        : undefined,
    };
  }

  // Remote HTTP/HTTPS URLs
  if (/^https?:\/\//i.test(raw)) {
    return {
      kind: 'remote-url',
      htmlSrc: raw,
      pptxSource: undefined,
      warning: `${slideLabel}: remote image URL ("${raw.slice(0, 72)}${raw.length > 72 ? '...' : ''}") works in HTML5 online viewing but is NOT embedded offline in PPTX (save locally as PNG/JPG for both).`,
    };
  }

  // Block dangerous URI schemes (javascript:, vbscript:, file:, data:text/*)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/i.test(raw) && !/^[a-zA-Z]:[\\/]/.test(raw)) {
    return {
      kind: 'unsafe',
      warning: `${slideLabel}: unsafe image URI scheme in slide.image.src ("${raw}") will be ignored.`,
    };
  }

  // Local file resolution
  const resolved = path.isAbsolute(raw)
    ? raw
    : baseDir
      ? path.resolve(baseDir, raw)
      : path.resolve(raw);

  try {
    if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      return {
        kind: 'missing',
        resolvedPath: resolved,
        warning: `${slideLabel}: image file not found at "${raw}" (expected ${resolved}); generate it using "banana-slides-cli visual-briefs <deck.json> --json".`,
      };
    }

    const ext = path.extname(resolved).toLowerCase();
    const mime = IMAGE_MIME_BY_EXT[ext] ?? 'image/png';
    const b64 = fs.readFileSync(resolved).toString('base64');
    const isSvg = ext === '.svg';

    return {
      kind: isSvg ? 'unsupported-pptx' : 'data-uri',
      htmlSrc: `data:${mime};base64,${b64}`,
      pptxSource: isSvg ? undefined : { path: resolved },
      mime,
      resolvedPath: resolved,
      warning: isSvg
        ? `${slideLabel}: SVG image "${raw}" embeds in HTML5 but pptxgenjs requires PNG/JPG/WebP/GIF for PPTX parity.`
        : undefined,
    };
  } catch {
    return {
      kind: 'missing',
      resolvedPath: resolved,
      warning: `${slideLabel}: failed to read local image at "${raw}".`,
    };
  }
}
