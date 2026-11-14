# 悟空组件库颜色处理规范

> 适用范围：标题、数值、单位、百分比、装饰区等区域的纯色、渐变色、自定义颜色映射。
>
> 参考实现：
> - `examples/basic-info-25/config/settings.json:3098`
> - `examples/basic-info-25/utils/get-config.ts`
> - `examples/basic-info-25/index.ts`

---

## 1. 目标

颜色类配置必须具备统一模式，避免每个组件用不同方式定义和消费颜色字段。

颜色处理统一分为三类：

1. 统一颜色
2. 渐变颜色
3. 自定义颜色映射

---

## 2. 命名规则

颜色类字段必须使用“**区域前缀 + 颜色语义**”命名。

### 2.1 标题区推荐字段

- `chooseTitleColor`
- `titleSingleColorType`
- `titleColor`
- `titleGradientStart`
- `titleGradientEnd`
- `titleMapType`
- `orderTitleColor`
- `titleStatusKey`
- `statusTitleMap`

### 2.2 数值区推荐字段

- `chooseValueColor`
- `valueSingleColorType`
- `valueColor`
- `valueGradientStart`
- `valueGradientEnd`
- `valueMapType`
- `orderValueColor`
- `valueStatusKey`
- `statusValueMap`

### 2.3 禁止命名

- `colorType`
- `fontColor`
- `customColor`
- `mapColor`

以上命名因缺少区域语义，不允许直接用于正式组件配置。

---

## 3. `settings.json` 设计规范

### 3.1 基本原则

1. 颜色模式字段与颜色值字段必须拆分。
2. 纯色、渐变、自定义映射必须显式区分。
3. 自定义映射模式必须同时包含：
   - 映射方式
   - 匹配字段
   - 映射表
   - 顺序映射表（如支持）
4. 联动显示必须通过 `relation` 控制，不允许把不同模式字段长期并排暴露。

---

## 4. `settings.json` 精确写法示例

以下示例参考 `basic-info-25` 的真实结构。

### 4.1 颜色模式入口

参考：`examples/basic-info-25/config/settings.json:3098`

```json
{
    "name": "chooseTitleColor",
    "displayName": "单选",
    "value": "titleSingle",
    "type": "w-slider-buttons",
    "needRelation": true,
    "className": "w70",
    "options": [
        {
            "name": "统一颜色",
            "value": "titleSingle"
        },
        {
            "name": "自定义",
            "value": "titleCustom"
        }
    ]
}
```

### 4.2 统一颜色下的纯色 / 渐变切换

参考：`examples/basic-info-25/config/settings.json:3127`

```json
{
    "name": "titleSingleColorType",
    "displayName": "单选",
    "value": "titleNormal",
    "type": "w-slider-buttons",
    "needRelation": true,
    "className": "w70",
    "options": [
        {
            "name": "纯色",
            "value": "titleNormal"
        },
        {
            "name": "渐变",
            "value": "titleGradient"
        }
    ],
    "relation": {
        "$&&": [
            "titleSingle"
        ]
    }
}
```

### 4.3 纯色值

参考：`examples/basic-info-25/config/settings.json:3163`

```json
{
    "name": "titleColor",
    "displayName": "",
    "value": "#FFFFFF",
    "type": "w-color-picker",
    "className": "w70",
    "props": {
        "isShowInput": true
    },
    "relation": {
        "$&&": [
            "titleSingle",
            "titleNormal"
        ]
    }
}
```

### 4.4 渐变起始色

参考：`examples/basic-info-25/config/settings.json:3192`

```json
{
    "name": "titleGradientStart",
    "displayName": "起始颜色",
    "value": "#00EAEE",
    "type": "w-color-picker",
    "className": "w70",
    "props": {
        "isShowInput": true
    },
    "relation": {
        "$&&": [
            "titleSingle",
            "titleGradient"
        ]
    }
}
```

### 4.5 渐变结束色

参考：`examples/basic-info-25/config/settings.json:3221`

```json
{
    "name": "titleGradientEnd",
    "displayName": "结束颜色",
    "value": "#9E2EC0",
    "type": "w-color-picker",
    "className": "w70",
    "props": {
        "isShowInput": true
    },
    "relation": {
        "$&&": [
            "titleSingle",
            "titleGradient"
        ]
    }
}
```

---

## 5. 自定义映射色字段规范

自定义映射色必须成套出现，不能只定义其中一部分。

### 5.1 映射方式

参考：`examples/basic-info-25/config/settings.json:3249`

```json
{
    "name": "titleMapType",
    "displayName": "",
    "value": "byOrderTitle",
    "type": "w-slider-buttons",
    "needRelation": true,
    "className": "w70",
    "options": [
        {
            "name": "按顺序",
            "value": "byOrderTitle"
        },
        {
            "name": "匹配参数",
            "value": "byParamTitle"
        }
    ],
    "relation": {
        "$&&": [
            "titleCustom"
        ]
    }
}
```

### 5.2 顺序映射颜色表

参考：`examples/basic-info-25/config/settings.json:3272`

```json
{
    "name": "orderTitleColor",
    "displayName": "",
    "value": [
        {
            "name": 1,
            "startColor": "red",
            "endColor": "blue"
        },
        {
            "name": 2,
            "startColor": "red",
            "endColor": "blue"
        }
    ],
    "type": "w-custom-color"
}
```

### 5.3 匹配字段

参考：`examples/basic-info-25/config/settings.json:3341`

```json
{
    "name": "titleStatusKey",
    "displayName": "",
    "value": "value",
    "type": "w-input",
    "className": "w70"
}
```

### 5.4 状态映射颜色表

参考：`examples/basic-info-25/config/settings.json:3354`

```json
{
    "name": "statusTitleMap",
    "displayName": "",
    "value": [
        {
            "name": 1,
            "startColor": "red",
            "endColor": "blue",
            "result": "[0, 50]"
        },
        {
            "name": 2,
            "startColor": "red",
            "endColor": "blue",
            "result": "(50, 100]"
        }
    ],
    "type": "w-custom-color"
}
```

### 5.5 模式含义说明

- `byOrderTitle`：按顺序映射
- `byParamTitle`：按字段值映射

---

## 6. `get-config.ts` 转译规范

### 6.1 纯色模式

输出普通 `color` 即可。

```ts
{
    color: titleColor
}
```

### 6.2 渐变模式

输出文字渐变样式。

```ts
{
    backgroundImage: `linear-gradient(to bottom, ${titleGradientStart} 0%, ${titleGradientStart} 30%, ${titleGradientEnd} 100%)`,
    "-webkit-background-clip": "text",
    "-webkit-text-fill-color": "transparent"
}
```

### 6.3 自定义映射模式

不要在 `get-config.ts` 中直接拍死最终颜色，而应输出映射规则对象，例如：

```ts
{
    useCustom: true,
    useOrderType: true,
    orderOption: orderTitleColor,
    statusKey: titleStatusKey,
    mapOption: statusTitleMap
}
```

### 6.4 基本要求

1. 模式判断统一在 `get-config.ts` 中完成。
2. `index.ts` 不应重复判断 `titleSingle` / `titleCustom`。
3. 颜色渐变基础样式统一在此层拼好。

---

## 7. `index.ts` 消费规范

### 7.1 允许做的事

- 根据索引匹配顺序色
- 根据数据字段匹配状态色
- 将解析后的样式对象挂到视图节点

### 7.2 不允许做的事

- 重新判断 `titleSingle` / `titleCustom`
- 重新拼接基础渐变样式
- 直接读取原始颜色字段再手工生成样式

---

## 8. 常见错误

### 错误 1：只有颜色值，没有模式字段

错误示例：

```json
{
    "name": "titleColor",
    "value": "#fff"
}
```

问题：看不出这是纯色、渐变还是映射色。

### 错误 2：自定义映射只定义表，不定义匹配方式

错误示例：

```json
{
    "name": "statusTitleMap",
    "value": []
}
```

问题：缺少 `titleMapType` 和 `titleStatusKey`，组件无法判断匹配方式。

### 错误 3：组件里重做模式判断

错误示例：

```ts
if (config.chooseTitleColor === "titleSingle") {
    // 组件内自行处理
}
```

正确方式：

- `get-config.ts` 完成模式归一
- `index.ts` 只消费解析后的结果

---

## 9. 最终约束

颜色类配置必须严格遵循以下原则：

1. `settings.json` 只定义原始字段和联动关系
2. `get-config.ts` 统一做模式判断、渐变转译、映射规则输出
3. `index.ts` 只消费解析后的结构
4. 组件内不得重复判断原始模式字段
