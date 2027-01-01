import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  Layers,
  Download,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Sun,
  Moon,
  CheckCircle2,
  Sliders,
  Presentation,
  LogIn,
  ChevronUp,
  BookOpen,
  HelpCircle,
  Users,
  Workflow,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/useTheme';
import { useT } from '@/hooks/useT';
import { OutlineSandbox } from '@/components/landing/OutlineSandbox';
import logoUrl from '@/assets/logo.png';

const landingI18n = {
  zh: {
    landing: {
      nav: {
        login: 'Đăng nhập ngay',
        getStarted: 'Bắt đầu miễn phí',
      },
      hero: {
        badge: 'Trình tạo Slide AI Thế Hệ Mới • Kiểm soát Dàn ý 2 Bước',
        title_start: 'Biến Ý Tưởng & Tài Liệu Thành Slide',
        title_highlight: 'Chuẩn Studio Thiết Kế Với AI',
        title_end: '',
        subtitle:
          'Từ ý tưởng thô, dàn ý Markdown hay báo cáo PDF/DOCX/PPTX thành bộ slide 16:9 đồng bộ. Kiểm duyệt từng trang trước khi sinh đồ họa, khoanh vùng vẽ lại chi tiết và xuất PowerPoint (.pptx), Editable PPTX (Beta) hoặc PDF.',
        cta_primary: 'Mở Không Gian Làm Việc',
        cta_secondary: 'Thử Lập Dàn Ý Miễn Phí (Không Cần Đăng Nhập)',
      },
      showcase: {
        badge: 'Thư viện mẫu thực tế',
        title: 'Bộ Sưu Tập 4 Phong Cách Slide Chuẩn Studio',
        subtitle:
          'Khám phá các mẫu trình bày 16:9 được tối ưu khoảng trắng 35%, phân cấp chữ rõ ràng và bảng màu đồng bộ cho từng bối cảnh thuyết trình.',
        ctaUseStyle: 'Dùng phong cách này',
        tagAutoCreated: 'Được thiết kế trên Banana Slides',
      },
      features: {
        badge: 'Khả năng cốt lõi',
        title: 'Tại Sao Chọn Banana Slides?',
        subtitle:
          'Được xây dựng cho nhà sáng lập, chuyên gia tư vấn, giảng viên và đội ngũ kỹ thuật cần kiểm soát nội dung chặt chẽ trước khi xuất PowerPoint.',
        f1_title: '4 Phương Thức Nhập Liệu Linh Hoạt',
        f1_desc:
          'Khởi tạo từ một câu ý tưởng, dàn ý Markdown, mô tả chi tiết từng trang hoặc tải lên tài liệu PDF, DOCX, PPTX cũ để làm mới giao diện.',
        f2_title: 'Bố Cục Chuẩn Studio 16:9',
        f2_desc:
          'Cân bằng tự động tiêu đề, hệ thống thẻ KPI, khoảng trắng và hình minh họa theo ngữ cảnh cho báo cáo quản trị, pitch deck và bài giảng.',
        f3_title: 'Chỉnh Sửa Tự Nhiên & Khoanh Vùng Vẽ Lại',
        f3_desc:
          'Nhập lệnh sửa riêng một slide bất kỳ hoặc khoanh vùng (Region Inpainting) để AI vẽ lại đúng biểu đồ hay chi tiết cần thay đổi.',
        f4_title: 'Xuất PPTX, Editable PPTX (Beta) & PDF',
        f4_desc:
          'Xuất tệp PPTX chuẩn 16:9 trình chiếu ngay, hoặc dùng chế độ Editable PPTX (Beta) tách hộp chữ thật qua Gemini Vision + OpenCV inpainting và xuất PDF sắc nét.',
      },
      workflow: {
        badge: 'Kiến trúc quy trình',
        title: 'Quy Trình 3 Giai Đoạn Tách Biệt Cấu Trúc & Thị Giác',
        subtitle:
          'Thay vì sinh một lần rồi phải sửa lại cả bộ deck, Banana Slides tách rõ khâu kiểm duyệt dàn ý, mô tả trang và sinh hình ảnh để bạn làm chủ mọi số liệu.',
        w1_title: '1. Nhập Ý Tưởng Hoặc Tài Liệu Gốc (PDF, DOCX, PPTX, MD)',
        w1_desc:
          'Cung cấp chủ đề kèm khán giả, mục tiêu và số trang mong muốn, hoặc tải lên báo cáo dài và slide cũ. Hệ thống bóc tách số liệu trọng yếu và luận điểm chính thành cấu trúc rõ ràng.',
        w2_title: '2. Kiểm Duyệt Dàn Ý & Mô Tả Từng Trang',
        w2_desc:
          'Sắp xếp lại mạch kể chuyện, gộp hoặc tách trang dày chữ trong Outline Editor và Description Editor trước khi chạy render hình ảnh — tránh lãng phí thời gian và token AI.',
        w3_title: '3. Sinh Slide Chuẩn Studio, Inpainting & Xuất Đa Định Dạng',
        w3_desc:
          'Áp dụng 1 trong 4 phong cách thiết kế hoặc mẫu riêng theo từng trang, chỉnh cục bộ từng vùng bằng cọ mask, rồi tải về PPTX, Editable PPTX (Beta), PDF, bộ ảnh hoặc video thuyết minh MP4.',
      },
      usecases: {
        badge: 'Ứng dụng thực tế',
        title: 'Thiết Kế Cho Mọi Kịch Bản Thuyết Trình Chuyên Nghiệp',
        subtitle:
          'Hỗ trợ song ngữ Việt – Anh đầy đủ dấu, sử dụng trực tuyến hoặc tự triển khai mã nguồn mở với API key riêng.',
        u1_title: 'Nhà Sáng Lập & Pitch Deck Gọi Vốn',
        u1_desc:
          'Biến bản ghi nhớ gọi vốn thành bộ Pitch Deck 10 trang (Vấn đề, Giải pháp, Sản phẩm, TAM/SAM/SOM, Traction, Đội ngũ, Đề xuất vốn) theo phong cách Apple Liquid Glass sẵn sàng gửi nhà đầu tư.',
        u2_title: 'Tư Vấn Quản Trị & Phân Tích Dữ Liệu',
        u2_desc:
          'Cô đọng báo cáo PDF 40 trang hoặc báo cáo quý QBR thành bố cục lưới Corporate Consulting, giữ nguyên tỷ lệ phần trăm, bảng doanh thu và mốc hành động quan trọng.',
        u3_title: 'Giảng Viên, Nghiên Cứu Sinh & Sinh Viên',
        u3_desc:
          'Chuyển đề cương môn học Markdown hoặc khóa luận Word thành bài giảng trực quan bằng tiếng Việt và tiếng Anh, rõ cỡ chữ khi chiếu trên máy chiếu hội trường.',
        u4_title: 'Quản Lý Sản Phẩm & Đội Ngũ Kỹ Thuật',
        u4_desc:
          'Biến tài liệu kiến trúc RFC, kế hoạch sprint hoặc báo cáo hậu kiểm thành slide tổng quan trong vài phút, kèm tùy chọn tự động hóa qua banana-slides-cli và tự host Docker / Cloudflare.',
      },
      comparison: {
        title: 'Làm Thủ Công vs. Quy Trình Banana Slides',
        subtitle:
          'So sánh thực tế giữa việc căn chỉnh PowerPoint truyền thống với quy trình kiểm soát dàn ý 2 bước trên Banana Slides.',
        oldWay: 'Cách làm thủ công truyền thống',
        old1: 'Mất 4–8 giờ tìm mẫu slide, căn lề từng hộp chữ và chỉnh kích thước icon',
        old2: 'Sao chép nguyên đoạn văn dài từ Word/PDF gây rối mắt khi trình chiếu',
        old3: 'Khó giữ đồng bộ bảng màu, phông chữ tiếng Việt và khoảng trắng giữa các trang',
        old4: 'Mỗi lần đổi bố cục một trang phải kéo thả lại toàn bộ các đối tượng xung quanh',
        newWay: 'Với quy trình Banana Slides',
        new1: 'Lập dàn ý chuẩn cấu trúc và sinh bộ slide 16:9 đồng bộ chỉ trong vài phút',
        new2: 'Kiểm soát 2 bước (Outline & Description) giúp giữ chính xác số liệu quan trọng',
        new3: 'Chỉnh sửa riêng từng trang bằng câu lệnh tự nhiên hoặc khoanh vùng vẽ lại',
        new4: 'Xuất linh hoạt PPTX, Editable PPTX (Beta), PDF, bộ ảnh hoặc tự triển khai riêng',
        ctaButton: 'Bắt đầu tạo bộ slide đầu tiên',
      },
      faq: {
        badge: 'Giải đáp chi tiết',
        title: 'Câu Hỏi Thường Gặp Về Banana Slides & Xuất File PPTX',
        subtitle: 'Thông tin minh bạch về định dạng xuất PowerPoint, tài liệu đầu vào và khả năng chỉnh sửa từng trang.',
      },
      guides: {
        badge: 'Thư viện hướng dẫn & Tài liệu',
        title: 'Cẩm Nang Thực Hành & Tài Liệu Kỹ Thuật',
        subtitle: 'Đọc hướng dẫn viết prompt, so sánh công cụ, quy tắc mỹ thuật 16:9 và hướng dẫn tự triển khai.',
      },
      ctaBanner: {
        title: 'Sẵn Sàng Chuẩn Hóa Quy Trình Làm Slide?',
        subtitle: 'Khởi tạo từ công cụ lập dàn ý ở trên hoặc đăng nhập để sinh bộ slide 16:9 hoàn chỉnh.',
        button: 'Mở Ứng Dụng Banana Slides',
      },
    },
  },
  en: {
    landing: {
      nav: {
        login: 'Sign In',
        getStarted: 'Get Started Free',
      },
      hero: {
        badge: 'AI-Native Presentation Platform • Two-Stage Outline Control',
        title_start: 'Turn Ideas & Documents Into',
        title_highlight: 'Studio-Grade 16:9 Presentations',
        title_end: '',
        subtitle:
          'Go from a short prompt, raw Markdown outline, or PDF/DOCX/PPTX report to a cohesive 16:9 slide deck. Review every slide before rendering, refine single regions with inpainting, and export PPTX, Editable PPTX (Beta), or PDF.',
        cta_primary: 'Open AI Workspace',
        cta_secondary: 'Try Free Outline Builder (No Login)',
      },
      showcase: {
        badge: 'Real Template Showcase',
        title: '4 Built-In Studio Presentation Styles',
        subtitle:
          'Explore widescreen 16:9 slide themes engineered with 35% breathing whitespace, balanced typography hierarchy, and high-contrast palettes.',
        ctaUseStyle: 'Use this style',
        tagAutoCreated: 'Designed with Banana Slides',
      },
      features: {
        badge: 'Core Capabilities',
        title: 'Why Teams Choose Banana Slides',
        subtitle:
          'Built for founders, consultants, educators, and engineering leads who want full structural control before exporting to PowerPoint.',
        f1_title: 'Four Flexible Input Paths',
        f1_desc:
          'Start from a single topic prompt, paste a Markdown outline, author per-slide descriptions, or upload PDF, DOCX, PPTX, TXT, and Markdown files.',
        f2_title: 'Fixed 16:9 Studio Layouts',
        f2_desc:
          'Automatic visual hierarchy, scannable KPI cards, and contextual visuals calibrated for widescreen boardrooms, investor decks, and lectures.',
        f3_title: 'Single-Slide Prompts & Region Inpainting',
        f3_desc:
          'Revise one slide with plain-language instructions or paint a mask over a single chart or graphic to redraw only that selected area.',
        f4_title: 'Standard PPTX, Editable PPTX (Beta) & PDF',
        f4_desc:
          'Export crisp 16:9 PPTX decks with transitions immediately, or run Editable PPTX (Beta) powered by Gemini Vision + OpenCV inpainting to rebuild native editable text boxes.',
      },
      workflow: {
        badge: 'Workflow Architecture',
        title: 'End-to-End 3-Stage AI Slide Generation Workflow',
        subtitle:
          'Instead of burning credits on black-box one-shot decks, Banana Slides separates structure, page descriptions, and visual rendering so you keep every number accurate.',
        w1_title: 'Stage 1 — Prompt or Document Ingestion',
        w1_desc:
          'Start with a structured 4-element prompt (topic, audience, goal, and slide count) or upload PDF, DOCX, PPTX, TXT, or Markdown reports. Banana Slides extracts key metrics and core arguments automatically.',
        w2_title: 'Stage 2 — Two-Stage Outline & Description Verification',
        w2_desc:
          'Inspect and refine every slide heading, takeaway bullet, and pacing sequence inside the Outline Editor and Description Editor before generating visuals—eliminating wasted renders and bloated text slides.',
        w3_title: 'Stage 3 — Studio Rendering, Region Inpainting & Multi-Format Export',
        w3_desc:
          'Apply one of four studio themes or per-page custom templates, polish individual visuals via natural-language prompts or mask-based region inpainting, and export PPTX, Editable PPTX (Beta), PDF, image sets, or narrated MP4 video.',
      },
      usecases: {
        badge: 'Real-World Use Cases',
        title: 'Built for Founders, Consultants, Educators & Product Teams',
        subtitle:
          'Full English and Vietnamese diacritic support, available on the hosted web app or self-hosted via Docker, Desktop, and Cloudflare.',
        u1_title: 'Startup Founders & Investor Pitch Decks',
        u1_desc:
          'Turn fundraising memos into crisp 10-slide decks covering Problem, Solution, Product, Market (TAM/SAM/SOM), Traction, Business Model, Team, and Ask in Apple Liquid Glass style.',
        u2_title: 'Management Consultants & Business Analysts',
        u2_desc:
          'Condense 40-page client PDFs or Quarterly Business Reviews into structured Corporate Consulting grids while keeping exact revenue figures, percentages, and action milestones intact.',
        u3_title: 'Educators, Researchers & University Students',
        u3_desc:
          'Convert course syllabi, Markdown lecture notes, or thesis manuscripts into readable 16:9 classroom and defense slides with clean typography in English or Vietnamese.',
        u4_title: 'Product Managers & Engineering Leads',
        u4_desc:
          'Transform architecture RFCs, sprint reviews, and post-mortems into executive briefings in minutes—plus automate repeatable deck pipelines via banana-slides-cli or self-hosted containers.',
      },
      comparison: {
        title: 'Manual Slide Formatting vs. Banana Slides',
        subtitle:
          'Compare traditional hand-formatted PowerPoint workflows against two-stage AI outline and visual synthesis.',
        oldWay: 'Traditional Manual Workflow',
        old1: '4–8 hours spent hunting for templates, aligning text boxes, and resizing icons',
        old2: 'Copy-pasting dense paragraphs from Word or PDF onto cramped, unreadable slides',
        old3: 'Inconsistent typography, color contrast, and margins across multi-author decks',
        old4: 'Changing one visual section forces tedious manual re-layout across the whole slide',
        newWay: 'With Banana Slides',
        new1: 'Structured outline and consistent 16:9 visual deck ready in minutes instead of hours',
        new2: 'Two-stage outline & description review protects quantitative metrics before rendering',
        new3: 'Single-slide natural-language edits and brush-mask region inpainting without full rerolls',
        new4: 'Flexible Standard PPTX, Editable PPTX (Beta), PDF export, plus optional open-source self-hosting',
        ctaButton: 'Start Your First Deck Free',
      },
      faq: {
        badge: 'Frequently Asked Questions',
        title: 'Frequently Asked Questions About Banana Slides & PPTX Export',
        subtitle:
          'Clear technical answers on PowerPoint export modes, document ingestion, workflow differences, and single-slide editing.',
      },
      guides: {
        badge: 'Guides & Technical Documentation',
        title: 'In-Depth Presentation Guides, Comparisons & Self-Hosting Docs',
        subtitle:
          'Explore actionable tutorials on prompt engineering, PDF-to-deck conversion, 16:9 visual design discipline, and open-source deployment.',
      },
      ctaBanner: {
        title: 'Ready to Upgrade Your Presentation Workflow?',
        subtitle:
          'Draft your outline free in the browser sandbox above, or sign in to render studio slides and export PPTX or PDF.',
        button: 'Launch Banana Slides Workspace',
      },
    },
  },
};

const DEMO_SLIDES = [
  {
    id: 'slide_1',
    pageNumber: '01',
    image: '/templates/template_liquid_glass-preview.webp',
    thumb: '/templates/template_liquid_glass-thumb.webp',
    glowColor: 'rgba(245, 158, 11, 0.35)',
    en: {
      title: 'Apple Liquid Glass',
      styleName: 'Apple Liquid Glass',
      badge: 'Tech & Pitch Decks',
      alt: 'Banana Slides Apple Liquid Glass 16:9 studio presentation template preview',
    },
    vi: {
      title: 'Apple Liquid Glass',
      styleName: 'Apple Liquid Glass',
      badge: 'Công nghệ & Pitch Deck',
      alt: 'Mẫu slide thuyết trình 16:9 phong cách Apple Liquid Glass trên Banana Slides',
    },
  },
  {
    id: 'slide_2',
    pageNumber: '02',
    image: '/templates/template_minimalist_clean-preview.webp',
    thumb: '/templates/template_minimalist_clean-thumb.webp',
    glowColor: 'rgba(100, 116, 139, 0.35)',
    en: {
      title: 'Minimalist Clean',
      styleName: 'Minimalist Clean',
      badge: 'Executive & Strategy',
      alt: 'Banana Slides Minimalist Clean 16:9 studio presentation template preview',
    },
    vi: {
      title: 'Tối Giản Thanh Lịch',
      styleName: 'Tối Giản Thanh Lịch',
      badge: 'Ý Tưởng & Chiến Lược',
      alt: 'Mẫu slide thuyết trình 16:9 phong cách Tối Giản Thanh Lịch trên Banana Slides',
    },
  },
  {
    id: 'slide_3',
    pageNumber: '03',
    image: '/templates/template_vibrant_infographic-preview.webp',
    thumb: '/templates/template_vibrant_infographic-thumb.webp',
    glowColor: 'rgba(59, 130, 246, 0.35)',
    en: {
      title: 'Vibrant Infographic',
      styleName: 'Vibrant Infographic',
      badge: 'Data & Education',
      alt: 'Banana Slides Vibrant Infographic 16:9 studio presentation template preview',
    },
    vi: {
      title: 'Infographic & Màu Sắc',
      styleName: 'Infographic & Màu Sắc',
      badge: 'Số Liệu & Bài Giảng',
      alt: 'Mẫu slide thuyết trình 16:9 phong cách Infographic và Màu Sắc trên Banana Slides',
    },
  },
  {
    id: 'slide_4',
    pageNumber: '04',
    image: '/templates/template_corporate_consulting-preview.webp',
    thumb: '/templates/template_corporate_consulting-thumb.webp',
    glowColor: 'rgba(99, 102, 241, 0.35)',
    en: {
      title: 'Corporate Consulting',
      styleName: 'Corporate Consulting',
      badge: 'Board & Research Decks',
      alt: 'Banana Slides Corporate Consulting 16:9 studio presentation template preview',
    },
    vi: {
      title: 'Doanh Nghiệp & Học Thuật',
      styleName: 'Doanh Nghiệp & Học Thuật',
      badge: 'Báo Cáo Quản Trị',
      alt: 'Mẫu slide thuyết trình 16:9 phong cách Doanh Nghiệp và Học Thuật trên Banana Slides',
    },
  },
];

// Verbatim FAQ items matching index.html FAQPage JSON-LD in English
const FAQ_ITEMS = {
  en: [
    {
      q: 'How does PowerPoint (.pptx) export work in Banana Slides?',
      a: 'Banana Slides offers two PowerPoint export options: Standard PPTX embeds crisp 16:9 slide frames with optional transitions for instant playback and reordering, while Editable PPTX (Beta) uses Google Gemini Vision, local OpenCV background inpainting, and RMBG-2.0 icon extraction to rebuild native editable text boxes and transparent assets for Microsoft PowerPoint and Google Slides.',
    },
    {
      q: 'Can I convert an existing PDF, Word (DOCX), or Markdown report into slides?',
      a: 'Yes. You can upload PDF, DOCX, PPTX, TXT, or Markdown reference documents so AI extracts key metrics, synthesizes a structured outline for review, and builds a consistent 16:9 presentation deck.',
    },
    {
      q: 'How is Banana Slides different from Gamma AI or Canva Magic Design?',
      a: 'Banana Slides focuses on fixed 16:9 slide geometry, two-stage outline and description control before rendering, single-slide prompt editing plus region inpainting, both Standard and Editable PPTX (Beta) export, and optional open-source self-hosting with your own AI API keys.',
    },
    {
      q: 'How do I edit one visual element on a slide without regenerating the entire deck?',
      a: 'Select any individual slide to refine its layout or copy with a natural-language prompt, or brush directly over a specific chart or illustration using region inpainting so AI redraws only that masked area.',
    },
  ],
  vi: [
    {
      q: 'Chức năng xuất PowerPoint (.pptx) trên Banana Slides hoạt động như thế nào?',
      a: 'Banana Slides cung cấp hai chế độ xuất PowerPoint: chế độ PPTX chuẩn đóng gói khung slide 16:9 sắc nét kèm hiệu ứng chuyển trang để trình chiếu và sắp xếp ngay; trong khi chế độ Editable PPTX (Beta) kết hợp Google Gemini Vision, OpenCV inpainting cục bộ và tách nền icon RMBG-2.0 để tái tạo hộp chữ chỉnh sửa được trên Microsoft PowerPoint và Google Slides.',
    },
    {
      q: 'Tôi có thể chuyển tài liệu PDF, Word (DOCX) hoặc Markdown có sẵn thành slide không?',
      a: 'Có. Bạn có thể tải lên tài liệu tham khảo định dạng PDF, DOCX, PPTX, TXT hoặc Markdown để AI trích xuất số liệu trọng yếu, dựng dàn ý có cấu trúc cho bạn kiểm duyệt rồi tạo bộ slide 16:9 đồng bộ.',
    },
    {
      q: 'Banana Slides khác gì so với Gamma AI hay Canva Magic Design?',
      a: 'Banana Slides tập trung vào khung hình slide 16:9 cố định, kiểm soát dàn ý và mô tả 2 giai đoạn trước khi sinh ảnh, sửa từng trang kèm khoanh vùng vẽ lại (region inpainting), hỗ trợ cả PPTX chuẩn lẫn Editable PPTX (Beta), và cho phép tự triển khai mã nguồn mở bằng API key riêng.',
    },
    {
      q: 'Làm sao chỉnh sửa một chi tiết đồ họa trên slide mà không tạo lại toàn bộ bài?',
      a: 'Chọn trang slide cần chỉnh để nhập câu lệnh bằng ngôn ngữ tự nhiên, hoặc dùng cọ khoanh vùng (Region Inpainting) lên đúng biểu đồ hay hình minh họa để AI chỉ vẽ lại phần đã chọn.',
    },
  ],
};

const COMPARISON_OLD_KEYS = ['old1', 'old2', 'old3', 'old4'] as const;
const COMPARISON_NEW_KEYS = ['new1', 'new2', 'new3', 'new4'] as const;

export const Landing: React.FC = () => {
  const { i18n } = useTranslation();
  const t = useT(landingI18n);
  const { openLoginModal } = useAuth();
  const { theme, setTheme } = useTheme();
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [showGoTop, setShowGoTop] = useState(false);
  const filmstripRef = useRef<HTMLDivElement>(null);

  const activeLang = (i18n.resolvedLanguage || i18n.language || 'en').toLowerCase();
  const isVi = activeLang.startsWith('vi') || activeLang.startsWith('zh');

  useEffect(() => {
    const handleScroll = () => {
      setShowGoTop(window.scrollY > 300);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % DEMO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [isAutoPlaying]);

  const currentSlide = DEMO_SLIDES[activeSlideIdx];
  const currentSlideCopy = isVi ? currentSlide.vi : currentSlide.en;
  const faqList = isVi ? FAQ_ITEMS.vi : FAQ_ITEMS.en;

  const handleManualSlideSelect = (idx: number) => {
    setIsAutoPlaying(false);
    setActiveSlideIdx(idx);
  };

  const handleNextSlide = () => {
    setIsAutoPlaying(false);
    setActiveSlideIdx((prev) => (prev + 1) % DEMO_SLIDES.length);
  };

  const handlePrevSlide = () => {
    setIsAutoPlaying(false);
    setActiveSlideIdx((prev) => (prev === 0 ? DEMO_SLIDES.length - 1 : prev - 1));
  };

  const toggleLanguage = () => {
    i18n.changeLanguage(isVi ? 'en' : 'vi');
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  const navLinks = isVi
    ? [
        { label: 'Lập Dàn Ý', href: '#outline-sandbox' },
        { label: 'Cẩm nang', href: '/guide' },
        { label: 'Luận văn', href: '/thiet-ke-slide-bao-ve-luan-van' },
        { label: 'Dữ liệu', href: '/ke-chuyen-du-lieu-bao-cao-kinh-doanh' },
        { label: 'Tài liệu', href: 'https://docs.bananaslides.app/vi/' },
        { label: 'FAQ', href: '/faq' },
      ]
    : [
        { label: 'Outline Builder', href: '#outline-sandbox' },
        { label: 'Guides', href: '/guides' },
        { label: 'vs Gamma', href: '/en/banana-slides-vs-gamma' },
        { label: 'PPTX Internals', href: '/en/ooxml-pptx-internals-guide' },
        { label: 'Docs', href: 'https://docs.bananaslides.app/' },
        { label: 'FAQ', href: '#faq-section' },
      ];

  const guideCards = isVi
    ? [
        {
          href: '/thiet-ke-slide-bao-ve-luan-van',
          tag: 'Học thuật',
          title: 'Thiết Kế Slide Bảo Vệ Khóa Luận & Luận Văn (15 Slide Chuẩn)',
          desc: 'Phân bổ thời gian 15–20 phút, font tiếng Việt không vỡ dấu trên máy chiếu và slide dự phòng Q&A.',
        },
        {
          href: '/ke-chuyen-du-lieu-bao-cao-kinh-doanh',
          tag: 'Dữ liệu',
          title: 'Kể Chuyện Bằng Dữ Liệu & Viết Action Title Báo Cáo',
          desc: '8 ví dụ viết lại tiêu đề định hướng quyết định, chọn biểu đồ chuẩn và đơn vị VND/USD.',
        },
        {
          href: '/guide',
          tag: 'Toàn tập',
          title: 'Cẩm Nang Tạo Slide AI & Xuất PowerPoint (.pptx)',
          desc: 'Quy trình 4 chế độ nhập liệu, 4 phong cách thiết kế và tinh chỉnh từng trang.',
        },
        {
          href: '/chuyen-pdf-word-thanh-slide',
          tag: 'Tài liệu dài',
          title: 'Chuyển Báo Cáo PDF, Word (DOCX) & PPTX Cũ Thành Slide',
          desc: 'Cách cô đọng báo cáo 40 trang, xử lý PDF scan so với PDF gốc và giữ nguyên số liệu.',
        },
        {
          href: '/thiet-ke-pitch-deck-goi-von',
          tag: 'Startup',
          title: 'Cấu Trúc 10 Slide Pitch Deck Gọi Vốn Chuẩn Apple Liquid Glass',
          desc: 'Checklist 10 trang kinh điển từ Problem, Solution đến TAM/SAM/SOM và Ask.',
        },
        {
          href: '/guides',
          tag: 'Thư viện',
          title: 'Tất Cả 18 Cẩm Nang Thiết Kế, Kỹ Thuật OOXML & WCAG',
          desc: 'Xem đầy đủ thư viện bài viết tiếng Việt và tiếng Anh cùng tài liệu kỹ thuật không quảng cáo.',
        },
      ]
    : [
        {
          href: '/en/ooxml-pptx-internals-guide',
          tag: 'Engineering',
          title: 'Inside a PowerPoint (.pptx) File: OOXML, Masters & EMU Math',
          desc: 'ZIP XML parts, 12,192,000 × 6,858,000 EMU geometry, font substitution, and Python audit script.',
        },
        {
          href: '/en/data-visualization-for-slides',
          tag: 'Data Viz',
          title: 'Choosing the Right Chart for Executive Slides',
          desc: '7-chart decision matrix, truncated Y-axis distortion math, and Okabe-Ito colorblind-safe palettes.',
        },
        {
          href: '/en/board-deck-financial-storytelling',
          tag: 'Executive',
          title: '12-Slide Board Deck & QBR Financial Storytelling Blueprint',
          desc: 'Pyramid Principle framing, 8 action-title rewrites, SaaS KPI formulas, and 30-minute pacing.',
        },
        {
          href: '/en/accessible-presentations-wcag-guide',
          tag: 'Accessibility',
          title: 'Accessible Presentations: WCAG AA Contrast & Projector Math',
          desc: 'Computed luminance contrast ratios, reading order fixes, alt text, and safe room-distance sizing.',
        },
        {
          href: '/en/banana-slides-vs-gamma',
          tag: 'Comparison',
          title: 'Banana Slides vs Gamma AI vs Canva & Tome (2026)',
          desc: 'Side-by-side breakdown of fixed 16:9 slides, PPTX export modes, inpainting, and self-hosting.',
        },
        {
          href: '/guides',
          tag: 'Resource Hub',
          title: 'Browse All 18 Presentation Engineering & Design Guides',
          desc: 'Full directory of vendor-neutral English and Vietnamese tutorials plus ad-free documentation.',
        },
      ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0c0f17] text-slate-900 dark:text-slate-100 relative overflow-hidden font-sans selection:bg-amber-400 selection:text-black">
      {/* Ambient Background Glows */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute -top-48 -left-48 w-[640px] h-[640px] rounded-full opacity-90 dark:opacity-50"
          style={{ background: 'radial-gradient(circle, rgba(251, 191, 36, 0.22) 0%, rgba(250, 204, 21, 0.08) 42%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/4 -right-48 w-[560px] h-[560px] rounded-full opacity-90 dark:opacity-50"
          style={{ background: 'radial-gradient(circle, rgba(245, 158, 11, 0.18) 0%, rgba(251, 146, 60, 0.07) 42%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-48 left-1/3 w-[680px] h-[680px] rounded-full opacity-90 dark:opacity-40"
          style={{ background: 'radial-gradient(circle, rgba(253, 224, 71, 0.16) 0%, rgba(251, 191, 36, 0.06) 42%, transparent 70%)' }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] opacity-40 dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] dark:opacity-30" />
      </div>

      {/* Header / Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 w-full backdrop-blur-sm bg-white/95 dark:bg-[#0c0f17]/95 border-b border-slate-200/60 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between">
          {/* Logo & Brand */}
          <a
            href="/"
            className="flex items-center gap-2.5 sm:gap-3 group"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="relative">
              <div className="absolute -inset-1 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-xl opacity-35 group-hover:opacity-60 transition duration-300" />
              <img
                src={logoUrl}
                alt="Banana Slides"
                className="relative w-8 h-8 sm:w-10 sm:h-10 object-contain rounded-xl shadow-sm"
              />
            </div>
            <div className="flex items-center">
              <span className="text-lg sm:text-xl font-black tracking-tight bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 dark:from-amber-400 dark:via-yellow-400 dark:to-amber-300 bg-clip-text text-transparent">
                Banana Slides
              </span>
            </div>
          </a>

          {/* Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-4">
            <nav
              className="hidden md:flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300 mr-1"
              aria-label={isVi ? 'Điều hướng tài liệu và công cụ' : 'Documentation and tools navigation'}
            >
              {navLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <button
              onClick={openLoginModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors"
            >
              <span>{t('landing.nav.login')}</span>
            </button>

            <button
              onClick={toggleTheme}
              aria-label={isVi ? 'Đổi giao diện sáng tối' : 'Toggle theme'}
              className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              onClick={toggleLanguage}
              aria-label={isVi ? 'Chuyển sang tiếng Anh' : 'Switch to Vietnamese'}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-800 transition-colors"
            >
              {isVi ? 'EN' : 'VI'}
            </button>
          </div>
        </div>

        {/* Mobile Visible Navigation Bar */}
        <nav
          aria-label={isVi ? 'Điều hướng di động' : 'Mobile navigation'}
          className="md:hidden border-t border-slate-200/70 dark:border-slate-800/70 bg-white/95 dark:bg-[#0c0f17]/95"
        >
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors shrink-0 py-0.5"
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative z-10 pt-10 pb-12 sm:pt-16 sm:pb-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('landing.hero.badge')}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.2]">
              <span className="block">{t('landing.hero.title_start')}</span>
              <span className="bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 bg-clip-text text-transparent block mt-1 sm:mt-2">
                {t('landing.hero.title_highlight')}
              </span>
            </h1>

            <p className="text-base sm:text-xl text-slate-600 dark:text-slate-400 max-w-3xl mx-auto leading-relaxed">
              {t('landing.hero.subtitle')}
            </p>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
              <a
                href="#outline-sandbox"
                className="w-full sm:w-auto px-7 py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 font-black text-sm sm:text-base shadow-[0_12px_35px_rgba(245,158,11,0.3)] hover:shadow-[0_16px_45px_rgba(245,158,11,0.45)] hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 border-2 border-yellow-300/70"
              >
                <Presentation className="w-5 h-5" />
                <span>{t('landing.hero.cta_secondary')}</span>
              </a>

              <button
                onClick={openLoginModal}
                className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 font-bold text-sm sm:text-base hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-all flex items-center justify-center gap-2 shadow-sm"
              >
                <span>{t('landing.hero.cta_primary')}</span>
                <ArrowRight className="w-4 h-4 text-amber-500" />
              </button>
            </div>
          </div>
        </section>

        {/* Showcase Section: 4 Signature Styles with Real Slide Previews */}
        <section id="showcase-section" className="relative z-10 py-10 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('landing.showcase.badge')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {t('landing.showcase.title')}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {t('landing.showcase.subtitle')}
            </p>
          </div>

          <div className="relative max-w-5xl mx-auto">
            <div
              className="rounded-2xl sm:rounded-3xl p-1 sm:p-2.5 bg-gradient-to-b from-slate-200 via-slate-100 to-slate-200 dark:from-slate-700/60 dark:via-slate-800/40 dark:to-slate-900/80 shadow-2xl transition-all duration-500"
              style={{ boxShadow: `0 25px 60px -15px ${currentSlide.glowColor}` }}
            >
              <div className="rounded-xl sm:rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="h-9 sm:h-11 bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700/60 px-3 sm:px-4 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-rose-500/80" />
                    <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-amber-500/80" />
                    <div className="w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full bg-emerald-500/80" />
                  </div>
                  <div className="flex items-center gap-2 text-[11px] sm:text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      Slide {currentSlide.pageNumber}/{DEMO_SLIDES.length.toString().padStart(2, '0')}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200 truncate max-w-[180px] sm:max-w-md">
                      {currentSlideCopy.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-slate-400">
                    <button
                      onClick={handlePrevSlide}
                      aria-label={isVi ? 'Slide trước' : 'Previous slide'}
                      className="no-min-touch-target w-7 h-7 flex items-center justify-center rounded hover:text-slate-700 dark:hover:text-white transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleNextSlide}
                      aria-label={isVi ? 'Slide tiếp theo' : 'Next slide'}
                      className="no-min-touch-target w-7 h-7 flex items-center justify-center rounded hover:text-slate-700 dark:hover:text-white transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="relative aspect-[16/9] w-full bg-slate-950 overflow-hidden group">
                  <img
                    key={currentSlide.id}
                    src={currentSlide.image}
                    alt={currentSlideCopy.alt}
                    decoding="async"
                    className="w-full h-full object-cover sm:object-contain transition-all duration-500 group-hover:scale-[1.01]"
                  />

                  <div className="absolute top-3 left-3 sm:top-5 sm:left-5 bg-slate-950/85 text-white text-[10px] sm:text-xs font-medium px-3 py-1.5 rounded-lg border border-white/20 flex items-center gap-1.5 shadow-lg">
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    <span>{currentSlideCopy.styleName}</span>
                  </div>

                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end justify-center p-6">
                    <button
                      onClick={openLoginModal}
                      className="px-6 py-3 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm shadow-xl hover:bg-amber-400 transition-all flex items-center gap-2 transform translate-y-2 group-hover:translate-y-0"
                    >
                      <span>{t('landing.showcase.ctaUseStyle')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5">
              <div ref={filmstripRef} className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 px-1">
                {DEMO_SLIDES.map((slide, idx) => {
                  const isSelected = idx === activeSlideIdx;
                  const copy = isVi ? slide.vi : slide.en;
                  return (
                    <button
                      type="button"
                      key={slide.id}
                      onClick={() => handleManualSlideSelect(idx)}
                      className={`text-left cursor-pointer rounded-xl overflow-hidden border p-1.5 transition-all bg-white dark:bg-slate-900 ${
                        isSelected
                          ? 'border-amber-500 ring-2 ring-amber-400/40 shadow-lg scale-[1.02]'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="relative aspect-[16/9] rounded-lg overflow-hidden bg-slate-950 mb-1.5">
                        <img
                          src={slide.thumb}
                          alt={copy.alt}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-mono text-white font-bold">
                          {slide.pageNumber}
                        </div>
                      </div>
                      <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200 truncate">
                        {copy.title}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {copy.badge}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Zero-Login Interactive Outline & Prompt Builder */}
        <OutlineSandbox isVi={isVi} onLaunchWorkspace={openLoginModal} />

        {/* Feature Highlights Grid */}
        <section className="relative z-10 py-14 sm:py-20 bg-white/90 dark:bg-slate-900/85 border-y border-slate-200/60 dark:border-slate-800/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3">
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                {t('landing.features.title')}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {t('landing.features.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
                  <Layers className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.features.f1_title')}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.features.f1_desc')}</p>
              </div>

              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                  <Sparkles className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.features.f2_title')}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.features.f2_desc')}</p>
              </div>

              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
                  <Sliders className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.features.f3_title')}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.features.f3_desc')}</p>
              </div>

              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
                <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
                  <Download className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.features.f4_title')}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.features.f4_desc')}</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3-Stage End-to-End Workflow */}
        <section className="relative z-10 py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-700 dark:text-blue-400 text-xs font-semibold uppercase tracking-wider">
              <Workflow className="w-3.5 h-3.5" />
              <span>{t('landing.workflow.badge')}</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {t('landing.workflow.title')}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {t('landing.workflow.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-black text-base flex items-center justify-center shadow-md shadow-amber-500/30">
                1
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.workflow.w1_title')}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.workflow.w1_desc')}</p>
            </article>

            <article className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-black text-base flex items-center justify-center shadow-md shadow-amber-500/30">
                2
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.workflow.w2_title')}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.workflow.w2_desc')}</p>
            </article>

            <article className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="w-10 h-10 rounded-full bg-amber-500 text-slate-950 font-black text-base flex items-center justify-center shadow-md shadow-amber-500/30">
                3
              </div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.workflow.w3_title')}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.workflow.w3_desc')}</p>
            </article>
          </div>
        </section>

        {/* Persona Use Cases */}
        <section className="relative z-10 py-14 sm:py-20 bg-white/90 dark:bg-slate-900/85 border-y border-slate-200/60 dark:border-slate-800/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 text-purple-700 dark:text-purple-400 text-xs font-semibold uppercase tracking-wider">
                <Users className="w-3.5 h-3.5" />
                <span>{t('landing.usecases.badge')}</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                {t('landing.usecases.title')}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {t('landing.usecases.subtitle')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.usecases.u1_title')}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.usecases.u1_desc')}</p>
              </article>
              <article className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.usecases.u2_title')}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.usecases.u2_desc')}</p>
              </article>
              <article className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.usecases.u3_title')}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.usecases.u3_desc')}</p>
              </article>
              <article className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t('landing.usecases.u4_title')}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{t('landing.usecases.u4_desc')}</p>
              </article>
            </div>
          </div>
        </section>

        {/* Comparison Section */}
        <section className="relative z-10 py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14 space-y-3">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {t('landing.comparison.title')}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {t('landing.comparison.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 max-w-4xl mx-auto">
            <div className="p-6 sm:p-8 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-5">
              <h3 className="font-bold text-lg sm:text-xl text-slate-700 dark:text-slate-300">
                {t('landing.comparison.oldWay')}
              </h3>
              <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                {COMPARISON_OLD_KEYS.map((key) => (
                  <li key={key} className="flex items-start gap-2.5">
                    <span className="text-rose-500 font-bold shrink-0 mt-0.5">•</span>
                    <span>{t(`landing.comparison.${key}`)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-b from-amber-500/10 via-amber-500/5 to-transparent dark:bg-slate-900/90 border-2 border-amber-400/60 shadow-xl space-y-5">
              <h3 className="font-black text-lg sm:text-xl text-amber-700 dark:text-amber-400">
                {t('landing.comparison.newWay')}
              </h3>
              <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                {COMPARISON_NEW_KEYS.map((key) => (
                  <li key={key} className="flex items-start gap-2.5 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{t(`landing.comparison.${key}`)}</span>
                  </li>
                ))}
              </ul>

              <button
                onClick={openLoginModal}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-bold text-sm shadow-md hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
              >
                <span>{t('landing.comparison.ctaButton')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>

        {/* Visible FAQ Section matching index.html FAQPage JSON-LD verbatim */}
        <section
          id="faq-section"
          aria-labelledby="faq-heading"
          className="relative z-10 py-14 sm:py-20 bg-white/90 dark:bg-slate-900/85 border-y border-slate-200/60 dark:border-slate-800/60"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-semibold uppercase tracking-wider">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{t('landing.faq.badge')}</span>
              </div>
              <h2 id="faq-heading" className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                {t('landing.faq.title')}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
                {t('landing.faq.subtitle')}
              </p>
            </div>

            <div className="space-y-4">
              {faqList.map((item, idx) => (
                <article
                  key={idx}
                  className="p-5 sm:p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                >
                  <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white mb-2">
                    {item.q}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed m-0">
                    {item.a}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Editorial Guides & Documentation Hub */}
        <section aria-labelledby="guides-heading" className="relative z-10 py-14 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-xs font-semibold uppercase tracking-wider">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{t('landing.guides.badge')}</span>
            </div>
            <h2 id="guides-heading" className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              {t('landing.guides.title')}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {t('landing.guides.subtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {guideCards.map((card) => (
              <a
                key={card.href}
                href={card.href}
                className="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-400 shadow-sm hover:shadow-md transition-all flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:text-amber-400">
                    {card.tag}
                  </span>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {card.desc}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <span>{isVi ? 'Đọc chi tiết' : 'Read guide'}</span>
                  <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Pre-footer CTA Banner */}
        <section className="relative z-10 py-12 sm:py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="relative rounded-3xl overflow-hidden p-8 sm:p-12 bg-gradient-to-br from-amber-500 via-yellow-400 to-amber-600 text-slate-950 shadow-[0_20px_60px_rgba(245,158,11,0.3)]">
            <div className="relative z-10 space-y-5 max-w-2xl mx-auto">
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
                {t('landing.ctaBanner.title')}
              </h2>
              <p className="text-sm sm:text-lg font-medium opacity-90">
                {t('landing.ctaBanner.subtitle')}
              </p>
              <div className="pt-1">
                <button
                  onClick={openLoginModal}
                  className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-950 hover:bg-slate-900 text-amber-400 hover:text-amber-300 font-black text-base shadow-2xl hover:scale-[1.02] transition-all flex items-center justify-center gap-3 mx-auto border border-amber-400/40"
                >
                  <LogIn className="w-5 h-5" />
                  <span>{t('landing.ctaBanner.button')}</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Localized Footer */}
      <footer className="relative z-10 border-t border-slate-200 dark:border-slate-800/80 py-8 sm:py-10 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center justify-center gap-4">
          {isVi ? (
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <a href="/guides" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Thư viện Guides</a>
              <a href="/thiet-ke-slide-bao-ve-luan-van" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Slide Luận văn</a>
              <a href="/ke-chuyen-du-lieu-bao-cao-kinh-doanh" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Dữ liệu Kinh doanh</a>
              <a href="/guide" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Cẩm nang</a>
              <a href="/ai-tao-slide-powerpoint" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Tạo PPTX 30s</a>
              <a href="/thiet-ke-pitch-deck-goi-von" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Pitch Deck</a>
              <a href="/chuyen-pdf-word-thanh-slide" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">PDF sang Slide</a>
              <a href="/quy-tac-thiet-ke-slide-chuyen-nghiep" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Quy tắc Thiết kế</a>
              <a href="/faq" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">FAQ</a>
              <a href="https://docs.bananaslides.app/vi/" className="font-mono hover:text-amber-600 dark:hover:text-amber-400 transition-colors">docs.bananaslides.app</a>
              <a href="/about" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Giới thiệu</a>
              <a href="/contact" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Liên hệ</a>
              <a href="/privacy" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Chính sách Bảo mật</a>
              <a href="/terms" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Điều khoản</a>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              <a href="/guides" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">All Guides</a>
              <a href="/en/ooxml-pptx-internals-guide" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">PPTX Internals</a>
              <a href="/en/data-visualization-for-slides" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Data Viz</a>
              <a href="/en/board-deck-financial-storytelling" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Board Decks</a>
              <a href="/en/accessible-presentations-wcag-guide" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Accessibility</a>
              <a href="/en/banana-slides-vs-gamma" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">vs Gamma AI</a>
              <a href="/en/editable-pptx-ai-generator" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Editable PPTX Guide</a>
              <a href="/en/pdf-to-powerpoint-ai" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">PDF to PowerPoint</a>
              <a href="/en/pitch-deck-template-guide" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Pitch Deck Guide</a>
              <a href="/en/presentation-design-rules" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Slide Design Rules</a>
              <a href="/en/self-host-ai-presentation-maker" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Self-Hosting</a>
              <a href="https://docs.bananaslides.app/" className="font-mono hover:text-amber-600 dark:hover:text-amber-400 transition-colors">docs.bananaslides.app</a>
              <a href="/guide" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Tiếng Việt</a>
              <a href="/about" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">About</a>
              <a href="/contact" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Contact</a>
              <a href="/privacy" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Privacy Policy</a>
              <a href="/terms" className="hover:text-amber-600 dark:hover:text-amber-400 transition-colors">Terms of Service</a>
            </div>
          )}
          <div className="flex items-center gap-2">
            <img src={logoUrl} alt="Banana Slides" loading="lazy" decoding="async" className="w-5 h-5 object-contain" />
            <span className="font-bold text-slate-700 dark:text-slate-300">Banana Slides</span>
            <span>• &copy; {new Date().getFullYear()} {isVi ? 'Phát triển bởi Vũ Trung Anh.' : 'Maintained by Vu Trung Anh.'}</span>
          </div>
        </div>
      </footer>

      {/* Floating Go to Top Button */}
      {showGoTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label={isVi ? 'Lên đầu trang' : 'Back to top'}
          className="no-min-touch-target fixed bottom-6 right-6 z-50 w-11 h-11 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-slate-950 shadow-xl shadow-amber-500/30 hover:scale-110 active:scale-95 transition-all duration-300 border border-amber-300/80 flex items-center justify-center group"
        >
          <ChevronUp className="w-5 h-5 transition-transform group-hover:-translate-y-0.5" />
        </button>
      )}
    </div>
  );
};
