# 地图引擎 - 点选拾取与逆地理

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
