# 08 — Simulation, Movement and Controls

**Contents:** [1. Loop](#1-loop) · [2. Movement and collision](#2-movement-and-collision) ·
[3. Pathfinding](#3-pathfinding) · [4. Doors and floors](#4-doors-and-floors) ·
[5. Controls](#5-controls) · [6. Testing](#6-testing)

## 1. Loop

A small entity-component store (player and NPCs) advanced at a fixed **30 Hz** (at most 5 steps
per frame, frame gap capped at 0.25 s), with previous and current snapshots interpolated by the
renderer. Order: commands, pathfinding, movement, collision, doors, interaction, floor transition,
animation. All input enters as commands stamped with a tick; with the same content, seed and
commands, state is identical.

## 2. Movement and collision

| Parameter | Value |
|---|---|
| Player speed | 2.2 m/s (always running) |
| NPC walking speed | 1.3 m/s |
| Acceleration | 14 m/s² |
| Turn rate | 12 rad/s |
| Collider radius | 0.28 m |
| Arrival tolerance | 0.15 m |

Speeds are at normal game speed. The **Game speed** setting scales the simulation's time (doc 05 §1),
so walking, pauses, doors and floor changes all move together.

Collision pushes the circle out of the exact geometry, X then Y, with sub-steps of 5 cm, a corner
nudge and a sidestep along wall ends. Where a wall at a slant stops both axes, the circle slides
along it (SCR-1992), so walls may run at any angle, and a curve is a run of short straight pieces.
The circle never overlaps geometry by more than 2 cm and its
center never enters a blocked cell.

## 3. Pathfinding

A* with Jump Point Search on the 8-connected grid, no corner cutting, deterministic ties, at most
250,000 nodes, under 10 ms. Search cells with clearance ≥ radius first, then any cell with reach ≥
radius. A blocked target moves to the nearest free cell within 2 m, else "Can't go there". Paths are
smoothed by line of sight and recomputed when stuck (15 ticks, at most 3 times).

## 4. Doors and floors

- A door opens when someone comes up to it heading through it: the player's walk route crosses its
  gap (within 1.5 m), or the held direction points at it (within 60° of straight on). Walking past,
  even brushing it, leaves it shut (SCR-830). Doors close once the player is 3 m away and at day end. Brisk Walk and Errand Runner raise
  the player's walking speed (doc 05 §2).
  Locked doors never open, and neither do doors to `outside`: reaching one refuses or asks to
  leave work (doc 05 §6, SCR-2591). An NPC's door opens the same way, from 1.2 m ahead of them to 0.9 m
  behind.
- Using stairs or an elevator (click within reach): stairs with stops both ways and elevators show a
  floor picker ("Stay here" is its ×). Fade out 0.35 s, place at the arrival point, fade in (the
  floor is already built). Input is ignored meanwhile. A locked floor refuses.

## 5. Controls

| Input | Action |
|---|---|
| Click / tap | Walk there; on a starting point, NPC, item, picture or connector within 1.8 m, use it (else walk to it). The starting point is also used from its approach point, and a click anywhere on its footprint counts |
| F | Use what is in reach, as the prompt above the clock does |
| Hold mouse | Keep walking toward the cursor |
| W A S D, arrows | Walk relative to the camera; cancels a path |
| Right-drag / press-drag (touch) | Turn the camera |
| Wheel / pinch | Zoom |
| M, Tab | Full map |
| T, C, R, H, G | Tasks, Calendar, Directory, Me (the character sheet), Settings |
| X | Exit (asks first) |
| Enter | Chat |
| Esc | Close the top dialog, else open or close the Menu |

First person: W/S or ↑/↓ forward and back, A/D or ←/→ turn, Q/E strafe (strafing and backing up keep the facing), right-drag looks. On touch
screens (SCR-2470) a finger landing on the left half holds a floating joystick there (up and down walk,
sideways steps sideways (SCR-2472); dead zone 15 %; the base follows a finger past the rim; it fades on release) and any other
finger looks around; a press under 0.3 s that stays put still counts as a tap. Bindings live in `src/game/keybindings.ts`. Open panels swallow keys.

A walk to something that can be used (by a click, the Directory, a map popup or auto play) ends
about 0.9 m in front of it, or at its authored approach point, and the player turns to it on
stopping. Using something already in reach turns to it as well. Steering or another walk gives up
the turn.

## 6. Testing

Collision property test over random input, determinism by snapshot hash, pathfinding edge cases,
and scripted walks through bundled worlds.
