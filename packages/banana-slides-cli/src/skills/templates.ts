import { listDatasets } from '../knowledge/catalog.js';
import { synthesizeVisualDirection } from '../knowledge/visual-brief.js';
import { listMotionPresets, resolveMotion } from '../motion/resolver.js';
import type { ExportedFile, SkillPlatform } from '../types/platform.js';

function buildCompactCatalogJson(): string {
  const presets = listMotionPresets().map((p) => {
    const resolved = resolveMotion(p.id);
    const visualDir = synthesizeVisualDirection(p.suggestedPalette, resolved, p.name);
    return {
      id: p.id,
      name: p.name,
      nameVi: p.nameVi,
      category: p.category,
      aliases: p.aliases,
      transition: p.transition,
      pptxTransition: p.pptxTransition,
      elementAnimation: p.elementAnimation,
      pptxEntrance: p.pptxEntrance,
      transitionDurationMs: p.transitionDurationMs,
      staggerMs: p.staggerMs,
      parallax: {
        style: p.parallax.style,
        intensity: p.parallax.intensity,
        pptxMorphParallax: p.parallax.pptxMorphParallax,
      },
      palette: p.suggestedPalette,
      visualDirection: {
        artMedium: visualDir.artMedium,
        lightingAndMood: visualDir.lightingAndMood,
        recommendedStorySlots: visualDir.recommendedStorySlots,
      },
    };
  });

  return JSON.stringify(
    {
      package: 'banana-slides-cli',
      datasetsCount: listDatasets().length,
      motionPresetsCount: presets.length,
      supportedLayouts: [
        'hero',
        'section',
        'story',
        'bullets',
        'two-column',
        'metrics',
        'cards',
        'timeline',
        'comparison',
        'quote',
        'chart',
        'table',
        'cta',
      ],
      motionPresets: presets,
    },
    null,
    2,
  );
}

function buildMotionSummaryTable(): string {
  const rows = listMotionPresets().map(
    (p) =>
      `| \`${p.id}\` | ${p.name} (${p.nameVi}) | \`${p.transition}\` / \`${p.pptxTransition}\` | \`${p.elementAnimation}\` | \`${p.parallax.style}\` (${p.parallax.intensity}) |`,
  );
  return [
    '| Preset ID | Style | HTML / PPTX Transition | Element Animation | Parallax |',
    '|-----------|-------|------------------------|-------------------|----------|',
    ...rows,
  ].join('\n');
}

function buildChatGptPythonHelper(): string {
  return `"""
banana_pptx_helper.py — Offline Code Interpreter helper exported by banana-slides-cli.
Allows ChatGPT Custom GPTs & Projects to build 100% editable animated/parallax PPTX files
using only built-in python-pptx + zipfile (no internet or npm required).
"""
from __future__ import annotations
import json
import re
import zipfile
from pathlib import Path
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt


def hex_rgb(hex_color: str) -> RGBColor:
    clean = hex_color.lstrip("#")
    return RGBColor(int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16))


def build_transition_xml(pptx_transition: str = "morph", dur_ms: int = 700) -> str:
    spd = "fast" if dur_ms <= 450 else ("slow" if dur_ms >= 850 else "med")
    if pptx_transition == "morph":
        return (
            '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
            '<mc:Choice xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main" Requires="p159">'
            f'<p:transition spd="{spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="{dur_ms}">'
            '<p159:morph option="byObject"/></p:transition></mc:Choice>'
            f'<mc:Fallback><p:transition spd="{spd}"><p:fade/></p:transition></mc:Fallback>'
            '</mc:AlternateContent>'
        )
    if pptx_transition in ("curtain", "curtains", "pageCurlDouble"):
        prst = "curtains" if pptx_transition in ("curtain", "curtains") else "pageCurlDouble"
        return (
            '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
            '<mc:Choice xmlns:p15="http://schemas.microsoft.com/office/powerpoint/2012/main" Requires="p15">'
            f'<p:transition spd="{spd}" xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" p14:dur="{dur_ms}">'
            f'<p15:prstTrans prst="{prst}"/></p:transition></mc:Choice>'
            f'<mc:Fallback><p:transition spd="{spd}"><p:fade/></p:transition></mc:Fallback>'
            '</mc:AlternateContent>'
        )
    if pptx_transition == "cube":
        return (
            '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
            '<mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14">'
            f'<p:transition spd="{spd}" p14:dur="{dur_ms}"><p14:prism dir="l" isContent="0" isInverted="0"/></p:transition></mc:Choice>'
            f'<mc:Fallback><p:transition spd="{spd}"><p:push dir="l"/></p:transition></mc:Fallback>'
            '</mc:AlternateContent>'
        )
    if pptx_transition == "flip":
        return (
            '<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006">'
            '<mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14">'
            f'<p:transition spd="{spd}" p14:dur="{dur_ms}"><p14:flip dir="l"/></p:transition></mc:Choice>'
            f'<mc:Fallback><p:transition spd="{spd}"><p:push dir="l"/></p:transition></mc:Fallback>'
            '</mc:AlternateContent>'
        )
    tag_map = {
        "fade": "<p:fade/>",
        "push": '<p:push dir="l"/>',
        "wipe": '<p:wipe dir="l"/>',
        "zoom": '<p:zoom dir="in"/>',
        "circle": "<p:circle/>",
        "split": '<p:split orient="vert" dir="out"/>',
        "dissolve": "<p:dissolve/>",
        "cut": '<p:cut thruBlk="0"/>',
    }
    inner = tag_map.get(pptx_transition, "<p:fade/>")
    return f'<p:transition spd="{spd}">{inner}</p:transition>'


def inject_ooxml_transitions(pptx_path: str, pptx_transition: str = "morph", dur_ms: int = 700) -> str:
    src = Path(pptx_path)
    tmp = src.with_suffix(".tmp.pptx")
    trans_xml = build_transition_xml(pptx_transition, dur_ms)

    with zipfile.ZipFile(src, "r") as zin, zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if re.match(r"^ppt/slides/slide\\d+\\.xml$", item.filename):
                xml = data.decode("utf-8")
                # Split strictly after </p:cSld> so internal table/chart <p:extLst> is untouched
                csld_end = xml.find("</p:cSld>")
                if csld_end != -1:
                    split_at = csld_end + len("</p:cSld>")
                    head, tail = xml[:split_at], xml[split_at:]
                    tail = re.sub(r"<mc:AlternateContent\\b[\\s\\S]*?</mc:AlternateContent>", "", tail)
                    tail = re.sub(r"<p:transition\\b[\\s\\S]*?</p:transition>", "", tail)
                    ext_idx = tail.find("<p:extLst")
                    if ext_idx != -1:
                        tail = tail[:ext_idx] + trans_xml + tail[ext_idx:]
                    else:
                        tail = tail.replace("</p:sld>", trans_xml + "</p:sld>", 1)
                    xml = head + tail
                data = xml.encode("utf-8")
            zout.writestr(item, data)

    tmp.replace(src)
    return str(src)


def _add_card(slide, left, top, width, height, surface, border_col, lines):
    shape = slide.shapes.add_shape(5, Inches(left), Inches(top), Inches(width), Inches(height))
    shape.fill.solid()
    shape.fill.fore_color.rgb = surface
    shape.line.color.rgb = border_col
    tf = shape.text_frame
    tf.word_wrap = True
    for i, (text, size, bold, color) in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = str(text)
        p.font.size = Pt(size)
        p.font.bold = bold
        p.font.color.rgb = color
        p.space_after = Pt(6)
    return shape


def build_deck_from_spec(spec: dict, output_path: str = "deck.pptx") -> str:
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    theme = spec.get("theme") or {}
    bg = hex_rgb(theme.get("background", "#080D1A"))
    surface = hex_rgb(theme.get("surface", "#111A2E"))
    primary = hex_rgb(theme.get("primary", "#38BDF8"))
    accent = hex_rgb(theme.get("accent", "#818CF8"))
    text_col = hex_rgb(theme.get("text", "#F1F5F9"))
    muted_col = hex_rgb(theme.get("muted", "#94A3B8"))

    slides = spec.get("slides", [])
    total = max(1, len(slides))

    for idx, s in enumerate(slides):
        slide = prs.slides.add_slide(blank)
        fill = slide.background.fill
        fill.solid()
        fill.fore_color.rgb = bg

        # Morph parallax accent bar (!! prefix enables PowerPoint Morph matching)
        bar = slide.shapes.add_shape(1, Inches(0), Inches(0), Inches(13.333 * (idx + 1) / total), Inches(0.08))
        bar.name = "!!parallax-accent-bar"
        bar.fill.solid()
        bar.fill.fore_color.rgb = primary
        bar.line.fill.background()

        title_box = slide.shapes.add_textbox(Inches(0.7), Inches(0.55), Inches(11.9), Inches(0.9))
        tf = title_box.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.text = s.get("title", f"Slide {idx + 1}")
        p.font.size = Pt(30)
        p.font.bold = True
        p.font.color.rgb = text_col

        top_y = 1.55
        if s.get("subtitle"):
            sub_box = slide.shapes.add_textbox(Inches(0.7), Inches(1.4), Inches(11.9), Inches(0.55))
            sp = sub_box.text_frame.paragraphs[0]
            sp.text = s["subtitle"]
            sp.font.size = Pt(15)
            sp.font.color.rgb = muted_col
            top_y = 2.05

        layout = s.get("layout", "bullets")
        if layout == "metrics" and s.get("metrics"):
            items = s["metrics"][:4]
            gap = 0.25
            card_w = (11.9 - gap * (len(items) - 1)) / len(items)
            for i, m in enumerate(items):
                lines = [(m.get("value", ""), 32, True, primary), (m.get("label", ""), 14, True, text_col)]
                if m.get("delta"):
                    lines.append((m["delta"], 12, True, accent))
                _add_card(slide, 0.7 + i * (card_w + gap), top_y + 0.3, card_w, 3.2, surface, primary, lines)
        elif layout == "cards" and s.get("cards"):
            items = s["cards"][:6]
            cols = len(items) if len(items) <= 2 else (2 if len(items) == 4 else 3)
            rows = (len(items) + cols - 1) // cols
            gap = 0.25
            card_w = (11.9 - gap * (cols - 1)) / cols
            card_h = (6.8 - top_y - gap * (rows - 1)) / rows
            for i, c in enumerate(items):
                col, row = i % cols, i // cols
                lines = []
                if c.get("tag"):
                    lines.append((c["tag"].upper(), 10, True, accent))
                lines.append((c.get("title", ""), 16, True, text_col))
                lines.append((c.get("body", ""), 13, False, muted_col))
                _add_card(slide, 0.7 + col * (card_w + gap), top_y + row * (card_h + gap), card_w, card_h, surface, primary, lines)
        elif layout == "timeline" and s.get("timeline"):
            items = s["timeline"][:5]
            gap = 0.2
            card_w = (11.9 - gap * (len(items) - 1)) / len(items)
            for i, step in enumerate(items):
                lines = [(step.get("period", f"0{i + 1}"), 12, True, accent), (step.get("title", ""), 15, True, text_col)]
                if step.get("detail"):
                    lines.append((step["detail"], 12, False, muted_col))
                _add_card(slide, 0.7 + i * (card_w + gap), top_y + 0.2, card_w, 3.8, surface, primary, lines)
        elif layout == "two-column" and (s.get("leftColumn") or s.get("rightColumn")):
            col_w = (11.9 - 0.35) / 2
            for i, col in enumerate([s.get("leftColumn"), s.get("rightColumn")]):
                if not col:
                    continue
                lines = []
                if col.get("heading"):
                    lines.append((col["heading"], 18, True, primary))
                for b in col.get("bullets") or []:
                    lines.append((f"• {b}", 14, False, text_col))
                _add_card(slide, 0.7 + i * (col_w + 0.35), top_y, col_w, 4.6, surface, muted_col, lines)
        elif layout == "comparison" and s.get("comparison"):
            items = s["comparison"][:3]
            gap = 0.28
            col_w = (11.9 - gap * (len(items) - 1)) / len(items)
            for i, col in enumerate(items):
                border = primary if col.get("highlight") else muted_col
                lines = [(col.get("heading", ""), 17, True, primary if col.get("highlight") else text_col)]
                for pt in col.get("points") or []:
                    lines.append((f"• {pt}", 13, False, text_col))
                _add_card(slide, 0.7 + i * (col_w + gap), top_y, col_w, 4.6, surface, border, lines)
        elif layout == "quote" and s.get("quote"):
            q = s["quote"]
            lines = [(f'"{q.get("text", "")}"', 22, False, text_col)]
            if q.get("author"):
                role = f", {q['role']}" if q.get("role") else ""
                lines.append((f"— {q['author']}{role}", 14, True, accent))
            _add_card(slide, 1.0, top_y + 0.3, 11.3, 3.8, surface, primary, lines)
        elif layout == "table" and s.get("table"):
            tbl = s["table"]
            headers = tbl.get("headers") or []
            rows_data = tbl.get("rows") or []
            if headers:
                cols = len(headers)
                tshape = slide.shapes.add_table(len(rows_data) + 1, cols, Inches(0.7), Inches(top_y), Inches(11.9), Inches(min(4.5, 0.55 * (len(rows_data) + 1))))
                table = tshape.table
                for ci, h in enumerate(headers):
                    cell = table.cell(0, ci)
                    cell.text = str(h)
                    cell.fill.solid()
                    cell.fill.fore_color.rgb = primary
                for ri, row in enumerate(rows_data):
                    for ci in range(cols):
                        cell = table.cell(ri + 1, ci)
                        cell.text = str(row[ci]) if ci < len(row) else ""
                        cell.fill.solid()
                        cell.fill.fore_color.rgb = surface
        elif layout == "story":
            img_info = s.get("image") or {}
            img_src = str(img_info.get("src") or "").strip()
            if img_src and Path(img_src).is_file():
                slide.shapes.add_picture(img_src, Inches(0), Inches(0), width=Inches(13.333), height=Inches(7.5))
            scrim = slide.shapes.add_shape(1, Inches(0), Inches(3.8), Inches(13.333), Inches(3.7))
            scrim.fill.solid()
            scrim.fill.fore_color.rgb = bg
            scrim.line.fill.background()
            caption = img_info.get("caption")
            lines = []
            if caption:
                lines.append((str(caption).upper(), 11, True, primary))
            lines.append((s.get("title", ""), 28, True, text_col))
            if s.get("subtitle"):
                lines.append((s["subtitle"], 14, False, muted_col))
            _add_card(slide, 0.7, 4.1, 11.9, 2.8, surface, primary, lines)
        elif layout == "cta" and s.get("cta"):
            cta = s["cta"]
            lines = [(cta.get("label", "Get Started"), 20, True, bg)]
            _add_card(slide, 4.0, top_y + 1.0, 5.3, 1.1, primary, primary, lines)
            meta = " • ".join([v for v in [cta.get("url"), cta.get("note")] if v])
            if meta:
                mbox = slide.shapes.add_textbox(Inches(1.0), Inches(top_y + 2.3), Inches(11.3), Inches(0.5))
                mp = mbox.text_frame.paragraphs[0]
                mp.text = meta
                mp.font.size = Pt(13)
                mp.font.color.rgb = accent
        else:
            bullets = s.get("bullets") or []
            if bullets:
                body = slide.shapes.add_textbox(Inches(0.8), Inches(top_y + 0.1), Inches(11.7), Inches(4.5))
                btf = body.text_frame
                btf.word_wrap = True
                for bi, item in enumerate(bullets):
                    bp = btf.paragraphs[0] if bi == 0 else btf.add_paragraph()
                    bp.text = f"• {item}"
                    bp.font.size = Pt(18)
                    bp.font.color.rgb = text_col
                    bp.space_after = Pt(12)

        if s.get("notes"):
            slide.notes_slide.notes_text_frame.text = s["notes"]

    prs.save(output_path)
    pptx_trans = spec.get("pptxTransition", "morph")
    return inject_ooxml_transitions(output_path, pptx_transition=pptx_trans)


if __name__ == "__main__":
    sample = {
        "title": "Banana Slides Offline Sample",
        "pptxTransition": "morph",
        "slides": [
            {"title": "Executive Overview", "subtitle": "Generated offline with Banana Slides helper", "bullets": ["UI/UX Pro Max palette tokens", "Morph parallax layers", "100% editable shapes"]},
            {"title": "Next Milestones", "bullets": ["Export HTML5 or PPTX", "Customize any motion style"]},
        ],
    }
    print("Created:", build_deck_from_spec(sample, "sample.pptx"))
`;
}

export function generatePlatformFiles(platform: SkillPlatform): ExportedFile[] {
  const catalogJson = buildCompactCatalogJson();
  const motionTable = buildMotionSummaryTable();
  const presetCount = listMotionPresets().length;

  const visualStorytellingCliGuide = `## Visual Storytelling & Style-Matched Image Generation
When the topic suits narrative storytelling (\`cinema\`, \`historical\`, \`cartoon\`, \`lego\`, \`botanical\`, \`luxury-gold\`, \`keynote-seminar\`, or the user asks for movie-like visuals):
1. Include **2–4 \`layout: "story"\` slides** (Opening departure/hook, Midpoint turning point, Climax/Homecoming) or \`image: { placement: "split-right" }\` slides with descriptive \`visualPrompt\` fields.
2. Compile deterministic, style-locked prompts from your \`deck.json\`:
   \`\`\`bash
   npx banana-slides-cli visual-briefs deck.json --json
   \`\`\`
   Each brief automatically locks the deck's \`artMedium\`, lighting mood, exact theme hex colors (\`background\`, \`primary\`, \`accent\`), lower-left text-safe composition, recommended Ken Burns motion (\`sail-out\`, \`zoom-in\`, \`sail-return\`), and strict no-text negative prompt.
3. Generate each image with your platform's image tool (Nano Banana / DALL-E / Imagen / MCP), save to \`suggestedAssetPath\` (e.g. \`assets/scene-01.jpg\`), wire \`slide.image.src\`, then run \`validate\` and \`build\` (HTML5 automatically embeds local images as self-contained base64).`;

  const visualStorytellingCatalogGuide = `## Visual Storytelling & Style-Matched Image Generation
When the presentation benefits from cinematic or narrative scenes (Opening, Turning Point, Closing):
1. Read \`visualDirection\` inside \`design-and-motion-catalog.json\` for the chosen preset (\`artMedium\`, \`lightingAndMood\`, \`recommendedStorySlots\`).
2. Compose every scene prompt by combining:
   - \`16:9 widescreen\` + the preset's \`artMedium\` & \`lightingAndMood\`
   - Exact slide content (\`title\`, \`subtitle\`, \`visualPrompt\`)
   - Deck color grading anchored to the theme \`background\`, \`primary\`, and \`accent\` hexes (keeping every slide cohesive)
   - Composition keeping the lower-left third darker/calm for lower-third caption legibility
   - Strict directive: **NO text, NO words, NO letters, NO logos, NO watermarks**
3. Save generated images (e.g. \`assets/scene-01.jpg\`) and attach \`layout: "story"\` + \`image: { src, kenBurns: "sail-out" | "zoom-in" | "sail-return", caption, letterbox: true }\`.`;

  switch (platform) {
    case 'chatgpt':
      return [
        {
          relativePath: 'CHATGPT_INSTRUCTIONS.md',
          content: `# Banana Slides Pro Skill — ChatGPT (Custom GPT / Projects / Code Interpreter)

You are a presentation architect powered by **banana-slides-cli** and **UI/UX Pro Max** design intelligence.
Because ChatGPT Code Interpreter runs Python offline (without \`npx\` internet access), follow this exact workflow:

## Workflow
1. Read the uploaded \`design-and-motion-catalog.json\` to pick the best motion preset, color palette, \`visualDirection\`, and slide layout mix for the user's topic (or synthesize custom motion parameters if the user requests a bespoke mood).
2. Plan a 6–12 slide narrative arc (max 4 bullets per slide, 6–8 words per headline, varied layouts: \`hero\`, \`story\`, \`metrics\`, \`cards\`, \`two-column\`, \`timeline\`, \`chart\`, \`comparison\`, \`quote\`, \`table\`, \`cta\`).
3. Ask whether the user wants:
   - **Editable PowerPoint (\`.pptx\`)** -> Run \`banana_pptx_helper.py\` inside Code Interpreter to build a real animated, Morph-parallax \`.pptx\` download link.
   - **Interactive HTML5 Slides (\`.html\`)** -> Generate a single-file self-contained HTML5 presentation with CSS 3D transitions, staggered element animations, Ken Burns story frames, and pointer parallax.
   - **DeckSpec JSON** -> Output clean JSON compatible with \`npx banana-slides-cli build deck.json --format both\`.

${visualStorytellingCatalogGuide}

## Available Curated Motion & Parallax Presets (${presetCount} Styles)
${motionTable}

## Custom User Prompts
If the user requests a style not listed above (e.g. "noir detective slow parallax" or "phong cách vũ trụ retro xoay 3D"), combine the closest base transition (\`morph\`, \`curtain\`, \`pageCurlDouble\`, \`cube\`, \`fade\`, \`zoom\`, \`wipe\`) with matching typography, palette contrast (>=4.5:1), and parallax velocity.
`,
        },
        {
          relativePath: 'banana_pptx_helper.py',
          content: buildChatGptPythonHelper(),
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'gemini':
      return [
        {
          relativePath: 'GEMINI_GEM_INSTRUCTIONS.md',
          content: `# Banana Slides Pro Skill — Google Gemini Gems & Canvas

You are an expert presentation designer using **banana-slides-cli** and **UI/UX Pro Max** design rules, optimized for **Google Gemini Canvas** live HTML5 rendering.

## Workflow for Gemini Canvas
1. Consult \`design-and-motion-catalog.json\` to select the ideal color system, typography hierarchy, slide strategy, \`visualDirection\`, and motion/parallax preset (or synthesize custom motion CSS from the user's prompt).
2. Always output a **single self-contained HTML5 file** (\`<!DOCTYPE html>...\`) with:
   - Zero external JS dependencies (inline CSS + inline JS + inline SVG charts) so Gemini Canvas renders immediately with zero broken imports.
   - True multi-layer pointer parallax (\`--px\`, \`--py\` across background, midground, foreground, accent layers) plus Ken Burns camera pans (\`kb-sail-out\`, \`kb-zoom-in\`, \`kb-sail-return\`) for \`story\` frames.
   - Keyboard navigation (\`ArrowRight\`, \`ArrowLeft\`, \`Space\`, \`N\` notes, \`O\` overview grid) + touch swipe + \`prefers-reduced-motion\` support.
3. Also provide a compact \`DeckSpec\` JSON block when the user asks to export to native PowerPoint via:
   \`\`\`bash
   npx banana-slides-cli build deck.json --format pptx --out ./output
   \`\`\`

${visualStorytellingCatalogGuide}

## Curated Motion, Transition & Parallax Presets (${presetCount} Styles)
${motionTable}
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'claude':
      return [
        {
          relativePath: 'SKILL.md',
          content: `---
name: banana-slides-cli
description: Generate animated, parallax-rich HTML5 & 100% editable native PowerPoint (.pptx) presentations using UI/UX Pro Max design intelligence via banana-slides-cli (no LLM API keys needed inside the tool).
---

# Banana Slides CLI Skill (Claude Code & Claude.ai)

Use this skill whenever the user asks to design, architect, or build a presentation deck in HTML5 or PowerPoint (\`.pptx\`) with curated or custom animations, scene transitions, cinematic storytelling scenes, and parallax effects.

## Mode A: Claude Code / Terminal Environment (Preferred)
1. Query UI/UX Pro Max design intelligence & visual direction:
   \`\`\`bash
   npx banana-slides-cli design-system "<topic or industry>" --slides 10 --motion "<preset or custom prompt>" --json
   npx banana-slides-cli search "<query>" --domain slide-layout --limit 5 --json
   npx banana-slides-cli motions resolve "<custom motion prompt>" --json
   \`\`\`
2. Write a validated \`deck.json\` following the \`DeckSpec\` schema (vary layouts across \`hero\`, \`story\`, \`metrics\`, \`cards\`, \`two-column\`, \`timeline\`, \`comparison\`, \`quote\`, \`chart\`, \`table\`, \`cta\`).
3. When using \`story\` or \`image\` slides, run \`npx banana-slides-cli visual-briefs deck.json --json\` to generate style- & palette-locked prompts before generating local images.
4. Validate & build both HTML5 and native editable PPTX (with OOXML transitions, Morph \`!!layer\` parallax, embedded images, and entrance animations):
   \`\`\`bash
   npx banana-slides-cli validate deck.json
   npx banana-slides-cli build deck.json --format both --out ./slides-output
   \`\`\`

${visualStorytellingCliGuide}

## Mode B: Claude.ai Interactive Artifacts (No Shell)
Render a single self-contained HTML5 Artifact using the palette, typography, \`visualDirection\`, transitions, and 4-layer parallax recipes from \`design-and-motion-catalog.json\`, and offer the exact \`deck.json\` + \`npx banana-slides-cli build\` command for native \`.pptx\` export.

## ${presetCount} Curated Motion & Parallax Styles (plus Custom Prompt Synthesis)
${motionTable}
`,
        },
        {
          relativePath: 'CLAUDE_ARTIFACTS_GUIDE.md',
          content: `# Claude.ai Artifacts Quick Guide

When running inside Claude.ai without terminal access:
1. Choose a preset from \`design-and-motion-catalog.json\` (or match the user's custom style prompt).
2. Emit a single self-contained HTML Artifact with inline CSS keyframes, inline SVG charts, keyboard navigation (\`ArrowLeft\` / \`ArrowRight\` / \`Space\`), speaker notes drawer (\`N\`), and pointer parallax.
3. Respect \`@media (prefers-reduced-motion: reduce)\` and WCAG AA contrast (>= 4.5:1).
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'manus':
      return [
        {
          relativePath: 'SKILL.md',
          content: `---
name: banana-slides-cli
description: Build animated HTML5 and 100% editable native PowerPoint (.pptx) decks on Manus Linux VM using banana-slides-cli and full UI/UX Pro Max design datasets.
---

# Banana Slides CLI Skill — Manus Agent Playbook

Manus runs in a full Linux VM with Node.js access. Always run \`banana-slides-cli\` directly via \`npx\` for deterministic, textbook-grade HTML5 & PPTX output!

## End-to-End Manus Execution Steps
\`\`\`bash
# 1. Synthesize UI/UX Pro Max design tokens, visualDirection & slide strategy
npx banana-slides-cli design-system "<user topic>" --slides 10 --motion "<preset or custom prompt>" --json > design-system.json

# 2. Scaffold or author deck.json using the recommended palette, typography, and varied layouts (including story slides)
npx banana-slides-cli init deck.json --preset tech --topic "<user topic>"

# 3. Compile style- & content-matched image briefs, generate images via Manus image tool, and save to suggestedAssetPath
npx banana-slides-cli visual-briefs deck.json --json > visual-briefs.json

# 4. Validate deck schema, local image paths, and accessibility guardrails
npx banana-slides-cli validate deck.json

# 5. Build both interactive HTML5 (self-contained base64 images + Ken Burns) + native animated/Morph-parallax PPTX
npx banana-slides-cli build deck.json --format both --out ./deliverables
\`\`\`

${visualStorytellingCliGuide}

## ${presetCount} Curated Motion & Parallax Styles
${motionTable}
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];

    case 'universal':
    default:
      return [
        {
          relativePath: 'SKILL.md',
          content: `---
name: banana-slides-cli
description: Universal AI Agent skill for banana-slides-cli — full UI/UX Pro Max knowledge base + ${presetCount}+ animated/parallax HTML5 & native PPTX deck generation with style-matched visual storytelling briefs.
---

# Banana Slides CLI — Universal Agent Skill

Compatible with Claude Code, Cursor, Windsurf, OpenCode, Codex, Manus, Gemini CLI, and Antigravity.

## Core Commands
- \`npx banana-slides-cli search "<query>" [--domain style|color|typography|slide-layout|slide-strategy|slide-chart|motion|ux|all] [--stack react|html-tailwind|...]\`
- \`npx banana-slides-cli design-system "<topic>" --slides 10 --motion "<preset-or-prompt>" --json\`
- \`npx banana-slides-cli visual-briefs deck.json [--all] [--motion <preset>] --json\`
- \`npx banana-slides-cli motions list\` / \`motions resolve "<custom prompt>"\`
- \`npx banana-slides-cli init deck.json --preset <preset> --topic "<topic>"\`
- \`npx banana-slides-cli validate deck.json\`
- \`npx banana-slides-cli build deck.json --format html|pptx|both --out ./dist-slides\`
- \`npx banana-slides-cli export-skill --platform chatgpt|gemini|claude|manus|all --out ./skills --zip\`

${visualStorytellingCliGuide}

## ${presetCount} Curated Motion & Parallax Styles
${motionTable}
`,
        },
        {
          relativePath: 'design-and-motion-catalog.json',
          content: catalogJson,
        },
      ];
  }
}
