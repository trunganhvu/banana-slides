import type { DeckSpec } from '../../types/deck.js';

export interface HtmlRuntimeOptions {
  language: DeckSpec['language'];
  defaultParallaxIntensity: number;
  has3dDiagram: boolean;
  hasMorphIds: boolean;
}

/**
 * Generates zero-CDN interactive runtime script with:
 * - State-Safe SlideDeckController (cancels overlapping animations on rapid key navigation)
 * - On-demand Spring Physics pointer parallax (auto-stops when settled -> 0% idle CPU)
 * - Lazy-inlined FLIP Shared-Element Morphing (0 bytes overhead unless morphId is used)
 * - Spatial Camera Kinematics (camera2d pan/dolly) for 2D/2.5D Visualize diagrams
 * - Whisper-Quiet auto-hide HUD localized for English & Vietnamese
 */
export function buildHtmlRuntimeScript(opts: HtmlRuntimeOptions): string {
  const isVi = opts.language === 'vi';
  const emptyNotesText = isVi
    ? 'Chưa có ghi chú thuyết trình cho slide này.'
    : 'No speaker notes for this slide.';
  const notesPrefix = isVi ? 'Ghi chú: ' : 'Notes: ';

  const flipHelpers = opts.hasMorphIds
    ? `
      function captureMorphRects(slideEl) {
        const rects = new Map();
        if (!slideEl || prefersReducedMotion) return rects;
        slideEl.querySelectorAll('[data-morph-id]').forEach((el) => {
          const id = el.getAttribute('data-morph-id');
          if (id) rects.set(id, el.getBoundingClientRect());
        });
        return rects;
      }

      // Computes target rect in settled viewport coordinates (immune to incomingSlide 2D/3D transforms).
      function measureSettledRect(target, incomingSlide) {
        const fr = stage.getBoundingClientRect();
        let x = 0, y = 0, el = target;
        while (el && el !== incomingSlide) {
          x += el.offsetLeft - el.scrollLeft;
          y += el.offsetTop - el.scrollTop;
          el = el.offsetParent;
        }
        if (el === incomingSlide && target.offsetWidth > 0 && target.offsetHeight > 0 && fr.width > 0 && fr.height > 0) {
          return {
            left: fr.left + x,
            top: fr.top + y,
            width: target.offsetWidth,
            height: target.offsetHeight
          };
        }
        const r = target.getBoundingClientRect();
        const sr = incomingSlide.getBoundingClientRect();
        if (sr.width <= 0 || sr.height <= 0 || fr.width <= 0 || fr.height <= 0) return r;
        const kx = fr.width / sr.width;
        const ky = fr.height / sr.height;
        return {
          left: fr.left + (r.left - sr.left) * kx,
          top: fr.top + (r.top - sr.top) * ky,
          width: r.width * kx,
          height: r.height * ky
        };
      }

      function playFlipMorph(firstRects, incomingSlide) {
        if (!firstRects || firstRects.size === 0 || !incomingSlide || prefersReducedMotion) return;
        incomingSlide.querySelectorAll('[data-morph-id]').forEach((target) => {
          const id = target.getAttribute('data-morph-id');
          const first = id ? firstRects.get(id) : null;
          if (!first) return;
          if (target.classList.contains('anim-item')) {
            target.style.animation = 'none';
            target.style.opacity = '1';
          }
          const last = measureSettledRect(target, incomingSlide);
          if (last.width <= 0 || last.height <= 0 || first.width <= 0 || first.height <= 0) return;
          const dx = first.left - last.left;
          const dy = first.top - last.top;
          const sx = first.width / last.width;
          const sy = first.height / last.height;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02) return;
          if (typeof target.animate === 'function') {
            target.style.transformOrigin = 'top left';
            target.animate(
              [
                { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')' },
                { transform: 'translate(0px,0px) scale(1,1)' }
              ],
              { duration: 540, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'none' }
            );
          }
        });
      }`
    : '';

  return `    (function () {
      const slides = Array.from(document.querySelectorAll('.slide'));
      const stage = document.getElementById('deckStage');
      const progress = document.getElementById('hudProgress');
      const counter = document.getElementById('hudCounter');
      const notesDrawer = document.getElementById('notesDrawer');
      const overviewModal = document.getElementById('overviewModal');
      const overviewGrid = document.getElementById('overviewGrid');
      const hudBar = document.querySelector('.hud-bar');
      const liveRegion = document.getElementById('slideLive');
      const defaultParallaxIntensity = ${opts.defaultParallaxIntensity};
      const prefersReducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

      const VZ_ACCENTS_LIGHT = {
        orange: '#e05a1e',
        cobalt: '#2563eb',
        forest: '#15803d',
        teal: '#15803d',
        amber: '#b45309',
        gold: '#b45309',
        crimson: '#dc2626',
        ember: '#dc2626'
      };
      const VZ_ACCENTS_DARK = {
        orange: '#f2733b',
        cobalt: '#60a5fa',
        forest: '#22c55e',
        teal: '#22c55e',
        amber: '#eab308',
        gold: '#eab308',
        crimson: '#f87171',
        ember: '#f87171'
      };${flipHelpers}

      class SlideDeckController {
        constructor() {
          this.current = 0;
          this.activeParallaxIntensity = defaultParallaxIntensity;
          this.targetX = 0;
          this.targetY = 0;
          this.curX = 0;
          this.curY = 0;
          this.velX = 0;
          this.velY = 0;
          this.rafId = 0;
          this.hudTimer = 0;
          this.navEpoch = 0;
          this.bindDiagramPills();
          this.bindControls();
          this.bindTouchSwipe();
          this.bindSpringParallax();
          this.bindWhisperQuietHud();
          this.goTo(0, true);
        }

        getDiagramEl(slideEl) {
          return slideEl ? slideEl.querySelector('.vz-diagram[data-steps]') : null;
        }

        cancelActiveAnimations(slideEl) {
          if (!slideEl) return;
          slideEl.querySelectorAll('[data-morph-id]').forEach((el) => {
            el.style.animation = '';
            el.style.opacity = '';
          });
          if (typeof slideEl.getAnimations !== 'function') return;
          try {
            slideEl.getAnimations({ subtree: true }).forEach((anim) => {
              try { anim.cancel(); } catch (e) {}
            });
          } catch (e) {}
        }

        applyDiagramStep(diagEl, stepIndex) {
          if (!diagEl) return;
          let steps = [];
          try { steps = JSON.parse(diagEl.getAttribute('data-steps') || '[]'); } catch (e) { steps = []; }
          const clamped = Math.max(-1, Math.min(steps.length - 1, stepIndex));
          diagEl.setAttribute('data-active-step', String(clamped));

          diagEl.querySelectorAll('.vz-step-pill').forEach((pill) => {
            const idx = Number(pill.getAttribute('data-step-index'));
            const isCur = idx === clamped;
            pill.classList.toggle('is-current', isCur);
            pill.setAttribute('aria-selected', isCur ? 'true' : 'false');
          });

          const step = clamped >= 0 ? steps[clamped] : null;
          const captionEl = diagEl.querySelector('.vz-step-caption');
          if (captionEl) {
            captionEl.textContent = (step && step.caption) ? step.caption : (captionEl.getAttribute('data-default-caption') || '');
          }

          const focusIds = step && Array.isArray(step.focusIds) ? step.focusIds : [];
          const hasFocus = focusIds.length > 0;
          diagEl.setAttribute('data-has-focus', hasFocus ? 'true' : 'false');
          const isDarkDiag = diagEl.getAttribute('data-diagram-theme') === 'dark';
          const accentPalette = isDarkDiag ? VZ_ACCENTS_DARK : VZ_ACCENTS_LIGHT;
          const accentHex = accentPalette[(step && step.accent) || 'orange'] || accentPalette.orange;
          diagEl.style.setProperty('--vz-focus-accent', accentHex);

          diagEl.querySelectorAll('.vz-part[data-vz-id]').forEach((el) => {
            const id = el.getAttribute('data-vz-id');
            const parentId = el.getAttribute('data-vz-parent');
            const isDirect = hasFocus && focusIds.indexOf(id) !== -1;
            const isParentLit = hasFocus && Boolean(parentId) && focusIds.indexOf(parentId) !== -1;
            el.classList.toggle('vz-focused', isDirect || isParentLit);
          });

          const camStage = diagEl.querySelector('.vz-camera-stage');
          if (camStage) {
            if (!prefersReducedMotion && step && step.camera2d) {
              const cx = Number(step.camera2d.x) || 0;
              const cy = Number(step.camera2d.y) || 0;
              const cs = Number(step.camera2d.scale) || 1;
              camStage.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) scale(' + cs + ')';
            } else {
              camStage.style.transform = 'none';
            }
          }${
            opts.has3dDiagram
              ? `
          const stageId = diagEl.getAttribute('data-stage-id');
          if (stageId && window.__bsDiagram3d && window.__bsDiagram3d[stageId]) {
            window.__bsDiagram3d[stageId].applyStep(step);
          }`
              : ''
          }
        }

        stepForward() {
          const diagEl = this.getDiagramEl(slides[this.current]);
          if (diagEl) {
            let steps = [];
            try { steps = JSON.parse(diagEl.getAttribute('data-steps') || '[]'); } catch (e) { steps = []; }
            const curStep = Number(diagEl.getAttribute('data-active-step'));
            if (curStep < steps.length - 1) {
              this.applyDiagramStep(diagEl, curStep + 1);
              return;
            }
          }
          this.goTo(this.current + 1);
        }

        stepBackward() {
          const diagEl = this.getDiagramEl(slides[this.current]);
          if (diagEl) {
            const curStep = Number(diagEl.getAttribute('data-active-step'));
            if (curStep > -1) {
              this.applyDiagramStep(diagEl, curStep - 1);
              return;
            }
          }
          this.goTo(this.current - 1);
        }

        goTo(nextIdx, isInitial = false) {
          const clampedIdx = Math.max(0, Math.min(slides.length - 1, nextIdx));
          const prevSlide = slides[this.current];
          const incomingSlide = slides[clampedIdx];
          if (!isInitial && clampedIdx === this.current) return;

          this.navEpoch += 1;
          if (!isInitial) {
            this.cancelActiveAnimations(prevSlide);
            this.cancelActiveAnimations(incomingSlide);
          }
          const morphRects = ${opts.hasMorphIds ? '!isInitial ? captureMorphRects(prevSlide) : null' : 'null'};

          this.current = clampedIdx;
          slides.forEach((slide, i) => {
            slide.classList.remove('is-active', 'is-prev', 'is-next');
            if (i === this.current) slide.classList.add('is-active');
            else if (i < this.current) slide.classList.add('is-prev');
            else slide.classList.add('is-next');
            if (i === this.current) { slide.removeAttribute('aria-hidden'); slide.removeAttribute('inert'); }
            else { slide.setAttribute('aria-hidden', 'true'); slide.setAttribute('inert', ''); }
          });
          ${opts.hasMorphIds ? 'if (morphRects) playFlipMorph(morphRects, incomingSlide);' : ''}

          const pct = slides.length > 1 ? ((this.current + 1) / slides.length) * 100 : 100;
          progress.style.width = pct + '%';
          counter.textContent = (this.current + 1) + ' / ' + slides.length;
          if (liveRegion && !isInitial) liveRegion.textContent = incomingSlide.getAttribute('aria-label') || ('Slide ' + (this.current + 1));
          const notes = incomingSlide.getAttribute('data-notes') || '${emptyNotesText}';
          notesDrawer.textContent = '${notesPrefix}' + notes;

          const rawSlideParallax = incomingSlide.getAttribute('data-parallax-intensity');
          this.activeParallaxIntensity = rawSlideParallax !== null ? Number(rawSlideParallax) || 0 : defaultParallaxIntensity;
          this.resetParallax();

          const activeDiag = this.getDiagramEl(incomingSlide);
          if (activeDiag) {
            this.applyDiagramStep(activeDiag, Number(activeDiag.getAttribute('data-active-step') || -1));
          }${
            opts.has3dDiagram
              ? ` else {
            const stage3d = incomingSlide.querySelector('.vz-3d-stage');
            const sid = stage3d && stage3d.getAttribute('data-stage-id');
            if (sid && window.__bsDiagram3d && window.__bsDiagram3d[sid]) {
              window.__bsDiagram3d[sid].renderNow();
            }
          }`
              : ''
          }
          this.wakeHud();
        }

        resetParallax() {
          this.targetX = 0; this.targetY = 0;
          this.curX = 0; this.curY = 0;
          this.velX = 0; this.velY = 0;
          if (this.rafId) {
            cancelAnimationFrame(this.rafId);
            this.rafId = 0;
          }
          stage.style.setProperty('--px', '0px');
          stage.style.setProperty('--py', '0px');
        }

        buildOverview() {
          overviewGrid.textContent = '';
          slides.forEach((slide, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'overview-item' + (i === this.current ? ' current' : '');
            const heading = slide.querySelector('h1, h2');
            const numDiv = document.createElement('div');
            numDiv.style.cssText = 'font-size:12px;opacity:0.7;margin-bottom:6px;';
            numDiv.textContent = 'Slide ' + (i + 1);
            const titleDiv = document.createElement('div');
            titleDiv.style.fontWeight = '700';
            titleDiv.textContent = heading ? (heading.textContent || 'Slide ' + (i + 1)) : 'Slide ' + (i + 1);
            btn.appendChild(numDiv);
            btn.appendChild(titleDiv);
            btn.addEventListener('click', () => {
              this.goTo(i);
              if (this.setOverview) this.setOverview(false); else overviewModal.classList.remove('open');
            });
            overviewGrid.appendChild(btn);
          });
        }

        bindDiagramPills() {
          document.querySelectorAll('.vz-diagram[data-steps]').forEach((diagEl) => {
            diagEl.querySelectorAll('.vz-step-pill').forEach((pill) => {
              pill.addEventListener('click', (e) => {
                e.stopPropagation();
                this.applyDiagramStep(diagEl, Number(pill.getAttribute('data-step-index')));
              });
            });
          });
        }

        bindControls() {
          document.getElementById('btnPrev').addEventListener('click', () => this.stepBackward());
          document.getElementById('btnNext').addEventListener('click', () => this.stepForward());
          document.getElementById('btnNotes').addEventListener('click', () => notesDrawer.classList.toggle('open'));
          let overviewReturnFocus = null;
          const setOverview = (open) => {
            if (open) {
              this.buildOverview();
              overviewReturnFocus = document.activeElement;
              overviewModal.classList.add('open');
              const first = overviewModal.querySelector('.overview-item.current, .overview-item, button');
              if (first) first.focus();
            } else {
              overviewModal.classList.remove('open');
              if (overviewReturnFocus && overviewReturnFocus.focus) overviewReturnFocus.focus();
              overviewReturnFocus = null;
            }
          };
          this.setOverview = setOverview;
          document.getElementById('btnOverview').addEventListener('click', () => setOverview(!overviewModal.classList.contains('open')));
          document.getElementById('btnCloseOverview').addEventListener('click', () => setOverview(false));
          overviewModal.addEventListener('click', (e) => { if (e.target === overviewModal) setOverview(false); });
          overviewModal.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab') return;
            const items = Array.from(overviewModal.querySelectorAll('button'));
            if (items.length === 0) return;
            const firstEl = items[0];
            const lastEl = items[items.length - 1];
            if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
            else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
          });
          document.getElementById('btnFs').addEventListener('click', () => {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
            else document.exitFullscreen?.();
          });

          window.addEventListener('keydown', (e) => {
            const activeTag = document.activeElement ? document.activeElement.tagName : '';
            if (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag) || document.activeElement?.isContentEditable) return;
            if (e.key === 'Escape') { if (overviewModal.classList.contains('open')) setOverview(false); return; }
            if (overviewModal.classList.contains('open')) return;
            if (e.key === ' ' && ['BUTTON', 'A'].includes(activeTag)) return;
            if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); this.stepForward(); }
            else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); this.stepBackward(); }
            else if (e.key === 'Home') this.goTo(0);
            else if (e.key === 'End') this.goTo(slides.length - 1);
            else if (e.key === 'n' || e.key === 'N') notesDrawer.classList.toggle('open');
            else if (e.key === 'o' || e.key === 'O') setOverview(true);
            else if (e.key === 'f' || e.key === 'F') {
              if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
              else document.exitFullscreen?.();
            }
          });
        }

        bindTouchSwipe() {
          let touchStartX = 0;
          let touchIn3d = false;
          stage.addEventListener('touchstart', (e) => {
            touchIn3d = Boolean(e.target && e.target.closest && e.target.closest('.vz-3d-stage'));
            touchStartX = e.touches[0].clientX;
          }, { passive: true });
          stage.addEventListener('touchend', (e) => {
            if (touchIn3d) { touchIn3d = false; return; }
            const dx = e.changedTouches[0].clientX - touchStartX;
            if (Math.abs(dx) > 45) {
              if (dx < 0) this.stepForward();
              else this.stepBackward();
            }
          }, { passive: true });
        }

        bindSpringParallax() {
          if (prefersReducedMotion) return;
          const stiffness = 140;
          const damping = 20;
          let lastTs = 0;

          const stepSpring = (ts) => {
            this.rafId = 0;
            if (this.activeParallaxIntensity <= 0) {
              this.resetParallax();
              return;
            }
            const dt = lastTs ? Math.min(0.05, Math.max(0.008, (ts - lastTs) / 1000)) : 0.016;
            lastTs = ts;

            const ax = (this.targetX - this.curX) * stiffness - this.velX * damping;
            const ay = (this.targetY - this.curY) * stiffness - this.velY * damping;
            this.velX += ax * dt;
            this.velY += ay * dt;
            this.curX += this.velX * dt;
            this.curY += this.velY * dt;

            stage.style.setProperty('--px', this.curX.toFixed(2) + 'px');
            stage.style.setProperty('--py', this.curY.toFixed(2) + 'px');

            const settled =
              Math.abs(this.targetX - this.curX) < 0.05 &&
              Math.abs(this.targetY - this.curY) < 0.05 &&
              Math.abs(this.velX) < 0.05 &&
              Math.abs(this.velY) < 0.05;
            if (settled) {
              this.curX = this.targetX;
              this.curY = this.targetY;
              this.velX = 0;
              this.velY = 0;
              stage.style.setProperty('--px', this.curX.toFixed(2) + 'px');
              stage.style.setProperty('--py', this.curY.toFixed(2) + 'px');
              lastTs = 0;
              return;
            }
            this.rafId = requestAnimationFrame(stepSpring);
          };

          window.addEventListener('pointermove', (e) => {
            this.wakeHud();
            if (this.activeParallaxIntensity <= 0) {
              if (this.rafId) this.resetParallax();
              return;
            }
            const maxShift = 28 * this.activeParallaxIntensity;
            const nx = (e.clientX / window.innerWidth) - 0.5;
            const ny = (e.clientY / window.innerHeight) - 0.5;
            this.targetX = -nx * maxShift;
            this.targetY = -ny * maxShift;
            if (!this.rafId) {
              lastTs = 0;
              this.rafId = requestAnimationFrame(stepSpring);
            }
          }, { passive: true });
        }

        wakeHud() {
          if (!hudBar) return;
          hudBar.classList.remove('is-idle');
          if (this.hudTimer) clearTimeout(this.hudTimer);
          this.hudTimer = setTimeout(() => {
            if (hudBar) hudBar.classList.add('is-idle');
          }, 2200);
        }

        bindWhisperQuietHud() {
          if (!hudBar) return;
          this.wakeHud();
        }
      }

      window.__bsController = new SlideDeckController();
    })();`;
}
