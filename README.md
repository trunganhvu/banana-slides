# Banana Slides

> **AI-Native Presentation Generator With 100% Editable PowerPoint (`.pptx`) Export**

- **Web App (English & Vietnamese):** [https://bananaslides.app/](https://bananaslides.app/)
- **Official Documentation (VitePress):** [https://docs.bananaslides.app/](https://docs.bananaslides.app/)
- **Serverless npm CLI, SDK & AI Chat Skills (`banana-slides-cli`):** [https://docs.bananaslides.app/npm-cli](https://docs.bananaslides.app/npm-cli) | [Tiếng Việt](https://docs.bananaslides.app/vi/npm-cli)
- **Banana Slides vs Gamma AI & Tome (2026 Comparison):** [https://bananaslides.app/en/banana-slides-vs-gamma](https://bananaslides.app/en/banana-slides-vs-gamma)
- **Editable PPTX Guide:** [https://bananaslides.app/en/editable-pptx-ai-generator](https://bananaslides.app/en/editable-pptx-ai-generator)
- **Convert PDF / DOCX / Markdown to Slides:** [https://bananaslides.app/en/pdf-to-powerpoint-ai](https://bananaslides.app/en/pdf-to-powerpoint-ai)
- **AI Agent Context:** [`/llms.txt`](https://bananaslides.app/llms.txt) | Docs LLMs Index: [`docs.bananaslides.app/llms.txt`](https://docs.bananaslides.app/llms.txt)

---

## English Overview

**Banana Slides** is an open-source, AI-native slide deck generator built for founders, consultants, educators, and analysts who need **100% native editable PowerPoint (`.pptx`)** deliverables rather than locked web cards.

### Why Banana Slides?
- **Four Input Modes:** Turn a short idea prompt, structured Markdown outline, page-by-page descriptions, or uploaded reference documents (`PDF`, `DOCX`, `PPTX`, `TXT`, `Markdown`) into clean 16:9 slides.
- **Two-Stage Outline Control:** Edit and reorder slides in the Outline Editor before visuals render so you never waste credits regenerating a whole deck.
- **Surgical Slide Editing & Region Inpainting:** Refine individual slides via natural-language prompts or mask a specific area on a slide to redraw only that visual element.
- **100% Native Editable `.pptx` + PDF + High-Res Images:** Export structured PowerPoint objects editable in Microsoft PowerPoint and Google Slides.
- **4 Curated Studio Styles:** *Apple Liquid Glass*, *Minimalist Clean*, *Vibrant Infographic*, and *Corporate Consulting* (plus custom reference templates).
- **Cloud & Self-Hostable:** Use the hosted web workspace at [bananaslides.app](https://bananaslides.app/) or self-host via Docker, Cloudflare, or Desktop with your own AI API keys (see [`README_EN.md`](./README_EN.md) and [docs.bananaslides.app](https://docs.bananaslides.app/)).
- **Standalone npm CLI, SDK & AI Chat Skill Toolkit (`banana-slides-cli`):** Generate animated, parallax-rich HTML5 & 100% editable native `.pptx` decks offline with all 52 UI/UX Pro Max datasets, 18+ motion/parallax styles (plus custom prompt synthesis), and skill exports for ChatGPT, Gemini, Claude, and Manus (`npx banana-slides-cli --help` — see [`packages/banana-slides-cli`](./packages/banana-slides-cli/README.md)).

---

## Giới thiệu (Tiếng Việt)

Banana Slides là ứng dụng tạo bài thuyết trình bằng AI thế hệ mới: chuyển đổi ý tưởng thô, dàn ý hoặc tài liệu PDF/DOCX/PPTX thành bộ slide chuẩn thiết kế trong 30 giây, hỗ trợ tinh chỉnh từng trang bằng ngôn ngữ tự nhiên, khoanh vùng vẽ lại (Inpainting) và xuất tệp PowerPoint (`.pptx`) gốc chỉnh sửa tự do 100%.

- Trang chủ ứng dụng: [https://bananaslides.app/?lang=vi](https://bananaslides.app/?lang=vi)
- Cẩm nang toàn tập Tiếng Việt: [https://bananaslides.app/guide](https://bananaslides.app/guide)

## Cài đặt và chạy (Local Quick Start)

### Yêu cầu
- Python >= 3.10
- Node.js >= 18
- uv (khuyến nghị cho quản lý package Python)

### Khởi động nhanh
```bash
# Cài đặt và chạy backend
cd backend
python app.py

# Cài đặt và chạy frontend
cd frontend
npm install
npm run dev
```

Truy cập giao diện tại: `http://localhost:3011` (hoặc cổng hiển thị trong terminal).
