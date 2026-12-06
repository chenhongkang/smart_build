## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 矢量瓦片图层（showGeoserverVTLayer）

加载并展示 GeoServer 矢量瓦片图层，支持统一样式、条件样式、函数样式三种配置方式。

> PC 端和 mobile 端参数完全相同。

---

## showGeoserverVTLayer - 加载图层

### 方法签名

```js
eMap.showGeoserverVTLayer(
  id,      // string - 图层唯一标识，用于后续移除或更新样式
  options, // Object - 图层配置项
);

// 移除图层
eMap.removeLayer(id);
```

### options 参数说明

```js
{
  layerId: 5501,            // 图层用途 ID（平台配置）
  style: object | function, // 样式配置，支持统一样式 / 条件样式 / 函数样式
  zoom: boolean,            // 是否自动缩放到图层范围【可选】
  order: number,            // 图层叠加顺序【可选】
  flowLineFeatureFilter: (properties, context) => boolean, // flowline 候选集过滤【可选】
  clickCallback: (features) => {},     // 点击回调【可选】，返回要素数组
  mouseMoveCallback: (features) => {}, // 鼠标移入回调【可选】，返回要素数组
}
```

回调中每个 feature 常见结构：`{ type, properties, mapPoint, screenPoint }`

### 样式格式

#### 格式一：统一样式（object）

适合所有要素统一颜色、线宽、填充色的场景。

```js
eMap.showGeoserverVTLayer('vtLayer1', {
  layerId: 5501,
  style: {
    stroke: {
      color: 'rgba(255, 0, 0, 1)', // 边框线颜色
      width: 4,                    // 线宽
    },
    fill: {
      color: 'rgba(255, 0, 0, 0.3)', // 面填充色【面要素时可用】
    },
  },
  clickCallback: (features) => {
    console.log(features);
  },
  mouseMoveCallback: (features) => {
    console.log(features);
  },
});
```

#### 格式二：条件样式（condition）

适合“按字段值切换颜色或线样式”的场景。

```js
eMap.showGeoserverVTLayer('vtLayer1', {
  layerId: 5501,
  style: {
    keyFiled: '所在道路', // 原接口字段名即为 keyFiled，按原样使用，不改成 keyField
    condition: [
      {
        values: ['文化路'], // 当前条件匹配的字段值，可配多个
        style: {
          stroke: {
            color: 'rgba(255, 0, 0, 1)',
            width: 4,
          },
        },
      },
      {
        values: ['解放路'],
        style: {
          stroke: {
            color: 'rgba(255, 255, 0, 1)',
            width: 4,
          },
        },
      },
    ],
  },
});
```

#### 格式三：函数样式（function）

适合需要根据每个要素属性动态计算样式的场景。

```js
eMap.showGeoserverVTLayer('vtLayer1', {
  layerId: 5501,
  style: (info) => {
    // info 为当前要素的属性对象
    const color = info['状态'] === '1'
      ? 'rgba(255, 0, 0, 1)'
      : 'rgba(0, 255, 0, 1)';

    return {
      stroke: {
        color,
        width: 4,
      },
    };
  },
});
```

---

## setGeoserverVTLayer - 更新样式

图层已加载后，动态更新其样式，无需重新加载图层。

### 方法签名

```js
eMap.setGeoserverVTLayer(
  id,      // string - 图层唯一标识，需与 showGeoserverVTLayer 时传入的 id 一致
  options, // Object - 配置项，通常只关心 style
);
```

### options 参数说明

```js
{
  style: object | function, // 新样式，格式与 showGeoserverVTLayer 的 style 完全一致
}
```

### 示例

```js
// 更新为统一样式
eMap.setGeoserverVTLayer('vtLayer1', {
  style: {
    stroke: { color: 'rgba(0, 0, 255, 1)', width: 2 },
    fill: { color: 'rgba(0, 0, 255, 0.2)' },
  },
});

// 更新为条件样式
eMap.setGeoserverVTLayer('vtLayer1', {
  style: {
    keyFiled: '状态',
    condition: [
      {
        values: ['1'],
        style: { stroke: { color: 'rgba(255, 0, 0, 1)', width: 4 } },
      },
      {
        values: ['2'],
        style: { stroke: { color: 'rgba(0, 255, 0, 1)', width: 4 } },
      },
    ],
  },
});

// 更新为函数样式
eMap.setGeoserverVTLayer('vtLayer1', {
  style: (info) => ({
    stroke: {
      color: info['状态'] === '1' ? 'rgba(255, 0, 0, 1)' : 'rgba(0, 255, 0, 1)',
      width: 4,
    },
  }),
});
```

---

## where 条件过滤

VT 图层支持在 `where` 中使用最小等值语法：`identifier = literal`、`and`、`or`、括号；括号优先，`and` 高于 `or`。`literal` 支持单引号/双引号字符串、数字、裸字符串。

```js
eMap.showGeoserverVTLayer('vtLayer1', {
  layerId: 5501,
  where: "(gxlx='雨水' or gxlx='污水') and (gdjb='主干管网' or gdjb='次干管网')",
  style: {
    stroke: { color: 'rgba(255, 0, 0, 1)', width: 4 },
  },
});
```

VT 的 `where` 只编译为前端 `featureFilter`，不会拼接到矢量瓦片 WMTS 请求的 `CQL_FILTER`；服务端仍返回原始矢量瓦片数据。不支持 `like` / `in` / `not` / `between`。

---

## flowline 候选集过滤

开启 `enableFlowLine` 后，可用 `flowLineFeatureFilter(properties, { zoom })` 只过滤 flowline 动画候选集，不影响主 VT 图层、标签、点击动画或 fullLine overlay。`zoom` 是业务层级：OpenLayers `view.getZoom()` + 底图 `startLevel`；无法读取时为 `null`。

```js
eMap.showGeoserverVTLayer('vtLayer1', {
  layerId: 5501,
  where: "gxlx='雨水'",
  enableFlowLine: true,
  flowLineMinZoom: 19,
  flowLineFeatureFilter: (properties, { zoom }) => {
    const type = properties.type;
    return type === 1 || type === '1' || (zoom !== null && zoom >= 20 && (type === 2 || type === '2'));
  },
});
```

过滤顺序固定为：VT 本身过滤（`where` 编译结果 + `featureFilter`）先执行，只有通过后才会调用 `flowLineFeatureFilter`。因此 flowline 专属过滤只能继续收窄候选集，不能把 VT 已过滤掉的要素重新展示为 flowline。

---

## 注意事项

- `layerId` 是平台配置的图层用途 ID，不是图层名称字符串
- **线图层**通常只需 `stroke`；**面图层**通常同时用 `stroke` + `fill`
- `clickCallback` / `mouseMoveCallback` 返回的都是数组，即使当前只命中一个要素也通常是 `[feature]`
- `setGeoserverVTLayer` 只更新样式，不重新拉取图层数据
- `setGeoserverVTLayer` 要求图层已存在，否则不生效
- 条件样式里的字段名是文档原接口写法 `keyFiled`，生成代码时按原接口名输出
