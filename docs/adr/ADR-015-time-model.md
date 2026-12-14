# ADR-015: Time model — stopped while reading, reduced while deciding

**Status:** Accepted · **Date:** 2026-12-14

## Context
Time pressure creates the core tradeoffs, but a fully ticking clock punishes reading and typing; a fully stopped clock is unrealistic.

## Decision
Game time runs at full rate while roaming, **stops** while reading dialogue and emails, runs at a **reduced rate** (default 0.25) while choosing, typing answers, solving challenges, taking quizzes or building a deck, and jumps by fixed amounts for activities (eating, restroom, training sessions) and delayer conversations. The current mode is always shown on the HUD clock.

## Consequences
- Decisions still cost time, so thinking has a price without being punishing.
- The game clock is separate from physics (doc 08 §2a).
- Balancing uses one parameter (`decisionTimeScale`) plus content-defined costs.
