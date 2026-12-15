/**
 * banana-slides-cli — Public TypeScript / Node.js SDK
 *
 * Serverless presentation design intelligence (full UI/UX Pro Max datasets),
 * 18+ motion/transition/parallax presets + custom prompt synthesis,
 * self-contained HTML5 renderer, 100% editable native PowerPoint (.pptx)
 * OOXML renderer, and multi-platform AI chat skill exporter.
 */

export * from './types/index.js';
export * from './core/index.js';
export * from './knowledge/index.js';
export * from './motion/index.js';
export * from './renderers/diagrams/index.js';
export * from './renderers/html/index.js';
export * from './renderers/pptx/index.js';
export * from './skills/index.js';
export { createStarterDeck } from './cli/scaffold.js';
export { validateDeckSpec, type DeckValidationReport } from './cli/validate.js';
