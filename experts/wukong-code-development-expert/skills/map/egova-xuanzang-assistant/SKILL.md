---
name: egova-xuanzang-assistant
description: Create, configure, and check Egova Xuanzang projects and scene components through HTTP APIs authenticated from the user's open Xuanzang browser session. Use for project creation in a selected live project group, standard 2D maps, vector services, layer themes, POI/reverse geocoding, project health reports, scene creation, adding component instances, configuring their required style/data settings, or business-scenario-aware scene component reports for an exact scene ID or UID.
---

# Egova Xuanzang Assistant

Create, configure, and check Xuanzang projects and inspect scene-component configuration through bearer-authenticated APIs. Let the user select a live project group during creation; default to the built-in system resource-package group (`0006`) when omitted.

## Read The Contracts

Read the relevant references before making requests:

- [references/project-api.md](references/project-api.md) for project creation.
- [references/browser-auth.md](references/browser-auth.md) before any project creation, project check, configuration, or scene check that calls Xuanzang APIs.
- [references/configuration-api.md](references/configuration-api.md) for maps, vectors, themes, POI, and reverse geocoding.
- [references/inspection.md](references/inspection.md) when checking a named project or interpreting system-check results.
- [references/scene-inspection.md](references/scene-inspection.md) when checking an exact scene ID and its component configuration.
- [references/component-schema.json](references/component-schema.json) is the bundled machine-readable audit baseline for every functional field in all 24 PC scene components, including source-derived labels and disabled-state impacts for every boolean setting.
- [references/portability.md](references/portability.md) when installing or exporting the skill outside a Xuanzang checkout.

The bundled contracts and live dictionaries are the runtime authority. Do not require a Xuanzang source checkout, read `setting.js`, or discover authentication/signing configuration from source files. Report material API drift rather than inventing endpoints or payload fields.

## Authentication And Secrets

When no usable token is retained for the active conversation, do not try to obtain it from the browser automatically. First show the exact `获取登录凭证的步骤（Chrome 或 Edge）` in [references/browser-auth.md](references/browser-auth.md), then wait for the user to send either the complete `bearer ...` value or the raw token. Strip one case-insensitive `bearer ` prefix, retain the raw token only in memory for the active conversation, and never display or persist it.

Browser acquisition is a backup option only. Always show the manual steps first, including when the user initially asks for automatic help. Then offer the backup, and use it only when the user explicitly chooses it. State that it launches Chrome in debugging mode and reuses the existing cookies, **will close all current Chrome windows**, and requires the user to save current pages first. Wait for explicit confirmation immediately before closing or restarting Chrome. Only then, and only when the runtime supports the operation, start the debugging session and observe `x-authorization` on a successful `/xuanzang-api/` request. Never claim acquisition succeeded unless the header was actually observed. On `401` or `403`, discard the expired token, show the manual steps again, and keep automatic acquisition as the same opt-in backup.

For every helper-script invocation, stream exactly `{"token":"..."}` to standard input and add `--auth-stdin`. Each process consumes the manually supplied or opt-in backup-observed token only in memory. Never pass it in command arguments, environment variables, commentary, final output, logs, reports, or files.

Every API request uses exactly these authentication headers:

- `x-authorization: bearer {token}`
- `app-id: gis`

Do not use cookies, AppId/AppCode discovery, nonce, timestamp, HMAC, or signature query parameters.

The skill bundles its SM2 implementation and does not require a Xuanzang checkout or `npm install` for POI configuration. Read service credentials from environment variables:

- `XUANZANG_MAP_TOKEN` for standard-map authorization such as a Tianditu `tk`.
- `XUANZANG_POI_TOKEN` for POI search and reverse geocoding.
- `XUANZANG_NODE` only when `node` is not on `PATH`.

Never pass secrets in command arguments. Never expose token values, authenticated headers, or map URLs containing substituted tokens in reports. Reusing a directly supplied credential authenticates later calls but does not authorize unrelated mutations; obtain the normal explicit confirmation for each write.

## Xuanzang Service Address

Require the user to enter the Xuanzang service address. In every user-facing prompt, confirmation, summary, and error, call this value `玄藏服务地址`; never call it `API根地址`, `API 根地址`, or `API root`. Its URL path must contain `-api`, for example `http://localhost:8070/xuanzang-api/`. Do not accept a web UI address such as `http://localhost:8070/`, do not read deployment configuration to transform it, and do not guess or append an API path. Ask the user for the correct Xuanzang service address when this validation fails.

## Project Inputs

For a new project, collect only missing values:

- Xuanzang service address containing `-api`.
- Exact project name.
- Region at province/city level or deeper.
- Numeric 2D EPSG/WKID.
- Project group selected from the live list by exact name or code.

Description is optional and defaults to empty. WebGL defaults to disabled. As soon as the Xuanzang service address and retained token are available, run the read-only `list-groups` command before asking the user to choose a project group. Present every returned group as a numbered list containing its name and code, mark category `0006` as the default when `defaultAvailable=true`, and ask the user to choose by number, exact name, or exact code. If the user explicitly declines to choose or requests the default, use `0006` only when it is available; otherwise require a live selection. Do not infer a group from a partial name, hide non-default groups, or reuse a stale hardcoded list.

Use `scripts/xuanzang_project.py` for group listing, read-only preflight, and creation. Pass the selected live name or code with `--group`; omit it only after the user chooses the marked default. Run `inspect`, show the normalized summary including the resolved group name and code, and ask for explicit confirmation immediately before `create`. The `--confirm-project-name` value must exactly equal `--name`. Scope duplicate detection to the selected group, refuse an exact duplicate there, and verify the created project and category by ID after the write.

List the current project groups without requiring project fields:

```powershell
python <skill-dir>\scripts\xuanzang_project.py list-groups --base-url "http://localhost:8070/xuanzang-api/" --auth-stdin
```

Add `--auth-stdin` to every command and deliver the retained token JSON through process stdin. Keep the credential out of the displayed command and all logs.

## Configuration Inputs

Resolve a target project by one exact `--project-name` or `--project-uid`. For the read-only `check` command, fetch the complete live project-group tree and search every group; never limit project inspection to the default `0006` group. If the exact name exists in more than one group, show the non-secret matching group names/codes and project UIDs, then require an exact project UID instead of guessing. Configuration reads and writes outside `check` retain their explicit/default group boundary.

Collect only the fields needed for the requested configuration:

- Standard map: map name, live standard-map service type, optional start/end levels, region override, and map tag. Default levels to `10-17` and the map tag to `tile` (terrain map) when the user does not specify them. Require `XUANZANG_MAP_TOKEN` for Tianditu.
- Vector service: name, an exact service-type ID or name from the live vector-service dictionary, URL, optional workspace, optional WKID, proxy type, and display levels. Default WKID to the project, proxy to normal, and levels to `0-24`. Support every type returned by the dictionary; never restrict selection to a bundled type list.
- Theme: name, optional description/WKID/extent, and explicit layer selection. Accept all layers only when the user says all; otherwise require exact layer/group IDs or names discovered from the live tree.
- POI search: platform (`tianditu`, `baidu`, or `gaode`), query region, and optional conversion settings.
- Location description: platform, optional region, and optional conversion settings. This is POI configuration with `--reverse`.

For standard Tianditu, Baidu, and Gaode POI templates, use `inspect.poiConversionRecommendations` to show the automatically recommended conversion before confirmation. The recommendation compares the provider coordinate system with the configured standard basemap coordinate system, falling back to project WKID only when no map exists. An empty `convertType` means no conversion is needed; standard built-in conversions use an empty `convertParams`. Read [references/configuration-api.md](references/configuration-api.md) for the full direction matrix and parameter meaning. Always describe these values as `坐标系`/`coordinate system` in user-facing explanations.

Show the applicable notice as a standalone bold Markdown paragraph before collecting or confirming parameters. Do not render it as inline code or plain text:

- Map configuration: `**提示：第三方地图对接，需要联系研发处理。**`
- POI-search configuration: `**提示：第三方兴趣点服务对接，需联系研发处理。**`
- Location-description configuration: `**提示：第三方逆向兴趣点服务对接，需联系研发处理。**`

Show these notices even when the selected service is a built-in standard provider. They are informational for built-in Tianditu, Baidu, and Gaode workflows and do not block normal configuration.

For map configuration specifically, the map notice must be the first user-visible line in the first response after recognizing the request. Show it before authentication instructions, Xuanzang service-address or project questions, parameter collection, inspection, tool calls, plans, status updates, or any other explanation. Do not postpone it until confirmation or repeat the user's details before it.

For location-description configuration, show its reverse-POI notice as a standalone bold Markdown paragraph at the start of the interaction, before collecting or confirming any configuration parameters. Do not render it as inline code or plain text.

For both POI-search and location-description configuration, after `inspect` and before asking for confirmation, print a concise coordinate-conversion explanation and recommendation with these exact labels: `坐标转换方向`, `底图坐标系`, `服务坐标系`, `推荐 convertType`, `推荐 convertParams`, and `推荐依据`. For POI search, the direction is from coordinates returned by the selected provider to the active 2D basemap coordinate system. For location description, the direction is from coordinates supplied by the active 2D basemap to the longitude/latitude coordinate system expected by the selected provider. Display `无需转换` when the recommended `convertType` is empty and `无需配置` when `convertParams` is empty. State whether the recommendation is based on the active basemap or only provisionally on the project WKID. If the applicable forward or reverse entry in `inspect.poiConversionRecommendations` returns `manual`, explain why no safe automatic recommendation exists, advise contacting R&D support, and do not proceed with guessed conversion values.

Use the complete `serviceName` from each `inspect.poiConversionRecommendations` entry whenever recommendations are shown. The only built-in display names are `天地图兴趣点`, `百度兴趣点`, `高德兴趣点`, `天地图逆向兴趣点`, `百度逆向兴趣点`, and `高德逆向兴趣点`. Write the complete name in every row, option, summary, and confirmation; never replace a repeated name with `同左`, `同上`, quotation marks, blank cells, platform-only abbreviations, or other ditto notation. This applies equally to forward POI and reverse/location-description recommendations.

Treat custom URL/scripts/headers, private gateways, provider-specific signatures, custom basemaps, projected/local coordinate systems, and conversion chains requiring deployment-specific parameters as complex third-party integration. Tell the user to contact R&D support before configuration. Do not invent provider scripts, signatures, `convertType`, or `convertParams`. This escalation does not block ordinary built-in Tianditu, Baidu, or Gaode templates and standard online basemaps.

Before any configuration write, run the read-only `inspect` command and summarize existing resources. Refuse same-name maps, vector services, or themes. Refuse updating an already selected POI template unless the user explicitly approves an update.

For vector-service configuration, use the `vectorServiceTypes` and `proxyTypes` returned by `inspect` to collect or confirm the user's selection before requesting mutation confirmation. Match a type exactly by live ID or live name. The legacy selectors `geoserver` and `tongtu` remain accepted when they resolve uniquely, but do not infer other ambiguous names; show the live non-secret choices and ask for an exact ID or name.

## Commands

Use `scripts/xuanzang_config.py`. It reads live dictionaries and templates rather than relying solely on bundled numeric IDs.

Check an exact project name and print a complete Markdown report:

```powershell
python <skill-dir>\scripts\xuanzang_config.py check --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT" --auth-stdin
```

The check command is read-only and does not require mutation confirmation. Before inspecting resources, it obtains all live project groups and searches each group for the exact project name or UID. The report identifies the resolved group. It combines direct configuration inspection with the seven live system-check endpoints for layer usage, POI, region data, maps, vectors, themes, and indexes. Run it with the normal credential handling rules, then return its Markdown stdout directly in the chat response. Do not replace the report with a prose summary, write a report file, expose raw JSON, or include token values unless the user explicitly requests a file. A failed subsystem must remain in the report as `未检测` with an actionable suggestion; do not treat it as a successful check.

Read all supported configuration without mutation:

```powershell
python <skill-dir>\scripts\xuanzang_config.py inspect --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT" --auth-stdin
```

Create a standard 2D map. Use the exact service name or ID returned by the live tile-service dictionary. Put a Tianditu key in `XUANZANG_MAP_TOKEN` first. Omitted level arguments default to `10-17`, and an omitted map tag defaults to `tile` (terrain map).

```powershell
python <skill-dir>\scripts\xuanzang_config.py configure-map --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT" --map-name "MAP" --service-type "25" --confirm-map-name "MAP" --auth-stdin
```

Create and import any vector service advertised by the live dictionary. The example uses a dictionary ID; an exact live dictionary name is also accepted:

```powershell
python <skill-dir>\scripts\xuanzang_config.py configure-vector --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT" --name "SERVICE" --service-type "101" --url "http://127.0.0.1:6080/arcgis/rest/services/example/MapServer" --confirm-service-name "SERVICE" --auth-stdin
```

The command is complete only when layer import succeeds and the read-back tree has at least one leaf. If import fails, report the created service ID and tell the user to check whether the Xuanzang server can access the service URL.

Create a theme with explicit layers or all imported layers:

```powershell
python <skill-dir>\scripts\xuanzang_config.py configure-theme --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT" --name "THEME" --layer "LAYER_ID" --layer "EXACT_LAYER_NAME" --confirm-theme-name "THEME" --auth-stdin
```

Use `--all-layers` only after explicit user approval. If a display name is ambiguous, use the node ID from the live tree.

Configure POI search. Put the platform key in `XUANZANG_POI_TOKEN` first:

```powershell
python <skill-dir>\scripts\xuanzang_config.py configure-poi --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT" --platform tianditu --region "PROVINCE/CITY/DISTRICT" --confirm-config "tianditu:forward" --auth-stdin
```

Configure location description/reverse geocoding:

```powershell
python <skill-dir>\scripts\xuanzang_config.py configure-poi --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT" --platform tianditu --reverse --confirm-config "tianditu:reverse" --auth-stdin
```

The POI command discovers the matching live template by `serviceType`, calls `createfromtemplate`, obtains the current SM2 public key, encrypts the template URL/scripts with the bundled `sm-crypto`, saves the token and selection, automatically applies a safe standard-map coordinate recommendation when conversion arguments are omitted, and verifies the selected config by read-back. Do not hardcode template IDs. If the script reports that conversion is manual, stop and advise R&D support instead of bypassing the check with guessed arguments.

## Scene Creation And Component Configuration

Browser-free lookup is mandatory: query scene groups, project groups, and project lists directly through the bundled Python HTTP Client in xuanzang_project. Never initialize, open, attach to, or navigate a browser for these lookups. Do not use Playwright/MCP browser tools, browser evaluation, browser-side fetch, or a browser automation execution channel merely to send HTTP requests, even if the page remains blank. Supply authentication through stdin under the existing secret-handling rules, never in executable code or tool arguments. If direct HTTP execution is blocked, request the necessary permission or report the blocker; do not fall back to a browser. Explicitly authorized authentication recovery or runtime preview remains a separate operation and does not authorize browser-backed list queries.

Mandatory initial selection: immediately after the service address and usable authentication are available, query and display two numbered live lists: scene groups with full hierarchy paths/codes, and accessible projects across every project group with names/UIDs/owning groups. Show both lists before waiting for selections. Do not wait for a scene name, business purpose, or component requirements before these read-only queries. Ask the user to choose a scene-group number and a project number; never substitute a request to supply a project name/UID or scene-group code. Obtain those identifiers from the selected live records instead. Follow pagination to obtain complete lists. Failed or incomplete queries block creation rather than justify guessed choices. Even a single result requires explicit acceptance. This mandatory workflow overrides any shorthand below about collecting project identifiers or offering groups only when unknown.

After every verified scene creation, query and display the selected project's live basemap objects and ask the user which object to use. Apply the post-creation basemap-selection workflow in references/scene-authoring.md to both basic and business scenes. Project selection is not basemap selection: never choose the first object, infer one from the project name, or leave a server-provided default unconfirmed. Show the list even when there is only one object; allow an explicit choice to defer without claiming map readiness. Configure the existing map instance after selection and write confirmation, or confirm its addition only when none exists, then verify readback.

Treat an ordinary request to add a component as a request to add AND configure it, not merely insert its default instance. Follow the add-and-configure workflow in references/scene-authoring.md: inspect live definitions, usage and project resources; collect missing required inputs; confirm addition plus configuration together; then save and verify style, metadata and data separately. Cover every applicable functional requirement while retaining valid defaults for optional settings. Do not offer add-only as the default scope. Allow deferred configuration only when the user explicitly requests or accepts it after seeing the missing fields and limitations. Reuse an existing matching instance when completing its configuration, rather than adding a duplicate. Never claim a fully configured or operational component from instance creation alone.

Before creating any basic or business scene, query and display live scene groups and live projects, then let the user select both the destination scene group and the project to use. Follow the selection workflow in references/scene-authoring.md. Do not merely ask for a project UID/category code, silently choose the first result, reuse a previous selection without approval, or default to project-group code 0006. A user-supplied exact selection may be reused only after live validation and explicit confirmation. Both selections must be resolved before mutation confirmation.

Distinguish basic scene creation from business-component setup. When creation scope is unclear, ask whether the user wants a basic scene or business-component setup; reuse any scope already stated. Do not list business purpose as a required creation input or block basic creation because it is missing. Collect the service address, authentication, project UID (or resolve an exact project name), scene name and live scene group. Offer to query unknown scene groups. Default to PC and a 1920-by-1080 canvas unless another device or size is requested; include defaults in confirmation.

When creation scope is unspecified, offer creation by business type as an optional choice, with basic creation remaining available. If the user chooses business-type creation, resolve the type to the supported baseline in references/scene-inspection.md and plan to add every required component role, not merely create an empty record. Resolve live component definitions and usage dictionaries, include map infrastructure and the complete required-component list in the write confirmation, then create the scene and add the confirmed components. Follow the detailed authoring workflow; choosing a business type is not by itself confirmation of live writes. Do not ask again when the user has already selected a type or basic creation.

Ask for a specific business purpose only when selecting/configuring business components or running a business-scene check. For a generic scene, inspect individual components without inventing a business type or invoking the business-scene check command. Explain that record creation alone does not make an operational scene; collect map requirements and obtain confirmation before adding/configuring map infrastructure. Report record creation, required-component presence, and operational readiness separately.

Read [references/scene-authoring.md](references/scene-authoring.md) before creating scenes, adding components, or configuring required fields. Use the bundled [default scene style](references/scene-default-style.json), live component definitions and usage dictionaries, separate SM2-encrypted style/data writes, explicit confirmation, and readback verification. Preserve existing unrelated fields. Never treat a successful POST as a complete operational scene. Authentication and secret handling remain unchanged.

Use `scripts/xuanzang_scene_author.py` for confirmed creation, addition and configuration through its Python functions. Pass configuration and credentials only in memory; do not save secret-bearing payloads. Continue using `xuanzang_scene.py` for read-only inspection. Follow the authoring reference for preflight and functional required-field checks before invoking write functions.

## Read-Only Scene Inspection

When the user asks to check a scene, require the Xuanzang service address, an exact numeric scene ID or exact 32-character/hyphenated scene UID, and a business scene type that can be uniquely matched to `全行业采集`, `执法`, or `一网统管`. Accept exact names, documented aliases, and unambiguous fuzzy text such as `行业采集场景`, `执法场景检查`, or `统管场景`. Normalize whitespace and punctuation, then use containment matching only after exact/alias matching. If the input matches none or more than one supported type, ask for a more specific value instead of guessing. Do not run a scene check without the business scene type. Obtain authentication with the manual-first flow in [references/browser-auth.md](references/browser-auth.md); use browser acquisition only when the user explicitly chooses the backup. Do not require a project name. Use `scripts/xuanzang_scene.py`; it reads the scene list to resolve the supplied ID or UID exactly once, obtains the detail by UID, and performs no writes.

```powershell
python <skill-dir>\scripts\xuanzang_scene.py check --base-url "http://localhost:8070/xuanzang-api/" --scene-id 123 --business-scene "执法" --auth-stdin
python <skill-dir>\scripts\xuanzang_scene.py check --base-url "http://localhost:8070/xuanzang-api/" --scene-id 275d847db4c949f0bcdbc3b77a83c1a3 --business-scene "一网统管" --auth-stdin
```

Stream the in-memory token JSON to stdin. Return the complete Markdown stdout directly in the chat window. Do not replace it with only a prose summary or save a report file unless the user explicitly requests a file. Never print raw scene JSON, credentials, authenticated headers, or provider URLs containing tokens.

The scene report must:

- Resolve the requested business scene type by exact/alias match first and unique fuzzy match second, print the canonical type in the report, and apply the required-component list in [references/scene-inspection.md](references/scene-inspection.md). Reject unmatched or ambiguous fuzzy input.
- Report every missing required role, duplicate required role, and recognized business component outside the selected scene's required list. Treat duplicate instances after the first as surplus. Exempt the map component as scene runtime infrastructure. Keep unrecognized components as `未检测` rather than guessing that they are surplus.
- Inspect every component's identity, module, disabled state, style readability, and data readability.
- Validate readable source-defined functional fields for every recognized component against the bundled 24-component schema, including types, allowed options, numeric ranges, tables, style templates, and nested object keys. Pure labels, titles, separators, and aggregate `源码配置项覆盖` are ignored. The map component's `二维底图`/`baseMap` remains a required check, while missing `developer.opt.multiMapEnable` and `developer.opt.standardWmsAppendWorkspace` are ignored.
- Print a separate row for every source-defined switch/checkbox and every readable common data switch. The row must show its current state and the concrete functional impact when disabled or not configured, based on the component runtime code recorded in the bundled schema.
- Treat a disabled optional switch as a valid configuration unless a component-specific rule requires it to be enabled. The impact column is explanatory and must not by itself turn an intentional disabled state into an error.
- For data-configuration switches only, normalize every unrecognized non-boolean value to disabled. Report `已关闭（原值无法识别，按关闭处理）`, then apply the component rule to that disabled state. Do not apply this coercion to source-defined style switches or checkboxes.
- Apply the component-specific rules in [references/scene-inspection.md](references/scene-inspection.md).
- Mark a definite mismatch as `异常`, a satisfied rule as `通过`, and an absent/unknown/version-drift field as `未检测`.
- Treat an unrecognized component as `未检测` after basic checks; never infer that an unknown component is normal.
- State which controlled-mode settings are prerequisites for business-side calls.
- State that runtime rendering, interaction, database connectivity, and business API invocation are outside this read-only configuration inspection.

Runtime inspection is self-contained and must not require the frontend source tree. `scripts/build_component_schema.py` is a maintenance-only generator used when deliberately updating the skill from a newer frontend checkout; it is not part of normal scene inspection.

## Mutation Rules

1. Perform all live dictionary, duplicate, layer-tree, region, and project checks before the first write.
2. Show a concise summary and obtain explicit user confirmation immediately before each requested write. Pass the exact confirmation option only after the user confirms.
3. Do not silently overwrite or delete existing resources.
4. If a multi-step operation partially succeeds, report the created resource ID and the failed step. Do not delete it unless the user explicitly requests cleanup.
5. Verify every successful write with the corresponding read endpoint. A successful POST alone is not completion.

## Failure Handling

- On `401` or `403`, discard the expired token, tell the user to log in to Xuanzang again, show the documented manual Network-panel steps, and retry the API operation once after the user supplies a fresh token. Offer debugging-mode browser acquisition only as the explicit opt-in backup described in [references/browser-auth.md](references/browser-auth.md).
- When the Xuanzang service address does not contain `-api`, stop and ask the user for the correct Xuanzang service address; never derive it from another URL.
- On unmatched region, WKID, service type, proxy type, template, tag, or layer, show only the non-secret live choices and ask for a supported value.
- On map failure, report the Xuanzang/API host. For preview failures, tell the user to check whether the Xuanzang server can access the selected Baidu, Gaode, Tianditu, or custom map service.
- On vector import failure, tell the user to check server-side access to the exact vector-service URL.
- On POI query failure, tell the user to check server-side access to the selected platform and the token's validity/quota without exposing the token.
- For complex third-party basemap or POI integration failures, state the unresolved provider, authentication, or coordinate requirement and advise contacting R&D support.

## Completion Criteria

- Project creation first presents the complete live group list, then uses the user's exactly resolved selection; category `0006` is used only when the user selects or accepts the default, and all requested/defaulted fields including `categoryCode` match read-back.
- Standard maps have a group, tag, tile map, generated tile layers, live service type, region, levels, and required authorization token.
- Vector services accept every uniquely selected live dictionary type, match name/type/URL/WKID/proxy/levels, and expose a nonempty imported layer tree.
- Themes match name/WKID/extent and contain at least one explicitly selected layer.
- POI or reverse-geocoding configuration is selected, uses the requested live template, has a configured non-invalid token, and matches the requested region when supplied.
- Project checks enumerate every live project group, resolve the exact name or UID once across all groups, identify the matched group in the report, inspect all supported configuration, call every available built-in system-check endpoint, redact credentials, and return the complete Markdown report in the chat window.
- Scene checks require a business scene type and resolve it by exact, alias, or unique fuzzy matching to one supported canonical type, report missing/duplicate/surplus business components, resolve the exact numeric ID or scene UID once, inspect every returned component without mutation, validate readable source-defined functional fields for all 24 recognized PC components while omitting aggregate `源码配置项覆盖`, check map `二维底图`/`baseMap`, list every boolean setting's disabled-state functional impact, apply semantic and common data-contract rules, preserve unknowns as `未检测`, redact credentials, and return the complete Markdown report in the chat window.
