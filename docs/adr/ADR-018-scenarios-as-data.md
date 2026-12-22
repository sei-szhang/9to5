# ADR-018: All gameplay content is data; 9to5 is an engine

**Status:** Accepted · **Date:** 2026-12-18

## Context
Environments, people, tasks and schedules should be writable by any AI and replaceable without code changes.

## Decision
A scenario is a folder of JSON files tied together by a `.scnr` package, each with a JSON Schema, cross-file checks and a Create from AI pack. Schemas are JSON Schema files bundled into the build and applied with Zod (the CSP forbids code-generating validators).

## Consequences
- New content needs no code; new mechanics need a schema change, a sample in the Full Scenario Test and an editor tab.
- Broken references are caught before play.
