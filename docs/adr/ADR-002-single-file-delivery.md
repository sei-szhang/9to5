# ADR-002: Single-file HTML delivery

**Status:** Accepted · **Date:** 2026-12-14

## Context
The app must run on a locked-down laptop with no installs. Hosting options are limited.

## Decision
Ship one self-contained `9to5.html` (Vite + vite-plugin-singlefile) that opens from `file://`. All code, workers, WASM and OCR data are inlined. `npm run serve` is an optional fallback for capabilities that need an HTTP origin.

## Consequences
- No dynamic chunk loading; the editor is lazily initialized, not lazily loaded.
- Workers must come from blob URLs; OCR assets must be inlined (spike SP-1).
- File size is larger (budget 25 MB), but the app loads once.
- `file://` behaviors (IndexedDB, CORS origin `null`, blob workers for the code sandbox) must be verified (spikes SP-2, SP-3, SP-5).
