import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import type { SkillExportResult, SkillPlatform } from '../types/platform.js';
import { generatePlatformFiles } from './templates.js';

export interface ExportSkillOptions {
  platform: SkillPlatform;
  outputDir: string;
  /** Also package the exported files into a `.skill` ZIP archive (ideal for Claude/Manus/ChatGPT upload). */
  createZip?: boolean;
}

export async function exportPlatformSkill(
  options: ExportSkillOptions,
): Promise<SkillExportResult> {
  const platformDir = path.resolve(options.outputDir, options.platform);
  fs.mkdirSync(platformDir, { recursive: true });

  const files = generatePlatformFiles(options.platform);
  const writtenPaths: string[] = [];

  for (const file of files) {
    const targetPath = path.join(platformDir, file.relativePath);
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, file.content, 'utf-8');
    writtenPaths.push(targetPath);
  }

  let zipPath: string | undefined;
  if (options.createZip) {
    const zip = new JSZip();
    const folder = zip.folder(`banana-slides-cli-${options.platform}`)!;
    for (const file of files) {
      folder.file(file.relativePath, file.content);
    }
    const ext = options.platform === 'claude' || options.platform === 'manus' ? '.skill' : '.zip';
    zipPath = path.resolve(options.outputDir, `banana-slides-cli-${options.platform}${ext}`);
    const buf = await zip.generateAsync({
      type: 'nodebuffer',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
    });
    fs.writeFileSync(zipPath, buf);
  }

  return {
    platform: options.platform,
    outputDir: platformDir,
    files: writtenPaths,
    zipPath,
  };
}

export const ALL_SKILL_PLATFORMS: readonly SkillPlatform[] = [
  'chatgpt',
  'gemini',
  'claude',
  'manus',
  'universal',
];

export async function exportAllPlatformSkills(
  outputDir: string,
  createZip = false,
): Promise<SkillExportResult[]> {
  const results: SkillExportResult[] = [];
  for (const platform of ALL_SKILL_PLATFORMS) {
    results.push(
      await exportPlatformSkill({
        platform,
        outputDir,
        createZip,
      }),
    );
  }
  return results;
}
