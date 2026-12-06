## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 地图引擎 - 地图操作

地图引擎中用于控制视角、移除图层、清除要素的方法集合。PC 端和 mobile 端方法名不同。

---

## centerAndZoom / zoomToCenter - 定位并缩放

将地图中心移动到指定坐标，并切换到指定层级。

### PC 端

```js
eMap.centerAndZoom(
  x,              // number        - 目标经度（或墨卡托横坐标）
  y,              // number        - 目标纬度（或墨卡托纵坐标）
  level,          // number | null - 目标缩放层级；null 则保持当前层级；负数表示从最大层级倒数（如 -1 为最大层级）
  animateOptions  // Object | undefined - 动画配置【可选】
);
```

animateOptions：
```js
{
  useAnimate: true,    // 是否启用飞行动画
  animateTime: 3000,   // 动画时长（毫秒），默认 5000
}
```

```js
// 直接跳转（无动画）
eMap.centerAndZoom(114.3706, 30.5486, 12);

// 保持当前层级，只移动中心
eMap.centerAndZoom(114.3706, 30.5486, null);

// 带飞行动画
eMap.centerAndZoom(114.3706, 30.5486, 12, { useAnimate: true, animateTime: 3000 });
```

### mobile 端

```js
eMap.zoomToCenter(
  x,    // number | null - 目标经度；null 则不移动中心只调整层级
  y,    // number | null - 目标纬度；null 则不移动中心只调整层级
  z     // number | null - 目标缩放层级；null 则保持当前层级；负数表示从最大层级倒数
);
```

```js
// 定位到坐标并切换层级
eMap.zoomToCenter(114.3706, 30.5486, 12);

// 只切换层级，不移动中心
eMap.zoomToCenter(null, null, 10);

// 只移动中心，不改变层级
eMap.zoomToCenter(114.3706, 30.5486, null);
```

---

## zoomToExtent - 缩放到指定范围

将地图视角缩放到给定的矩形范围。

### PC 端

```js
eMap.zoomToExtent(
  minX,  // number - 范围最小经度（左）
  minY,  // number - 范围最小纬度（下）
  maxX,  // number - 范围最大经度（右）
  maxY   // number - 范围最大纬度（上）
);
```

```js
eMap.zoomToExtent(114.06, 30.45, 114.52, 30.72);
```

### mobile 端

```js
eMap.zoomToExtent(
  extent  // Array - 范围数组 [minX, minY, maxX, maxY]
);
```

```js
eMap.zoomToExtent([114.06, 30.45, 114.52, 30.72]);
```

---

## zoomToFullExtent / fullExtent - 缩放到全图范围

将地图视角重置为初始全图范围。

### PC 端

```js
eMap.zoomToFullExtent();
```

### mobile 端

```js
eMap.fullExtent();
```

---

## removeLayer / removeMapLayer - 移除图层

彻底移除指定图层（销毁图层对象）。与隐藏图层不同，移除后无法恢复显示。

### PC 端

```js
eMap.removeLayer(id);
```

```js
eMap.removeLayer('myPoints');
```

### mobile 端

```js
eMap.removeMapLayer(layerid);
```

```js
eMap.removeMapLayer('myPoints');
```

---

## clearGraphic - 删除指定要素

在图层内删除单个要素，或清空图层内所有要素。图层本身保留，只删数据。

### PC 端

```js
eMap.clearGraphic(
  id,   // string | null - 要素唯一 ID（对应打点时的 objectID 字段）
  tag   // string | null - 要素组名称（对应打点时的 tagName/layerTag）
);
```

- 传 `id`，`tag` 为 null：按要素 ID 删除单个要素
- 传 `tag`，`id` 为 null：按要素组名称批量删除，同时清除 `_Select`、`_Label`、`_Cluster` 等附属层

```js
// 删除单个要素
eMap.clearGraphic('10001', null);

// 批量删除要素组
eMap.clearGraphic(null, 'myPoints');
```

### mobile 端

```js
eMap.clearGraphic(
  layerid,    // string      - 图层 ID
  featureid   // string | null - 要素 ID；null 则清空图层内所有要素
);
```

```js
// 删除单个要素
eMap.clearGraphic('myPoints', '10001');

// 清空图层所有要素
eMap.clearGraphic('myPoints', null);
```

---

## 注意事项

- **定位**：PC 端 `centerAndZoom`，mobile 端 `zoomToCenter`；`level`/`z` 为负数时从最大层级倒数
- **缩放到范围**：PC 端传 4 个独立数字，mobile 端传数组 `[minX, minY, maxX, maxY]`
- **全图**：PC 端 `zoomToFullExtent`，mobile 端 `fullExtent`
- **移除图层**：PC 端 `removeLayer`，mobile 端 `removeMapLayer`
- **clearGraphic 参数语义相反**：PC 端第一参数是要素 ID，mobile 端第一参数是图层 ID
