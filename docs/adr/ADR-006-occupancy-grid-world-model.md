# ADR-006: Occupancy-grid-centric world model

**Status:** Accepted · **Date:** 2026-12-14

## Context
Rendering, collision, pathfinding and room lookup all need a spatial representation.

## Decision
`BuildingSpec` stores vector data (walls, doors, room polygons). `world` derives one occupancy grid per floor (0.15 m cells) for pathfinding and room lookup, and exact geometry for collision.

## Consequences
- One spatial truth for gameplay; simple, robust algorithms.
- Grid resolution limits pathfinding precision, so collision and clearance use exact geometry (SCR-016).
- Derived data is never persisted.
