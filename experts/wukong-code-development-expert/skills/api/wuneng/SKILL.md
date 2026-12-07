---
name: wuneng
description: 当悟空搭建者选择悟能服务作为页面数据源时，用于选择有原文依据的接口，确认请求、响应与区域字段绑定，并生成运行时取数逻辑。
---

# 悟能数据接口

## 适用范围与选型

只在已选择悟能数据源的区域使用；不要替换其他数据源。先从[接口选型索引](references/index.md)按业务对象和所需结果选择具体接口，先读原文，再确认条件、结果集合、行键和展示字段。未说明的鉴权方式与部署版本须向服务提供方核实，不能套用地图服务配置。

## 区县编码列表示例

依据：[区划列表接口](references/区划接口/1.区划列表接口.md)。搭建时向用户展示以下绑定，确认后随该区域的数据契约交给页面生成环节：

| 数据源 | 请求 | 条件 | 结果集合 | 行键 | 展示字段 |
| --- | --- | --- | --- | --- | --- |
| 悟能 · 区划列表 | POST `/api/cgdb/region/list` | `{"regionType":2}`（区县） | `result` | `id` | `regionCode`（字符串，保留前导零） |

## 生成页最小取数逻辑

前缀读取预览宿主的 [运行配置](../../../../../wukong-screen-preview/public/setting.js)，不复制某个环境地址。以下示例不假定部署所需的认证方式：

```js
async function loadCountyRows() {
  const base = window.WUKONG_SETTINGS?.wunengUrl?.trim();
  if (!base) throw new Error('未配置悟能服务地址');
  const response = await fetch(base.replace(/\/+$/, '') + '/api/cgdb/region/list', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ regionType: 2 })
  });
  if (!response.ok) throw new Error('悟能取数失败');
  const data = await response.json();
  if (data.hasError !== false || !Array.isArray(data.result)) throw new Error('悟能取数失败');
  return data.result;
}
```

组件加载时清空旧错误；成功时用返回数组替换列表，以 `id` 为行键并按文本显示 `regionCode`。只有成功且集合为空才显示无数据；配置、网络、解析或业务失败均清空旧记录并展示错误态，不回填模拟数据。真实联调时用本次响应逐行核对页面，再切换授权环境的前缀验证同一生成产物。
