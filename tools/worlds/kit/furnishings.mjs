/** Objects and where they stand, people included, and the finishes of the rooms. */
import { writeFileSync } from "node:fs";
import { glb } from "../glb.mjs";
import { spread } from "../scale.mjs";
import { place } from "./blueprint.mjs";
import { placementsOf, scenarioParts } from "./looks.mjs";

/** The object definitions: copies from the base library, and models drawn by the world. */
function definitionsOf({ world, out }) {
  return world.furnishings.map(({ copy, model, ...def }) => {
    if (copy) {
      // The base library's model, in the world's own tint (SCR-2200).
      def.modelKey = `base-${copy === "toy-crates" ? "crates" : copy}`;
      if (world.tint) def.tint = world.tint;
    } else if (model) {
      writeFileSync(new URL(`lib/assets/${def.id}.glb`, out), glb(def.id, model().tris));
      def.assetPath = `assets/${def.id}.glb`;
    }
    return def;
  });
}

/** Where everything and everyone in a room stands once the building is scaled, by id. */
function standingPlaces({ world, scale }, definitions, placements) {
  const sizes = new Map(definitions.map((d) => [d.id, d.sizeM]));
  const standing = new Map();
  for (const room of world.floor.rooms) {
    const things = [
      ...placements
        .filter(([, , r]) => r === room.id)
        .map(([id, furnishingId, , at, yawDeg = 0]) => ({
          key: id,
          at: place(world, room.id, at),
          size: sizes.get(furnishingId),
          yawDeg,
        })),
      ...world.people
        .filter((p) => p.room === room.id)
        .map((p) => ({ key: p.id, at: place(world, room.id, p.at), size: [0.6, 0.6], yawDeg: 0 })),
    ];
    spread(room, things, scale).forEach((at, i) => standing.set(things[i].key, at));
  }
  return standing;
}

/** Writes the objects and their places. Returns where each object and person stands. */
export function writeFurnishings(kit) {
  const { world, write, head, spot } = kit;
  const definitions = definitionsOf(kit);
  write("lib/furnishing-bank.json", {
    ...head("furnishing-bank", "Objects"),
    version: 2,
    definitions,
  });
  const entries = (placements) => {
    const standing = standingPlaces(kit, definitions, placements);
    const list = placements.map(([id, furnishingId, room, , yawDeg = 0, extra = {}]) => ({
      id,
      furnishingId,
      ...spot.at(room),
      yawDeg,
      at: standing.get(id),
      ...extra,
    }));
    return { standing, list };
  };
  const own = entries(world.placements);
  const shared = new Map(own.list.map((p) => [p.id, JSON.stringify(p)]));
  write("cfg/furnishings.json", {
    ...head("furnishing-layout", "Furnishings"),
    version: 2,
    buildingId: world.building.id,
    placements: own.list,
    ...scenarioParts(world, (look) => ({
      placements: entries(placementsOf(world, look)).list.filter(
        (p) => shared.get(p.id) !== JSON.stringify(p),
      ),
      remove: look.remove,
    })),
  });
  return own.standing;
}

/** Writes the wall and floor finishes and the door colors. */
export function writeFinishes({ world, write, head, spot }) {
  const { rooms } = world.floor;
  write("lib/decoration-bank.json", {
    ...head("decoration-bank", "Decor"),
    version: 2,
    presets: world.presets,
  });
  write("cfg/building-finishes.json", {
    ...head("building-finishes", "Finishes"),
    buildingId: world.building.id,
    defaultPresetId: world.presets[0].id,
    proceduralWindows: true,
    doorColors: rooms
      .filter((r) => r.door && r.doorColor)
      .map((r) => ({ connectionId: spot.door(r.id), color: r.doorColor })),
    roomOverrides: rooms
      .filter((r) => r.preset)
      .map((r) => ({ ...spot.at(r.id), presetId: r.preset })),
    ...scenarioParts(world, (look) => ({
      roomOverrides: Object.entries(look.rooms ?? {}).map(([room, presetId]) => ({
        ...spot.at(room),
        presetId,
      })),
    })),
  });
}
