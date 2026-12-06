# 玄藏地图 - 地图绘制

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
