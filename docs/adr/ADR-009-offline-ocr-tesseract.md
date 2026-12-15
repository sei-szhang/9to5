# ADR-009: Offline OCR with Tesseract.js

**Status:** Accepted (pending spike SP-1) · **Date:** 2026-12-14

## Context
Room numbers and captions should be read automatically. No cloud services may see the plans.

## Decision
Use Tesseract.js with the `eng` fast model, bundled in the build. Crops are preprocessed (upscale 3×, binarize, invert white text) and recognized with character whitelists and pattern validation. Results are always shown for user confirmation.

## Consequences
- Adds ~5–15 MB to the build.
- If SP-1 fails in `file://` mode, OCR is offered only in `npm run serve` mode and manual labeling is used otherwise.
- From `file://`, the OCR core (WASM) and the language data MUST be embedded in the single worker blob: a blob worker cannot load another blob URL. (SP-1 finding, spec v1.2.)
