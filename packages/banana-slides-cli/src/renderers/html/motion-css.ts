import type { ResolvedMotionConfig } from '../../types/motion.js';

/**
 * Strips characters that could break out of a CSS declaration or `<style>` block.
 */
export function sanitizeCssValue(value: string, fallback: string): string {
  const cleaned = value.replace(/[<>;{}\r\n]/g, '').trim();
  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Generates CSS transitions, 3D stage perspective animations, element entrance
 * keyframes, backdrop textures, and multi-layer parallax styles for HTML5 decks.
 */
export function buildMotionCss(motion: ResolvedMotionConfig): string {
  const { visualAtmosphere: atm } = motion;
  const safeEasing = sanitizeCssValue(motion.easing, 'cubic-bezier(0.22, 1, 0.36, 1)');

  const shadowRule = (() => {
    switch (atm.shadowStyle) {
      case 'none':
        return 'none';
      case 'hard':
        return '6px 6px 0px color-mix(in srgb, var(--text) 85%, transparent)';
      case 'glow':
        return '0 0 28px color-mix(in srgb, var(--primary) 30%, transparent), 0 12px 32px rgba(0,0,0,0.35)';
      case 'paper':
        return '0 14px 34px rgba(0,0,0,0.22), 0 2px 6px rgba(0,0,0,0.12)';
      case 'toy-brick':
        return '0 8px 0 color-mix(in srgb, var(--primary) 65%, #000), 0 14px 24px rgba(0,0,0,0.2)';
      case 'soft':
      default:
        return '0 16px 40px rgba(0,0,0,0.14)';
    }
  })();

  const backdropCss = (() => {
    switch (atm.backdropPattern) {
      case 'parchment':
        return `background-image: radial-gradient(circle at 20% 20%, rgba(200,155,84,0.16), transparent 52%), radial-gradient(circle at 80% 80%, rgba(158,59,43,0.14), transparent 55%), repeating-linear-gradient(0deg, rgba(255,248,230,0.03) 0 2px, transparent 2px 6px);`;
      case 'halftone':
        return `background-image: radial-gradient(color-mix(in srgb, var(--primary) 24%, transparent) 1.5px, transparent 1.5px); background-size: 20px 20px;`;
      case 'grid':
        return `background-image: linear-gradient(color-mix(in srgb, var(--primary) 16%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--primary) 16%, transparent) 1px, transparent 1px); background-size: 44px 44px;`;
      case 'scanlines':
        return `background-image: repeating-linear-gradient(0deg, color-mix(in srgb, var(--accent) 11%, transparent) 0 1px, transparent 1px 4px), radial-gradient(circle at 75% 20%, color-mix(in srgb, var(--primary) 25%, transparent), transparent 50%);`;
      case 'orbits':
        return `background-image: radial-gradient(circle at 82% 24%, transparent 120px, color-mix(in srgb, var(--primary) 22%, transparent) 121px, transparent 123px), radial-gradient(circle at 82% 24%, transparent 210px, color-mix(in srgb, var(--accent) 18%, transparent) 211px, transparent 213px);`;
      case 'letterbox':
        return `background-image: linear-gradient(180deg, rgba(0,0,0,0.72) 0%, rgba(0,0,0,0.72) 5%, transparent 5.2%, transparent 94.8%, rgba(0,0,0,0.72) 95%, rgba(0,0,0,0.72) 100%);`;
      case 'studs':
        return `background-image: radial-gradient(circle, color-mix(in srgb, var(--primary) 22%, transparent) 5px, transparent 6px); background-size: 36px 36px;`;
      case 'botanical':
        return `background-image: radial-gradient(ellipse at 12% 85%, color-mix(in srgb, var(--primary) 16%, transparent), transparent 48%), radial-gradient(ellipse at 88% 18%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 44%);`;
      case 'pixels':
        return `background-image: conic-gradient(color-mix(in srgb, var(--primary) 14%, transparent) 90deg, transparent 90deg 180deg, color-mix(in srgb, var(--accent) 12%, transparent) 180deg 270deg, transparent 270deg); background-size: 32px 32px;`;
      case 'watercolor':
        return `background-image: radial-gradient(circle at 18% 22%, color-mix(in srgb, var(--primary) 20%, transparent), transparent 46%), radial-gradient(circle at 84% 72%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 50%);`;
      case 'blueprint':
        return `background-image: linear-gradient(rgba(147,197,253,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(147,197,253,0.16) 1px, transparent 1px), linear-gradient(rgba(147,197,253,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(147,197,253,0.08) 1px, transparent 1px); background-size: 80px 80px, 80px 80px, 16px 16px, 16px 16px;`;
      case 'none':
      default:
        return `background-image: radial-gradient(circle at 85% 15%, color-mix(in srgb, var(--accent) 10%, transparent), transparent 45%);`;
    }
  })();

  return `
:root {
  --transition-ms: ${motion.transitionDurationMs}ms;
  --element-ms: ${motion.elementDurationMs}ms;
  --stagger-ms: ${motion.staggerMs}ms;
  --ease-motion: ${safeEasing};
  --card-radius: ${atm.borderRadiusPx}px;
  --card-shadow: ${shadowRule};
  --parallax-intensity: ${motion.parallax.enabled ? motion.parallax.intensity : 0};
}

/* Use individual CSS 'translate' property for pointer parallax so it composes
   independently from keyframe 'transform' animations (no fill-mode collision). */
.backdrop-layer {
  position: absolute;
  inset: -6%;
  pointer-events: none;
  z-index: 0;
  ${backdropCss}
  translate: calc(var(--px, 0px) * ${motion.parallax.layers.background}) calc(var(--py, 0px) * ${motion.parallax.layers.background});
  transition: translate 240ms ease-out;
}

.parallax-mid {
  translate: calc(var(--px, 0px) * ${motion.parallax.layers.midground}) calc(var(--py, 0px) * ${motion.parallax.layers.midground});
  transition: translate 220ms ease-out;
}

.parallax-fg {
  translate: calc(var(--px, 0px) * ${motion.parallax.layers.foreground}) calc(var(--py, 0px) * ${motion.parallax.layers.foreground});
  transition: translate 200ms ease-out;
}

.parallax-accent {
  translate: calc(var(--px, 0px) * ${motion.parallax.layers.accent}) calc(var(--py, 0px) * ${motion.parallax.layers.accent});
  transition: translate 180ms ease-out;
}

/* ============ SCENE TRANSITIONS (18 STYLES — GPU COMPOSITE) ============ */
.slide {
  position: absolute;
  inset: 0;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform-style: preserve-3d;
  backface-visibility: hidden;
  will-change: transform, opacity, clip-path, filter;
  transition:
    opacity var(--transition-ms) var(--ease-motion),
    transform var(--transition-ms) var(--ease-motion),
    clip-path var(--transition-ms) var(--ease-motion),
    filter var(--transition-ms) var(--ease-motion),
    visibility 0s linear var(--transition-ms);
}

.slide.is-active {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  z-index: 2;
  transform: none;
  clip-path: inset(0% 0% 0% 0%);
  filter: none;
  transition:
    opacity var(--transition-ms) var(--ease-motion),
    transform var(--transition-ms) var(--ease-motion),
    clip-path var(--transition-ms) var(--ease-motion),
    filter var(--transition-ms) var(--ease-motion),
    visibility 0s linear 0s;
}

.slide[data-transition="fade"].is-prev { opacity: 0; transform: scale(0.985); }
.slide[data-transition="fade"].is-next { opacity: 0; transform: scale(1.015); }

.slide[data-transition="push"].is-prev { opacity: 0; transform: translate3d(-100%, 0, 0); }
.slide[data-transition="push"].is-next { opacity: 0; transform: translate3d(100%, 0, 0); }

.slide[data-transition="wipe"].is-prev { opacity: 0.2; clip-path: inset(0 100% 0 0); }
.slide[data-transition="wipe"].is-next { opacity: 0.2; clip-path: inset(0 0 0 100%); }

.slide[data-transition="zoom"].is-prev { opacity: 0; transform: scale(1.22); filter: blur(4px); }
.slide[data-transition="zoom"].is-next { opacity: 0; transform: scale(0.76); filter: blur(4px); }

.slide[data-transition="morph"].is-prev { opacity: 0; transform: translate3d(-6%, -2%, 0) scale(0.94); filter: blur(3px); }
.slide[data-transition="morph"].is-next { opacity: 0; transform: translate3d(6%, 2%, 0) scale(1.06); filter: blur(3px); }

.slide[data-transition="curtain"].is-prev { opacity: 0; clip-path: inset(0 50% 0 50%); transform: scale(0.96); }
.slide[data-transition="curtain"].is-next { opacity: 0; clip-path: inset(0 50% 0 50%); transform: scale(1.04); }

.slide[data-transition="page-curl"].is-prev { opacity: 0; transform-origin: left center; transform: perspective(1800px) rotateY(-68deg) translateX(-12%); }
.slide[data-transition="page-curl"].is-next { opacity: 0; transform-origin: right center; transform: perspective(1800px) rotateY(68deg) translateX(12%); }

.slide[data-transition="flip-3d"].is-prev { opacity: 0; transform: perspective(1600px) rotateY(-95deg) scale(0.92); }
.slide[data-transition="flip-3d"].is-next { opacity: 0; transform: perspective(1600px) rotateY(95deg) scale(0.92); }

.slide[data-transition="cube-3d"].is-prev { opacity: 0; transform-origin: right center; transform: perspective(1500px) translateX(-50%) rotateY(-82deg); }
.slide[data-transition="cube-3d"].is-next { opacity: 0; transform-origin: left center; transform: perspective(1500px) translateX(50%) rotateY(82deg); }

.slide[data-transition="iris"].is-prev { opacity: 0; clip-path: circle(0% at 50% 50%); }
.slide[data-transition="iris"].is-next { opacity: 0; clip-path: circle(0% at 50% 50%); }
.slide[data-transition="iris"].is-active { clip-path: circle(120% at 50% 50%); }

.slide[data-transition="glitch"].is-prev { opacity: 0; transform: skewX(-12deg) translateX(-8%); filter: hue-rotate(65deg) contrast(1.4); }
.slide[data-transition="glitch"].is-next { opacity: 0; transform: skewX(12deg) translateX(8%); filter: hue-rotate(-65deg) contrast(1.4); }

.slide[data-transition="pixel-wipe"].is-prev { opacity: 0; clip-path: inset(0 0 100% 0); transform: translateY(-24px); }
.slide[data-transition="pixel-wipe"].is-next { opacity: 0; clip-path: inset(100% 0 0 0); transform: translateY(24px); }

.slide[data-transition="origami-fold"].is-prev { opacity: 0; transform-origin: top center; transform: perspective(1600px) rotateX(65deg) scale(0.9); }
.slide[data-transition="origami-fold"].is-next { opacity: 0; transform-origin: bottom center; transform: perspective(1600px) rotateX(-65deg) scale(0.9); }

.slide[data-transition="slash-panel"].is-prev { opacity: 0; clip-path: polygon(0 0, 0 0, 0 100%, 0 100%); transform: translateX(-8%); }
.slide[data-transition="slash-panel"].is-next { opacity: 0; clip-path: polygon(100% 0, 100% 0, 100% 100%, 100% 100%); transform: translateX(8%); }
.slide[data-transition="slash-panel"].is-active { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); }

.slide[data-transition="ink-dissolve"].is-prev { opacity: 0; filter: blur(6px) saturate(1.25); transform: scale(1.04); }
.slide[data-transition="ink-dissolve"].is-next { opacity: 0; filter: blur(6px) saturate(0.8); transform: scale(0.96); }

.slide[data-transition="whip-pan"] {
  transition-timing-function: cubic-bezier(0.85, 0, 0.15, 1);
}
.slide[data-transition="whip-pan"].is-prev { opacity: 0; transform: translate3d(-115%, 0, 0) scaleX(1.06); filter: blur(8px); }
.slide[data-transition="whip-pan"].is-next { opacity: 0; transform: translate3d(115%, 0, 0) scaleX(1.06); filter: blur(8px); }

.slide[data-transition="depth-dolly"] {
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
}
.slide[data-transition="depth-dolly"].is-prev { opacity: 0; transform: perspective(1200px) translate3d(0, 0, 140px) scale(1.08); }
.slide[data-transition="depth-dolly"].is-next { opacity: 0; transform: perspective(1200px) translate3d(0, 0, -180px) scale(0.92); }

.slide[data-transition="hard-cut"].is-prev,
.slide[data-transition="hard-cut"].is-next { opacity: 0; transform: translateX(0); transition-duration: 90ms; }

/* ============ ELEMENT ENTRANCE ANIMATIONS (13 STYLES) ============ */
.anim-item {
  opacity: 0;
}

.slide.is-active .anim-item {
  animation-duration: var(--element-ms);
  animation-timing-function: var(--ease-motion);
  animation-fill-mode: both;
  animation-delay: calc(var(--stagger-index, 0) * var(--stagger-ms));
}

.slide.is-active[data-anim="fade-up"] .anim-item { animation-name: bsFadeUp; }
.slide.is-active[data-anim="fade-scale"] .anim-item { animation-name: bsFadeScale; }
.slide.is-active[data-anim="bounce-pop"] .anim-item { animation-name: bsBouncePop; }
.slide.is-active[data-anim="brick-snap"] .anim-item { animation-name: bsBrickSnap; }
.slide.is-active[data-anim="slide-glide"] .anim-item { animation-name: bsSlideGlide; }
.slide.is-active[data-anim="kinetic-reveal"] .anim-item { animation-name: bsKineticReveal; }
.slide.is-active[data-anim="type-scan"] .anim-item { animation-name: bsTypeScan; }
.slide.is-active[data-anim="orbital-float"] .anim-item { animation-name: bsOrbitalFloat; }
.slide.is-active[data-anim="draft-draw"] .anim-item { animation-name: bsDraftDraw; }
.slide.is-active[data-anim="impact-slam"] .anim-item { animation-name: bsImpactSlam; }
.slide.is-active[data-anim="velvet-rise"] .anim-item { animation-name: bsVelvetRise; }
.slide.is-active[data-anim="pixel-step"] .anim-item { animation-name: bsPixelStep; animation-timing-function: steps(5, end); }
.slide.is-active[data-anim="none"] .anim-item { opacity: 1; animation: none; }

@keyframes bsFadeUp {
  from { opacity: 0; transform: translate3d(0, 26px, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes bsFadeScale {
  from { opacity: 0; transform: scale(0.9); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes bsBouncePop {
  0% { opacity: 0; transform: scale(0.65) translateY(34px); }
  60% { opacity: 1; transform: scale(1.06) translateY(-6px); }
  82% { transform: scale(0.97) translateY(2px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes bsBrickSnap {
  0% { opacity: 0; transform: translateY(-54px) scaleY(1.12); }
  70% { opacity: 1; transform: translateY(4px) scaleY(0.94); }
  100% { opacity: 1; transform: translateY(0) scaleY(1); }
}
@keyframes bsSlideGlide {
  from { opacity: 0; transform: translate3d(28px, 0, 0); }
  to { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes bsKineticReveal {
  from { opacity: 0; clip-path: inset(0 0 100% 0); transform: translateY(18px); }
  to { opacity: 1; clip-path: inset(0 0 0 0); transform: translateY(0); }
}
@keyframes bsTypeScan {
  from { opacity: 0; clip-path: inset(0 100% 0 0); transform: translateX(-8px); }
  to { opacity: 1; clip-path: inset(0 0 0 0); transform: translateX(0); }
}
@keyframes bsOrbitalFloat {
  from { opacity: 0; transform: translate3d(-18px, 20px, 0) rotate(-2deg) scale(0.94); }
  to { opacity: 1; transform: translate3d(0, 0, 0) rotate(0deg) scale(1); }
}
@keyframes bsDraftDraw {
  from { opacity: 0; transform: scaleX(0.88) translateX(-16px); }
  to { opacity: 1; transform: scaleX(1) translateX(0); }
}
@keyframes bsImpactSlam {
  0% { opacity: 0; transform: scale(1.24) translateY(-14px); }
  75% { opacity: 1; transform: scale(0.98) translateY(2px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}
@keyframes bsVelvetRise {
  from { opacity: 0; transform: translateY(32px); filter: blur(4px); }
  to { opacity: 1; transform: translateY(0); filter: blur(0); }
}
@keyframes bsPixelStep {
  0% { opacity: 0; transform: translateX(-24px); }
  50% { opacity: 0.7; transform: translateX(-8px); }
  100% { opacity: 1; transform: translateX(0); }
}

/* ============ VISUALIZE DIM & ILLUMINATE + 2.5D RIG LAYERS ============ */
[data-rig-layer] {
  transform-box: fill-box;
  transform-origin: center center;
  transition: transform 420ms cubic-bezier(0.22, 1, 0.36, 1);
}
.vz-camera-stage {
  width: 100%;
  height: 100%;
  transform-origin: center center;
  will-change: transform;
  transition: transform 520ms cubic-bezier(0.22, 1, 0.36, 1);
}
.vz-part {
  transition: opacity 260ms cubic-bezier(0.22, 1, 0.36, 1), filter 260ms cubic-bezier(0.22, 1, 0.36, 1);
}
.vz-diagram[data-has-focus="true"] .vz-part:not(.vz-focused) {
  opacity: 0.28;
  filter: saturate(0.22);
}
.vz-diagram[data-has-focus="true"] .vz-part.vz-focused {
  opacity: 1;
  filter: drop-shadow(0 0 8px color-mix(in srgb, var(--vz-focus-accent, #e05a1e) 42%, transparent));
}
.vz-part.vz-focused [data-vz-stroke="primary"] {
  stroke: var(--vz-focus-accent, #e05a1e);
  stroke-width: 2.4px;
}
.vz-pulse-dot {
  animation: vzPulseDot 1.8s ease-in-out infinite;
}
@keyframes vzPulseDot {
  0%, 100% { opacity: 0.95; }
  50% { opacity: 0.45; }
}

@media (prefers-reduced-motion: reduce) {
  .slide,
  .slide.is-active .anim-item,
  .backdrop-layer,
  .parallax-mid,
  .parallax-fg,
  .parallax-accent,
  .vz-part,
  .vz-pulse-dot,
  .vz-camera-stage,
  [data-rig-layer] {
    animation: none !important;
    transition: opacity 150ms linear !important;
    transform: none !important;
    translate: none !important;
    clip-path: none !important;
    filter: none !important;
  }
  .anim-item { opacity: 1 !important; }
}
`;
}
