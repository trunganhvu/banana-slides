---
title: "Banana Slides Documentation"
description: "Official documentation for Banana Slides — open-source AI-native 16:9 presentation maker with two-stage outline control, region inpainting, Standard PPTX, Editable PPTX (Beta), PDF, and self-hosting."
---

# Banana Slides

**Banana Slides** is an open-source, AI-native presentation platform engineered for teams and individuals who want deterministic control over slide structure, fixed 16:9 widescreen aesthetics, and flexible PowerPoint or PDF export. Enter a topic prompt, paste a Markdown outline, or upload an existing PDF, Word (`.docx`), or legacy PowerPoint (`.pptx`) file—Banana Slides guides you through outline editing, per-slide visual descriptions, studio image synthesis, and multi-format export.

![Banana Slides Apple Liquid Glass 16:9 Studio Template Preview](/templates/template_liquid_glass-preview.webp)

## How Banana Slides Works

Unlike single-shot AI slide generators that force full-deck rerolls whenever one slide misses a key figure, Banana Slides separates authoring into five transparent stages:

```text
Create Project → Edit Outline → Write Descriptions → Generate & Refine Slides → Export
```

1. **Create Project:** Start from a short idea prompt, paste an existing outline, import per-page descriptions, or renovate an existing PDF/PPTX/HTML deck.
2. **Edit Outline:** Reorder chapters, split dense topics, and confirm narrative pacing before spending AI image-generation quota.
3. **Write Descriptions:** Review exact text takeaways, KPI callouts, and visual instructions for every single slide—applying either a global studio preset or per-page custom templates.
4. **Generate & Refine Images:** Render 16:9 widescreen slides in parallel, then polish individual pages with natural-language instructions or brush-mask **Region Inpainting**.
5. **Multi-Format Export:** Download **Standard PPTX** (instant 16:9 slides with transitions), **Editable PPTX (Beta)** (native text boxes rebuilt via Google Gemini Vision + local OpenCV inpainting + RMBG-2.0 icon extraction), **PDF**, individual PNG images, or **Narration Video (MP4)** with AI voiceover and subtitles.

## Choose Your Deployment Path

| Option | Best For | Hosting & Requirements |
| :--- | :--- | :--- |
| **Hosted Web App** ([bananaslides.app](https://bananaslides.app/)) | Fastest zero-install access plus free browser Outline Builder | Browser only (Google Sign-In for cloud AI workspace) |
| **Docker Compose** | Private team or local laptop instances with FFmpeg & OpenCV preinstalled | Docker Desktop / Linux server + Gemini or OpenAI-compatible key |
| **Cloudflare + Supabase** | Low-cost (~$5/mo) public or team cloud deployment | Cloudflare Pages, Containers, R2 + Supabase PostgreSQL |
| **Desktop App** | Offline-friendly personal workspace with local file storage | Windows / macOS desktop build |
| **`banana-slides-cli`** | Scriptable slide generation and AI coding agent automation | Node.js / npm CLI |

## Get Started

<CardGroup :cols="2">
  <Card title="Quick Start (5 Minutes)" icon="rocket" href="/quickstart">
    Launch via the live web app, Docker Compose, or local source install
  </Card>
  <Card title="Cloud Deployment" icon="cloud" href="/deployment">
    Deploy on Cloudflare Pages, Containers, R2, and Supabase Postgres
  </Card>
  <Card title="Configure AI Providers" icon="key" href="/configuration">
    Set up Google Gemini, OpenAI-compatible endpoints, and security flags
  </Card>
  <Card title="vs Gamma AI, Canva & Tome" icon="scale-balanced" href="/comparison">
    Engineering comparison of 16:9 geometry, PPTX export modes, and self-hosting
  </Card>
</CardGroup>

## Core Features

<CardGroup :cols="2">
  <Card title="Create a Presentation" icon="plus" href="/features/creation">
    Four creation paths: from idea, outline, descriptions, or renovate an existing PPT/PDF
  </Card>
  <Card title="Edit the Outline" icon="list" href="/features/outline">
    Refine structure with natural language or drag-and-drop reordering
  </Card>
  <Card title="Write Descriptions" icon="pencil" href="/features/descriptions">
    Batch generate, refine with AI, or manually edit page by page
  </Card>
  <Card title="Generate & Refine Images" icon="image" href="/features/images">
    Parallel rendering, single-page edits, region inpainting, and version history
  </Card>
  <Card title="Materials & Files" icon="paperclip" href="/features/materials">
    Upload PDF/DOCX/PPTX reference files, paste images, and reuse library assets
  </Card>
  <Card title="Export Options" icon="download" href="/features/export">
    Export Standard PPTX, Editable PPTX (Beta), PDF, images, or narrated MP4 video
  </Card>
</CardGroup>
