import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLI_ENTRY = path.resolve(__dirname, '../dist/cli/index.js');

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bs-cli-test-'));
  tempDirs.push(dir);
  return dir;
}

function runCli(args: string[]): string {
  return execFileSync(process.execPath, [CLI_ENTRY, ...args], {
    encoding: 'utf-8',
    timeout: 25_000,
  });
}

afterEach(() => {
  while (tempDirs.length > 0) {
    fs.rmSync(tempDirs.pop()!, { recursive: true, force: true });
  }
});

describe('Built CLI End-to-End Execution', () => {
  it('runs search, design-system, motions, and datasets subcommands with --json', () => {
    const searchOut = JSON.parse(runCli(['search', 'fintech dashboard', '--domain', 'color', '--limit', '2', '--json']));
    expect(searchOut.matches.length).toBeGreaterThan(0);

    const dsOut = JSON.parse(runCli(['design-system', 'AI Robotics Keynote', '--slides', '8', '--motion', 'science', '--json']));
    expect(dsOut.slideCount).toBe(8);
    expect(dsOut.motionRecommendation.presetId).toBe('science');

    const motionsList = JSON.parse(runCli(['motions', 'list', '--json']));
    expect(motionsList.length).toBeGreaterThanOrEqual(23);

    const resolved = JSON.parse(runCli(['motions', 'resolve', 'lịch sử lật trang chậm', '--json']));
    expect(resolved.transition).toBe('page-curl');

    const datasets = JSON.parse(runCli(['datasets', '--json']));
    expect(datasets.datasets.length).toBe(57);
    expect(datasets.slideGuides.length).toBe(6);

    const routeA = JSON.parse(runCli(['route-visual', 'Động cơ phản lực turbofan cắt bổ', '--json']));
    expect(routeA.engine).toBe('A');
    expect(routeA.recommendedDiagramMode).toBe('3d');

    const routeC = JSON.parse(runCli(['route-visual', 'Transformer self-attention mechanism', '--json']));
    expect(routeC.engine).toBe('C');
    expect(routeC.recommendedDiagramMode).toBe('tactile');
  });

  it('runs init -> validate -> build (both HTML5 & PPTX) -> export-skill end-to-end', () => {
    const tmp = makeTempDir();
    const deckPath = path.join(tmp, 'demo.json');
    const outDir = path.join(tmp, 'out');
    const skillDir = path.join(tmp, 'skills');

    runCli(['init', deckPath, '--preset', 'lego', '--topic', 'Lego Architecture', '--lang', 'vi']);
    expect(fs.existsSync(deckPath)).toBe(true);

    const val = JSON.parse(runCli(['validate', deckPath, '--json']));
    expect(val.valid).toBe(true);
    expect(val.stats.slideCount).toBe(6);

    const buildOut = JSON.parse(
      runCli(['build', deckPath, '--format', 'both', '--out', outDir, '--json']),
    );
    expect(buildOut.status).toBe('ok');
    expect(fs.existsSync(buildOut.outputs.html)).toBe(true);
    expect(fs.existsSync(buildOut.outputs.pptx)).toBe(true);
    expect(fs.statSync(buildOut.outputs.html).size).toBeGreaterThan(5_000);
    expect(fs.statSync(buildOut.outputs.pptx).size).toBeGreaterThan(20_000);

    const skillOut = JSON.parse(
      runCli(['export-skill', '--platform', 'all', '--out', skillDir, '--zip', '--json']),
    );
    expect(skillOut.length).toBe(5);
    expect(fs.existsSync(path.join(skillDir, 'banana-slides-cli-claude.skill'))).toBe(true);
  });

  it('exits non-zero on invalid deck JSON', () => {
    const tmp = makeTempDir();
    const badPath = path.join(tmp, 'bad.json');
    fs.writeFileSync(badPath, JSON.stringify({ title: 'No slides', slides: [] }), 'utf-8');

    let exitCode = 0;
    try {
      runCli(['validate', badPath]);
    } catch (err) {
      exitCode = (err as { status?: number }).status ?? 1;
    }
    expect(exitCode).not.toBe(0);

    // WCAG contrast & PPTX truncation guardrails emit explicit warnings
    const warnPath = path.join(tmp, 'low-contrast.json');
    fs.writeFileSync(
      warnPath,
      JSON.stringify({
        title: 'Low Contrast & Truncated Deck',
        language: 'en',
        motion: 'corporate-board',
        theme: {
          background: '#020617',
          surface: '#020617',
          primary: '#020617',
          accent: '#020617',
          text: '#020617',
          muted: '#020617',
        },
        slides: [
          {
            layout: 'metrics',
            title: 'Too Many Metrics',
            metrics: [
              { value: '1', label: 'A' },
              { value: '2', label: 'B' },
              { value: '3', label: 'C' },
              { value: '4', label: 'D' },
              { value: '5', label: 'E' },
            ],
          },
        ],
      }),
      'utf-8',
    );
    const report = JSON.parse(runCli(['validate', warnPath, '--json']));
    expect(report.valid).toBe(true);
    expect(report.warnings.some((w: string) => w.includes('WCAG contrast warning'))).toBe(true);
    expect(report.warnings.some((w: string) => w.includes('at most 4 metric cards'))).toBe(true);
  });

  it('compiles style-matched visual-briefs and warns on missing local story images during validate', () => {
    const tmp = makeTempDir();
    const deckPath = path.join(tmp, 'story-check.json');
    fs.writeFileSync(
      deckPath,
      JSON.stringify({
        title: 'Visual Briefs CLI Check',
        language: 'vi',
        aspectRatio: '16:9',
        motion: 'cinema',
        slides: [
          {
            layout: 'story',
            title: 'Hồi I: Con thuyền ra khơi',
            image: {
              src: 'assets/missing-scene.jpg',
              kenBurns: 'sail-out',
            },
          },
        ],
      }),
      'utf-8',
    );

    const briefsReport = JSON.parse(runCli(['visual-briefs', deckPath, '--json']));
    expect(briefsReport.motionPresetId).toBe('cinema');
    expect(briefsReport.visualDirection.styleId).toBe('cinema');
    expect(briefsReport.briefs.length).toBe(1);
    expect(briefsReport.briefs[0].suggestedAssetPath).toBe('assets/missing-scene.jpg');
    expect(briefsReport.briefs[0].prompt).toContain('Hồi I: Con thuyền ra khơi');

    const valReport = JSON.parse(runCli(['validate', deckPath, '--json']));
    expect(valReport.valid).toBe(true);
    expect(valReport.warnings.some((w: string) => w.includes('image file not found'))).toBe(true);
  });
});
