# 玄藏地图 - 专属组件交互

仅玄藏地图版本有的组件交互，地图引擎无对应方法。

---

## 兴趣点搜索组件

用户在玄藏兴趣点搜索框中搜索并点选地点后，触发回调获取坐标和地址信息。

> 前置条件：场景中需在玄藏平台添加兴趣点搜索组件，并配置图层用途。

> 仅 PC 端

### 设置点击回调

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'setClick',
  callBack: (info) => {
    console.log(info.x);           // 经度
    console.log(info.y);           // 纬度
    console.log(info.address);     // 地址
    console.log(info.addressName); // 地名
    console.log(info.district);    // 所属区县
    console.log(info.street);      // 所属街道
    console.log(info.community);   // 所属社区
    console.log(info.cell);        // 所属单元网格
  },
});
```

### 回调返回数据结构

```ts
{
  x: number;              // 经度
  y: number;              // 纬度
  address: string;        // 地址
  addressName: string;    // 地名
  city?: {                // 所属市（开启行政区划查询后返回）
    regionCode: string;   // 区划编码
    regionName: string;   // 区划名称
    regionType: number;   // 区划类型，市-单元网格对应 1-5
  } | null;
  district?: { ... } | null;  // 所属区县
  street?: { ... } | null;    // 所属街道
  community?: { ... } | null; // 所属社区
  cell?: { ... } | null;      // 所属单元网格
}
```

### 删除回调

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { action: 'removeClick' });
```

### 注意事项

- 行政区划信息默认开启查询，可在玄藏平台关闭
- 组件 ID 通过 `map.usage` 获取，也可直接传组件 uid 字符串

---

## 图层目录树组件

> 前置条件：场景中需在玄藏平台添加图层目录树组件，并配置图层用途。

### PC 端

通过 `excuteMethod` 调用图层目录树内部方法，控制图层的显示、隐藏、过滤条件等。

**显示图层**

```ts
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'showLayers', {
  ids: '10015,10016',  // 小类编码或图层 layerId，多个以逗号隔开
  styles: 'paishui_line_flow',  // SLD 样式文件名【可选】
  // 单字符串应用到所有图层；针对单个图层设置格式：{ '10015': 'style1', '10016': 'style2' }
  layerDefs: `objid=4201030103010843 or objid=4201110103001381`,  // 属性过滤条件【可选】
  // 单字符串应用到所有图层；针对单个图层设置格式：{ '10015': 'objid=xxx' }
  geometrys: geometrys,  // 空间过滤 geometry 条件【可选，见下方示例数据】
  // 单数组应用到所有图层；针对单个图层设置格式：{ '10015': geometrys }
});
```

**隐藏图层**

```ts
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'hideLayers', {
  ids: '10015,10016',
});
```

**获取已显示的图层**

```ts
const layers = emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'getShowLayers');
// 返回结果示例：
// [
//   {
//     layerId: 10101,              // 图层 ID
//     serviceLayerId: 'yscovers', // 图层名称
//     featureNum: 17423,          // 要素数量
//     mainUniqueCode: '201',      // 大类编码
//     subUniqueCode: '20103',     // 小类编码
//   }
// ]
```

**获取部件编码**

```ts
emap.value?.excuteMethod('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ 'getPartInfo', {
  id: '20150',                   // 小类编码
  x: 114.18767874842139,         // 经度（通常来自 markMap 组件返回）
  y: 30.584011677239697,         // 纬度
  callback: (info) => {
    console.log(info.code);      // 返回格式：{ code: 'XXXX' }
  },
});
```

**geometry 空间过滤示例数据**

```ts
const geometrys = [
  {
    type: 'polygon',
    rings: [
      [
        [12721539.89, 3559253.84],
        [12721289.28, 3559143.40],
        // 更多坐标点...
        [12721539.89, 3559253.84], // 首尾闭合
      ],
    ],
  },
];
```

### mobile 端

通过 `map.trigger` + `setFilter` 对图层目录树进行范围过滤。

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'setFilter',
  filterParams: {
    type: 'Point',
    coordinates: [x, y],
    radius: 50,          // 过滤半径（米）
  },
  partClickBack: (info) => {
    console.log(info);
  },
});
```

### 注意事项

- `emap.value.usage.layerTree` 为图层目录树组件的用途 ID，需在玄藏平台配置；也可直接传组件 uid 字符串
- `showLayers` 的 `styles`、`layerDefs`、`geometrys` 均为可选，按需传入
- geometry 坐标为墨卡托坐标系（不是经纬度）

---

## 地图信息拾取组件（mobile 端）

用户点击地图后，在拾取半径范围内查询附近的图层要素，并通过回调返回结果。

> 前置条件：场景中需在玄藏平台添加地图信息拾取组件，并配置图层用途。

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'run',          // 必传，开启点击查询
  callBack: (info) => {
    console.log(info);    // 返回拾取到的要素信息
  },
  params: {
    radius: 50,                     // 拾取半径（米）
    multiSelect: true,              // 是否多选
    mainCode: '201,202',            // 查询的大类编码，逗号隔开【可选】
    subCode: '201001,201002',       // 查询的小类编码，逗号隔开【可选】
  },
});
```

### 注意事项

- 仅 mobile 端有此组件，PC 端无对应功能
- `mainCode` 和 `subCode` 可组合使用，限定查询的要素类型范围
