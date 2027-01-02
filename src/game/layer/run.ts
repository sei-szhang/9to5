import { useMemo } from "preact/hooks";
import { accessNames, WorkWeekRun, type World } from "../../workweek";
import { leaveBlocked } from "./apps";

/** The run of a Work Week world, made once per screen. */
export function useWorkWeekRun(world: World | undefined, seed: number): WorkWeekRun | undefined {
  return useMemo(() => world && newRun(world, seed), [world]);
}

/** A run of `world`, its doors out shut until the day can be left early (SCR-2591). */
export function newRun(world: World, seed: number): WorkWeekRun {
  const run = new WorkWeekRun(
    world.files,
    seed,
    roomLabels(world),
    accessNames(world.plan),
    world.scenario,
    world.rooms,
  );
  const exits = world.plan.floors.flatMap((f) =>
    f.connections.filter((c) => c.connects.includes("outside")).map((c) => c.id),
  );
  run.access.watchExits(exits, () => {
    const why = leaveBlocked(run);
    return why === undefined ? undefined : `The way out is locked. ${why}`;
  });
  return run;
}

/** Room number (else name) of every space, by `floorId/spaceId`. */
export function roomLabels(world: World): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of world.plan.floors)
    for (const sp of f.spaces) out.set(`${f.id}/${sp.id}`, sp.label);
  return out;
}
