import { wallsOf } from "../geometry.mjs";

// The mill's plan: round and eight-sided floors as short straight walls (angles clockwise from
// north, y down), written out as a three floor blueprint.
export const C = [7.5, 7.5];
const round = (n) => Math.round(n * 100) / 100;

/** The point `r` meters from the mill's axis at `deg`. */
export const polar = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return [round(C[0] + r * Math.sin(a)), round(C[1] - r * Math.cos(a))];
};

/** Points along a circle from `from` to `to` degrees in `n` straight pieces. */
export const arc = (r, from, to, n) =>
  Array.from({ length: n + 1 }, (_, i) => polar(r, from + ((to - from) * i) / n));

export function blueprint({ name, building, floors, rooms, stair, start, exit }) {
  return {
    format: "9to5-blueprint",
    version: 3,
    simplename: "Blueprint",
    building: {
      id: building.id,
      name,
      units: "m",
      scale: { method: "known-measurement", estimated: false, notes: building.notes },
      wallHeightM: 3,
      floorToFloorM: 3.6,
    },
    floors: floors.map((f, i) => {
      const level = i + 1;
      const id = (s) => `f${level}-${s}`;
      const mine = rooms.filter((r) => (r.level ?? 1) === level);
      const connections = mine
        .filter((r) => r.door)
        .map((r) => ({
          id: id(`door-${r.id}`),
          kind: r.door.kind ?? "door",
          at: r.door.at,
          width: r.door.width ?? 1.1,
          connects: [id(r.id), id(r.door.to)],
        }));
      if (level === 1)
        connections.push({
          id: "f1-exit",
          kind: "double-door",
          at: exit.at,
          width: 1.8,
          connects: [id(exit.room), "outside"],
        });
      return {
        id: `f${level}-floor`,
        label: f.label,
        description: f.description,
        level,
        elevationM: i * 3.6,
        wallHeightM: 3,
        walls: wallsOf(mine, id),
        spaces: mine.map((r) => ({
          id: id(r.id),
          kind: r.kind ?? "room",
          label: r.label,
          type: r.type,
          polygon: r.poly,
        })),
        connections,
        obstacles: [],
        voids: [],
        pois:
          level === 1
            ? [{ id: "f1-poi-0", kind: "exit", at: exit.sign, space: id(exit.room) }]
            : [],
      };
    }),
    connectors: [
      {
        id: "f1-connector-stairs",
        kind: "stairs",
        name: "Spiral stair",
        stops: floors.map((_, i) => ({
          floor: `f${i + 1}-floor`,
          at: Array.isArray(stair[0]) ? stair[i] : stair,
        })),
      },
    ],
    starts: [{ floor: "f1-floor", at: start }],
    uncertain: [],
  };
}
