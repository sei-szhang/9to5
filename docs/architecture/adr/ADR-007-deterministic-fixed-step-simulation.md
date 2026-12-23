# ADR-007: Deterministic fixed-step simulation

**Status:** Accepted · **Date:** 2026-12-14

## Context
We want reproducible tests, repeatable demos, and later possibly replays.

## Decision
The simulation advances in fixed steps (default 30 Hz) independent of frame rate, using a seeded RNG and an injected clock. Rendering interpolates between the last two states.

## Consequences
- Same seed + same input commands = same result; tests can drive the sim headless.
- Input is converted to commands stamped with the tick number.
