# ADR-010: Synthetic data only; real plans never in the repository

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

## Context
Real floor plans are sensitive and may not reach the repository or the AI that builds the game.

## Decision
The repository, tests and built-in scenarios use invented buildings and fictional people. A separate authoring assistant turns real plans into blueprints that stay on the user's machine.

## Consequences
- Tests are shareable and safe to show.
- Problems with real plans are reported as problem codes and reproduced with synthetic files.
