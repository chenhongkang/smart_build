"""离线检查悟空页面导出包，并生成仅修改页面名称的测试包。"""

import argparse
import json
import re
import zipfile
from pathlib import Path, PurePosixPath


class ProbeError(ValueError):
    """导出包未通过离线检查。"""


def _read_json(archive, name):
    try:
        return json.loads(archive.read(name).decode("utf-8-sig"))
    except (UnicodeDecodeError, json.JSONDecodeError, KeyError) as error:
        raise ProbeError(f"无法读取 JSON：{name}") from error


def _inspect(archive):
    entries = archive.infolist()
    if len(entries) > 500 or sum(item.file_size for item in entries) > 100 * 1024 * 1024:
        raise ProbeError("压缩包超过离线探针的大小限制")
    names = [item.filename for item in entries]
    if len(names) != len(set(names)):
        raise ProbeError("压缩包含重复路径")
    for name in names:
        parts = PurePosixPath(name.replace("\\", "/")).parts
        if not name or name.startswith(("/", "\\")) or ".." in parts or re.match(r"^[a-zA-Z]:", name):
            raise ProbeError(f"压缩包存在不安全路径：{name}")
    if archive.testzip() is not None:
        raise ProbeError("ZIP 校验失败")
    page_files = [name for name in names if name.startswith("pageJson/") and name.endswith(".json")]
    if not page_files:
        raise ProbeError("缺少 pageJson 页面文件")
    card_list_path = "cardListJson/cardList.json"
    if card_list_path not in names:
        raise ProbeError("缺少 cardListJson/cardList.json 组件清单")
    cards = _read_json(archive, card_list_path)
    if not isinstance(cards, list):
        raise ProbeError("组件清单必须是数组")
    versions = set()
    for card in cards:
        if not isinstance(card, dict) or not card.get("code") or not card.get("version"):
            raise ProbeError("组件清单缺少编码或版本")
        versions.add((card["code"], card["version"]))
        prefix = f"card/{card['code']}/{card['version']}/"
        if not any(name.startswith(prefix) and not name.endswith("/") for name in names):
            raise ProbeError(f"缺少组件资源：{card['code']} {card['version']}")
    pages = []
    for filename in page_files:
        model = _read_json(archive, filename)
        if not isinstance(model, dict) or not isinstance(model.get("page"), dict):
            raise ProbeError("页面 JSON 缺少 page 对象")
        page = model["page"]
        if not page.get("id") or not page.get("name") or not filename.endswith(f"_{page['id']}.json"):
            raise ProbeError("页面 ID、名称或文件名不符合导出格式")
        instances = model.get("pageCardList")
        page_cards = model.get("cardList")
        data = model.get("cardDataList")
        if not all(isinstance(items, list) for items in (instances, page_cards, data)):
            raise ProbeError("页面缺少组件实例、组件或数据列表")
        if {(card.get("code"), card.get("version")) for card in page_cards} != versions:
            raise ProbeError("页面组件列表与组件清单不一致")
        card_ids = {card.get("id") for card in page_cards}
        data_ids = {item.get("id") for item in data}
        for instance in instances:
            if instance.get("cardId") not in card_ids:
                raise ProbeError("页面存在未解析的组件引用")
            if instance.get("dataId") is not None and instance["dataId"] not in data_ids:
                raise ProbeError("页面存在未解析的数据引用")
        pages.append({"file": filename, "size": [page.get("width"), page.get("height")],
                      "instance_count": len(instances)})
    return {"status": "ok", "page_count": len(pages), "pages": pages,
            "components": [{"code": code, "version": version} for code, version in sorted(versions)],
            "warnings": ["静态检查不代表已完成平台导入、编辑器保存或渲染验证"]}


def inspect_archive(source):
    try:
        with zipfile.ZipFile(source) as archive:
            return _inspect(archive)
    except (OSError, zipfile.BadZipFile, RuntimeError) as error:
        raise ProbeError(f"无法检查 ZIP：{error}") from error


def create_renamed_archive(source, output, new_name):
    source, output = Path(source), Path(output)
    if not new_name or not new_name.strip() or len(new_name) > 100:
        raise ProbeError("新页面名称必须为 1～100 个字符")
    if source.resolve() == output.resolve() or output.exists():
        raise ProbeError("输出文件已存在或与输入相同，禁止覆盖")
    try:
        with zipfile.ZipFile(source) as original:
            report = _inspect(original)
            if report["page_count"] != 1:
                raise ProbeError("仅支持单页导出包的名称修改")
            filename = report["pages"][0]["file"]
            page = _read_json(original, filename)
            page["page"]["name"] = new_name.strip()
            with zipfile.ZipFile(output, "x") as generated:
                for item in original.infolist():
                    contents = (json.dumps(page, ensure_ascii=False).encode("utf-8")
                                if item.filename == filename else original.read(item))
                    generated.writestr(item, contents)
        return inspect_archive(output)
    except (OSError, zipfile.BadZipFile, RuntimeError) as error:
        raise ProbeError(f"无法生成测试 ZIP：{error}") from error


def main():
    parser = argparse.ArgumentParser(description="离线检查页面导出包并制作重命名测试包")
    parser.add_argument("source", type=Path, help="平台导出的原始 ZIP")
    parser.add_argument("--output", type=Path, help="新测试 ZIP 路径")
    parser.add_argument("--name", help="测试包中的新页面名称")
    parser.add_argument("--report", type=Path, help="结构检查报告 JSON 路径")
    args = parser.parse_args()
    if bool(args.output) != bool(args.name):
        parser.error("--output 与 --name 必须同时使用")
    if args.report and (args.report.exists() or args.report == args.output):
        parser.error("报告路径已存在或与输出 ZIP 相同")
    try:
        result = (create_renamed_archive(args.source, args.output, args.name)
                  if args.output else inspect_archive(args.source))
        if args.report:
            args.report.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except ProbeError as error:
        parser.exit(1, f"检查失败：{error}\n")


if __name__ == "__main__":
    main()
