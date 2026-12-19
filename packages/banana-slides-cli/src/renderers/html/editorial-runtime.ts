export interface EditorialRuntimeOptions {
  isEditorialMode: boolean;
  language: 'en' | 'vi';
  defaultColorMode: 'light' | 'dark';
}

/**
 * Generates zero-CDN interactive runtime script for Editorial components
 * (pointer-type-aware SVG charts, sticky scrollytelling, segmented pill tabs,
 * expandable leaderboard rows, timeline scrubber, methodology popover,
 * portal-inheriting View Transitions lightbox, offline PNG export, offscreen auto-pause)
 * plus Editorial shell features (Zero-FOUC persisted Light/Dark toggle, branch-tree Contents drawer,
 * inert background lock, preventScroll focus, header portal sync, and collision-aware progress ring).
 */
export function buildEditorialRuntimeScript(opts: EditorialRuntimeOptions): string {
  const shellCode = opts.isEditorialMode
    ? `
      // Light / Dark live mode toggle with localStorage persistence
      const rootEl = document.documentElement;
      const btnTheme = document.getElementById('btnThemeMode');
      const edMain = document.getElementById('edMain');
      const edHeader = document.getElementById('edHeader');

      function syncThemeBtn() {
        if (!btnTheme) return;
        const dark = rootEl.getAttribute('data-mode') === 'dark';
        btnTheme.setAttribute('aria-pressed', dark ? 'true' : 'false');
        btnTheme.textContent = dark ? (btnTheme.getAttribute('data-dark-label') || 'Dark') : (btnTheme.getAttribute('data-light-label') || 'Light');
      }
      if (!rootEl.getAttribute('data-mode')) {
        rootEl.setAttribute('data-mode', '${opts.defaultColorMode}');
      }
      syncThemeBtn();
      if (btnTheme) {
        btnTheme.addEventListener('click', () => {
          const next = rootEl.getAttribute('data-mode') === 'dark' ? 'light' : 'dark';
          rootEl.setAttribute('data-mode', next);
          try { window.localStorage.setItem('bs-editorial-mode', next); } catch (e) {}
          syncThemeBtn();
        });
      }

      // Slide-over Branch-Tree Contents Drawer with inert background lock
      const btnContents = document.getElementById('btnContents');
      const btnCloseContents = document.getElementById('btnCloseContents');
      const contentsDrawer = document.getElementById('contentsDrawer');
      const drawerBackdrop = document.getElementById('contentsBackdrop');
      let drawerReturnFocus = null;

      syncBackgroundInert = function () {
        const drawerIsOpen = Boolean(contentsDrawer && contentsDrawer.classList.contains('open'));
        const modalIsOpen = Boolean(expandModal && expandModal.classList.contains('open'));
        const lock = drawerIsOpen || modalIsOpen;
        if (edMain) {
          if (lock) edMain.setAttribute('inert', '');
          else edMain.removeAttribute('inert');
        }
        if (edHeader) {
          if (lock) edHeader.setAttribute('inert', '');
          else edHeader.removeAttribute('inert');
        }
      };

      function setDrawerOpen(open) {
        if (!contentsDrawer || !drawerBackdrop) return;
        if (open) {
          drawerReturnFocus = document.activeElement;
          contentsDrawer.classList.add('open');
          contentsDrawer.removeAttribute('aria-hidden');
          drawerBackdrop.classList.add('open');
          syncBackgroundInert();
          if (btnCloseContents && btnCloseContents.focus) btnCloseContents.focus({ preventScroll: true });
        } else {
          contentsDrawer.classList.remove('open');
          contentsDrawer.setAttribute('aria-hidden', 'true');
          drawerBackdrop.classList.remove('open');
          syncBackgroundInert();
          if (drawerReturnFocus && drawerReturnFocus.focus) drawerReturnFocus.focus({ preventScroll: true });
          drawerReturnFocus = null;
        }
      }
      if (btnContents) btnContents.addEventListener('click', () => setDrawerOpen(!contentsDrawer.classList.contains('open')));
      if (btnCloseContents) btnCloseContents.addEventListener('click', () => setDrawerOpen(false));
      if (drawerBackdrop) drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));

      function jumpToSection(target) {
        if (!target) return;
        let el = null;
        if (/^\\d+$/.test(String(target))) {
          const idx = Math.max(0, Number(target) - 1);
          el = document.querySelector('.ed-section[data-index="' + idx + '"]');
        } else {
          el = document.getElementById(String(target)) || document.querySelector('.ed-section[data-slide-id="' + target + '"]');
        }
        if (el) {
          el.classList.add('ed-visible');
          el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
        }
      }

      document.querySelectorAll('.ed-drawer-item[data-jump-target], .ed-chapter-card[data-jump-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-jump-target');
          setDrawerOpen(false);
          jumpToSection(target);
        });
      });

      // Scroll-progress ring + Header portal sync + Collision-aware Back-to-Top
      const btnBackTop = document.getElementById('btnBackTop');
      const ringProg = document.getElementById('edRingProg');
      const ringCircumference = 119.38;
      let scrollRaf = 0;

      function updateScrollProgress() {
        scrollRaf = 0;
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
        if (ringProg) {
          ringProg.style.strokeDasharray = String(ringCircumference);
          ringProg.style.strokeDashoffset = String(ringCircumference * (1 - pct));
        }

        const secs = Array.from(document.querySelectorAll('.ed-section'));
        let activeIdx = 0;
        let headerOverPortal = false;
        for (const s of secs) {
          const rect = s.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.42) {
            activeIdx = Number(s.getAttribute('data-index') || 0);
          }
          if (rect.top <= 32 && rect.bottom >= 32 && s.hasAttribute('data-portal')) {
            headerOverPortal = true;
          }
        }
        if (edHeader) edHeader.setAttribute('data-over-portal', headerOverPortal ? 'true' : 'false');

        document.querySelectorAll('.ed-drawer-item').forEach((item) => {
          const isCur = Number(item.getAttribute('data-slide-idx')) === activeIdx;
          item.classList.toggle('is-active', isCur);
        });

        // Collision-aware floating back-to-top button
        if (btnBackTop) {
          const btRect = btnBackTop.getBoundingClientRect();
          const obstacles = document.querySelectorAll('.ed-scrub-controls, .ed-section-meta');
          let overPlayer = false;
          for (let i = 0; i < obstacles.length; i += 1) {
            const or = obstacles[i].getBoundingClientRect();
            const hitsV = or.bottom >= window.innerHeight - 78 && or.top <= window.innerHeight;
            const hitsH = or.right >= btRect.left - 16 && or.left <= btRect.right + 16;
            if (hitsV && hitsH) { overPlayer = true; break; }
          }
          btnBackTop.setAttribute('data-over-player', overPlayer ? 'true' : 'false');
        }
      }

      window.addEventListener('scroll', () => {
        if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollProgress);
      }, { passive: true });
      window.addEventListener('resize', () => {
        if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScrollProgress);
      }, { passive: true });
      updateScrollProgress();

      if (btnBackTop) {
        btnBackTop.addEventListener('click', () => {
          window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
        });
      }

      // IntersectionObserver section reveal + count-up counters
      const sections = Array.from(document.querySelectorAll('.ed-section'));
      if ('IntersectionObserver' in window && !prefersReduced) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('ed-visible');
            entry.target.querySelectorAll('.ed-flow-num[data-count-to]').forEach(animateCounter);
            io.unobserve(entry.target);
          });
        }, { threshold: 0.08 });
        sections.forEach((s, i) => {
          if (i === 0) {
            s.classList.add('ed-visible');
            s.querySelectorAll('.ed-flow-num[data-count-to]').forEach(animateCounter);
          } else {
            s.classList.add('ed-reveal');
            io.observe(s);
          }
        });
      } else {
        sections.forEach((s) => {
          s.classList.add('ed-visible');
          s.querySelectorAll('.ed-flow-num[data-count-to]').forEach(animateCounter);
        });
      }

      // Sticky Scrollytelling scroll observer
      document.querySelectorAll('[data-ed-scrolly]').forEach((scrolly) => {
        const stepEls = Array.from(scrolly.querySelectorAll('.ed-scrolly-step'));
        if ('IntersectionObserver' in window && stepEls.length > 0 && typeof scrolly.__activateStep === 'function') {
          const sio = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              const idx = Number(entry.target.getAttribute('data-step-idx') || 0);
              scrolly.__activateStep(idx);
            });
          }, { rootMargin: '-32% 0px -46% 0px', threshold: 0.05 });
          stepEls.forEach((el) => sio.observe(el));
        }
      });

      // Offscreen flow-stream auto-pause
      const flowWraps = Array.from(document.querySelectorAll('.ed-flow-wrap[data-flow-wrap]'));
      if ('IntersectionObserver' in window && flowWraps.length > 0) {
        const fio = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            entry.target.setAttribute('data-onscreen', entry.isIntersecting ? 'true' : 'false');
          });
        }, { threshold: 0.02 });
        flowWraps.forEach((fw) => fio.observe(fw));
      } else {
        flowWraps.forEach((fw) => fw.setAttribute('data-onscreen', 'true'));
      }

      // Deep-link ?expand=<sectionId> on initial load
      try {
        const params = new URLSearchParams(window.location.search);
        const expandId = params.get('expand');
        if (expandId) {
          const targetSec = document.getElementById(expandId);
          const btn = targetSec ? targetSec.querySelector('.ed-expand-btn') : null;
          if (btn) btn.click();
        }
      } catch (e) {}

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (contentsDrawer && contentsDrawer.classList.contains('open')) setDrawerOpen(false);
          closeExpandModal();
        }
      });
    `
    : `
      document.querySelectorAll('.ed-flow-num[data-count-to]').forEach(animateCounter);
      document.querySelectorAll('.ed-flow-wrap[data-flow-wrap]').forEach((fw) => fw.setAttribute('data-onscreen', 'true'));
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeExpandModal();
      });
    `;

  return `    (function () {
      const prefersReduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      let syncBackgroundInert = function () {};

      function animateCounter(el) {
        if (!el || el.getAttribute('data-counted') === '1') return;
        el.setAttribute('data-counted', '1');
        const target = Number(el.getAttribute('data-count-to'));
        const suffix = el.getAttribute('data-count-suffix') || '';
        if (!Number.isFinite(target) || prefersReduced) {
          el.textContent = (Number.isFinite(target) ? target.toLocaleString('en-US') : '') + suffix;
          return;
        }
        const start = performance.now();
        const dur = 750;
        const isFloat = Math.abs(target % 1) > 0.001;
        function tick(now) {
          const t = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - t, 3);
          const cur = target * eased;
          el.textContent = (isFloat ? cur.toFixed(1) : Math.round(cur).toLocaleString('en-US')) + suffix;
          if (t < 1) requestAnimationFrame(tick);
          else el.textContent = target.toLocaleString('en-US') + suffix;
        }
        requestAnimationFrame(tick);
      }

      // Pointer-Type-Aware interactive SVG chart overlay (mouse hides on leave; touch retains tooltip)
      function bindInteractiveCharts(root) {
        const SVG_NS = 'http://www.w3.org/2000/svg';
        root.querySelectorAll('.chart-frame[data-chart-meta]').forEach((frame) => {
          if (frame.getAttribute('data-chart-bound') === '1') return;
          frame.setAttribute('data-chart-bound', '1');
          let meta = null;
          try { meta = JSON.parse(frame.getAttribute('data-chart-meta') || 'null'); } catch (e) { meta = null; }
          const svg = frame.querySelector('svg.chart-svg');
          if (!meta || !svg || !Array.isArray(meta.labels) || meta.labels.length === 0) return;

          const tooltip = document.createElement('div');
          tooltip.className = 'ed-chart-tooltip';
          tooltip.setAttribute('hidden', '');
          frame.appendChild(tooltip);

          function showTooltipAt(clientX, clientY, titleText, rows) {
            tooltip.textContent = '';
            const tDiv = document.createElement('div');
            tDiv.className = 'ed-tt-title';
            tDiv.textContent = titleText;
            tooltip.appendChild(tDiv);
            rows.forEach((r) => {
              const row = document.createElement('div');
              row.className = 'ed-tt-row';
              const nameSpan = document.createElement('span');
              nameSpan.className = 'ed-tt-name';
              const sw = document.createElement('i');
              sw.className = 'ed-tt-swatch';
              sw.style.background = r.color;
              nameSpan.appendChild(sw);
              nameSpan.appendChild(document.createTextNode(r.name));
              const valSpan = document.createElement('span');
              valSpan.className = 'ed-tt-val';
              valSpan.textContent = r.val;
              row.appendChild(nameSpan);
              row.appendChild(valSpan);
              tooltip.appendChild(row);
            });
            tooltip.removeAttribute('hidden');
            const fr = frame.getBoundingClientRect();
            const tw = tooltip.offsetWidth || 160;
            const th = tooltip.offsetHeight || 60;
            let left = clientX - fr.left + 14;
            if (left + tw > fr.width - 8) left = Math.max(8, clientX - fr.left - tw - 14);
            let top = clientY - fr.top - th - 10;
            if (top < 6) top = Math.min(Math.max(6, fr.height - th - 6), clientY - fr.top + 14);
            tooltip.style.left = Math.round(left) + 'px';
            tooltip.style.top = Math.round(top) + 'px';
          }

          if (meta.type === 'pie' || meta.type === 'donut') {
            svg.querySelectorAll('[data-slice-idx]').forEach((slice) => {
              const sIdx = Number(slice.getAttribute('data-slice-idx'));
              function handleSlice(e) {
                const label = meta.labels[sIdx] || '';
                const val = Number(meta.values[sIdx] || 0);
                const pct = meta.total > 0 ? Math.round((val / meta.total) * 100) : 0;
                showTooltipAt(e.clientX, e.clientY, label, [
                  { name: pct + '%', val: val.toLocaleString('en-US'), color: meta.colors[sIdx] || '#ff5e1f' },
                ]);
              }
              slice.addEventListener('pointermove', handleSlice);
              slice.addEventListener('pointerdown', handleSlice);
              slice.addEventListener('pointerleave', (e) => {
                if (e.pointerType === 'mouse') tooltip.setAttribute('hidden', '');
              });
            });
            return;
          }

          const pad = meta.pad || { top: 32, right: 24, bottom: 56, left: 68 };
          const plotW = Math.max(1, (meta.width || 760) - pad.left - pad.right);
          const plotH = Math.max(1, (meta.height || 340) - pad.top - pad.bottom);

          const crosshair = document.createElementNS(SVG_NS, 'line');
          crosshair.setAttribute('class', 'ed-chart-crosshair');
          crosshair.setAttribute('y1', String(pad.top));
          crosshair.setAttribute('y2', String(pad.top + plotH));
          crosshair.setAttribute('x1', String(pad.left));
          crosshair.setAttribute('x2', String(pad.left));
          crosshair.style.display = 'none';
          svg.appendChild(crosshair);

          const hit = document.createElementNS(SVG_NS, 'rect');
          hit.setAttribute('class', 'ed-chart-hit');
          hit.setAttribute('x', String(pad.left));
          hit.setAttribute('y', String(pad.top));
          hit.setAttribute('width', String(plotW));
          hit.setAttribute('height', String(plotH));
          hit.setAttribute('fill', 'transparent');
          svg.appendChild(hit);

          function handlePlotPointer(e) {
            const sr = svg.getBoundingClientRect();
            if (sr.width <= 0) return;
            const vbX = ((e.clientX - sr.left) / sr.width) * (meta.width || 760);
            const rel = Math.max(0, Math.min(plotW, vbX - pad.left));
            const n = meta.labels.length;
            let idx = 0;
            let colX = pad.left + plotW / 2;
            if (n > 1) {
              if (meta.type === 'bar') {
                const gw = plotW / n;
                idx = Math.max(0, Math.min(n - 1, Math.floor(rel / gw)));
                colX = pad.left + idx * gw + gw / 2;
              } else {
                const sx = plotW / (n - 1);
                idx = Math.max(0, Math.min(n - 1, Math.round(rel / sx)));
                colX = pad.left + idx * sx;
              }
            }
            crosshair.setAttribute('x1', colX.toFixed(1));
            crosshair.setAttribute('x2', colX.toFixed(1));
            crosshair.style.display = '';
            const rows = (meta.series || []).map((s) => {
              const v = s.values ? s.values[idx] : null;
              return {
                name: s.name,
                color: s.color || '#ff5e1f',
                val: typeof v === 'number' && Number.isFinite(v) ? String(Number(v.toFixed(2))) : 'n/a',
              };
            });
            showTooltipAt(e.clientX, e.clientY, meta.labels[idx] || '', rows);
          }

          hit.addEventListener('pointermove', handlePlotPointer);
          hit.addEventListener('pointerdown', handlePlotPointer);
          hit.addEventListener('pointerleave', (e) => {
            if (e.pointerType === 'mouse') {
              crosshair.style.display = 'none';
              tooltip.setAttribute('hidden', '');
            }
          });
        });
      }

      // Sticky Scrollytelling activation + 1lh fold on past steps
      function bindScrollytelling(root) {
        root.querySelectorAll('[data-ed-scrolly]').forEach((scrolly) => {
          const steps = Array.from(scrolly.querySelectorAll('.ed-scrolly-step'));
          const metricEl = scrolly.querySelector('.ed-scrolly-metric');
          const capEl = scrolly.querySelector('.ed-scrolly-caption');
          if (steps.length === 0) return;

          function activateStep(idx) {
            const clamped = Math.max(0, Math.min(steps.length - 1, idx));
            steps.forEach((st, i) => {
              st.classList.toggle('is-active', i === clamped);
              st.classList.toggle('is-past', i < clamped);
            });
            const active = steps[clamped];
            const caption = active.getAttribute('data-caption') || '';
            if (capEl) capEl.textContent = caption;
            const rawMetric = active.getAttribute('data-metric-json') || '';
            if (metricEl) {
              if (rawMetric) {
                try {
                  const m = JSON.parse(rawMetric);
                  metricEl.textContent = '';
                  const vSpan = document.createElement('span');
                  vSpan.className = 'ed-scrolly-metric-val';
                  vSpan.textContent = m.value || '';
                  const lSpan = document.createElement('span');
                  lSpan.className = 'ed-scrolly-metric-lbl';
                  lSpan.textContent = m.label || '';
                  metricEl.appendChild(vSpan);
                  metricEl.appendChild(lSpan);
                  if (m.delta) {
                    const dSpan = document.createElement('span');
                    dSpan.className = 'ed-scrolly-metric-delta';
                    dSpan.textContent = m.delta;
                    metricEl.appendChild(dSpan);
                  }
                  metricEl.removeAttribute('hidden');
                } catch (e) {
                  metricEl.setAttribute('hidden', '');
                }
              } else {
                metricEl.setAttribute('hidden', '');
              }
            }
          }

          scrolly.__activateStep = activateStep;
          steps.forEach((st, i) => {
            st.addEventListener('click', () => activateStep(i));
            st.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateStep(i); }
            });
          });
        });
      }

      // Segmented Pill Tabs, Leaderboard & Timeline Scrubber bindings (reusable on cloned modal content)
      function bindInteractiveContainers(root) {
        root.querySelectorAll('[data-ed-tabs]').forEach((mod) => {
          const tabs = Array.from(mod.querySelectorAll('[role="tab"]'));
          const panels = Array.from(mod.querySelectorAll('[role="tabpanel"]'));
          function selectTab(idx) {
            tabs.forEach((t, i) => {
              const active = i === idx;
              t.classList.toggle('is-active', active);
              t.setAttribute('aria-selected', active ? 'true' : 'false');
            });
            panels.forEach((p, i) => {
              const active = i === idx;
              p.classList.toggle('is-active', active);
              if (active) {
                p.removeAttribute('hidden');
                p.querySelectorAll('.ed-flow-num[data-count-to]').forEach(animateCounter);
              } else {
                p.setAttribute('hidden', '');
              }
            });
          }
          tabs.forEach((tab, i) => {
            tab.addEventListener('click', () => selectTab(i));
            tab.addEventListener('keydown', (e) => {
              if (e.key === 'ArrowRight') { e.preventDefault(); const n = (i + 1) % tabs.length; selectTab(n); tabs[n].focus({ preventScroll: true }); }
              if (e.key === 'ArrowLeft') { e.preventDefault(); const p = (i - 1 + tabs.length) % tabs.length; selectTab(p); tabs[p].focus({ preventScroll: true }); }
            });
          });
        });

        root.querySelectorAll('.ed-lb-trigger').forEach((btn) => {
          btn.addEventListener('click', () => {
            const detail = btn.parentElement ? btn.parentElement.querySelector('.ed-lb-detail') : null;
            if (!detail) return;
            const expanded = btn.getAttribute('aria-expanded') === 'true';
            btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
            if (expanded) detail.setAttribute('hidden', '');
            else detail.removeAttribute('hidden');
          });
        });

        root.querySelectorAll('[data-ed-scrubber]').forEach((wrap) => {
          let frames = [];
          try { frames = JSON.parse(wrap.getAttribute('data-frames') || '[]'); } catch (e) { frames = []; }
          if (frames.length === 0) return;
          const range = wrap.querySelector('.ed-scrub-range');
          const playBtn = wrap.querySelector('.ed-scrub-play');
          const cols = Array.from(wrap.querySelectorAll('.ed-scrub-col'));
          const wps = Array.from(wrap.querySelectorAll('.ed-scrub-wp'));
          const titleEl = wrap.querySelector('.ed-scrub-readout-title');
          const capEl = wrap.querySelector('.ed-scrub-caption');
          let badgeEl = wrap.querySelector('.ed-scrub-badge');
          let timer = 0;

          function setFrame(idx) {
            const clamped = Math.max(0, Math.min(frames.length - 1, idx));
            wrap.setAttribute('data-active-frame', String(clamped));
            if (range) range.value = String(clamped);
            cols.forEach((c, i) => {
              c.classList.toggle('is-active', i <= clamped);
              c.classList.toggle('is-current', i === clamped);
            });
            wps.forEach((w) => {
              w.classList.toggle('is-active', Number(w.getAttribute('data-frame-idx')) === clamped);
            });
            const f = frames[clamped];
            if (f && titleEl) titleEl.textContent = f.label + ' \\u2014 ' + f.total;
            if (capEl) capEl.textContent = (f && f.caption) ? f.caption : '';
            if (f && f.highlight) {
              if (!badgeEl) {
                badgeEl = document.createElement('span');
                badgeEl.className = 'ed-scrub-badge';
                if (titleEl && titleEl.parentElement) titleEl.parentElement.insertBefore(badgeEl, capEl);
              }
              badgeEl.textContent = f.highlight;
              badgeEl.style.display = '';
            } else if (badgeEl) {
              badgeEl.style.display = 'none';
            }
          }

          function stopPlay() {
            if (timer) { clearInterval(timer); timer = 0; }
            if (playBtn) playBtn.innerHTML = '&#9654;';
          }

          if (range) range.addEventListener('input', () => { stopPlay(); setFrame(Number(range.value)); });
          cols.forEach((c) => c.addEventListener('click', () => { stopPlay(); setFrame(Number(c.getAttribute('data-frame-idx'))); }));
          wps.forEach((w) => w.addEventListener('click', () => { stopPlay(); setFrame(Number(w.getAttribute('data-frame-idx'))); }));

          if (playBtn) {
            playBtn.addEventListener('click', () => {
              if (timer) { stopPlay(); return; }
              let cur = Number(wrap.getAttribute('data-active-frame') || 0);
              if (cur >= frames.length - 1) cur = -1;
              setFrame(cur + 1);
              playBtn.innerHTML = '&#9646;&#9646;';
              timer = window.setInterval(() => {
                const next = Number(wrap.getAttribute('data-active-frame') || 0) + 1;
                if (next >= frames.length) { stopPlay(); return; }
                setFrame(next);
              }, prefersReduced ? 650 : 420);
            });
          }
        });

        bindInteractiveCharts(root);
        bindScrollytelling(root);
      }

      bindInteractiveContainers(document);

      // Methodology (i) popover
      document.querySelectorAll('.ed-method-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const header = btn.closest('.ed-module-header');
          const pop = header ? header.querySelector('.ed-method-popover') : null;
          if (!pop) return;
          const isOpen = btn.getAttribute('aria-expanded') === 'true';
          btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
          if (isOpen) pop.setAttribute('hidden', '');
          else pop.removeAttribute('hidden');
        });
      });

      // Offline PNG Export via canvas.toBlob
      document.querySelectorAll('.ed-png-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const section = btn.closest('.ed-section, .slide');
          const svg = section ? section.querySelector('.chart-svg, .ed-flow-svg, .ed-glyph-svg, .vz-svg') : null;
          if (!svg) return;
          try {
            const clone = svg.cloneNode(true);
            const csSection = getComputedStyle(section);
            const fg = csSection.color || '#262626';
            const bg = csSection.backgroundColor && csSection.backgroundColor !== 'rgba(0, 0, 0, 0)' ? csSection.backgroundColor : '#ffffff';
            clone.querySelectorAll('[fill="currentColor"]').forEach((n) => n.setAttribute('fill', fg));
            clone.querySelectorAll('[stroke="currentColor"]').forEach((n) => n.setAttribute('stroke', fg));
            const rect = svg.getBoundingClientRect();
            const w = Math.max(400, Math.round(rect.width || 760));
            const h = Math.max(240, Math.round(rect.height || 340));
            clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
            clone.setAttribute('width', String(w));
            clone.setAttribute('height', String(h));
            const xml = new XMLSerializer().serializeToString(clone);
            const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
            const url = URL.createObjectURL(svgBlob);
            const img = new Image();
            img.onload = () => {
              const canvas = document.createElement('canvas');
              canvas.width = w * 2;
              canvas.height = h * 2;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.fillStyle = bg;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                if (typeof canvas.toBlob === 'function') {
                  canvas.toBlob((pngBlob) => {
                    if (pngBlob) {
                      const dl = document.createElement('a');
                      dl.href = URL.createObjectURL(pngBlob);
                      dl.download = (section.id || 'chart') + '.png';
                      dl.click();
                      setTimeout(() => URL.revokeObjectURL(dl.href), 1500);
                    }
                    URL.revokeObjectURL(url);
                  }, 'image/png');
                  return;
                }
              }
              URL.revokeObjectURL(url);
            };
            img.onerror = () => URL.revokeObjectURL(url);
            img.src = url;
          } catch (e) {}
        });
      });

      // Portal-inheriting Expand Lightbox + Native View Transitions + ?expand= deep-link
      const expandModal = document.getElementById('edExpandModal');
      const expandDialog = document.getElementById('edExpandDialog') || (expandModal ? expandModal.querySelector('.ed-expand-dialog') : null);
      const expandBody = document.getElementById('edExpandBody');
      const expandTitle = document.getElementById('edExpandTitle');
      const expandClose = document.getElementById('edExpandClose');
      let expandReturnFocus = null;
      let activeSourcePayload = null;
      const PORTAL_VARS = ['--portal-bg', '--portal-bg-css', '--portal-text', '--portal-muted', '--portal-accent', '--portal-rule', '--portal-surface'];

      function clearDialogPortal() {
        if (!expandDialog) return;
        expandDialog.removeAttribute('data-portal');
        PORTAL_VARS.forEach((v) => expandDialog.style.removeProperty(v));
      }

      function applyDialogPortal(section) {
        if (!expandDialog || !section) return;
        clearDialogPortal();
        const preset = section.getAttribute('data-portal');
        if (!preset) return;
        expandDialog.setAttribute('data-portal', preset);
        PORTAL_VARS.forEach((v) => {
          const val = section.style.getPropertyValue(v);
          if (val) expandDialog.style.setProperty(v, val);
        });
      }

      function updateExpandUrl(sectionId) {
        try {
          const u = new URL(window.location.href);
          if (sectionId) u.searchParams.set('expand', sectionId);
          else u.searchParams.delete('expand');
          window.history.replaceState(null, '', u.toString());
        } catch (e) {}
      }

      function closeExpandModal() {
        if (!expandModal || !expandModal.classList.contains('open')) return;
        const doClose = () => {
          expandModal.classList.remove('open');
          if (expandBody) expandBody.textContent = '';
          clearDialogPortal();
          if (expandDialog) expandDialog.style.viewTransitionName = '';
          if (activeSourcePayload) { activeSourcePayload.style.viewTransitionName = ''; activeSourcePayload = null; }
          syncBackgroundInert();
          updateExpandUrl('');
          if (expandReturnFocus && expandReturnFocus.focus) expandReturnFocus.focus({ preventScroll: true });
          expandReturnFocus = null;
        };
        if (typeof document.startViewTransition === 'function' && !prefersReduced) {
          try { document.startViewTransition(doClose); return; } catch (e) {}
        }
        doClose();
      }

      if (expandClose) expandClose.addEventListener('click', closeExpandModal);
      if (expandModal) {
        expandModal.addEventListener('click', (e) => {
          if (e.target === expandModal) closeExpandModal();
        });
      }

      document.querySelectorAll('.ed-expand-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (!expandModal || !expandBody) return;
          const section = btn.closest('.ed-section, .slide');
          if (!section) return;
          const title = section.querySelector('.slide-title, .ed-glyph-heading');
          const payload = section.querySelector('.ed-tabs-module, .ed-module-body, .ed-scrolly, .chart-layout, .table-wrap');
          if (!payload) return;
          expandReturnFocus = btn;
          activeSourcePayload = payload;
          const doOpen = () => {
            if (expandTitle) expandTitle.textContent = title ? (title.textContent || '') : '';
            expandBody.textContent = '';
            const clone = payload.cloneNode(true);
            clone.querySelectorAll('[data-chart-bound]').forEach((n) => n.removeAttribute('data-chart-bound'));
            clone.querySelectorAll('.ed-chart-hit, .ed-chart-crosshair, .ed-chart-tooltip').forEach((n) => n.remove());
            expandBody.appendChild(clone);
            bindInteractiveContainers(expandBody);
            applyDialogPortal(section);
            if (expandDialog) expandDialog.style.viewTransitionName = 'ed-expand-view';
            expandModal.classList.add('open');
            syncBackgroundInert();
            updateExpandUrl(section.id || '');
            if (expandClose && expandClose.focus) expandClose.focus({ preventScroll: true });
          };
          if (typeof document.startViewTransition === 'function' && !prefersReduced) {
            payload.style.viewTransitionName = 'ed-expand-view';
            try {
              const vt = document.startViewTransition(() => {
                payload.style.viewTransitionName = '';
                doOpen();
              });
              if (vt && vt.finished) vt.finished.catch(() => {});
              return;
            } catch (e) {
              payload.style.viewTransitionName = '';
            }
          }
          doOpen();
        });
      });

      ${shellCode}
    })();`;
}
