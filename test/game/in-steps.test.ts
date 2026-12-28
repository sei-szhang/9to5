import { describe, expect, it } from "vitest";
import { inSteps } from "../../src/game/session/in-steps";
import { dayTime } from "../../src/sim";
import { Walkers } from "../../src/workweek";
import { FloorModelCache } from "../../src/world";
import { testWorld } from "../helpers/test-world";

/** Where everyone is after 10:00, the time passing in slices of `slice` seconds. */
function after(slice: number): { id: string; floorId: string; roomId: string }[] {
  const { office } = testWorld("tutorial-npc-walking");
  const models = new FloorModelCache(office.spec);
  for (const f of office.spec.floors) models.get(f.id);
  const walkers = new Walkers(office.npcs, 5);
  let seconds = 0;
  // An 8 minute day: one real second is one game minute.
  inSteps(60, slice, (dt) => {
    seconds += dt;
    walkers.update(dt, 0, dayTime(seconds, 8).minuteOfDay, models);
  });
  return [...walkers.poses().values()].map(({ id, floorId, roomId }) => ({ id, floorId, roomId }));
}

describe("coworkers over skipped time (SCR-2451)", () => {
  it("adds its slices up to the whole", () => {
    const seen: number[] = [];
    inSteps(1, 0.3, (s) => seen.push(s));
    expect(seen.reduce((a, b) => a + b)).toBeCloseTo(1);
    expect(Math.max(...seen)).toBe(0.3);
    inSteps(0, 0.3, () => expect.unreachable());
  });

  it("ends where it would have, had the time passed frame by frame", () => {
    expect(after(0.2)).toEqual(after(1 / 60));
  });
});
