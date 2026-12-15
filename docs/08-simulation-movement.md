# 08 — Simulation, Controls and Movement

## 1. Entity model (`sim/ecs`)

A small entity-component store, not a general-purpose ECS framework:

- An entity is a number (`EntityId`). Components are plain data in typed stores (`Map<EntityId, T>` or struct-of-arrays where hot).
- Systems are functions `(world: SimWorld, dt: number) => void`, run in a fixed order.
- Components are designed so Phase 2 (NPCs, needs, quests, skills, items) and Phase 3 extend the model by **adding** components and systems, never by changing existing ones.

| Component | Fields | Phase |
|---|---|---|
| `Transform` | `floorId`, `pos: Vec2` (plan m), `facing: number` (rad) | 1 |
| `Motion` | `vel: Vec2`, `maxSpeed`, `accel` | 1 |
| `Collider` | `radius` (player 0.28 m) | 1 |
| `PathFollower` | `waypoints: Vec2[]`, `index`, `targetMarker?` | 1 |
| `Intent` | `moveDir: Vec2` (from keyboard), `hurry: boolean` | 1 |
| `PlayerTag` | — | 1 |
| `Interactable` | `kind` (`connector`, later `npc`, `quest-target`, `poi`), `radius`, `ref` | 1 |
| `Animation` | `state` (`idle`, `walk`, `hurry`, later `sit`), `phase` | 1 |
| `Appearance` | `bodyColor`, `accentColor`, `scale` | 1 |
| `Stats` | `Record<StatId, number>` (empty in Phase 1; needs meters in Phase 2) | 1 (placeholder) |
| `Inventory` | `slots: ItemRef[]` (empty in Phase 1) | 1 (placeholder) |
| `AiController` | `brain: BrainId`, `state`, `blackboard` | 2 |

## 2. Simulation loop (ADR-007)

```ts
const TICK_HZ = 30;            // config: sim.tickHz
const STEP = 1 / TICK_HZ;
const MAX_STEPS_PER_FRAME = 5; // avoids the spiral of death after a stall

function frame(nowMs: number) {
  accumulator += Math.min((nowMs - lastMs) / 1000, 0.25);
  let steps = 0;
  while (accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
    sim.step(commandQueue.drain(sim.tick));  // fixed step
    accumulator -= STEP; steps++;
  }
  render.update({ snapshots: sim.snapshots(), alpha: accumulator / STEP, dt });
}
```

- **System order per tick:** Commands → Pathfinding → Intent/Movement → Collision → Interaction → FloorTransition → Animation → (Phase 2 systems, between Interaction and Animation).
- **Pause** when the tab is hidden (`visibilitychange`) or a modal UI is open; resume without a time jump.
### 2a. Game clock hook (FR-EXT-05)

Physics always steps at the fixed rate. A separate **game clock** (Phase 2 `rules/clock.ts`) advances per tick by `STEP × gameMinutesPerRealSecond × modeRate`, where `modeRate` comes from the current time mode (doc 09 §3: roam 1.0, dialogue 0, decision 0.25, paused 0). Phase 1 provides the hook (a `TimeScaleProvider` consulted each tick, returning 1.0) and a `GameClock` interface. Fast-forwarded activities advance the clock in one step and play a short visual fast-forward.

- **Snapshots:** after each tick, the sim publishes immutable `EntitySnapshot`s (previous and current) so the renderer can interpolate positions and facing by `alpha`.
- **RNG:** `sim.rng` (seeded, e.g., mulberry32). The seed comes from `Settings.game.seed` or a random seed, recorded in the session.
- **Replay:** every command is stored with its tick in a `ReplayLog`. Same building + seed + log ⇒ identical state. Used by tests, and as an optional "demo replay" (backlog).

## 3. Controls (FR-MOV-01, FR-MOV-03)

| Input | Action |
|---|---|
| Left click on floor | Move to the point (path). A target marker appears. |
| Left click on an object | Opens the object menu (§3a); does not move |
| Hold left mouse | Continuous move toward the cursor (re-targets 5×/s) |
| W A S D / arrow keys | Direct movement relative to the camera; cancels any path |
| Shift (held) | Hurry (×1.5 speed). Phase 2 may give this a cost. |
| E | Interact with the nearest interactable in range |
| Right drag (horizontal) | Turn the camera (doc 07 §5) |
| Home | Reset the camera yaw to 45° |
| Mouse wheel | Zoom |
| M | Toggle minimap |
| Esc | Close the object menu if open; otherwise the pause menu |
| F3 | Debug overlay |

Input handling (`game/input.ts`) converts DOM events into **commands** stamped with the next tick:

```ts
type Command =
  | { t: 'MoveTo'; tick: number; target: Vec2 }
  | { t: 'MoveDir'; tick: number; dir: Vec2; hurry: boolean }   // zero vector = stop
  | { t: 'Interact'; tick: number; entity?: EntityId }
  | { t: 'ChooseFloor'; tick: number; connectorId: string; floorId: string };
```

### 3a. Object menu (FR-MOV-06)

- A left click within 0.75 m of an **object** (a POI, a stairs or elevator stop, or a door or opening within its half width) opens a small menu at the cursor instead of walking. Picking ignores wall tops: a click that hits a wall resolves against the floor point under the cursor, not an object behind the wall.
- The menu shows what the object is (vending machine and cafe come from `markers.vendors`), which room it is in (doors: the rooms on both sides, or "outside"), and its state (doors: open, or closed into a restricted area; stairs and elevator: the floors served; desks: start desk).
- Its entries are **actions**, kept as an open list: "Take Stair A" / "Call the elevator" (walk there, then interact on arrival), "Go here" (walk to the object), and Close (Esc). Phase 2 adds entries (buy from a vending machine, talk to an NPC, open a door) through the interactable registry (FR-EXT-03).
- A click on bare floor still walks, and holding the button still steers.

## 4. Movement and collision (FR-MOV-02)

| Parameter | Default |
|---|---|
| Walk speed | 2.2 m/s |
| Hurry speed | 3.3 m/s |
| Acceleration / deceleration | 14 m/s² |
| Facing turn rate | 12 rad/s (smoothed toward the velocity direction) |
| Arrival tolerance | 0.15 m |

**Collision** against the exact `CollisionGeometry` of the `FloorModel` (doc 07 §1: wall capsules, obstacle and restricted polygons, closed doors, bars across doors that lead outside), not against grid cells:
1. Move along X, then push the collider circle out of the geometry along X.
2. Repeat for Z. This gives natural sliding along walls.
3. Corner handling: if both axes are blocked but the diagonal is free, nudge along the diagonal by up to 0.05 m; when pushed against a wall end, sidestep along the wall.
4. Invariant (property-tested): over 10,000 random ticks, the collider never overlaps the geometry by more than 0.02 m, and its center never enters a `WALL`, `OBSTACLE`, `RESTRICTED` or `OUTSIDE` cell.

The nav grid flags are still used for room lookup, flood fills and that invariant.

## 5. Pathfinding

- **Clearance maps** per floor (computed with the `FloorModel`, doc 07 §1): `clearance` is the distance from the cell center to the exact `CollisionGeometry`; `reach` is the best distance among 3 × 3 samples inside the cell. A cell is **roomy** for an agent when `clearance` ≥ its radius and **passable** when `reach` ≥ its radius. Cell-quantized clearance is not enough: it rounds every gap down to whole cells and closes real gaps.
- **Search order:** first search roomy cells only (keeps paths away from walls); if no path exists, search passable cells.
- **A\*** on an 8-connected grid with octile distance, no corner cutting, and deterministic tie-breaking (lower h, then lower cell index). Node limit 250,000. Plain A* misses the 10 ms budget by 2–4× on open 400 × 280 office floors, so implementations are expected to use **Jump Point Search** pruning (no-corner-cutting variant) with buffers reused between queries; a property test checks that its path costs equal plain A*.
- **Target adjustment:** if the clicked cell is not traversable, use the nearest traversable cell within 2 m (breadth-first). Otherwise show "Can't go there" (short toast, cursor shake).
- **Smoothing:** string-pulling with line of sight on the same predicate that found the path (roomy or passable; supercover line test, no corner cutting), then remove collinear waypoints.
- **Re-path** if the path becomes blocked (Phase 2 NPCs don't block paths; doors never close in Phase 1).
- Performance: a cross-floor path request on a 1,600 × 1,100 px floor (~ 400 × 280 cells at typical scale) in < 10 ms.

## 6. Interaction and floor transitions

- **Interactables** in range (distance ≤ radius) are highlighted. The nearest one gets a key hint ("E — Take stairs").
- **Stairs:** if the stairwell has stops both above and below, show an Up/Down choice. Otherwise go directly.
- **Elevator:** show a floor picker with this connector's stops (current floor disabled).
- **Transition state machine** (`FloorTransitionSystem`):

```
Idle ──interact──► FadingOut (0.35 s) ──► Loading ──► FadingIn (0.35 s) ──► Idle
                                          │ build FloorModel (cached per floor)
                                          │ render.loadFloor()
                                          │ place player at the target stop's arrival point, facing away from the connector
```

- Player input is ignored during the transition. Paths are cleared.
- `FloorModel`s are cached for the session (LRU of 3 floors) to make return trips instant.
- The event `FloorChanged { from, to, via }` is emitted on the core event bus.
- NFR-PERF-03: < 1.5 s total, including a cold floor build.

## 7. Character (FR-MOV-05)

Procedural low-poly humanoid built from primitives:
- Torso: rounded box; head: icosphere; arms and legs: boxes pivoting at shoulders and hips; a flat ring under the player in the accent color.
- **Idle:** subtle breathing (torso scale ±1.5 %, 0.25 Hz).
- **Walk/hurry:** arm and leg swing by `sin(phase)`; phase advances with distance traveled (no foot sliding); slight body bob.
- Colors from `Appearance`. The player uses the accent color; NPCs (Phase 2) use a seeded palette.
- Height 1.75 m. Shoulders 0.45 m (wider than the collider; fine at this camera distance).

## 8. Play screen composition (`game` module)

- `PlayScreen` creates the sim, renderer, input handler, HUD and minimap; loads the `BuildingSpec`; spawns the player at `markers.spawn`, else at a seeded random `markers.startDesks` entry (standing next to the desk), else the first exit door's inside arrival point, else the walkable cell nearest the floor center.
- **Phase 1 HUD:** floor name, room name/label under the player, interaction hint, minimap, pause menu (Resume, Settings, Quit to menu).
- Phase 1 "free walk" has no clock or objectives. Phase 2 adds them through the extension points (doc 01 §5.8, doc 09 §18).

## 9. Testing requirements

- **Headless walk tests:** load each bundled preset (doc 03 §9), issue `MoveTo` commands to every labeled, non-restricted room's interior point, run until arrival (≤ 60 simulated seconds each), and assert arrival.
- **Cross-floor test:** spawn on floor 1 → walk to the stairs → interact → choose floor 2 → walk to room 206 → return by elevator (AC-2).
- **Collision property test:** 10,000 ticks of random `MoveDir` commands (seeded); the invariant in §4 always holds.
- **Determinism test:** the same seed and command log produce identical snapshot hashes at tick 1,000.
- **Pathfinding tests:** unreachable target, target inside a wall (adjusted), restricted room (unreachable), narrow door passable with radius 0.28 m, the 0.71 m gap beside the floor 2 stairs passable (before world scaling).
- **World scale tests:** see doc 07 §1a.
