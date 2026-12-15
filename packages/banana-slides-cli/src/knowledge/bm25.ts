import { normalizeText } from '../motion/resolver.js';

/**
 * Lightweight Okapi BM25 search engine with bilingual English + Vietnamese
 * domain synonym expansion for UI/UX Pro Max datasets.
 */

const STOPWORDS = new Set([
  'to', 'in', 'on', 'at', 'is', 'of', 'by', 'or', 'an', 'if', 'no', 'so',
  'do', 'be', 'we', 'it', 'as', 'the', 'and', 'for', 'are', 'was', 'with',
  'va', 'cua', 'cho', 'la', 'mot', 'cac', 'nhung', 've', 'trong', 'theo',
]);

const BILINGUAL_SYNONYMS: Record<string, string> = {
  'tai chinh': 'corporate finance banking financial reporting',
  'bao cao tai chinh': 'corporate financial quarterly business review boardroom reporting',
  'ngan hang': 'banking corporate finance',
  'doanh nghiep': 'enterprise corporate boardroom executive governance',
  'tap doan': 'enterprise corporate conglomerate boardroom qbr',
  'hoi dong quan tri': 'board meeting governance executive quarterly review',
  'dai hoi co dong': 'shareholder annual meeting board governance corporate',
  'quan tri rui ro': 'enterprise risk management governance compliance boardroom',
  'mba': 'case study strategy consulting valuation executive analysis framework',
  'chien luoc': 'strategy consulting competitive analysis roadmap executive',
  'dinh gia': 'valuation financial analysis mba investment metrics',
  'hoi thao': 'seminar conference keynote workshop talk leadership',
  'seminar': 'conference talk keynote workshop presentation leadership',
  'dien thuyet': 'keynote conference talk storytelling stage presentation',
  'toa dam': 'seminar panel forum conference discussion',
  'dao tao': 'workshop training education seminar learning',
  'qbr': 'quarterly business review boardroom executive kpi metrics',
  'cong nghe': 'tech technology saas software ai',
  'tri tue nhan tao': 'ai artificial intelligence machine learning',
  'y te': 'healthcare medical clinic hospital',
  'giao duc': 'education learning university academic',
  'hoc thuat': 'academic research university education',
  'khoa hoc': 'science lab research stem analytics',
  'lich su': 'historical history heritage museum editorial serif',
  'hoat hinh': 'cartoon playful animation kids vibrant',
  'phim anh': 'cinema film movie dark dramatic widescreen',
  'dien anh': 'cinema film movie dark dramatic',
  'toi gian': 'minimalism minimalist clean swiss',
  'thuong mai dien tu': 'ecommerce retail shopping store',
  'ban hang': 'sales pitch deck conversion marketing',
  'khoi nghiep': 'startup pitch seed investor yc',
  'bat dong san': 'real estate luxury property',
  'moi truong': 'sustainability nature eco green botanical',
  'du lich': 'travel hospitality hotel booking',
  'tro choi': 'gaming game arcade esports neon',
  'bieu do': 'chart graph data visualization',
  'bo cuc': 'layout grid bento split cards',
  'mau sac': 'color palette theme contrast',
  'phong chu': 'typography font pairing serif sans',
  'font chu': 'typography font pairing serif sans',
  'kieu chu': 'typography font pairing serif sans',
  'hoat anh': 'animation motion transition parallax gsap',
  'chuyen canh': 'transition motion wipe fade morph curtain slide',
  'trinh chieu': 'presentation slide deck keynote',
  'ke chuyen': 'storytelling narrative cinema visual',
  'tuong phan': 'contrast wcag accessibility readability',
  'do hoa': 'visual graphic diagram illustration chart',
  'so do': 'diagram flowchart architecture system',
  'van ban': 'typography text font heading body',
  'a11y': 'accessibility contrast wcag',
  'dark-mode': 'dark theme midnight oled',
  'e-commerce': 'ecommerce retail store',
};

export function tokenize(text: string, expandSynonyms = false): string[] {
  let norm = normalizeText(text);
  if (expandSynonyms) {
    const padded = ` ${norm.replace(/[^a-z0-9-]+/g, ' ').trim()} `;
    for (const [phrase, expansion] of Object.entries(BILINGUAL_SYNONYMS)) {
      if (padded.includes(` ${phrase} `)) {
        norm += ` ${expansion}`;
      }
    }
  }
  return norm
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((tok) => tok.length >= 2 && !STOPWORDS.has(tok));
}

export interface Bm25Document<T> {
  id: number;
  tokens: string[];
  termFreq: Map<string, number>;
  item: T;
}

export class Bm25Index<T> {
  private readonly docs: Bm25Document<T>[] = [];
  private readonly docFreq = new Map<string, number>();
  private readonly avgDocLen: number;
  private readonly k1 = 1.5;
  private readonly b = 0.75;

  constructor(items: T[], getText: (item: T) => string) {
    let totalLen = 0;

    items.forEach((item, idx) => {
      const tokens = tokenize(getText(item), false);
      totalLen += tokens.length;

      const termFreq = new Map<string, number>();
      for (const token of tokens) {
        termFreq.set(token, (termFreq.get(token) ?? 0) + 1);
      }

      for (const term of termFreq.keys()) {
        this.docFreq.set(term, (this.docFreq.get(term) ?? 0) + 1);
      }

      this.docs.push({ id: idx, tokens, termFreq, item });
    });

    this.avgDocLen = this.docs.length > 0 ? totalLen / this.docs.length : 1;
  }

  get size(): number {
    return this.docs.length;
  }

  search(query: string, limit = 5): Array<{ item: T; score: number }> {
    const queryTokens = tokenize(query, true);
    if (queryTokens.length === 0 || this.docs.length === 0) return [];

    const uniqueQueryTokens = Array.from(new Set(queryTokens));
    const n = this.docs.length;
    const scored: Array<{ item: T; score: number }> = [];

    for (const doc of this.docs) {
      let score = 0;
      const dl = doc.tokens.length || 1;

      for (const term of uniqueQueryTokens) {
        const tf = doc.termFreq.get(term) ?? 0;
        if (tf === 0) continue;

        const df = this.docFreq.get(term) ?? 0;
        const idf = Math.log((n - df + 0.5) / (df + 0.5) + 1);
        const numerator = tf * (this.k1 + 1);
        const denominator = tf + this.k1 * (1 - this.b + (this.b * dl) / this.avgDocLen);
        score += idf * (numerator / denominator);
      }

      if (score > 0) {
        scored.push({ item: doc.item, score: Number(score.toFixed(4)) });
      }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, Math.max(1, limit));
  }
}
