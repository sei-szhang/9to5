# sim

Deterministic fixed-step simulation (doc 08, ADR-007). Area: **Simulation**.

- **Public API** (`index.ts`): `createSimulation(spec, models, options)` → `Simulation`
  (entities, `snapshots`, `currentRoom`, `nearbyConnector`, `useConnector`, floor choice,
  transitions, notices); `FixedStepLoop` (30 Hz, `SIM_CONFIG`); `CommandQueue` and `Command`
  (`MoveDir`, `MoveTo` with optional `interact`, `Interact`, …); `EntityStore`; collision
  helpers; `connectorUse`; `snapshotHash`.
- **Imports**: `core`, `world`. DOM-free.
- **Tests**: `npx vitest run --project unit src/sim` (includes determinism via `snapshotHash`).
- **Gotchas**: use the seeded `Rng`, never `Math.random`; all input enters as commands stamped
  with a tick. Path following re-paths when stuck (at most 3 times) and sidesteps door jambs
  (D-036). Player radius 0.28 m.
- **Phase 2**: `rules` (run/day state machine) will sit beside `sim` and depend on `core`,
  `content`, `world` (doc 02 §3).
