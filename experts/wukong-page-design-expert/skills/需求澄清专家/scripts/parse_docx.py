#!/usr/bin/env python3
"""Parse a Word (.docx) design document and dump structured extraction to JSON.

Usage:
    python parse_docx.py <file.docx> [--out result.json]

Only extracts structure (headings, paragraphs, tables, keyword sections).
Business judgement (KPI definitions, thresholds) must be confirmed by a human.
"""

import argparse
import json
import re
import sys
from pathlib import Path

try:
    from docx import Document
except ImportError:
    sys.exit("python-docx is required: pip install python-docx")

KEYWORD_SECTIONS = {
    "业务背景": ["背景", "现状", "问题", "痛点", "why"],
    "建设目标": ["目标", "目的", "成效", "预期", "要求达到"],
    "使用场景": ["场景", "值班", "巡查", "应急", "演示", "使用方式"],
    "流程说明": ["流程", "环节", "步骤", "流转", "处置过程"],
    "角色权限": ["角色", "权限", "职责", "岗位", "可见范围"],
    "规则说明": ["规则", "算法", "计算", "判定", "口径", "统计"],
    "告警定义": ["告警", "报警", "预警", "阈值", "分级", "触发"],
    "指标相关": ["指标", "数量", "总量", "率", "同比", "环比"],
}

SENTENCE_SPLIT = re.compile(r"[。;；\n]+")


def is_heading(paragraph):
    style = (paragraph.style.name or "").lower()
    if style.startswith("heading") or "标题" in style:
        return True
    return False


def heading_level(paragraph):
    style = (paragraph.style.name or "").lower()
    match = re.search(r"(\d+)", style)
    if "标题" in style or style.startswith("heading"):
        return int(match.group(1)) if match else 1
    return 0


def parse_tables(document):
    tables = []
    for index, table in enumerate(document.tables):
        rows = []
        for row in table.rows[:60]:
            cells = []
            seen = set()
            for cell in row.cells:
                key = id(cell._tc)
                if key in seen:
                    cells.append("")
                    continue
                seen.add(key)
                cells.append(cell.text.strip().replace("\n", " / "))
            rows.append(cells)
        tables.append({
            "index": index,
            "row_count": len(table.rows),
            "col_count": len(table.columns),
            "rows": rows,
        })
    return tables


def collect_blocks(document):
    """Group body paragraphs under their nearest heading, preserving order."""
    blocks = []
    current = {"heading": "", "level": 0, "paragraphs": []}
    for paragraph in document.paragraphs:
        text = paragraph.text.strip()
        if not text:
            continue
        if is_heading(paragraph):
            if current["paragraphs"] or current["heading"]:
                blocks.append(current)
            current = {
                "heading": text,
                "level": heading_level(paragraph),
                "paragraphs": [],
            }
        else:
            current["paragraphs"].append(text)
    if current["paragraphs"] or current["heading"]:
        blocks.append(current)
    return blocks


def match_section_name(heading_text):
    """Pick the section whose keyword appears earliest in the heading.

    '告警规则' contains both '告警' and '规则'; earliest-position wins so it
    lands in 告警定义 instead of 规则说明.
    """
    lowered = (heading_text or "").lower()
    best_name = ""
    best_pos = None
    best_len = 0
    for name, keywords in KEYWORD_SECTIONS.items():
        for word in keywords:
            pos = lowered.find(word.lower())
            if pos < 0:
                continue
            if best_pos is None or pos < best_pos or (pos == best_pos and len(word) > best_len):
                best_name = name
                best_pos = pos
                best_len = len(word)
    return best_name


def build_sections(blocks):
    """Heading-driven sectioning; falls back to keyword scan when no headings exist."""
    sections = {}
    has_heading = any(block["heading"] for block in blocks)

    if has_heading:
        for block in blocks:
            name = match_section_name(block["heading"])
            if not name:
                continue
            bucket = sections.setdefault(name, [])
            bucket.append("[%s] %s" % (block["heading"], "；".join(block["paragraphs"]) if block["paragraphs"] else "(本节无正文)"))
        return {key: value[:20] for key, value in sections.items()}

    for name, keywords in KEYWORD_SECTIONS.items():
        hits = []
        for block in blocks:
            for text in block["paragraphs"]:
                lowered = text.lower()
                if any(word.lower() in lowered for word in keywords):
                    for sentence in SENTENCE_SPLIT.split(text):
                        sentence = sentence.strip()
                        if sentence and any(word.lower() in sentence.lower() for word in keywords):
                            hits.append(sentence)
        if hits:
            sections[name] = hits[:30]
    return sections


def parse_docx(path):
    document = Document(str(path))
    blocks = collect_blocks(document)
    headings = [
        {"level": block["level"], "text": block["heading"]}
        for block in blocks
        if block["heading"]
    ]
    paragraphs = [text for block in blocks for text in block["paragraphs"]]
    sections = build_sections(blocks)

    planned = [p for p in paragraphs if re.search(r"(预计|拟|后续|计划中|待定)", p)]

    return {
        "file": str(path),
        "type": "docx",
        "size_bytes": path.stat().st_size,
        "stats": {
            "headings": len(headings),
            "paragraphs": len(paragraphs),
            "tables": len(document.tables),
            "chars": sum(len(p) for p in paragraphs),
        },
        "headings": headings,
        "section_blocks": [
            {
                "heading": block["heading"],
                "level": block["level"],
                "paragraph_count": len(block["paragraphs"]),
            }
            for block in blocks
        ],
        "sections": sections,
        "tables": parse_tables(document),
        "planned_items": planned[:30],
        "notes": [
            "示例数字不算口径，不要抽成指标",
            "预计/拟/后续属于规划内容，标建议字段不标已确认",
            "口径以资料原文为准，不改写",
        ],
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("file")
    parser.add_argument("--out", default="")
    args = parser.parse_args()

    path = Path(args.file)
    if not path.exists():
        sys.exit("file not found: %s" % path)
    if path.suffix.lower() == ".doc":
        sys.exit("legacy .doc is not supported, please convert to .docx first")

    result = parse_docx(path)
    payload = json.dumps(result, ensure_ascii=False, indent=2)

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(payload, encoding="utf-8")
        print("OK headings=%d paragraphs=%d tables=%d -> %s" % (
            result["stats"]["headings"],
            result["stats"]["paragraphs"],
            result["stats"]["tables"],
            out_path,
        ))
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(payload)


if __name__ == "__main__":
    main()
