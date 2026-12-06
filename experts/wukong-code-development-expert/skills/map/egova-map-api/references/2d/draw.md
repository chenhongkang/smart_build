## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图绘制

用户在地图上手动绘制点、线、面、矩形、圆形，并获取绘制结果。

## 版本区别

| | 玄藏地图版本 | 地图引擎版本 |
|---|---|---|
| 实现方式 | 【地图绘制】组件，`map.trigger` | `eMap.drawGeometry` |
| 绘制类型参数 | `drawType` | `type`（第一个参数） |
| 停止绘制 | `action: 'stop'` | `eMap.stopDraw()` |
| 清除已绘制图形 | `action: 'clear'` | 重新调用时传 `clear: true`；或按业务清除图层结果 |
| 平台支持 | PC / mobile 都支持 | **仅 PC 端** |

---

## 玄藏地图版本 - 地图绘制组件

PC 端和 mobile 端的开始绘制、停止绘制、清除方法完全相同。

### 开始绘制

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'run',
  drawType: 'polygon',  // 绘制类型：'point' | 'polyline' | 'polygon' | 'rectangle' | 'circle'
  style: {
    common: {
      showMeasure: true,    // 是否显示测量值（长度 / 面积）
      appendEnable: false,  // 是否允许追加绘制；false 时新绘制会覆盖上一次结果
    },
    pointStyle: {
      symbolUrl: '',        // 点图标 URL【点类型时可用】
      scale: 1,             // 图标缩放比例【点类型时可用】
    },
    polygonStyle: {
      style: 'solid',                  // 填充样式
      color: 'rgba(255, 0, 0, 0.3)',   // 填充颜色
      outline: {
        color: 'rgba(255, 0, 0, 1)',   // 边框颜色
        width: 2,                      // 边框宽度
      },
    },
    polylineStyle: {
      color: 'rgba(0, 0, 255, 1)',     // 线颜色
      width: 3,                        // 线宽
      style: 'solid',                  // 线样式
    },
    labelStyle: {
      lineHeight: 20,                  // 标注行高
      color: '#ffffff',                // 标注颜色
    },
  },
  callBack: (info) => {
    console.log(info.geometry);            // 几何数据对象
    console.log(info.wkt);                 // WKT 字符串
    console.log(info.measureValue.value);  // 测量值（长度 / 面积）
    console.log(info.measureValue.unit);   // 测量单位
  },
});
```

### 停止绘制

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { action: 'stop' });
```

### 清除已绘制图形

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { action: 'clear' });
```

### 回调返回数据结构

```ts
{
  geometry: object;             // 几何数据对象
  wkt: string;                  // WKT 格式字符串
  measureValue: {
    value: number;              // 线段长度 / 面积数值
    unit: string;               // 单位，如 'm'、'm²'
  };
}
```

### 注意事项

- `drawType` 决定本次绘制的是点、线、面、矩形还是圆
- `appendEnable: true` 时，不清除上一次绘制结果，适合连续追加
- `polygonStyle` / `polylineStyle` / `pointStyle` 按绘制类型决定是否真正生效
- 如果用户明确要“清空重画”，生成代码时应同时给出 `action: 'clear'`

---

## 地图引擎版本 - drawGeometry

> 仅 PC 端

### 方法签名

```js
eMap.drawGeometry(
  type,      // string   - 绘制类型：'point' | 'polyline' | 'polygon' | 'rectangle' | 'circle'
  style,     // Object   - 样式配置【可选，传 null 使用默认样式】
  clear,     // boolean  - 开始绘制前是否清除上一次结果
  callback,  // Function - 绘制完成回调
  options    // Object   - 扩展配置【可选】
);
```

### 停止绘制

```js
eMap.stopDraw();
```

### 样式格式（按绘制类型）

颜色字段均为 `[r, g, b, a]` 数组。

**点（point）— `simple-marker`**
```js
{
  type: 'simple-marker',
  style: 'esriSMSSquare',   // 点形状
  color: [255, 0, 0, 1],    // 填充颜色
  size: 12,                 // 点大小
  angle: 0,
  xoffset: 0,
  yoffset: 0,
  outline: {
    color: [255, 255, 255, 255],
    width: 1,
  },
}
```

**线（polyline）— `simple-line`**
```js
{
  type: 'simple-line',
  style: 'solid',
  color: [255, 0, 0, 1],   // 线颜色
  width: 2,                // 线宽
}
```

**面 / 矩形 / 圆形（polygon / rectangle / circle）— `simple-fill`**
```js
{
  type: 'simple-fill',
  style: 'solid',
  color: [255, 0, 0, 0.4],   // 填充颜色
  outline: {
    type: 'simple-line',
    style: 'solid',
    color: [255, 0, 0, 1],   // 边框颜色
    width: 2,
  },
}
```

### 完整示例

```js
// 绘制面（矩形、圆形样式结构相同）
eMap.drawGeometry(
  'polygon',
  {
    type: 'simple-fill',
    style: 'solid',
    color: [255, 0, 0, 0.4],
    outline: {
      type: 'simple-line',
      style: 'solid',
      color: [255, 0, 0, 1],
      width: 2,
    },
  },
  true,          // true：开始前清除上一次绘制结果
  (geometry) => {
    console.log(geometry);  // 绘制完成后的几何数据
    eMap.stopDraw();        // 单次绘制完成后停止；连续绘制场景可不调
  },
  {}             // 扩展配置【可选】
);
```

### 注意事项

- `style` 传 `null` 时使用引擎默认样式
- `rectangle` 和 `circle` 与 `polygon` 共用 `simple-fill` 样式格式
- `clear: true` 表示开启新绘制前先清除旧结果
- 若用户需求包含“清除绘制”，通常可生成：
  - 新绘制前传 `clear: true`
  - 以及一个显式的 `eMap.stopDraw()` / 业务清空入口
- 不要为引擎 mobile 端生成 `drawGeometry`，该能力仅 PC 端支持
