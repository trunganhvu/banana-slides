export {
  applyOoxmlMotionToPptx,
  buildTimingXml,
  buildTransitionXml,
  deduplicateSlideShapeIds,
  extractSlideShapeRefs,
  injectMotionIntoSlideXml,
  type ParsedShapeRef,
  type SlideMotionInstruction,
} from './ooxml-motion.js';
export { renderPptxDeck, type RenderPptxOptions } from './renderer.js';
