export {
  applyOoxmlMotionToPptx,
  buildTimingXml,
  buildTransitionXml,
  extractSlideShapeRefs,
  injectMotionIntoSlideXml,
  type ParsedShapeRef,
  type SlideMotionInstruction,
} from './ooxml-motion.js';
export { renderPptxDeck, type RenderPptxOptions } from './renderer.js';
