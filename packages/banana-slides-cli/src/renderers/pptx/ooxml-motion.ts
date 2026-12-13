import JSZip from 'jszip';
import type {
  PptxEntranceEffect,
  PptxTransitionFamily,
  ResolvedMotionConfig,
} from '../../types/motion.js';

export interface SlideMotionInstruction {
  slideNumber: number; // 1-based
  motion: ResolvedMotionConfig;
}

export interface ParsedShapeRef {
  id: number;
  name: string;
}

/**
 * Ensures every `<p:cNvPr/@id>` inside `<p:cSld>` is strictly unique per ECMA-376
 * (works around `pptxgenjs` assigning duplicate IDs to table/chart shapes).
 */
export function deduplicateSlideShapeIds(headXml: string): string {
  const idMatches = Array.from(headXml.matchAll(/<p:cNvPr\b[^>]*\bid="(\d+)"/g));
  let maxId = 1;
  for (const m of idMatches) {
    const parsed = Number.parseInt(m[1]!, 10);
    if (Number.isFinite(parsed) && parsed > maxId) {
      maxId = parsed;
    }
  }

  const seen = new Set<number>();
  return headXml.replace(/<p:cNvPr\b[^>]*>/g, (tag) => {
    const idMatch = tag.match(/\bid="(\d+)"/);
    if (!idMatch) return tag;
    const currentId = Number.parseInt(idMatch[1]!, 10);
    if (!Number.isFinite(currentId)) return tag;

    if (!seen.has(currentId)) {
      seen.add(currentId);
      return tag;
    }

    maxId += 1;
    seen.add(maxId);
    return tag.replace(/\bid="\d+"/, `id="${maxId}"`);
  });
}

/**
 * Extracts all non-root shape references (`p:cNvPr/@id` and `@name`) from a slide XML.
 */
export function extractSlideShapeRefs(slideXml: string): ParsedShapeRef[] {
  const refs: ParsedShapeRef[] = [];
  const regex = /<p:cNvPr\b([^>]*?)\/?>/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(slideXml)) !== null) {
    const attrs = match[1] ?? '';
    const idMatch = attrs.match(/\bid="(\d+)"/);
    const nameMatch = attrs.match(/\bname="([^"]*)"/);
    if (!idMatch) continue;
    const id = Number.parseInt(idMatch[1]!, 10);
    if (!Number.isFinite(id) || id <= 1) continue;
    refs.push({
      id,
      name: nameMatch?.[1] ?? `Shape ${id}`,
    });
  }

  return refs;
}

function transitionSpeedAttr(durationMs: number): 'fast' | 'med' | 'slow' {
  if (durationMs <= 450) return 'fast';
  if (durationMs >= 850) return 'slow';
  return 'med';
}

/**
 * Builds valid ECMA-376 / MS-PPTX `<p:transition>` XML (wrapped in `<mc:AlternateContent>`
 * with safe `<mc:Fallback>` for Office 2010/2013/2019+ transitions such as Morph, Curtain,
 * PageCurlDouble, Cube, and Flip).
 */
export function buildTransitionXml(
  family: PptxTransitionFamily,
  durationMs: number,
  direction: 'left' | 'right' | 'up' | 'down' | 'in' | 'out',
): string {
  const spd = transitionSpeedAttr(durationMs);
  const dur = Math.max(200, Math.min(4000, Math.round(durationMs)));
  const dirShort =
    direction === 'right' ? 'r' : direction === 'up' ? 'u' : direction === 'down' ? 'd' : 'l';

  switch (family) {
    case 'morph':
      return (
        `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">` +
        `<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">` +
        `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}">` +
        `<p159:morph option="byObject"/>` +
        `</p:transition>` +
        `</mc:Choice>` +
        `<mc:Fallback><p:transition spd="${spd}"><p:fade/></p:transition></mc:Fallback>` +
        `</mc:AlternateContent>`
      );

    case 'curtain':
      return (
        `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">` +
        `<mc:Choice xmlns:p15="http://schemas.microsoft.com/office/powerpoint/2012/main" Requires="p15">` +
        `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}">` +
        `<p15:prstTrans prst="curtains"/>` +
        `</p:transition>` +
        `</mc:Choice>` +
        `<mc:Fallback><p:transition spd="${spd}"><p:fade/></p:transition></mc:Fallback>` +
        `</mc:AlternateContent>`
      );

    case 'pageCurlDouble':
      return (
        `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">` +
        `<mc:Choice xmlns:p15="http://schemas.microsoft.com/office/powerpoint/2012/main" Requires="p15">` +
        `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}">` +
        `<p15:prstTrans prst="pageCurlDouble"/>` +
        `</p:transition>` +
        `</mc:Choice>` +
        `<mc:Fallback><p:transition spd="${spd}"><p:wipe dir="l"/></p:transition></mc:Fallback>` +
        `</mc:AlternateContent>`
      );

    case 'cube':
      return (
        `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">` +
        `<mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14">` +
        `<p:transition spd="${spd}" p14:dur="${dur}">` +
        `<p14:prism dir="${dirShort}" isContent="0" isInverted="0"/>` +
        `</p:transition>` +
        `</mc:Choice>` +
        `<mc:Fallback><p:transition spd="${spd}"><p:push dir="${dirShort}"/></p:transition></mc:Fallback>` +
        `</mc:AlternateContent>`
      );

    case 'flip':
      return (
        `<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">` +
        `<mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14">` +
        `<p:transition spd="${spd}" p14:dur="${dur}">` +
        `<p14:flip dir="${dirShort}"/>` +
        `</p:transition>` +
        `</mc:Choice>` +
        `<mc:Fallback><p:transition spd="${spd}"><p:push dir="${dirShort}"/></p:transition></mc:Fallback>` +
        `</mc:AlternateContent>`
      );

    case 'push':
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:push dir="${dirShort}"/></p:transition>`;
    case 'wipe':
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:wipe dir="${dirShort}"/></p:transition>`;
    case 'zoom':
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:zoom dir="${direction === 'out' ? 'out' : 'in'}"/></p:transition>`;
    case 'circle':
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:circle/></p:transition>`;
    case 'split':
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:split orient="vert" dir="out"/></p:transition>`;
    case 'dissolve':
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:dissolve/></p:transition>`;
    case 'cut':
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:cut thruBlk="0"/></p:transition>`;
    case 'fade':
    default:
      return `<p:transition spd="${spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="${dur}"><p:fade/></p:transition>`;
  }
}

function entrancePresetMeta(effect: PptxEntranceEffect): { presetId: number; subtype: number } {
  switch (effect) {
    case 'fade':
      return { presetId: 10, subtype: 0 };
    case 'fly-up':
      return { presetId: 2, subtype: 4 };
    case 'fly-left':
      return { presetId: 2, subtype: 8 };
    case 'zoom':
      return { presetId: 53, subtype: 16 };
    case 'bounce':
      return { presetId: 26, subtype: 0 };
    case 'wipe':
      return { presetId: 22, subtype: 8 };
    case 'appear':
    default:
      return { presetId: 1, subtype: 0 };
  }
}

/**
 * Builds valid ECMA-376 `<p:timing>` XML that animates foreground content shapes
 * sequentially on slide entry using real parsed `p:cNvPr/@id` shape targets.
 */
export function buildTimingXml(
  shapeIds: number[],
  effect: PptxEntranceEffect,
  durationMs: number,
  staggerMs: number,
  trigger: 'auto' | 'click' = 'auto',
): string {
  if (shapeIds.length === 0) return '';

  const { presetId, subtype } = entrancePresetMeta(effect);
  const dur = Math.max(150, Math.min(2500, Math.round(durationMs)));
  const stepDelay = Math.max(0, Math.min(800, Math.round(staggerMs)));

  let ctnId = 1;
  const nextId = () => ctnId++;

  const rootId = nextId();
  const mainSeqId = nextId();
  const outerClickParId = trigger === 'auto' ? nextId() : 0;

  const buildAnimNode = (spid: number, animFilterId: number) =>
    effect === 'appear'
      ? ''
      : effect === 'fly-up' || effect === 'fly-left'
        ? `<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="${animFilterId}" dur="${dur}" fill="hold"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>${effect === 'fly-up' ? 'ppt_y' : 'ppt_x'}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst><p:tav tm="0"><p:val><p:strVal val="${effect === 'fly-up' ? '#ppt_y+0.06' : '#ppt_x+0.06'}"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="${effect === 'fly-up' ? '#ppt_y' : '#ppt_x'}"/></p:val></p:tav></p:tavLst></p:anim>`
        : `<p:animEffect transition="in" filter="${effect === 'wipe' ? 'wipe(right)' : effect === 'zoom' || effect === 'bounce' ? 'box(in)' : 'fade'}"><p:cBhvr><p:cTn id="${animFilterId}" dur="${dur}"/><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl></p:cBhvr></p:animEffect>`;

  if (trigger === 'click') {
    const clickGroups = shapeIds.map((spid) => {
      const clickStepId = nextId();
      const outerParId = nextId();
      const effectParId = nextId();
      const setId = nextId();
      const animFilterId = nextId();
      const animNode = buildAnimNode(spid, animFilterId);

      return (
        `<p:par>` +
        `<p:cTn id="${clickStepId}" fill="hold">` +
        `<p:stCondLst><p:cond delay="indefinite"/></p:stCondLst>` +
        `<p:childTnLst>` +
        `<p:par>` +
        `<p:cTn id="${outerParId}" fill="hold">` +
        `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
        `<p:childTnLst>` +
        `<p:par>` +
        `<p:cTn id="${effectParId}" presetID="${presetId}" presetClass="entr" presetSubtype="${subtype}" fill="hold" nodeType="clickEffect">` +
        `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
        `<p:childTnLst>` +
        `<p:set><p:cBhvr><p:cTn id="${setId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>` +
        animNode +
        `</p:childTnLst>` +
        `</p:cTn>` +
        `</p:par>` +
        `</p:childTnLst>` +
        `</p:cTn>` +
        `</p:par>` +
        `</p:childTnLst>` +
        `</p:cTn>` +
        `</p:par>`
      );
    });

    return (
      `<p:timing>` +
      `<p:tnLst>` +
      `<p:par>` +
      `<p:cTn id="${rootId}" dur="indefinite" restart="never" nodeType="tmRoot">` +
      `<p:childTnLst>` +
      `<p:seq concurrent="1" nextAc="seek">` +
      `<p:cTn id="${mainSeqId}" dur="indefinite" nodeType="mainSeq">` +
      `<p:childTnLst>${clickGroups.join('')}</p:childTnLst>` +
      `</p:cTn>` +
      `<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>` +
      `<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>` +
      `</p:seq>` +
      `</p:childTnLst>` +
      `</p:cTn>` +
      `</p:par>` +
      `</p:tnLst>` +
      `</p:timing>`
    );
  }

  const effectPars = shapeIds.map((spid, index) => {
    const outerParId = nextId();
    const effectParId = nextId();
    const setId = nextId();
    const animFilterId = nextId();
    const delay = index * stepDelay;
    const animNode = buildAnimNode(spid, animFilterId);

    return (
      `<p:par>` +
      `<p:cTn id="${outerParId}" fill="hold">` +
      `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
      `<p:childTnLst>` +
      `<p:par>` +
      `<p:cTn id="${effectParId}" presetID="${presetId}" presetClass="entr" presetSubtype="${subtype}" fill="hold" nodeType="withEffect">` +
      `<p:stCondLst><p:cond delay="${delay}"/></p:stCondLst>` +
      `<p:childTnLst>` +
      `<p:set><p:cBhvr><p:cTn id="${setId}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="${spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>` +
      animNode +
      `</p:childTnLst>` +
      `</p:cTn>` +
      `</p:par>` +
      `</p:childTnLst>` +
      `</p:cTn>` +
      `</p:par>`
    );
  });

  return (
    `<p:timing>` +
    `<p:tnLst>` +
    `<p:par>` +
    `<p:cTn id="${rootId}" dur="indefinite" restart="never" nodeType="tmRoot">` +
    `<p:childTnLst>` +
    `<p:seq concurrent="1" nextAc="seek">` +
    `<p:cTn id="${mainSeqId}" dur="indefinite" nodeType="mainSeq">` +
    `<p:childTnLst>` +
    `<p:par>` +
    `<p:cTn id="${outerClickParId}" fill="hold">` +
    `<p:stCondLst><p:cond delay="0"/></p:stCondLst>` +
    `<p:childTnLst>${effectPars.join('')}</p:childTnLst>` +
    `</p:cTn>` +
    `</p:par>` +
    `</p:childTnLst>` +
    `</p:cTn>` +
    `<p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>` +
    `<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst>` +
    `</p:seq>` +
    `</p:childTnLst>` +
    `</p:cTn>` +
    `</p:par>` +
    `</p:tnLst>` +
    `</p:timing>`
  );
}

/**
 * Injects `<p:transition>` / `<mc:AlternateContent>` and `<p:timing>` into a single slide XML
 * while strictly preserving ECMA-376 `<p:sld>` child element order:
 * `<p:cSld>` -> `<p:clrMapOvr>` -> `<p:transition>` -> `<p:timing>` -> `<p:extLst>`.
 */
export function injectMotionIntoSlideXml(
  slideXml: string,
  motion: ResolvedMotionConfig,
): string {
  // Split strictly at `</p:cSld>` so internal shape/table/chart `<p:extLst>` or
  // `<mc:AlternateContent>` nodes inside `<p:cSld>` are never touched or misidentified
  // as slide-level `<p:sld>` children.
  const cSldCloseTag = '</p:cSld>';
  const cSldCloseIdx = slideXml.indexOf(cSldCloseTag);
  if (cSldCloseIdx === -1) {
    throw new Error('Malformed slide XML: missing closing </p:cSld> tag.');
  }

  const rawHead = slideXml.slice(0, cSldCloseIdx + cSldCloseTag.length);
  const head = deduplicateSlideShapeIds(rawHead);
  let tail = slideXml.slice(cSldCloseIdx + cSldCloseTag.length);

  // Remove any pre-existing slide-level transition/timing blocks to keep injection idempotent
  tail = tail
    .replace(/<mc:AlternateContent\b[\s\S]*?<\/mc:AlternateContent>/g, '')
    .replace(/<p:transition\b[\s\S]*?<\/p:transition>/g, '')
    .replace(/<p:timing\b[\s\S]*?<\/p:timing>/g, '');

  const transitionXml = buildTransitionXml(
    motion.pptxTransition,
    motion.transitionDurationMs,
    motion.transitionDirection,
  );

  // Animate foreground shapes only (skip Morph background/decorative parallax objects starting with `!!`)
  const shapeRefs = extractSlideShapeRefs(head);
  const animatableIds = shapeRefs
    .filter((ref) => !ref.name.startsWith('!!') && !ref.name.startsWith('bg-'))
    .slice(0, 12)
    .map((ref) => ref.id);

  const timingXml =
    motion.elementAnimation !== 'none'
      ? buildTimingXml(
          animatableIds,
          motion.pptxEntrance,
          motion.elementDurationMs,
          motion.staggerMs,
          motion.pptxTrigger ?? 'auto',
        )
      : '';

  const injection = `${transitionXml}${timingXml}`;

  // Place strictly BEFORE slide-level `<p:extLst>` if present, otherwise strictly BEFORE `</p:sld>`.
  const extLstIndex = tail.indexOf('<p:extLst');
  if (extLstIndex !== -1) {
    tail = tail.slice(0, extLstIndex) + injection + tail.slice(extLstIndex);
  } else {
    const closeIdx = tail.lastIndexOf('</p:sld>');
    if (closeIdx === -1) {
      throw new Error('Malformed slide XML: missing closing </p:sld> tag.');
    }
    tail = tail.slice(0, closeIdx) + injection + tail.slice(closeIdx);
  }

  return head + tail;
}

/**
 * Post-processes a generated `.pptx` Buffer with JSZip to inject per-slide
 * OOXML transitions (including Morph, Curtain, PageCurlDouble, Cube, Flip) and
 * staggered entrance animations.
 */
export async function applyOoxmlMotionToPptx(
  pptxBuffer: Buffer,
  instructions: SlideMotionInstruction[],
): Promise<Buffer> {
  const zip = await JSZip.loadAsync(pptxBuffer);

  for (const item of instructions) {
    const slidePath = `ppt/slides/slide${item.slideNumber}.xml`;
    const file = zip.file(slidePath);
    if (!file) continue;

    const xml = await file.async('string');
    const updated = injectMotionIntoSlideXml(xml, item.motion);
    zip.file(slidePath, updated);
  }

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
