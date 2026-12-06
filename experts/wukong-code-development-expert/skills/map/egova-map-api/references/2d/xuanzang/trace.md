# 玄藏地图 - 轨迹播放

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
| --- | --- | --- |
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
