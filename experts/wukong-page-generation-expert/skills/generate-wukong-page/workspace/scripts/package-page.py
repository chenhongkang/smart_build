"""从页面清单和已封装组件 ZIP 生成本地悟空页面 ZIP，不连接平台。"""
import argparse
import copy
import json
import re
import uuid
import zipfile
from pathlib import Path

CODE = re.compile(r"[A-Z][A-Za-z0-9]*\Z")
VERSION = re.compile(r"v\d+\.\d+\.\d+\Z")
MODEL_ARRAYS = ("pageLayerList", "layerMenuList", "layerMenuRelationList", "interactionList",
                "labelList", "pageAiConfigList", "pageAiCustomInteractList")


def encode(data):
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def page_style(page_id, width, height):
    style = json.loads((Path(__file__).with_name("page-style.json")).read_text(encoding="utf-8"))
    for group in style:
        if group.get("name") == "code":
            next(item for item in group["value"] if item["name"] == "name")["value"] = page_id
        elif group.get("name") == "screen":
            for item in group["value"]:
                if item["name"] == "select":
                    item["value"] = "4"
                elif item["name"] == "width":
                    item["value"] = width
                elif item["name"] == "height":
                    item["value"] = height
        elif group.get("name") == "background":
            next(item for item in group["value"] if item["name"] == "backgroundStatus")["value"] = "bgNone"
    return style



def safe_title(title):
    return (isinstance(title, str) and bool(title.strip()) and title == title.strip() and
            not any(char in title for char in '/\\:*?"<>|\x00\r\n') and title not in (".", "..") and
            not title.endswith("."))


def load_component(package, code):
    with zipfile.ZipFile(package) as archive:
        names = [entry.filename for entry in archive.infolist()]
        prefix = f"{code}/"
        if len(set(names)) != len(names) or not names:
            raise ValueError(f"组件包条目重复或为空：{code}")
        for name in names:
            if (name.startswith("/") or any(char in name for char in '\\:*?"<>|\x00') or
                    not name.startswith(prefix) or any(part in ("", ".", "..") for part in name.rstrip("/").split("/"))):
                raise ValueError(f"组件包条目不安全：{name}")
        required = {f"{prefix}{code}.umd.js", f"{prefix}{code}.umd.min.js",
                    *(f"{prefix}config/{name}.json" for name in ("settings", "data", "interaction")),
                    *(f"{prefix}{code}.{fmt}.{name}.js" for fmt in ("umd", "umd.min")
                      for name in ("settings", "data", "interaction"))}
        if not required <= set(names):
            raise ValueError(f"组件包缺少必要文件：{code} {sorted(required - set(names))}")
        if archive.testzip() is not None:
            raise ValueError(f"组件包 CRC 校验失败：{code}")
        settings, data, interaction = (json.loads(archive.read(f"{prefix}config/{name}.json"))
                                       for name in ("settings", "data", "interaction"))
        resources = [(name[len(prefix):], archive.read(name)) for name in names if not name.endswith("/")]
    return settings, data, interaction, resources


def package_page(manifest_file, packages_dir, output):
    if not output.name.startswith("page_") or output.suffix.lower() != ".zip":
        raise ValueError("页面 ZIP 文件名必须以 page_ 开头且以 .zip 结尾")
    if output.exists():
        raise FileExistsError(f"目标已存在，不覆盖：{output}")
    manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    title, canvas, items = (manifest.get(key) for key in ("title", "canvas", "components"))
    if not safe_title(title):
        raise ValueError("页面标题为空或含有不安全字符")
    if not isinstance(canvas, list) or len(canvas) != 2 or any(type(n) is not int or n <= 0 for n in canvas):
        raise ValueError("画布必须包含正整数宽高")
    if not isinstance(items, list) or not items:
        raise ValueError("页面至少需要一个组件")
    installed = {}
    page_id = str(uuid.uuid4())
    page = {"id": page_id, "name": title, "width": canvas[0], "height": canvas[1],
            "type": "PAGE", "kind": "PAGE", "disabled": False,
            "groupId": None, "styleConfigId": None, "creator": None, "modifier": None,
            "createTime": None, "modifyTime": None, "previewMode": "ORIGINAL",
            "style": page_style(page_id, *canvas)}
    cards, instances, data_list, resources = [], [], [], []
    for level, item in enumerate(items, 1):
        if not isinstance(item, dict):
            raise ValueError("组件清单必须是对象列表")
        code, name, bounds = (item.get(key) for key in ("code", "name", "bounds"))
        if not isinstance(code, str) or not CODE.fullmatch(code):
            raise ValueError(f"组件编码无效：{code}")
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"组件名称不能为空：{code}")
        if (not isinstance(bounds, list) or len(bounds) != 4 or
                any(type(n) is not int or n < 0 for n in bounds) or not bounds[2] or not bounds[3]):
            raise ValueError(f"组件边界无效：{code}")
        if code not in installed:
            candidates = list(packages_dir.glob(f"welcon#{code}#*.zip"))
            if len(candidates) != 1:
                raise ValueError(f"必须恰有一个已封装的组件版本：{code}")
            package = candidates[0]
            version = package.name[len(f"welcon#{code}#"):-4]
            if not VERSION.fullmatch(version):
                raise ValueError(f"组件版本无效：{code}")
            settings, data, interaction, files = load_component(package, code)
            base = settings.get("base", {})
            if base.get("moduleName") != code or base.get("version") != version:
                raise ValueError(f"组件包配置与文件名不匹配：{code}")
            if not isinstance(data.get("data"), (dict, list)):
                raise ValueError(f"组件包缺少静态数据：{code}")
            card_id = str(uuid.uuid4())
            installed[code] = (card_id, settings, data, interaction, version)
            cards.append({"id": card_id, "code": code, "name": name, "width": bounds[2],
                          "height": bounds[3], "x": bounds[0], "y": bounds[1], "version": version,
                          "packageUrl": f"/files/card/{code}/{version}", "developer": base.get("developer"),
                          "updateContent": base.get("updateContent") or "", "systemVersion": base.get("systemVersion"),
                          "disabled": False, "data": data["data"], "dataMapping": data.get("dataMapping"),
                          "interaction": interaction, "style": settings})
            resources.extend((f"card/{code}/{version}/{path}", content) for path, content in files)
        card_id, settings, data, interaction, version = installed[code]
        instance_id, data_id = (str(uuid.uuid4()) for _ in range(2))
        instances.append({"id": instance_id, "pageId": page_id, "cardId": card_id, "dataId": data_id,
                          "name": name, "level": level, "x": bounds[0], "y": bounds[1],
                          "width": bounds[2], "height": bounds[3], "parentId": None,
                          "beHidden": False, "beLocked": False, "disabled": False,
                          "beGroup": False, "beTemplate": False, "style": copy.deepcopy(settings)})
        data_list.append({"id": data_id, "name": name, "type": "StaticData", "disabled": False,
                          "extractorEnable": False, "paramFilterEnable": False, "refreshEnable": False,
                          "beControlled": False, "dataMappingEnable": False,
                          "dataMapping": data.get("dataMapping"), "cardData": data["data"]})
    model = {"page": page, "pageHook": None, "pageCardList": instances,
             "cardList": cards, "cardDataList": data_list, **{key: [] for key in MODEL_ARRAYS}}
    entries = [(f"pageJson/{title}_{page_id}.json", encode(model)),
               ("cardListJson/cardList.json", encode(cards)), *resources]
    output.parent.mkdir(parents=True, exist_ok=True)
    try:
        with zipfile.ZipFile(output, "x", compression=zipfile.ZIP_DEFLATED) as archive:
            for path, content in entries:
                archive.writestr(path, content)
    except BaseException:
        output.unlink(missing_ok=True)
        raise
    print(f"已生成本地页面包：{output}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("packages", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    package_page(args.manifest, args.packages, args.output)


if __name__ == "__main__":
    main()
