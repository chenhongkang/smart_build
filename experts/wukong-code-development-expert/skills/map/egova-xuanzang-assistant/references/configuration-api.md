# Xuanzang Configuration API Contract

This reference reflects the frontend and backend inspected on 2026-10-13. Re-check current source before mutation.

## Standard 2D Maps

| Purpose | Method and path |
| --- | --- |
| Map groups | `GET /unity/gis/resource-manager/gettilemapgroups?packUid=...&type=1` |
| Create/update group | `POST /unity/gis/resource-manager/posttilemapgroup` |
| Group tags | `GET /unity/gis/resource-manager/getmaptagbygroupid?groupId=...` |
| Tag dictionary | `GET /unity/gis/resource-manager/getmaptagdiclist` |
| Service types | `GET /unity/gis/resource-manager/gettileservicetypes` |
| Generate tile parameters | `POST /unity/gis/resource-manager/querytileparam` |
| Create/update map | `POST /unity/gis/resource-manager/posttilemap` |
| Map read-back | `GET /unity/gis/resource-manager/gettilemaps?mapGroupId=...` |
| Generated layers | `GET /unity/gis/resource-manager/gettilelayers?tileMapId=...` |

Creating a group automatically creates tags from the tag dictionary. Query standard tile parameters with `tileTypeId`, `startLevel`, `endLevel`, `regionCode`, and numeric `regionType`. Merge the returned WKID, origin, pixel size, URL, resolutions, scales, and coordinate extent into the save payload; add group/tag IDs, tag type, map name, region, levels, and `serviceToken`.

When the user does not choose a map category, select the live tag whose name is exactly `tile` (terrain map). An explicit map tag overrides this default.

The current known Tianditu IDs are 25 (longitude/latitude), 27 (projected), 31 (imagery), and 47 (dark longitude/latitude), but always match against the live service-type dictionary. Tianditu requires a nonempty authorization token.

At the start of every map-configuration interaction, make this exact standalone Markdown paragraph the first user-visible line of the first response: `**提示：第三方地图对接，需要联系研发处理。**` Preserve the bold Markdown formatting; do not present it as inline code or plain text. Display it before authentication instructions, Xuanzang service-address or project questions, parameter collection, inspection, tool calls, plans, status updates, or any other explanation. Do not postpone it until confirmation. This notice is informational and must also be shown when the user chooses a built-in standard provider; it does not block the standard Tianditu, Baidu, or Gaode workflow.

Built-in Tianditu, Baidu, and Gaode service types can use the standard workflow. A custom provider, private gateway, custom URL/header/script, provider-specific request signature, or map using a local/projected CRS without a verified transformation definition is a complex third-party basemap integration. Tell the user to contact R&D support and do not invent URLs, signatures, headers, tile-grid parameters, or coordinate conversions.

## Vector Services

| Purpose | Method and path |
| --- | --- |
| List | `GET /unity/gis/resource-manager/getvectorservicelist?packUid=...&cimTypeEnable=0` |
| Type dictionary | `GET /unity/gis/resource-manager/getvectorservicetypes` |
| Proxy dictionary | `GET /unity/gis/resource-manager/getproxytypelist` |
| Create/update | `POST /unity/gis/resource-manager/postvectorservice` |
| Import content | `POST /unity/gis/layerresource/savevectorcontent?serviceId=...&cimTypeEnable=0` |
| Layer tree | `GET /unity/gis/resource-manager/getlayertree?serviceId=...&cimTypeEnable=0` |

Payload fields are `name`, `url`, `serviceTypeId`, `proxyType`, `wkid`, `visibleStartLevel`, `visibleEndLevel`, `packUid`, optional `workspace`, and `cimTypeEnable: 0`.

Treat the live type dictionary as authoritative and support every item it returns. Select a type by exact `id` or exact `name`; do not enforce a bundled allowlist. Historical installations commonly expose ArcGIS map service, GeoServer, SuperMap map service, Tongtu GIS, SuperMap data service, and CIMServer entries, but IDs and availability may differ by environment. If a user-supplied name is ambiguous, return the live non-secret `id`/`name` choices and require an exact selection.

The `inspect` command returns the live `vectorServiceTypes` and `proxyTypes` dictionaries along with existing project resources. Use those values during preflight. After saving, verify that the read-back `serviceTypeId` equals the selected live dictionary ID, import content, and require a nonempty readable layer tree. A created service without imported layers is incomplete. Pass `workspace` when the selected live service type or deployment requires it; do not invent type-specific values.

## Layer Themes

| Purpose | Method and path |
| --- | --- |
| Theme list | `GET /unity/gis/resource-manager/getthemelist?packUid=...&cimTypeEnable=0` |
| Full selectable tree | `GET /unity/gis/resource-manager/getfulllayertree?packUid=...&cimTypeEnable=0` |
| Create/update theme | `POST /unity/gis/resource-manager/postlayertheme` |
| Save selected tree | `POST /unity/gis/resource-manager/postthemelayertree?themeId=...` |
| Theme tree read-back | `GET /unity/gis/resource-manager/getthemelayertree?themeId=...` |

Theme fields are `name`, `wkid`, `minX`, `minY`, `maxX`, `maxY`, `themeDesc`, `packUid`, and `cimTypeEnable: 0`. Save selected nodes in the exact tree structure returned by the full-tree endpoint, retaining all ancestors. Do not infer layer selection from theme name.

## POI Search And Location Description

At the start of POI-search configuration, before collecting or confirming parameters, display this exact standalone Markdown paragraph: `**提示：第三方兴趣点服务对接，需联系研发处理。**`

At the start of location-description/reverse-geocoding configuration, before collecting or confirming parameters, display this exact standalone Markdown paragraph: `**提示：第三方逆向兴趣点服务对接，需联系研发处理。**`

Preserve the bold Markdown formatting for both notices; do not present either notice as inline code or plain text. The notices are informational for built-in Tianditu, Baidu, and Gaode templates, while custom URLs, scripts, headers, signatures, private gateways, and nonstandard conversions still require R&D support before configuration.

| Purpose | Method and path |
| --- | --- |
| Forward templates/configs | `GET /unity/gis/resource-manager/poi-config/getpoiconfiglist?packUid=...&kind=1&reverse=false` |
| Reverse templates/configs | Same endpoint with `reverse=true` |
| Select/create from template | `GET /unity/gis/resource-manager/poi-config/createfromtemplate?templateId=...&packUid=...` |
| Save full config and tokens | `POST /unity/gis/resource-manager/poi-config/postpoiconfig` |
| Selective config update | `POST /unity/gis/resource-manager/poi-config/postselectivepoiconfig` |
| Service query/test | `POST /unity/gis/resource-manager/poi/query` |
| SM2 public key | `GET /unity/encryption/getencryptkey` |

Match templates by live `serviceType`, not numeric template ID:

| Platform | Forward | Reverse |
| --- | --- | --- |
| Tianditu | `TIANDITU` | `TIANDITU_REVERSE` |
| Baidu | `BAIDU` | `BAITU_REVERSE` (current backend spelling) |
| Gaode | `GAODE` | `GAODE_REVERSE` |

`createfromtemplate` creates or selects the project config and preserves the template URL/scripts. Before `postpoiconfig`, encrypt nonempty `url`, `beforeScript`, and `afterScript` with SM2 mode 1 and the live public key, exactly as the frontend's `sm2Encrypt` does. The skill uses its vendored `sm-crypto` build and does not depend on a checkout's `node_modules`. Tokens are sent in `tokens` and are not SM2-wrapped by this form.

Forward configuration should include the live region leaf code/name, extent, full region name, and query-region name. Reverse configuration does not require a region in the current UI. Preserve template headers and scripts. Read back the template list and require one selected config with a configured, non-invalid token. Redact token values from all output.

### Coordinate Conversion Meaning

`convertType` selects the conversion applied around the provider request. `convertParams` supplies deployment-specific coefficients or projection details only for conversion types that need them.

- Forward POI search: the provider returns coordinates in its own coordinate system. Convert from the provider result to the coordinate system rendered by the project's active 2D basemap.
- Reverse geocoding/location description: the map supplies the clicked/project coordinate. Convert from the basemap coordinate system to the longitude/latitude coordinate system expected by the provider.
- An empty `convertType` means the source and target already match; leave `convertParams` empty too.
- Built-in Tianditu/Baidu/Gaode conversions in the tables below use an empty `convertParams`.
- Types ending in or involving local `xy`, seven/four/six-parameter transforms, custom projected CRS conversions, and chained provider conversions can require deployment-specific `convertParams`. The parameter format and values cannot be derived safely from an EPSG number alone. Contact R&D support and do not guess them.

Provider coordinate systems are Tianditu = CGCS2000/WGS84-like longitude/latitude, Baidu = BD-09 longitude/latitude, and Gaode = GCJ-02 longitude/latitude. The configured standard basemap determines the rendered target: Tianditu longitude/latitude, Tianditu projected/WGS84 Web Mercator, Baidu plane, or Gaode plane. Always describe these values as `坐标系`/`coordinate system` in user-facing text.

Forward POI search recommendations. Every row uses the complete interest-point service name:

| Interest-point service | Baidu plane map | Tianditu projected map | Gaode plane map | Tianditu lon/lat map |
| --- | --- | --- | --- | --- |
| 百度兴趣点 | `bdll2bdmc` | `bdll2mkt` | `bdll2gjcmc` | `bdll2wgs84ll` |
| 天地图兴趣点 | `wgs84ll2bdmc` | `MKT` | `wgs84ll2gcjmc` | empty |
| 高德兴趣点 | `gcjll2bdmc` | `gcjll2wgs84mc` | `MKT` | `gcj02ll2wgs84ll` |

Reverse/location-description recommendations. Every row uses the complete reverse-interest-point service name:

| Reverse interest-point service | From Baidu plane map | From Tianditu projected map | From Gaode plane map | From Tianditu lon/lat map |
| --- | --- | --- | --- | --- |
| 百度逆向兴趣点 | `bdmc2bdll` | `mkt2bdll` | `gjcmc2bdll` | `wgs84ll2bdll` |
| 天地图逆向兴趣点 | `bdmc2wgs84ll` | `mkt2wgs84ll` | `gcjmc2wgs84ll` | empty |
| 高德逆向兴趣点 | `bdmc2gcjll` | `wgs84mc2gcjll` | `mkt2ll` | `wgs84ll2gcj02ll` |

`inspect` returns `poiConversionRecommendations` for all three platforms in both directions. Prefer the coordinate system of the configured standard basemap. If no map exists, WKID 4326/4490 may provisionally recommend Tianditu longitude/latitude and WKID 3857 may provisionally recommend Tianditu projected; tell the user that this must be checked again after the real basemap is configured. Multiple conflicting map coordinate systems, an unknown service type, or another WKID produces `status: manual`; advise contacting R&D support.

Each recommendation includes a complete `serviceName`: `天地图兴趣点`, `百度兴趣点`, `高德兴趣点`, `天地图逆向兴趣点`, `百度逆向兴趣点`, or `高德逆向兴趣点`. Use that full text in every displayed row and confirmation. Never use `同左`, `同上`, ditto marks, an empty repeated-name cell, or only the bare platform name. The reverse entries must explicitly include `逆向兴趣点`.

For every POI-search and location-description request, present a coordinate-conversion block after `inspect` and before mutation confirmation. Use these exact user-facing labels:

- `坐标转换方向`: for POI search, selected provider result coordinate to active 2D basemap coordinate; for location description, active 2D basemap/project coordinate to the selected provider's expected longitude/latitude coordinate.
- `底图坐标系`: the detected active standard-basemap coordinate system; when inferred only from the project WKID, clearly mark it as provisional.
- `服务坐标系`: the selected provider's result coordinate system for POI search or expected request coordinate system for location description.
- `推荐 convertType`: the applicable forward or reverse recommendation; render an empty value as `无需转换`.
- `推荐 convertParams`: the applicable recommendation parameters; render an empty value as `无需配置`.
- `推荐依据`: active standard basemap, or provisional project-WKID fallback when no basemap is configured.

When the applicable forward or reverse recommendation has `status: manual`, show the reported reason, state that no safe automatic conversion can be recommended, advise contacting R&D support, and do not guess or apply conversion values. When the recommendation is provisional, say that it must be reviewed after the actual basemap is configured.

When `configure-poi` omits `--convert-type` and `--convert-params`, it applies the safe recommendation automatically. Explicit arguments remain available only for reviewed configurations. Custom provider URL/scripts/headers, private gateways, signatures, projected/local CRS conversion, or unknown `convertParams` syntax are complex third-party POI integrations and require R&D support.

## Project Health Check

The portable checker also integrates the read-only endpoints used by the System Check page. See [inspection.md](inspection.md) for endpoint coverage, result interpretation, and the Markdown report contract. These endpoints supplement direct configuration inspection; they do not replace field-presence and selection checks.
