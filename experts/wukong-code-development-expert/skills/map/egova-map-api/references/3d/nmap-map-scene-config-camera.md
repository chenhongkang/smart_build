# NMap SceneConfig Camera Guide

> 本文档面向需要配置地图初始化相机交互、近地浏览手感和地下精细观察手感的使用者。
> 优先依据 `lib/NMap/interfaces/index.ts`、`lib/NMap/src/defaultOptions/mapInitOptions.ts`、`docs/sceneConfig/scene-config.md` 与 `docs/sceneConfig/camera-near-ground-interaction.md` 整理。

## 适用问题

当用户的问题不是“该调哪个公开 map API”，而是下面这类“初始化配置怎么配”时，优先看本文件：

- `SceneConfig` / `engineConfig` / `cameraConfig` 应该怎么写
- 近地模式什么时候进入、什么时候退出
- 滚轮太快 / 太慢 / 太容易冲过头时该调什么
- 地下管线精细观察窗口如何配置
- 右键近地转头方向如何调整

## 配置入口

相机交互配置位于：

```ts
new NMap({
  engineConfig: {
    cameraConfig: {
      // 在这里配置
    },
  },
});
```

如果是多场景模式，则每个 `SceneConfig` 都可以单独配置自己的 `engineConfig.cameraConfig`。

## 建议回答顺序

当用户问“相机手感怎么调”时，建议按下面顺序组织答案：

1. 先说明配置入口是 `engineConfig.cameraConfig`
2. 再判断问题属于：
   - 进入/退出近地模式
   - 普通近地滚轮速度
   - 地下精细观察窗口
   - 右键转头方向
3. 给出最小配置片段
4. 再给调参建议和影响说明

## 常用字段

### 进入/退出近地模式

- `nearGroundInteractionEnterHeight`
  - 进入 `nearGroundStable` 的高度阈值
  - 值越大，越早进入近地模式
- `nearGroundInteractionExitHeight`
  - 退出 `nearGroundStable` 的高度阈值
  - 应明显高于 enter，高度边界才不容易抖
- `pan2DActivationThreshold`
  - 兼容字段
  - 新项目不建议再把它当主配置传播

### 普通近地滚轮手感

- `minimumZoomDistance`
  - 控制相机可贴近目标的安全余量
- `adjustZoomRateHeightThreshold`
  - 低空缩放限速开始生效的高度阈值
- `fixedMaxZoomRate`
  - 普通近地低空阶段的最大 `zoomRate`

### 地下精细观察窗口

- `nearGroundFineZoomUpperHeight`
  - 精细滚轮主窗口上边界
- `nearGroundFineZoomLowerHeight`
  - 精细滚轮主窗口下边界
- `nearGroundFineZoomMaxRate`
  - 精细滚轮主窗口内的专属最大 `zoomRate`

### 近地右键与基础开关

- `reverseNearGroundRightDragVertical`
  - 是否反转近地普通右键上下方向
- `enabledZoom`
  - 是否允许缩放
- `enabledTilt`
  - 是否允许倾斜/转头
- `enabledTranslate`
  - 是否允许平移

## 最小配置示例

### 1. 普通近地稳定浏览

```json
{
  "engineConfig": {
    "cameraConfig": {
      "nearGroundInteractionEnterHeight": 100,
      "nearGroundInteractionExitHeight": 150,
      "fixedMaxZoomRate": 20,
      "reverseNearGroundRightDragVertical": false
    }
  }
}
```

适用场景：

- 想要更稳定的贴地浏览
- 希望在离地较近时更早进入稳定交互，而不是等到很高空阈值才切换
- 不想继续沿用高空 Cesium 的鼠标点缩放手感

### 2. 地下管线精细观察

```json
{
  "engineConfig": {
    "cameraConfig": {
      "nearGroundInteractionEnterHeight": 100,
      "nearGroundInteractionExitHeight": 150,
      "fixedMaxZoomRate": 20,
      "nearGroundFineZoomUpperHeight": 5,
      "nearGroundFineZoomLowerHeight": -20,
      "nearGroundFineZoomMaxRate": 2
    }
  }
}
```

适用场景：

- 地下管线、井室、剖切面等需要慢速贴近观察
- 希望地下窗口内滚轮更细腻，不要一滚就越过目标
- 希望近地模式本身在更贴地的高度区间快速生效

### 3. 保守兼容旧项目

```json
{
  "engineConfig": {
    "cameraConfig": {
      "pan2DActivationThreshold": 3000,
      "reverseNearGroundRightDragVertical": true
    }
  }
}
```

适用场景：

- 老项目先平滑迁移
- 暂时不想马上显式写 enter/exit
- 接受近地进入时机继续更多受旧字段兼容语义影响

## 常见问法到参数映射

| 用户现象           | 优先检查                                                                                      |
| ------------------ | --------------------------------------------------------------------------------------------- |
| 进入近地模式太早   | `nearGroundInteractionEnterHeight`                                                            |
| 进入近地模式太晚   | `nearGroundInteractionEnterHeight`                                                            |
| 刚进近地模式就抖   | `nearGroundInteractionExitHeight`                                                             |
| 近地滚轮太慢       | `fixedMaxZoomRate`、`nearGroundFineZoomMaxRate`、`minimumZoomDistance`                        |
| 近地滚轮太猛       | `fixedMaxZoomRate`、`nearGroundFineZoomMaxRate`、`adjustZoomRateHeightThreshold`              |
| 右键上下方向不习惯 | `reverseNearGroundRightDragVertical`                                                          |
| 地下观察不够细     | `nearGroundFineZoomUpperHeight`、`nearGroundFineZoomLowerHeight`、`nearGroundFineZoomMaxRate` |

## 回答注意事项

- 这是 `SceneConfig` 初始化配置问题，不要误答成 `flyTo` / `lookAt` / `setView` 这类运行时公开方法问题。
- 当问题是“地图初始化时的交互手感怎么配”，应优先引用 `engineConfig.cameraConfig`。
- 当问题是“运行时把视角飞到哪里”，再回答 `flyTo` / `lookAt` / `setView`。
- 默认值说明优先与 `lib/NMap/src/defaultOptions/mapInitOptions.ts`、`docs/sceneConfig/scene-config.md`、`docs/sceneConfig/camera-near-ground-interaction.md` 保持一致；如果用户明确指定了项目自己的场景配置，则再以项目配置为准。

## 推荐源文件

- `lib/NMap/interfaces/index.ts`
- `lib/NMap/src/defaultOptions/mapInitOptions.ts`
- `docs/sceneConfig/scene-config.md`
- `docs/sceneConfig/camera-near-ground-interaction.md`
- `example/public/sceneConfig/apiTest.config.json`
