import { useMemo } from "preact/hooks";
import { accessNames, WorkWeekRun, type World } from "../../workweek";

/** The run of a Work Week world, made once per screen. */
export function useWorkWeekRun(world: World | undefined, seed: number): WorkWeekRun | undefined {
  return useMemo(
    () =>
      world
        ? new WorkWeekRun(
            world.files,
            seed,
            roomLabels(world),
            accessNames(world.plan),
            world.scenario,
            world.rooms,
          )
        : undefined,
    [world],
  );
}

/** Room number (else name) of every space, by `floorId/spaceId`. */
export function roomLabels(world: World): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of world.plan.floors)
    for (const sp of f.spaces) out.set(`${f.id}/${sp.id}`, sp.label);
  return out;
}
