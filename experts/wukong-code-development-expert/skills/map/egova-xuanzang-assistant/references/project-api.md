# Xuanzang Project API Contract

This reference reflects the repository inspected on 2026-10-13. Re-check current source before a write when a checkout is available.

## Source Evidence

- Frontend package service: `frontend/webs/main-web/src/common/services/resource/package/index.ts`
- Frontend package form: `frontend/webs/main-web/src/views/app/resource-management/package/right-section/index.ts`
- Runtime authentication contract: fixed Bearer token headers described below
- Backend controller: `ResourcePackController.java`
- Backend entity/VO: `Project.java` and `ProjectVO.java`
- Save implementation: `ResourcePackServiceImpl.java`
- Built-in category seed: `xuanzang-changelog.xml`

## Xuanzang Service Address And Authentication

The user must supply the Xuanzang service address directly, such as `http://localhost:8070/xuanzang-api/`. In user-facing conversation, always call it `玄藏服务地址`, never `API根地址` or `API root`. The URL path must contain `-api`. Never read `lib/setting.js`, derive the service address from a web UI address, append a guessed path, or inspect a source checkout for authentication settings.

Every `/unity/` request carries these fixed headers:

```text
x-authorization: bearer {token}
app-id: gis
```

Obtain the token using the manual-first flow in [browser-auth.md](browser-auth.md): show the documented DevTools Network-panel steps and wait for the user to provide `x-authorization`. Debugging-mode browser acquisition is an opt-in backup only and requires a fresh warning and explicit confirmation before closing all Chrome windows. The helper scripts accept either source with `--auth-stdin`; stdin must be `{"token":"RAW_TOKEN"}`. Retain it only in volatile conversation memory and stream it to later invocations. After `401`/`403`, discard it, repeat the manual-first flow, and retry once after obtaining a fresh token. Never add nonce, timestamp, HMAC, or signature parameters, and never put the token in command arguments, environment variables, files, or output.

## Lookups And Create

| Purpose | Method and path |
| --- | --- |
| Project group tree | `POST /unity/gis/category/tree` |
| Region dictionary | `GET /unity/gis/resource-manager/getallregioninfo` |
| SRS dictionary | `GET /unity/gis/resource-manager/getsrsdiclist` |
| Project query | `POST /unity/gis/pack/queryresourcepacklist` |
| Project create | `POST /unity/gis/pack/postresourcepack` |

Query project groups with `condition.type=RESOURCE_PACK` and `condition.treeType=1`, then flatten any returned `children`. Before collecting the group selection, use `xuanzang_project.py list-groups` and display every live group with its name and code; mark built-in category `0006` as the default only when `defaultAvailable=true`. Accept a numbered choice only by mapping it back to that response, or accept an exact code or exact name. Prefer an exact code match; require an exact name to resolve once, and reject missing or ambiguous names while showing the refreshed non-secret live choices. Use `0006` only when the user selects or explicitly accepts an available default; if it is absent, require another live selection.

Resolve `areaCode`, slash-separated `areaName`, `areaType`, and `coordExtent` from the live region dictionary. Resolve WKID from the live SRS dictionary. Scope duplicate detection to the resolved group code.

Duplicate queries use SQL-like name matching, so compare returned names for exact equality. The save API does not itself prevent exact duplicate names.

Create payload fields are:

```json
{
  "name": "PROJECT",
  "projectDesc": "",
  "categoryCode": "RESOLVED_GROUP_CODE",
  "areaCode": "LIVE_REGION_CODE",
  "areaName": "PROVINCE/CITY",
  "areaType": 1,
  "coordExtent": "LIVE_REGION_EXTENT",
  "webglEnable": 0,
  "wkid2d": 4490
}
```

The create result is the numeric project ID. Query it back in the selected group and require one record matching ID, name, resolved category code, region fields, WKID, and WebGL flag. Capture the generated UID for later resource configuration.
