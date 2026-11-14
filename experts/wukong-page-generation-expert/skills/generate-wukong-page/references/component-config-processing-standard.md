# 悟空组件库配置项处理规范

> 适用范围：悟空组件库新增组件、存量组件新增配置项、样式能力扩展、图片映射扩展、交互配置扩展。
>
> 参考实现：
> - `examples/basic-info-25/config/settings.json`
> - `examples/basic-info-25/utils/get-config.ts`
> - `examples/basic-info-25/index.ts`

---

## 1. 目的

为保证悟空组件库在新增或调整配置项时具备统一的实现方式，本规范对以下三个层级的职责进行明确约束：

1. `settings.json`：定义编辑器可配置的原始字段
2. `get-config.ts`：将原始字段转换为组件运行时配置对象
3. `index.ts`：消费运行时配置对象完成渲染、样式计算与交互处理

通过本规范，统一解决以下问题：

- 配置字段命名不统一
- 配置项新增后只改一层，三层不同步
- `index.ts` 直接处理原始配置，导致组件逻辑混乱
- 字体、图片、颜色等样式配置缺少统一模式
- 新增配置项时没有固定接入流程

---

## 2. 总体原则

新增或修改任意配置项时，必须严格遵循以下链路：

```text
settings.json 定义原始配置项
    ↓
get-config.ts 统一归并、转译、派生
    ↓
index.ts 通过计算属性和方法消费解析结果
```

### 2.1 基本要求

1. 所有配置项必须先在 `settings.json` 中定义。
2. 所有运行时样式对象必须在 `get-config.ts` 中生成。
3. `index.ts` 不得直接深度处理原始配置字段。
4. 新增配置项时，必须同步检查 `settings / get-config / index` 三层是否全部完成接入。

---

## 3. 三层职责说明

### 3.1 `settings.json` 的职责

`settings.json` 负责描述“**编辑器允许用户配置什么**”。

它应承担以下职责：

- 定义字段名 `name`
- 定义展示名称 `displayName`
- 定义默认值 `value`
- 定义控件类型 `type`
- 定义联动显示关系 `relation`
- 定义分组结构与配置区域

#### 3.1.1 `w-label` 说明规范

`settings.json` 中的配置项除了定义字段值本身，还必须保证编辑器侧“字段含义可读”。

##### 适用要求

1. 对用户可见、语义不够直观、或采用双列布局展示的配置项，必须补充必要的 `w-label` 说明。
2. `w-label` 的职责是说明“这个配置项是干什么的”，不是承载默认值、业务逻辑或运行时计算。
3. 当某个控件本身展示形态较弱、只有选项值但缺少明确语义时，必须额外增加 `w-label`。
4. 当一个分组内包含多项并列配置（如宽高、开关、来源、上传地址、在线地址、解码类型等），应优先通过 `w-label` 保证每一项含义清晰。

##### 常见必须补 `w-label` 的场景

- `w-slider-buttons`
- `w-custom-radio`
- `w-select`
- `w-switch` 且放在 `header` 或展示文案不足时
- `w-checkbox` 成组出现时
- `w-image-upload` / `w-input` 成对出现的“上传 / 在线地址”场景
- 宽度、高度、数量、时长、间距、偏移量等并列数值配置

##### 可不单独补 `w-label` 的场景

以下情况可以结合现有布局酌情处理，不强制“一项控件对应一个 label”：

1. 当前分组结构已经能清楚表达字段含义，且控件本身展示名称足够明确。
2. 该字段只作为简单单项输入出现，不会与同组其他字段产生歧义。
3. 组件已有稳定布局规范，不补 `w-label` 也不会影响配置可读性。

##### 命名约定

label的name为空字符串。

##### className约定

1. className就是占一行宽度的百分比，必须满足label和控件的宽度之和为100%，或者label独占一行自己为100%。
2. 保证label和控件的排列正常可读。

##### 示例

```json
{
  "name": "",
  "displayName": "轮播时间",
  "value": "",
  "className": "w30",
  "type": "w-label"
},
{
  "name": "time",
  "displayName": "轮播时间",
  "value": 5,
  "type": "w-input-number",
  "className": "w70"
}

### 3.2 `get-config.ts` 的职责

`get-config.ts` 负责描述“**原始配置如何变成运行时配置对象**”。

它主要做三件事：

1. **归并**：将配置数组转成对象
2. **转译**：将字段值转换为 CSS 或运行时参数
3. **派生**：根据多个字段组合出最终渲染所需结构

### 3.3 `index.ts` 的职责

`index.ts` 负责描述“**组件如何使用解析后的配置对象进行渲染和交互**”。

允许做的事：

- 通过 getter 获取解析后的配置对象
- 根据数据索引匹配状态图、状态色
- 根据交互状态切换样式
- 根据配置态 / 展示态执行刷新逻辑

不允许做的事：

- 直接深读 `config.configuration`
- 直接判断原始字段，例如 `bgShow`、`bgGradient`、`onlineUrl`
- 在组件中重复拼接 `px`
- 在组件中重复判断单色 / 渐变 / 图片模式

---

## 4. 专项规范拆分

本规范将高频且易失控的三类能力拆分为独立子文档，新增或调整对应配置项时，应优先阅读对应专项规范。

### 4.1 文字处理规范

详见：`./component-config-text-standard.md`

适用内容：

- 标题、数值、单位、百分比的字体族、字号、字重、字间距
- 文字阴影
- 文字基础排版样式拆分
- `settings.json` 精确字段设计与 JSON 示例

### 4.2 颜色处理规范

详见：`./component-config-color-standard.md`

适用内容：

- 纯色
- 渐变色
- 自定义映射色
- 顺序映射 / 按状态映射
- `settings.json` 精确字段设计与 JSON 示例

### 4.3 图片处理规范

详见：`./component-config-image-standard.md`

适用内容：

- 统一图片
- 差异图片
- 上传图片 / 在线地址
- 顺序映射 / 按状态映射
- `settings.json` 精确字段设计与 JSON 示例

---

## 5. 配置项命名规范

所有配置项必须使用“**区域前缀 + 属性语义**”的方式命名，禁止使用无语义字段。

### 5.1 推荐区域前缀

- `title*`：标题区
- `value*`：数值区
- `unit*`：单位区
- `percent*`：百分比区
- `compBg*`：组件背景区
- `itemBg*`：单元格背景区
- `select*`：选中态区
- `decoration*`：装饰区

### 5.2 禁止项

- `fontSize`
- `fontColor`
- `bgType`
- `data1`
- `flag1`

以上命名因为缺少语义前缀，不允许在正式组件配置中使用。

---

## 6. `get-config.ts` 处理规范

### 6.1 第一步：归并配置数组

组件配置来自 `configuration` 数组，必须先统一转为对象。

#### 规范要求

1. 统一使用递归 reduce 方式进行归并。
2. `reduceConfig` 只负责结构归并，不负责业务拼装。
3. 字体族等通用值可在归并阶段做预处理。

### 6.2 第二步：输出运行时配置对象

`getConfigs` 必须作为唯一出口，输出结构化配置对象。

#### 推荐输出结构

- `style`
- `swiper`
- `bgOption`
- `itemBgOption`
- `decrationOption`
- `titleOption`
- `infoOption`
- `percentOption`
- `tendencyOption`
- `selectOption`
- `hoverOption`
- `noDataConfig`
- `loadingDataConfig`

#### 要求

1. 按功能域分组输出。
2. 每个功能域必须尽量做到“组件可直接使用”。
3. 不要把最终样式对象散落到多个不相关层级。

### 6.3 专项字段处理要求

文字、颜色、图片三类配置的具体转译规则，分别以下列专项规范为准：

- `./component-config-text-standard.md`
- `./component-config-color-standard.md`
- `./component-config-image-standard.md`

### 6.4 背景与边框处理规则

#### 背景

必须统一输出：

- `backgroundStyle`
- `backgroundImgStyle`

#### 边框

必须统一输出：

- `borderStyle`

#### 要求

1. 单色、渐变、图片背景三类模式在此层完成归一。
2. 普通边框与渐变边框的处理逻辑也必须在此层统一。

### 6.5 派生布局字段处理规则

像单元格宽高、装饰图片定位、标题定位、数值定位等字段，不应留给模板或组件临时计算。

必须在 `get-config.ts` 中派生得到。

#### 示例

- `swiperItemWidth`
- `swiperItemHeight`

#### 用途

- 图片宽高
- 图片定位
- 图标定位
- 标题定位
- 数值定位
- 百分比定位

---

## 7. `index.ts` 消费规范

### 7.1 通过 getter 消费配置

`index.ts` 必须通过 getter 获取解析结果，例如：

- `swiper`
- `bgOption`
- `itemBgOption`
- `decrationOption`
- `titleOption`
- `infoOption`
- `percentOption`
- `tendencyOption`
- `selectOption`
- `hoverOption`

#### 要求

1. getter 命名必须与 `get-config.ts` 输出字段保持一致。
2. getter 中不做复杂拼装。
3. 组件只消费已解析结果。

### 7.2 组件允许做的二次处理

组件中允许保留少量运行时方法，用于按数据项动态匹配：

- `getItemBgStyle`
- `getItemPicStyle`
- `getItemIconOption`
- `getTextColorStyle`
- `getStyleWithTitle`
- `getStyleWithValue`
- `handleStatusPic`

#### 这些方法的职责

1. 根据索引获取当前数据项
2. 根据映射规则匹配颜色或图片
3. 根据交互态返回局部样式

#### 不允许扩展的职责

- 解析原始配置项
- 判断配置模式
- 拼装基础样式对象

### 7.3 监听与刷新规范

当组件依赖派生配置发生变化时，应监听 `get-config.ts` 输出结果，而不是直接监听原始配置数组。

例如：

- `swiper` 变化后刷新轮播实例

#### 要求

1. 监听对象必须是运行时配置对象。
2. 刷新逻辑与配置解析逻辑分离。
3. 配置态与展示态刷新方式可不同，但不能混用。

---

## 8. 新增配置项的标准接入流程

新增任意配置项时，必须按以下步骤执行：

### Step 1：补 `settings.json`

先定义原始配置字段，包括：

- 字段名
- 默认值
- 控件类型
- 联动关系
- 所属分组

### Step 2：补 `get-config.ts`

将新增字段整理成运行时配置结构：

- 基础样式对象
- 显示控制字段
- 映射规则对象
- 派生值

### Step 3：补 `index.ts`

通过 getter 或已有方法消费解析结果。

### Step 4：补模板或样式使用点

让模板、渲染逻辑、交互逻辑真正接入新配置。

### Step 5：补文档

将新增配置项补入规范文档或字段说明文档。

如果属于文字、颜色、图片三类能力，必须同步更新对应专项规范文档。

---

## 9. 新增配置项 Checklist

新增配置项时，必须逐项检查：

### `settings.json`

- [ ] 是否新增了原始字段
- [ ] 是否设置了默认值
- [ ] 是否设置了正确控件类型
- [ ] 是否补充了联动关系
- [ ] 是否放入正确分组

### `get-config.ts`

- [ ] 是否完成数组归并后取值
- [ ] 是否完成运行时样式转译
- [ ] 是否补齐显示控制字段
- [ ] 是否补齐映射规则对象
- [ ] 是否补齐派生布局值

### `index.ts`

- [ ] 是否通过 getter 接入
- [ ] 是否避免直接读取原始配置
- [ ] 是否完成样式 / 图片 / 交互消费
- [ ] 是否未把解析职责写回组件中

### 模板 / 样式 / 交互

- [ ] 是否已接入模板展示
- [ ] 是否已接入交互逻辑
- [ ] 是否已覆盖配置态与展示态

### 文档

- [ ] 是否更新字段说明
- [ ] 是否更新总规范文档
- [ ] 是否更新对应专项规范文档

---

## 10. 最终结论

后续无论新增字体、图片、背景、边框、阴影、颜色映射还是交互配置，都应遵循以下固定原则：

### `settings.json`

负责定义“**有哪些配置项可以配**”。

### `get-config.ts`

负责定义“**这些配置项如何转换成组件可直接消费的运行时对象**”。

### `index.ts`

负责定义“**组件如何使用这些运行时对象完成渲染和交互**”。

因此，新增配置项时必须做到：

- 字段先定义在 `settings.json`
- 运行时对象统一整理在 `get-config.ts`
- 组件只消费 `get-config.ts` 的输出结果
- 三层必须同步修改，不能跳层处理
