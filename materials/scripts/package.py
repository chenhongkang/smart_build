"""从隔离构建结果制作本地组件包和页面包；不连接平台。"""
import argparse
import copy
import hashlib
import json
import os
import re
import sys
import uuid
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIST = Path(os.environ.get("MATERIALS_DIST", ROOT / "dist")).resolve()
if not DIST.is_relative_to((ROOT / "dist").resolve()):
    raise ValueError("构建目录必须位于 materials/dist")
SAMPLE = Path(r"C:/Users/陈鸿康/Downloads/page_4e4349be39e74b0056a407a16617870f.zip")
BACKGROUND_HASH = "4dd342f94c24fad4e06187e8afc5c5d796a7d62bb832ea26290eb6eb547a8a18"


def read_json(source):
    return json.loads(source.read_text(encoding="utf-8"))


def component(code, family="Lifeline"):
    if not re.fullmatch(f"{family}[A-Za-z]+", code):
        raise ValueError("组件编码无效")
    source = ROOT / "components" / code
    settings = read_json(source / "config/settings.json")
    base = settings["base"]
    version = base["version"]
    if base["moduleName"] != code or not re.fullmatch(r"v\d+\.\d+\.\d+", version):
        raise ValueError(f"组件设置不匹配：{code}")
    built = DIST / code
    files = []
    for directory in (built, source / "config", source / "assets/resource"):
        if not directory.exists():
            if directory == source / "assets/resource":
                continue
            raise ValueError(f"缺少构建文件：{directory}")
        for file in sorted(directory.rglob("*")):
            if file.is_symlink():
                raise ValueError(f"不允许打包符号链接：{file}")
            if not file.is_file():
                continue
            if directory == built:
                relative = file.relative_to(built).as_posix()
            elif directory == source / "config":
                relative = "config/" + file.relative_to(directory).as_posix()
            else:
                relative = "static/resource/" + file.relative_to(directory).as_posix()
            if "__" in relative or ".." in Path(relative).parts:
                raise ValueError(f"不安全的资源路径：{relative}")
            files.append((relative, file))
    names = {name for name, _ in files}
    required = {f"{code}.umd.min.js", f"{code}.umd.js",
                "config/settings.json", "config/data.json", "config/interaction.json"}
    for format_name in ("umd.min", "umd"):
        if family == "Eval":
            required.update(f"{code}.{format_name}.{name}.js"
                            for name in ("settings", "data", "interaction"))
        else:
            required.update(f"{code}.{format_name}.{index}.js" for index in (1, 2, 3))
    if not required <= names or any(file.stat().st_size == 0 for _, file in files):
        raise ValueError(f"组件构建产物缺失或为空：{code} {sorted(required - names)}")
    if family == "Lifeline":
        screen = next(item["value"] for item in settings["configuration"] if item["name"] == "screen")
        dimensions = {item["name"]: item["value"] for item in screen
                      if item["name"] in ("x", "y", "width", "height")}
        if len(dimensions) != 4:
            raise ValueError(f"组件缺少完整屏幕配置：{code}")
        settings["base"] = {**base, **dimensions}
    for index, (name, file) in enumerate(files):
        if name == "config/settings.json":
            files[index] = (name, (json.dumps(settings, ensure_ascii=False, indent=2) + "\n").encode("utf-8"))
    if code == "LifelineBackground":
        background = source / "assets/resource/background.png"
        if ("static/resource/background.png" not in names or
                hashlib.sha256(background.read_bytes()).hexdigest() != BACKGROUND_HASH):
            raise ValueError("页面背景图片缺失或指纹不一致")
    return settings, files


def inside_dist(path):
    if not path.resolve().is_relative_to(DIST.resolve()):
        raise ValueError(f"路径必须位于 materials/dist：{path}")


def write_zip(output, entries):
    inside_dist(output)
    if output.exists():
        raise ValueError(f"输出文件已存在，不覆盖：{output}")
    output.parent.mkdir(parents=True, exist_ok=True)
    created = False
    try:
        with zipfile.ZipFile(output, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
            created = True
            used = set()
            for name, value in entries:
                if name in used or name.startswith("/") or ".." in name.split("/"):
                    raise ValueError(f"重复或不安全的包内路径：{name}")
                used.add(name)
                archive.writestr(name, value.read_bytes() if isinstance(value, Path) else value)
    except BaseException:
        if created:
            output.unlink(missing_ok=True)
        raise


def component_archive(code, output):
    settings, files = component(code)
    version = settings["base"]["version"]
    if output.name != f"welcon#{code}#{version}.zip":
        raise ValueError("组件包文件名必须包含实际编码与版本")
    write_zip(output, ((f"{code}/{name}", data) for name, data in files))


def load_sample_page_style():
    with zipfile.ZipFile(SAMPLE) as archive:
        name = next(name for name in archive.namelist() if name.startswith("pageJson/") and name.endswith(".json"))
        template = json.loads(archive.read(name))
    return copy.deepcopy(template["page"]["style"])


def load_sample_style(page_id, width, height, title="城市生命线（本地候选版）"):
    with zipfile.ZipFile(SAMPLE) as archive:
        name = next(name for name in archive.namelist() if name.startswith("pageJson/") and name.endswith(".json"))
        template = json.loads(archive.read(name))
    page = copy.deepcopy(template["page"])
    page["id"] = page_id
    page["name"] = title
    page["width"], page["height"] = width, height
    page["groupId"] = None
    page["styleConfigId"] = None
    page["creator"] = page["modifier"] = None
    page["createTime"] = page["modifyTime"] = None
    for group in page["style"]:
        if group["name"] == "code":
            next(item for item in group["value"] if item["name"] == "name")["value"] = page_id
        elif group["name"] == "screen":
            for item in group["value"]:
                if item["name"] == "select":
                    item["value"] = "4"
                elif item["name"] == "width":
                    item["value"] = width
                elif item["name"] == "height":
                    item["value"] = height
        elif group["name"] == "background":
            for item in group["value"]:
                if item["name"] == "backgroundStatus":
                    item["value"] = "bgNone"
    return page


def page_archive(manifest_file, output, packages):
    manifest = read_json(manifest_file)
    if manifest["canvas"] != [1921, 538] or len(manifest["components"]) != 18:
        raise ValueError("页面清单与已确认的 18 组件画布不一致")
    if len({item["code"] for item in manifest["components"]}) != 18:
        raise ValueError("页面组件编码重复")
    page_id = str(uuid.uuid4())
    page = load_sample_style(page_id, *manifest["canvas"])
    card_list, instances, data_list, resources = [], [], [], []
    for level, item in enumerate(manifest["components"]):
        code = item["code"]
        settings, _ = component(code)
        base = settings["base"]
        version = base["version"]
        package = packages / f"welcon#{code}#{version}.zip"
        if not package.is_file():
            raise ValueError(f"页面缺少已封装组件包：{package}")
        bounds = item["bounds"]
        if [base[key] for key in ("x", "y", "width", "height")] != bounds:
            raise ValueError(f"组件位置与页面清单不符：{code}")
        card_id, instance_id, data_id = (str(uuid.uuid4()) for _ in range(3))
        data_config = read_json(ROOT / "components" / code / "config/data.json")
        interaction = read_json(ROOT / "components" / code / "config/interaction.json")
        card_list.append({"id": card_id, "code": code, "type": None, "name": item["name"],
                          "width": bounds[2], "height": bounds[3], "dataConfigId": None,
                          "styleConfigId": None, "categoryId": None, "imageUrl": None,
                          "packageUrl": f"/files/card/{code}/{version}", "version": version,
                          "sort": None, "creator": None, "createTime": None, "modifier": None,
                          "modifyTime": None, "disabled": False, "developer": base["developer"],
                          "updateContent": base.get("updateContent"),
                          "x": bounds[0], "y": bounds[1], "systemVersion": base.get("systemVersion"),
                          "categoryCode": None, "categoryName": None, "categoryParentCode": None,
                          "categoryParentName": None, "data": data_config["data"],
                          "dataMapping": data_config.get("dataMapping"), "interaction": interaction,
                          "style": settings})
        instances.append({"id": instance_id, "pageId": page_id, "cardId": card_id,
                          "name": item["name"], "cardGroupId": None, "type": None,
                          "dataId": data_id, "beHidden": False, "beLocked": False,
                          "level": level + 1, "styleConfigId": None, "creator": None,
                          "createTime": None, "modifier": None, "modifyTime": None,
                          "disabled": False, "width": bounds[2], "height": bounds[3],
                          "x": bounds[0], "y": bounds[1], "parentId": None,
                          "beGroup": False, "beTemplate": False, "templateId": None,
                          "collectId": None, "data": None, "cardChildren": None,
                          "cardDataChildren": None, "children": None, "interaction": None,
                          "style": copy.deepcopy(settings)})
        data_list.append({"id": data_id, "name": item["name"], "type": "StaticData",
                          "proxy": None, "extractor": None, "extractorEnable": False,
                          "paramFilter": None, "paramFilterEnable": False,
                          "refreshInterval": None, "timeoutTime": None, "refreshEnable": False,
                          "creator": None, "createTime": None, "modifier": None,
                          "modifyTime": None, "disabled": False, "beControlled": False,
                          "testRunConfig": None, "dataMappingEnable": False,
                          "dataMapping": data_config.get("dataMapping"), "request": None,
                          "cardData": data_config["data"]})
        with zipfile.ZipFile(package) as archive:
            if archive.testzip() is not None:
                raise ValueError(f"组件 ZIP 校验失败：{code}")
            root = code + "/"
            names = set(archive.namelist())
            if f"{root}{code}.umd.min.js" not in names:
                raise ValueError(f"组件 ZIP 缺少 UMD：{code}")
            if json.loads(archive.read(root + "config/settings.json")) != settings:
                raise ValueError(f"组件 ZIP 中配置与页面配置不一致：{code}")
            for name in sorted(names):
                if name.endswith("/"):
                    continue
                if not name.startswith(root) or ".." in name.split("/"):
                    raise ValueError(f"组件 ZIP 存在非法条目：{name}")
                resources.append((f"card/{code}/{version}/{name[len(root):]}", archive.read(name)))
    model = {"page": page, "pageHook": None, "pageCardList": instances,
             "cardList": card_list, "pageLayerList": [], "layerMenuList": [],
             "layerMenuRelationList": [], "cardDataList": data_list,
             "interactionList": [], "labelList": [], "pageAiConfigList": [],
             "pageAiCustomInteractList": []}
    encode = lambda value: (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    entries = [(f"pageJson/城市生命线_{page_id}.json", encode(model)),
               ("cardListJson/cardList.json", encode(card_list)), *resources]
    write_zip(output, entries)


def eval_page_archive(manifest_file, output, packages):
    manifest = read_json(manifest_file)
    title = manifest.get("title")
    canvas = manifest.get("canvas")
    items = manifest.get("components")
    if not isinstance(title, str) or not title.strip():
        raise ValueError("页面标题不能为空")
    if (not isinstance(canvas, list) or len(canvas) != 2 or
            any(type(value) is not int or value <= 0 for value in canvas)):
        raise ValueError("页面画布必须为正整数宽高")
    if not isinstance(items, list) or not items:
        raise ValueError("页面至少需要一个组件")
    codes = [item.get("code") for item in items]
    if len(set(codes)) != len(codes):
        raise ValueError("页面组件编码重复")

    page_id = str(uuid.uuid4())
    page = {"id": page_id, "name": title, "width": canvas[0], "height": canvas[1],
            "groupId": None, "styleConfigId": None, "creator": None, "modifier": None,
            "createTime": None, "modifyTime": None, "style": load_sample_page_style()}
    for group in page["style"]:
        if group["name"] == "code":
            next(value for value in group["value"] if value["name"] == "name")["value"] = page_id
        elif group["name"] == "screen":
            for value in group["value"]:
                if value["name"] == "select":
                    value["value"] = "4"
                elif value["name"] == "width":
                    value["value"] = canvas[0]
                elif value["name"] == "height":
                    value["value"] = canvas[1]
        elif group["name"] == "background":
            for value in group["value"]:
                if value["name"] == "backgroundStatus":
                    value["value"] = "bgNone"
    card_list, instances, data_list, resources = [], [], [], []
    for level, item in enumerate(items):
        code = item["code"]
        if not isinstance(code, str) or not re.fullmatch(r"Eval[A-Za-z]+", code):
            raise ValueError(f"组件编码无效：{code}")
        bounds = item.get("bounds")
        if (not isinstance(bounds, list) or len(bounds) != 4 or
                any(type(value) is not int or value < 0 for value in bounds) or
                bounds[2] == 0 or bounds[3] == 0):
            raise ValueError(f"组件边界必须为非负坐标及正整数宽高：{code}")
        name = item.get("name")
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"组件名称不能为空：{code}")
        settings, _ = component(code, "Eval")
        base = settings["base"]
        version = base["version"]
        package = packages / f"welcon#{code}#{version}.zip"
        if not package.is_file():
            raise ValueError(f"页面缺少已封装组件包：{package}")
        card_id, instance_id, data_id = (str(uuid.uuid4()) for _ in range(3))
        data_config = read_json(ROOT / "components" / code / "config/data.json")
        interaction = read_json(ROOT / "components" / code / "config/interaction.json")
        card_list.append({"id": card_id, "code": code, "type": None, "name": name,
                          "width": bounds[2], "height": bounds[3], "dataConfigId": None,
                          "styleConfigId": None, "categoryId": None, "imageUrl": None,
                          "packageUrl": f"/files/card/{code}/{version}", "version": version,
                          "sort": None, "creator": None, "createTime": None, "modifier": None,
                          "modifyTime": None, "disabled": False, "developer": base["developer"],
                          "updateContent": base.get("updateContent"), "x": bounds[0], "y": bounds[1],
                          "systemVersion": base.get("systemVersion"), "categoryCode": None,
                          "categoryName": None, "categoryParentCode": None, "categoryParentName": None,
                          "data": data_config["data"], "dataMapping": data_config.get("dataMapping"),
                          "interaction": interaction, "style": settings})
        instances.append({"id": instance_id, "pageId": page_id, "cardId": card_id,
                          "name": name, "cardGroupId": None, "type": None, "dataId": data_id,
                          "beHidden": False, "beLocked": False, "level": level + 1,
                          "styleConfigId": None, "creator": None, "createTime": None,
                          "modifier": None, "modifyTime": None, "disabled": False,
                          "width": bounds[2], "height": bounds[3], "x": bounds[0], "y": bounds[1],
                          "parentId": None, "beGroup": False, "beTemplate": False, "templateId": None,
                          "collectId": None, "data": None, "cardChildren": None,
                          "cardDataChildren": None, "children": None, "interaction": None,
                          "style": copy.deepcopy(settings)})
        data_list.append({"id": data_id, "name": name, "type": "StaticData", "proxy": None,
                          "extractor": None, "extractorEnable": False, "paramFilter": None,
                          "paramFilterEnable": False, "refreshInterval": None, "timeoutTime": None,
                          "refreshEnable": False, "creator": None, "createTime": None,
                          "modifier": None, "modifyTime": None, "disabled": False,
                          "beControlled": False, "testRunConfig": None, "dataMappingEnable": False,
                          "dataMapping": data_config.get("dataMapping"), "request": None,
                          "cardData": data_config["data"]})
        with zipfile.ZipFile(package) as archive:
            if archive.testzip() is not None:
                raise ValueError(f"组件 ZIP 校验失败：{code}")
            root = code + "/"
            names = set(archive.namelist())
            if f"{root}{code}.umd.min.js" not in names:
                raise ValueError(f"组件 ZIP 缺少 UMD：{code}")
            if json.loads(archive.read(root + "config/settings.json")) != settings:
                raise ValueError(f"组件 ZIP 中配置与页面配置不一致：{code}")
            for entry in sorted(names):
                if entry.endswith("/"):
                    continue
                if not entry.startswith(root) or ".." in entry.split("/"):
                    raise ValueError(f"组件 ZIP 存在非法条目：{entry}")
                resources.append((f"card/{code}/{version}/{entry[len(root):]}", archive.read(entry)))
    model = {"page": page, "pageHook": None, "pageCardList": instances,
             "cardList": card_list, "pageLayerList": [], "layerMenuList": [],
             "layerMenuRelationList": [], "cardDataList": data_list,
             "interactionList": [], "labelList": [], "pageAiConfigList": [],
             "pageAiCustomInteractList": []}
    encode = lambda value: (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode("utf-8")
    entries = [(f"pageJson/{title}_{page_id}.json", encode(model)),
               ("cardListJson/cardList.json", encode(card_list)), *resources]
    write_zip(output, entries)


def eval_all_archive(manifest_file, directory):
    manifest = read_json(manifest_file)
    items = manifest.get("components")
    if not isinstance(items, list) or not items:
        raise ValueError("组件清单至少需要一个组件")
    codes = [item.get("code") for item in items]
    if len(set(codes)) != len(codes):
        raise ValueError("组件编码重复")
    inside_dist(directory)
    if directory.exists():
        raise ValueError("组件包目录已存在，不覆盖")
    for code in codes:
        settings, _ = component(code, "Eval")
        if code != settings["base"]["moduleName"]:
            raise ValueError(f"组件设置不匹配：{code}")
    directory.mkdir(parents=True)
    try:
        for code in codes:
            settings, _ = component(code, "Eval")
            version = settings["base"]["version"]
            output = directory / f"welcon#{code}#{version}.zip"
            write_zip(output, ((f"{code}/{name}", data)
                               for name, data in component(code, "Eval")[1]))
    except BaseException:
        for path in directory.iterdir():
            if path.is_file():
                path.unlink()
        directory.rmdir()
        raise


def build_parser():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    one = commands.add_parser("component")
    one.add_argument("code")
    one.add_argument("output", type=Path)
    all_components = commands.add_parser("all")
    all_components.add_argument("directory", type=Path)
    page = commands.add_parser("page")
    page.add_argument("manifest", type=Path)
    page.add_argument("output", type=Path)
    page.add_argument("packages", type=Path, nargs="?", default=DIST / "packages")
    eval_page = commands.add_parser("eval-page")
    eval_page.add_argument("manifest", type=Path)
    eval_page.add_argument("output", type=Path)
    eval_page.add_argument("packages", type=Path)
    eval_all = commands.add_parser("eval-all")
    eval_all.add_argument("manifest", type=Path)
    eval_all.add_argument("directory", type=Path)
    return parser


def main():
    args = build_parser().parse_args()
    if args.command == "component":
        component_archive(args.code, args.output)
        print(f"已生成本地组件包：{args.output}")
    elif args.command == "all":
        inside_dist(args.directory)
        codes = [item.name for item in sorted((ROOT / "components").iterdir())
                 if item.is_dir() and re.fullmatch(r"Lifeline[A-Za-z]+", item.name)]
        if len(codes) != 18:
            raise ValueError("隔离工作区组件数量不是 18")
        if args.directory.exists():
            raise ValueError("组件包目录已存在，不覆盖")
        for code in codes:
            component(code)
        args.directory.mkdir(parents=True)
        try:
            for code in codes:
                version = read_json(ROOT / "components" / code / "config/settings.json")["base"]["version"]
                component_archive(code, args.directory / f"welcon#{code}#{version}.zip")
        except BaseException:
            for item in args.directory.iterdir():
                if item.is_file():
                    item.unlink()
            args.directory.rmdir()
            raise
        print(f"已生成 {len(codes)} 个本地组件包：{args.directory}")
    elif args.command == "page":
        page_archive(args.manifest, args.output, args.packages)
        print(f"已生成本地页面包：{args.output}")
    elif args.command == "eval-page":
        eval_page_archive(args.manifest, args.output, args.packages)
        print(f"已生成本地 Eval 页面包：{args.output}")
    else:
        eval_all_archive(args.manifest, args.directory)
        print(f"已生成本地 Eval 组件包：{args.directory}")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, KeyError, OSError, zipfile.BadZipFile, StopIteration) as error:
        print(f"打包失败：{error}", file=sys.stderr)
        sys.exit(1)
