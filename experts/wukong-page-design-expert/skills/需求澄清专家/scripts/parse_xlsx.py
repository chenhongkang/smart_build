#!/usr/bin/env python3
"""Parse an Excel (.xlsx) data inventory and dump field structure to JSON.

Usage:
    python parse_xlsx.py <file.xlsx> [--out result.json]

Reads structure only: sheet roles, headers, inferred field types, enum values,
time / region / status candidates. Does not interpret business meaning.
"""

import argparse
import json
import re
import sys
from datetime import date, datetime
from pathlib import Path

try:
    from openpyxl import load_workbook
except ImportError:
    sys.exit("openpyxl is required: pip install openpyxl")

MAX_ROWS = 2000
SAMPLE_ROWS = 40
MAX_ENUM = 15

SHEET_ROLE_HINTS = {
    "主表": ["主表", "全量", "台账", "清单", "总表"],
    "明细": ["明细", "detail", "记录", "流水"],
    "字典": ["字典", "枚举", "码表", "对照"],
    "说明": ["说明", "readme", "备注", "填写"],
}

TIME_HINTS = ["时间", "日期", "年月", "date", "time", "更新"]
REGION_HINTS = ["省", "市", "区", "县", "街道", "区域", "镇", "乡", "网格", "region", "area"]
STATUS_HINTS = ["状态", "status", "级别", "等级", "类型", "类别"]
COORD_HINTS = ["经度", "纬度", "lng", "lat", "lon", "坐标"]


def normalize(value):
    if value is None:
        return ""
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return str(value).strip()


def detect_sheet_role(name, headers):
    lowered = (name or "").lower()
    for role, hints in SHEET_ROLE_HINTS.items():
        if any(hint.lower() in lowered for hint in hints):
            return role
    joined = " ".join(headers).lower()
    if any(hint.lower() in joined for hint in SHEET_ROLE_HINTS["字典"]):
        return "字典"
    return "主表"


def infer_type(samples):
    clean = [s for s in samples if s != ""]
    if not clean:
        return "空"
    numeric = 0
    for value in clean:
        try:
            float(value.replace(",", ""))
            numeric += 1
        except ValueError:
            pass
    if numeric == len(clean):
        return "数值"
    if numeric >= len(clean) * 0.8:
        return "数值(含脏值)"
    if any(re.match(r"^\d{4}-\d{2}-\d{2}", v) for v in clean):
        return "日期"
    return "文本"


def column_profile(header, samples):
    enum = []
    unique = []
    for value in samples:
        if value == "":
            continue
        if value not in unique:
            unique.append(value)
    type_name = infer_type(samples)
    if type_name in ("文本", "日期") and 1 < len(unique) <= MAX_ENUM:
        enum = unique[:MAX_ENUM]

    lowered = (header or "").lower()
    flags = []
    if any(hint.lower() in lowered for hint in TIME_HINTS):
        flags.append("时间候选")
    if any(hint.lower() in lowered for hint in REGION_HINTS):
        flags.append("区域候选")
    if any(hint.lower() in lowered for hint in STATUS_HINTS):
        flags.append("状态候选")
    if any(hint.lower() in lowered for hint in COORD_HINTS):
        flags.append("坐标候选")

    return {
        "name": header,
        "type": type_name,
        "enum": enum,
        "samples": samples[:5],
        "missing": sum(1 for s in samples if s == ""),
        "flags": flags,
    }


def parse_sheet(worksheet):
    rows = []
    for index, row in enumerate(worksheet.iter_rows(values_only=True)):
        if index >= MAX_ROWS:
            break
        values = [normalize(cell) for cell in row]
        if any(values):
            rows.append(values)
    if not rows:
        return None

    header = rows[0]
    body = rows[1:]
    width = len(header)

    columns = []
    for col_index in range(width):
        name = header[col_index] or ("列%d" % (col_index + 1))
        samples = []
        for row in body[:SAMPLE_ROWS]:
            samples.append(row[col_index] if col_index < len(row) else "")
        columns.append(column_profile(name, samples))

    merged = [str(rng) for rng in worksheet.merged_cells.ranges][:20]
    role = detect_sheet_role(worksheet.title, [c["name"] for c in columns])

    return {
        "name": worksheet.title,
        "role": role,
        "row_count": len(body),
        "col_count": width,
        "merged_ranges": merged,
        "columns": columns,
        "notes": build_notes(columns, merged, role),
    }


def build_notes(columns, merged, role="主表"):
    notes = []
    if merged:
        notes.append("存在合并单元格，首行可能为空值，需按上一行回填后判断")
    dirty = [c["name"] for c in columns if c["type"] == "数值(含脏值)"]
    if dirty:
        notes.append("以下列混有数字与文字，说明未清洗，标待确认: " + ", ".join(dirty))
    coord = [c["name"] for c in columns if "坐标候选" in c["flags"]]
    if coord:
        notes.append("坐标列存在，必须确认坐标系(WGS84/GCJ02/BD09): " + ", ".join(coord))
    if role in ("字典", "说明"):
        notes.append("本表为%s表，不参与指标统计" % role)
        return notes
    if not any("时间候选" in c["flags"] for c in columns):
        notes.append("未发现时间字段，统计时间窗口需向业务确认")
    if not any("区域候选" in c["flags"] for c in columns):
        notes.append("未发现区域字段，地图着色与排行分组需补充")
    return notes


def parse_xlsx(path):
    workbook = load_workbook(str(path), data_only=True)
    sheets = []
    for worksheet in workbook.worksheets:
        sheet = parse_sheet(worksheet)
        if sheet:
            sheets.append(sheet)
    workbook.close()

    return {
        "file": str(path),
        "type": "xlsx",
        "size_bytes": path.stat().st_size,
        "sheet_count": len(sheets),
        "sheets": sheets,
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("file")
    parser.add_argument("--out", default="")
    args = parser.parse_args()

    path = Path(args.file)
    if not path.exists():
        sys.exit("file not found: %s" % path)
    if path.suffix.lower() in (".xls",):
        sys.exit("legacy .xls is not supported, please save as .xlsx first")

    result = parse_xlsx(path)
    payload = json.dumps(result, ensure_ascii=False, indent=2)

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(payload, encoding="utf-8")
        total_cols = sum(len(s["columns"]) for s in result["sheets"])
        print("OK sheets=%d columns=%d -> %s" % (result["sheet_count"], total_cols, out_path))
    else:
        sys.stdout.reconfigure(encoding="utf-8")
        print(payload)


if __name__ == "__main__":
    main()
