# 悟空组件库文字处理规范

> 适用范围：标题、数值、单位、百分比等文字区域的字体族、字号、字重、字间距、阴影及其运行时样式转译。
>
> 参考实现：
> - `examples/basic-info-25/config/settings.json:2922`
> - `examples/basic-info-25/utils/get-config.ts`
> - `examples/basic-info-25/index.ts`

---

## 1. 目标

文字类配置是组件中最常见的样式能力之一。该类配置必须在 `settings.json`、`get-config.ts`、`index.ts` 三层之间保持统一：

- `settings.json` 定义原始字段
- `get-config.ts` 转换为运行时文字样式对象
- `index.ts` 只消费解析结果，不重复处理原始值

---

## 2. 命名规则

文字类字段必须按“**区域前缀 + 字体属性**”命名。

### 2.1 推荐命名

#### 标题区

- `titleFontFamily`
- `titleFontWeight`
- `titleFontSize`
- `titleLetterSpacing`
- `titleShadowShow`
- `titleShadowOffsetX`
- `titleShadowOffsetY`
- `titleShadowBlurRadius`
- `titleShadowColor`

#### 数值区

- `valueFontFamily`
- `valueFontWeight`
- `valueFontSize`
- `valueLetterSpacing`

#### 单位区

- `unitFontFamily`
- `unitFontWeight`
- `unitFontSize`
- `unitLetterSpacing`

#### 百分比区

- `percentFontFamily`
- `percentFontWeight`
- `percentFontSize`
- `percentLetterSpacing`

### 2.2 禁止命名

- `fontSize`
- `fontWeight`
- `fontFamily`
- `letterSpacing`

以上字段因缺少区域语义，不允许直接用于正式组件配置。

---

## 3. `settings.json` 设计规范

### 3.1 基本原则

1. 字体族、字号、字重、字间距必须拆分为独立字段。
2. `settings.json` 中保存原始值，不保存最终 CSS 值。
3. 尺寸类字段不要直接写 `px`，统一在 `get-config.ts` 中补。
4. 相同区域的字段必须保持统一前缀。

---

## 4. `settings.json` 精确写法示例

以下示例参考 `basic-info-25` 的真实结构。

### 4.1 字体族

参考：`examples/basic-info-25/config/settings.json:2922`

```json
{
    "name": "titleFontFamily",
    "displayName": "字体",
    "value": "auto",
    "className": "w70",
    "type": "w-select",
    "$interface": true,
    "options": []
}
```

### 4.2 字重

参考：`examples/basic-info-25/config/settings.json:2938`

```json
{
    "name": "titleFontWeight",
    "displayName": "字体粗细",
    "value": "normal",
    "type": "w-select",
    "className": "w44",
    "options": [
        {
            "name": "常规体",
            "value": "normal"
        },
        {
            "name": "粗体",
            "value": "bolder"
        },
        {
            "name": "细体",
            "value": "lighter"
        }
    ]
}
```

### 4.3 字号

参考：`examples/basic-info-25/config/settings.json:2959`

```json
{
    "name": "titleFontSize",
    "displayName": "字号",
    "value": "16",
    "type": "w-select",
    "className": "w24",
    "options": [
        {
            "name": "12",
            "value": "12"
        },
        {
            "name": "14",
            "value": "14"
        },
        {
            "name": "16",
            "value": "16"
        }
    ]
}
```

### 4.4 字间距

`basic-info-25` 中已体现该字段语义，推荐在新组件中按以下形式定义：

```json
{
    "name": "titleLetterSpacing",
    "displayName": "字间距",
    "value": 0,
    "type": "w-input-number",
    "className": "w24"
}
```

### 4.5 标题区域示意组合

推荐将标题区域的文字设置组合为：

```json
[
    {
        "name": "titleFontFamily",
        "displayName": "字体",
        "value": "auto",
        "className": "w70",
        "type": "w-select",
        "$interface": true,
        "options": []
    },
    {
        "name": "titleFontWeight",
        "displayName": "字体粗细",
        "value": "normal",
        "type": "w-select",
        "className": "w44",
        "options": [
            { "name": "常规体", "value": "normal" },
            { "name": "粗体", "value": "bolder" },
            { "name": "细体", "value": "lighter" }
        ]
    },
    {
        "name": "titleFontSize",
        "displayName": "字号",
        "value": "16",
        "type": "w-select",
        "className": "w24",
        "options": [
            { "name": "12", "value": "12" },
            { "name": "14", "value": "14" },
            { "name": "16", "value": "16" }
        ]
    },
    {
        "name": "titleLetterSpacing",
        "displayName": "字间距",
        "value": 0,
        "type": "w-input-number",
        "className": "w24"
    }
]
```

---

## 5. `get-config.ts` 转译规范

### 5.1 基本要求

1. 所有尺寸类字段统一在 `get-config.ts` 中补 `px`。
2. 文字运行时样式应输出为组件可直接使用的对象。
3. 相同区域建议拆为：
   - 基础排版样式
   - 颜色样式
   - 阴影样式

### 5.2 推荐转译方式

```ts
commonStyle: {
    fontSize: dataOption?.titleFontSize + "px",
    fontFamily: dataOption?.titleFontFamily,
    fontWeight: dataOption?.titleFontWeight,
    letterSpacing: dataOption?.titleLetterSpacing + "px"
}
```

### 5.3 阴影字段建议输出方式

如果组件支持文字阴影，建议统一转译为：

```ts
textShadow: titleShadowShow
    ? `${titleShadowOffsetX}px ${titleShadowOffsetY}px ${titleShadowBlurRadius}px ${titleShadowColor}`
    : "none"
```

### 5.4 禁止事项

- 不要在 `settings.json` 中直接存 `16px`
- 不要在 `index.ts` 中再拼 `px`
- 不要让模板中直接判断字号、字重、字间距原始字段

---

## 6. `index.ts` 消费规范

### 6.1 推荐方式

组件应通过 getter 获取解析后的文字配置，例如：

- `titleOption`
- `infoOption`
- `percentOption`

### 6.2 允许做的事

- 根据 getter 结果挂载到模板
- 结合数据状态决定显示与否
- 对少量局部样式做运行时组合

### 6.3 不允许做的事

- 直接读取原始 `titleFontSize`
- 直接读取原始 `titleFontWeight`
- 直接在组件中重复拼基础文字样式对象

---

## 7. 常见错误

### 错误 1：字号直接带单位

错误示例：

```json
{
    "name": "titleFontSize",
    "value": "16px"
}
```

正确方式：

```json
{
    "name": "titleFontSize",
    "value": "16"
}
```

单位统一在 `get-config.ts` 中补。

### 错误 2：字体属性混成一个对象

错误示例：

```json
{
    "name": "titleFont",
    "value": {
        "size": 16,
        "weight": "normal"
    }
}
```

正确方式：拆分为独立字段。

### 错误 3：`index.ts` 重新处理原始字段

错误示例：

```ts
style.fontSize = this.config.titleFontSize + "px";
```

正确方式：

- `get-config.ts` 完成转译
- `index.ts` 只消费 `titleOption.commonStyle`

---

## 8. 最终约束

文字类配置必须严格遵循以下原则：

1. `settings.json` 只定义原始字段
2. `get-config.ts` 统一做转译、归并、派生
3. `index.ts` 只消费解析后的结构
4. 组件内不得重复判断原始模式字段或重复拼基础文字样式
