/**
 * How a scenario looks where it differs from the world's own (SCR-2650). A scenario's `look` is:
 *
 *   rooms          { room: presetId }            finishes of rooms
 *   move           { placementId: [room, at, yaw?, extra?] }
 *   add            [[id, furnishing, room, at, yaw?, extra?]]
 *   remove         [placementId]
 *   pictures       [wall(...) | floor(...)]      added, or in place of the one with the same id
 *   removePictures [pictureId]
 *
 * Only what differs is written, under `scenarios` in the finishes, furnishings and pictures.
 */

/** The scenarios that have a look of their own, as `[id, look]`. */
export const looksOf = (world) => world.scenarios.filter((s) => s.look).map((s) => [s.id, s.look]);

/** `{ scenarios }` from `part(look)` of every look, leaving out empty ones; nothing when none. */
export function scenarioParts(world, part) {
  const parts = looksOf(world).flatMap(([id, look]) => {
    const own = Object.fromEntries(
      Object.entries(part(look, id)).filter(([, v]) => v !== undefined && v.length !== 0),
    );
    return Object.keys(own).length > 0 ? [[id, own]] : [];
  });
  return parts.length > 0 ? { scenarios: Object.fromEntries(parts) } : {};
}

/** The world's placements as one look has them. */
export function placementsOf(world, { move = {}, add = [], remove = [] }) {
  const known = new Set(world.placements.map(([id]) => id));
  for (const id of [...Object.keys(move), ...remove])
    if (!known.has(id)) throw new Error(`no placement ${id}`);
  const moved = world.placements
    .filter(([id]) => !remove.includes(id))
    .map((p) => {
      const to = move[p[0]];
      if (!to) return p;
      const [room, at, yaw = p[4] ?? 0, extra = p[5] ?? {}] = to;
      return [p[0], p[1], room, at, yaw, extra];
    });
  return [...moved, ...add];
}
