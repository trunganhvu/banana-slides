import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, FileText, Sparkles, SlidersHorizontal, ArrowRight } from 'lucide-react';

type StyleKey = 'liquid_glass' | 'minimalist' | 'infographic' | 'corporate';
type PresetKey = 'pitch' | 'qbr' | 'thesis' | 'rfc';

interface SlideItem {
  number: number;
  title: string;
  layout: string;
  bullets: string[];
  minutes: string;
}

interface OutlineSandboxProps {
  isVi: boolean;
  onLaunchWorkspace: () => void;
}

const STYLE_LABELS: Record<StyleKey, { en: string; vi: string }> = {
  liquid_glass: { en: 'Apple Liquid Glass', vi: 'Apple Liquid Glass' },
  minimalist: { en: 'Minimalist Clean', vi: 'Tối Giản Thanh Lịch' },
  infographic: { en: 'Vibrant Infographic', vi: 'Infographic & Màu Sắc' },
  corporate: { en: 'Corporate Consulting', vi: 'Doanh Nghiệp & Học Thuật' },
};

const PRESETS: Record<
  PresetKey,
  {
    label: { en: string; vi: string };
    topic: { en: string; vi: string };
    audience: { en: string; vi: string };
    goal: { en: string; vi: string };
    slides: number;
    style: StyleKey;
  }
> = {
  pitch: {
    label: { en: 'Startup Pitch Deck', vi: 'Pitch Deck Gọi Vốn' },
    topic: {
      en: 'AI Workflow Automation Platform for Mid-Market Finance Teams',
      vi: 'Nền tảng Tự động hóa Quy trình Tài chính bằng AI cho Doanh nghiệp SME',
    },
    audience: {
      en: 'Seed & Series A Venture Partners',
      vi: 'Quỹ đầu tư mạo hiểm vòng Seed & Series A',
    },
    goal: {
      en: 'Secure $1.5M seed round to expand enterprise sales and product engineering',
      vi: 'Gọi vốn 1.5 triệu USD mở rộng đội ngũ kỹ thuật và bán hàng B2B',
    },
    slides: 10,
    style: 'liquid_glass',
  },
  qbr: {
    label: { en: 'Executive QBR', vi: 'Báo Cáo Quản Trị QBR' },
    topic: {
      en: 'Q1 2027 Revenue Performance, Churn Analysis & Growth Roadmap',
      vi: 'Báo cáo Doanh thu Q1/2027, Phân tích Giữ chân Khách hàng & Lộ trình Tăng trưởng',
    },
    audience: {
      en: 'Executive Leadership & Department Heads',
      vi: 'Ban Giám đốc và Trưởng các Khối vận hành',
    },
    goal: {
      en: 'Approve Q2 expansion budget and prioritize top 3 retention initiatives',
      vi: 'Phê duyệt ngân sách Q2 và thống nhất 3 ưu tiên giữ chân khách hàng',
    },
    slides: 8,
    style: 'corporate',
  },
  thesis: {
    label: { en: 'Thesis Defense', vi: 'Bảo Vệ Khóa Luận' },
    topic: {
      en: 'Multimodal Document Extraction Using Vision-Language Models',
      vi: 'Trích xuất Thông tin Tài liệu Đa phương thức bằng Mô hình Thị giác - Ngôn ngữ',
    },
    audience: {
      en: 'University Thesis Review Committee',
      vi: 'Hội đồng Chấm Khóa luận Đại học',
    },
    goal: {
      en: 'Present methodology, benchmark evaluation, and error analysis clearly in 15 minutes',
      vi: 'Trình bày phương pháp, kết quả thực nghiệm và phân tích sai số trong 15 phút',
    },
    slides: 10,
    style: 'minimalist',
  },
  rfc: {
    label: { en: 'Tech RFC Briefing', vi: 'Báo Cáo Kiến Trúc RFC' },
    topic: {
      en: 'Migrating Monolithic Export Jobs to Asynchronous Container Workers',
      vi: 'Chuyển đổi Tác vụ Xuất File Đơn khối sang Hàng đợi Container Bất đồng bộ',
    },
    audience: {
      en: 'Staff Engineers & Product Managers',
      vi: 'Kỹ sư Hệ thống & Quản lý Sản phẩm',
    },
    goal: {
      en: 'Align on queue architecture, failure recovery, and 6-week phased rollout',
      vi: 'Thống nhất kiến trúc hàng đợi, cơ chế khôi phục lỗi và lộ trình 6 tuần',
    },
    slides: 8,
    style: 'infographic',
  },
};

function buildOutlineSlides(
  topic: string,
  audience: string,
  goal: string,
  slideCount: number,
  style: StyleKey,
  isVi: boolean,
): SlideItem[] {
  const cleanTopic = topic.trim() || (isVi ? 'Chủ đề bài thuyết trình của bạn' : 'Your Presentation Topic');
  const cleanAudience = audience.trim() || (isVi ? 'Ban lãnh đạo & đối tác' : 'Stakeholders & decision makers');
  const cleanGoal = goal.trim() || (isVi ? 'Thống nhất kế hoạch hành động' : 'Align on next steps and approval');

  const coreTemplatesEn: Array<{ title: string; layout: string; bullets: string[]; minutes: string }> = [
    {
      title: `${cleanTopic}`,
      layout: 'Hero Title + Executive Subtitle',
      bullets: [
        `Tailored for: ${cleanAudience}`,
        `Core objective: ${cleanGoal}`,
        `Visual direction: ${STYLE_LABELS[style].en} (16:9 widescreen)`,
      ],
      minutes: '1.0 min',
    },
    {
      title: 'Executive Summary & Key Takeaway',
      layout: '3-KPI Highlight Strip + Summary Card',
      bullets: [
        'Lead with the primary recommendation before diving into supporting detail',
        'Quantify current baseline vs. expected impact in 3 headline metrics',
        'Highlight the single decision required from the audience today',
      ],
      minutes: '1.5 min',
    },
    {
      title: 'Current Problem & Cost of Inaction',
      layout: '2-Column Problem Evidence Grid',
      bullets: [
        'Define the concrete operational bottleneck or customer pain point',
        'Back each claim with verifiable time, cost, or conversion data',
        'Explain why legacy workflows fail to scale cleanly',
      ],
      minutes: '1.5 min',
    },
    {
      title: 'Proposed Solution & Core Architecture',
      layout: 'Visual Diagram + 3 Value Pillars',
      bullets: [
        'Show how the proposed approach resolves the root cause directly',
        'Break capabilities into 3 scannable pillars (<= 12 words per bullet)',
        'Reserve 35% open whitespace around the central graphic',
      ],
      minutes: '2.0 min',
    },
    {
      title: 'Evidence, Benchmarks & Quantitative Impact',
      layout: 'Comparison Table + Callout Metric',
      bullets: [
        'Contrast before-and-after metrics in a compact 4-column table',
        'Cite data source and timeframe in the slide footer',
        'Move extended methodology footnotes into Speaker Notes',
      ],
      minutes: '2.0 min',
    },
    {
      title: 'Competitive & Alternative Landscape',
      layout: 'Structured Positioning Matrix',
      bullets: [
        'Compare alternatives honestly across 3–4 criteria that matter most',
        'Clarify structural tradeoffs rather than claiming perfection everywhere',
        'Pinpoint the exact workflow where this approach wins decisively',
      ],
      minutes: '1.5 min',
    },
    {
      title: 'Execution Roadmap & Key Milestones',
      layout: 'Horizontal 3-Phase Timeline',
      bullets: [
        'Phase 1 (Weeks 1–2): Validation, setup, and baseline instrumentation',
        'Phase 2 (Weeks 3–6): Core delivery and pilot review with stakeholders',
        'Phase 3 (Weeks 7–12): Full rollout, monitoring, and retrospective',
      ],
      minutes: '1.5 min',
    },
    {
      title: 'Resource Plan, Budget & Ownership',
      layout: '4-Card Allocation Breakdown',
      bullets: [
        'Assign clear owners to each workstream and deliverable',
        'Itemize expected infrastructure, tooling, and team allocation',
        'Define measurable checkpoint criteria before scaling spend',
      ],
      minutes: '1.5 min',
    },
    {
      title: 'Key Risks & Mitigation Controls',
      layout: 'Risk-to-Mitigation 2-Column Table',
      bullets: [
        'Surface the top 3 technical, schedule, or adoption risks transparently',
        'Pair every risk with a concrete fallback and early warning metric',
        'Confirm rollback or contingency owners upfront',
      ],
      minutes: '1.0 min',
    },
    {
      title: 'Case Study / Live Workflow Walkthrough',
      layout: 'Annotated Screenshot + 3 Step Callouts',
      bullets: [
        'Walk through one realistic end-to-end scenario step by step',
        'Highlight measurable time saved or error rate reduced',
        'Connect the walkthrough directly back to stakeholder priorities',
      ],
      minutes: '1.5 min',
    },
    {
      title: 'Team Credentials & Governance',
      layout: '3-Card Profile & Responsibility Row',
      bullets: [
        'Showcase domain track record relevant to executing this plan',
        'Define review cadence and reporting artifacts',
        'Highlight cross-functional partners supporting rollout',
      ],
      minutes: '1.0 min',
    },
    {
      title: 'Decision Required & Immediate Next Steps',
      layout: 'Action Checklist + Q&A Footer',
      bullets: [
        `Decision requested: ${cleanGoal}`,
        'Confirm owners and target date for Milestone 1 kickoff',
        'Open floor for structured Q&A with appendix data ready',
      ],
      minutes: '1.5 min',
    },
  ];

  const coreTemplatesVi: Array<{ title: string; layout: string; bullets: string[]; minutes: string }> = [
    {
      title: `${cleanTopic}`,
      layout: 'Trang bìa Hero + Thông điệp trọng tâm',
      bullets: [
        `Khán giả mục tiêu: ${cleanAudience}`,
        `Mục tiêu buổi trình bày: ${cleanGoal}`,
        `Phong cách thiết kế: ${STYLE_LABELS[style].vi} (khung hình 16:9)`,
      ],
      minutes: '1.0 phút',
    },
    {
      title: 'Tóm Tắt Điều Hành & Kết Luận Trọng Tâm',
      layout: '3 Thẻ KPI Nổi Bật + Khung Tóm Tắt',
      bullets: [
        'Đưa ra đề xuất cốt lõi ngay đầu bài trước khi đi vào phân tích chi tiết',
        'Định lượng hiện trạng so với mục tiêu bằng 3 con số rõ ràng',
        'Nêu rõ quyết định cần hội đồng/khán giả thống nhất hôm nay',
      ],
      minutes: '1.5 phút',
    },
    {
      title: 'Thực Trạng Vấn Đề & Chi Phí Nếu Không Thay Đổi',
      layout: 'Lưới 2 Cột Phân Tích Bằng Chứng',
      bullets: [
        'Chỉ rõ điểm nghẽn vận hành hoặc nỗi đau cấp bách của người dùng',
        'Chứng minh bằng số liệu thời gian, chi phí hoặc tỷ lệ chuyển đổi thực tế',
        'Giải thích vì sao quy trình cũ không còn đáp ứng quy mô mới',
      ],
      minutes: '1.5 phút',
    },
    {
      title: 'Giải Pháp Đề Xuất & Kiến Trúc Cốt Lõi',
      layout: 'Sơ Đồ Minh Họa + 3 Trụ Cột Giá Trị',
      bullets: [
        'Trình bày cách giải pháp xử lý trực tiếp nguyên nhân gốc rễ',
        'Chia thành 3 trụ cột ngắn gọn (mỗi ý dưới 12 từ dễ đọc từ xa)',
        'Giữ tối thiểu 35% khoảng trắng quanh khối đồ họa trung tâm',
      ],
      minutes: '2.0 phút',
    },
    {
      title: 'Số Liệu Kiểm Chứng & Đánh Giá Hiệu Quả',
      layout: 'Bảng So Sánh 4 Cột + Con Số Điểm Nhấn',
      bullets: [
        'Đối chiếu chỉ số trước và sau khi áp dụng trong bảng gọn tối đa 4 cột',
        'Ghi rõ nguồn số liệu và mốc thời gian đo đạc dưới chân slide',
        'Chuyển giải thích chi tiết sang Speaker Notes để slide thoáng mắt',
      ],
      minutes: '2.0 phút',
    },
    {
      title: 'So Sánh Phương Án & Bối Cảnh Cạnh Tranh',
      layout: 'Ma Trận Định Vị Có Cấu Trúc',
      bullets: [
        'So sánh khách quan theo 3–4 tiêu chí khán giả quan tâm nhất',
        'Nêu minh bạch điểm đánh đổi thay vì nhận định một chiều',
        'Làm nổi bật kịch bản mà phương án đề xuất vượt trội rõ rệt',
      ],
      minutes: '1.5 phút',
    },
    {
      title: 'Lộ Trình Triển Khai & Các Cột Mốc Chính',
      layout: 'Thanh Tiến Trình Ngang 3 Giai Đoạn',
      bullets: [
        'Giai đoạn 1 (Tuần 1–2): Chuẩn hóa yêu cầu, thiết lập và đo mốc nền',
        'Giai đoạn 2 (Tuần 3–6): Triển khai thí điểm và nghiệm thu cùng các bên',
        'Giai đoạn 3 (Tuần 7–12): Mở rộng toàn diện, theo dõi KPI và tối ưu',
      ],
      minutes: '1.5 phút',
    },
    {
      title: 'Nguồn Lực, Dự Toán Ngân Sách & Phân Công',
      layout: 'Lưới 4 Thẻ Phân Bổ Nguồn Lực',
      bullets: [
        'Gán người chịu trách nhiệm rõ ràng cho từng đầu việc',
        'Liệt kê chi phí hạ tầng, công cụ và thời gian nhân sự dự kiến',
        'Xác định tiêu chí kiểm duyệt trước khi giải ngân giai đoạn tiếp theo',
      ],
      minutes: '1.5 phút',
    },
    {
      title: 'Rủi Ro Chính & Biện Pháp Kiểm Soát',
      layout: 'Bảng 2 Cột Rủi Ro – Phương Án Dự Phòng',
      bullets: [
        'Nêu thẳng 3 rủi ro lớn nhất về kỹ thuật, tiến độ hoặc vận hành',
        'Mỗi rủi ro đi kèm phương án ứng phó và chỉ báo cảnh báo sớm',
        'Xác định quy trình xử lý sự cố và người phê duyệt phương án dự phòng',
      ],
      minutes: '1.0 phút',
    },
    {
      title: 'Ví Dụ Thực Tế / Minh Họa Quy Trình',
      layout: 'Ảnh Minh Họa Có Chú Thích + 3 Bước',
      bullets: [
        'Minh họa một tình huống thực tế từ đầu vào tới kết quả cuối cùng',
        'Nhấn mạnh thời gian tiết kiệm hoặc tỷ lệ sai sót giảm được',
        'Liên kết trực tiếp kết quả minh họa với ưu tiên của khán giả',
      ],
      minutes: '1.5 phút',
    },
    {
      title: 'Đội Ngũ Thực Hiện & Cơ Chế Báo Cáo',
      layout: 'Hàng 3 Thẻ Vai Trò & Trách Nhiệm',
      bullets: [
        'Tóm tắt năng lực và kinh nghiệm triển khai thực tế của đội ngũ',
        'Quy định nhịp báo cáo tiến độ và kênh phối hợp liên phòng ban',
        'Nêu rõ các đối tác hoặc bộ phận hỗ trợ triển khai',
      ],
      minutes: '1.0 phút',
    },
    {
      title: 'Đề Xuất Phê Duyệt & Bước Tiếp Theo',
      layout: 'Danh Sách Hành Động + Mở Hỏi Đáp (Q&A)',
      bullets: [
        `Đề xuất phê duyệt: ${cleanGoal}`,
        'Chốt đầu mối phụ trách và ngày khởi động Cột mốc 1',
        'Mở phần hỏi đáp trực tiếp cùng bảng số liệu Phụ lục sẵn sàng',
      ],
      minutes: '1.5 phút',
    },
  ];

  const pool = isVi ? coreTemplatesVi : coreTemplatesEn;
  const clamped = Math.max(6, Math.min(12, slideCount));
  // Always keep first slide (title) and last slide (next steps), pick middle slides evenly
  const middleNeeded = clamped - 2;
  const middleSlides = pool.slice(1, 1 + middleNeeded);
  const selected = [pool[0], ...middleSlides, pool[pool.length - 1]];

  return selected.map((item, idx) => ({
    ...item,
    number: idx + 1,
  }));
}

export const OutlineSandbox: React.FC<OutlineSandboxProps> = ({ isVi, onLaunchWorkspace }) => {
  const [presetKey, setPresetKey] = useState<PresetKey>('pitch');
  const [topic, setTopic] = useState<string>(() => (isVi ? PRESETS.pitch.topic.vi : PRESETS.pitch.topic.en));
  const [audience, setAudience] = useState<string>(() => (isVi ? PRESETS.pitch.audience.vi : PRESETS.pitch.audience.en));
  const [goal, setGoal] = useState<string>(() => (isVi ? PRESETS.pitch.goal.vi : PRESETS.pitch.goal.en));
  const [slideCount, setSlideCount] = useState<number>(PRESETS.pitch.slides);
  const [style, setStyle] = useState<StyleKey>(PRESETS.pitch.style);
  const [selectedSlideIdx, setSelectedSlideIdx] = useState<number>(0);
  const [copiedType, setCopiedType] = useState<'markdown' | 'prompt' | null>(null);
  const [customTitles, setCustomTitles] = useState<Record<number, string>>({});

  // Sync untouched preset values whenever the user toggles EN <-> VI
  useEffect(() => {
    const preset = PRESETS[presetKey];
    const fromLang = isVi ? 'en' : 'vi';
    const toLang = isVi ? 'vi' : 'en';
    setTopic((prev) => (prev === preset.topic[fromLang] ? preset.topic[toLang] : prev));
    setAudience((prev) => (prev === preset.audience[fromLang] ? preset.audience[toLang] : prev));
    setGoal((prev) => (prev === preset.goal[fromLang] ? preset.goal[toLang] : prev));
  }, [isVi, presetKey]);

  const applyPreset = (key: PresetKey) => {
    const p = PRESETS[key];
    setPresetKey(key);
    setTopic(isVi ? p.topic.vi : p.topic.en);
    setAudience(isVi ? p.audience.vi : p.audience.en);
    setGoal(isVi ? p.goal.vi : p.goal.en);
    setSlideCount(p.slides);
    setStyle(p.style);
    setSelectedSlideIdx(0);
    setCustomTitles({});
  };

  const slides = useMemo(() => {
    const base = buildOutlineSlides(topic, audience, goal, slideCount, style, isVi);
    return base.map((slide, idx) => ({
      ...slide,
      title: customTitles[idx] !== undefined ? customTitles[idx] : slide.title,
    }));
  }, [topic, audience, goal, slideCount, style, isVi, customTitles]);

  const activeSlide = slides[Math.min(selectedSlideIdx, slides.length - 1)] || slides[0];

  const markdownExport = useMemo(() => {
    const header = isVi
      ? `# Dàn Ý Bài Thuyết Trình: ${topic.trim() || 'Dự án mới'}\n- Khán giả: ${audience}\n- Mục tiêu: ${goal}\n- Phong cách: ${STYLE_LABELS[style].vi}\n- Số trang: ${slides.length} slides\n`
      : `# Presentation Outline: ${topic.trim() || 'New Deck'}\n- Audience: ${audience}\n- Objective: ${goal}\n- Studio Style: ${STYLE_LABELS[style].en}\n- Slide Count: ${slides.length} slides\n`;

    const body = slides
      .map(
        (s) =>
          `\n## Slide ${String(s.number).padStart(2, '0')}: ${s.title}\n` +
          `> Layout: ${s.layout} (${s.minutes})\n` +
          s.bullets.map((b) => `- ${b}`).join('\n'),
      )
      .join('\n');
    return `${header}${body}\n`;
  }, [topic, audience, goal, style, slides, isVi]);

  const structuredPrompt = useMemo(() => {
    if (isVi) {
      return `Chủ đề: ${topic}\nKhán giả: ${audience}\nMục tiêu: ${goal}\nĐộ dài & Phong cách: ${slides.length} slide, phong cách ${STYLE_LABELS[style].vi}, tỷ lệ 16:9, mỗi gạch đầu dòng dưới 12 từ và giữ 35% khoảng trắng.`;
    }
    return `Topic: ${topic}\nAudience: ${audience}\nGoal: ${goal}\nLength & Style: ${slides.length} slides in ${STYLE_LABELS[style].en} style (16:9 widescreen, concise bullets under 12 words, 35% open whitespace).`;
  }, [topic, audience, goal, slides.length, style, isVi]);

  const handleCopy = async (kind: 'markdown' | 'prompt') => {
    const text = kind === 'markdown' ? markdownExport : structuredPrompt;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const handleDownloadMd = () => {
    const blob = new Blob([markdownExport], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'banana-slides-outline.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const totalMinutes = useMemo(
    () => slides.reduce((sum, s) => sum + parseFloat(s.minutes), 0).toFixed(1),
    [slides],
  );

  return (
    <section
      id="outline-sandbox"
      aria-labelledby="sandbox-heading"
      className="relative z-10 py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
    >
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-3">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isVi ? 'Công Cụ Miễn Phí • Không Cần Đăng Nhập' : 'Interactive Tool • No Sign-In Required'}</span>
        </div>
        <h2
          id="sandbox-heading"
          className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight"
        >
          {isVi
            ? 'Trình Lập Dàn Ý & Công Thức Prompt 4 Yếu Tố Trực Tiếp'
            : 'Free Interactive Slide Outline & 4-Element Prompt Builder'}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
          {isVi
            ? 'Thử cấu trúc ngay một bộ slide 6–12 trang theo chuẩn thuyết trình, chỉnh tiêu đề trực tiếp và tải về tệp Markdown (.md) hoặc sao chép prompt miễn phí mà không cần đăng nhập.'
            : 'Structure a 6–12 slide deck outline right in your browser, customize slide headlines, estimate speaking time, and export clean Markdown (.md) or a ready-to-run prompt with zero login required.'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Input Controls */}
        <div className="lg:col-span-5 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              {isVi ? 'Chọn nhanh kịch bản mẫu' : 'Quick Scenario Presets'}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(PRESETS) as PresetKey[]).map((key) => {
                const active = presetKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold text-left border transition-all ${
                      active
                        ? 'bg-amber-500/15 border-amber-500 text-amber-800 dark:text-amber-300'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-amber-400'
                    }`}
                  >
                    {isVi ? PRESETS[key].label.vi : PRESETS[key].label.en}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="sandbox-topic" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isVi ? '1. Chủ đề bài thuyết trình' : '1. Presentation Topic'}
              </label>
              <input
                id="sandbox-topic"
                type="text"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  setCustomTitles({});
                }}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label htmlFor="sandbox-audience" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isVi ? '2. Khán giả mục tiêu' : '2. Target Audience'}
              </label>
              <input
                id="sandbox-audience"
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div>
              <label htmlFor="sandbox-goal" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {isVi ? '3. Mục tiêu cần đạt' : '3. Presentation Goal'}
              </label>
              <input
                id="sandbox-goal"
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sandbox-count" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isVi ? `4. Số slide (${slideCount})` : `4. Slide Count (${slideCount})`}
                </label>
                <input
                  id="sandbox-count"
                  type="range"
                  min={6}
                  max={12}
                  value={slideCount}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setSlideCount(next);
                    setSelectedSlideIdx((prev) => Math.min(prev, next - 1));
                  }}
                  className="w-full accent-amber-500 mt-2"
                />
              </div>

              <div>
                <label htmlFor="sandbox-style" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {isVi ? 'Phong cách Studio' : 'Studio Style'}
                </label>
                <select
                  id="sandbox-style"
                  value={style}
                  onChange={(e) => setStyle(e.target.value as StyleKey)}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                >
                  {(Object.keys(STYLE_LABELS) as StyleKey[]).map((sk) => (
                    <option key={sk} value={sk}>
                      {isVi ? STYLE_LABELS[sk].vi : STYLE_LABELS[sk].en}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Generated 4-Element Prompt */}
          <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 text-xs font-mono leading-relaxed space-y-2">
            <div className="flex items-center justify-between text-amber-400 font-sans font-bold text-[11px] uppercase tracking-wider">
              <span>{isVi ? 'Prompt 4 Yếu Tố Sẵn Sàng Dùng' : 'Ready-to-Use 4-Element Prompt'}</span>
              <button
                type="button"
                onClick={() => handleCopy('prompt')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                {copiedType === 'prompt' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedType === 'prompt' ? (isVi ? 'Đã chép' : 'Copied') : (isVi ? 'Chép' : 'Copy')}</span>
              </button>
            </div>
            <p className="whitespace-pre-line text-slate-200 m-0">{structuredPrompt}</p>
          </div>
        </div>

        {/* Right: Live Editable Slide Outline Preview */}
        <div className="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-500" />
                <span>{isVi ? `Dàn Ý ${slides.length} Slide` : `${slides.length}-Slide Structured Outline`}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isVi
                  ? `Thời lượng thuyết trình ước tính: ~${totalMinutes} phút • Nhấn vào từng slide để xem & chỉnh tiêu đề`
                  : `Estimated speaking time: ~${totalMinutes} min • Click any slide to inspect or rename its headline`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy('markdown')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                {copiedType === 'markdown' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedType === 'markdown' ? (isVi ? 'Đã chép MD' : 'Copied MD') : (isVi ? 'Chép Markdown' : 'Copy Markdown')}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadMd}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isVi ? 'Tải .md' : 'Download .md'}</span>
              </button>
            </div>
          </div>

          {/* Slide Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
            {slides.map((slide, idx) => {
              const isSelected = idx === selectedSlideIdx;
              return (
                <button
                  key={slide.number}
                  type="button"
                  onClick={() => setSelectedSlideIdx(idx)}
                  className={`p-2.5 rounded-xl text-left border transition-all ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-400/50'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 bg-slate-50/70 dark:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400 mb-1">
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      #{String(slide.number).padStart(2, '0')}
                    </span>
                    <span>{slide.minutes}</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 leading-snug">
                    {slide.title}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Slide Inspector */}
          {activeSlide && (
            <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-mono font-bold text-amber-700 dark:text-amber-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    Slide {String(activeSlide.number).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                  </span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-medium">
                  {activeSlide.layout}
                </span>
              </div>

              <div>
                <label htmlFor="sandbox-slide-title" className="sr-only">
                  {isVi ? 'Chỉnh tiêu đề slide' : 'Edit slide headline'}
                </label>
                <input
                  id="sandbox-slide-title"
                  type="text"
                  value={activeSlide.title}
                  onChange={(e) =>
                    setCustomTitles((prev) => ({ ...prev, [selectedSlideIdx]: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg text-sm font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300 pl-4 list-disc">
                {activeSlide.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Optional Workspace CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isVi
                ? 'Muốn AI sinh hình ảnh slide 16:9 hoàn chỉnh và xuất file PPTX / PDF?'
                : 'Ready to render full 16:9 studio visuals and export PPTX, Editable PPTX (Beta), or PDF?'}
            </p>
            <button
              type="button"
              onClick={onLaunchWorkspace}
              className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-colors"
            >
              <span>{isVi ? 'Mở Không Gian Làm Việc AI' : 'Render Deck in AI Workspace'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
