## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 轨迹播放

## 版本区别

| | 玄藏地图版本 | 地图引擎版本 |
|---|---|---|
| 实现方式 | 【轨迹图层】组件，`map.layerHandle` | PC：`eMap.showObjectTrace`；mobile：`eMap.showTraceHisLayer` |
| 数据来源 | 外部传入 `traceData` 或由玄藏查询（`traceConfig`） | 引擎后台查询；mobile 端也支持传 `customData` 跳过后台查询 |
| 受控模式 | `traceData` → `controlledEnable: true`；`traceConfig` → 可不传或传 `false` | 无此概念 |
| 播放完成回调 | `playFinishCallback` | PC 无直接播放结束回调；mobile 有 `playCallback` |

---

## 玄藏地图版本 - 轨迹图层组件

### 生成前先判断数据来源

当用户要求生成**玄藏轨迹**代码时，先判断数据来源：

- **外部传入**：业务代码自己查数据，再把结果放进 `data.traceData`
- **由玄藏查询**：业务代码只传查询参数，放进 `data.traceConfig`

两种写法的关键区别：

- `traceData` → **必须** `controlledEnable: true`
- `traceConfig` → `controlledEnable` 可不传或传 `false`

如果用户没有说明来源，先追问，不要假设。

### PC 端

```ts
map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  controlledEnable: true, // 受控模式：外部传 traceData 时必须为 true；traceConfig 可不传或传 false
  visible: true, // 设为 true 后触发轨迹初始化与显示
  style: {
    arrow: false,           // 是否在轨迹线上绘制箭头【可选】
    drawlinewidth: 0.5,     // 轨迹线宽度【可选】
    drawlinezoom: 0.5,      // 轨迹线缩放比例【可选】
    showTracePanel: false,  // 是否显示玄藏自带的轨迹面板；false 时适合接自定义播放按钮
  },
  data: {
    // traceData 和 traceConfig 二选一即可
    // 只要 traceConfig.objectId 存在，玄藏会优先按 traceConfig 查询后台数据

    // 方式一：外部传入轨迹数据（controlledEnable: true）
    traceData: [
      {
        pointX: 114.4213395392783,        // 经度，必传
        pointY: 30.45227937871135,        // 纬度，必传
        stateTime: '2023-08-12 08:50:10', // 轨迹时间，必传
        speed: 10,                        // 速度【可选】
        keyPointType: 1,                  // 轨迹点类型：0 普通点 / 1 起点 / 2 终点 等
        desc: '起始点',                   // 轨迹点描述【可选】
        address: '起始点位置描述',         // 轨迹点地址描述【可选】
      },
      // 更多轨迹点...
    ],

    // 方式二：由玄藏查询数据（controlledEnable 可不传或传 false）
    traceConfig: {
      objectId: '111',    // 人员或车辆 ID
      objectType: 1,      // 轨迹类型：1 人员 | 2 车辆
      startTime: '2023-08-12 08:50:10', // 开始时间
      endTime: '2023-08-12 23:50:10',   // 结束时间
      // poiConfigId 无需业务侧传，在玄藏轨迹面板高级配置中设置
    },
  },
  dataRequestCallBack: ({ positionList, positionStatistics }) => {
    // 数据请求完毕回调
    // positionList：轨迹点数组
    // positionStatistics：轨迹挖掘统计信息（逗留、里程等）
  },
  playFinishCallback: () => {
    // 轨迹播放完毕回调
  },
});
```

### mobile 端

```ts
map.layerHandle('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  controlledEnable: false, // traceConfig 场景通常不传或传 false；traceData 场景改为 true
  visible: true, // 设为 true 后显示轨迹图层
  data: {
    traceConfig: {
      objectId: 1101,                    // 人员或车辆 ID
      objectType: 1,                     // 轨迹类型：1 人员 | 2 车辆
      startTime: '2025-07-07 08:12:52',  // 开始时间
      endTime: '2025-07-07 23:55:55',    // 结束时间
      objectName: '张三', // 轨迹面板展示名称【mobile 端常用】
    },
    traceData: [], // 若改为外部传数据，则在这里传数组，并把 controlledEnable 改为 true
  },
});
```

### keyPointType 枚举值

| 值 | 含义 | 说明 |
|---|---|---|
| `0` | 普通点 | 常规轨迹点 |
| `1` | 起始点 | 轨迹起点 |
| `2` | 结束点 | 轨迹终点 |
| `3` | 停留点 | 在某处停留 |
| `4` | 离线点 | 信号丢失点 |
| `5` | 信号恢复点 | 离线后重新恢复 |
| `100` | 最慢速度点 | 速度最低的点 |
| `101` | 最快速度点 | 速度最高的点 |

> 外部传入轨迹数据（`traceData`）时，通常只需使用 `0 / 1 / 2` 三种类型；其余类型多用于玄藏内部查询结果。

### 自定义轨迹面板控制方法（PC 端）

隐藏玄藏自带面板（`showTracePanel: false`）时，通过 `excuteMethod` 自行控制轨迹播放。建议在轨迹初始化完成后再调用。

```ts
// 播放
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'play', {});

// 暂停
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'pause', {});

// 停止（直接显示全部轨迹）
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'stop', {});

// 显示/隐藏轨迹点
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'showTracePoint', { visible: true });

// 显示/隐藏轨迹点热力
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'showHeatMap', { visible: true });

// 设置播放进度（传轨迹点时间）
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'setRun', { timeStamp: '2025-07-07 21:30:22' });

// 设置播放速度（每帧动画消耗时长，单位毫秒，值越小越快）
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'setSpeed', { speed: 200 });
```

### 注意事项

- **玄藏轨迹最容易出错的地方就是 `traceData` / `traceConfig` 与 `controlledEnable` 的对应关系**
- `visible: true` 会触发轨迹初始化与显示
- `showTracePanel: false` 时要么补自定义按钮代码，要么明确说明业务自行接按钮
- 生成代码时不要把“外部传数据”和“玄藏后台查询”混成一个不清晰的业务方案

---

## 地图引擎版本

PC 端和 mobile 端方法名不同，时间参数格式也不同。

---

### PC 端 - showObjectTrace

#### 方法签名

```js
eMap.showObjectTrace(
  objectID,        // number | string - 人员或车辆 ID
  symbolType,      // number          - 轨迹类型：1 人员 | 2 车辆
  datetime,        // string          - 查询日期，格式如 '2026-04-11'
  queryCondition,  // Object | null   - 后台查询条件【可选】
  hidePanel,       // boolean         - 是否隐藏轨迹播放控制面板
  symbolPic,       // string | null   - 自定义图标图片路径【可选】
  optimizeParams,  // Object | null   - 轨迹展示优化参数【可选】
  callback,        // Function | null - 数据加载完成回调【可选】
  panelStyle       // string | null   - 面板样式，'default' 或自定义【可选】
);
```

#### queryCondition 参数说明

```js
{
  xField: '',                   // 经度字段名
  yField: '',                   // 纬度字段名
  timeField: '',                // 时间字段名
  idField: '',                  // ID 字段名
  tableName: '',                // 数据表名
  resourcetype: '1',            // 数据源类型：'1' 数据库（默认）| '2' redis+日志
  stayAggre: false,             // 是否对逗留点聚合
  montionlessSpan: '100,360,2', // 逗留阈值：半径(m)、累计时间(s)、可忽略点数
  filterTrace: false,           // 是否开启卡尔曼滤波
  kalmanParams: '0.001,0.1,50', // 卡尔曼参数：过程噪声、测量噪声、有效距离
  fixTrace: false,              // 是否开启路网优化
}
```

#### optimizeParams 参数说明

```js
{
  speed: 50,                             // 播放速度：0-200，越小越快，默认 50
  traceBreak: false,                     // 是否打断超出时间间隔的轨迹线
  traceBreakThreshold: 3600,             // 轨迹打断阈值（秒）
  showHeatMap: false,                    // 是否显示轨迹点热力图
  nosignalLabel: false,                  // 是否显示无信号图标
  startHour: 8,                          // 轨迹显示起始小时
  endHour: 21,                           // 轨迹显示终止小时
  arrow: false,                          // 是否在轨迹线中显示箭头
  personType: 0,                         // 人员图标：0 警服（默认）| 1 骑自行车
  linestartcolor: '#FA5110',             // 已走过轨迹线颜色
  lineendcolor: '#33B100',               // 未走过轨迹线颜色
  linehighcolor: 'rgba(36,255,36,0.8)',  // 高亮轨迹线颜色
  pointcolor: 'rgba(36,255,36,0.8)',     // 轨迹点颜色
  vacuateinterval: 1,                    // 前端抽稀间隔（每 N 个点取一个）
  showstartend: true,                    // 是否显示起止图标
  showLength: 0,                         // 里程显示：0 不显示 | 1 米制 | 2 公里制
  showondutytime: 0,                     // 在岗时间显示：0 不显示 | 1 显示
}
```

#### 完整示例

```js
eMap.showObjectTrace(
  10001,            // 人员 ID
  1,                // 1 人员 | 2 车辆
  '2026-04-11',     // PC 端只传日期，不传完整时间
  {
    xField: 'x',
    yField: 'y',
    timeField: 'gpstime',
    idField: 'personid',
    tableName: 'gps_trace',
    resourcetype: '1',
  },
  false,            // false：显示引擎自带面板；true：隐藏面板
  null,             // 不传自定义图标
  {
    speed: 50,
    traceBreak: true,
    traceBreakThreshold: 3600,
    arrow: true,
    showLength: 2,
  },
  null,
  'default'
);

// 调整播放速度
eMap.setTraceLayerOptions({ speed: 30 });

// 获取当前播放状态
const status = eMap.getTracePlayStatus();
```

#### 注意事项

- `hidePanel: true` 适合业务自定义控制 UI
- `traceBreak: true` 时需配合 `traceBreakThreshold`
- `vacuateinterval` 用于大数据量时前端抽稀
- PC 端没有文档化的播放完成回调，通常通过业务状态或 `getTracePlayStatus()` 配合处理

---

### mobile 端 - showTraceHisLayer

#### 方法签名

```js
eMap.showTraceHisLayer(
  objectID,         // number | string  - 人员或车辆 ID
  symbolType,       // number           - 轨迹类型：1 人员 | 2 车辆
  beginDate,        // string           - 开始时间，格式如 '2026-04-11 08:00:00'
  endDate,          // string           - 结束时间，格式如 '2026-04-11 23:59:59'
  loadedCallback,   // Function | null  - 数据查询渲染完成回调
  queryCondition,   // Object | null    - 后台查询条件【可选】
  playCallback,     // Function | null  - 播放结束回调【可选】
  customData,       // Array | null     - 自定义轨迹数据，传入后跳过后台查询
  symbolName,       // string | null    - 自定义图标名称【可选】
  zIndex,           // number | null    - 图层叠加顺序【可选】
  zoom,             // boolean          - 是否自动缩放到轨迹范围
  optimizeParams    // Object | null    - 轨迹展示优化参数【可选】
);
```

#### queryCondition 参数说明

与 PC 端一致：

```js
{
  xField: '',
  yField: '',
  idField: '',
  speedField: '',               // 速度字段名【可选】
  timeField: '',
  tableName: '',
  resourcetype: '1',
  stayAggre: false,
  montionlessSpan: '100,360,2',
  filterTrace: false,
  kalmanParams: '0.001,0.1,50',
  fixTrace: false,
}
```

#### 完整示例

```js
eMap.showTraceHisLayer(
  10001,                         // 人员 ID
  1,                             // 1 人员 | 2 车辆
  '2026-04-11 08:00:00',         // 开始时间（mobile 端必须传完整时间）
  '2026-04-11 23:59:59',         // 结束时间
  (traceData) => {
    console.log('轨迹数据加载完成：', traceData);
  },
  {
    xField: 'x',
    yField: 'y',
    idField: 'personid',
    timeField: 'gpstime',
    tableName: 'gps_trace',
    resourcetype: '1',
  },
  () => {
    console.log('轨迹播放结束');
  },
  null,    // 不使用 customData，走后台查询
  null,    // 使用默认图标
  1,       // 图层顺序
  true,    // 自动缩放到轨迹范围
  null     // 使用默认优化参数
);
```

#### 注意事项

- mobile 端与 PC 端的主要区别：
  - 时间参数是完整日期时间字符串，不是只传日期
  - 支持 `customData`
  - 有 `playCallback`
  - 没有 `hidePanel` / `panelStyle`
- `loadedCallback` 在数据查询并渲染完成后触发，可在这里启动自定义播放控制 UI
- `customData` 传入自定义轨迹点数组时，会跳过后台查询直接渲染
