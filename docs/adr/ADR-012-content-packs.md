# ADR-012: Content packs as validated data with source traceability

**Status:** Accepted · **Date:** 2026-12-14

## Context
The game must teach real workplace knowledge, be adaptable to different organizations, and allow content to be generated from documents by another LLM. Facts must be trustworthy.

## Decision
All learning and gameplay content (NPCs, dialogue, quests, emails, challenges, rubrics, trainings, skills, talking points, presentations) lives in JSON content packs (doc 13). Every learning item cites `sourceRefs`. A validator checks structure and references, runs every challenge solution and snippet, and checks dialogue graphs. The engine never invents facts.

## Consequences
- New workplaces get new packs, with no code changes.
- Generated packs can be checked automatically; humans review facts quickly through `sourceRefs`.
- The schema must evolve carefully (`formatVersion`, migrations).
