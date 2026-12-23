# ADR-002: Single-file HTML delivery

**Status:** Accepted · **Date:** 2026-12-14

## Context
The app must run on a locked-down laptop with no installs. Hosting options are limited.

## Decision
Ship one self-contained `9to5.html` (Vite + vite-plugin-singlefile) that opens from `file://`. All code, workers, assets and built-in scenarios are inlined. `npm run serve` is an optional fallback for capabilities that need an HTTP origin.

## Consequences
- No dynamic chunk loading.
- Workers must come from blob URLs.
- File size is larger (budget 35 MB, raised from 25 MB on 2026-12-23), but the app loads once.
- `file://` behaviors (IndexedDB, CORS origin `null`, blob workers for the code sandbox) must be verified (doc 01 §7).
