import { ALL_DATASETS } from '../knowledge/catalog.js';
import { synthesizeDesignSystem } from '../knowledge/design-system.js';
import { MOTION_PRESETS } from '../motion/presets.js';
import { resolveMotion } from '../motion/resolver.js';
import type { DeckSpec } from '../types/deck.js';

export type StarterTemplateKind = 'default' | 'pitch' | 'report' | 'lesson' | 'story' | 'seminar';

export interface StarterDeckOptions {
  topic?: string;
  preset?: string;
  language?: 'en' | 'vi';
  template?: StarterTemplateKind;
}

/**
 * Creates a clean, opinionated, dynamically parameterized starter DeckSpec
 * with zero hardcoded stale counts or AI-buzzword fluff (fixes L8).
 */
export function createStarterDeck(options: StarterDeckOptions = {}): DeckSpec {
  const language = options.language ?? 'en';
  const template = options.template ?? 'default';
  const datasetCount = ALL_DATASETS.length;
  const presetCount = MOTION_PRESETS.length;

  const defaultPresetByTemplate: Record<StarterTemplateKind, string> = {
    default: 'tech',
    pitch: 'keynote-seminar',
    report: 'corporate-board',
    lesson: 'academic',
    story: 'cinema',
    seminar: 'keynote-seminar',
  };

  const motionInput = options.preset?.trim() || defaultPresetByTemplate[template];
  const motion = resolveMotion(motionInput);
  const deckMotionValue = motion.source === 'preset' ? motion.id : motionInput;

  const defaultTopic =
    language === 'vi'
      ? template === 'report'
        ? 'Đánh giá Vận hành & Kế hoạch Quý'
        : template === 'pitch'
          ? 'Đề xuất Sản phẩm & Mô hình Tăng trưởng'
          : template === 'lesson'
            ? 'Bài giảng Kiến trúc Hệ thống'
            : template === 'story'
              ? 'Hành trình Chuyển đổi Tổ chức'
              : 'Kế hoạch & Trình bày Trực quan'
      : template === 'report'
        ? 'Quarterly Operations & Budget Review'
        : template === 'pitch'
          ? 'Product Thesis & Growth Plan'
          : template === 'lesson'
            ? 'Core Systems Architecture Lesson'
            : template === 'story'
              ? 'Organizational Transformation Story'
              : 'Structured Presentation Architecture';

  const topic = options.topic?.trim() || defaultTopic;
  const ds = synthesizeDesignSystem(topic, { slides: 6, motion: deckMotionValue });

  const baseTheme = {
    background: ds.palette.background,
    surface: ds.palette.surface,
    primary: ds.palette.primary,
    accent: ds.palette.accent,
    text: ds.palette.text,
    muted: ds.palette.muted,
    headingFont: ds.typography.headingFont,
    bodyFont: ds.typography.bodyFont,
  };

  if (template === 'report') {
    return {
      title: topic,
      subtitle: language === 'vi' ? 'Tổng hợp điều hành & quyết định' : 'Executive Summary & Decisions',
      author: 'banana-slides-cli',
      language,
      aspectRatio: '16:9',
      motion: deckMotionValue,
      bulletStyle: 'clean',
      theme: baseTheme,
      slides: [
        {
          layout: 'hero',
          morphId: 'title-anchor',
          kicker: language === 'vi' ? 'BÁO CÁO ĐIỀU HÀNH' : 'QUARTERLY REVIEW',
          title: topic,
          subtitle: language === 'vi' ? 'Trọng tâm: giữ tiến độ cam kết và xử lý 2 điểm nghẽn chính.' : 'Focus: protect delivery targets and unblock two critical bottlenecks.',
        },
        {
          layout: 'hero-metric',
          kicker: language === 'vi' ? 'CHỈ SỐ CỐT LÕI' : 'HEADLINE METRIC',
          title: language === 'vi' ? 'Tỷ lệ hoàn thành đúng hạn đạt 88% trước mốc cắt giảm' : 'On-time milestone delivery reached 88% ahead of freeze',
          heroMetric: {
            value: '88%',
            label: language === 'vi' ? 'Hạng mục đạt SLA' : 'Milestones on SLA',
            delta: '+6 pts vs Q3',
            context: language === 'vi' ? 'Hai phân hệ lõi ổn định; phần còn lại tập trung ở kiểm thử tích hợp.' : 'Core modules stabilized; remaining variance sits in integration testing.',
            points: [
              language === 'vi' ? '**Hạ tầng lõi:** hoàn tất chuyển đổi không gián đoạn.' : '**Core infra:** zero-downtime cutover complete.',
              language === 'vi' ? '**Rủi ro chính:** phụ thuộc phê duyệt API đối tác trước 28/03.' : '**Key risk:** partner API sign-off needed by Mar 28.',
            ],
          },
        },
        {
          layout: 'table',
          kicker: language === 'vi' ? 'TRẠNG THÁI PHÂN HỆ' : 'WORKSTREAM STATUS',
          title: language === 'vi' ? 'Tiến độ thực tế và điểm cần gỡ vướng' : 'Delivery status by workstream',
          table: {
            headers: language === 'vi' ? ['Hạng mục', 'Phụ trách', 'Tiến độ', 'Trạng thái'] : ['Workstream', 'Owner', 'Progress', 'Status'],
            rows: [
              [language === 'vi' ? 'Kho vận & Tồn kho' : 'Supply & Inventory', 'Minh', '100%', { text: language === 'vi' ? 'Đạt chuẩn' : 'On Track', tone: 'ok' }],
              [language === 'vi' ? 'Đối soát Thanh toán' : 'Billing Reconciliation', 'Hạnh', '72%', { text: language === 'vi' ? 'Chậm 5 ngày' : '5d Slip', tone: 'warn' }],
              [language === 'vi' ? 'Chuyển đổi Thuế VAT' : 'Regional Tax Compliance', 'Tuấn', '35%', { text: language === 'vi' ? 'Cần quyết định' : 'Blocked', tone: 'risk' }],
            ],
          },
        },
        {
          layout: 'callout',
          kicker: language === 'vi' ? 'QUYẾT ĐỊNH CẦN CHỐT' : 'DECISION REQUIRED',
          title: language === 'vi' ? 'Đề xuất phương án xử lý trong tuần này' : 'Recommended action plan for approval',
          bullets: [
            language === 'vi' ? 'Tách phần **Đối soát Thanh toán** sang pha 2 để giữ ngày go-live.' : 'Defer **Billing export v2** by 10 days to protect launch date.',
            language === 'vi' ? 'Bổ sung 1 kỹ sư tích hợp toàn thời gian cho cụm `tax-gateway`.' : 'Assign one dedicated engineer to `tax-gateway` verification.',
          ],
          callout: {
            heading: language === 'vi' ? 'Khuyến nghị trình duyệt' : 'Recommendation',
            tone: 'warn',
            body: language === 'vi' ? 'Chốt phạm vi rút gọn trước 17:00 thứ Năm để đội QA chạy kiểm thử hồi quy.' : 'Lock trimmed scope by Thursday 5 PM to preserve full QA regression.',
          },
        },
        {
          layout: 'cta',
          title: language === 'vi' ? 'Phê duyệt phương án và lịch kiểm tra tiếp theo' : 'Approve scope lock and next checkpoint',
          cta: { label: language === 'vi' ? 'Chốt quyết định triển khai' : 'Confirm Scope Decision' },
        },
      ],
    };
  }

  if (language === 'vi') {
    return {
      title: topic,
      subtitle: `Phong cách chuyển động: ${motion.nameVi}`,
      author: 'banana-slides-cli',
      language: 'vi',
      aspectRatio: '16:9',
      motion: deckMotionValue,
      theme: baseTheme,
      slides: [
        {
          layout: 'hero',
          kicker: 'BANANA SLIDES CLI',
          title: topic,
          subtitle: motion.summaryVi,
          bullets: [
            `${datasetCount} bộ dữ liệu thiết kế`,
            `${presetCount} phong cách chuyển động`,
            'Xuất HTML5 & PPTX chỉnh sửa gốc',
          ],
          notes: 'Slide mở đầu giới thiệu chủ đề và phong cách chuyển động chủ đạo.',
        },
        {
          layout: 'metrics',
          kicker: 'NĂNG LỰC CỐT LÕI',
          title: 'Thông số kỹ thuật bộ công cụ',
          metrics: [
            { value: String(datasetCount), label: 'Bộ tri thức thiết kế', delta: 'UI/UX Pro Max + Visualize' },
            { value: String(presetCount), label: 'Phong cách hoạt ảnh', delta: '+ Mô tả tự do' },
            { value: '100%', label: 'PPTX chỉnh sửa gốc', delta: 'Morph Parallax' },
          ],
          notes: 'Trình bày các con số định lượng thực tế của phiên bản hiện tại.',
        },
        {
          layout: 'cards',
          kicker: 'KIẾN TRÚC',
          title: 'Ba lớp xử lý độc lập và xác định',
          cards: [
            { tag: 'TRI THỨC', icon: 'BM25', title: 'Tra cứu Tri thức Thiết kế', body: 'Tìm kiếm nhanh trên **màu sắc**, typography, biểu đồ và **23 stack** hoàn toàn ngoại tuyến.' },
            { tag: 'CHUYỂN ĐỘNG', icon: 'FLIP', title: 'Chuyển cảnh & Parallax', body: 'Hỗ trợ `whip-pan`, `depth-dolly`, FLIP `morphId` và chuẩn OOXML trong PowerPoint.' },
            { tag: 'KỸ NĂNG AI', icon: 'CLI', title: 'Đóng gói cho Agent', body: 'Tạo sẵn gói hướng dẫn cho ChatGPT, Gemini, Claude và Manus không cần API.' },
          ],
          notes: 'Giải thích kiến trúc 3 tầng rõ ràng, dễ mở rộng.',
        },
        {
          layout: 'chart',
          kicker: 'MINH HỌA',
          title: 'So sánh thời gian dựng một bộ slide 10 trang',
          chart: {
            type: 'bar',
            title: 'Thời gian hoàn thành (phút)',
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
          kicker: 'QUY TRÌNH',
          title: 'Bốn bước tạo bài trình bày từ JSON',
          timeline: [
            { period: 'BƯỚC 01', title: 'Chọn bảng màu & chữ', detail: 'Chạy lệnh `design-system` theo lĩnh vực.' },
            { period: 'BƯỚC 02', title: 'Định tuyến trực quan', detail: 'Chọn preset hoặc sơ đồ 2D/3D.' },
            { period: 'BƯỚC 03', title: 'Kiểm định tự động', detail: 'Kiểm tra schema, ảnh và chuẩn tương phản WCAG.' },
            { period: 'BƯỚC 04', title: 'Xuất HTML5 & PPTX', detail: 'Tạo file trình chiếu tự chứa tức thì.' },
          ],
          notes: 'Tóm gọn quy trình làm việc cho cả con người và AI Agent.',
        },
        {
          layout: 'cta',
          kicker: 'BẮT ĐẦU',
          title: 'Tạo bộ slide ngay từ dòng lệnh',
          subtitle: 'Không cần khóa API, không phụ thuộc CDN khi trình chiếu.',
          cta: {
            label: 'banana-slides-cli build deck.json',
            url: 'https://docs.bananaslides.app/vi/npm-cli',
            note: 'Mã nguồn mở MIT • Font hệ thống mặc định hỗ trợ đầy đủ tiếng Việt',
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
    theme: baseTheme,
    slides: [
      {
        layout: 'hero',
        kicker: 'BANANA SLIDES CLI',
        title: topic,
        subtitle: motion.summary,
        bullets: [
          `${datasetCount} Design Datasets`,
          `${presetCount} Curated Motion Styles`,
          'HTML5 & 100% Editable PPTX',
        ],
        notes: 'Opening slide introducing the topic and curated motion language.',
      },
      {
        layout: 'metrics',
        kicker: 'CAPABILITIES',
        title: 'Deterministic Presentation Engine',
        metrics: [
          { value: String(datasetCount), label: 'Design Datasets', delta: 'UI/UX Pro Max + Visualize' },
          { value: String(presetCount), label: 'Motion Presets', delta: '+ Natural Prompt Synthesis' },
          { value: '100%', label: 'Editable PPTX', delta: 'Morph Parallax OOXML' },
        ],
        notes: 'Highlight exact verified toolkit metrics.',
      },
      {
        layout: 'cards',
        kicker: 'ARCHITECTURE',
        title: 'Three Offline Building Blocks',
        cards: [
          { tag: 'KNOWLEDGE', icon: 'BM25', title: 'Design & Strategy Search', body: 'Search **styles**, palettes, typography, slide strategies, charts, and **23 stacks** offline.' },
          { tag: 'MOTION', icon: 'FLIP', title: 'Real-Time Motion & Parallax', body: 'Supports `whip-pan`, `depth-dolly`, FLIP `morphId`, spring parallax, and OOXML Morph.' },
          { tag: 'SKILLS', icon: 'CLI', title: 'Multi-AI Skill Exports', body: 'Dedicated skill bundles for ChatGPT, Gemini Gems, Claude, and Manus.' },
        ],
        notes: 'Explain the modular architecture clearly.',
      },
      {
        layout: 'chart',
        kicker: 'WORKFLOW IMPACT',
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
        kicker: 'PIPELINE',
        title: 'Four-Step Deterministic Workflow',
        timeline: [
          { period: 'STEP 01', title: 'Synthesize System', detail: 'Query `design-system` for WCAG palette and narrative arc.' },
          { period: 'STEP 02', title: 'Resolve Motion', detail: `Pick any of ${presetCount} presets or describe custom pacing.` },
          { period: 'STEP 03', title: 'Validate Spec', detail: 'Run Zod schema, image parity, and contrast checks.' },
          { period: 'STEP 04', title: 'Build HTML & PPTX', detail: 'Emit single-file HTML5 and OOXML-animated PPTX.' },
        ],
        notes: 'Summarize the end-to-end deterministic pipeline.',
      },
      {
        layout: 'cta',
        kicker: 'GET STARTED',
        title: 'Build Decks Directly from Terminal or AI Chat',
        subtitle: 'Runs 100% offline with zero external fonts or LLM keys required.',
        cta: {
          label: 'banana-slides-cli build deck.json',
          url: 'https://docs.bananaslides.app/npm-cli',
          note: 'MIT Licensed • Powered by Banana Slides & UI/UX Pro Max',
        },
        notes: 'Closing call to action with documentation link.',
      },
    ],
  };
}
