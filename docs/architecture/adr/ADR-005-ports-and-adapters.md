# ADR-005: Ports and adapters with enforced module boundaries

**Status:** Accepted · **Date:** 2026-12-14

## Context
The blueprint compiler, world model, simulation and week rules must be testable in Node without a browser. AI-generated code tends to erode boundaries over time.

## Decision
Domain modules (`core`, `plan`, `world`, `sim`, `workweek`) are pure TypeScript. Browser capabilities are reached through port interfaces in `core/ports`, implemented in `platform`, and wired in `app/composition-root.ts`. dependency-cruiser enforces the dependency rules in doc 02 §3 in CI.

## Consequences
- Fast, deterministic unit and scripted-play tests.
- Architecture violations fail the build instead of accumulating.
- Slight indirection cost when adding a new browser capability (new port + adapter).
