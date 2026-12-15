/**
 * Offline Code Interpreter Python helper exported into ChatGPT skill bundles.
 * Fixes L16: supports chart (CategoryChartData), contrast-safe dark/light tables,
 * non-duplicate story with translucent dark XML scrim, hero, section, hero-metric,
 * callout, and diagram layouts.
 */
export function buildChatGptPythonHelper(): string {
  return `"""
banana_pptx_helper.py — Offline Code Interpreter helper exported by banana-slides-cli v1.3.0.
Allows ChatGPT Custom GPTs & Projects to build 100% editable animated/parallax PPTX files
using only built-in python-pptx + zipfile (no internet or npm required).
"""
from __future__ import annotations
import json
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE
from pptx.util import Inches, Pt


def hex_rgb(hex_color: str, fallback: str = "#38BDF8") -> RGBColor:
    m = re.search(r"#?([0-9a-fA-F]{6})", str(hex_color or ""))
    clean = m.group(1) if m else fallback.lstrip("#")
    return RGBColor(int(clean[0:2], 16), int(clean[2:4], 16), int(clean[4:6], 16))


def _luma(hex_color: str) -> float:
    m = re.search(r"#?([0-9a-fA-F]{6})", str(hex_color or ""))
    if not m:
        return 0.0
    v = int(m.group(1), 16)
    r, g, b = ((v >> 16) & 255) / 255.0, ((v >> 8) & 255) / 255.0, (v & 255) / 255.0
    def lin(c: float) -> float:
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def pick_on_color(bg_hex: str) -> RGBColor:
    l = _luma(bg_hex)
    white_cr = 1.05 / (l + 0.05)
    dark_cr = (l + 0.05) / 0.058
    return RGBColor(255, 255, 255) if white_cr >= dark_cr else RGBColor(9, 13, 22)


def strip_md(text: str) -> str:
    s = re.sub(r"\\*\\*([^*\\r\\n]+?)\\*\\*", r"\\1", str(text or ""))
    return re.sub(r"\`([^\`\\r\\n]+?)\`", r"\\1", s)


def _set_fill_alpha(shape, alpha_pct: int = 76) -> None:
    """Sets OOXML a:alpha (in thousandths of %) so story dark scrim lets photography breathe."""
    try:
        spPr = shape._element.spPr
        solidFill = spPr.find("{http://schemas.openxmlformats.org/drawingml/2006/main}solidFill")
        if solidFill is not None and len(solidFill) > 0:
            srgb = solidFill[0]
            alpha = ET.SubElement(srgb, "{http://schemas.openxmlformats.org/drawingml/2006/main}alpha")
            alpha.set("val", str(max(10, min(95, alpha_pct)) * 1000))
    except Exception:
        pass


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


def _add_card(slide, left, top, width, height, surface, border_col, lines, font_name="Segoe UI"):
    shape = slide.shapes.add_shape(5, Inches(left), Inches(top), Inches(width), Inches(height))
    shape.fill.solid()
    shape.fill.fore_color.rgb = surface
    shape.line.color.rgb = border_col
    tf = shape.text_frame
    tf.word_wrap = True
    for i, (text, size, bold, color) in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.text = strip_md(str(text))
        p.font.name = font_name
        p.font.size = Pt(size)
        p.font.bold = bold
        p.font.color.rgb = color
        p.space_after = Pt(6)
    return shape


def _add_header(slide, s, idx, text_col, muted_col, font_name="Segoe UI") -> float:
    title_box = slide.shapes.add_textbox(Inches(0.7), Inches(0.48), Inches(11.9), Inches(0.85))
    tf = title_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = strip_md(s.get("title", f"Slide {idx + 1}"))
    p.font.name = font_name
    p.font.size = Pt(28)
    p.font.bold = True
    p.font.color.rgb = text_col

    top_y = 1.42
    if s.get("subtitle"):
        sub_box = slide.shapes.add_textbox(Inches(0.7), Inches(1.28), Inches(11.9), Inches(0.55))
        stf = sub_box.text_frame
        stf.word_wrap = True
        sp = stf.paragraphs[0]
        sp.text = strip_md(s["subtitle"])
        sp.font.name = font_name
        sp.font.size = Pt(14.5)
        sp.font.color.rgb = muted_col
        top_y = 1.95
    return top_y


def build_deck_from_spec(spec: dict, output_path: str = "deck.pptx") -> str:
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]

    theme = spec.get("theme") or {}
    bg_hex = theme.get("background", "#080D1A")
    prim_hex = theme.get("primary", "#38BDF8")
    bg = hex_rgb(bg_hex, "#080D1A")
    surface = hex_rgb(theme.get("surface", "#111A2E"), "#111A2E")
    primary = hex_rgb(prim_hex, "#38BDF8")
    accent = hex_rgb(theme.get("accent", "#F59E0B"), "#F59E0B")
    text_col = hex_rgb(theme.get("text", "#F1F5F9"), "#F1F5F9")
    muted_col = hex_rgb(theme.get("muted", "#94A3B8"), "#94A3B8")
    on_primary = pick_on_color(prim_hex)
    sys_font = "Segoe UI"

    slides = spec.get("slides", [])
    total = max(1, len(slides))

    for idx, s in enumerate(slides):
        slide = prs.slides.add_slide(blank)
        fill = slide.background.fill
        fill.solid()
        fill.fore_color.rgb = bg

        bar = slide.shapes.add_shape(1, Inches(0), Inches(0), Inches(13.333 * (idx + 1) / total), Inches(0.08))
        bar.name = "!!parallax-accent-bar"
        bar.fill.solid()
        bar.fill.fore_color.rgb = primary
        bar.line.fill.background()

        layout = s.get("layout", "bullets")

        if layout == "hero":
            if s.get("kicker"):
                kbox = slide.shapes.add_textbox(Inches(1.0), Inches(1.75), Inches(11.333), Inches(0.38))
                kp = kbox.text_frame.paragraphs[0]
                kp.alignment = 2
                kp.text = s["kicker"].upper()
                kp.font.name = sys_font
                kp.font.size = Pt(13)
                kp.font.bold = True
                kp.font.color.rgb = accent
            tbox = slide.shapes.add_textbox(Inches(0.9), Inches(2.2), Inches(11.533), Inches(1.6))
            tbox.text_frame.word_wrap = True
            tp = tbox.text_frame.paragraphs[0]
            tp.alignment = 2
            tp.text = strip_md(s.get("title", f"Slide {idx + 1}"))
            tp.font.name = sys_font
            tp.font.size = Pt(40)
            tp.font.bold = True
            tp.font.color.rgb = text_col
            if s.get("subtitle"):
                sbox = slide.shapes.add_textbox(Inches(1.4), Inches(3.95), Inches(10.533), Inches(0.9))
                sbox.text_frame.word_wrap = True
                sp = sbox.text_frame.paragraphs[0]
                sp.alignment = 2
                sp.text = strip_md(s["subtitle"])
                sp.font.name = sys_font
                sp.font.size = Pt(17)
                sp.font.color.rgb = muted_col
            bullets = (s.get("bullets") or [])[:4]
            if bullets:
                pw = min(2.7, (11.9 - 0.2 * max(0, len(bullets) - 1)) / len(bullets))
                sx = (13.333 - (len(bullets) * pw + 0.2 * (len(bullets) - 1))) / 2
                for pi, b in enumerate(bullets):
                    _add_card(slide, sx + pi * (pw + 0.2), 5.15, pw, 0.55, surface, primary, [(b, 12, True, text_col)], sys_font)
        elif layout == "section":
            sbar = slide.shapes.add_shape(1, Inches(0.8), Inches(2.05), Inches(0.12), Inches(2.9))
            sbar.fill.solid()
            sbar.fill.fore_color.rgb = primary
            sbar.line.fill.background()
            if s.get("kicker"):
                kb = slide.shapes.add_textbox(Inches(1.15), Inches(2.05), Inches(11.3), Inches(0.36))
                kp = kb.text_frame.paragraphs[0]
                kp.text = s["kicker"].upper()
                kp.font.name = sys_font
                kp.font.size = Pt(12)
                kp.font.bold = True
                kp.font.color.rgb = accent
            tb = slide.shapes.add_textbox(Inches(1.15), Inches(2.5), Inches(11.3), Inches(1.5))
            tb.text_frame.word_wrap = True
            tp = tb.text_frame.paragraphs[0]
            tp.text = strip_md(s.get("title", ""))
            tp.font.name = sys_font
            tp.font.size = Pt(36)
            tp.font.bold = True
            tp.font.color.rgb = text_col
            if s.get("subtitle"):
                sb = slide.shapes.add_textbox(Inches(1.15), Inches(4.1), Inches(11.0), Inches(0.85))
                sb.text_frame.word_wrap = True
                sp = sb.text_frame.paragraphs[0]
                sp.text = strip_md(s["subtitle"])
                sp.font.name = sys_font
                sp.font.size = Pt(16)
                sp.font.color.rgb = muted_col
        elif layout == "story":
            img_info = s.get("image") or {}
            img_src = str(img_info.get("src") or "").strip()
            has_img = bool(img_src and Path(img_src).is_file())
            if has_img:
                slide.shapes.add_picture(img_src, Inches(0), Inches(0), width=Inches(13.333), height=Inches(7.5))
                scrim = slide.shapes.add_shape(1, Inches(0), Inches(3.75), Inches(13.333), Inches(3.75))
                scrim.fill.solid()
                scrim.fill.fore_color.rgb = RGBColor(8, 6, 4)
                scrim.line.fill.background()
                _set_fill_alpha(scrim, 78)
            st_text = RGBColor(250, 245, 234) if has_img else text_col
            st_sub = RGBColor(244, 236, 221) if has_img else muted_col
            cursor_y = 4.15 if has_img else 1.8
            if img_info.get("caption"):
                cap_txt = str(img_info["caption"]).upper()
                cap_w = min(11.9, max(2.2, len(cap_txt) * 0.12 + 0.6))
                _add_card(slide, 0.7, cursor_y, cap_w, 0.36, RGBColor(14, 11, 8), primary, [(cap_txt, 10, True, RGBColor(250, 245, 234))], sys_font)
                cursor_y += 0.44
            tbox = slide.shapes.add_textbox(Inches(0.7), Inches(cursor_y), Inches(11.9), Inches(1.0))
            tbox.text_frame.word_wrap = True
            tp = tbox.text_frame.paragraphs[0]
            tp.text = strip_md(s.get("title", ""))
            tp.font.name = sys_font
            tp.font.size = Pt(32)
            tp.font.bold = True
            tp.font.color.rgb = st_text
            if s.get("subtitle"):
                sbox = slide.shapes.add_textbox(Inches(0.7), Inches(cursor_y + 0.95), Inches(11.5), Inches(1.0))
                sbox.text_frame.word_wrap = True
                sp = sbox.text_frame.paragraphs[0]
                sp.text = strip_md(s["subtitle"])
                sp.font.name = sys_font
                sp.font.size = Pt(15.5)
                sp.font.color.rgb = st_sub
        else:
            top_y = _add_header(slide, s, idx, text_col, muted_col, sys_font)
            if layout == "metrics" and s.get("metrics"):
                items = s["metrics"][:4]
                gap = 0.25
                card_w = (11.9 - gap * (len(items) - 1)) / len(items)
                for i, m in enumerate(items):
                    lines = [(m.get("value", ""), 32, True, primary), (m.get("label", ""), 14, True, text_col)]
                    if m.get("delta"):
                        lines.append((m["delta"], 12, True, accent))
                    _add_card(slide, 0.7 + i * (card_w + gap), top_y + 0.25, card_w, 3.2, surface, primary, lines, sys_font)
            elif layout == "hero-metric" and (s.get("heroMetric") or s.get("metrics")):
                hm = s.get("heroMetric") or s["metrics"][0]
                lines = [(hm.get("value", ""), 48, True, primary), (hm.get("label", ""), 16, True, text_col)]
                if hm.get("delta"):
                    lines.append((hm["delta"], 12.5, True, accent))
                _add_card(slide, 0.7, top_y + 0.15, 4.8, 4.4, surface, primary, lines, sys_font)
                nbox = slide.shapes.add_textbox(Inches(5.85), Inches(top_y + 0.25), Inches(6.75), Inches(4.2))
                ntf = nbox.text_frame
                ntf.word_wrap = True
                p_idx = 0
                if hm.get("context"):
                    np = ntf.paragraphs[0]
                    np.text = strip_md(hm["context"])
                    np.font.name = sys_font
                    np.font.size = Pt(15)
                    np.font.color.rgb = text_col
                    np.space_after = Pt(10)
                    p_idx = 1
                for pt in hm.get("points") or s.get("bullets") or []:
                    np = ntf.paragraphs[0] if p_idx == 0 else ntf.add_paragraph()
                    np.text = f"• {strip_md(pt)}"
                    np.font.name = sys_font
                    np.font.size = Pt(13.5)
                    np.font.color.rgb = muted_col
                    np.space_after = Pt(8)
                    p_idx += 1
            elif layout == "callout":
                bullets = (s.get("bullets") or [])[:6]
                if bullets:
                    bbox = slide.shapes.add_textbox(Inches(0.7), Inches(top_y + 0.1), Inches(7.1), Inches(4.6))
                    btf = bbox.text_frame
                    btf.word_wrap = True
                    for bi, b in enumerate(bullets):
                        bp = btf.paragraphs[0] if bi == 0 else btf.add_paragraph()
                        bp.text = f"• {strip_md(b)}"
                        bp.font.name = sys_font
                        bp.font.size = Pt(14.5)
                        bp.font.color.rgb = text_col
                        bp.space_after = Pt(10)
                c = s.get("callout") or {"heading": "Takeaway", "body": s.get("title", "")}
                clines = []
                if c.get("heading"):
                    clines.append((str(c["heading"]).upper(), 11.5, True, primary))
                clines.append((c.get("body", ""), 14, False, text_col))
                for pt in c.get("points") or []:
                    clines.append((f"• {pt}", 12.5, False, muted_col))
                _add_card(slide, 8.1, top_y + 0.1, 4.5, 4.5, surface, primary, clines, sys_font)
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
                    _add_card(slide, 0.7 + col * (card_w + gap), top_y + row * (card_h + gap), card_w, card_h, surface, primary, lines, sys_font)
            elif layout == "timeline" and s.get("timeline"):
                items = s["timeline"][:5]
                gap = 0.2
                card_w = (11.9 - gap * (len(items) - 1)) / len(items)
                for i, step in enumerate(items):
                    lines = [(step.get("period", f"0{i + 1}"), 12, True, accent), (step.get("title", ""), 15, True, text_col)]
                    if step.get("detail"):
                        lines.append((step["detail"], 12, False, muted_col))
                    _add_card(slide, 0.7 + i * (card_w + gap), top_y + 0.2, card_w, 3.8, surface, primary, lines, sys_font)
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
                    _add_card(slide, 0.7 + i * (col_w + 0.35), top_y, col_w, 4.6, surface, muted_col, lines, sys_font)
            elif layout == "comparison" and s.get("comparison"):
                items = s["comparison"][:3]
                gap = 0.28
                col_w = (11.9 - gap * (len(items) - 1)) / len(items)
                for i, col in enumerate(items):
                    border = primary if col.get("highlight") else muted_col
                    lines = [(col.get("heading", ""), 17, True, primary if col.get("highlight") else text_col)]
                    for pt in col.get("points") or []:
                        lines.append((f"• {pt}", 13, False, text_col))
                    _add_card(slide, 0.7 + i * (col_w + gap), top_y, col_w, 4.6, surface, border, lines, sys_font)
            elif layout == "quote" and s.get("quote"):
                q = s["quote"]
                lines = [(f'"{q.get("text", "")}"', 22, False, text_col)]
                if q.get("author"):
                    role = f", {q['role']}" if q.get("role") else ""
                    lines.append((f"— {q['author']}{role}", 14, True, accent))
                _add_card(slide, 1.0, top_y + 0.3, 11.3, 3.8, surface, primary, lines, sys_font)
            elif layout == "chart" and s.get("chart"):
                ch = s["chart"]
                ctype_map = {
                    "bar": XL_CHART_TYPE.COLUMN_CLUSTERED,
                    "line": XL_CHART_TYPE.LINE_MARKERS,
                    "pie": XL_CHART_TYPE.PIE,
                    "donut": XL_CHART_TYPE.DOUGHNUT,
                }
                chart_type = ctype_map.get(ch.get("type", "bar"), XL_CHART_TYPE.COLUMN_CLUSTERED)
                cdata = CategoryChartData()
                labels = ch.get("labels") or []
                cdata.categories = labels
                for sr in ch.get("series") or []:
                    vals = sr.get("values") or []
                    aligned = [vals[i] if i < len(vals) else None for i in range(len(labels))]
                    if ch.get("type") in ("pie", "donut"):
                        aligned = [max(0, v) if isinstance(v, (int, float)) else 0 for v in aligned]
                    cdata.add_series(sr.get("name", "Series"), aligned)
                has_b = bool(s.get("bullets"))
                cw = 7.6 if has_b else 11.9
                cframe = slide.shapes.add_chart(chart_type, Inches(0.7), Inches(top_y), Inches(cw), Inches(4.7), cdata)
                chart_obj = cframe.chart
                chart_obj.has_legend = len(ch.get("series") or []) > 1 or ch.get("type") in ("pie", "donut")
                if ch.get("title"):
                    chart_obj.has_title = True
                    chart_obj.chart_title.text_frame.text = ch["title"]
                if has_b:
                    notes_lines = [("Key Takeaways", 14, True, primary)] + [(f"• {b}", 12.5, False, text_col) for b in s["bullets"][:4]]
                    _add_card(slide, 8.6, top_y, 4.0, 4.7, surface, primary, notes_lines, sys_font)
            elif layout == "table" and s.get("table"):
                tbl = s["table"]
                headers = tbl.get("headers") or []
                rows_data = (tbl.get("rows") or [])[:10]
                if headers:
                    cols = len(headers)
                    row_h_est = min(0.52, max(0.32, 4.6 / (len(rows_data) + 1)))
                    tshape = slide.shapes.add_table(len(rows_data) + 1, cols, Inches(0.7), Inches(top_y), Inches(11.9), Inches(row_h_est * (len(rows_data) + 1)))
                    table = tshape.table
                    for ci, h in enumerate(headers):
                        cell = table.cell(0, ci)
                        cell.text = str(h)
                        cell.fill.solid()
                        cell.fill.fore_color.rgb = primary
                        for p in cell.text_frame.paragraphs:
                            p.font.name = sys_font
                            p.font.size = Pt(11.5)
                            p.font.bold = True
                            p.font.color.rgb = on_primary
                    for ri, row in enumerate(rows_data):
                        for ci in range(cols):
                            cell = table.cell(ri + 1, ci)
                            raw_c = row[ci] if ci < len(row) else ""
                            tone = raw_c.get("tone", "default") if isinstance(raw_c, dict) else "default"
                            ctext = raw_c.get("text", "") if isinstance(raw_c, dict) else str(raw_c)
                            cfill = surface
                            ctext_col = text_col
                            if tone == "ok":
                                cfill, ctext_col = RGBColor(220, 252, 231), RGBColor(22, 101, 52)
                            elif tone == "warn":
                                cfill, ctext_col = RGBColor(254, 243, 199), RGBColor(146, 64, 14)
                            elif tone == "risk":
                                cfill, ctext_col = RGBColor(254, 226, 226), RGBColor(153, 27, 27)
                            cell.text = strip_md(ctext)
                            cell.fill.solid()
                            cell.fill.fore_color.rgb = cfill
                            for p in cell.text_frame.paragraphs:
                                p.font.name = sys_font
                                p.font.size = Pt(10.5 if len(rows_data) > 6 else 11.5)
                                p.font.bold = isinstance(raw_c, dict) and (raw_c.get("bold") or tone != "default")
                                p.font.color.rgb = ctext_col
            elif layout == "diagram" and s.get("diagram"):
                diag = s["diagram"]
                mode = diag.get("mode", "tactile")
                items = []
                tac = diag.get("tactile") or {}
                iso = diag.get("isometric") or {}
                s3d = diag.get("scene3d") or {}
                for stp in (tac.get("strips") or [])[:2]:
                    for itm in (stp.get("items") or [])[:4]:
                        items.append((itm.get("key", itm.get("id", "Key")), stp.get("eyebrow", "Switchboard strip")))
                for n in (tac.get("nodes") or [])[:6]:
                    items.append((n.get("value", n.get("id", "Node")), n.get("sublabel", "Stage node")))
                for t in (tac.get("tracks") or [])[:2]:
                    for tl in (t.get("tiles") or [])[:4]:
                        items.append((tl.get("key", tl.get("id", "Tile")), tl.get("sublabel", "Track slot")))
                for tier in (iso.get("tiers") or [])[:2]:
                    items.append((tier.get("label", tier.get("id", "Tier")), "Isometric tier"))
                for h in (iso.get("hubs") or []) + (iso.get("blades") or []) + (iso.get("wafers") or []) + (iso.get("valves") or []) + (iso.get("vaults") or []):
                    items.append((h.get("label", h.get("id", "Unit")), "Isometric rig"))
                for p3 in (s3d.get("parts") or [])[:6]:
                    items.append((p3.get("label", p3.get("id", "Part")), f"3D {p3.get('type', 'part')}"))
                if not items:
                    items = [(s.get("title", "Diagram"), f"Mode: {mode}")]
                items = items[:6]
                cols = len(items) if len(items) <= 2 else (2 if len(items) == 4 else 3)
                rows = (len(items) + cols - 1) // cols
                gap = 0.25
                card_w = (11.9 - gap * (cols - 1)) / cols
                card_h = (6.3 - top_y - gap * (rows - 1)) / rows
                for i, (lbl, sub) in enumerate(items):
                    col, row = i % cols, i // cols
                    _add_card(slide, 0.7 + col * (card_w + gap), top_y + row * (card_h + gap), card_w, card_h, surface, primary, [(lbl, 15, True, text_col), (sub, 11, False, muted_col)], sys_font)
                steps = diag.get("steps") or []
                if steps:
                    clean_steps = [re.sub(r"^\\d+\\.\\s*", "", str(st.get("label", ""))) for st in steps[:7]]
                    summary = " | ".join([f"{i + 1}. {lbl}" for i, lbl in enumerate(clean_steps)])
                    sbox = slide.shapes.add_textbox(Inches(0.7), Inches(6.45), Inches(11.9), Inches(0.45))
                    sp = sbox.text_frame.paragraphs[0]
                    sp.text = summary
                    sp.font.name = sys_font
                    sp.font.size = Pt(10.5)
                    sp.font.color.rgb = accent
            elif layout == "cta" and s.get("cta"):
                cta = s["cta"]
                label = str(cta.get("label", "Get Started"))
                bw = min(10.5, max(4.6, len(label) * 0.145 + 0.9))
                _add_card(slide, (13.333 - bw) / 2, top_y + 1.0, bw, 1.0, primary, primary, [(label, 18, True, on_primary)], sys_font)
                meta = " • ".join([v for v in [cta.get("url"), cta.get("note")] if v])
                if meta:
                    mbox = slide.shapes.add_textbox(Inches(1.0), Inches(top_y + 2.25), Inches(11.3), Inches(0.5))
                    mp = mbox.text_frame.paragraphs[0]
                    mp.alignment = 2
                    mp.text = meta
                    mp.font.name = sys_font
                    mp.font.size = Pt(13)
                    mp.font.color.rgb = accent
            else:
                bullets = s.get("bullets") or []
                if bullets:
                    body = slide.shapes.add_textbox(Inches(0.8), Inches(top_y + 0.1), Inches(11.7), Inches(4.8))
                    btf = body.text_frame
                    btf.word_wrap = True
                    for bi, item in enumerate(bullets[:6]):
                        bp = btf.paragraphs[0] if bi == 0 else btf.add_paragraph()
                        bp.text = f"• {strip_md(item)}"
                        bp.font.name = sys_font
                        bp.font.size = Pt(16.5 if len(bullets) <= 4 else 14.5)
                        bp.font.color.rgb = text_col
                        bp.space_after = Pt(10)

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
            {"title": "Executive Overview", "subtitle": "Generated offline with Banana Slides helper", "bullets": ["**UI/UX Pro Max** palette tokens", "Morph parallax layers", "100% editable shapes"]},
            {"title": "Next Milestones", "bullets": ["Export HTML5 or PPTX", "Customize any motion style"]},
        ],
    }
    print("Created:", build_deck_from_spec(sample, "sample.pptx"))
`;
}
