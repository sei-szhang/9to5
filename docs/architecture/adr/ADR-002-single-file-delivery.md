# ADR-002: Single-file HTML delivery

**Status:** Accepted · **Date:** 2026-12-14

## Context
The app must run on a locked-down laptop with no installs. Hosting options are limited.

## Decision
Ship one self-contained `9to5.html` (Vite + vite-plugin-singlefile) that opens from `file://`. All code, workers, assets and built-in worlds are inlined. `npm run serve` is an optional fallback for capabilities that need an HTTP origin.

## Consequences
- No dynamic chunk loading.
- Workers must come from blob URLs.
- File size is larger (budget 100 MB, raised from 35 MB on 2026-12-26), but the app loads once.
- Since 2027-01-01 this covers the local build only: the hosted version is split into files
  downloaded when needed (SCR-2550, doc 02 §6).
- `file://` behaviors (IndexedDB, CORS origin `null`, blob workers for the code sandbox) must be verified (doc 01 §7).
