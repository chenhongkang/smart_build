# Portable Runtime

This skill package is self-contained at the library and script level. Copy the entire `egova-xuanzang-assistant` directory so that `scripts/`, `references/`, `agents/`, and `vendor/` remain siblings.

## Host Runtimes

- Python 3.10 or newer. The Python scripts use only the standard library.
- Node.js 18 or newer. It runs the bundled SM2 helper for POI, reverse-geocoding, and scene component style/data configuration.
- Network access from the WorkBuddy host to the user-supplied Xuanzang service address and any configured map or vector service.
- Optional Chrome debugging-mode launch and request-header inspection for the user-approved backup acquisition flow.

No Python package installation, npm installation, or Xuanzang source checkout is required. Set `XUANZANG_NODE` only when `node` is not on `PATH`.

## Runtime Credentials

Credentials are runtime session data, not distributable dependencies, and are never stored in this package. Follow [browser-auth.md](browser-auth.md): first show the user how to obtain `x-authorization` from Chrome or Edge Network tools and wait for the value. Debugging-mode Chrome acquisition is an opt-in backup that may run only after warning that all Chrome windows will close and receiving explicit confirmation. With `--auth-stdin`, stream one JSON object containing the nonempty raw token. Requests always use `x-authorization: bearer {token}` and `app-id: gis`; no source checkout or signing configuration is used.

`XUANZANG_TOKEN` remains a script-level fallback for direct script operators, but normal assistant operation must not use it or ask the user to set it. The assistant retains a manually supplied or opt-in backup-observed token only in volatile conversation memory. Map and POI provider keys remain in `XUANZANG_MAP_TOKEN` and `XUANZANG_POI_TOKEN` for the process that performs the write.

Never persist or export real credential values with the skill.

## Vendored Dependency

`vendor/sm-crypto/sm2.js` is the standalone browser build of `sm-crypto` 0.3.14. Its MIT license is stored beside it. See `vendor/THIRD_PARTY_NOTICES.md`.
