---
title: "Quick Start"
description: "Try the hosted web app or self-host Banana Slides locally with Docker Compose or from source in 5 minutes."
---

# Quick Start

You can start using Banana Slides immediately in your browser—no installation required—or deploy your own private self-hosted instance locally with Docker Compose, Desktop App, or Cloudflare.

## Option 1: Hosted Web App (Zero Install)

Visit [bananaslides.app](https://bananaslides.app/) directly:

- **No-Login Sandbox:** Try the browser-based **Slide Outline & 4-Element Prompt Builder** on the homepage to structure 6–12 slide decks and export clean Markdown (`.md`) without creating an account.
- **Full AI Workspace:** Sign in with Google to upload PDF/DOCX/PPTX documents, generate 16:9 studio visuals, apply Region Inpainting, and export Standard PPTX, Editable PPTX (Beta), or PDF.

::: tip Cloud Self-Hosting (~$5/month)
Want to run your own public or team instance with Serverless Frontend, Python Docker Containers, R2 Object Storage, and managed PostgreSQL? Follow the [Cloud Deployment Guide](/deployment).
:::

---

## Option 2: Self-Hosting With Docker Compose (Recommended)

Docker Compose bundles Python, OpenCV (for Editable PPTX Beta background inpainting), and FFmpeg with `libass` (for narrated MP4 video export) out of the box.

### Step 1: Install Docker

<Tabs>
<Tab title="Windows / macOS">

Download and install [Docker Desktop](https://www.docker.com/products/docker-desktop/). Launch Docker Desktop and confirm the engine status shows running in your system tray (Windows) or menu bar (macOS).

</Tab>
<Tab title="Linux">

```bash
curl -fsSL https://get.docker.com | sh
```

</Tab>
</Tabs>

### Step 2: Clone, Configure `.env`, and Start

Clone the repository and copy the environment template:

```bash
git clone https://github.com/trunganhvu/banana-slides
cd banana-slides
cp .env.example .env
```

Open `.env` and configure your AI provider credentials (see [Configuration](/configuration) for every optional flag):

- **Google Gemini:** Set `GOOGLE_API_KEY` (works for outline synthesis, slide image generation, and Gemini Vision Editable PPTX extraction).
- **OpenAI-Compatible Endpoints:** Set your base URL, API key, and preferred text/image models in `.env` or later inside the web UI's **Settings** page.

Build and start the stack:

```bash
docker compose up -d --build
```

### Step 3: Verify Health & Create Your First Deck

1. Open [http://localhost:3011](http://localhost:3011) in your browser (default ports: `3011` frontend, `5011` backend; override via `FRONTEND_PORT` and `BACKEND_PORT` in `.env`).
2. Confirm the backend health endpoint returns HTTP `200` at `http://localhost:5011/health`.
3. Create your first project using a 4-element prompt (Topic + Audience + Goal + Slide Count), review the generated slides in **Outline Editor**, choose a studio style such as *Apple Liquid Glass* or *Corporate Consulting*, and export as **PPTX** or **PDF**.

---

## Updating & Viewing Logs

Inside the web app, open **Settings → About → Check for Updates** to compare your active Git SHA against the latest release. To pull and rebuild locally:

```bash
git pull && docker compose up -d --build
```

Stream recent backend logs while testing exports or API keys:

```bash
docker logs -f --tail 100 banana-slides-backend
```

## Troubleshooting Common Startup Issues

- **Port `3011` or `5011` already in use:** Change `FRONTEND_PORT` and `BACKEND_PORT` inside `.env`, then rerun `docker compose up -d`.
- **Editable PPTX (Beta) reports `EXPORT_STYLE_MODEL_UNSUPPORTED`:** Open **Settings** and ensure the image-caption / vision model points to a vision-capable Gemini or OpenAI-compatible model.
- **Narration Video fails on source installs:** Docker already includes FFmpeg + `libass`; on manual source installs, install FFmpeg with `libass` support as documented in [Export Options](/features/export).
- **Prefer automation from your terminal?** See the [npm CLI & AI Skills (`banana-slides-cli`)](/npm-cli) guide to build decks directly from scripts or coding agents.

---

## Option 3: Deploy From Source

::: details Expand for manual source deployment steps
### Requirements

- Python 3.10+
- [uv](https://github.com/astral-sh/uv) package manager
- Node.js 18+ and npm

### Backend

```bash
git clone https://github.com/trunganhvu/banana-slides
cd banana-slides
cp .env.example .env  # Edit .env and add your API key
cd backend
uv run alembic upgrade head && uv run python app.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
:::
