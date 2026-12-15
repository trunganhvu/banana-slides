import type { ResolvedImageAsset, RenderedTheme } from '../../../core/index.js';
import type { BulletStyle, DeckSpec, SlideLayout, SlideSpec } from '../../../types/deck.js';

export interface HtmlSlideContext {
  slide: SlideSpec;
  slideIndex: number;
  totalSlides: number;
  theme: RenderedTheme;
  language: DeckSpec['language'];
  baseDir?: string;
  bulletStyle: BulletStyle;
  resolvedImage: ResolvedImageAsset;
  nextStagger: () => string;
}

export type HtmlLayoutHandler = (ctx: HtmlSlideContext) => string;

export class HtmlLayoutRegistry {
  private readonly handlers = new Map<SlideLayout, HtmlLayoutHandler>();

  register(layout: SlideLayout, handler: HtmlLayoutHandler): void {
    this.handlers.set(layout, handler);
  }

  render(layout: SlideLayout, ctx: HtmlSlideContext): string {
    const handler = this.handlers.get(layout) ?? this.handlers.get('bullets');
    if (!handler) {
      throw new Error(`No HTML layout handler registered for "${layout}".`);
    }
    return handler(ctx);
  }
}
