## 仓库内使用说明

- 本文件已经迁入仓库 `docs/skills/egova-map-api/`，不再依赖本地个人环境。
- 若当前说明与仓库内真实源码、示例或业务调用冲突，以真实代码为准。
- 查询二维接口时，优先结合 `frontend/engine/mapv26/src/facades/standard/modules/*.ts`、`frontend/engine/mapv26/src/types.ts`、`frontend/engine/mapv26/examples/`、`frontend/webs/*`、`docs/api-doc/*` 一起查看。

# 点选拾取

用户点击地图后，获取该点的坐标（及地址信息）。

## 版本区别

| | 玄藏地图版本 | 地图引擎版本 |
|---|---|---|
| 实现方式 | 【标识定位】组件，`map.trigger` | `eMap.pointSelect` |
| 返回数据 | 坐标 + **自动查询地址信息**（行政区划） | 仅坐标，需再调用 `getAddressByXY` 查询地址 |
| 停止拾取 | `action: 'stop'` | PC：`eMap.closePointSelect()`；mobile 通常由业务结束本次回调流程 |

---

## 玄藏地图版本 - 标识定位组件

### PC 端

**开始拾取**

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'run',
  cb: (info) => {
    console.log(info.x);         // 经度
    console.log(info.y);         // 纬度
    console.log(info.address);   // 地址描述
    console.log(info.district);  // 所属区县
    console.log(info.street);    // 所属街道
    console.log(info.community); // 所属社区
    console.log(info.cell);      // 所属单元网格
    console.log(info.duty);      // 所属责任网格
  },
});
```

**停止拾取**

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { action: 'stop' });
```

**只设置回调（不重新启动）**

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'setcallBack',
  callBack: (info) => {
    console.log(info);
  },
});
```

### mobile 端

移动端若玄藏已默认开启标识定位，只需设置回调即可；若未开启，则仍可显式 `run`。

**开始拾取**

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'run',
  initPoint: {        // 已知初始点时传入【可选】
    x: null,
    y: null,
    address: '地址',
  },
  callBack: (info) => {
    console.log(info); // 返回结构与 PC 端一致
  },
});
```

**停止拾取**

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ { action: 'stop' });
```

**只设置回调**

```ts
map.trigger('【组件id】', /* 可以使用组件用途，需在玄藏配置 */ {
  action: 'setcallBack',
  callBack: (info) => {
    console.log(info);
  },
});
```

### 回调返回数据结构

```ts
{
  x: string | number;       // 经度
  y: string | number;       // 纬度
  address: string;          // 地址
  city?: {
    regionCode: string;
    regionName: string;
    regionType: number;
  };
  district?: { ... };
  street?: { ... };
  community?: { ... };
  cell?: { ... };
  duty?: {
    dutyGridCode: string;
    dutyGridName: string;
    dutyGridDesc: string;
  };
}
```

### 注意事项

- 玄藏版本会自动返回地址及行政区划信息，一般**不需要**再单独调用逆地理编码接口
- 组件 ID 可通过 `map.usage` 获取（需在玄藏平台配置组件用途），也可直接传组件 uid 字符串
- 若无需地址相关信息，可在玄藏平台侧关闭对应查询能力

---

## 地图引擎版本 - pointSelect

### PC 端

```js
eMap.pointSelect(
  2,                 // symbolType：2 表示图片图标；其他值通常表示圆点
  false,             // mapZoom2Point：拾取后是否平移地图到选中点
  true,              // continueClick：是否连续拾取
  'myPick',          // tag：本次拾取标识
  (eventName, result) => {
    const point = result?.[0];  // PC 端回调结果通常为数组，取第一个点即可
    console.log(eventName);     // 事件名【可选】
    console.log(point.x);       // 经度
    console.log(point.y);       // 纬度
  }
);

// 停止拾取
eMap.closePointSelect();
```

### mobile 端

mobile 端参数顺序不同，第二个参数是图标配置对象。

```js
eMap.pointSelect(
  (point) => {
    console.log(point.x);  // 经度
    console.log(point.y);  // 纬度
  },
  {
    imgSrc: 'http://xxx/symbol.png', // 图标地址【可选】
    offsetX: 2,                      // 图标横向偏移【可选】
    offsetY: 3,                      // 图标纵向偏移【可选】
  }
);
```

### 注意事项

- **PC 端参数顺序**：`(symbolType, mapZoom2Point, continueClick, tag, callback)`
- **mobile 端参数顺序**：`(callback, symbol)`
- **PC 端回调**：通常是 `(eventName, result)`，结果里取数组第一项
- **mobile 端回调**：直接返回坐标对象，不是数组
- 两端都只返回坐标，不返回地址；若要地址，需要继续调用 `getAddressByXY`

---

## 地图引擎版本 - 逆地理编码查询 getAddressByXY

根据坐标查询对应地址，通常在 `pointSelect` 回调中配合使用。

### PC 端

```js
eMap.getAddressByXY(
  x,        // number - 经度
  y,        // number - 纬度
  null,     // address：地址过滤条件【可选】
  null,     // radius：查找半径【可选】
  1,        // number：返回结果数量【可选】
  (eventName, result) => {
    const address = result?.[0];
    console.log(eventName); // 事件名【可选】
    console.log(address);   // 地址结果
  }
);
```

**配合 pointSelect 的完整用法**

```js
eMap.pointSelect(2, false, false, 'myPick', (eventName, result) => {
  const point = result?.[0];
  if (!point) return;

  eMap.getAddressByXY(point.x, point.y, null, null, 1, (addressEventName, addressResult) => {
    const address = addressResult?.[0];
    console.log('坐标：', point.x, point.y);
    console.log('地址：', address);
  });

  eMap.closePointSelect(); // 单次取点时在查询后主动关闭
});
```

### mobile 端

参数顺序与 PC 端不同，`callback` 放在第三个位置。

```js
eMap.getAddressByXY(
  x,          // number - 经度
  y,          // number - 纬度
  (result) => {
    console.log(result); // 地址结果；返回结构由 returnType 控制
  },
  null,       // radius【可选】
  {
    returnType: 1,  // 1：地址字符串；2：地址列表
    number: 5,      // 返回结果数量
  }
);
```

**配合 pointSelect 的完整用法**

```js
eMap.pointSelect((point) => {
  eMap.getAddressByXY(
    point.x,
    point.y,
    (address) => {
      console.log('坐标：', point.x, point.y);
      console.log('地址：', address);
    },
    null,
    { returnType: 1, number: 1 }
  );
});
```

### 注意事项

- **PC / mobile 最大区别**：`pointSelect` 和 `getAddressByXY` 的参数顺序都不同
- PC 端常见写法会返回数组结果；mobile 端更常见的是直接返回对象或字符串结果
- 如果用户需求是“取点 + 查地址”，生成代码时要把 `pointSelect` 和 `getAddressByXY` 两段都写出来，不要只写其中一个
