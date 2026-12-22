# ADR-011: Isometric-style camera with see-through walls, plus first person

**Status:** Accepted, revised in spec 2.0 · **Date:** 2026-12-14

## Context
The game needs situational awareness, low GPU cost and audience-friendly viewing. Playtesting later asked for a close view as well.

## Decision
The default is a narrow-FOV perspective camera at 45° yaw (turnable) and 55° pitch that follows the player, with occluding walls made see-through and no ceilings. A first-person view with ceilings is one button away.

## Consequences
- The default view is cheap and readable.
- Walls, ceilings and marks have to work from both views.
