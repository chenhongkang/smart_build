# Xuanzang Project Inspection

Use this mode when the user supplies an exact project name and asks whether its configuration is normal. The operation is read-only. It must not create temporary maps or vector services, modify selections, or delete resources.

Before inspecting project resources, query the complete live project-group tree and search every returned group for the exact project name or UID. Do not search only the default `0006` group. The project must resolve exactly once across all groups. When an exact name occurs in multiple groups, report each matching non-secret group name/code and project UID, then require an exact UID. Include the resolved group name and code in the final report.

## Command

```powershell
python <skill-dir>\scripts\xuanzang_config.py check --base-url "http://localhost:8070/xuanzang-api/" --project-name "PROJECT"
```

Add `--auth-stdin` and stream the in-memory credential JSON when authentication was supplied directly. The command writes a Markdown report to stdout. Return that output in the chat window; create a `.md` file only when the user explicitly requests a saved file.

## Configuration Inspection

The report checks:

- Project name, administrative region, 2D WKID, and coordinate extent.
- Every standard 2D map: service type, WKID, origin, tile size, region, extent, levels, generated layers, and Tianditu authorization presence. Authorization values are never printed.
- Every vector service: name, type, redacted URL, WKID, proxy, display levels, and imported layer count.
- Every layer theme: name, WKID, extent, and selected leaf-layer count.
- Selected 2D POI and reverse-geocoding configurations: platform/type, region where applicable, and token presence. Token values are never printed.

Missing required fields, empty layer trees, and unselected POI configurations are configuration errors. If a configuration endpoint cannot be read, mark that section `未检测`; do not infer success from absence of data.

## Built-In System Checks

The command invokes the same read-only endpoints used by the resource-management System Check page:

| Check | Endpoint |
| --- | --- |
| Layer usage | `GET /unity/gis/resource-manager/checklayerusage?packUid=...` |
| POI | `GET /unity/gis/poi/checkpoidata?packUid=...` |
| Region data | `GET /unity/gis/region/checkregion?packUid=...` |
| Tile maps | `GET /unity/gis/tile/checktile?packUid=...` |
| Vector services | `GET /unity/gis/vector/checkvector?packUid=...` |
| Themes | `GET /unity/gis/vector/checktheme?packUid=...` |
| Index files | `GET /unity/gis/index/checkindex?packUid=...` |

Call all checks even when one subsystem fails. A transport, authorization, or server error is `未检测`, not `通过`. Do not render the `tokens` field returned by the POI check.

## Interpretation

- `正常`: no configuration error and no unavailable check.
- `存在异常`: at least one definite configuration or system-check failure.
- `部分未检测`: no definite failure, but at least one configuration or system-check result was unavailable.

For an inaccessible tile map, advise checking whether the Xuanzang server can reach the selected map provider and whether the provider key is valid and within quota. For an inaccessible vector service, advise checking server-side access to its configured URL. For an unavailable POI service, advise checking server-side provider access and key validity/quota without exposing the key.
