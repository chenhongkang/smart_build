# 最小调用案例：优先保证参数与返回正确

基线：`unitysite` commit `1153848b4bb5bf954e798c9531d728b6022bd710`（2026-09-16）。以下为按源码整理的 JavaScript 调用模板，未连接运行时执行。不是可直接上线的完整页面，也不声明已通过外部 PointOpt 的 TypeScript 类型检查。

## 使用约定

1. `SDK_ENTRY` 是已经由接入方确认的 Main 导出；`map` 是 ready 回调拿到的实例。
2. 所有大写标识符均为必须替换的占位变量，不提供真实 URL、凭证、坐标、图层 ID、资源 key 或业务数据。`on.../handle.../reportError` 函数由调用方提供。
3. 服务地址与图片/模型资源分别确认浏览器及引擎侧访问能力；不因为 URL 在浏览器可打开就承诺引擎可加载。场景坐标系由接入方确认，不做隐式转换。
4. 示例中的样式是普通对象。不要改为 Map.set；不要把 callback 直接传入 callMap。Points/Line/Area 不自动补齐普通对象省略的样式字段；类型类初始化值不等于实际发送值，省略字段的引擎默认行为需确认，详见 common-types.md 第 5 节。
5. 请求 Promise 只表示命令响应，成功值是内层 data；渲染结果、飞行时序和交互载荷仍需引擎验证。

## 1. 初始化：同步返回实例，callback 才进入业务

```js
const instance = SDK_ENTRY.getInstance(
  MAP_CONTAINER,
  readyMap => {
    handleReady(readyMap);
  },
  null, null, null,
  { EU3DServerURL: EU3D_SERVER_URL, connectionType: 'webrtc' }
);

// 页面退出时调用；这是 void，不保证全部监听已清理。
function dispose() {
  SDK_ENTRY.releaseInstance(instance);
}
```

来源：`src/sdk/Main.ts:6-19`、`src/sdk/EU3DSDK_BIZ.ts:61-130`、`src/sdk/EU3DSDK.ts:197-202`。如需业务查询，context 另传 `globeServerURL: GLOBE_SERVER_URL`，但不是所有绘制调用都必需此项。

## 2. 飞行定位：第八参回调

```js
map.FlyTo(
  POINT_X, POINT_Y, CAMERA_HEIGHT,
  HEADING, PITCH, ROLL, DURATION,
  onEngineFlightCallback
);

const responseData = await map.zoomToLayer(LAYER_ID, {
  minHeight: MIN_HEIGHT,
  durationTime: DURATION,
  pitch: PITCH,
  zoomLevel: ZOOM_LEVEL
});
handleCommandResponse(responseData);
```

来源：`src/sdk/EU3DSDK.ts:229-236,995-1011`。这两段是独立用法，不表示 FlyTo 结束后自动执行定位；若连续执行会立即发起两个操作。FlyTo 的外层 Promise 不传出内部失败或等待飞行，不能用 await 排序。zoomToLayer 不设置 completeCb，因为源码未注册它。

## 3. GeoJSON 点、线、面

### 3.1 普通点与 loaded 回调

```js
const pointsGeoJSON = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature', id: POINT_ID,
    properties: { id: POINT_ID },
    geometry: { type: 'Point', coordinates: [POINT_X, POINT_Y, POINT_Z] }
  }]
};
const pointStyles = {
  default: {
    type: 1, url: ICON_URL, scale: 1,
    mouseClickEnabled: true,
    mouseOverEnabled: false, mouseOutEnabled: false
  }
};
const pointResponse = await map.Points(
  POINT_LAYER_ID, pointsGeoJSON, pointStyles,
  { visible: true }, false, true,
  (eventData, id) => handlePointClick(eventData, id),
  null, null, onPointsLoaded
);
handleCommandResponse(pointResponse);
```

来源：`src/sdk/EU3DSDK.ts:348-370`、`src/sdk/styles/style.ts:548-573`、`src/sdk/enums/PointStyleType.ts:1-6`。onPointsLoaded 注册为 always，不代表一定只触发一次。即使省略其它事件，也保留位置占位。

### 3.2 线

```js
const lineGeoJSON = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature', id: LINE_ID, properties: { id: LINE_ID },
    geometry: { type: 'LineString', coordinates: LINE_COORDINATES }
  }]
};
await map.Line(
  LINE_LAYER_ID, lineGeoJSON,
  { default: { color: LINE_COLOR, width: LINE_WIDTH, clickEnabled: true } },
  { visible: true, clampToGround: true },
  false, true, onLineClick, null
);
```

LINE_COORDINATES 是调用方提供的坐标数组，至少两个点。来源：`src/sdk/EU3DSDK.ts:499-511`、`src/sdk/styles/style.ts:436-449`、`src/sdk/option/option.ts:161-166`。

### 3.3 面：第七参 true，第八参点击函数

```js
const areaGeoJSON = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature', id: AREA_ID, properties: { id: AREA_ID },
    geometry: { type: 'Polygon', coordinates: [CLOSED_OUTER_RING] }
  }]
};
await map.Area(
  AREA_LAYER_ID, areaGeoJSON,
  { default: {
    roofColor: AREA_COLOR, wallColor: AREA_COLOR,
    wallHeight: WALL_HEIGHT, clickEnabled: true
  } },
  { visible: true },
  false, true, true,
  onAreaClick, null, onAreaLoaded
);
```

CLOSED_OUTER_RING 是已闭合且有效的多边形外环，不用几组猜测坐标替代。来源：`src/sdk/EU3DSDK.ts:428-443`、`src/sdk/styles/style.ts:467-502`。这里没有 mouseOut 回调槽。

## 4. UNITY Point：最小业务配置

下面只使用实现实际读取的结构；其中业务数组的 x/y 不能为 0，否则当前 json2GeoJSON 会跳过。需要零值坐标时优先走直接 GeoJSON 的 Points，并由场景验证。

```js
const businessPointOptions = {
  layerName: BIZ_POINT_LAYER_ID,
  styleMapping: {
    default: {
      type: 'None',
      markerSettings: {
        imageUrl: ICON_URL, scale: 1, offsetX: 0, offsetY: 0
      }
    }
  },
  commonSettings: { beginLevel: BEGIN_LEVEL, endLevel: END_LEVEL },
  clusterSettings: {
    clusterEnabled: false, styleKeyValue: 'default', numberThreshold: 0
  },
  advSettings: {
    infoWindowEnabled: false, modelEnabled: false,
    fluoEnabled: false, progressEnabled: false,
    showRangeEnabled: false
  },
  dataSettings: {
    styleKey: 'styleKey',
    data: [{ id: POINT_ID, x: POINT_X, y: POINT_Y, z: POINT_Z,
      styleKey: 'default' }]
  },
  eventSettings: {
    mouseclickCallback: onBusinessPointClick,
    loadedCallback: onBusinessPointLoaded
  }
};
const pointData = await map.Point(businessPointOptions);
handleCommandResponse(pointData);
```

来源：`src/sdk/EU3DSDK_UNITY.ts:95-117`、`src/sdk/utils/StyleConvertUtils.ts:19-31,126-234`、`src/sdk/utils/GeoJSONUtils.ts:4-27`、`src/sdk/enums/BizPointType.ts:1-14`。default 样式会合并 `src/sdk/utils/ApiDefaultValues.ts:39-93` 的默认设置，可能出现默认注记；本模板只保证已查明的输入路径，不保证视觉上仅一个图标。

这是 JavaScript 的最小读取字段示例，不通过 `as PointOpt` 假装完整满足外部类型。若项目启用 TypeScript，应核对当前实际 egovadte_api 类型后补齐所需字段。Point 固定 zoom=false/clear=true；eventSettings 是正确字段，不用旧 mouseEventSettings。

## 5. 热力：普通点数组

```js
const heatPoints = [{ x: POINT_X, y: POINT_Y, value: HEAT_VALUE }];
const heatStyle = {
  clampStyle: 0,
  weightHeight: HEAT_HEIGHT, reach: HEAT_RADIUS,
  opacity: 1, texSize: TEXTURE_SIZE, forceShow: true,
  gradient: HEAT_GRADIENT,
  voxelNum: VOXEL_COUNT, voxelSize: VOXEL_SIZE,
  clipThreshold: 0, useFixedHeatScale: false,
  heatMax: HEAT_MAX, heatGamma: 1
};
const heatData = await map.HeatImage(
  HEAT_LAYER_ID, heatPoints, heatStyle,
  { visible: true }, false, true, null
);
handleCommandResponse(heatData);
```

HEAT_GRADIENT 为 `r,g,b,阈值` 字符串数组占位，按目标数据范围提供。这里不把 weightHeight/value 当成同一个值。

来源：`src/sdk/EU3DSDK.ts:780-788`、`src/sdk/utils/GeoJSONUtils.ts:83-93`、`src/sdk/EU3DSDK_UNITY.ts:24-38,78-92`、`src/sdk/styles/style.ts:371-412`、`src/sdk/enums/HeatMapType.ts:1-26`。clampStyle=0 是当前枚举 Ground（源码注释立体热力），不是按英文词义猜成二维贴地热力。

## 6. 更新字段、显隐与删除

```js
map.updateIconLayerField(POINT_LAYER_ID, {
  data: [{ id: POINT_ID, text: UPDATED_TEXT }]
});
// 此方法返回 void；文本更新完成时序未在浏览器实现中暴露。
map.updateIconLayerDynamicField(POINT_LAYER_ID);

await map.SetLayerVisible(POINT_LAYER_ID, false);
await map.setLayerVisible({ name: POINT_LAYER_ID, visible: true });
await map.removeLayer(POINT_LAYER_ID);
```

来源：`src/sdk/EU3DSDK.ts:1209-1236,533-545,1042-1046`。前两项是不同更新入口，按需选用，不是要求连续执行。removeLayer 会清掉此图层组回调，不保证清掉所有默认组或业务回调；不要用 clearLayer 的 `{}` 误判异步已完成。

## 7. 天气区域、告警和扫描

```js
await map.weatherArea(
  WEATHER_LAYER_ID, AREA_GEOJSON,
  { default: { WeatherType: 'rain', AreaStyle: VERIFIED_AREA_STYLE } },
  { styleField: STYLE_FIELD },
  false, true,
  onWeatherClick, onWeatherLoaded, null, null
);

await map.securityAlert(
  ALERT_LAYER_ID, ALERT_GEOJSON, VERIFIED_ALERT_STYLES,
  VERIFIED_ALERT_OPTIONS, false, true,
  onAlertClick, null, null, onAlertLoaded
);

map.scanRing(true, [{
  worldCenter: WORLD_CENTER,
  maxRadius: MAX_RADIUS, ringWidth: RING_WIDTH,
  scanSpeed: SCAN_SPEED, ringColor: RING_COLOR,
  scanCount: SCAN_COUNT, ringType: 0, visibleRingCount: 1
}]);
```

这些是三个独立示例。AREA_GEOJSON、VERIFIED_AREA_STYLE 和告警的三个 VERIFIED/ALERT 数据变量必须由接入方按场景契约提供；本页没有猜测告警 schema。worldCenter 是场景要求的中心点数组，不擅自与经纬度等同。

来源：`src/sdk/EU3DSDK.ts:445-475,1917-1939,1337-1340`、`src/sdk/styles/style.ts:106-130`、`src/sdk/effects/ScanRingParam.ts:1-60`。天气区域第八参是 loaded；告警第八参是 over。scanRing 接受数组且返回 void，关闭时声明 true 与工具箱 false 存在冲突，详见 [effects-environment.md](effects-environment.md)。

## 8. 直接命令仅在必要时使用

```js
try {
  const innerData = await map.callMap('SetLayerVisible', LAYER_ID, true);
  handleCommandResponse(innerData);
} catch (reason) {
  // 非零响应可能是包络；超时可能为 undefined。
  reportError(reason);
}
```

来源：`src/sdk/EU3DSDK.ts:204-223,533-535`。此例仅展示已核验命令的位置传参，正常业务优先调用 SetLayerVisible。不要将其改为一个 `{layerId,visible}` 对象或直接追加函数。除非已查明命令实现，否则不从公开方法名机械猜测命令大小写。
