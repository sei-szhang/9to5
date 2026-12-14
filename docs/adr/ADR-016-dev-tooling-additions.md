# ADR-016: Additional dev-only tooling (playwright-core, globals)

**Status:** Accepted · **Date:** 2026-12-14

## Context
Doc 02 §2 lists the permitted dependencies. Two dev-only packages are needed that it does not list:

1. Spikes SP-1 to SP-4 must be verified in real Chrome from `file://`, offline. Doing that by hand on every
   build is slow and easy to get wrong.
2. The ESLint flat config needs browser and Node global definitions.

## Decision
- Add `playwright-core` (Apache-2.0, dev-only) to drive the system Chrome (`channel: 'chrome'`, no
  browser download) in `tools/spikes/run-spikes.mjs`. Later milestones may reuse it for browser smoke tests.
- Add `globals` (MIT, dev-only), the standard companion of ESLint flat configs.

Neither package is bundled into `9to5.html`.

## Consequences
- `npm run spikes` reproduces the spike results on any machine with Chrome installed.
- The license and audit CI jobs only consider production dependencies, so neither is affected.
