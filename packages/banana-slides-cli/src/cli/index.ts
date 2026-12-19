#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { Command } from 'commander';
import {
  AVAILABLE_STACKS,
  SLIDE_GUIDE_NAMES,
  compileDeckVisualBriefs,
  listDatasets,
  loadSlideGuide,
  routeVisualTopic,
  searchKnowledge,
  synthesizeDesignSystem,
  type SlideGuideName,
} from '../knowledge/index.js';
import { findMotionPreset, listMotionPresets, resolveMotion } from '../motion/index.js';
import { renderHtmlDeck } from '../renderers/html/index.js';
import { renderPptxDeck } from '../renderers/pptx/index.js';
import {
  ALL_SKILL_PLATFORMS,
  exportAllPlatformSkills,
  exportPlatformSkill,
} from '../skills/index.js';
import type { KnowledgeDomain, StackName } from '../types/knowledge.js';
import type { SkillPlatform } from '../types/platform.js';
import type { DeckMotionInput, PresentationMode } from '../types/deck.js';
import { createStarterDeck, type StarterTemplateKind } from './scaffold.js';
import { validateDeckSpec } from './validate.js';

function stripBom(raw: string): string {
  return raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
}

const program = new Command();

program
  .name('banana-slides-cli')
  .description(
    'Serverless CLI & SDK for animated, parallax-rich HTML5 & 100% editable native PowerPoint (.pptx) decks powered by full UI/UX Pro Max design intelligence.',
  )
  .version('1.4.0');

// 1. SEARCH KNOWLEDGE (all 57 bundled UI/UX Pro Max + Visualize v4 datasets)
program
  .command('search')
  .description('Search across all 57 bundled UI/UX Pro Max, slide & Visualize v4 datasets using BM25')
  .argument('<query>', 'Search query (English or Vietnamese)')
  .option(
    '-d, --domain <domain>',
    'Dataset domain (all|core|slides|brand|visualize|style|color|typography|chart|icons|motion|visualize-color-lock|visualize-spreads|visualize-materials|visualize-craft|visualize-primitives|...)',
    'all',
  )
  .option('-s, --stack <stack>', `Search a specific stack (${AVAILABLE_STACKS.slice(0, 8).join('|')}...)`)
  .option('-l, --limit <n>', 'Maximum results to return', '5')
  .option('--json', 'Output deterministic JSON', false)
  .action((query: string, opts: { domain: string; stack?: string; limit: string; json: boolean }) => {
    const limit = Number.parseInt(opts.limit, 10) || 5;
    const response = searchKnowledge(query, {
      domain: opts.domain as KnowledgeDomain | 'all' | 'slides' | 'core' | 'brand' | 'visualize',
      stack: opts.stack as StackName | undefined,
      limit,
    });

    if (opts.json) {
      process.stdout.write(`${JSON.stringify(response, null, 2)}\n`);
      return;
    }

    console.log(
      `\nUI/UX Pro Max Search: "${response.query}" [domain=${response.domain}, scanned=${response.totalRowsScanned} rows]\n`,
    );
    if (response.matches.length === 0) {
      console.log('No matches found. Try broader keywords or --domain all.');
      return;
    }
    response.matches.forEach((m, idx) => {
      console.log(`${idx + 1}. [${m.datasetId}] ${m.title} (score: ${m.score})`);
      const preview = Object.entries(m.row)
        .filter(([, v]) => v && v.length > 0)
        .slice(0, 5)
        .map(([k, v]) => `   - ${k}: ${v.length > 140 ? `${v.slice(0, 140)}...` : v}`);
      console.log(preview.join('\n'));
    });
  });

// 2. DESIGN SYSTEM SYNTHESIS
program
  .command('design-system')
  .description('Synthesize a complete presentation Design System (palette, fonts, layouts, charts, motion)')
  .argument('<query>', 'Topic, industry, or product description (English or Vietnamese)')
  .option('--slides <n>', 'Planned slide count', '10')
  .option('--motion <presetOrPrompt>', 'Preferred motion preset ID or natural-language prompt')
  .option('--json', 'Output deterministic JSON', false)
  .action((query: string, opts: { slides: string; motion?: string; json: boolean }) => {
    const rec = synthesizeDesignSystem(query, {
      slides: Number.parseInt(opts.slides, 10) || 10,
      motion: opts.motion,
    });

    if (opts.json) {
      process.stdout.write(`${JSON.stringify(rec, null, 2)}\n`);
      return;
    }

    console.log(`\n=== Banana Slides Design System: "${rec.query}" (${rec.slideCount} slides) ===\n`);
    console.log(`Palette (${rec.palette.name}):`);
    console.log(`  Background: ${rec.palette.background} | Surface: ${rec.palette.surface}`);
    console.log(`  Primary:    ${rec.palette.primary} | Accent:  ${rec.palette.accent}`);
    console.log(`  Text:       ${rec.palette.text} | Muted:   ${rec.palette.muted}`);
    console.log(`\nTypography (${rec.typography.pairingName}):`);
    console.log(`  Heading: ${rec.typography.headingFont}`);
    console.log(`  Body:    ${rec.typography.bodyFont}`);
    console.log(`\nUI Style: ${rec.uiStyle.name} (${rec.uiStyle.category})`);
    console.log(`Slide Strategy: ${rec.slideStrategy.name}`);
    console.log(`  Structure: ${rec.slideStrategy.structure}`);
    console.log(
      `\nMotion Recommendation: ${rec.motionRecommendation.presetId} (${rec.motionRecommendation.transition} + parallax:${rec.motionRecommendation.parallaxStyle})`,
    );
    console.log('\nVisual Direction (for AI Image Generation):');
    console.log(`  Art Medium:   ${rec.visualDirection.artMedium}`);
    console.log(`  Lighting:     ${rec.visualDirection.lightingAndMood}`);
    console.log(`  Color Grade:  ${rec.visualDirection.colorGrading}`);
    console.log(`  Story Slots:  ${rec.visualDirection.recommendedStorySlots}`);
    console.log('\nVisualize v4 Engine Routing (for Interactive Diagrams):');
    console.log(
      `  Engine:       ${rec.visualRouting.engine} — ${rec.visualRouting.name} (confidence=${rec.visualRouting.confidence})`,
    );
    console.log(
      `  Diagram Mode: ${rec.visualRouting.recommendedDiagramMode} | Spread: ${rec.visualRouting.recommendedSpread} | Preset: ${rec.visualRouting.recommendedMotionPreset}`,
    );
    console.log('\nRecommended Layouts:');
    rec.recommendedLayouts.forEach((l) => console.log(`  - ${l.name}: ${l.useCase}`));
    console.log('\nUX Guardrails:');
    rec.uxGuardrails.forEach((g) => console.log(`  - ${g}`));
  });

// 3. MOTIONS SUBCOMMAND GROUP
const motionsCmd = program
  .command('motions')
  .description('Explore 23+ curated animation/transition/parallax presets or synthesize custom motion from a prompt');

motionsCmd
  .command('list')
  .description('List all curated motion, transition, and parallax presets')
  .option('--json', 'Output deterministic JSON', false)
  .action((opts: { json: boolean }) => {
    const presets = listMotionPresets();
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(presets, null, 2)}\n`);
      return;
    }
    console.log(`\nAvailable Motion & Parallax Presets (${presets.length}):\n`);
    presets.forEach((p) => {
      console.log(
        `  ${p.id.padEnd(17)} | ${p.name.padEnd(24)} | HTML:${p.transition.padEnd(13)} | PPTX:${p.pptxTransition.padEnd(14)} | Parallax:${p.parallax.style} (${p.parallax.intensity})`,
      );
    });
  });

motionsCmd
  .command('inspect')
  .description('Inspect full motion, transition, parallax, and palette tokens for a preset')
  .argument('<preset>', 'Preset ID or Vietnamese/English alias (e.g. historical, lego, "hoạt hình")')
  .option('--json', 'Output deterministic JSON', false)
  .action((presetArg: string, opts: { json: boolean }) => {
    const preset = findMotionPreset(presetArg);
    if (!preset) {
      console.error(`Preset "${presetArg}" not found. Run "banana-slides-cli motions list" or use "motions resolve".`);
      process.exitCode = 1;
      return;
    }
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(preset, null, 2)}\n`);
      return;
    }
    console.log(JSON.stringify(preset, null, 2));
  });

motionsCmd
  .command('resolve')
  .description('Resolve a preset or synthesize custom motion & parallax config from any natural-language prompt')
  .argument('<prompt>', 'Preset ID, alias, or free-text prompt (English or Vietnamese)')
  .option('--json', 'Output deterministic JSON', false)
  .action((promptArg: string, opts: { json: boolean }) => {
    const resolved = resolveMotion(promptArg);
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(resolved, null, 2)}\n`);
      return;
    }
    console.log(`\nResolved Motion [${resolved.source}]: ${resolved.name}`);
    console.log(`  Signals:    ${resolved.matchedSignals.join(', ')}`);
    console.log(`  Transition: HTML=${resolved.transition} / PPTX=${resolved.pptxTransition} (${resolved.transitionDurationMs}ms)`);
    console.log(`  Animation:  HTML=${resolved.elementAnimation} / PPTX=${resolved.pptxEntrance} (stagger ${resolved.staggerMs}ms)`);
    console.log(
      `  Parallax:   enabled=${resolved.parallax.enabled} style=${resolved.parallax.style} intensity=${resolved.parallax.intensity} morphPptx=${resolved.parallax.pptxMorphParallax}`,
    );
  });

// 4. INIT STARTER DECK
program
  .command('init')
  .description('Scaffold a ready-to-build DeckSpec JSON file')
  .argument('[file]', 'Output JSON file path', 'deck.json')
  .option('-p, --preset <preset>', 'Motion preset ID or custom motion prompt')
  .option('-T, --template <template>', 'Starter template: default | pitch | report | lesson | story | seminar', 'default')
  .option('-t, --topic <topic>', 'Presentation topic')
  .option('--lang <lang>', 'Language (en|vi)', 'en')
  .action((file: string, opts: { preset?: string; template: string; topic?: string; lang: string }) => {
    const lang = opts.lang === 'vi' ? 'vi' : 'en';
    const validTemplates = new Set(['default', 'pitch', 'report', 'lesson', 'story', 'seminar']);
    const template = (validTemplates.has(opts.template) ? opts.template : 'default') as StarterTemplateKind;
    const deck = createStarterDeck({
      topic: opts.topic,
      preset: opts.preset,
      template,
      language: lang,
    });
    const outPath = path.resolve(file);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${JSON.stringify(deck, null, 2)}\n`, 'utf-8');
    console.log(`Created starter DeckSpec at: ${outPath}`);
  });

// 5. VALIDATE DECKSPEC
program
  .command('validate')
  .description('Validate a DeckSpec JSON file against schema and presentation UX guardrails')
  .argument('<file>', 'Path to DeckSpec JSON file')
  .option('-m, --motion <presetOrPrompt>', 'Optional target motion preset override to validate against')
  .option('--json', 'Output deterministic JSON', false)
  .action((file: string, opts: { motion?: string; json: boolean }) => {
    const fullPath = path.resolve(file);
    if (!fs.existsSync(fullPath)) {
      console.error(`File not found: ${fullPath}`);
      process.exitCode = 1;
      return;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(stripBom(fs.readFileSync(fullPath, 'utf-8')));
    } catch (err) {
      console.error(`Invalid JSON in ${fullPath}: ${(err as Error).message}`);
      process.exitCode = 1;
      return;
    }

    const report = validateDeckSpec(raw, {
      baseDir: path.dirname(fullPath),
      motionOverride: opts.motion as DeckMotionInput | undefined,
    });
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else if (report.valid) {
      console.log(`VALID DeckSpec (${report.stats!.slideCount} slides, motion=${report.stats!.resolvedMotionId}, pptxTransition=${report.stats!.pptxTransition})`);
      if (report.warnings.length > 0) {
        console.log('Warnings:');
        report.warnings.forEach((w) => console.log(`  - ${w}`));
      }
    } else {
      console.error('INVALID DeckSpec:');
      report.errors.forEach((e) => console.error(`  - ${e}`));
    }

    if (!report.valid) {
      process.exitCode = 1;
    }
  });

// 6. BUILD HTML5 AND/OR PPTX
program
  .command('build')
  .description('Build an animated, parallax-rich HTML5 deck and/or 100% editable native PPTX from a DeckSpec JSON')
  .argument('<file>', 'Path to DeckSpec JSON file')
  .option('-f, --format <format>', 'Output format: html | pptx | both', 'both')
  .option('-o, --out <dir>', 'Output directory', './slides-out')
  .option('-n, --name <basename>', 'Output filename without extension')
  .option('-m, --motion <presetOrPrompt>', 'Override motion preset ID or custom motion prompt')
  .option('--mode <mode>', 'HTML presentation mode: slides | editorial')
  .option('--json', 'Output deterministic JSON summary', false)
  .action(
    async (
      file: string,
      opts: { format: string; out: string; name?: string; motion?: string; mode?: string; json: boolean },
    ) => {
      const fullPath = path.resolve(file);
      if (!fs.existsSync(fullPath)) {
        console.error(`Deck file not found: ${fullPath}`);
        process.exitCode = 1;
        return;
      }
      if (!['html', 'pptx', 'both'].includes(opts.format)) {
        console.error(`Unsupported format "${opts.format}". Choose html, pptx, or both.`);
        process.exitCode = 1;
        return;
      }
      if (opts.mode && !['slides', 'editorial'].includes(opts.mode)) {
        console.error(`Unsupported mode "${opts.mode}". Choose slides or editorial.`);
        process.exitCode = 1;
        return;
      }

      let raw: unknown;
      try {
        raw = JSON.parse(stripBom(fs.readFileSync(fullPath, 'utf-8')));
      } catch (err) {
        console.error(`Invalid JSON in ${fullPath}: ${(err as Error).message}`);
        process.exitCode = 1;
        return;
      }

      const report = validateDeckSpec(raw, {
        baseDir: path.dirname(fullPath),
        motionOverride: opts.motion as DeckMotionInput | undefined,
      });
      if (!report.valid) {
        console.error('Deck validation failed:');
        report.errors.forEach((e) => console.error(`  - ${e}`));
        process.exitCode = 1;
        return;
      }

      const outDir = path.resolve(opts.out);
      fs.mkdirSync(outDir, { recursive: true });
      const baseName =
        opts.name?.replace(/[^a-zA-Z0-9_-]/g, '-') ||
        path.basename(fullPath, path.extname(fullPath));

      const outputs: { html?: string; pptx?: string } = {};

      if (opts.format === 'html' || opts.format === 'both') {
        const html = renderHtmlDeck(raw as Parameters<typeof renderHtmlDeck>[0], {
          motionOverride: opts.motion,
          modeOverride: opts.mode as PresentationMode | undefined,
          baseDir: path.dirname(fullPath),
        });
        const htmlPath = path.join(outDir, `${baseName}.html`);
        fs.writeFileSync(htmlPath, html, 'utf-8');
        outputs.html = htmlPath;
      }

      if (opts.format === 'pptx' || opts.format === 'both') {
        const pptxBuf = await renderPptxDeck(raw as Parameters<typeof renderPptxDeck>[0], {
          motionOverride: opts.motion,
          baseDir: path.dirname(fullPath),
        });
        const pptxPath = path.join(outDir, `${baseName}.pptx`);
        fs.writeFileSync(pptxPath, pptxBuf);
        outputs.pptx = pptxPath;
      }

      const summary = {
        status: 'ok',
        input: fullPath,
        outputs,
        warnings: report.warnings,
      };

      if (opts.json) {
        process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
        return;
      }

      console.log('Build succeeded:');
      if (outputs.html) console.log(`  HTML5: ${outputs.html}`);
      if (outputs.pptx) console.log(`  PPTX:  ${outputs.pptx}`);
      if (report.warnings.length > 0) {
        console.log('Design warnings:');
        report.warnings.forEach((w) => console.log(`  - ${w}`));
      }
    },
  );

// 7. EXPORT AI CHAT PLATFORM SKILLS
program
  .command('export-skill')
  .description('Export ready-to-install skill packs for ChatGPT, Gemini, Claude, Manus, or universal AI agents')
  .option('-p, --platform <platform>', 'Target platform: chatgpt | gemini | claude | manus | universal | all', 'all')
  .option('-o, --out <dir>', 'Output directory', './banana-slides-skills')
  .option('--zip', 'Also package each platform bundle as a .skill / .zip archive', false)
  .option('--json', 'Output deterministic JSON', false)
  .action(async (opts: { platform: string; out: string; zip: boolean; json: boolean }) => {
    const validTargets = new Set<string>([...ALL_SKILL_PLATFORMS, 'all']);
    if (!validTargets.has(opts.platform)) {
      console.error(`Unknown platform "${opts.platform}". Valid: ${Array.from(validTargets).join(', ')}`);
      process.exitCode = 1;
      return;
    }

    const results =
      opts.platform === 'all'
        ? await exportAllPlatformSkills(opts.out, opts.zip)
        : [
            await exportPlatformSkill({
              platform: opts.platform as SkillPlatform,
              outputDir: opts.out,
              createZip: opts.zip,
            }),
          ];

    if (opts.json) {
      process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
      return;
    }

    console.log(`\nExported ${results.length} AI platform skill bundle(s):`);
    results.forEach((r) => {
      console.log(`  [${r.platform}] -> ${r.outputDir} (${r.files.length} files)${r.zipPath ? ` + archive ${r.zipPath}` : ''}`);
    });
  });

// 8. DATASETS & SLIDE GUIDES INSPECTION
program
  .command('datasets')
  .description('List all 57 bundled UI/UX Pro Max & Visualize v4 CSV datasets and 6 slide guides')
  .option('--json', 'Output deterministic JSON', false)
  .action((opts: { json: boolean }) => {
    const payload = {
      datasets: listDatasets(),
      slideGuides: SLIDE_GUIDE_NAMES,
    };
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
      return;
    }
    console.log(`Bundled CSV datasets: ${payload.datasets.length}`);
    console.log(`Bundled slide guides: ${payload.slideGuides.join(', ')}`);
  });

program
  .command('guide')
  .description('Read one of the 6 bundled UI/UX Pro Max & Visualize slide guides')
  .argument('<name>', `Guide name (${SLIDE_GUIDE_NAMES.join(' | ')})`)
  .action((name: string) => {
    if (!SLIDE_GUIDE_NAMES.includes(name as SlideGuideName)) {
      console.error(`Unknown guide "${name}". Available: ${SLIDE_GUIDE_NAMES.join(', ')}`);
      process.exitCode = 1;
      return;
    }
    process.stdout.write(`${loadSlideGuide(name as SlideGuideName)}\n`);
  });

// 8b. VISUALIZE v4 2-ENGINE TOPIC ROUTER (EN + VI)
program
  .command('route-visual')
  .description('Deterministically route any EN/VI topic to Engine A (3D Physical CAD) or Engine C (2D Tactile Conceptual)')
  .argument('<topic>', 'Slide or presentation topic (English or Vietnamese)')
  .option('-e, --engine <engine>', 'Manual override: A | C | 3d | 2d | physical | conceptual')
  .option('--json', 'Output deterministic JSON', false)
  .action((topic: string, opts: { engine?: string; json: boolean }) => {
    const routed = routeVisualTopic(topic, { engine: opts.engine });
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(routed, null, 2)}\n`);
      return;
    }
    console.log(`\nVisualize v4 Topic Route: "${topic}"`);
    console.log(`  Engine:       ${routed.engine} — ${routed.name} (confidence=${routed.confidence})`);
    console.log(`  Diagram Mode: ${routed.recommendedDiagramMode} | Spread: ${routed.recommendedSpread}`);
    console.log(`  Motion Style: ${routed.recommendedMotionPreset}`);
    console.log(`  Primitives:   ${routed.recommendedPrimitives.slice(0, 8).join(', ')}`);
    console.log(`  Reason:       ${routed.reason}`);
  });

// 9. VISUAL BRIEFS COMPILER (STYLE- & CONTENT-MATCHED IMAGE PROMPTS)
program
  .command('visual-briefs')
  .description('Generate style-locked, palette-anchored image prompts for story/image/visualPrompt slides')
  .argument('<file>', 'Path to DeckSpec JSON file')
  .option('--all', 'Compile visual prompts for every slide in the deck', false)
  .option('-m, --motion <presetOrPrompt>', 'Override motion preset ID or custom motion prompt')
  .option('--json', 'Output deterministic JSON for AI image tools', false)
  .action((file: string, opts: { all: boolean; motion?: string; json: boolean }) => {
    const fullPath = path.resolve(file);
    if (!fs.existsSync(fullPath)) {
      console.error(`Deck file not found: ${fullPath}`);
      process.exitCode = 1;
      return;
    }

    let raw: unknown;
    try {
      raw = JSON.parse(stripBom(fs.readFileSync(fullPath, 'utf-8')));
    } catch (err) {
      console.error(`Invalid JSON in ${fullPath}: ${(err as Error).message}`);
      process.exitCode = 1;
      return;
    }

    const validation = validateDeckSpec(raw, {
      baseDir: path.dirname(fullPath),
      motionOverride: opts.motion as DeckMotionInput | undefined,
    });
    if (!validation.valid) {
      console.error('INVALID DeckSpec:');
      validation.errors.forEach((e) => console.error(`  - ${e}`));
      process.exitCode = 1;
      return;
    }

    const report = compileDeckVisualBriefs(raw as Parameters<typeof compileDeckVisualBriefs>[0], {
      allSlides: opts.all,
      motionOverride: opts.motion,
    });

    if (opts.json) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
      return;
    }

    console.log(`\n=== Visual Storytelling Briefs: "${report.deckTitle}" (motion=${report.motionPresetId}) ===`);
    console.log(`Art Medium:   ${report.visualDirection.artMedium}`);
    console.log(`Color Grade:  ${report.visualDirection.colorGrading}`);
    if (report.briefs.length === 0) {
      console.log('\nNo story/image/visualPrompt slides found. Re-run with --all to inspect prompts for all slides.');
      return;
    }
    report.briefs.forEach((b) => {
      console.log(`\n[Slide ${b.slideNumber} | ${b.layout}] ${b.title}`);
      console.log(`  Save Path: ${b.suggestedAssetPath}`);
      console.log(`  Ken Burns: ${b.recommendedKenBurns} (${b.placement}, ${b.aspectRatio})`);
      if (b.visualRoute) {
        console.log(
          `  Route:     Engine ${b.visualRoute.engine} (${b.visualRoute.recommendedDiagramMode} / ${b.visualRoute.recommendedSpread})`,
        );
      }
      console.log(`  Prompt:    ${b.prompt}`);
    });
  });

program.parseAsync(process.argv).catch((err: unknown) => {
  console.error((err as Error).message || String(err));
  process.exitCode = 1;
});
