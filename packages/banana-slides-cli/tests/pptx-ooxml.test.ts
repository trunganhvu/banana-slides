import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { createStarterDeck } from '../src/cli/scaffold.js';
import { MOTION_PRESETS } from '../src/motion/presets.js';
import {
  buildTimingXml,
  buildTransitionXml,
  deduplicateSlideShapeIds,
  extractSlideShapeRefs,
  injectMotionIntoSlideXml,
  renderPptxDeck,
} from '../src/renderers/pptx/index.js';
import { resolveMotion } from '../src/motion/resolver.js';

describe('PPTX Native Renderer & Strict ECMA-376 OOXML Motion Injector', () => {
  it('generates a valid editable .pptx archive with Morph !! parallax layers, AlternateContent fallback, and valid spid animations', async () => {
    const deck = createStarterDeck({ preset: 'tech', topic: 'Tech Morph Deck', language: 'en' });
    const buf = await renderPptxDeck(deck);

    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.length).toBeGreaterThan(20_000);

    const zip = await JSZip.loadAsync(buf);
    expect(zip.file('[Content_Types].xml')).not.toBeNull();
    expect(zip.file('ppt/presentation.xml')).not.toBeNull();

    for (let i = 1; i <= deck.slides.length; i++) {
      const slideFile = zip.file(`ppt/slides/slide${i}.xml`);
      expect(slideFile, `Missing slide${i}.xml`).not.toBeNull();
      const xml = await slideFile!.async('string');

      // Morph parallax !! objectName must exist
      expect(xml).toContain('name="!!parallax-orb-primary"');
      expect(xml).toContain('name="!!parallax-accent-bar"');

      // Office 2019+ p159:morph MUST be wrapped in mc:AlternateContent with mc:Fallback
      expect(xml).toContain('<mc:AlternateContent');
      expect(xml).toContain('<p159:morph');
      expect(xml).toContain('<mc:Fallback>');

      // Verify strict ECMA-376 <p:sld> child element order:
      // cSld < clrMapOvr < AlternateContent/transition < timing < extLst (if present)
      const cSldIdx = xml.indexOf('<p:cSld');
      const clrMapIdx = xml.indexOf('<p:clrMapOvr');
      const transIdx = xml.indexOf('<mc:AlternateContent');
      const timingIdx = xml.indexOf('<p:timing>');
      const extIdx = xml.lastIndexOf('<p:extLst');

      expect(cSldIdx).toBeGreaterThan(-1);
      expect(transIdx).toBeGreaterThan(cSldIdx);
      if (clrMapIdx !== -1) expect(transIdx).toBeGreaterThan(clrMapIdx);
      expect(timingIdx).toBeGreaterThan(transIdx);
      if (extIdx !== -1) expect(extIdx).toBeGreaterThan(timingIdx);

      // Verify every single <p:spTgt spid="..."/> maps to a real <p:cNvPr id="..."/> in this slide
      const validIds = new Set(extractSlideShapeRefs(xml).map((r) => r.id));
      const spTgtMatches = [...xml.matchAll(/<p:spTgt\s+spid="(\d+)"\s*\/>/g)];
      expect(spTgtMatches.length).toBeGreaterThan(0);
      for (const m of spTgtMatches) {
        const targetId = Number.parseInt(m[1]!, 10);
        expect(validIds.has(targetId), `Slide ${i} timing references non-existent spid ${targetId}`).toBe(true);
      }

      // Verify all cTn IDs in <p:timing> are strictly unique
      const timingSection = xml.slice(timingIdx);
      const ctnIds = [...timingSection.matchAll(/<p:cTn\s+id="(\d+)"/g)].map((m) => m[1]);
      expect(new Set(ctnIds).size).toBe(ctnIds.length);
    }
  });

  it('injects transitions strictly BEFORE existing <p:extLst> when present', () => {
    const sampleXml =
      '<?xml version="1.0" encoding="UTF-8"?>' +
      '<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">' +
      '<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/></p:nvGrpSpPr>' +
      '<p:sp><p:nvSpPr><p:cNvPr id="5" name="slide-title"/></p:nvSpPr></p:sp>' +
      '</p:spTree></p:cSld><p:clrMapOvr/><p:extLst><p:ext uri="{123}"/></p:extLst></p:sld>';

    const updated = injectMotionIntoSlideXml(sampleXml, resolveMotion('historical'));
    const transIdx = updated.indexOf('<mc:AlternateContent');
    const timingIdx = updated.indexOf('<p:timing>');
    const extIdx = updated.indexOf('<p:extLst>');

    expect(updated).toContain('prst="pageCurlDouble"');
    expect(transIdx).toBeGreaterThan(-1);
    expect(timingIdx).toBeGreaterThan(transIdx);
    expect(extIdx).toBeGreaterThan(timingIdx);
  });

  it('builds valid PPTX across diverse presets (historical, cartoon, cinema, lego, brutalist-swiss)', async () => {
    const samplePresets = ['historical', 'cartoon', 'cinema', 'lego', 'brutalist-swiss'];
    for (const presetId of samplePresets) {
      const deck = createStarterDeck({ preset: presetId, topic: `Test ${presetId}` });
      deck.slides = deck.slides.slice(0, 2);
      const buf = await renderPptxDeck(deck);
      const zip = await JSZip.loadAsync(buf);
      const slide1 = await zip.file('ppt/slides/slide1.xml')!.async('string');
      expect(slide1).toContain('<p:transition');
      expect(slide1).toContain('</p:sld>');
    }
    expect(MOTION_PRESETS.length).toBeGreaterThanOrEqual(21);
  });

  it('uses MS-PPTX plural prst="curtains" for cinema transitions and keeps table slides valid after </p:cSld>', async () => {
    const buf = await renderPptxDeck({
      title: 'Curtains & Table Regression',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'cinema',
      slides: [
        { layout: 'section', title: 'Opening Curtain' },
        {
          layout: 'table',
          title: 'Ragged Table Slide',
          table: {
            headers: ['Col A', 'Col B', 'Col C'],
            rows: [
              ['1', '2'],
              ['3', '4', '5', 'EXTRA'],
            ],
          },
        },
        {
          layout: 'chart',
          title: 'Mismatched Chart Slide',
          chart: {
            type: 'bar',
            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
            series: [{ name: 'Sales', values: [10, 25], color: '#FF5500' }],
          },
        },
      ],
    });

    const zip = await JSZip.loadAsync(buf);

    // Slide 1 must emit prst="curtains" (not invalid singular prst="curtain")
    const s1 = await zip.file('ppt/slides/slide1.xml')!.async('string');
    expect(s1).toContain('prst="curtains"');
    expect(s1).not.toContain('prst="curtain"');

    // Slide 2 (table) contains internal <p:extLst> inside <p:cSld>; transition & timing MUST appear strictly AFTER </p:cSld>
    const s2 = await zip.file('ppt/slides/slide2.xml')!.async('string');
    const cSldEnd = s2.indexOf('</p:cSld>');
    const transIdx = s2.indexOf('<mc:AlternateContent');
    const timingIdx = s2.indexOf('<p:timing>');
    expect(cSldEnd).toBeGreaterThan(-1);
    expect(transIdx).toBeGreaterThan(cSldEnd);
    expect(timingIdx).toBeGreaterThan(transIdx);

    // Table rows must all be normalized to exactly 3 <a:tc> cells per <a:tr>
    const trMatches = [...s2.matchAll(/<a:tr\b[\s\S]*?<\/a:tr>/g)];
    expect(trMatches.length).toBe(3); // 1 header + 2 body rows
    for (const tr of trMatches) {
      const cellCount = (tr[0].match(/<a:tc\b/g) ?? []).length;
      expect(cellCount).toBe(3);
    }

    // Slide 3 (chart) must also have transition/timing strictly AFTER </p:cSld>
    const s3 = await zip.file('ppt/slides/slide3.xml')!.async('string');
    expect(s3.indexOf('<mc:AlternateContent')).toBeGreaterThan(s3.indexOf('</p:cSld>'));
  });

  it('deduplicates table shape IDs, fixes stagger/click timing, preserves chart takeaways & dark legend colors', async () => {
    // 1. Direct OOXML checks for p14:dur, stagger withEffect delay, clickEffect, and shape ID deduplication
    const fadeXml = buildTransitionXml('fade', 550, 'right');
    expect(fadeXml).toContain('p14:dur="550"');

    const autoTiming = buildTimingXml([3, 4], 'fade', 500, 120, 'auto');
    expect(autoTiming).toContain('nodeType="withEffect"><p:stCondLst><p:cond delay="120"/>');

    const clickTiming = buildTimingXml([3, 4], 'fade', 500, 120, 'click');
    expect(clickTiming).toContain('delay="indefinite"');
    expect(clickTiming).toContain('nodeType="clickEffect"');

    const dupSlide =
      '<p:sld><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/></p:nvGrpSpPr>' +
      '<p:sp><p:nvSpPr><p:cNvPr id="6" name="slide-title"/></p:nvSpPr></p:sp>' +
      '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="6" name="Table 0"/></p:nvGraphicFramePr></p:graphicFrame>' +
      '</p:spTree></p:cSld><p:clrMapOvr/></p:sld>';
    const fixedDup = deduplicateSlideShapeIds(dupSlide);
    const refs = extractSlideShapeRefs(fixedDup);
    expect(refs.map((r) => r.id)).toEqual([6, 7]);

    // 2. Full PPTX build for dark boardroom + table + chart takeaways + click slide + corporate parallax off
    const buf = await renderPptxDeck({
      title: 'Enterprise Dark & Click Q&A',
      language: 'vi',
      aspectRatio: '16:9',
      motion: 'corporate-board',
      theme: {
        background: '#080D1A',
        surface: '#111A2E',
        primary: '#38BDF8',
        accent: '#F59E0B',
        text: '#F8FAFC',
        muted: '#94A3B8',
      },
      slides: [
        { layout: 'section', kicker: 'PHẦN I', title: 'Tổng quan QBR', source: 'BCTC Q4/2026' },
        {
          layout: 'table',
          title: 'Bảng KQKD Tập đoàn',
          table: { headers: ['Chỉ tiêu', 'Thực hiện'], rows: [['Doanh thu', '1.42 tỷ']] },
          motion: { preset: 'corporate-board', pptxTrigger: 'click' },
        },
        {
          layout: 'chart',
          title: 'Biểu đồ tăng trưởng',
          chart: {
            type: 'bar',
            labels: ['Q1', 'Q2'],
            series: [
              { name: 'EBITDA', values: [1.1, 1.4] },
              { name: 'FCF', values: [0.3, -0.4] },
            ],
          },
          bullets: ['FCF âm tạm thời ở Q2 do CAPEX'],
        },
        {
          layout: 'cta',
          kicker: 'HÀNH ĐỘNG',
          title: 'Phê duyệt ngân sách',
          cta: { label: 'Thông qua Nghị quyết' },
        },
      ],
    });

    const zip = await JSZip.loadAsync(buf);
    const s1 = await zip.file('ppt/slides/slide1.xml')!.async('string');
    const s2 = await zip.file('ppt/slides/slide2.xml')!.async('string');
    const s3 = await zip.file('ppt/slides/slide3.xml')!.async('string');
    const s4 = await zip.file('ppt/slides/slide4.xml')!.async('string');

    // Corporate preset omits floating orbs & Morph !! prefixes
    expect(s1).not.toContain('parallax-orb-primary');
    expect(s1).not.toContain('name="!!');
    expect(s1).toContain('section-bar');
    expect(s1).toContain('BCTC Q4/2026');

    // Table slide has strictly unique cNvPr IDs AND clickEffect timing targeting Table 0!
    const s2Refs = extractSlideShapeRefs(s2.slice(0, s2.indexOf('</p:cSld>')));
    const s2Ids = s2Refs.map((r) => r.id);
    expect(new Set(s2Ids).size).toBe(s2Ids.length);
    const tableRef = s2Refs.find((r) => r.name.includes('Table'));
    expect(tableRef).toBeDefined();
    expect(s2).toContain(`<p:spTgt spid="${tableRef!.id}"/>`);
    expect(s2).toContain('nodeType="clickEffect"');

    // Chart slide includes takeaways & CTA includes kicker
    expect(s3).toContain('chart-takeaways');
    expect(s4).toContain('cta-kicker');

    // Dark chart legend color is light text (F8FAFC) inside generated ppt/charts/chart*.xml
    const chartPath = Object.keys(zip.files).find((k) => /^ppt\/charts\/chart\d+\.xml$/.test(k));
    expect(chartPath).toBeDefined();
    const chartXml = await zip.file(chartPath!)!.async('string');
    expect(chartXml).toContain('F8FAFC');
  });

  it('embeds local story image into ppt/media/ and renders cinema lower-third text cleanly', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-story-pptx-'));
    try {
      const tinyPngBase64 =
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      fs.writeFileSync(path.join(tmpDir, 'voyage.png'), Buffer.from(tinyPngBase64, 'base64'));

      const buf = await renderPptxDeck(
        {
          title: 'Cinema Story PPTX',
          language: 'vi',
          aspectRatio: '16:9',
          motion: 'cinema',
          slides: [
            {
              layout: 'story',
              title: 'Ra khơi lúc bình minh',
              subtitle: 'Khởi đầu hành trình đổi mới',
              image: {
                src: 'voyage.png',
                kenBurns: 'sail-out',
                caption: 'HỒI I · RA KHƠI',
                letterbox: true,
              },
            },
          ],
        },
        { baseDir: tmpDir },
      );

      const zip = await JSZip.loadAsync(buf);
      const mediaFile = Object.keys(zip.files).find((k) => /^ppt\/media\/image[\d-]+\.png$/i.test(k));
      expect(mediaFile).toBeDefined();
      const s1 = await zip.file('ppt/slides/slide1.xml')!.async('string');
      expect(s1).toContain('story-title');
      expect(s1).toContain('HỒI I · RA KHƠI');
      expect(s1.indexOf('<mc:AlternateContent')).toBeGreaterThan(s1.indexOf('</p:cSld>'));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
