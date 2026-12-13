import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import {
  ALL_SKILL_PLATFORMS,
  exportAllPlatformSkills,
  exportPlatformSkill,
} from '../src/skills/index.js';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-skills-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('AI Chat Platform Skill Exporter', () => {
  it('exports tailored bundles for ChatGPT, Gemini, Claude, Manus, and Universal with valid zip archives', async () => {
    const outDir = makeTempDir();
    const results = await exportAllPlatformSkills(outDir, true);

    expect(results.length).toBe(ALL_SKILL_PLATFORMS.length);

    const byPlatform = new Map(results.map((r) => [r.platform, r]));

    // ChatGPT includes offline Python Code Interpreter helper & catalog
    const chatgpt = byPlatform.get('chatgpt')!;
    const helperPath = chatgpt.files.find((f) => f.endsWith('banana_pptx_helper.py'))!;
    expect(chatgpt.files.some((f) => f.endsWith('CHATGPT_INSTRUCTIONS.md'))).toBe(true);
    expect(helperPath).toBeTruthy();
    const helperPy = fs.readFileSync(helperPath, 'utf-8');
    expect(helperPy).toContain('prst = "curtains"');
    expect(helperPy).toContain('<p14:flip');
    expect(helperPy).toContain('xml.find("</p:cSld>")');
    expect(helperPy).toContain('layout == "table"');
    expect(chatgpt.zipPath && fs.existsSync(chatgpt.zipPath)).toBe(true);

    // Gemini includes Canvas single-file HTML guidance
    const gemini = byPlatform.get('gemini')!;
    expect(gemini.files.some((f) => f.endsWith('GEMINI_GEM_INSTRUCTIONS.md'))).toBe(true);

    // Claude & Manus produce .skill archives containing SKILL.md & visual-briefs workflow
    for (const p of ['claude', 'manus'] as const) {
      const res = byPlatform.get(p)!;
      expect(res.zipPath?.endsWith('.skill')).toBe(true);
      const skillMd = fs.readFileSync(res.files.find((f) => f.endsWith('SKILL.md'))!, 'utf-8');
      expect(skillMd).toContain('visual-briefs');
      expect(skillMd).toContain('route-visual');
      expect(skillMd).toContain('23 Curated');
      expect(skillMd).not.toContain('21 Curated');

      const catalog = JSON.parse(
        fs.readFileSync(res.files.find((f) => f.endsWith('design-and-motion-catalog.json'))!, 'utf-8'),
      );
      expect(catalog.motionPresetsCount).toBeGreaterThanOrEqual(23);
      expect(catalog.supportedLayouts).toContain('story');
      expect(catalog.supportedLayouts).toContain('diagram');
      expect(catalog.visualizeStudio.colorLock.backdrops.light).toBe('#f6f5f0');
      expect(catalog.motionPresets[0].visualDirection.artMedium.length).toBeGreaterThan(10);

      const zip = await JSZip.loadAsync(fs.readFileSync(res.zipPath!));
      const names = Object.keys(zip.files);
      expect(names.some((n) => n.endsWith('SKILL.md'))).toBe(true);
      expect(names.some((n) => n.endsWith('design-and-motion-catalog.json'))).toBe(true);
    }

    const cgMd = fs.readFileSync(chatgpt.files.find((f) => f.endsWith('CHATGPT_INSTRUCTIONS.md'))!, 'utf-8');
    expect(cgMd).toContain('23 Styles');
    expect(cgMd).not.toContain('21 Styles');
    expect(cgMd).toContain('visualDirection');
    expect(cgMd).toContain('visualizeStudio');
  });

  it('exports a single platform cleanly without zip when createZip is false', async () => {
    const outDir = makeTempDir();
    const res = await exportPlatformSkill({
      platform: 'universal',
      outputDir: outDir,
      createZip: false,
    });
    expect(res.zipPath).toBeUndefined();
    expect(res.files.length).toBe(2);
  });
});
