# ADR-014: Sandboxed JavaScript coding challenges

**Status:** Accepted (pending spike SP-5) · **Date:** 2026-12-14

## Context
The player is a software engineer; easy coding problems make the training concrete. The app runs offline in a browser, with no server.

## Decision
Challenges use JavaScript only, in three formats (write, predict, bug). Player code runs in a dedicated blob-URL Web Worker with network and storage APIs removed before execution, a hard time limit (the worker is terminated), and captured console output. Grading is deterministic (tests, exact output, line + fix choice).

## Consequences
- No LLM needed to grade code; results are reproducible.
- Only JavaScript is supported (other languages would require WASM runtimes; backlog).
- Player code runs on their own machine with only its own data; the sandbox protects the game state, not the user from themselves.
