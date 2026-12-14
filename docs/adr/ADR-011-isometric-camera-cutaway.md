# ADR-011: Diablo-style isometric camera with wall cutaway

**Status:** Accepted · **Date:** 2026-12-14

## Context
First-person and isometric views were compared. The game needs situational awareness (avoiding bots), tolerance of imperfect imported geometry, low GPU cost, audience-friendly viewing, and room for future RPG elements (skills, loot).

## Decision
Perspective camera with narrow FOV at fixed 45° yaw and ~55° pitch following the player, with walls between camera and player faded or lowered. No first-person mode.

## Consequences
- No ceilings needed; less art; cheaper rendering.
- Requires a robust cutaway so walls never hide the player.
