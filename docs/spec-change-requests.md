# Spec change requests

Proposed changes to the spec package. The spec documents themselves are not edited (kickoff rule).

| ID | Date | Document | Proposal | Reason |
|---|---|---|---|---|
| SCR-001 | 2026-12-14 | doc 02 §8 (Security) | Replace "plus the configured LLM origin" with "plus `http:`/`https:` for the LLM endpoint configured at run time". | A meta CSP is fixed when the page loads, before Settings are read (D-004). |
| SCR-002 | 2026-12-14 | doc 10 §2 | End module `from` paths with `/` (`'^src/core/'`), and list the rules for `ui`, `render`, `sim`, `world` and `importer`. | `^src/sim` also matches `src/sim-utils.ts`. The doc 02 §3 table has more constraints than the sketch encodes (D-011). |
| SCR-003 | 2026-12-14 | doc 02 §2 | "TypeScript 6.0" (or "the newest version supported by typescript-eslint"). Add the dev-only tools `playwright-core` and `globals` (ADR-016). | D-002, ADR-016. |
| SCR-004 | 2026-12-14 | `fixtures/README.md` (Truth file contents) | State that `rooms[].labelAt` is the horizontal center of the label on its text baseline. | A crop centered on `labelAt` cuts the text in half (D-016). |
| SCR-005 | 2026-12-14 | ADR-009 (Consequences) | Add: "From `file://`, the OCR core and language data must be embedded in the single worker blob; a blob worker cannot load another blob URL." | SP-1 finding (D-005). |
| SCR-006 | 2026-12-14 | `prompts/implementation-kickoff.md` | Bring it in line with the variant sent in chat, or note which is authoritative (SP-5 placement, markers in M4, `content/` protection). | Two different versions exist (D-001). |
| SCR-007 | 2026-12-14 | doc 09 §18 | Replace the single `run` method with doc 02's `runFunction` and `runSnippet`. | Two definitions conflict; `predict` needs snippets (D-018). |
| SCR-008 | 2026-12-14 | doc 03 §7 invariant 1 | Say "positive signed area (shoelace) in image coordinates" instead of "counter-clockwise". | Image space is y-down, so "counter-clockwise" is ambiguous (D-019). |
| SCR-009 | 2026-12-14 | doc 02 §4 `StoragePort` | Add `deletePack`. Store packs as an opaque `StoredPack` record, since `core` cannot reference `ContentPack`. | D-020, D-021. |
| SCR-010 | 2026-12-14 | doc 13 §1, doc 09 | Define `GameBalance` (field names and defaults) or point to its definition. | Referenced but undefined (D-025). |
| SCR-011 | 2026-12-14 | doc 10 §3 (Performance row) | "Vitest timing tests (`npm run test:perf`)" instead of "Vitest bench". | Vitest 5 API change (D-030). |
| SCR-012 | 2026-12-14 | doc 08 §5 | Mention Jump Point Search as the expected way to meet the 10 ms budget on open office floors. | Plain A* misses the budget by 2–4× on 400 × 280 grids (D-028). |
