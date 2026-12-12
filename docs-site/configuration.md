---
title: "Configuration"
description: "Environment variables, Google Gemini, self-hosted OpenAI-compatible LLMs, and production setup"
---

# Configuration

## AI Provider

Banana Slides focuses on two primary provider workflows in the **Settings** UI, while keeping additional backend formats available via `.env`:

| Format | Description |
|--------|-------------|
| `gemini` | Google Gemini API (default — `gemini-3.5-flash-lite` for text/vision and `gemini-3.1-flash-lite-image` for slide images) |
| `openai` | Self-hosted or OpenAI-compatible endpoint (Ollama, LM Studio, vLLM, llama.cpp, LocalAI, OpenAI) |
| `vertex` | Google Cloud Vertex AI (backend `.env`) |
| `anthropic` | Anthropic Claude API for text/vision (backend `.env`) |
| `volcengine` / `lazyllm` | Optional legacy multi-vendor routing (backend `.env`) |

::: info Client Key Storage (BYOK)
In web mode, API keys and endpoint configurations are stored in your browser's local storage by default and sent per request, so each user can bring their own key without storing credentials on the server.
:::

## Google Gemini (Default)

```env
AI_PROVIDER_FORMAT=gemini
GOOGLE_API_KEY=your-api-key
GOOGLE_API_BASE=https://generativelanguage.googleapis.com
TEXT_MODEL=gemini-3.5-flash-lite
IMAGE_MODEL=gemini-3.1-flash-lite-image
IMAGE_CAPTION_MODEL=gemini-3.5-flash-lite
```

- **Default image resolution**: `2K` (`1K` and `2K` are selectable in **Settings → Image Generation Model**).
- **Zero-dependency Editable PPTX**: Google Gemini Vision paired with local OpenCV clean-background inpainting extracts slide text and rebuilds native `.pptx` shapes without requiring MinerU or Baidu OCR.

::: warning Warning
The free tier of Gemini API supports text generation (`gemini-3.5-flash-lite`), while image generation (`gemini-3.1-flash-lite-image`) typically requires billing enabled on Google AI Studio.
:::

## Self-Hosted & OpenAI-Compatible LLMs

Switch the provider mode in **Settings** to **Self-Hosted / OpenAI-Compatible** (`AI_PROVIDER_FORMAT=openai`) to connect any local or remote OpenAI-compatible server:

```env
AI_PROVIDER_FORMAT=openai
OPENAI_API_KEY=your-api-key
OPENAI_API_BASE=http://localhost:11434/v1
```

In the **Settings** UI, 1-click presets and automatic `/models` discovery are built in for:

| Preset | Default Base URL |
|--------|------------------|
| **Ollama** | `http://localhost:11434/v1` |
| **LM Studio** | `http://localhost:1234/v1` |
| **vLLM** | `http://localhost:8000/v1` |
| **llama.cpp** | `http://localhost:8080/v1` |
| **LocalAI** | `http://localhost:8080/v1` |

You can also mix providers per task (`TEXT_MODEL_SOURCE`, `IMAGE_MODEL_SOURCE`, `IMAGE_CAPTION_MODEL_SOURCE`), for example using a self-hosted LLM for text outlines while routing slide image generation to Google Gemini.

## Output Language & Text Output Limit

- **Output Language**: Set `OUTPUT_LANGUAGE=vi` (default), `en`, or `auto` in `.env` or **Settings**.
- **Maximum Output Tokens**: Under **Settings → Advanced Settings → Performance Configuration**, set **Maximum Output Tokens** (default **32768**), or set `TEXT_MAX_OUTPUT_TOKENS=32768` in `.env` (`ANTHROPIC_MAX_TOKENS` remains a fallback when `TEXT_MAX_OUTPUT_TOKENS` is unset).

OpenAI-compatible calls use `max_tokens` (`max_completion_tokens` for GPT-5 and `o1`/`o3`/`o4` reasoning models), Anthropic uses `max_tokens`, and Gemini/Vertex use `max_output_tokens`. If long slide descriptions truncate mid-response, increase this ceiling.

## Production Auth, Database & Storage Variables

When deploying Banana Slides publicly (for example via [Cloudflare + Supabase](/deployment)), configure these security and persistence variables:

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Optional (SQLite by default) | PostgreSQL connection string (`postgresql://...`). Use Supabase **Session pooler** (port `5432`) for IPv4 containers. |
| `SECRET_KEY` | Yes in prod | Secret key used to sign user JWT sessions. Generate a random 64-char hex string. |
| `GOOGLE_CLIENT_ID` | Yes in prod | Google OAuth 2.0 Client ID for Google Sign-In SSO. |
| `ADMIN_EMAILS` | Recommended | Comma-separated allowlist of admin emails. When empty, only the first registered user receives admin access. |
| `ENABLE_DEV_LOGIN` | Keep unset/false | Leave disabled in production so `/api/auth/dev-login` returns `403 DEV_LOGIN_DISABLED`. |
| `CORS_ORIGINS` | Yes in prod | Allowed frontend origins (e.g. `https://bananaslides.app,https://banana-slides-4h7.pages.dev`). |
| `R2_ACCOUNT_ID` / `R2_BUCKET_NAME` | Container R2 | Cloudflare R2 account ID and bucket name mounted to `/app/uploads` via `tigrisfs`. |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | Container R2 | Cloudflare R2 S3-compatible token credentials with Object Read & Write access. |

## ElevenLabs (Narration Video TTS)

By default, narration videos use [edge-tts](https://github.com/rany2/edge-tts) (Microsoft Edge voices, free, no API key required — including Vietnamese `vi-VN-HoaiMyNeural` / `vi-VN-NamMinhNeural` and English `en-US-JennyNeural`). You can switch to [ElevenLabs](https://elevenlabs.io) for higher-quality, more natural-sounding voices.

**How to get an API key:**

1. Sign up at [elevenlabs.io](https://elevenlabs.io) — a free tier is available (10,000 characters/month).
2. Go to **Profile → API Keys** (or visit [elevenlabs.io/app/settings/api-keys](https://elevenlabs.io/app/settings/api-keys)).
3. Click **Create API Key**, copy the key.

**Configure via Settings UI (recommended):**

Open **Settings → ElevenLabs Text-to-Speech**, enable the toggle, and paste your API key. No restart required.

**Configure via `.env`:**

```env
ELEVENLABS_API_KEY=your-elevenlabs-api-key
```

::: info Note
The free tier provides 10,000 characters per month. Each page of narration typically uses 200–500 characters. A 10-page presentation costs roughly 2,000–5,000 characters per export.
:::

## Optional & Advanced Backend Providers

### Vertex AI

```env
AI_PROVIDER_FORMAT=vertex
VERTEX_PROJECT_ID=your-gcp-project-id
VERTEX_LOCATION=global
GOOGLE_APPLICATION_CREDENTIALS=./gcp-service-account.json
```

::: tip Tip
`gemini-3-*` series models require `VERTEX_LOCATION=global`.
:::

### Anthropic (Claude)

```env
AI_PROVIDER_FORMAT=anthropic
ANTHROPIC_API_KEY=your-anthropic-api-key
ANTHROPIC_API_BASE=https://api.anthropic.com
```

### MinerU (PDF Parsing)

By default, Banana Slides parses PDFs locally with `PyMuPDF` / `MarkItDown`. For complex academic or scanned PDFs, you can optionally configure [MinerU](https://mineru.net) ([apply for a token](https://mineru.net/apiManage/token)):

```env
MINERU_API_BASE=https://mineru.net
MINERU_TOKEN=your-mineru-token
```

### Baidu API Key

Editable PPTX export uses **Google Gemini Vision + local OpenCV inpainting** by default with zero external OCR setup. If you prefer Baidu OCR as an optional fallback, set:

```env
BAIDU_API_KEY=your-baidu-api-key
```

You can create one via the [Baidu Cloud IAM console](https://console.bce.baidu.com/iam/#/iam/apikey/list).

### Legacy Multi-Vendor Routing (`volcengine` / `lazyllm`)

For advanced `.env`-only deployments that route text, image, and caption calls to regional providers (Volcengine Ark, DeepSeek, Qwen, GLM, SiliconFlow, MiniMax, Kimi, SenseNova), see `.env.example` in the repository root for `VOLCENGINE_*` and `LAZYLLM` variables.

## Runtime Settings Override

All primary AI settings can be configured directly via the web UI's **Settings** modal/page. Values saved there override `.env` defaults; click **Reset to Default** in Settings to revert to `.env` values.
