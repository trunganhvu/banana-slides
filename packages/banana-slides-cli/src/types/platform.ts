/**
 * Target AI chat platforms and agent ecosystems supported by skill export.
 */

export type SkillPlatform =
  | 'chatgpt'
  | 'gemini'
  | 'claude'
  | 'manus'
  | 'universal';

export interface ExportedFile {
  relativePath: string;
  content: string;
}

export interface SkillExportResult {
  platform: SkillPlatform;
  outputDir: string;
  files: string[];
  zipPath?: string;
}
