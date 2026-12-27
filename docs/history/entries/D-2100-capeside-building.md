## D-2100: Capeside's building and the builder

- The builder's `blueprint` hook (from the Millwheel Bakery) carries the five floors, the round
  lounge, the stair and the lift: `tools/worlds/capeside/geometry.mjs`.
- One small kit change: a room with no door of its own may name an `entrance`, the room whose door
  leads into it, so that a meeting can be held in an open hub.
- The round floor is centered so that its lift stacks over the lift of the other floors (a lift's
  stops must align); its stairs sit inside the ring.
