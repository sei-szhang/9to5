# ADR-015: The office clock stops while reading and deciding

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

## Context
Time pressure creates the tradeoffs, but a clock that runs while the player reads punishes reading.

## Decision
Game time runs while walking and stops while a talk, task, meeting or Settings is open. It runs on under the Menu's other windows, such as the map and the task list. Meetings jump the clock to their end.

## Consequences
- Walking and looking things up in the Menu cost time; answering and deciding do not.
- The clock is separate from simulation steps.
