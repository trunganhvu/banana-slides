<div align="center">

<a name="readme-top"></a>

<div>
  <a href="./assets/hero-light.png#gh-light-mode-only"><img src="./assets/hero-light.png" alt="Banana Slides — AI-Native Presentation Generator" width="720" height="180"></a><a href="./assets/hero-dark.png#gh-dark-mode-only"><img src="./assets/hero-dark.png" alt="Banana Slides — AI-Native Presentation Generator" width="720" height="180"></a>
</div>

<p>
  An AI-native presentation generator that turns ideas, outlines, and PDF/DOCX/PPTX/HTML files into 100% editable PowerPoint (<code>.pptx</code>) decks.<br>
  Refine outlines and slide visuals in natural language, or self-host with your own Gemini or local OpenAI-compatible models.
</p>

<p>
  <a href="https://bananaslides.app/"><strong>Web App</strong></a> ·
  <a href="https://docs.bananaslides.app/"><strong>Documentation</strong></a> ·
  <a href="https://docs.bananaslides.app/deployment"><strong>Cloud Deployment</strong></a> ·
  <a href="https://docs.bananaslides.app/cli"><strong>CLI &amp; Agent Skills</strong></a> ·
  <a href="https://github.com/trunganhvu/banana-slides"><strong>GitHub</strong></a>
</p>

<p>
  <a href="README.md">Overview (EN &amp; VI)</a> ·
  <a href="README_EN.md">English Guide</a>
</p>

</div>

---

## Core Features

- **Four Creation Modes:** Start from a short idea prompt, structured Markdown outline, detailed per-page descriptions, or renovate an existing `PDF`, `PPTX`, or `HTML` slide deck (`.html` / `.htm` with sandboxed iframe preview and reverse AI synthesis).
- **Two-Stage Outline & Description Control:** Edit and reorder slide cards in the Outline Editor before visuals render, then refine structured page text, visuals, layout guidance, and speaker notes.
- **Surgical Slide Editing & Region Inpainting:** Refine individual slides via natural-language prompts, mask a specific region to redraw only that element, and restore any previous version from history.
- **4 Curated Studio Styles & Per-Page Templates:** Built-in presets (*Apple Liquid Glass*, *Minimalist Clean*, *Vibrant Infographic*, *Corporate Consulting*), custom reference templates, and per-page template matching.
- **100% Editable `.pptx` Without External OCR Services:** Uses **Google Gemini Vision + local OpenCV clean-background inpainting** (plus RMBG-2.0 icon transparency, export caching, and friendly project-based filenames) to rebuild native PowerPoint text boxes and shapes.
- **Multi-Format Export:** Export to **PPTX**, **Editable PPTX (Beta)**, **PDF**, high-resolution **Images**, and **Narration Video (MP4)** with `edge-tts` or ElevenLabs.
- **BYOK & Self-Hosted LLM Support:** Out-of-the-box support for **Google Gemini** (`gemini-3.5-flash-lite` & `gemini-3.1-flash-lite-image`) and **Self-Hosted / OpenAI-Compatible** endpoints (**Ollama**, **LM Studio**, **vLLM**, **llama.cpp**, **LocalAI**) with client-side browser key storage and optional Google SSO.

---

## Quick Start (Docker Compose)

Build and run the full stack directly from this repository:

```bash
git clone https://github.com/trunganhvu/banana-slides
cd banana-slides
cp .env.example .env
# Edit .env with your GOOGLE_API_KEY or OpenAI-compatible configuration
docker compose up -d --build
```

- **Frontend:** [http://localhost:3011](http://localhost:3011)
- **Backend API:** [http://localhost:5011](http://localhost:5011) (health check: `http://localhost:5011/health`)

To view logs or stop services:

```bash
docker logs -f --tail 100 banana-slides-backend
docker compose down
```

---

## Deploy from Source (Local Development)

### Requirements

- Python 3.10+ and [uv](https://github.com/astral-sh/uv)
- Node.js 18+ and npm
- [FFmpeg](https://ffmpeg.org/) (with `libass` / `ass` subtitle filter for narration video export)

### Backend

```bash
git clone https://github.com/trunganhvu/banana-slides
cd banana-slides
cp .env.example .env
cd backend
uv sync
uv run alembic upgrade head
uv run python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

---

## Cloud Deployment (Cloudflare + Supabase)

Host Banana Slides publicly using **Cloudflare Pages + Functions** (frontend & reverse proxy), **Cloudflare Containers + Durable Objects** (Python backend), **Cloudflare R2** (`tigrisfs` persistent `/app/uploads`), and **Supabase PostgreSQL**:

- Full step-by-step guide: [docs.bananaslides.app/deployment](https://docs.bananaslides.app/deployment)
- Technical reference: [docs/deploy-cloudflare-supabase.md](./docs/deploy-cloudflare-supabase.md)
- Automated deploy/verify script: [`scripts/deploy-cloudflare.ps1`](./scripts/deploy-cloudflare.ps1)

---

## CLI, npm SDK & AI Chat Skills

### Standalone Serverless npm Toolkit (`banana-slides-cli` / `slide-cli`)
Build animated, parallax-rich HTML5 & 100% editable native `.pptx` decks with all 52 UI/UX Pro Max datasets, 18+ curated motion styles (plus custom prompt synthesis), and tailored skill exports for **ChatGPT**, **Google Gemini**, **Claude**, and **Manus** — with zero backend server or LLM API calls inside:

```bash
# Run via npx (or install globally: npm i -g banana-slides-cli)
npx banana-slides-cli design-system "AI Robotics Pitch Deck" --slides 10 --motion science --json
npx banana-slides-cli init deck.json --preset tech --topic "Robotics 2026"
npx banana-slides-cli build deck.json --format both --out ./slides-output
npx banana-slides-cli export-skill --platform all --out ./ai-skills --zip
```

Full documentation: [docs.bananaslides.app/npm-cli](https://docs.bananaslides.app/npm-cli) | Package source: [`packages/banana-slides-cli`](./packages/banana-slides-cli/README.md).

### Backend REST API CLI (`banana-cli`)
Automate a running Banana Slides backend server from the terminal or AI coding agents:

```bash
# Run CLI via uv
uv run banana-cli --help

# Install Agent Skill into your AI coding assistant
npx skills add trunganhvu/banana-slides -g
```

See the full backend CLI reference at [docs.bananaslides.app/cli](https://docs.bananaslides.app/cli).

---

## Documentation & Resources

- **Web App:** [https://bananaslides.app/](https://bananaslides.app/)
- **Documentation:** [https://docs.bananaslides.app/](https://docs.bananaslides.app/)
- **FAQ:** [https://docs.bananaslides.app/faq](https://docs.bananaslides.app/faq)
- **AI Agent Context:** [`https://bananaslides.app/llms.txt`](https://bananaslides.app/llms.txt) · [`https://docs.bananaslides.app/llms.txt`](https://docs.bananaslides.app/llms.txt)

---

## Contributing & Contact

Contributions are welcome via [Issues](https://github.com/trunganhvu/banana-slides/issues) and [Pull Requests](https://github.com/trunganhvu/banana-slides/pulls). Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting a PR.

For inquiries or support, contact: [vutrunganh.workit@gmail.com](mailto:vutrunganh.workit@gmail.com).

## License

This project is licensed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](./LICENSE) for details.
