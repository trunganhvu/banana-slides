---
title: "banana-slides-cli (Gói npm, CLI & AI Chat Skills)"
description: "Cài đặt banana-slides-cli từ npm để tạo slide HTML5 và PowerPoint (.pptx) gốc chỉnh sửa 100% giàu hiệu ứng hoạt ảnh, đổi cảnh, parallax với trọn bộ tri thức UI/UX Pro Max cho CLI, TypeScript SDK, ChatGPT, Gemini, Claude và Manus."
head:
  - - link
    - rel: alternate
      hreflang: vi
      href: https://docs.bananaslides.app/vi/npm-cli
  - - link
    - rel: alternate
      hreflang: en
      href: https://docs.bananaslides.app/npm-cli
  - - link
    - rel: alternate
      hreflang: x-default
      href: https://docs.bananaslides.app/npm-cli
  - - script
    - type: application/ld+json
    - '{"@context":"https://schema.org","@type":"SoftwareApplication","name":"banana-slides-cli","inLanguage":"vi","applicationCategory":"DeveloperApplication","operatingSystem":"Windows, macOS, Linux","softwareVersion":"1.0.0","license":"https://opensource.org/licenses/MIT","url":"https://docs.bananaslides.app/vi/npm-cli","codeRepository":"https://github.com/trunganhvu/banana-slides","description":"Bộ công cụ CLI, thư viện TypeScript SDK và AI Chat Skill tạo slide HTML5 và PowerPoint (.pptx) gốc giàu hiệu ứng hoạt ảnh, chuyển cảnh và parallax với trọn bộ tri thức UI/UX Pro Max.","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}'
---

# `banana-slides-cli` — Bộ công cụ CLI, Thư viện npm & AI Chat Skill

`banana-slides-cli` là gói **npm mã nguồn mở (giấy phép MIT)** độc lập (`banana-slides-cli` / `slide-cli`), tích hợp trọn bộ tri thức thiết kế **UI/UX Pro Max**, **21+ phong cách hoạt ảnh, đổi cảnh & parallax** (cộng khả năng tổng hợp hiệu ứng từ prompt tự do), cùng bộ kết xuất **HTML5** và **PowerPoint (`.pptx`) chỉnh sửa gốc 100%** — **hoàn toàn không gọi LLM hay cần chạy backend server bên trong**.

> Nếu bạn cần CLI giao tiếp REST API với máy chủ Banana Slides Backend, xem thêm [Công cụ dòng lệnh Backend (`banana-cli`)](/vi/cli).

## Tính năng cốt lõi

- **Thuần thư viện + CLI + Skill (0 gọi LLM bên trong):** Các nền tảng AI (ChatGPT, Gemini, Claude, Manus, Cursor, Windsurf) hoặc mã nguồn của bạn gọi trực tiếp `banana-slides-cli` để tra cứu tri thức thiết kế và xuất file HTML5 / PPTX chuẩn xác, nhất quán.
- **Trọn bộ tri thức UI/UX Pro Max:** Đóng gói đầy đủ **52 bộ dữ liệu CSV** (13 bộ cốt lõi UI/UX, 8 bộ chiến lược/bố cục/biểu đồ/copywriting cho slide, 8 bộ nhận diện thương hiệu CIP/logo/icon, và 23 stack công nghệ) cùng **5 cẩm nang slide Markdown**, hỗ trợ tìm kiếm BM25 ngoại tuyến bằng cả **Tiếng Việt** và **Tiếng Anh**.
- **21+ phong cách hoạt ảnh, chuyển cảnh & Parallax (+ Prompt tùy biến):** Bao gồm 3 preset chuyên biệt cho *Hội đồng Quản trị (`corporate-board`)*, *MBA & Tư vấn (`mba-case`)*, *Hội thảo Keynote (`keynote-seminar`)* cùng *Lịch sử*, *Hoạt hình*, *Công nghệ*, *Học thuật*, *Khoa học*, *Phim ảnh*, *Lego*, *Tối giản*, *Cyberpunk*, *Thiên nhiên*, *Tạp chí*, *Origami*, *Retro 8-Bit*, *Sang trọng*, *Bản vẽ CAD*, *Truyện tranh*, *Màu nước*, *Neo-Brutalist Swiss* — hoặc tự mô tả phong cách riêng ngay trong prompt.
- **Slide HTML5 độc lập một tệp duy nhất:** Không phụ thuộc CDN bên ngoài, 16 hiệu ứng chuyển cảnh 3D CSS, 13 hoạt ảnh xuất hiện theo nhịp stagger, parallax 4 tầng theo chuột (tắt/bật riêng từng slide), biểu đồ SVG hỗ trợ cả giá trị âm & thập phân, điều khiển bàn phím/cảm ứng, ghi chú thuyết trình (`N`), lưới tổng quan (`O`), hỗ trợ `@media print` xuất PDF nhiều trang và `prefers-reduced-motion`.
- **PowerPoint (`.pptx`) gốc chỉnh sửa 100%:** Hộp văn bản, khối hình, bảng, biểu đồ PowerPoint gốc (tự cân tương phản chữ legend/nhãn trên nền sáng & tối), ghi chú thuyết trình, trích dẫn `source`, lớp parallax Morph (`!!layer`), chế độ `pptxTrigger: "auto" | "click"` bấm từng ý khi Q&A, chuyển cảnh OOXML chuẩn ECMA-376 (`p159:morph`, `p15:curtains`, `p15:pageCurlDouble`, `p14:prism`, `p14:flip` kèm `<mc:Fallback>` an toàn) và hoạt ảnh xuất hiện theo nhịp stagger.
- **Xuất Skill cho mọi AI Chat phổ biến:** Một lệnh duy nhất tạo trọn bộ hướng dẫn, catalog và gói `.skill`/`.zip` tối ưu riêng cho **ChatGPT**, **Google Gemini**, **Claude**, **Manus** và **Universal Agents**.

---

## Cài đặt

Yêu cầu **Node.js 18+**.

```bash
# Chạy ngay lập tức bằng npx (không cần cài toàn cục)
npx banana-slides-cli --help

# Cài đặt toàn cục (hỗ trợ cả hai lệnh `banana-slides-cli` và `slide-cli`)
npm install -g banana-slides-cli
slide-cli --help

# Hoặc cài làm thư viện trong dự án Node.js / TypeScript
npm install banana-slides-cli
```

---

## Khởi động nhanh trong 60 giây

```bash
# 1. Tổng hợp Design System từ UI/UX Pro Max theo chủ đề
banana-slides-cli design-system "Khởi nghiệp công nghệ tài chính AI" --slides 10 --motion tech --json

# 2. Khởi tạo tệp DeckSpec JSON mẫu (hỗ trợ --lang vi | en)
banana-slides-cli init deck.json --preset lego --topic "Kiến trúc lắp ghép sản phẩm 2026" --lang vi

# 3. Kiểm định cấu trúc JSON và quy chuẩn UX trình chiếu
banana-slides-cli validate deck.json

# 4. Xuất đồng thời Slide HTML5 tương tác + PPTX gốc có hoạt ảnh & Morph Parallax
banana-slides-cli build deck.json --format both --out ./slides-output

# 5. Đổi sang bất kỳ phong cách hoạt ảnh nào hoặc mô tả bằng prompt tự nhiên
banana-slides-cli build deck.json --format both --out ./phim-anh \
  --motion "phong cách điện ảnh chuyển cảnh màn rạp chậm có chiều sâu parallax mạnh"
```

---

## Tra cứu tri thức UI/UX Pro Max ngoại tuyến

Tìm kiếm nhanh trên toàn bộ **52 bộ dữ liệu CSV** bằng thuật toán BM25:

```bash
# Tìm bố cục slide phù hợp
banana-slides-cli search "metrics dashboard comparison" --domain slide-layout --limit 5

# Tìm chiến lược kể chuyện pitch deck
banana-slides-cli search "khởi nghiệp gọi vốn" --domain slide-strategy --limit 3

# Tìm bảng màu, kiểu chữ, phong cách UI, biểu đồ
banana-slides-cli search "tài chính ngân hàng nền tối" --domain color
banana-slides-cli search "lịch sử cổ điển serif" --domain typography
banana-slides-cli search "biểu đồ xu hướng tăng trưởng" --domain slide-chart

# Tra cứu 23 tech stacks (react, nextjs, vue, html-tailwind, threejs...)
banana-slides-cli search "responsive grid layout" --stack html-tailwind

# Xem danh sách 52 bộ dữ liệu và đọc 5 cẩm nang slide đi kèm
banana-slides-cli datasets
banana-slides-cli guide layout-patterns
```

---

## 21+ Phong cách Hoạt ảnh, Đổi cảnh & Parallax

Xem danh sách hoặc kiểm tra chi tiết từng preset từ terminal:

```bash
banana-slides-cli motions list
banana-slides-cli motions inspect "lịch sử"
banana-slides-cli motions inspect "hoạt hình"
```

| Mã Preset | Tên phong cách | Đổi cảnh HTML / PPTX | Hoạt ảnh khối | Kiểu Parallax |
|---|---|---|---|---|
| `historical` | Lịch sử & Tư liệu cổ điển | `page-curl` / `pageCurlDouble` | `velvet-rise` | `archival-pan` |
| `cartoon` | Hoạt hình & Cel Animation | `zoom` / `zoom` | `bounce-pop` | `side-scroller` |
| `tech` | Công nghệ & Tương lai số | `morph` / `morph` | `type-scan` | `deep-3d` |
| `academic` | Học thuật & Giảng dạy | `fade` / `fade` | `fade-up` | `subtle` |
| `science` | Khoa học & Phòng thí nghiệm | `morph` / `morph` | `orbital-float` | `orbital` |
| `cinema` | Phim ảnh & Điện ảnh | `curtain` / `curtain` | `velvet-rise` | `cinematic` |
| `lego` | Lego & Lắp ghép khối | `cube-3d` / `cube` | `brick-snap` | `stepped-blocks` |
| `minimalist` | Tối giản & Tinh gọn | `fade` / `morph` | `slide-glide` | `subtle` |
| `cyberpunk` | Cyberpunk & Neon Glitch | `glitch` / `split` | `kinetic-reveal` | `deep-3d` |
| `botanical` | Thiên nhiên & Sinh thái | `ink-dissolve` / `dissolve` | `fade-scale` | `botanical-sway` |
| `editorial` | Tạp chí & Biên tập nghệ thuật | `wipe` / `wipe` | `kinetic-reveal` | `cinematic` |
| `origami` | Origami & Gấp giấy 3D | `origami-fold` / `flip` | `fade-scale` | `deep-3d` |
| `retro-arcade` | Retro Pixel & Game 8-Bit | `pixel-wipe` / `push` | `pixel-step` | `side-scroller` |
| `luxury-gold` | Sang trọng & Cao cấp | `iris` / `circle` | `velvet-rise` | `cinematic` |
| `blueprint` | Kỹ thuật & Bản vẽ CAD | `push` / `push` | `draft-draw` | `blueprint-grid` |
| `comic-book` | Truyện tranh & Action Panel | `slash-panel` / `wipe` | `impact-slam` | `deep-3d` |
| `watercolor` | Màu nước & Hội họa | `ink-dissolve` / `dissolve` | `fade-scale` | `botanical-sway` |
| `brutalist-swiss` | Tân thô mộc & Lưới Thụy Sĩ | `hard-cut` / `cut` | `impact-slam` | `stepped-blocks` |
| `corporate-board` | Hội đồng Quản trị & Doanh nghiệp lớn | `fade` / `fade` | `fade-up` | `none` (trang trọng) |
| `mba-case` | MBA & Tư vấn Chiến lược | `wipe` / `wipe` | `slide-glide` | `none` (sắc nét) |
| `keynote-seminar` | Hội thảo & Diễn thuyết Chuyên gia | `morph` / `morph` | `fade-up` | `subtle` |

### Tự yêu cầu phong cách hoạt ảnh qua Prompt

Người dùng hoặc AI có thể mô tả bất kỳ phong cách hoạt ảnh, chuyển cảnh và chiều sâu parallax nào bằng Tiếng Việt hoặc Tiếng Anh:

```bash
banana-slides-cli motions resolve "phong cách vũ trụ retro bay chậm có chiều sâu parallax mạnh và chuyển cảnh xoay 3D" --json
banana-slides-cli motions resolve "tối giản nhanh dứt khoát không parallax" --json
```

Ngoài ra, bạn có thể gán thuộc tính `"motion"` riêng cho **từng trang slide** trong tệp `deck.json` (hỗ trợ cả `"parallaxEnabled": false`, `"pptxTrigger": "click"` để bấm từng ý khi Q&A/bảo vệ case MBA), thêm `"source"` để hiển thị nguồn trích dẫn ở chân trang, và xuất PDF nhiều trang trực tiếp từ bản HTML5 qua lệnh in trình duyệt.

### Slide kể chuyện điện ảnh (`layout: "story"` + `visual-briefs`)

Để dựng các cảnh kể chuyện giống phim ảnh mà vẫn giữ CLI thuần deterministic không cần API key, hãy dùng `layout: "story"` cùng `slide.image` (`placement`, `kenBurns`: `sail-out | sail-return | zoom-in | zoom-out | pan-left | pan-right`, `letterbox: true`), sau đó trích xuất prompt khóa chặt bảng màu & phong cách cho công cụ tạo ảnh của AI Agent:

```bash
banana-slides-cli visual-briefs deck.json --json
```

Ảnh cục bộ khai báo trong `slide.image.src` được kiểm tra bởi `validate` và tự động nhúng dạng base64 tự chứa vào HTML5 (hoặc media nhúng vào `.pptx`) khi chạy `build`.

---

## Cài đặt cho các AI Chat (ChatGPT, Gemini, Claude, Manus)

Xuất toàn bộ bộ skill đóng gói sẵn cho từng nền tảng:

```bash
banana-slides-cli export-skill --platform all --out ./ai-skills --zip
```

| Nền tảng AI | Tệp xuất ra | Cách cài đặt & sử dụng |
|---|---|---|
| **ChatGPT** (Custom GPT / Projects) | `CHATGPT_INSTRUCTIONS.md`, `design-and-motion-catalog.json`, `banana_pptx_helper.py`, `.zip` | Dán `CHATGPT_INSTRUCTIONS.md` vào phần hướng dẫn Custom GPT/Project, tải lên `design-and-motion-catalog.json` + `banana_pptx_helper.py` vào Knowledge và bật **Code Interpreter**. ChatGPT sẽ tự xuất tệp `.pptx` có hiệu ứng chuyển cảnh & Morph Parallax ngoại tuyến bằng `python-pptx`. |
| **Google Gemini** (Gems / Canvas) | `GEMINI_GEM_INSTRUCTIONS.md`, `design-and-motion-catalog.json` | Tạo một **Gem** mới, dán `GEMINI_GEM_INSTRUCTIONS.md` và đính kèm `design-and-motion-catalog.json`. Yêu cầu Gemini tạo slide và xem trực tiếp bằng **Gemini Canvas** (HTML5 một tệp duy nhất, mượt cả parallax và điều khiển bàn phím). |
| **Claude** (Claude Code & Claude.ai) | `SKILL.md`, `CLAUDE_ARTIFACTS_GUIDE.md`, `design-and-motion-catalog.json`, `banana-slides-cli-claude.skill` | Tải `banana-slides-cli-claude.skill` vào mục Skills của Claude hoặc chép vào `.claude/skills/banana-slides-cli/`. Claude Code chạy `npx banana-slides-cli build` trực tiếp; Claude.ai hiển thị slide tương tác qua Artifacts. |
| **Manus** (Linux VM Agent) | `SKILL.md`, `design-and-motion-catalog.json`, `banana-slides-cli-manus.skill` | Tải lên `banana-slides-cli-manus.skill`. Manus sử dụng máy ảo Linux chạy trực tiếp `npx banana-slides-cli build --format both` để giao nộp đồng thời HTML5 và PPTX. |
| **Universal** (Cursor, Windsurf, Codex, OpenCode) | `SKILL.md`, `design-and-motion-catalog.json` | Chép vào `.agents/skills/banana-slides-cli/` hoặc `.cursor/rules/`. |

---

## Sử dụng như thư viện TypeScript / Node.js SDK

```ts
import fs from 'node:fs';
import {
  searchKnowledge,
  synthesizeDesignSystem,
  resolveMotion,
  createStarterDeck,
  validateDeckSpec,
  renderHtmlDeck,
  renderPptxDeck,
  exportPlatformSkill,
} from 'banana-slides-cli';

// 1. Tra cứu tri thức UI/UX Pro Max
const charts = searchKnowledge('so sánh doanh thu theo quý', {
  domain: 'slide-chart',
  limit: 3,
});

// 2. Tổng hợp Design System & gợi ý chuyển động
const ds = synthesizeDesignSystem('Báo cáo năng lượng xanh 2026', {
  slides: 10,
  motion: 'botanical',
});

// 3. Khởi tạo & xuất HTML5 + PPTX gốc
const deck = createStarterDeck({
  topic: 'Năng lượng xanh 2026',
  preset: ds.motionRecommendation.presetId,
  language: 'vi',
});

const report = validateDeckSpec(deck);
if (!report.valid) throw new Error(report.errors.join('\n'));

fs.writeFileSync('nang-luong-xanh.html', renderHtmlDeck(deck), 'utf-8');
fs.writeFileSync('nang-luong-xanh.pptx', await renderPptxDeck(deck));

// 4. Xuất skill cho AI Chat qua code
await exportPlatformSkill({
  platform: 'chatgpt',
  outputDir: './skills-out',
  createZip: true,
});
```

---

## 12 Bố cục Slide được hỗ trợ đồng bộ HTML5 & PPTX

`hero` · `section` · `bullets` · `two-column` · `metrics` · `cards` · `timeline` · `comparison` · `quote` · `chart` (`bar`, `line`, `pie`, `donut`) · `table` · `cta`

---

## Giấy phép & Ghi công

`banana-slides-cli` được phát hành theo **giấy phép MIT**. Dự án tích hợp có ghi công bộ dữ liệu thiết kế và tài liệu slide từ [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (giấy phép MIT).
