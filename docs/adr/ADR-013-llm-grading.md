# ADR-013: LLM grading of open answers

**Status:** Accepted · **Date:** 2026-12-14

## Context
Free-text answers make the training meaningful, but the local model may be weak, slow or unavailable, and players may try to manipulate it.

## Decision
Grade against an authored rubric (weighted criteria, reference answer, key points) with strict JSON output; recompute the overall score from the criteria; map it to a multiplier clamped to 0.5–1.5; treat the answer as quoted, untrusted data; maintain calibration and injection test cases per rubric; fall back to authored multiple choice (or ×1.0) on timeout or failure; support record/replay for demos.

## Consequences
- The LLM can't break the economy or the game state.
- Quality depends on rubric quality; calibration makes drift visible.
- Grading latency costs some game time at the decision rate (ADR-015).
