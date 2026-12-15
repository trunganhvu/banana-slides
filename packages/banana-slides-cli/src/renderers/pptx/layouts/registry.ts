import type PptxGenJSType from 'pptxgenjs';
import type { ResolvedImageAsset, RenderedTheme } from '../../../core/index.js';
import type { BulletStyle, DeckSpec, SlideLayout, SlideSpec } from '../../../types/deck.js';

export type PptxInstance = PptxGenJSType.default;
export type PptxSlide = PptxGenJSType.default.Slide;
export type PptxTextProps = PptxGenJSType.default.TextProps;
export type PptxTableRow = PptxGenJSType.default.TableRow;

export interface PptxSlideContext {
  pptx: PptxInstance;
  slide: PptxSlide;
  spec: SlideSpec;
  slideIndex: number;
  totalSlides: number;
  theme: RenderedTheme;
  headingFont: string;
  bodyFont: string;
  slideW: number;
  slideH: number;
  contentW: number;
  language: DeckSpec['language'];
  baseDir?: string;
  bulletStyle: BulletStyle;
  resolvedImage: ResolvedImageAsset;
  hasBackdrop: boolean;
}

export type PptxLayoutHandler = (ctx: PptxSlideContext) => void;

export class PptxLayoutRegistry {
  private readonly handlers = new Map<SlideLayout, PptxLayoutHandler>();

  register(layout: SlideLayout, handler: PptxLayoutHandler): void {
    this.handlers.set(layout, handler);
  }

  render(layout: SlideLayout, ctx: PptxSlideContext): void {
    const handler = this.handlers.get(layout) ?? this.handlers.get('bullets');
    if (!handler) {
      throw new Error(`No PPTX layout handler registered for "${layout}".`);
    }
    handler(ctx);
  }
}
