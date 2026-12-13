import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PKG_ROOT = path.resolve(__dirname, '..');

const CJK_REGEX = /[\u4e00-\u9fff]/;

function walkFiles(dir: string, ignoreDirs = new Set(['node_modules', 'dist', '.git'])): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ignoreDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, ignoreDirs));
    } else if (/\.(ts|js|json|csv|md|py|txt|css)$/i.test(entry.name) || entry.name === 'LICENSE') {
      results.push(full);
    }
  }
  return results;
}

describe('Repository Localization & Zero-CJK Hygiene', () => {
  it('contains strictly zero CJK characters across all source, data, tests, and docs files', () => {
    const files = walkFiles(PKG_ROOT);
    expect(files.length).toBeGreaterThan(60);

    const offenders: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf-8');
      if (CJK_REGEX.test(content)) {
        offenders.push(path.relative(PKG_ROOT, file));
      }
    }

    expect(offenders).toEqual([]);
  });
});
