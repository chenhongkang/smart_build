# 玄藏地图 - 点选拾取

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
