/** Who stands where, what can be picked up, and the objects with games. */
import { DAYS } from "./common.mjs";

const npcId = (id) => `${id}-at-work`;

/** The people at their places, with what they offer each day. */
const placementsOf = ({ world, spot }, { standing, npcDays, lowFavors }) =>
  world.people.map((p) => ({
    id: npcId(p.id),
    personId: p.id,
    ...spot.at(p.room),
    at: standing.get(p.id),
    ambientPoolId: `${p.id}-ambient`,
    favor: `favor-${p.id}`,
    ...(lowFavors.has(p.id) ? { favorLow: `favor-low-${p.id}` } : {}),
    greets: true,
    ...(p.wander ? { wander: true } : {}),
    days: npcDays.get(p.id),
  }));

/** The games of an object, one for each day of each scenario. */
const objectDays = (world) =>
  world.scenarios.flatMap((s) =>
    DAYS.slice(0, world.meta.days ?? DAYS.length).map((day, n) => ({
      day,
      scenarios: [s.id],
      difficulty: s.objectDifficulty[n],
      ep: s.objectDifficulty[n] === "easy" ? 1 : 2,
    })),
  );

/** Writes the setup. `placed` holds where people stand, their days and who has a low favor. */
export function writeSetup(kit, placed) {
  const { world, write, head, spot } = kit;
  write("cfg/setup.json", {
    ...head("setup", "NPCs"),
    version: 3,
    buildingId: world.building.id,
    npcPlacements: placementsOf(kit, placed),
    roomBindings: world.floor.rooms
      .filter((r) => r.door || r.entrance)
      .map((r) => ({
        key: r.id,
        ...spot.at(r.id),
        // An open hub has no door of its own: it names the room whose door leads into it.
        entranceConnectionId: spot.door(r.entrance ?? r.id),
      })),
    personBindings: world.people.map((p) => ({ key: p.id, npcId: npcId(p.id) })),
    minigameLogo: true,
    minigameText: world.minigameText.map(([gameType, title, line]) => ({ gameType, title, line })),
    objectTasks: world.objectTasks.map((o) => ({
      placementId: o.placement,
      name: o.name,
      lines: o.lines,
      activity: { type: "minigame", gameType: o.game },
      days: objectDays(world),
    })),
    objectBindings: world.pickups.map((id) => ({ key: id, placementId: id })),
  });
}
