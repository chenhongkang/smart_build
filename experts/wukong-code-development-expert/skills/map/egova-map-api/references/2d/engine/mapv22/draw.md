# 地图引擎 - 地图绘制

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
