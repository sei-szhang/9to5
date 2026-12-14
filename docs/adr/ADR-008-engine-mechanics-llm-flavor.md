# ADR-008: Engine defines mechanics; LLM writes flavor only

**Status:** Accepted, amended in v1.1 (grading role; see ADR-013) · **Date:** 2026-12-14

## Context
The available local model (e.g., gpt-oss-120b) may be weak or unavailable. The game must stay testable and balanced.

## Decision
All mechanics (quest types, targets, rewards, timers, NPC behavior) are deterministic data and code. The LLM has exactly two roles: (1) **grading** free-text answers against authored rubrics, producing a score that is clamped into a bounded reward multiplier (ADR-013); (2) optional **flavor text** that never carries facts. Output is strict JSON, validated, cached (record/replay), with fallbacks on any failure. Workplace facts always come from authored content packs (ADR-012).

## Consequences
- The game is fully playable offline.
- Demo reliability through record/replay caching and offline content packs.
- The LLM can never break game state.
