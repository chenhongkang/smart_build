"""将技能工作区中已构建的单个组件封装为本地 ZIP；不连接平台。"""
import argparse
import json
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def inside(parent, child):
    if not child.resolve().is_relative_to(parent.resolve()):
        raise ValueError(f"路径不在技能工作区内：{child}")


def package_component(code, output, source, built):
    if not re.fullmatch(r"[A-Z][A-Za-z0-9]*", code):
        raise ValueError("组件编码必须为 PascalCase")
    inside(ROOT / "components", source)
    inside(ROOT / "dist", built)
    inside(ROOT / "dist", output)
    if source.name != code or built.name != code:
        raise ValueError("源码目录或构建目录与组件编码不一致")
    if output.exists():
        raise FileExistsError(f"目标已存在，不覆盖：{output}")
    settings = json.loads((source / "config/settings.json").read_text(encoding="utf-8"))
    base = settings["base"]
    version = base["version"]
    if base["moduleName"] != code or not re.fullmatch(r"v\d+\.\d+\.\d+", version):
        raise ValueError("组件配置编码或版本不正确")
    if output.name != f"welcon#{code}#{version}.zip":
        raise ValueError("ZIP 文件名应包含组件编码和版本")
    entries = []
    for parent, prefix in ((built, ""), (source / "config", "config/"),
                           (source / "assets/resource", "static/resource/")):
        if not parent.is_dir():
            if prefix == "static/resource/":
                continue
            raise ValueError(f"目录不存在：{parent}")
        for file in sorted(parent.rglob("*")):
            if file.is_symlink():
                raise ValueError(f"不允许封装符号链接：{file}")
            if file.is_file():
                entries.append((prefix + file.relative_to(parent).as_posix(), file))
    names = {name for name, _ in entries}
    required = {f"{code}.umd.js", f"{code}.umd.min.js", "config/settings.json",
                "config/data.json", "config/interaction.json"}
    for fmt in ("umd", "umd.min"):
        required.update(f"{code}.{fmt}.{part}.js" for part in ("settings", "data", "interaction"))
    if not required <= names or len(names) != len(entries):
        raise ValueError(f"构建结果缺失或条目重复：{sorted(required - names)}")
    if any(file.stat().st_size == 0 for _, file in entries):
        raise ValueError("存在空文件")
    output.parent.mkdir(parents=True, exist_ok=True)
    try:
        with zipfile.ZipFile(output, "x", compression=zipfile.ZIP_DEFLATED) as archive:
            for name, file in entries:
                archive.write(file, f"{code}/{name}")
    except BaseException:
        output.unlink(missing_ok=True)
        raise
    print(f"已生成本地组件包：{output}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("code")
    parser.add_argument("output", type=Path)
    parser.add_argument("source", type=Path, nargs="?")
    parser.add_argument("built", type=Path, nargs="?")
    args = parser.parse_args()
    package_component(args.code, args.output,
                      args.source or ROOT / "components" / args.code,
                      args.built or ROOT / "dist" / args.code)


if __name__ == "__main__":
    main()
