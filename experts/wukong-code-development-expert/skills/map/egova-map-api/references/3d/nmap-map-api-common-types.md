# NMap Map API Common Types

> 本文档收录在多个 `NMap` 方法间反复出现的共享类型。

#### BasicMapAPI

- 类型：`BasicMapAPI`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `BasicMapAPI`: `BasicMapAPI` - 该字段的具体语义需要结合接口场景理解。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。

#### MapApiOptions

- 类型：`(MarkerOptions | HtmlMarkerOptions | RegionOptions | FlyToOptions | GlobeEventOptions | EffectOptions | DrawRegionOptions | StiOptions | SimplePlaneOptions | InstanceBoxOptions | LineOptions | GridGroundOptions | GlobeImageryFocusOptions | DrawLineOptions | ElementFocusOptions | ReleaseOptions | RemoveSceneOptions | CameraDetailOptions | GeoAnchorOptions | TerrainOptions | TerrainExaggerationOptions | RemoveLayersOptions | CrossSectionalAnalysisOptions | LongitudinalSectionalAnalysisOptions | FillAnalysisOptions | FloodAnalysisOptions | LightingSimulationOptions | HeightProfileAnalysisOptions | HeightControlAnalysisOptions | AspectAnalysisOptions | SlopeAnalysisOptions | WindowDaylightingAnalysisOptions | SiteDaylightingAnalysisOptions | SceneSettingsOptions | SceneLightEffectsOptions | ModelMarkerOptions | I3sOptions | LockOnOptions | VectorVideoProjectionOptions | MigrationPathOptions | CIMPackageOptions | CIMSemanticDataOptions | CaptureAtPositionOptions | DualScreenLinkageOptions | ViewCorridorAnalysisOptions | MeasureDistanceToolOptions | MeasureAreaToolOptions | FirstPersonViewOptions | FixedPointOrbitOptions | WeatherOptions | CreateBimClippingOptions | PipeSegmentOptions | GetBimTreeOptions | GetBimNodeFeatureIdsOptions | SetBimNodeVisibleOptions | ExpandBimFloorsOptions | RestoreBimFloorsOptions | BindIndoorRouteSourceOptions | FindIndoorRouteOptions | ClearIndoorRouteRenderOptions | UpdateIndoorRouteConstraintsOptions) & { sceneID?: string | undefined; }`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `MapApiOptions`: `(MarkerOptions | HtmlMarkerOptions | RegionOptions | FlyToOptions | GlobeEventOptions | EffectOptions | DrawRegionOptions | StiOptions | SimplePlaneOptions | InstanceBoxOptions | LineOptions | GridGroundOptions | GlobeImageryFocusOptions | DrawLineOptions | ElementFocusOptions | ReleaseOptions | RemoveSceneOptions | CameraDetailOptions | GeoAnchorOptions | TerrainOptions | TerrainExaggerationOptions | RemoveLayersOptions | CrossSectionalAnalysisOptions | LongitudinalSectionalAnalysisOptions | FillAnalysisOptions | FloodAnalysisOptions | LightingSimulationOptions | HeightProfileAnalysisOptions | HeightControlAnalysisOptions | AspectAnalysisOptions | SlopeAnalysisOptions | WindowDaylightingAnalysisOptions | SiteDaylightingAnalysisOptions | SceneSettingsOptions | SceneLightEffectsOptions | ModelMarkerOptions | I3sOptions | LockOnOptions | VectorVideoProjectionOptions | MigrationPathOptions | CIMPackageOptions | CIMSemanticDataOptions | CaptureAtPositionOptions | DualScreenLinkageOptions | ViewCorridorAnalysisOptions | MeasureDistanceToolOptions | MeasureAreaToolOptions | FirstPersonViewOptions | FixedPointOrbitOptions | WeatherOptions | CreateBimClippingOptions | PipeSegmentOptions | GetBimTreeOptions | GetBimNodeFeatureIdsOptions | SetBimNodeVisibleOptions | ExpandBimFloorsOptions | RestoreBimFloorsOptions | BindIndoorRouteSourceOptions | FindIndoorRouteOptions | ClearIndoorRouteRenderOptions | UpdateIndoorRouteConstraintsOptions) & { sceneID?: string | undefined; }` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。

#### DataSettings

- 类型：`DataSettings<D, T>`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `DataSettings`: `DataSettings<D, T>` - 该字段的具体语义需要结合接口场景理解。
  - `data?`: `D | undefined` - 原始输入数据；具体形态取决于接口要求。
  - `dataType?`: `T | undefined` - 数据类型标记，用于帮助接口解析 `data`。
  - `idKey?`: `string | undefined` - 数据中作为要素唯一 ID 的字段名。
  - `lonKey?`: `string | undefined` - 经度字段名。
  - `latKey?`: `string | undefined` - 纬度字段名。
  - `altKey?`: `string | undefined` - 高度字段名。
  - `thicknessKey?`: `string | undefined` - 厚度字段名。
  - `valKey?`: `string | undefined` - 数值字段名，常见于热力图、统计图等接口。
  - `styleKey?`: `string | undefined` - 样式映射键字段名。
  - `timeKey?`: `string | undefined` - 时间字段名。
  - `statKey?`: `string | undefined` - 统计字段名。
  - `heightOffsetKey?`: `string | undefined` - 高度偏移字段名。
  - `headingKey?`: `string | undefined` - 航向角字段名。
  - `pitchKey?`: `string | undefined` - 俯仰角字段名。
  - `rollKey?`: `string | undefined` - 横滚角字段名。
  - `attitudePitchKey?`: `string | undefined` - 姿态俯仰角字段名。

#### StyleMapping

- 类型：`StyleMapping<D>`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `StyleMapping`: `StyleMapping<D>` - 该字段的具体语义需要结合接口场景理解。
  - `default`: `D` - 默认样式；没有命中其他样式键时使用。

#### StdPosition

- 类型：`{ longitude: number; latitude: number; height?: number | undefined; }`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `StdPosition`: `{ longitude: number; latitude: number; height?: number | undefined; }` - 该字段的具体语义需要结合接口场景理解。
  - `longitude`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `latitude`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `height?`: `number | undefined` - 高度。

#### FogConfig

- 类型：`FogConfig`
- 来源：`lib/NMap/interfaces/index.ts`

参数树：

- `FogConfig`: `FogConfig` - 该字段的具体语义需要结合接口场景理解。
  - `enabled?`: `boolean | undefined` - 是否启用当前项。
  - `visibilitySettings?`: `VisibilitySettings | undefined` - 可见性设置；具体语义需结合接口场景理解。
  - `density?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `heightFalloff?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `heightScalar?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `maxHeight?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `minimumBrightness?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `renderable?`: `boolean | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `screenSpaceErrorFactor?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `visualDensityScalar?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。

#### VisibilitySettings

- 类型：`VisibilitySettings`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `VisibilitySettings`: `VisibilitySettings` - 该字段的具体语义需要结合接口场景理解。
  - `min`: `number | "-Infinity"` - 最小生效值。
  - `max`: `number | "Infinity"` - 最大生效值。
  - `enabledTransition?`: `boolean | undefined` - 是否启用平滑过渡。

#### ZoomOpt

- 类型：`ZoomOpt`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `ZoomOpt`: `ZoomOpt` - 该字段的具体语义需要结合接口场景理解。
  - `duration?`: `number | undefined` - 动画持续时间。
  - `level?`: `number | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `easetype?`: `Easetype | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `autoOffset`: `boolean` - 该字段的具体语义需要结合接口场景理解。

#### OriginOptions

- 类型：`OriginOptions`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `OriginOptions`: `OriginOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `horizontalOrigin?`: `HorizontalOriginType | undefined` - 水平对齐方式。
  - `verticalOrigin?`: `VerticalOriginType | undefined` - 垂直对齐方式。

#### DistanceStyleSet

- 类型：`DistanceStyleSet`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `DistanceStyleSet`: `DistanceStyleSet` - 该字段的具体语义需要结合接口场景理解。
  - `scaleByDistance?`: `C4 | undefined` - 按距离缩放。
  - `translucencyByDistance?`: `C4 | undefined` - 按距离调整透明度。
  - `distanceDisplayCondition?`: `C2 | undefined` - 按距离控制显示区间。

#### PixelStyleSet

- 类型：`PixelStyleSet`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `PixelStyleSet`: `PixelStyleSet` - 该字段的具体语义需要结合接口场景理解。
  - `pixelOffset?`: `C2 | undefined` - 像素偏移。
  - `pixelOffsetScaleByDistance?`: `C4 | undefined` - 按距离缩放像素偏移。

#### HeightReferenceType

- 类型：`HeightReferenceType`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `HeightReferenceType`: `HeightReferenceType` - 该字段的具体语义需要结合接口场景理解。

#### HorizontalOriginType

- 类型：`HorizontalOriginType`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `HorizontalOriginType`: `HorizontalOriginType` - 该字段的具体语义需要结合接口场景理解。

#### VerticalOriginType

- 类型：`VerticalOriginType`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `VerticalOriginType`: `VerticalOriginType` - 该字段的具体语义需要结合接口场景理解。

#### EventType

- 类型：`EventType`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `EventType`: `EventType` - 该字段的具体语义需要结合接口场景理解。

#### C2

- 类型：`[number, number]`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `C2`: `[number, number]` - 该字段的具体语义需要结合接口场景理解。

#### C3

- 类型：`[number, number, number]`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `C3`: `[number, number, number]` - 该字段的具体语义需要结合接口场景理解。

#### C4

- 类型：`[number, number, number, number]`
- 来源：`lib/NMap/interfaces/mapApi/core.ts`

参数树：

- `C4`: `[number, number, number, number]` - 该字段的具体语义需要结合接口场景理解。

#### NearFarScalar

- 类型：`NearFarScalar`
- 来源：`lib/NMap/interfaces/mapApi/trace.ts`

参数树：

- `NearFarScalar`: `NearFarScalar` - 该字段的具体语义需要结合接口场景理解。
  - `nearFarScalar`: `[number, number, number, number]` - 该字段的具体语义需要结合接口场景理解。

#### BimTreeClassifyMode

- 类型：`"space" | "profession"`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `BimTreeClassifyMode`: `"space" | "profession"` - 该字段的具体语义需要结合接口场景理解。

#### BimTreeNodeLevel

- 类型：`"build" | "floor" | "structure"`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `BimTreeNodeLevel`: `"build" | "floor" | "structure"` - 该字段的具体语义需要结合接口场景理解。

#### BimTreeFeatureIdField

- 类型：`"objectid" | "elementID"`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `BimTreeFeatureIdField`: `"objectid" | "elementID"` - 该字段的具体语义需要结合接口场景理解。

#### BimTreeNode

- 类型：`BimTreeNode`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `BimTreeNode`: `BimTreeNode` - 该字段的具体语义需要结合接口场景理解。
  - `nodeId`: `string` - BIM 目录树节点唯一标识，必须使用 `getBimTree(...)` 返回的原始值。
  - `level`: `"build" | "floor" | "structure"` - 该字段的具体语义需要结合接口场景理解。
  - `label`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `rawName?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `rawCode?`: `string | undefined` - 该字段的具体语义需要结合接口场景理解。
  - `rawValue`: `string` - 该字段的具体语义需要结合接口场景理解。
  - `path`: `Array<string>` - 该字段的具体语义需要结合接口场景理解。
  - `featureCount`: `number` - 该字段的具体语义需要结合接口场景理解。
  - `visibilityState`: `"visible" | "hidden" | "partial"` - 该字段的具体语义需要结合接口场景理解。
  - `children`: `Array<BimTreeNode>` - 该字段的具体语义需要结合接口场景理解。

#### GetBimTreeOptions

- 类型：`GetBimTreeOptions`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `GetBimTreeOptions`: `GetBimTreeOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `classifyMode?`: `BimTreeClassifyMode | undefined` - BIM 目录树分类方式；`space` 为 `build -> floor -> structure`，`profession` 为 `build -> structure -> floor`。

#### GetBimNodeFeatureIdsOptions

- 类型：`GetBimNodeFeatureIdsOptions`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `GetBimNodeFeatureIdsOptions`: `GetBimNodeFeatureIdsOptions` - 该字段本身是一个配置对象，建议继续展开查看其内部字段。
  - `sceneID?`: `string | undefined` - 目标场景 ID；多场景模式下用于指向具体场景。
  - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
  - `nodeId`: `string` - BIM 目录树节点唯一标识，必须使用 `getBimTree(...)` 返回的原始值。
  - `idFieldName?`: `BimTreeFeatureIdField | undefined` - BIM 节点构件 ID 字段；可选 `objectid` 或 `elementID`，未传时默认返回 `objectid`。

#### BimNodeFeatureIdsResult

- 类型：`BimNodeFeatureIdsResult`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `BimNodeFeatureIdsResult`: `BimNodeFeatureIdsResult` - 该字段的具体语义需要结合接口场景理解。
  - `nodeId`: `string` - BIM 目录树节点唯一标识，必须使用 `getBimTree(...)` 返回的原始值。
  - `idFieldName`: `"objectid" | "elementID"` - BIM 节点构件 ID 字段；可选 `objectid` 或 `elementID`，未传时默认返回 `objectid`。
  - `ids`: `Array<string | number>` - 该字段的具体语义需要结合接口场景理解。

#### BimTreeResult

- 类型：`BimTreeResult`
- 来源：`lib/NMap/interfaces/mapApi/tileset.ts`

参数树：

- `BimTreeResult`: `BimTreeResult` - 该字段的具体语义需要结合接口场景理解。
  - `tree`: `Array<BimTreeNode>` - 该字段的具体语义需要结合接口场景理解。
  - `meta`: `{ layerName: string; classifyMode: BimTreeClassifyMode; levels: Array<BimTreeNodeLevel>; source: "b3dm-preparse+runtime-feature-binding"; totalNodeCount: number; leafNodeCount: number; warnings: Array<string>; partial: boolean; }` - 该字段的具体语义需要结合接口场景理解。
    - `layerName`: `string` - 图层名称；用于创建、查询或控制图层。
    - `classifyMode`: `"space" | "profession"` - BIM 目录树分类方式；`space` 为 `build -> floor -> structure`，`profession` 为 `build -> structure -> floor`。
    - `levels`: `Array<BimTreeNodeLevel>` - 该字段的具体语义需要结合接口场景理解。
    - `source`: `"b3dm-preparse+runtime-feature-binding"` - 该字段的具体语义需要结合接口场景理解。
    - `totalNodeCount`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `leafNodeCount`: `number` - 该字段的具体语义需要结合接口场景理解。
    - `warnings`: `Array<string>` - 该字段的具体语义需要结合接口场景理解。
    - `partial`: `boolean` - 该字段的具体语义需要结合接口场景理解。
