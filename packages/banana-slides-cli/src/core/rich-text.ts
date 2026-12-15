import type PptxGenJSType from 'pptxgenjs';

export interface InlineRun {
  text: string;
  bold?: boolean;
  code?: boolean;
}

/**
 * Deterministic, zero-XSS micro-markdown parser supporting `**bold**` and `` `code` ``.
 * Unclosed markers stay literal characters; raw HTML is never interpreted.
 */
export function parseInlineRuns(input: string): InlineRun[] {
  if (!input) return [{ text: '' }];

  const runs: InlineRun[] = [];
  const tokenRe = /(\*\*[^*\r\n]+?\*\*|`[^`\r\n]+?`)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(input)) !== null) {
    if (match.index > lastIdx) {
      runs.push({ text: input.slice(lastIdx, match.index) });
    }
    const token = match[0]!;
    if (token.startsWith('**') && token.endsWith('**')) {
      runs.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      runs.push({ text: token.slice(1, -1), code: true });
    } else {
      runs.push({ text: token });
    }
    lastIdx = match.index + token.length;
  }

  if (lastIdx < input.length) {
    runs.push({ text: input.slice(lastIdx) });
  }

  return runs.length > 0 ? runs : [{ text: input }];
}

/**
 * Strips micro-markdown markers for plain-text length/width estimation or ARIA labels.
 */
export function stripInlineMarkers(input: string): string {
  return parseInlineRuns(input)
    .map((r) => r.text)
    .join('');
}

/**
 * Escapes HTML and turns `**bold**` / `` `code` `` into safe `<strong>` and `<code class="inline-code">`.
 */
export function renderInlineHtml(
  input: string,
  escapeFn: (raw: string) => string,
): string {
  return parseInlineRuns(input)
    .map((run) => {
      const safe = escapeFn(run.text);
      if (run.bold) return `<strong>${safe}</strong>`;
      if (run.code) return `<code class="inline-code">${safe}</code>`;
      return safe;
    })
    .join('');
}

type TextRunOptions = PptxGenJSType.default.TextPropsOptions;
type PptxTextProps = PptxGenJSType.default.TextProps;

/**
 * Converts `**bold**` and `` `code` `` text into native PowerPoint `TextProps[]` runs.
 */
export function toPptxTextRuns(
  input: string,
  baseOpts: TextRunOptions,
  accentCodeColor?: string,
  breakLineAfterLast = false,
): PptxTextProps[] {
  const runs = parseInlineRuns(input);
  return runs.map((run, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === runs.length - 1;
    const opts: TextRunOptions = {
      ...baseOpts,
      // Only place bullet on the first run of the paragraph
      bullet: isFirst ? baseOpts.bullet : undefined,
      bold: run.bold ? true : baseOpts.bold,
      fontFace: run.code ? 'Consolas' : baseOpts.fontFace,
      color: run.code && accentCodeColor ? accentCodeColor : baseOpts.color,
      breakLine: isLast ? breakLineAfterLast : false,
    };
    return {
      text: run.text,
      options: opts,
    };
  });
}
