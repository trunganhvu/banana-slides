import { synthesizeDesignSystem } from '../knowledge/design-system.js';
import { resolveMotion } from '../motion/resolver.js';
import type { DeckSpec } from '../types/deck.js';

export interface StarterDeckOptions {
  topic?: string;
  preset?: string;
  language?: 'en' | 'vi';
}

/**
 * Creates a richly structured, ready-to-build starter DeckSpec showcasing
 * varied layouts, charts, metrics, timeline, and motion/parallax tokens.
 */
export function createStarterDeck(options: StarterDeckOptions = {}): DeckSpec {
  const language = options.language ?? 'en';
  const topic =
    options.topic?.trim() ||
    (language === 'vi'
      ? 'Trình diễn công nghệ & Thiết kế hiện đại'
      : 'Next-Gen Presentation Architecture');
  const motionInput = options.preset?.trim() || 'tech';
  const motion = resolveMotion(motionInput);
  const deckMotionValue = motion.source === 'preset' ? motion.id : motionInput;
  const ds = synthesizeDesignSystem(topic, { slides: 6, motion: deckMotionValue });

  if (language === 'vi') {
    return {
      title: topic,
      subtitle: `Phong cách chuyển động: ${motion.nameVi}`,
      author: 'banana-slides-cli',
      language: 'vi',
      aspectRatio: '16:9',
      motion: deckMotionValue,
      theme: {
        background: ds.palette.background,
        surface: ds.palette.surface,
        primary: ds.palette.primary,
        accent: ds.palette.accent,
        text: ds.palette.text,
        muted: ds.palette.muted,
        headingFont: ds.typography.headingFont,
        bodyFont: ds.typography.bodyFont,
      },
      slides: [
        {
          layout: 'hero',
          kicker: 'BANANA SLIDES CLI',
          title: topic,
          subtitle: motion.summaryVi,
          bullets: ['52 bộ dữ liệu UI/UX Pro Max', '21+ phong cách hoạt ảnh & Parallax', 'Xuất HTML5 & PPTX chỉnh sửa 100%'],
          notes: 'Slide mở đầu giới thiệu chủ đề và phong cách chuyển động chủ đạo.',
        },
        {
          layout: 'metrics',
          kicker: 'CHỈ SỐ NỔI BẬT',
          title: 'Hiệu quả trình bày trực quan',
          metrics: [
            { value: '52', label: 'Bộ tri thức thiết kế', delta: 'UI/UX Pro Max' },
            { value: '21+', label: 'Phong cách hoạt ảnh', delta: '+ Prompt tùy biến' },
            { value: '100%', label: 'PPTX chỉnh sửa gốc', delta: 'Morph Parallax' },
          ],
          notes: 'Trình bày các con số định lượng nổi bật để tạo sức thuyết phục.',
        },
        {
          layout: 'cards',
          kicker: 'KIẾN TRÚC CỐT LÕI',
          title: 'Ba trụ cột của bộ công cụ',
          cards: [
            { tag: 'TRI THỨC', title: 'UI/UX Pro Max Engine', body: 'Tìm kiếm BM25 nhanh trên màu sắc, chữ, biểu đồ, bố cục và 23 tech stacks.' },
            { tag: 'CHUYỂN ĐỘNG', title: 'Hoạt ảnh & Parallax đa tầng', body: 'Chuyển cảnh mượt mà cho cả HTML5 và PowerPoint OOXML chuẩn ECMA-376.' },
            { tag: 'AI SKILLS', title: 'Đa nền tảng AI Chat', body: 'Đóng gói sẵn skill tối ưu cho ChatGPT, Gemini, Claude và Manus.' },
          ],
          notes: 'Giải thích kiến trúc 3 tầng rõ ràng, dễ mở rộng.',
        },
        {
          layout: 'chart',
          kicker: 'DỮ LIỆU MINH HỌA',
          title: 'Tốc độ hoàn thiện bộ slide',
          chart: {
            type: 'bar',
            title: 'Thời gian hoàn thành (phút) — càng thấp càng tốt',
            labels: ['Dàn ý', 'Thiết kế', 'Hoạt ảnh', 'Xuất PPTX'],
            series: [
              { name: 'Thủ công', values: [45, 90, 60, 25] },
              { name: 'banana-slides-cli', values: [8, 12, 5, 2] },
            ],
          },
          notes: 'Biểu đồ gốc chỉnh sửa được trực tiếp trong PowerPoint và sắc nét trên HTML5.',
        },
        {
          layout: 'timeline',
          kicker: 'LỘ TRÌNH TRIỂN KHAI',
          title: 'Quy trình 4 bước chuẩn sách giáo khoa',
          timeline: [
            { period: 'BƯỚC 01', title: 'Tổng hợp Design System', detail: 'Chạy lệnh design-system theo lĩnh vực.' },
            { period: 'BƯỚC 02', title: 'Chọn hoặc mô tả Motion', detail: 'Dùng preset có sẵn hoặc prompt tự nhiên.' },
            { period: 'BƯỚC 03', title: 'Kiểm định DeckSpec', detail: 'Kiểm tra schema, dữ liệu và chuẩn tương phản WCAG.' },
            { period: 'BƯỚC 04', title: 'Xuất HTML5 & PPTX', detail: 'Tạo sản phẩm trình chiếu tức thì.' },
          ],
          notes: 'Tóm gọn quy trình làm việc cho cả con người và AI Agent.',
        },
        {
          layout: 'cta',
          kicker: 'SẴN SÀNG TRÌNH CHIẾU',
          title: 'Bắt đầu với một câu lệnh duy nhất',
          subtitle: 'Cài đặt từ npm hoặc tích hợp ngay vào quy trình AI Agent của bạn.',
          cta: {
            label: 'npx banana-slides-cli build deck.json --format both',
            url: 'https://docs.bananaslides.app/vi/npm-cli',
            note: 'Mã nguồn mở giấy phép MIT • Không cần gọi LLM bên trong công cụ',
          },
          notes: 'Lời kêu gọi hành động cuối bài thuyết trình.',
        },
      ],
    };
  }

  return {
    title: topic,
    subtitle: `Motion Style: ${motion.name}`,
    author: 'banana-slides-cli',
    language: 'en',
    aspectRatio: '16:9',
    motion: deckMotionValue,
    theme: {
      background: ds.palette.background,
      surface: ds.palette.surface,
      primary: ds.palette.primary,
      accent: ds.palette.accent,
      text: ds.palette.text,
      muted: ds.palette.muted,
      headingFont: ds.typography.headingFont,
      bodyFont: ds.typography.bodyFont,
    },
    slides: [
      {
        layout: 'hero',
        kicker: 'BANANA SLIDES CLI',
        title: topic,
        subtitle: motion.summary,
        bullets: ['52 UI/UX Pro Max Datasets', '21+ Motion & Parallax Styles', 'HTML5 & 100% Editable PPTX'],
        notes: 'Opening slide introducing the topic and curated motion language.',
      },
      {
        layout: 'metrics',
        kicker: 'KEY IMPACT',
        title: 'Deterministic Presentation Intelligence',
        metrics: [
          { value: '52', label: 'Design Datasets', delta: 'Full UI/UX Pro Max' },
          { value: '21+', label: 'Motion Presets', delta: '+ Prompt Synthesis' },
          { value: '100%', label: 'Editable PPTX', delta: 'Morph Parallax OOXML' },
        ],
        notes: 'Highlight measurable toolkit capabilities with high-contrast KPI cards.',
      },
      {
        layout: 'cards',
        kicker: 'CORE ARCHITECTURE',
        title: 'Built for Developers & AI Agents',
        cards: [
          { tag: 'INTELLIGENCE', title: 'UI/UX Pro Max BM25 Engine', body: 'Search styles, palettes, typography, slide strategies, charts, and 23 stacks offline.' },
          { tag: 'MOTION', title: 'Transitions & Parallax', body: 'Curated presets from Historical & Cinema to Lego & Tech plus natural-language synthesis.' },
          { tag: 'PLATFORMS', title: 'Multi-AI Skill Exports', body: 'Dedicated skill bundles for ChatGPT, Gemini Gems, Claude Code/Artifacts, and Manus.' },
        ],
        notes: 'Explain the three modular pillars clearly.',
      },
      {
        layout: 'chart',
        kicker: 'PERFORMANCE',
        title: 'Slide Production Time Comparison',
        chart: {
          type: 'bar',
          title: 'Minutes to Ship a 10-Slide Animated Deck',
          labels: ['Outline', 'Styling', 'Motion', 'PPTX Export'],
          series: [
            { name: 'Manual', values: [45, 90, 60, 25] },
            { name: 'banana-slides-cli', values: [8, 12, 5, 2] },
          ],
        },
        notes: 'Renders as inline SVG in HTML5 and native editable PowerPoint charts in PPTX.',
      },
      {
        layout: 'timeline',
        kicker: 'WORKFLOW',
        title: 'Four-Step Textbook Pipeline',
        timeline: [
          { period: 'STEP 01', title: 'Synthesize System', detail: 'Query UI/UX Pro Max for palette, fonts, and narrative arc.' },
          { period: 'STEP 02', title: 'Resolve Motion', detail: 'Pick one of 21 presets or describe custom animations.' },
          { period: 'STEP 03', title: 'Validate Spec', detail: 'Run Zod schema and presentation readability checks.' },
          { period: 'STEP 04', title: 'Build HTML & PPTX', detail: 'Emit single-file HTML5 and OOXML-animated PPTX.' },
        ],
        notes: 'Summarize the end-to-end deterministic pipeline.',
      },
      {
        layout: 'cta',
        kicker: 'GET STARTED',
        title: 'Ship Stunning Slides from Any Terminal or AI Chat',
        subtitle: 'Install globally or run on demand with npx — zero server or LLM key required.',
        cta: {
          label: 'npx banana-slides-cli build deck.json --format both',
          url: 'https://docs.bananaslides.app/npm-cli',
          note: 'MIT Licensed • Powered by Banana Slides & UI/UX Pro Max',
        },
        notes: 'Closing call to action with documentation link.',
      },
    ],
  };
}
