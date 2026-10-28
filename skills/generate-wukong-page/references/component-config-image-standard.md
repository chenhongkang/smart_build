# 悟空组件库图片处理规范

> 适用范围：组件背景图、单元格背景图、状态图、差异图片映射等图片类配置。
>
> 参考实现：
> - `examples/basic-info-25/config/settings.json`
> - `examples/basic-info-25/utils/get-config.ts`
> - `examples/basic-info-25/index.ts`

---

## 1. 目标

图片类配置必须具备统一模式，避免每个组件用不同方式定义图片来源、图片映射和图片消费方式。

图片处理统一分为三类：

1. 统一图片
2. 按顺序差异图片
3. 按状态差异图片

---

## 2. 命名规则

图片类字段必须使用“**区域前缀 + 图片语义**”命名。

### 2.1 推荐字段

- `bgImageType`
- `bgMapType`
- `bgImageSource`
- `imageUrl`
- `onlineUrl`
- `fit`
- `orderPicSrc`
- `picStatusKey`
- `statusPicMap`

### 2.2 禁止命名

- `pic`
- `img`
- `bgUrl`
- `customPic`

以上命名因缺少完整语义，不允许直接用于正式组件配置。

---

## 3. `settings.json` 设计规范

### 3.1 基本原则

1. 图片模式字段必须与图片值字段分离。
2. 图片来源必须显式区分上传与在线地址。
3. 差异图片模式必须同时定义映射方式、匹配字段、映射表。
4. 图片适配方式必须作为独立字段，不要混在 URL 字段中。

---

## 4. `settings.json` 精确写法示例

### 4.1 图片模式入口

```json
{
    "name": "bgImageType",
    "displayName": "",
    "value": "samePic",
    "type": "w-slider-buttons",
    "needRelation": true,
    "className": "w70",
    "options": [
        {
            "name": "统一图片",
            "value": "samePic"
        },
        {
            "name": "不同图片",
            "value": "diffPic"
        }
    ]
}
```

### 4.2 图片来源

```json
{
    "name": "bgImageSource",
    "displayName": "图片来源",
    "value": "upload",
    "type": "w-slider-buttons",
    "needRelation": true,
    "className": "w70",
    "options": [
        {
            "name": "在线地址",
            "value": "onlineUrl"
        },
        {
            "name": "本地上传",
            "value": "upload"
        }
    ]
}
```

### 4.3 在线地址

```json
{
    "name": "onlineUrl",
    "displayName": "图片地址",
    "value": "",
    "type": "w-input",
    "className": "w70"
}
```

### 4.4 本地上传

```json
{
    "name": "imageUrl",
    "displayName": "上传图片",
    "value": "",
    "className": "w70",
    "type": "w-image-upload",
    "config": {
        "url": "/free/image/upload?@state=single&kind=style"
    }
}
```

---

## 5. 差异图片映射字段规范

### 5.1 映射方式

```json
{
    "name": "bgMapType",
    "displayName": "",
    "value": "byOrder",
    "type": "w-slider-buttons",
    "needRelation": true,
    "className": "w70",
    "options": [
        {
            "name": "按顺序",
            "value": "byOrder"
        },
        {
            "name": "匹配参数",
            "value": "byParam"
        }
    ]
}
```

### 5.2 顺序映射表

```json
{
    "name": "orderPicSrc",
    "displayName": "",
    "value": [
        {
            "name": 1,
            "picSrc": "/files/iconfont/image/..."
        }
    ],
    "type": "w-custom-color"
}
```

### 5.3 匹配字段

```json
{
    "name": "picStatusKey",
    "displayName": "",
    "value": "value",
    "type": "w-input",
    "className": "w70"
}
```

### 5.4 状态映射表

```json
{
    "name": "statusPicMap",
    "displayName": "",
    "value": [
        {
            "name": 1,
            "picSrc": "/files/iconfont/image/...",
            "result": "[0, 50]"
        }
    ],
    "type": "w-custom-color"
}
```

### 5.5 图片填充方式

推荐把图片适配方式独立成字段：

```json
{
    "name": "fit",
    "displayName": "填充方式",
    "value": "cover",
    "type": "w-select",
    "className": "w70",
    "options": [
        {
            "name": "拉伸",
            "value": "100% 100%"
        },
        {
            "name": "覆盖",
            "value": "cover"
        },
        {
            "name": "包含",
            "value": "contain"
        }
    ]
}
```

---

## 6. `get-config.ts` 转译规范

### 6.1 统一图片 URL 处理

上传 / 在线地址的差异统一在 `get-config.ts` 中处理，例如：

```ts
backgroundImage: `url(${getPicUrl(itemBg?.bgImageSource === "upload" ? itemBg?.imageUrl : itemBg?.onlineUrl)})`
```

### 6.2 差异图片策略输出

推荐统一输出：

```ts
diffPicOption: {
    useDiffPic: itemBg?.bgImageType === "diffPic",
    useOrderType: itemBg?.bgMapType === "byOrder",
    orderOption: itemBg?.orderPicSrc,
    picStatusKey: itemBg?.picStatusKey,
    mapOption: itemBg?.statusPicMap,
}
```

### 6.3 推荐输出结构

图片类配置建议统一整理为三类结果：

1. 主背景样式：`backgroundStyle`
2. 图片附加样式：`backgroundImgStyle`
3. 映射策略对象：`diffPicOption`

### 6.4 基本要求

1. 图片 URL 的组装统一在此层或专用工具中完成。
2. `index.ts` 不应再关心图片来源是上传还是在线地址。
3. `index.ts` 只关心最终图片样式以及映射规则。

---

## 7. `index.ts` 消费规范

### 7.1 允许做的事

- 根据索引匹配顺序图片
- 根据数据字段匹配状态图片
- 将解析后的图片样式挂到视图节点

### 7.2 不允许做的事

- 重新判断 `upload` / `onlineUrl`
- 重新判断 `samePic` / `diffPic`
- 直接读取原始 `imageUrl` / `onlineUrl` 后手工拼样式

---

## 8. 常见错误

### 错误 1：来源字段和 URL 字段混用

错误示例：

```json
{
    "name": "bgImage",
    "value": "http://..."
}
```

问题：无法区分上传图片还是在线地址。

### 错误 2：差异图片只定义映射表，不定义映射方式

错误示例：

```json
{
    "name": "orderPicSrc",
    "value": []
}
```

问题：缺少 `bgMapType`，组件无法判断按顺序还是按字段映射。

### 错误 3：组件里重做来源判断

错误示例：

```ts
const url = config.bgImageSource === "upload" ? config.imageUrl : config.onlineUrl;
```

正确方式：

- `get-config.ts` 完成来源归一
- `index.ts` 只消费解析后的图片结果

---

## 9. 最终约束

图片类配置必须严格遵循以下原则：

1. `settings.json` 只定义原始字段和联动关系
2. `get-config.ts` 统一做来源归一、映射策略输出、运行时样式转译
3. `index.ts` 只消费解析后的结构
4. 组件内不得重复判断原始模式字段或图片来源字段
