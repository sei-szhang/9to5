# ADR-006: Occupancy-grid-centric world model

**Status:** Accepted · **Date:** 2026-12-14

## Context
Rendering, collision, pathfinding, line-of-sight (Phase 2 bots) and room segmentation all need a spatial representation.

## Decision
`BuildingSpec` stores vector data (walls, doors, room polygons). `world` derives one occupancy grid per floor (default 0.15 m cells) that serves collision, A*, line-of-sight and room lookup. The importer uses its own pixel-space grid for segmentation.

## Consequences
- One spatial truth for gameplay; simple, robust algorithms.
- Grid resolution limits precision (fine for this game).
- Grid is derived, never persisted (FR-BLD-04).
