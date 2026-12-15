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
    - '{"@context":"https://schema.org","@type":"SoftwareApplication","name":"banana-slides-cli","inLanguage":"vi","applicationCategory":"DeveloperApplication","operatingSystem":"Windows, macOS, Linux","softwareVersion":"1.3.0","license":"https://opensource.org/licenses/MIT","url":"https://docs.bananaslides.app/vi/npm-cli","codeRepository":"https://github.com/trunganhvu/banana-slides","description":"Bộ công cụ CLI, thư viện TypeScript SDK và AI Chat Skill tạo slide HTML5 và PowerPoint (.pptx) gốc giàu hiệu ứng hoạt ảnh, chuyển cảnh và parallax với trọn bộ tri thức UI/UX Pro Max.","offers":{"@type":"Offer","price":"0","priceCurrency":"USD"}}'
---

# `banana-slides-cli` — Bộ công cụ CLI, Thư viện npm & AI Chat Skill

`banana-slides-cli` là gói **npm mã nguồn mở (giấy phép MIT)** độc lập (`banana-slides-cli` / `slide-cli`), tích hợp trọn bộ tri thức thiết kế **UI/UX Pro Max**, hệ thống minh họa kỹ thuật **Visualize v4 Studio** (đóng gói ngoại tuyến 100% chống phụ thuộc ngoài), **23+ phong cách hoạt ảnh, đổi cảnh & parallax** (cộng khả năng tổng hợp hiệu ứng từ prompt tự do), cùng bộ kết xuất **HTML5** và **PowerPoint (`.pptx`) chỉnh sửa gốc 100%** — **hoàn toàn không gọi LLM, không CDN, không cần chạy backend server**.

> Nếu bạn cần CLI giao tiếp REST API với máy chủ Banana Slides Backend, xem thêm [Công cụ dòng lệnh Backend (`banana-cli`)](/vi/cli).

## Tính năng cốt lõi

- **Thuần thư viện + CLI + Skill (0 gọi LLM bên trong):** Các nền tảng AI (ChatGPT, Gemini, Claude, Manus, Cursor, Windsurf) hoặc mã nguồn của bạn gọi trực tiếp `banana-slides-cli` để tra cứu tri thức thiết kế và xuất file HTML5 / PPTX chuẩn xác, nhất quán.
- **Trọn bộ tri thức thiết kế & minh họa ngoại tuyến:** Đóng gói đầy đủ **57 bộ dữ liệu CSV** (52 bộ UI/UX Pro Max + 5 bộ **Visualize v4 Studio**: Studio Color Lock, 6 Spreads không chồng lấn, Vật liệu PBR/Rig, Quy tắc chế tác, Nguyên mẫu khối) cùng **6 cẩm nang slide Markdown** (bao gồm `visual-illustration`), tìm kiếm BM25 ngoại tuyến bằng cả **Tiếng Việt** và **Tiếng Anh**.
- **23+ phong cách hoạt ảnh, chuyển cảnh & Parallax (+ Prompt tùy biến):** Đạt chuẩn tương phản WCAG AA trên toàn bộ 23 preset & nút tương tác (`pickOnColor`), mặc định 100% **font hệ thống không cần cài đặt** hỗ trợ sắc nét dấu Tiếng Việt (`Segoe UI`, `Georgia`, `Cambria`, `Consolas`, `Trebuchet MS`), tinh chỉnh tốc độ `cinema`/`watercolor` và bổ sung `whip-pan`, `depth-dolly`.
- **Sơ đồ minh họa kỹ thuật tương tác tích hợp sẵn (`layout: "diagram"`):**
  - **Định tuyến 2-Engine song ngữ Anh/Việt (`route-visual`):** Tự động phân loại chủ đề vật lý sang **Engine A (3D CAD)** và chủ đề khái niệm/phần mềm sang **Engine C (2D Tactile)**, xử lý chuẩn các từ đồng âm (*ổ khóa bi* vs *khóa đồng bộ*, *máy biến áp* vs *kiến trúc Transformer*, *bộ vi sai* vs *phương trình vi phân*) cùng các cụm cơ khí/điện lực tiếng Việt.
  - **Engine C 2D Tactile (`mode: "tactile"`):** 5 khối chuẩn Braun/Rams (`strip`, `track`, `stageNode`, `flowPipe`, `arcLink`) kèm bộ định tuyến đường gấp khúc A* tránh vật cản và đường cong Bezier, lớp nhãn nổi trên cùng.
  - **Kiến trúc Isometric 2.5D (`mode: "isometric"`):** Xuất SVG chuẩn OKLab `#RRGGBB` nung sẵn bằng TypeScript thuần (không phụ thuộc `color-mix(in oklab)`) gồm `tiers`, `hubs`, `blades`, `wafers`, `valves`, `vaults`, `conduits` và khung theo dõi Gantt/Budget.
  - **Mô hình 3D WebGL CAD ngoại tuyến (`mode: "3d"`):** Chiếu sáng studio KeyShot đất sét mờ, xoay/thu phóng 3D mượt mà, nút **Cắt bổ (Cutaway)** & **Tách lớp (Explode)**, chuyển bước **Dim & Illuminate** (hỗ trợ **Spatial Camera `camera2d`** trên sơ đồ 2D/2.5D) và ảnh dự phòng SVG toàn khung khi in (`@media print`) — **chỉ nhúng mã WebGL vào HTML khi bài thuyết trình có slide 3D (0 byte dư thừa cho slide thường)**.
  - **Xuất PPTX gọn gàng:** Mỗi slide `diagram` luôn xuất **1 slide tổng quan tĩnh chỉnh sửa gốc 100%** trong `.pptx` với đường nối port-to-port bám mép hộp.
- **Slide HTML5 động thời gian thực một tệp duy nhất:** Kiến trúc điều hướng chống xung đột `SlideDeckController` (hủy hoạt ảnh cũ khi bấm nhanh), không phụ thuộc CDN, **18 hiệu ứng chuyển cảnh GPU-composite**, 13 hoạt ảnh stagger, **Spring Physics parallax theo nhu cầu** (0% CPU khi đứng yên), **FLIP morphing (`morphId`)** nhúng lười khi dùng, biểu đồ SVG hỗ trợ điểm `null` & tự khử trùng màu donut, **Micro Rich-Text (`**bold**`, `` `code` ``)**, bảng tô màu trạng thái ngữ nghĩa, thanh điều khiển Whisper-Quiet tự ẩn & bản địa hóa tiếng Việt, hỗ trợ `@media print` xuất PDF nhiều trang và `prefers-reduced-motion`.
- **PowerPoint (`.pptx`) gốc chỉnh sửa 100%:** Tự co chữ/bảng chống tràn (`fit: 'shrink'`), ánh xạ font hệ thống chuẩn dấu tiếng Việt, đồng bộ `split-left` / `split-right` và nền scrim tối `story` với HTML5, biểu đồ gốc hỗ trợ `null` gap, **16 bố cục** (gồm `hero-metric`, `callout` và `bulletStyle: "clean" | "cards" | "numbered"`), lớp parallax & phần tử Morph (`!!layer` / `!!morphId`), `pptxTrigger: "auto" | "click"` và chuyển cảnh OOXML chuẩn ECMA-376 (`p159:morph`, `p15:curtains`, `p15:pageCurlDouble`, `p14:prism`, `p14:flip` kèm `<mc:Fallback>`).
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

# 2. Khởi tạo tệp DeckSpec JSON mẫu (--template report|pitch|lesson|story|seminar)
banana-slides-cli init deck.json --template report --preset corporate-board --topic "Báo cáo Vận hành 2026" --lang vi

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

Tìm kiếm nhanh trên toàn bộ **57 bộ dữ liệu CSV** bằng thuật toán BM25:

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

# Tra cứu tri thức Visualize v4 Studio và định tuyến 2-Engine (Anh/Việt)
banana-slides-cli search "studio color lock" --domain visualize-color-lock
banana-slides-cli route-visual "Nguyên lý hoạt động động cơ phản lực turbofan" --json
banana-slides-cli route-visual "Kiến trúc Transformer tự chú ý trong LLM" --json

# Xem danh sách 57 bộ dữ liệu và đọc 6 cẩm nang slide đi kèm
banana-slides-cli datasets
banana-slides-cli guide visual-illustration
```

---

## 23+ Phong cách Hoạt ảnh, Đổi cảnh & Parallax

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
| `studio-clay` | Mô hình 3D Studio Đất sét | `morph` / `morph` | `fade-scale` | `subtle` |
| `tactile-diagram` | Sơ đồ Cơ khí Braun/Rams | `morph` / `morph` | `slide-glide` | `subtle` |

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

### Sơ đồ Minh họa Kỹ thuật Tương tác (`layout: "diagram"` + `route-visual`)

Dùng `route-visual` để xác định tự động **Engine A** (3D CAD vật lý) hay **Engine C** (2D Tactile khái niệm), sau đó khai báo `layout: "diagram"` trong `deck.json`:

- **`mode: "tactile"`:** Sơ đồ 2D phong cách Braun/Rams (`strips`, `tracks`, `nodes`, `pipes` đi dây A* tránh vật cản, `arcs`).
- **`mode: "isometric"`:** Sơ đồ kiến trúc 2.5D (`tiers`, `hubs`, `blades`, `wafers`, `valves`, `vaults`, `conduits`, khung Gantt/Budget) nung màu OKLab `#RRGGBB` trực tiếp.
- **`mode: "3d"`:** Khung nhìn WebGL 3D CAD ngoại tuyến không CDN (`scene3d.parts`, kéo chuột xoay 3D, cuộn thu phóng, nút Cắt bổ/Tách lớp, chuyển bước Dim & Illuminate, tự hiện SVG dự phòng khi in `@media print`). Chỉ nhúng mã WebGL khi deck có slide 3D (0 byte dư thừa cho các deck thường).
- **Chuyển bước Dim & Illuminate (`steps[]`):** Nhấp thẻ bước hoặc dùng phím `ArrowRight`/`Space`/`ArrowLeft` trên HTML5; bản `.pptx` luôn xuất **1 slide tổng quan tĩnh chỉnh sửa gốc 100%**.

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

## 16 Bố cục Slide được hỗ trợ đồng bộ HTML5 & PPTX

`hero` · `section` · `story` · `diagram` (`tactile`, `isometric`, `3d`) · `hero-metric` · `callout` · `bullets` (`clean` | `cards` | `numbered`) · `two-column` · `metrics` · `cards` · `timeline` · `comparison` · `quote` · `chart` (`bar`, `line`, `pie`, `donut`) · `table` (chữ thường hoặc ô trạng thái `ok`/`warn`/`risk`) · `cta`

---

## Giấy phép & Ghi công

`banana-slides-cli` được phát hành theo **giấy phép MIT**. Dự án tích hợp có ghi công bộ dữ liệu thiết kế và tài liệu slide từ [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (giấy phép MIT) cùng tri thức minh họa kỹ thuật, bộ định tuyến và lõi sơ đồ đóng gói ngoại tuyến từ [`Aaryan1524/Visualize`](https://github.com/Aaryan1524/Visualize) (`v4.0.0`, giấy phép MIT).
