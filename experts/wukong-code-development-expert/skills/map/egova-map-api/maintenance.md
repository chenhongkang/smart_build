# `egova-map-api` 文档入口维护说明

## 目标

本文件用于约束 `docs/skills/egova-map-api/` 的后续维护方式，确保它持续作为仓库内统一的地图接口查询入口，而不是变成过期文档。

## 何时必须更新

出现以下任一情况时，必须检查并更新本目录：

1. 新增地图能力或新增地图接口文档
2. 二维或三维能力的真实源码路径发生变化
3. PC / mobile 支持范围发生变化
4. 玄藏地图与地图引擎的职责边界发生变化
5. `globev25` 中的 `NMap` guide 资料结构发生变化
6. `docs/api-doc/*` 中新增了与地图接口查询直接相关的文档
7. `frontend/engine/mapv26/src/facades/standard/modules/*.ts` 中新增、删除或修改了标准接口方法
8. `frontend/engine/mapv26/src/types.ts` 中新增、删除或修改了标准接口使用的 options / callback / handle 类型

## 更新顺序

1. 先更新根入口：`README.md`
2. 再更新对应的 `references/2d/*` 或 `references/3d/*`
3. 如果涉及 `mapv26` 标准接口，再同步更新 `references/2d/engine/mapv26-standard/*`
4. 最后检查被引用的真实资料路径是否仍然存在

## `mapv26` 标准接口专项检查

- 是否仍只覆盖 `standard/modules/*.ts`
- 是否错误混入了 compat 接口
- 每个纳入接口是否仍有完整示例
- 每个参数是否仍有含义说明
- 示例中的字段名是否与 `src/types.ts` 一致

## 建议的回归检查

```bash
rg -n "本地个人 Claude 目录|项目私有技能目录|本地个人环境" docs/skills/egova-map-api
rg -n "egova-map-api|二维|三维|mapv26|mapv26-standard|NMap" docs/skills/egova-map-api
rg -n "compat/OlMap|兼容接口" docs/skills/egova-map-api/references/2d/engine/mapv26-standard
find docs/skills/egova-map-api -maxdepth 5 -type f | sort
```
