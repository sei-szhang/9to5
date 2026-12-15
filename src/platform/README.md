# platform

Browser adapters for the `core` ports (ADR-005). Area: **Shell**.

- **Public API** (`index.ts`): `SystemClock`, `IdbStorage` and `MemoryStorage`, `BrowserFiles`,
  `BrowserBlueprintFolder` (SCR-013, D-033), `OpenAiLlmClient`, `TesseractRecognizer`,
  `WorkerCodeRunner`, `probeCapabilities`.
- **Imports**: `core` only. May use the DOM, `performance`, `Date.now`.
- **Owns**: the IndexedDB layout (database version, stores). Storage changes are SCRs.
- **Tests**: `npx vitest run --project unit src/platform` (storage contract via
  `test/helpers/storage-contract.ts`; fakes in `test/fakes/`).
- **Gotchas**: spikes SP-1..SP-5 (`app/diagnostics`) exercise these adapters in a real browser.
