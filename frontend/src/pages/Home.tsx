import { ReportForm, emptyReport, buildReportPrompt } from '@/components/shared/ReportForm';
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, FileText, FileEdit, FileCode, ImagePlus, Paperclip, Palette, Lightbulb, Settings, FolderOpen, History, HelpCircle, Sun, Moon, Globe, Monitor, ChevronDown, Upload, RefreshCw, FilePlus, ArrowRight, X, Menu } from 'lucide-react';
import { Button, Card, useToast, MaterialGeneratorModal, MaterialCenterModal, MaterialSelector, ReferenceFileList, ReferenceFileSelector, FilePreviewModal, HelpModal, SettingsModal, HistoryModal, Footer, TextStyleSelector, UserNavMenu } from '@/components/shared';
import { MarkdownTextarea, type MarkdownTextareaRef } from '@/components/shared/MarkdownTextarea';
import { TemplateSelector, getTemplateFile } from '@/components/shared/TemplateSelector';
import { listUserTemplates, type UserTemplate, uploadReferenceFile, type ReferenceFile, associateFileToProject, triggerFileParse, associateMaterialsToProject, createPptRenovationProject } from '@/api/endpoints';
import { useProjectStore } from '@/store/useProjectStore';
import { useApiKeyReminderStore } from '@/store/useApiKeyReminderStore';
import { devLog } from '@/utils/logger';
import { useTheme } from '@/hooks/useTheme';
import { useImagePaste, buildMaterialsMarkdown } from '@/hooks/useImagePaste';
import type { Material } from '@/types';
import { useT } from '@/hooks/useT';
import logoUrl from '@/assets/logo.png';
import { ASPECT_RATIO_OPTIONS } from '@/config/aspectRatio';
import { isDesktop } from '@/utils';

type CreationType = 'idea' | 'outline' | 'description' | 'ppt_renovation' | 'html_renovation';

interface HtmlPreviewMeta {
  count: number;
  titles: string[];
}

const SLIDE_CLASS_TOKENS = new Set([
  'slide',
  'ppt-slide',
  'slide-page',
  'slide-item',
  'slide-card',
  'slide-frame',
  'deck-slide',
  'swiper-slide',
  'remark-slide-container',
  'bespoke-slide',
]);

function filterOutermostElements(elements: Element[]): Element[] {
  const unique = Array.from(new Set(elements));
  const outer = unique.filter((el) => !unique.some((other) => other !== el && other.contains(el)));
  if (outer.length === 1) {
    const inner = unique.filter((el) => el !== outer[0] && outer[0].contains(el));
    if (inner.length >= 2) {
      return filterOutermostElements(inner);
    }
  }
  return outer;
}

function detectHtmlSlidesPreview(htmlText: string): HtmlPreviewMeta {
  try {
    const doc = new DOMParser().parseFromString(htmlText, 'text/html');
    const body = doc.body;
    if (!body) return { count: 1, titles: ['Slide 1'] };

    let candidates: Element[] = [];

    const explicit = Array.from(
      body.querySelectorAll('[data-slide], [aria-roledescription="slide"]')
    ).filter((el) => el.tagName !== 'BUTTON' && el.tagName !== 'A' && !el.hasAttribute('data-slide-to'));
    const explicitOuter = filterOutermostElements(explicit);
    if (explicitOuter.length >= 2) {
      candidates = explicitOuter;
    }

    if (candidates.length === 0) {
      const byClass = Array.from(body.querySelectorAll('section, div, article, main, li')).filter((el) =>
        Array.from(el.classList).some((cls) => SLIDE_CLASS_TOKENS.has(cls.toLowerCase()))
      );
      const classOuter = filterOutermostElements(byClass);
      if (classOuter.length >= 2) {
        candidates = classOuter;
      } else {
        const bySecondary = filterOutermostElements(
          Array.from(body.querySelectorAll('section, div, article, main, li')).filter((el) =>
            Array.from(el.classList).some((cls) => cls.toLowerCase() === 'page' || cls.toLowerCase() === 'step')
          )
        );
        if (bySecondary.length >= 2) {
          candidates = bySecondary;
        } else {
          const byId = filterOutermostElements(
            Array.from(body.querySelectorAll('div[id], section[id], article[id]')).filter((el) =>
              /^(?:slide|page|frame|screen)[-_]?\d+$/i.test(el.id.trim())
            )
          );
          if (byId.length >= 2) {
            candidates = byId;
          } else {
            const revealContainer = doc.querySelector('.reveal .slides');
            if (revealContainer) {
              const revealSlides: Element[] = [];
              Array.from(revealContainer.children).forEach((sec) => {
                if (sec.tagName !== 'SECTION') return;
                const nested = Array.from(sec.children).filter((c) => c.tagName === 'SECTION');
                if (nested.length > 0) revealSlides.push(...nested);
                else revealSlides.push(sec);
              });
              if (revealSlides.length >= 1) candidates = revealSlides;
            }
          }
          if (candidates.length === 0) {
            const directSections = Array.from(body.children).filter((el) => el.tagName === 'SECTION');
            if (directSections.length >= 2) {
              candidates = directSections;
            } else {
              const allSections = filterOutermostElements(Array.from(body.querySelectorAll('section')));
              if (allSections.length >= 2) {
                candidates = allSections;
              }
            }
          }
          if (candidates.length === 0 && classOuter.length === 1) {
            candidates = classOuter;
          } else if (candidates.length === 0 && explicitOuter.length === 1) {
            candidates = explicitOuter;
          }
        }
      }
    }

    if (candidates.length === 0) {
      const containerCandidates = [body];
      const bodyChildren = Array.from(body.children).filter(
        (el) => !['SCRIPT', 'STYLE', 'LINK', 'META', 'NOSCRIPT'].includes(el.tagName)
      );
      if (bodyChildren.length === 1 && ['DIV', 'MAIN', 'SECTION'].includes(bodyChildren[0].tagName)) {
        containerCandidates.push(bodyChildren[0]);
      }
      for (const container of containerCandidates) {
        const frameChildren = Array.from(container.children).filter((el) => {
          if (!['DIV', 'SECTION', 'ARTICLE'].includes(el.tagName)) return false;
          const hint = `${el.className || ''} ${el.getAttribute('style') || ''}`;
          return /(?:100vh|min-h-screen|h-screen|aspect-video|1280px|1920px|720px|1080px|page-break-after)/i.test(hint);
        });
        if (frameChildren.length >= 2) {
          candidates = frameChildren;
          break;
        }
      }
    }

    if (candidates.length === 0) {
      candidates = [body];
    }

    const titles = candidates.map((el, idx) => {
      const heading = el.querySelector('h1, h2, [class*="title"], [class*="heading"], h3');
      const text = heading?.textContent?.replace(/\s+/g, ' ').trim();
      return text || `Slide ${idx + 1}`;
    });

    return { count: candidates.length, titles };
  } catch {
    return { count: 1, titles: ['Slide 1'] };
  }
}

// Supported document extensions for reference files (consistent with backend file_parser_service)
const ALLOWED_DOC_EXTENSIONS = ['pdf', 'docx', 'pptx', 'doc', 'ppt', 'xlsx', 'xls', 'csv', 'txt', 'md'];

// Page-specific translations - preserve key structure
const homeI18n = {
  zh: {
    nav: {
      materialGenerate: 'Tạo tư liệu', materialCenter: 'Kho tư liệu',
      history: 'Lịch sử', settings: 'Cài đặt', help: 'Trợ giúp',
      toolsMenu: 'Công cụ',
      generateMaterialDesc: 'Tạo ảnh & minh họa AI',
      materialCenterDesc: 'Kho ảnh & tài nguyên',
      helpDesc: 'Hướng dẫn sử dụng'
    },
    settings: {
      language: { label: 'Ngôn ngữ giao diện' },
      theme: { label: 'Chế độ giao diện', light: 'Sáng', dark: 'Tối', system: 'Theo hệ thống' }
    },
    home: {
      title: 'Banana Slides',
      subtitle: 'Vibe your slides like vibe coding',
      tagline: 'Trình tạo PPT AI gốc dựa trên nano banana pro',
      features: {
        oneClick: 'Tạo PPT bằng một câu lệnh',
        naturalEdit: 'Chỉnh sửa bằng ngôn ngữ tự nhiên',
        regionEdit: 'Chỉnh sửa theo vùng chỉ định',
        export: 'Xuất một chạm ra PPTX/PDF',
      },
      tabs: {
        idea: 'Từ ý tưởng',
        outline: 'Từ dàn ý',
        description: 'Từ mô tả',
        ppt_renovation: 'Làm mới PPT',
        html_renovation: 'Từ HTML Slide',
      },
      tabDescriptions: {
        idea: 'Nhập ý tưởng của bạn, AI sẽ tạo toàn bộ bản trình bày hoàn chỉnh',
        outline: 'Đã có dàn ý? Dán trực tiếp, AI sẽ tự động phân tách thành dàn ý cấu trúc',
        description: 'Đã có mô tả đầy đủ? AI sẽ phân tích và tạo ảnh trực tiếp, bỏ qua bước dàn ý',
        ppt_renovation: 'Tải lên tệp PDF/PPTX/HTML hiện có, AI sẽ phân tích nội dung và tái tạo thành PPT mới',
        html_renovation: 'Tải lên tệp slide HTML hiện có, giữ nguyên hiển thị slide HTML và dùng AI tổng hợp ngược thành mô tả chi tiết để chỉnh sửa hoặc xuất PPTX/PDF',
      },
      placeholders: {
        idea: 'Ví dụ: Tạo một bài thuyết trình về lịch sử phát triển của AI',
        outline: 'Dán dàn ý bài thuyết trình của bạn vào đây...',
        description: 'Dán mô tả đầy đủ các trang của bạn vào đây...',
      },
      examples: {
        outline: 'Định dạng mẫu:\n\nTrang 1: Nguồn gốc của AI\n- Hội nghị Dartmouth năm 1956\n- Tầm nhìn của các nhà nghiên cứu thời kỳ đầu\n\nTrang 2: Sự phát triển của Machine Learning\n- Chuyển từ điều khiển theo quy tắc sang hướng dữ liệu\n- Giới thiệu các thuật toán kinh điển\n\nTrang 3: Triển vọng tương lai\n- Xu hướng và thách thức\n\nHỗ trợ dạng Tiêu đề + Ý chính, hoặc chỉ cần viết tiêu đề. AI sẽ tự động cấu trúc hóa dàn ý.',
        description: 'Định dạng mẫu:\n\nTrang 1: Nguồn gốc của AI\nGiới thiệu sự ra đời của khái niệm trí tuệ nhân tạo, bắt đầu từ Hội nghị Dartmouth năm 1956. Bố cục trang chữ bên trái, hình bên phải, hiển thị dòng thời gian bên trái và hình minh họa máy tính cổ điển bên phải.\n\nTrang 2: Sự phát triển của Machine Learning\nGiải thích sự chuyển dịch từ quy tắc sang dữ liệu. Nền xanh đậm, trung tâm đặt biểu đồ so sánh thuật toán, chân trang liệt kê các cột mốc quan trọng.\n\nMỗi trang có thể bao gồm nội dung, bố cục, phong cách thị giác..., phân tách các trang bằng dòng trống.',
      },
      template: {
        title: 'Chọn mẫu phong cách',
        useTextStyle: 'Mô tả phong cách bằng văn bản',
        multiMode: 'Mẫu riêng cho từng trang',
        multiModeHint: 'Mỗi trang có thể dùng mẫu khác nhau, chỉ định từng trang trong phần thiết lập mẫu sau khi tạo',
      },
      actions: {
        selectFile: 'Chọn tệp tham khảo',
        parsing: 'Đang phân tích...',
        createProject: 'Tạo dự án mới',
        startBlank: 'Hoặc bắt đầu từ dự án trống',
        startBlankHint: 'Không tạo dàn ý, tự thêm hoặc nhập trang',
      },
      renovation: {
        uploadHint: 'Nhấp hoặc kéo thả để tải lên tệp PDF / PPTX / HTML',
        formatHint: 'Hỗ trợ định dạng .pdf, .pptx, .ppt, .html, .htm (khuyến nghị dùng PDF hoặc HTML)',
        keepLayout: 'Giữ nguyên bố cục gốc',
        onlyPdfPptx: 'Chỉ hỗ trợ tệp PDF, PPTX và HTML',
        uploadFile: 'Vui lòng tải lên tệp PDF, PPTX hoặc HTML trước',
      },
      htmlRenovation: {
        uploadHint: 'Nhấp hoặc kéo thả để tải lên tệp HTML Slide (.html, .htm)',
        formatHint: 'Hỗ trợ tệp slide HTML đơn hoặc nhiều trang (.html, .htm)',
        keepLayout: 'Tổng hợp giữ nguyên bố cục HTML gốc',
        onlyHtml: 'Chỉ hỗ trợ tệp HTML (.html, .htm)',
        uploadFile: 'Vui lòng tải lên tệp HTML Slide trước',
        detectedSlides: 'Phát hiện {{count}} slide trong tệp HTML',
      },
      messages: {
        enterContent: 'Vui lòng nhập nội dung',
        filesParsing: 'Còn {{count}} tệp tham khảo đang phân tích, vui lòng chờ',
        projectCreateFailed: 'Tạo dự án thất bại',
        multiModeSwitchFailed: 'Chuyển sang mẫu riêng từng trang thất bại, vui lòng thử lại trong dự án',
        uploadingImage: 'Đang tải lên ảnh và nhận diện nội dung...',
        imageUploadSuccess: 'Tải ảnh lên thành công! Đã chèn vào vị trí con trỏ',
        imageUploadFailed: 'Tải ảnh lên thất bại',
        fileUploadSuccess: 'Tải tệp lên thành công',
        fileUploadFailed: 'Tải tệp lên thất bại',
        fileTooLarge: 'Tệp quá lớn: {{size}}MB, tối đa hỗ trợ 200MB',
        fileUploadInProgress: 'Đang tải tệp lên, vui lòng chờ quá trình hoàn tất',
        unsupportedFileType: 'Định dạng tệp không được hỗ trợ: {{type}}',
        loadTemplateFailed: 'Tải mẫu thất bại, vui lòng chọn lại hoặc tải lên mẫu khác',
        pptTip: 'Khuyến nghị chuyển PPTX sang PDF trên máy trước khi tải lên để tương thích tốt hơn và xử lý nhanh hơn',
        filesAdded: 'Đã thêm {{count}} tệp tham khảo',
        imageRemoved: 'Đã gỡ bỏ ảnh',
        serviceTestTip: 'Khuyến nghị kiểm tra dịch vụ ở trang Cài đặt trước để tránh phát sinh lỗi',
        verifying: 'Đang xác minh cấu hình API...',
        verifyFailed: 'Vui lòng cấu hình API Key chính xác trong Cài đặt và nhấp "Kiểm tra dịch vụ" để xác minh',
      },
    },
  },
  en: {
    nav: {
      materialGenerate: 'Generate Material', materialCenter: 'Material Center',
      history: 'History', settings: 'Settings', help: 'Help',
      toolsMenu: 'Tools',
      generateMaterialDesc: 'Generate AI images & art',
      materialCenterDesc: 'Saved assets & images',
      helpDesc: 'Usage guide & shortcuts'
    },
    settings: {
      language: { label: 'Interface Language' },
      theme: { label: 'Theme', light: 'Light', dark: 'Dark', system: 'System' }
    },
    home: {
      title: 'Banana Slides',
      subtitle: 'Vibe your slides like vibe coding',
      tagline: 'AI-native PPT generator powered by nano banana pro',
      features: {
        oneClick: 'One-click PPT generation',
        naturalEdit: 'Natural language editing',
        regionEdit: 'Region-specific editing',
        export: 'Export to PPTX/PDF',
      },
      tabs: {
        idea: 'From Idea',
        outline: 'From Outline',
        description: 'From Description',
        ppt_renovation: 'PPT Renovation',
        html_renovation: 'From HTML Slide',
      },
      tabDescriptions: {
        idea: 'Enter your idea, AI will generate a complete PPT for you',
        outline: 'Have an outline? Paste it directly, AI will split it into a structured outline',
        description: 'Have detailed descriptions? AI will parse and generate images directly, skipping the outline step',
        ppt_renovation: 'Upload an existing PDF/PPTX/HTML file, AI will parse its content and regenerate the renovated PPT',
        html_renovation: 'Upload an existing HTML slide file; preserve exact HTML slide rendering and reverse-synthesize detailed descriptions for editing or export',
      },
      placeholders: {
        idea: 'e.g., Generate a presentation about the history of AI',
        outline: 'Paste your PPT outline...',
        description: 'Paste your complete page descriptions...',
      },
      examples: {
        outline: 'Format example:\n\nSlide 1: The Origins of AI\n- 1956 Dartmouth Conference\n- Vision of early researchers\n\nSlide 2: The Rise of Machine Learning\n- From rule-based to data-driven\n- Classic algorithms overview\n\nSlide 3: Future Outlook\n- Trends and challenges\n\nTitles with bullet points, or titles only. AI will split it into a structured outline.',
        description: 'Format example:\n\nSlide 1: The Origins of AI\nIntroduce the birth of AI, starting from the 1956 Dartmouth Conference. Use a left-text right-image layout with a timeline on the left and a retro-style computer illustration on the right.\n\nSlide 2: The Rise of Machine Learning\nExplain the shift from rule-based to data-driven approaches. Dark blue background, algorithm comparison chart in the center, key milestones at the bottom.\n\nEach slide can include content, layout, and visual style. Separate slides with blank lines.',
      },
      template: {
        title: 'Select Style Template',
        useTextStyle: 'Use text description for style',
        multiMode: 'Per-page templates',
        multiModeHint: 'Each page can use a different template; assign them per page on the setup page after creation',
      },
      actions: {
        selectFile: 'Select reference file',
        parsing: 'Parsing...',
        createProject: 'Create New Project',
        startBlank: 'Or start from a blank project',
        startBlankHint: 'Skip outline generation — add or import pages yourself',
      },
      renovation: {
        uploadHint: 'Click or drag to upload PDF / PPTX / HTML file',
        formatHint: 'Supports .pdf, .pptx, .ppt, .html, .htm formats (PDF or HTML recommended)',
        keepLayout: 'Keep original layout',
        onlyPdfPptx: 'Only PDF, PPTX, and HTML files are supported',
        uploadFile: 'Please upload a PDF, PPTX, or HTML file first',
      },
      htmlRenovation: {
        uploadHint: 'Click or drag to upload HTML Slide file (.html, .htm)',
        formatHint: 'Supports single or multi-slide HTML files (.html, .htm)',
        keepLayout: 'Preserve original HTML layout details',
        onlyHtml: 'Only HTML files (.html, .htm) are supported',
        uploadFile: 'Please upload an HTML slide file first',
        detectedSlides: 'Detected {{count}} slide(s) in HTML file',
      },
      messages: {
        enterContent: 'Please enter content',
        filesParsing: '{{count}} reference file(s) are still parsing, please wait',
        projectCreateFailed: 'Failed to create project',
        multiModeSwitchFailed: 'Failed to switch to per-page templates; please retry inside the project',
        uploadingImage: 'Uploading and recognizing image...',
        imageUploadSuccess: 'Image uploaded! Inserted at cursor position',
        imageUploadFailed: 'Failed to upload image',
        fileUploadSuccess: 'File uploaded successfully',
        fileUploadFailed: 'Failed to upload file',
        fileTooLarge: 'File too large: {{size}}MB, maximum 200MB',
        fileUploadInProgress: 'A file upload is already in progress — please wait for it to finish',
        unsupportedFileType: 'Unsupported file type: {{type}}',
        loadTemplateFailed: 'Failed to load the template. Please select or upload it again',
        pptTip: 'We recommend converting your PPTX to PDF locally before uploading for better compatibility and faster processing',
        filesAdded: 'Added {{count}} reference file(s)',
        imageRemoved: 'Image removed',
        serviceTestTip: 'Test services in Settings first to avoid issues',
        verifying: 'Verifying API configuration...',
        verifyFailed: 'Please configure a valid API Key in Settings and click "Service Test" at the bottom to verify',
      },
    },
  },
};

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const t = useT(homeI18n);
  const { theme, isDark, setTheme } = useTheme();
  const { initializeProject, isGlobalLoading, switchTemplateMode } = useProjectStore();
  const { show, ToastContainer } = useToast();

  const [activeTab, setActiveTab] = useState<CreationType>('idea');
  const { isConfigured, openModal } = useApiKeyReminderStore();
  const [multiTemplateMode, setMultiTemplateMode] = useState(false);
  const [freeContent, setFreeContent] = useState('');
  const [reportMode, setReportMode] = useState(false);
  const [reportFields, setReportFields] = useState({ ...emptyReport });
  const [reportPrompt, setReportPrompt] = useState('');
  const [reportEdited, setReportEdited] = useState(false);
  const structured = activeTab === 'idea' && reportMode;
  const content = structured ? reportPrompt : freeContent;
  const setContent = (value: React.SetStateAction<string>) => {
    if (structured) { setReportPrompt(value); setReportEdited(true); }
    else setFreeContent(value);
  };
  const [selectedTemplate, setSelectedTemplate] = useState<File | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [selectedPresetTemplateId, setSelectedPresetTemplateId] = useState<string | null>(null);
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [isMaterialCenterOpen, setIsMaterialCenterOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [userTemplates, setUserTemplates] = useState<UserTemplate[]>([]);
  const [referenceFiles, setReferenceFiles] = useState<ReferenceFile[]>([]);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isFileSelectorOpen, setIsFileSelectorOpen] = useState(false);
  const [previewFileId, setPreviewFileId] = useState<string | null>(null);

  const [useTemplateStyle, setUseTemplateStyle] = useState(false);
  const [templateStyle, setTemplateStyle] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [isAspectRatioOpen, setIsAspectRatioOpen] = useState(false);
  const [renovationFile, setRenovationFile] = useState<File | null>(null);
  const [keepLayout, setKeepLayout] = useState(false);
  const [htmlFile, setHtmlFile] = useState<File | null>(null);
  const [keepHtmlLayout, setKeepHtmlLayout] = useState(true);
  const [htmlPreviewMeta, setHtmlPreviewMeta] = useState<Record<'ppt_renovation' | 'html_renovation', HtmlPreviewMeta | null>>({
    ppt_renovation: null,
    html_renovation: null,
  });
  const renovationFileInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click or touch
  useEffect(() => {
    if (!isThemeMenuOpen && !isMobileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target;
      if (!(target instanceof Node)) return;
      const element = target instanceof Element ? target : target.parentElement;
      if (element?.closest('[role="dialog"]')) return;

      if (isThemeMenuOpen && themeMenuRef.current && !themeMenuRef.current.contains(target)) {
        setIsThemeMenuOpen(false);
      }
      if (isMobileMenuOpen && mobileMenuRef.current && !mobileMenuRef.current.contains(target)) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isThemeMenuOpen, isMobileMenuOpen]);

  // Persist draft to sessionStorage to preserve content when navigating to settings
  useEffect(() => {
    if (content) {
      sessionStorage.setItem('home-draft-content', content);
    }
  }, [content]);

  useEffect(() => {
    sessionStorage.setItem('home-draft-tab', activeTab);
  }, [activeTab]);


  // Check if current project exists & load user templates
  useEffect(() => {
    const projectId = localStorage.getItem('currentProjectId');
    setCurrentProjectId(projectId);

    // Load user template list (for on-demand File access)
    const loadTemplates = async () => {
      try {
        const response = await listUserTemplates();
        if (response.data?.templates) {
          setUserTemplates(response.data.templates);
        }
      } catch (error) {
        console.error('Tải mẫu người dùng thất bại:', error);
      }
    };
    loadTemplates();
  }, []);

  // Auto-open help modal on first visit
  useEffect(() => {
    const hasSeenHelp = localStorage.getItem('hasSeenHelpModal');
    if (!hasSeenHelp) {
      // Open with 500ms delay to let page render first
      const timer = setTimeout(() => {
        setIsHelpModalOpen(true);
        localStorage.setItem('hasSeenHelpModal', 'true');
      }, 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'material-generate') {
      setIsMaterialModalOpen(true);
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete('action');
      setSearchParams(nextSearchParams, { replace: true });
    } else if (action === 'material-center') {
      setIsMaterialCenterOpen(true);
      const nextSearchParams = new URLSearchParams(searchParams);
      nextSearchParams.delete('action');
      setSearchParams(nextSearchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleOpenMaterialModal = () => {
    // Always generate global materials on home page, unassociated with any project
    setIsMaterialModalOpen(true);
  };

  const textareaRef = useRef<MarkdownTextareaRef>(null);
  const [isMaterialSelectorOpen, setIsMaterialSelectorOpen] = useState(false);

  // Callback to insert at cursor position in the textarea
  const insertAtCursor = useCallback((markdown: string) => {
    textareaRef.current?.insertAtCursor(markdown);
  }, []);

  // Unified hook for image pasting (batch support)
  const { handlePaste: handleImagePaste, handleFiles: handleImageFiles, isUploading: isUploadingImage } = useImagePaste({
    projectId: null,
    setContent,
    showToast: show,
    warnUnsupportedTypes: false,
    insertAtCursor,
  });

  const handleMaterialSelect = useCallback((materials: Material[]) => {
    const markdown = buildMaterialsMarkdown(materials, setContent);
    textareaRef.current?.insertAtCursor(markdown + '\n');
  }, [setContent]);

  // Detect paste events: images go to hook, documents go to separate handler
  const handlePaste = async (e: React.ClipboardEvent<HTMLElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    // Classify: images vs documents vs unsupported
    let hasImages = false;
    const docFiles: File[] = [];
    const unsupportedExts: string[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind !== 'file') continue;
      const file = item.getAsFile();
      if (!file) continue;

      if (file.type.startsWith('image/')) {
        hasImages = true;
      } else {
        const fileExt = file.name.split('.').pop()?.toLowerCase();
        if (fileExt && ALLOWED_DOC_EXTENSIONS.includes(fileExt)) {
          docFiles.push(file);
        } else {
          unsupportedExts.push(fileExt || file.type);
        }
      }
    }

    // Pass images to hook for batch upload
    if (hasImages) {
      handleImagePaste(e);
    }

    // Upload document files one by one
    if (docFiles.length > 0) {
      if (!hasImages) e.preventDefault();
      for (const file of docFiles) {
        await handleFileUpload(file);
      }
    }

    // Notify on unsupported file types
    if (unsupportedExts.length > 0 && !hasImages && docFiles.length === 0) {
      show({ message: t('home.messages.unsupportedFileType', { type: unsupportedExts.join(', ') }), type: 'info' });
    }
  };

  // Upload file
  // On Home page, files are always global since no project exists yet
  const handleFileUpload = useCallback(async (file: File) => {
    if (isUploadingFile) return;

    // Check file size (frontend pre-check)
    const maxSize = 200 * 1024 * 1024; // 200MB
    if (file.size > maxSize) {
      show({ 
        message: t('home.messages.fileTooLarge', { size: (file.size / 1024 / 1024).toFixed(1) }), 
        type: 'error' 
      });
      return;
    }

    // Check if PPT file, suggest converting to PDF
    const fileExt = file.name.split('.').pop()?.toLowerCase();
    if (fileExt === 'ppt' || fileExt === 'pptx') 
      show({ message: t('home.messages.pptTip'), type: 'info' });
    
    setIsUploadingFile(true);
    try {
      // On Home page, always upload as global file
      const response = await uploadReferenceFile(file, null);
      if (response?.data?.file) {
        const uploadedFile = response.data.file;
        setReferenceFiles(prev => [...prev, uploadedFile]);
        show({ message: t('home.messages.fileUploadSuccess'), type: 'success' });
        
        // If file is pending, trigger parsing automatically
        if (uploadedFile.parse_status === 'pending') {
          try {
            const parseResponse = await triggerFileParse(uploadedFile.id);
            // Update state with file object returned from parse API
            if (parseResponse?.data?.file) {
              const parsedFile = parseResponse.data.file;
              setReferenceFiles(prev => 
                prev.map(f => f.id === uploadedFile.id ? parsedFile : f)
              );
            } else {
              // If no file returned, set parsing manually
              setReferenceFiles(prev => 
                prev.map(f => f.id === uploadedFile.id ? { ...f, parse_status: 'parsing' as const } : f)
              );
            }
          } catch (parseError: any) {
            console.error('Kích hoạt phân tích tệp thất bại:', parseError);
            // Parse trigger failure does not affect upload success toast
          }
        }
      } else {
        show({ message: t('home.messages.fileUploadFailed'), type: 'error' });
      }
    } catch (error: any) {
      console.error('Tải tệp lên thất bại:', error);
      
      // Handle 413 Payload Too Large
      if (error?.response?.status === 413) {
        show({
          message: t('home.messages.fileTooLarge', { size: (file.size / 1024 / 1024).toFixed(1) }),
          type: 'error'
        });
      } else {
        show({
          message: `${t('home.messages.fileUploadFailed')}: ${error?.response?.data?.error?.message || error.message || ''}`.replace(/: $/, ''),
          type: 'error'
        });
      }
    } finally {
      setIsUploadingFile(false);
    }
  }, [isUploadingFile, show, t]);

  // Dragged documents: filter and upload sequentially
  const handleDocumentFiles = useCallback(async (files: File[]) => {
    // Warn if upload already in progress
    if (isUploadingFile) {
      show({ message: t('home.messages.fileUploadInProgress'), type: 'info' });
      return;
    }

    const accepted: File[] = [];
    const rejected: string[] = [];
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext && ALLOWED_DOC_EXTENSIONS.includes(ext)) {
        accepted.push(file);
      } else {
        rejected.push(ext || file.type || file.name);
      }
    }

    if (rejected.length > 0) {
      // Deduplicate extensions to prevent redundant toasts
      show({
        message: t('home.messages.unsupportedFileType', {
          type: Array.from(new Set(rejected)).join(', '),
        }),
        type: 'info',
      });
    }

    for (const file of accepted) {
      await handleFileUpload(file);
    }
  }, [isUploadingFile, handleFileUpload, show, t]);

  // Remove file reference from current project
  const handleFileRemove = (fileId: string) => {
    setReferenceFiles(prev => prev.filter(f => f.id !== fileId));
  };

  // File status change callback
  const handleFileStatusChange = (updatedFile: ReferenceFile) => {
    setReferenceFiles(prev => 
      prev.map(f => f.id === updatedFile.id ? updatedFile : f)
    );
  };

  // Click paperclip button - open file picker
  const handlePaperclipClick = () => {
    setIsFileSelectorOpen(true);
  };

  // Callback after picking file
  const handleFilesSelected = (selectedFiles: ReferenceFile[]) => {
    // Merge newly selected files into list (deduplicated)
    setReferenceFiles(prev => {
      const existingIds = new Set(prev.map(f => f.id));
      const newFiles = selectedFiles.filter(f => !existingIds.has(f.id));
      // If file exists, update its status
      const updated = prev.map(f => {
        const updatedFile = selectedFiles.find(sf => sf.id === f.id);
        return updatedFile || f;
      });
      return [...updated, ...newFiles];
    });
    show({ message: t('home.messages.filesAdded', { count: selectedFiles.length }), type: 'success' });
  };

  // Selected file IDs list for picker
  const selectedFileIds = useMemo(() => {
    return referenceFiles.map(f => f.id);
  }, [referenceFiles]);

  // File selection change
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      await handleFileUpload(files[i]);
    }

    // Reset input to allow selecting same file again
    e.target.value = '';
  };

  const tabConfig = {
    idea: {
      icon: <Sparkles size={20} />,
      label: t('home.tabs.idea'),
      placeholder: t('home.placeholders.idea'),
      description: t('home.tabDescriptions.idea'),
      example: null as string | null,
    },
    outline: {
      icon: <FileText size={20} />,
      label: t('home.tabs.outline'),
      placeholder: t('home.placeholders.outline'),
      description: t('home.tabDescriptions.outline'),
      example: t('home.examples.outline'),
    },
    description: {
      icon: <FileEdit size={20} />,
      label: t('home.tabs.description'),
      placeholder: t('home.placeholders.description'),
      description: t('home.tabDescriptions.description'),
      example: t('home.examples.description'),
    },
    ppt_renovation: {
      icon: <RefreshCw size={20} />,
      label: t('home.tabs.ppt_renovation'),
      placeholder: '',
      description: t('home.tabDescriptions.ppt_renovation'),
      example: null as string | null,
    },
    html_renovation: {
      icon: <FileCode size={20} />,
      label: t('home.tabs.html_renovation'),
      placeholder: '',
      description: t('home.tabDescriptions.html_renovation'),
      example: null as string | null,
    },
  };

  const handleRenovationFilePicked = useCallback(async (file: File, mode: 'ppt_renovation' | 'html_renovation') => {
    const lowerName = file.name.toLowerCase();
    const isHtml = lowerName.endsWith('.html') || lowerName.endsWith('.htm');
    const isPdfOrPpt = lowerName.endsWith('.pdf') || lowerName.endsWith('.pptx') || lowerName.endsWith('.ppt');

    if (mode === 'html_renovation') {
      if (!isHtml) {
        show({ message: t('home.htmlRenovation.onlyHtml'), type: 'error' });
        return;
      }
      setHtmlFile(file);
    } else {
      if (!isHtml && !isPdfOrPpt) {
        show({ message: t('home.renovation.onlyPdfPptx'), type: 'error' });
        return;
      }
      setRenovationFile(file);
      const ext = lowerName.split('.').pop();
      if (ext === 'ppt' || ext === 'pptx') {
        show({ message: t('home.messages.pptTip'), type: 'info' });
      }
    }

    if (isHtml) {
      try {
        const text = await file.text();
        const meta = detectHtmlSlidesPreview(text);
        setHtmlPreviewMeta((prev) => ({ ...prev, [mode]: meta }));
      } catch {
        setHtmlPreviewMeta((prev) => ({ ...prev, [mode]: null }));
      }
    } else {
      setHtmlPreviewMeta((prev) => ({ ...prev, [mode]: null }));
    }
  }, [show, t]);

  const handleTemplateSelect = async (templateFile: File | null, templateId?: string) => {
    // Always set file if provided
    if (templateFile) {
      setSelectedTemplate(templateFile);
    }
    
    // Handle template ID
    if (templateId) {
      // Determine user template vs preset template
      // Preset template ID is usually short string
      // User template ID is usually UUID
      if (templateId.length <= 3 && /^\d+$/.test(templateId)) {
        // Preset template
        setSelectedPresetTemplateId(templateId);
        setSelectedTemplateId(null);
      } else {
        // User template
        setSelectedTemplateId(templateId);
        setSelectedPresetTemplateId(null);
      }
    } else {
      // If no templateId, might be directly uploaded file
      // Clear all selection states
      setSelectedTemplateId(null);
      setSelectedPresetTemplateId(null);
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (isConfigured === false) {
      openModal();
      show({
        message: !i18n.language?.startsWith('en')
          ? 'Vui lòng cấu hình API Key trong Cài đặt trước khi tạo slide'
          : 'Please configure an API Key in Settings before creating slides',
        type: 'warning',
      });
      return;
    }
    if (structured && !reportFields.topic.trim()) {
      show({ message: !i18n.language?.startsWith('en') ? 'Vui lòng nhập chủ đề để tiếp tục' : 'Enter a topic to continue', type: 'error' });
      return;
    }
    // For ppt_renovation / html_renovation, validate uploaded file instead of text content
    if (activeTab === 'ppt_renovation') {
      if (!renovationFile) {
        show({ message: t('home.renovation.uploadFile'), type: 'error' });
        return;
      }
    } else if (activeTab === 'html_renovation') {
      if (!htmlFile) {
        show({ message: t('home.htmlRenovation.uploadFile'), type: 'error' });
        return;
      }
    } else if (!content.trim()) {
      show({ message: t('home.messages.enterContent'), type: 'error' });
      return;
    }

    // Check if files are still parsing
    const parsingFiles = referenceFiles.filter(f =>
      f.parse_status === 'pending' || f.parse_status === 'parsing'
    );
    if (parsingFiles.length > 0) {
      show({
        message: t('home.messages.filesParsing', { count: parsingFiles.length }),
        type: 'info'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // PPT / HTML renovation mode: separate upload + async parse flow
      const activeRenovationFile = activeTab === 'html_renovation' ? htmlFile : activeTab === 'ppt_renovation' ? renovationFile : null;
      if ((activeTab === 'ppt_renovation' || activeTab === 'html_renovation') && activeRenovationFile) {
        const styleDesc = templateStyle.trim() ? templateStyle.trim() : undefined;
        const activeKeepLayout = activeTab === 'html_renovation' ? keepHtmlLayout : keepLayout;
        const result = await createPptRenovationProject(activeRenovationFile, {
          keepLayout: activeKeepLayout,
          templateStyle: styleDesc,
        });

        const projectId = result.data?.project_id;
        const taskId = result.data?.task_id;
        if (!projectId) {
          show({ message: t('home.messages.projectCreateFailed'), type: 'error' });
          return;
        }

        // Save project ID and task ID for DetailEditor to poll
        localStorage.setItem('currentProjectId', projectId);
        if (taskId) {
          localStorage.setItem('renovationTaskId', taskId);
        }

        // Clear draft
        sessionStorage.removeItem('home-draft-content');
        sessionStorage.removeItem('home-draft-tab');

        // Navigate to detail editor (will poll for task completion with skeleton UI)
        navigate(`/project/${projectId}/detail`);
        return;
      }

      // Load template file on-demand if ID exists without File
      let templateFile = selectedTemplate;
      if (!templateFile && (selectedTemplateId || selectedPresetTemplateId)) {
        const templateId = selectedTemplateId || selectedPresetTemplateId;
        if (templateId) {
          templateFile = await getTemplateFile(templateId, userTemplates);
          if (!templateFile) {
            show({ message: t('home.messages.loadTemplateFailed'), type: 'error' });
            return;
          }
        }
      }
      
      // Pass style description whenever present
      const styleDesc = templateStyle.trim() ? templateStyle.trim() : undefined;

      // Pass reference file IDs for AI generation
      const refFileIds = referenceFiles
        .filter(f => f.parse_status === 'completed')
        .map(f => f.id);

      await initializeProject(activeTab as 'idea' | 'outline' | 'description', content, templateFile || undefined, styleDesc, refFileIds.length > 0 ? refFileIds : undefined, aspectRatio);
      
      // Route to different page based on creation type
      const projectId = localStorage.getItem('currentProjectId');
      if (!projectId) {
        show({ message: t('home.messages.projectCreateFailed'), type: 'error' });
        return;
      }

      // Multi-template: project defaults to single, switches to multi
      if (multiTemplateMode) {
        try {
          await switchTemplateMode(projectId, { mode: 'multi' });
        } catch (error) {
          console.error('Failed to switch to multi-template mode:', error);
          show({ message: t('home.messages.multiModeSwitchFailed'), type: 'error' });
        }
      }

      // Associate pending reference files
      if (referenceFiles.length > 0) {
        const unassociatedFiles = referenceFiles.filter(f => f.parse_status !== 'completed');
        if (unassociatedFiles.length > 0) {
          devLog(`Associating ${unassociatedFiles.length} remaining reference files to project ${projectId}:`, unassociatedFiles);
          try {
            await Promise.all(
              unassociatedFiles.map(async file => {
                const response = await associateFileToProject(file.id, projectId);
                return response;
              })
            );
          } catch (error) {
            console.error('Failed to associate reference files:', error);
          }
        }
      }
      
      // Associate image materials to project
      const imageRegex = /!\[([^\]]*)\]\(([^)]+)\)/g;
      const materialUrls: string[] = [];
      let match;
      while ((match = imageRegex.exec(content)) !== null) {
        materialUrls.push(match[2]); // match[2] is URL
      }
      
      if (materialUrls.length > 0) {
        devLog(`Associating ${materialUrls.length} materials to project ${projectId}:`, materialUrls);
        try {
          const response = await associateMaterialsToProject(projectId, materialUrls);
          devLog('Materials associated successfully:', response);
        } catch (error) {
          console.error('Failed to associate materials:', error);
          // Continue execution without blocking main flow
        }
      } else {
        devLog('No materials to associate');
      }
      
      navigate(`/project/${projectId}/outline`);
    } catch (error: any) {
      console.error('Tạo dự án thất bại:', error);
      const msg = error?.response?.data?.error?.message || error?.message || t('home.messages.projectCreateFailed');
      show({ message: msg, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Create blank project without AI outline
  const handleCreateBlank = async () => {
    if (isConfigured === false) {
      openModal();
      show({
        message: !i18n.language?.startsWith('en')
          ? 'Vui lòng cấu hình API Key trong Cài đặt trước khi tạo slide'
          : 'Please configure an API Key in Settings before creating slides',
        type: 'warning',
      });
      return;
    }
    setIsSubmitting(true);
    try {
      const styleDesc = templateStyle.trim() ? templateStyle.trim() : undefined;
      await initializeProject('blank', '', selectedTemplate || undefined, styleDesc, undefined, aspectRatio);

      const projectId = localStorage.getItem('currentProjectId');
      if (!projectId) {
        show({ message: t('home.messages.projectCreateFailed'), type: 'error' });
        return;
      }

      if (multiTemplateMode) {
        try {
          await switchTemplateMode(projectId, { mode: 'multi' });
        } catch (error) {
          console.error('Failed to switch to multi-template mode:', error);
          show({ message: t('home.messages.multiModeSwitchFailed'), type: 'error' });
        }
      }

      navigate(`/project/${projectId}/outline`);
    } catch (error: any) {
      console.error('Tạo dự án trống thất bại:', error);
      const msg = error?.response?.data?.error?.message || error?.message || t('home.messages.projectCreateFailed');
      show({ message: msg, type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 via-orange-50/30 to-pink-50/50 dark:from-background-primary dark:via-background-primary dark:to-background-primary relative overflow-hidden">
      {/* Background decorative elements - light mode only */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none dark:hidden">
        <div
          className="absolute -top-40 -right-40 w-80 h-80 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(255, 215, 0, 0.14) 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(251, 146, 60, 0.14) 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(250, 204, 21, 0.08) 0%, transparent 70%)' }}
        />
      </div>

      {/* Navigation bar — web only */}
      {!isDesktop && (
      <nav className="sticky top-0 z-50 h-16 bg-white/95 dark:bg-background-primary/95 backdrop-blur-sm border-b border-gray-200/70 dark:border-border-primary/80 transition-all shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-3 sm:gap-4">
          {/* Brand logo & title */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0">
            <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-banana-400/25 via-amber-400/15 to-orange-400/20 p-1.5 ring-1 ring-black/5 dark:ring-white/10 shadow-xs flex-shrink-0">
              <img
                src={logoUrl}
                alt="Banana Slides Logo"
                className="w-full h-full object-contain flex-shrink-0"
              />
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-gray-900 dark:text-white whitespace-nowrap">
                Banana<span className="bg-gradient-to-r from-banana-500 via-amber-500 to-orange-500 bg-clip-text text-transparent">Slides</span>
              </span>
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wide uppercase bg-banana-500/10 text-banana-700 dark:text-banana-400 border border-banana-500/20 whitespace-nowrap">
                AI
              </span>
            </div>
          </div>

          {/* Desktop & Tablet: Tools in Floating Glass Pill */}
          <div className="hidden md:flex items-center gap-1 bg-gray-100/70 dark:bg-background-secondary/70 p-1 rounded-xl border border-gray-200/50 dark:border-border-primary/60">
            <button
              onClick={handleOpenMaterialModal}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs lg:text-sm font-medium text-gray-700 dark:text-foreground-secondary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-white dark:hover:bg-background-hover rounded-lg transition-all duration-150 shadow-none hover:shadow-xs"
            >
              <ImagePlus size={15} className="text-banana-600 dark:text-banana-400" />
              <span>{t('nav.materialGenerate')}</span>
            </button>
            <button
              onClick={() => setIsMaterialCenterOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs lg:text-sm font-medium text-gray-700 dark:text-foreground-secondary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-white dark:hover:bg-background-hover rounded-lg transition-all duration-150 shadow-none hover:shadow-xs"
            >
              <FolderOpen size={15} className="text-blue-500 dark:text-blue-400" />
              <span>{t('nav.materialCenter')}</span>
            </button>
            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs lg:text-sm font-medium text-gray-700 dark:text-foreground-secondary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-white dark:hover:bg-background-hover rounded-lg transition-all duration-150 shadow-none hover:shadow-xs"
            >
              <History size={15} className="text-purple-500 dark:text-purple-400" />
              <span>{t('nav.history')}</span>
            </button>
            <button
              onClick={() => setIsHelpModalOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs lg:text-sm font-medium text-gray-600 dark:text-foreground-tertiary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-white dark:hover:bg-background-hover rounded-lg transition-all duration-150 shadow-none hover:shadow-xs"
            >
              <HelpCircle size={15} />
              <span>{t('nav.help')}</span>
            </button>
          </div>

          {/* Desktop & Tablet: Utilities */}
          <div className="hidden md:flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs lg:text-sm font-medium rounded-xl transition-all duration-150 ${
                isConfigured === false
                  ? 'bg-amber-100/80 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 ring-1 ring-amber-400/60 shadow-xs hover:bg-amber-200/80'
                  : 'text-gray-700 dark:text-foreground-secondary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-gray-100/80 dark:hover:bg-background-hover'
              }`}
              title={t('nav.settings')}
            >
              <span className="relative inline-flex items-center justify-center">
                <Settings size={15} />
                {isConfigured === false && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                  </span>
                )}
              </span>
              <span>{t('nav.settings')}</span>
            </button>

            <div className="h-4 w-px bg-gray-200 dark:bg-border-primary" />

            {/* Language Switcher */}
            <button
              onClick={() => i18n.changeLanguage(i18n.language?.startsWith('en') ? 'vi' : 'en')}
              className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg text-gray-600 dark:text-foreground-tertiary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-gray-100/80 dark:hover:bg-background-hover transition-all"
              title={t('settings.language.label')}
            >
              <Globe size={14} className="text-banana-500" />
              <span>{i18n.language?.startsWith('en') ? 'VI' : 'EN'}</span>
            </button>

            {/* Theme Toggle */}
            <div className="relative" ref={themeMenuRef}>
              <button
                onClick={() => setIsThemeMenuOpen(!isThemeMenuOpen)}
                className="flex items-center gap-1 p-2 rounded-lg text-gray-600 dark:text-foreground-tertiary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-gray-100/80 dark:hover:bg-background-hover transition-all"
                title={t('settings.theme.label')}
              >
                {theme === 'system' ? <Monitor size={15} /> : isDark ? <Moon size={15} /> : <Sun size={15} />}
                <ChevronDown size={12} className={`transition-transform duration-200 ${isThemeMenuOpen ? 'rotate-180' : ''}`} />
              </button>
              {isThemeMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsThemeMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1.5 z-50 bg-white dark:bg-background-secondary border border-gray-200 dark:border-border-primary rounded-xl shadow-lg dark:shadow-none py-1 min-w-[130px] animate-scale-in">
                    <button
                      onClick={() => { setTheme('light'); setIsThemeMenuOpen(false); }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-background-hover transition-colors ${theme === 'light' ? 'text-banana-600 font-semibold' : 'text-gray-700 dark:text-foreground-secondary'}`}
                    >
                      <Sun size={14} />
                      <span>{t('settings.theme.light')}</span>
                    </button>
                    <button
                      onClick={() => { setTheme('dark'); setIsThemeMenuOpen(false); }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-background-hover transition-colors ${theme === 'dark' ? 'text-banana-400 font-semibold' : 'text-gray-700 dark:text-foreground-secondary'}`}
                    >
                      <Moon size={14} />
                      <span>{t('settings.theme.dark')}</span>
                    </button>
                    <button
                      onClick={() => { setTheme('system'); setIsThemeMenuOpen(false); }}
                      className={`w-full flex items-center gap-2 px-3 py-2 text-xs hover:bg-gray-50 dark:hover:bg-background-hover transition-colors ${theme === 'system' ? 'text-banana-500 font-semibold' : 'text-gray-700 dark:text-foreground-secondary'}`}
                    >
                      <Monitor size={14} />
                      <span>{t('settings.theme.system')}</span>
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="h-4 w-px bg-gray-200 dark:bg-border-primary" />
            <UserNavMenu />
          </div>

          {/* Mobile Right Bar: Clean, uncluttered, never breaks layout */}
          <div className="flex md:hidden items-center gap-1.5 flex-shrink-0">
            <UserNavMenu />
            {/* History icon */}
            <button
              onClick={() => setIsHistoryModalOpen(true)}
              className="p-2 text-gray-600 dark:text-foreground-secondary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-gray-100 dark:hover:bg-background-hover rounded-xl transition-colors"
              title={t('nav.history')}
              aria-label={t('nav.history')}
            >
              <History size={18} />
            </button>

            {/* Settings icon */}
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className={`p-2 rounded-xl transition-colors ${
                isConfigured === false
                  ? 'bg-amber-100/80 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 ring-1 ring-amber-400/60'
                  : 'text-gray-600 dark:text-foreground-secondary hover:text-gray-900 dark:hover:text-foreground-primary hover:bg-gray-100 dark:hover:bg-background-hover'
              }`}
              title={t('nav.settings')}
              aria-label={t('nav.settings')}
            >
              <span className="relative inline-flex items-center justify-center">
                <Settings size={18} />
                {isConfigured === false && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
                  </span>
                )}
              </span>
            </button>

            {/* Mobile Menu Toggle button */}
            <div className="relative" ref={mobileMenuRef}>
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className={`p-2 rounded-xl transition-all flex items-center justify-center ${
                  isMobileMenuOpen
                    ? 'bg-banana-500 text-black shadow-sm'
                    : 'text-gray-700 dark:text-foreground-primary bg-gray-100/80 dark:bg-background-secondary hover:bg-gray-200/80 dark:hover:bg-background-hover'
                }`}
                title={t('nav.toolsMenu')}
                aria-label={t('nav.toolsMenu')}
              >
                {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>

              {/* Mobile Popover Drawer Menu */}
              {isMobileMenuOpen && (
                <div className="absolute right-0 top-full mt-2 z-50 w-72 bg-white dark:bg-background-secondary rounded-2xl shadow-xl border border-gray-100 dark:border-border-primary p-3 space-y-2.5 animate-scale-in">
                  <div className="px-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider">
                    {t('nav.toolsMenu')}
                  </div>

                  <div className="space-y-1">
                    <button
                      onClick={() => { handleOpenMaterialModal(); setIsMobileMenuOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-background-hover text-left transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-banana-500/10 text-banana-600 dark:text-banana-400 flex items-center justify-center flex-shrink-0">
                        <ImagePlus size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-gray-900 dark:text-foreground-primary">{t('nav.materialGenerate')}</div>
                        <div className="text-[11px] text-gray-500 dark:text-foreground-tertiary truncate">{t('nav.generateMaterialDesc')}</div>
                      </div>
                    </button>

                    <button
                      onClick={() => { setIsMaterialCenterOpen(true); setIsMobileMenuOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-background-hover text-left transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0">
                        <FolderOpen size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-gray-900 dark:text-foreground-primary">{t('nav.materialCenter')}</div>
                        <div className="text-[11px] text-gray-500 dark:text-foreground-tertiary truncate">{t('nav.materialCenterDesc')}</div>
                      </div>
                    </button>

                    <button
                      onClick={() => { setIsHelpModalOpen(true); setIsMobileMenuOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 dark:hover:bg-background-hover text-left transition-colors"
                    >
                      <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-background-tertiary text-gray-600 dark:text-foreground-secondary flex items-center justify-center flex-shrink-0">
                        <HelpCircle size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-gray-900 dark:text-foreground-primary">{t('nav.help')}</div>
                        <div className="text-[11px] text-gray-500 dark:text-foreground-tertiary truncate">{t('nav.helpDesc')}</div>
                      </div>
                    </button>
                  </div>

                  <div className="border-t border-gray-100 dark:border-border-secondary pt-2.5 space-y-2">
                    {/* Language */}
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-medium text-gray-600 dark:text-foreground-secondary">
                        {t('settings.language.label')}
                      </span>
                      <button
                        onClick={() => i18n.changeLanguage(i18n.language?.startsWith('en') ? 'vi' : 'en')}
                        className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-gray-100 dark:bg-background-hover text-gray-800 dark:text-foreground-primary border border-gray-200/50 dark:border-border-primary/50 transition-colors"
                      >
                        <Globe size={13} className="text-banana-500" />
                        <span>{i18n.language?.startsWith('en') ? 'English (EN)' : 'Tiếng Việt (VI)'}</span>
                      </button>
                    </div>

                    {/* Theme */}
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-medium text-gray-600 dark:text-foreground-secondary">
                        {t('settings.theme.label')}
                      </span>
                      <div className="flex items-center p-0.5 bg-gray-100 dark:bg-background-hover rounded-lg border border-gray-200/50 dark:border-border-primary/50">
                        <button
                          onClick={() => setTheme('light')}
                          className={`p-1.5 rounded-md transition-all ${theme === 'light' ? 'bg-white dark:bg-background-secondary text-banana-600 shadow-xs' : 'text-gray-500'}`}
                          title={t('settings.theme.light')}
                        >
                          <Sun size={14} />
                        </button>
                        <button
                          onClick={() => setTheme('dark')}
                          className={`p-1.5 rounded-md transition-all ${theme === 'dark' ? 'bg-white dark:bg-background-secondary text-banana-400 shadow-xs' : 'text-gray-500'}`}
                          title={t('settings.theme.dark')}
                        >
                          <Moon size={14} />
                        </button>
                        <button
                          onClick={() => setTheme('system')}
                          className={`p-1.5 rounded-md transition-all ${theme === 'system' ? 'bg-white dark:bg-background-secondary text-banana-500 shadow-xs' : 'text-gray-500'}`}
                          title={t('settings.theme.system')}
                        >
                          <Monitor size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
      )}

      {/* Mobile backdrop overlay outside nav to cover entire viewport without being trapped by nav backdrop-filter */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main content */}
      <main className="relative max-w-5xl mx-auto px-3 sm:px-4 py-6 sm:py-8 md:py-12">
        {/* Hero header */}
        <div className="text-center mb-6 sm:mb-10 md:mb-16 space-y-3 sm:space-y-4 md:space-y-6">
          <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold leading-tight">
            <span className="bg-gradient-to-r from-yellow-600 via-orange-500 to-pink-500 dark:from-banana-dark dark:via-banana dark:to-banana-light bg-clip-text text-transparent dark:italic" style={{
              backgroundSize: '200% auto',
              animation: 'gradient 3s ease infinite',
            }}>
              Banana Slides
            </span>
          </h1>

          <p className="text-base sm:text-lg md:text-xl text-gray-600 dark:text-foreground-secondary max-w-2xl mx-auto font-light px-2">
            {t('home.subtitle')}
          </p>
        </div>

        {/* Creation card */}
        <Card className="p-3.5 sm:p-6 md:p-10 bg-white/95 dark:bg-background-secondary shadow-2xl dark:shadow-none border-0 dark:border dark:border-border-primary hover:shadow-3xl dark:hover:shadow-none transition-all duration-300 rounded-xl sm:rounded-2xl">
          {/* Tabs */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap lg:flex-nowrap gap-2 sm:gap-2.5 md:gap-3 mb-4 sm:mb-6 md:mb-8">
            {(Object.keys(tabConfig) as CreationType[]).map((type) => {
              const config = tabConfig[type];
              return (
                <button
                  key={type}
                  onClick={() => setActiveTab(type)}
                  className={`flex-1 flex items-center justify-center gap-1.5 md:gap-2 px-2.5 sm:px-4 md:px-6 py-2 sm:py-2.5 md:py-3 rounded-lg dark:rounded-xl font-medium transition-all text-xs sm:text-sm md:text-base touch-manipulation ${
                    activeTab === type
                      ? 'bg-gradient-to-r from-banana-500 to-banana-600 dark:from-banana dark:to-banana text-black shadow-yellow dark:shadow-lg dark:shadow-banana/20'
                      : 'bg-white dark:bg-background-elevated border border-gray-200 dark:border-border-primary text-gray-700 dark:text-foreground-secondary hover:bg-banana-50 dark:hover:bg-background-hover active:bg-banana-100'
                  }`}
                >
                  <span className="scale-75 sm:scale-90 md:scale-100 flex-shrink-0">{config.icon}</span>
                  <span className="truncate">{config.label}</span>
                </button>
              );
            })}
          </div>

          {/* Description */}
          <div className="relative mb-3 sm:mb-4 md:mb-6">
            <p className="text-xs sm:text-sm md:text-base leading-relaxed">
              <span className="inline-flex items-center gap-1.5 sm:gap-2 text-gray-600 dark:text-foreground-tertiary">
                <Lightbulb size={16} className="text-banana-600 dark:text-banana flex-shrink-0" />
                <span className="font-semibold">
                  {tabConfig[activeTab].description}
                </span>
                {tabConfig[activeTab].example && (
                  <span className="relative group/tip inline-flex">
                    <HelpCircle size={15} className="text-gray-400 dark:text-foreground-tertiary hover:text-banana-600 dark:hover:text-banana cursor-help transition-colors" />
                    <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover/tip:block z-50 w-72 md:w-80 p-3 bg-white dark:bg-background-elevated border border-gray-200 dark:border-border-primary rounded-lg shadow-xl dark:shadow-none text-xs text-gray-700 dark:text-foreground-secondary whitespace-pre-line leading-relaxed">
                      {tabConfig[activeTab].example}
                      <span className="absolute left-1/2 -translate-x-1/2 top-full -mt-px w-2 h-2 bg-white dark:bg-background-elevated border-r border-b border-gray-200 dark:border-border-primary rotate-45" />
                    </span>
                  </span>
                )}
              </span>
            </p>
          </div>

          {/* Input area with toolbar */}
          <div className="mb-2">
            {(activeTab === 'ppt_renovation' || activeTab === 'html_renovation') ? (() => {
              const isHtmlTab = activeTab === 'html_renovation';
              const currentUploadFile = isHtmlTab ? htmlFile : renovationFile;
              const currentKeepLayout = isHtmlTab ? keepHtmlLayout : keepLayout;
              const currentHtmlMeta = htmlPreviewMeta[activeTab];
              const isHtmlSelected = Boolean(currentUploadFile && /\.(html|htm)$/i.test(currentUploadFile.name));
              return (
              /* PPT / HTML renovation: file upload */
              <div className="space-y-4">
                <div
                  className="border-2 border-dashed border-gray-300 dark:border-border-primary rounded-xl p-8 text-center cursor-pointer hover:border-banana-400 dark:hover:border-banana transition-colors duration-200"
                  onClick={() => renovationFileInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const file = e.dataTransfer.files[0];
                    if (file) {
                      void handleRenovationFilePicked(file, activeTab);
                    }
                  }}
                >
                  {currentUploadFile ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-center gap-3">
                        {isHtmlSelected ? (
                          <FileCode size={24} className="text-banana-600 dark:text-banana" />
                        ) : (
                          <FileText size={24} className="text-banana-600 dark:text-banana" />
                        )}
                        <div className="text-left">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{currentUploadFile.name}</p>
                          <p className="text-xs text-gray-500 dark:text-foreground-tertiary">
                            {currentUploadFile.size >= 1024 * 1024
                              ? `${(currentUploadFile.size / 1024 / 1024).toFixed(1)} MB`
                              : `${Math.max(1, Math.round(currentUploadFile.size / 1024))} KB`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isHtmlTab) {
                              setHtmlFile(null);
                            } else {
                              setRenovationFile(null);
                            }
                            setHtmlPreviewMeta((prev) => ({ ...prev, [activeTab]: null }));
                          }}
                          className="ml-2 text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <X size={16} />
                        </button>
                      </div>
                      {currentHtmlMeta && (
                        <div className="pt-2 border-t border-gray-200 dark:border-border-primary flex flex-col items-center gap-2">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-banana-100 dark:bg-banana/20 text-banana-800 dark:text-banana">
                            {t('home.htmlRenovation.detectedSlides', { count: currentHtmlMeta.slideCount })}
                          </span>
                          {currentHtmlMeta.titles.length > 0 && (
                            <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-xl">
                              {currentHtmlMeta.titles.slice(0, 6).map((title, idx) => (
                                <span
                                  key={`${idx}-${title}`}
                                  className="px-2 py-0.5 rounded text-xs bg-gray-100 dark:bg-background-hover text-gray-700 dark:text-foreground-secondary max-w-[180px] truncate"
                                >
                                  {idx + 1}. {title}
                                </span>
                              ))}
                              {currentHtmlMeta.titles.length > 6 && (
                                <span className="text-xs text-gray-400 dark:text-foreground-tertiary">
                                  +{currentHtmlMeta.titles.length - 6}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {isHtmlTab ? (
                        <FileCode size={32} className="mx-auto text-gray-400 dark:text-foreground-tertiary" />
                      ) : (
                        <Upload size={32} className="mx-auto text-gray-400 dark:text-foreground-tertiary" />
                      )}
                      <p className="text-sm text-gray-600 dark:text-foreground-secondary">
                        {t(isHtmlTab ? 'home.htmlRenovation.uploadHint' : 'home.renovation.uploadHint')}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-foreground-tertiary">
                        {t(isHtmlTab ? 'home.htmlRenovation.formatHint' : 'home.renovation.formatHint')}
                      </p>
                    </div>
                  )}
                </div>
                <input
                  ref={renovationFileInputRef}
                  type="file"
                  accept={isHtmlTab ? '.html,.htm' : '.pdf,.pptx,.ppt,.html,.htm'}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      void handleRenovationFilePicked(file, activeTab);
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {/* Keep layout toggle */}
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <span className="text-sm text-gray-600 dark:text-foreground-tertiary group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                      {t(isHtmlTab ? 'home.htmlRenovation.keepLayout' : 'home.renovation.keepLayout')}
                    </span>
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={currentKeepLayout}
                        onChange={(e) => {
                          if (isHtmlTab) {
                            setKeepHtmlLayout(e.target.checked);
                          } else {
                            setKeepLayout(e.target.checked);
                          }
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-background-hover peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-banana-300 dark:peer-focus:ring-banana/30 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white dark:after:bg-foreground-secondary after:border-gray-300 dark:after:border-border-hover after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-banana"></div>
                    </div>
                  </label>
                  <Button
                    size="sm"
                    onClick={handleSubmit}
                    loading={isSubmitting || isGlobalLoading}
                    disabled={!currentUploadFile}
                    className="shadow-sm dark:shadow-background-primary/30 text-xs md:text-sm px-3 md:px-4"
                  >
                    {t('common.next')}
                  </Button>
                </div>
              </div>
              );
            })() : (
            <>
            {activeTab === 'idea' && <div className="flex flex-wrap gap-2 mb-3 sm:mb-4">
              {[false, true].map(report => <button type="button" key={String(report)} aria-pressed={reportMode === report}
                disabled={isSubmitting || isGlobalLoading} onClick={() => setReportMode(report)}
                className={`px-3 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm active:scale-95 transition-all ${reportMode === report ? 'bg-banana-100 text-gray-900 font-medium shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:text-foreground-secondary'}`}>
                {report ? (!i18n.language?.startsWith('en') ? 'Báo cáo định kỳ' : 'Report builder') : (!i18n.language?.startsWith('en') ? 'Nhập tự do' : 'Free input')}
              </button>)}
            </div>}
            {structured && <ReportForm fields={reportFields} zh={!i18n.language?.startsWith('en')} disabled={isSubmitting || isGlobalLoading}
              onChange={fields => { setReportFields(fields); if (!reportEdited) setReportPrompt(buildReportPrompt(fields, !i18n.language?.startsWith('en'))); }}
              onRebuild={() => { setReportEdited(false); setReportPrompt(buildReportPrompt(reportFields, !i18n.language?.startsWith('en'))); }} />}
            <MarkdownTextarea
              ref={textareaRef}
              placeholder={tabConfig[activeTab].placeholder}
              value={content}
              onChange={setContent}
              onPaste={handlePaste}
              onFiles={handleImageFiles}
              onDocumentFiles={handleDocumentFiles}
              onSelectFromLibrary={() => setIsMaterialSelectorOpen(true)}
              rows={activeTab === 'idea' ? 4 : 8}
              className="text-sm md:text-base border-2 border-gray-200 dark:border-border-primary dark:bg-background-tertiary dark:text-white focus-within:border-banana-400 dark:focus-within:border-banana transition-colors duration-200"
              toolbarLeft={
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePaperclipClick}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:text-foreground-tertiary dark:hover:text-foreground-secondary dark:hover:bg-background-hover rounded transition-colors active:scale-95 touch-manipulation"
                    title={t('home.actions.selectFile')}
                  >
                    <Paperclip size={18} />
                  </button>
                  {/* Aspect ratio selector */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsAspectRatioOpen(!isAspectRatioOpen)}
                      className="flex items-center gap-1 px-2 py-1 text-xs font-medium text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:text-foreground-tertiary dark:hover:text-foreground-secondary dark:hover:bg-background-hover rounded transition-colors"
                      title={!i18n.language?.startsWith('en') ? 'Tỷ lệ khung hình' : 'Aspect Ratio'}
                    >
                      <span>{aspectRatio}</span>
                      <ChevronDown size={12} className={`transition-transform ${isAspectRatioOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isAspectRatioOpen && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setIsAspectRatioOpen(false)} />
                        <div className="absolute left-0 bottom-full mb-1 z-50 bg-white dark:bg-background-elevated border border-gray-200 dark:border-border-primary rounded-lg shadow-lg dark:shadow-none py-1 min-w-[80px]">
                          {ASPECT_RATIO_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              onClick={() => { setAspectRatio(opt.value); setIsAspectRatioOpen(false); }}
                              className={`w-full text-left px-3 py-1.5 text-xs hover:bg-gray-100 dark:hover:bg-background-hover transition-colors ${aspectRatio === opt.value ? 'text-banana font-semibold' : 'text-gray-700 dark:text-foreground-secondary'}`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              }
              toolbarRight={
                <Button
                  size="sm"
                  onClick={handleSubmit}
                  loading={isSubmitting || isGlobalLoading}
                  disabled={
                    !content.trim() || (structured && !reportFields.topic.trim()) ||
                    isUploadingImage ||
                    referenceFiles.some(f => f.parse_status === 'pending' || f.parse_status === 'parsing')
                  }
                  className="shadow-sm dark:shadow-background-primary/30 text-xs md:text-sm px-3 md:px-4"
                >
                  {referenceFiles.some(f => f.parse_status === 'pending' || f.parse_status === 'parsing')
                    ? t('home.actions.parsing')
                    : t('common.next')}
                </Button>
              }
            />
            </>
            )}
          </div>

          {/* Blank project entry: skip AI outline, go to outline editor */}
          <div className="flex justify-center mb-4">
            <button
              type="button"
              onClick={handleCreateBlank}
              disabled={isSubmitting || isGlobalLoading}
              title={t('home.actions.startBlankHint')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs md:text-sm text-gray-500 dark:text-foreground-tertiary hover:text-banana-600 dark:hover:text-banana hover:bg-banana-50 dark:hover:bg-background-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
            >
              <FilePlus size={14} className="flex-shrink-0" />
              <span>{t('home.actions.startBlank')}</span>
              <ArrowRight size={14} className="flex-shrink-0" />
            </button>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,.txt,.md"
            onChange={handleFileSelect}
            className="hidden"
          />

          <ReferenceFileList
            files={referenceFiles}
            onFileClick={setPreviewFileId}
            onFileDelete={handleFileRemove}
            onFileStatusChange={handleFileStatusChange}
            deleteMode="remove"
            className="mb-4"
            showToast={show}
          />

          {/* Template selector */}
          <div className="mb-6 md:mb-8 pt-4 border-t border-gray-100 dark:border-border-primary">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 md:mb-4">
              <div className="flex items-center gap-2">
                <Palette size={18} className="text-orange-600 dark:text-banana flex-shrink-0" />
                <h3 className="text-sm sm:text-base md:text-lg font-semibold text-gray-900 dark:text-white">
                  {t('home.template.title')}
                </h3>
              </div>
              {/* Text-only style mode toggle */}
              <label className="flex items-center gap-2 cursor-pointer group">
                <span className="text-xs sm:text-sm text-gray-600 dark:text-foreground-tertiary group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                  {t('home.template.useTextStyle')}
                </span>
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={useTemplateStyle}
                    onChange={(e) => {
                      setUseTemplateStyle(e.target.checked);
                      // Clear template selection when switching to text-only mode
                      if (e.target.checked) {
                        setSelectedTemplate(null);
                        setSelectedTemplateId(null);
                        setSelectedPresetTemplateId(null);
                      }
                      // Retain entered style description
                    }}
                    className="sr-only peer"
                  />
                  <div className="w-10 sm:w-11 h-5 sm:h-6 bg-gray-200 dark:bg-background-hover peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-banana-300 dark:peer-focus:ring-banana/30 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white dark:after:bg-foreground-secondary after:border-gray-300 dark:after:border-border-hover after:border after:rounded-full after:h-4 sm:after:h-5 after:w-4 sm:after:w-5 after:transition-all peer-checked:bg-banana"></div>
                </div>
              </label>
            </div>
            
            {/* Per-page template toggle */}
            <label className="flex items-start sm:items-center gap-2 cursor-pointer group mb-3" title={t('home.template.multiModeHint')}>
              <input
                type="checkbox"
                checked={multiTemplateMode}
                onChange={(e) => setMultiTemplateMode(e.target.checked)}
                className="mt-0.5 sm:mt-0 h-4 w-4 rounded border-gray-300 text-banana-500 focus:ring-banana-400"
              />
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-xs sm:text-sm text-gray-600 dark:text-foreground-tertiary group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                  {t('home.template.multiMode')}
                </span>
                <span className="text-[11px] sm:text-xs text-gray-400 dark:text-foreground-tertiary">{t('home.template.multiModeHint')}</span>
              </div>
            </label>

            {/* Display content based on mode */}
            {useTemplateStyle ? (
              <TextStyleSelector
                value={templateStyle}
                onChange={setTemplateStyle}
                onToast={show}
                sourceContent={content}
              />
            ) : (
              <TemplateSelector
                onSelect={handleTemplateSelect}
                selectedTemplateId={selectedTemplateId}
                selectedPresetTemplateId={selectedPresetTemplateId}
                showUpload={true} // Templates uploaded on home page saved to user template library
                projectId={currentProjectId}
              />
            )}
          </div>

        </Card>
      </main>
      <ToastContainer />
      {/* Material generator modal - global material */}
      <MaterialGeneratorModal
        projectId={null}
        isOpen={isMaterialModalOpen}
        onClose={() => setIsMaterialModalOpen(false)}
      />
      {/* Material center modal */}
      <MaterialCenterModal
        isOpen={isMaterialCenterOpen}
        onClose={() => setIsMaterialCenterOpen(false)}
      />
      {/* Insert from material library to textarea */}
      <MaterialSelector
        isOpen={isMaterialSelectorOpen}
        onClose={() => setIsMaterialSelectorOpen(false)}
        onSelect={handleMaterialSelect}
        multiple
      />
      {/* Reference file selector */}
      {/* On Home page, query global files */}
      <ReferenceFileSelector
        projectId={null}
        isOpen={isFileSelectorOpen}
        onClose={() => setIsFileSelectorOpen(false)}
        onSelect={handleFilesSelected}
        multiple={true}
        initialSelectedIds={selectedFileIds}
      />
      
      <FilePreviewModal fileId={previewFileId} onClose={() => setPreviewFileId(null)} />
      {/* Help modal */}
      <HelpModal
        isOpen={isHelpModalOpen}
        onClose={() => setIsHelpModalOpen(false)}
      />
      {/* Settings modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />
      {/* History modal */}
      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
      />
      {/* Footer */}
      <Footer />
    </div>
  );
};
