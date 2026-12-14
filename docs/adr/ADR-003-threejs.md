# ADR-003: Three.js for rendering

**Status:** Accepted · **Date:** 2026-12-14

## Context
We need WebGL rendering of simple low-poly geometry on integrated graphics, with a mature, permissively licensed, well-documented library that AI models know well.

## Decision
Use Three.js (MIT). Babylon.js was considered; it is heavier and offers more engine features than we need.

## Consequences
- We write our own small systems (camera, cutaway, picking), which is good for LOC and learning.
- Performance depends on merging geometry and instancing (doc 07 budgets).
