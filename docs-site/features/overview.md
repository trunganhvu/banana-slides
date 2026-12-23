---
title: "Features Overview"
description: "Complete overview of Banana Slides creation paths, studio themes, AI editing, Material Center, and multi-format export options."
---

# Features Overview

Banana Slides combines structured editorial control with multimodal AI image synthesis so you can produce cohesive 16:9 presentations from scratch or from existing documents without sacrificing layout discipline.

## End-to-End 5-Stage Workflow

```text
Create Project → Edit Outline → Write Descriptions → Generate & Refine Images → Export
```

Every stage supports both natural-language AI assistance and direct manual editing, so you never lose control over facts, headings, or slide pacing.

## Four Creation Paths

| Path | Best For | Key Advantage |
| :--- | :--- | :--- |
| **From an Idea** | Starting with a short 4-element topic prompt | Generates a structured outline from scratch in seconds |
| **From an Outline** | Existing Markdown or bullet hierarchies | Preserves your exact chapter order and slide count |
| **From Descriptions** | Detailed slide-by-slide scripts already written | Skips straight to template selection and image rendering |
| **PPT / PDF / HTML Renovation** | Refreshing legacy slides or long reports | Keeps core narrative while upgrading to modern 16:9 themes |

See [Creating a Presentation](/features/creation) for detailed walkthroughs of all four paths.

## 4 Curated 16:9 Studio Styles + Per-Page Templates

Choose one cohesive built-in theme across your deck—or assign custom reference templates on individual pages via [Per-Page Templates](/features/templates):

- **Apple Liquid Glass:** Translucent layered panels and crisp iconography tailored for product keynotes and startup pitch decks.
- **Minimalist Clean:** Generous 35% whitespace and high-contrast typography for strategy briefs and academic defenses.
- **Vibrant Infographic:** Structured timelines, process flows, and KPI callouts for workshops and lectures.
- **Corporate Consulting:** Strict grid layouts and executive neutral palettes for board decks and quarterly business reviews.

![Banana Slides Minimalist Clean 16:9 Studio Theme](/templates/template_minimalist_clean-preview.webp)

![Banana Slides Vibrant Infographic 16:9 Studio Theme](/templates/template_vibrant_infographic-preview.webp)

## AI-Assisted Editing at Every Stage

Every workspace screen features a natural-language command bar so you can iterate surgically instead of restarting:

- **Outline Editor:** `Add a 3-column competitive comparison slide right after page 4`
- **Description Editor:** `Preserve all revenue percentages verbatim and shorten each bullet under 12 words`
- **Slide Preview (single slide):** `Switch the background to deep navy, enlarge the KPI numbers, and align cards horizontally`
- **Region Inpainting:** Brush directly over a single chart, diagram, or illustration to regenerate only that masked area while keeping surrounding typography intact.

See [Edit the Outline](/features/outline), [Write Descriptions](/features/descriptions), and [Generate & Refine Images](/features/images).

## Materials, Reference Files & Model Flexibility

- **Reference Documents:** Upload PDF, DOCX, PPTX, TXT, Markdown, and spreadsheets—Banana Slides extracts structured content and metrics to ground slide generation.
- **Image Paste & Reuse:** Paste screenshots directly (`Ctrl+V`) or manage reusable brand assets and AI-generated illustrations inside the **Material Center**.
- **Provider Freedom:** Works with native **Google Gemini** APIs as well as **OpenAI-compatible** text and image endpoints—configured via `.env` or in-app **Settings**.

See [Materials & Files](/features/materials) and [Configuration](/configuration).

## Multi-Format Export Options

- **Standard PPTX:** Full-resolution 16:9 slides embedded cleanly with optional PowerPoint transitions (Fade, Push, Wipe, Split, Blinds, Clock) for reliable instant playback and reordering.
- **Editable PPTX (Beta):** Uses **Google Gemini Vision** + **local OpenCV background inpainting** + **local RMBG-2.0** icon extraction to rebuild native editable PowerPoint text boxes and transparent assets with cached export reuse.
- **PDF:** Pixel-perfect static handout ready for email distribution or print.
- **Image Archive:** Exports each slide as an individual high-resolution image file.
- **Narration Video (MP4):** Combines slide visuals with AI voiceover (`edge-tts` or ElevenLabs), subtitles, and optional Ken Burns camera motion.

Supports multiple aspect ratios (`16:9`, `4:3`, `21:9`, `1:1`, `9:16`) and selective multi-page export. See [Export Options](/features/export).
