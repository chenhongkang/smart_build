# Xuanzang Scene Component Inspection

Use this mode when the user supplies an exact numeric scene ID or scene UID and asks whether the scene's component configuration is normal. The operation is strictly read-only. It must not create, update, disable, enable, or delete a scene or component.

## Command

```powershell
python <skill-dir>\scripts\xuanzang_scene.py check --base-url "http://localhost:8070/xuanzang-api/" --scene-id 123 --business-scene "执法" --auth-stdin
python <skill-dir>\scripts\xuanzang_scene.py check --base-url "http://localhost:8070/xuanzang-api/" --scene-id 275d847db4c949f0bcdbc3b77a83c1a3 --business-scene "一网统管" --auth-stdin
```

Acquire the credential with the manual-first flow in [browser-auth.md](browser-auth.md): show its DevTools Network-panel steps and wait for the user to provide `x-authorization`. Use debugging-mode browser acquisition only when the user explicitly chooses that backup and confirms after being warned that all Chrome windows will close. Stream the resulting value as `{"token":"..."}` on stdin. The script writes the complete Markdown report to stdout. Return that report in the chat window and create a `.md` file only when the user explicitly asks for one.

## Resolution And Safety

1. Query `POST /unity/gis/scene/pagescene` page by page.
2. Match a numeric `id` or UUID-like `uid` exactly once. Do not guess from a name or partial match.
3. Read `GET /unity/gis/scene/getscenedetail?uid=...` using the matched UID.
4. Inspect the returned component configuration locally. Do not call any mutation endpoint.

## Business Scene Component Baselines

`--business-scene` is required. Resolve it to one canonical type: `全行业采集业务场景`, `执法业务场景`, or `一网统管业务场景`. First accept an exact Chinese type, documented short form, or English alias. If no exact alias matches, normalize whitespace and punctuation and allow a unique bidirectional substring match, so inputs such as `行业采集场景检查`, `请检查执法场景`, and `统管场景` resolve automatically. Reject empty, unmatched, overly short, or ambiguous text; when more than one type matches, list the canonical matches and ask for a more specific value instead of guessing.

| Business scene | Required component roles |
| --- | --- |
| 全行业采集业务场景 | 面、市、单元网格、社区、街道、区县、遮罩、线、点、标识定位、几何查询、几何绘制、服务发布、兴趣点搜索 |
| 执法业务场景 | 标识定位、工具栏、兴趣点搜索 |
| 一网统管业务场景 | 点、面、标识定位、快捷图层、工具栏、兴趣点搜索、图层树 |

Apply these rules before the per-component configuration checks:

1. Each required role must resolve to exactly one component. Zero is `缺失/异常`; more than one is `重复/异常`, and every instance after the first is also listed as surplus.
2. A recognized functional component whose role is not in the selected business scene baseline is a surplus component. Report its name and recognized role as `异常`; recommend removal only when it has no documented extension requirement.
3. The map component is runtime infrastructure and is exempt from the surplus rule, but its normal configuration checks still apply.
4. An unrecognized component cannot be classified reliably. Report it as `无法归类/未检测`, not as surplus or normal.
5. Business-role presence and component configuration are independent. A required component with invalid configuration still fails its component detail checks; a correctly configured component cannot compensate for another missing role.

Administrative roles share the `Plane` module and are distinguished by the component name. Normalize a trailing `图层`; match `单元网格`, `社区`, and `街道` first, then names representing or ending in `区/县/区县`, then names representing or ending in `市`. Any other `Plane` is the ordinary `面` role. This ordering prevents names such as `社区` from being mistaken for `区县`.

## Common Checks

For every component, check that an ID or UID exists, the module can be identified, the component is not disabled, and style/data configuration can be read. A hidden component is reported as informational because hidden state can be intentional. For an unrecognized component, report the common checks plus `未检测` for component-specific rules; never mark an unknown component fully normal.

The bundled [component-schema.json](component-schema.json) is the machine-readable snapshot generated from every `packages/libs/src/pc/*/config/settings.json` file in the current frontend source. It covers functional configuration fields for 24 scene components. Labels, titles, and separators are UI metadata and are deliberately excluded. For each recognized component the checker:

1. Validates readable switch, checkbox, numeric, table, style-template, select-option, and source-defined numeric-range values.
2. Verifies nested keys declared by readable editor/object defaults without printing their values.
3. Marks an invalid value, option, type, or range as `异常`.

Do not print a `源码配置项覆盖` row or treat absent source fields as a standalone coverage result. Component-specific rules still report fields that are required for actual functionality.

When resolving style fields, treat the source `name` as canonical and use `displayName` only as a fallback alias. A later field's display alias must never overwrite another field's canonical name; for example, `baseMap3d.displayName=baseMap` must not shadow the configured 2D `baseMap` value.

## Disabled-State Impact Details

For every source-defined `z-switch` and `z-checkbox`, the schema stores the user-facing label, a concrete disabled-state impact, and the source settings/runtime files that define or consume the field. The generator fails when it encounters a new source switch without an impact rule, so component upgrades cannot silently omit this explanation.

The report prints each switch as its own row with the current state and the functional impact when disabled. It also reports every readable common data switch:

| Data switch | Impact when disabled |
| --- | --- |
| `controlledEnable` | The component stops accepting business-controlled data and uses its own data configuration. Editing and administrative-grid components have component-specific meanings stated in the report. |
| `queryParamEnable` | Configured query parameters are not applied or sent. |
| `dataFilterEnable` | Returned data bypasses the configured filter. |
| `paramConverterEnable` | Request parameters bypass the configured converter. |
| `fieldMapperEnable` | Returned fields retain their original names and bypass field mapping. |
| `refreshEnabled` | Periodic refresh stops; updates depend on initialization, explicit query, or business calls. |

A disabled optional switch is not automatically an error. The row confirms that its value is a valid boolean and explains the consequence. A separate component-specific rule marks it `异常` only when that component requires the capability, such as controlled mode for a trace component or fill for an administrative-grid plane.

For data-configuration switches, an unrecognized value is normalized to disabled rather than rejected as an invalid switch. The report states `已关闭（原值无法识别，按关闭处理）`; component-specific rules then evaluate that disabled state normally. Therefore, an unrecognized `controlledEnable` fails where controlled mode must be on, but passes the administrative-grid rule that requires it to be off. This normalization does not apply to style switches and checkboxes, which retain strict source-type validation.

For data-driven components, validate the common `IDataConfig` contract. `type` must be `STATIC`, `DYNAMIC`, or `GIS`; enabled query/filter/converter/mapper switches require their paired configuration; `DYNAMIC` requires `request`; `GIS` requires `serviceId` and `layerId`; and `STATIC.staticData`, when present, must be a list.

## Component Rules

| Component | Source-derived semantic checks |
| --- | --- |
| AI assistant (`AiBot`) | AI service URL and API key required. POI configuration is optional, but missing it makes AI POI actions unavailable. |
| Geometry drawing (`DrawGeometry`) | Component usage and default draw type required; all drawing, measurement, append, arrow, tooltip, position, and developer fields receive schema/type validation. |
| Feature editing (`EditGeometry`) | Component usage and default edit type required. Controlled mode on means business-supplied data and no backend submit; off, including an unrecognized value normalized to off, means component data/GIS submit mode. |
| Geometry query (`GeometryQuery`) | Component usage and vector `serviceId` required. |
| Glowing point (`GlowingPoint`) | Component usage, nonempty color scheme, positive scale, and `controlledEnable=true`. |
| Heat map (`HeatMap`) | Component usage, heat-map type, nonempty color scheme, X/Y/value fields, and `controlledEnable=true`. |
| Layer tree (`LayerTree`) | Component usage, expansion direction, and positive panel dimensions required; icon modes, query display, permissions, and part-key mapping receive schema validation. |
| Trace (`Trace`) | Data `controlledEnable=true`; otherwise the business side cannot call it. |
| City/district/street/community/cell-grid plane layer | Fill on, outline on, selected fill on, zoom-to-layer on; data `controlledEnable=false`; access `type` configured; `queryParamEnable=true`. |
| Normal plane layer (`Plane`) | Component usage, fill on, outline on, selected fill on, zoom-to-layer on, and data `controlledEnable=true`; otherwise the business side cannot call it. |
| Point layer (`Point`) | View focus/zoom on, point icon configured, component usage configured, and data `controlledEnable=true`. |
| Line layer (`Line`) | Component usage, arrow on, label style enabled, selected style enabled, zoom-to-layer on, and data `controlledEnable=true`. |
| Mask layer (`Mask`) | Fill on, outline on, zoom-to-layer on, data `controlledEnable=true`, and component usage configured. |
| Mark-map/location (`MarkMap`) | Component usage, POI/location config selection, view focus, cell-grid-code return, continuous marking, and icon configured; `developer.code.dataSourceType=1` for PG. |
| PC map (`Map`) | Map type required. 2D requires resource package, `baseMap`/`二维底图`, and engine; MapV26 also requires its engine URL. Ignore missing `developer.opt.multiMapEnable` and `developer.opt.standardWmsAppendWorkspace`. 3D requires resource package, `baseMap3d`, and `opt3d`. Unity requires resource package, service URL, and `optUnity`. AMap uses the component's built-in loader configuration. Explicit center mode requires X/Y. |
| Model layer (`Model`) | Model resource, positive scale, and `controlledEnable=true` required for business-supplied model data. |
| Overview map (`OverviewMap`) | Component usage and positive width/height required. |
| Path planning (`PathPlanning`) | Provider, provider key, path type, and basemap coordinate type required. |
| POI search (`PoiSearch`) | Component usage, positive result limit, and at least one POI provider or layer-search source required. |
| Quick layer (`QuickLayer`) | Component usage and at least one quick-layer item required. |
| Scale bar/zoom (`ScaleBar`) | Component usage, positive dimensions, and at least one enabled zoom/scale display item required. |
| Service publish (`ServicePublish`) | Component usage and a Xuanzang or GIS publish target required; enabled post-publish registration also requires workspace and data-store names. |
| Map switch (`SwitchBar`) | At least one 3D or Unity target must be enabled; all display/direction fields receive schema validation. |
| Tool bar (`ToolBar`) | Component usage, a nonempty tool list, and at least one enabled tool required. |
| 2D/3D view switch (`ViewSwitch`) | Component usage and positive width/height required. |

The semantic checks above are layered on the exhaustive field schema. The checker also accepts documented aliases and display-label matches where possible. When a component version no longer exposes an identifiable field, classify that item as `未检测` and advise checking version/schema drift instead of assuming success or failure.

## Maintaining The Source Snapshot

Runtime inspection is self-contained and never requires a source checkout. Only when deliberately updating the skill from a newer frontend source, regenerate the bundled schema:

```powershell
python <skill-dir>\scripts\build_component_schema.py --source-root <frontend-root> --output <skill-dir>\references\component-schema.json
```

Review runtime code before changing semantic or disabled-impact rules; a field's default value alone does not prove it is mandatory. Update `SWITCH_DISABLED_IMPACTS` in the generator for every added or renamed boolean field, then regenerate and review the source references embedded in the schema.

## Report Interpretation

- `正常`: every applicable check passed.
- `存在异常`: one or more definite configuration mismatches exist.
- `部分未检测`: no definite mismatch exists, but at least one field or component-specific rule could not be determined.

Configuration inspection does not prove that map rendering, interaction events, PG connectivity, remote services, or business calls work at runtime. Keep that limitation in the report.
