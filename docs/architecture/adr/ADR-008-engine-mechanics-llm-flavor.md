# ADR-008: The engine defines mechanics; the LLM only talks and scores manner

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

## Context
The available model may be weak or unavailable. The game must stay testable and balanced.

## Decision
All mechanics are deterministic data and code. The LLM writes colleague chat and AI Chat replies and scores chat messages into bounded social capital awards (strict JSON, validated, with code guardrails). It never grades tasks, changes PP or supplies facts to puzzles.

## Consequences
- Fully playable offline (social capital has an authored test question instead).
- The LLM cannot break game state.
