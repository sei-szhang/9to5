/** Everyone's favor (SCR-2250): an item from the far side of the building, behind no lock. */
import { errandPickup, favorTask } from "../favor-rules.mjs";
import { FAVORS, FAVORS_LOW } from "../favors.mjs";

/** The middle of a room, and its level. */
function middle(room) {
  const [x, y, w, h] = room.rect;
  return { at: [x + w / 2, y + h / 2], level: room.level ?? 1 };
}

/** Whether a room is behind a door or on a floor that some scenario locks. */
function lockedIn({ world, spot }) {
  const shut = new Set(
    world.scenarios.flatMap((s) => [
      ...(s.locks ?? []).map((l) => l.connectionId),
      ...(s.floorLocks ?? []).map((l) => l.floorId),
    ]),
  );
  return (room) =>
    shut.has(spot.door(room.id)) ||
    shut.has(spot.door(room.entrance ?? room.id)) ||
    shut.has(spot.at(room.id).floorId);
}

/** The colors of a person's personality. */
function colorsOf(world, p) {
  const type = world.personalities.find((t) => t.id === p.type);
  return type.capital !== undefined ? [type.capital] : (type.capitals ?? []);
}

/** Who stands for a color some scenario asks to be low: they have a second favor (SCR-2340). */
function lowFavorPeople(world) {
  const lows = new Set(
    world.scenarios
      .flatMap((s) => s.days.flatMap((d) => d.goals))
      .filter((g) => g.kind === "social-low")
      .map((g) => g.axis),
  );
  return new Set(
    world.people.filter((p) => colorsOf(world, p).some((a) => lows.has(a))).map((p) => p.id),
  );
}

/** Adds everyone's favors to the bank. Returns who has the second one. */
export function addFavors(kit, bank) {
  const { name, world } = kit;
  const roomOf = new Map(world.floor.rooms.map((r) => [r.id, r]));
  const locked = lockedIn(kit);
  const lying = world.pickups.map((key) => {
    const room = roomOf.get(world.placements.find(([id]) => id === key)[2]);
    return { key, ...middle(room), locked: locked(room) };
  });
  const low = lowFavorPeople(world);
  for (const p of world.people) {
    const favor = FAVORS[name]?.[p.id];
    if (!favor) throw new Error(`no favor for ${p.id}`);
    const pickup = errandPickup(middle(roomOf.get(p.room)), lying, world.favorFloorMeters);
    bank.tasks.push(favorTask(p.id, favor, pickup, colorsOf(world, p).length > 0));
    if (!low.has(p.id)) continue;
    const other = FAVORS_LOW[name]?.[p.id];
    if (!other) throw new Error(`no low favor for ${p.id}`);
    bank.tasks.push(favorTask(p.id, other, pickup, true, true));
  }
  return low;
}
