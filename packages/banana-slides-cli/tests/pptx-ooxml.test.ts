import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { createStarterDeck } from '../src/cli/scaffold.js';
import { MOTION_PRESETS } from '../src/motion/presets.js';
import {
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
    expect(MOTION_PRESETS.length).toBeGreaterThanOrEqual(18);
  });
});
