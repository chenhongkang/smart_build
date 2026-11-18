#!/usr/bin/env bash
set -euo pipefail

# 以脚本所在目录为准，允许从任意工作目录启动。
script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
python_bin="$script_dir/.venv/bin/python"

if [[ ! -x "$python_bin" ]]; then
    printf '未找到 Linux 虚拟环境：%s\n请先在服务目录创建 .venv 并安装依赖。\n' "$python_bin" >&2
    exit 1
fi

# 默认仅监听本机；部署配置可通过环境变量覆盖。
export MCP_HOST="${MCP_HOST:-127.0.0.1}"
export MCP_PORT="${MCP_PORT:-8800}"
export WUKONG_COMPONENT_DOWNLOAD_DIR="${WUKONG_COMPONENT_DOWNLOAD_DIR:-$script_dir/downloads}"

cd -- "$script_dir"
exec "$python_bin" "$script_dir/server.py"
