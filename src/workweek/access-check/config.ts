/** The access file on its own: doors, unlock times and rewards. */
import type { DayTime, WorldFiles, WorldProblem } from "../types";
import { minutesOf } from "../time";
import { firstOffers } from "../access";
import type { Blueprint } from "../../plan";

function doorKindProblem(id: string, kind: string | undefined): string | undefined {
  if (kind === undefined) return `Unknown door "${id}".`;
  if (kind === "opening") return "An opening has no door to open or lock.";
  if (kind === "elevator-door")
    return "Elevator doors have no access of their own; make the floor inaccessible instead.";
  return undefined;
}

function unlockTimeProblem(locked: boolean, at: DayTime | undefined): string | undefined {
  if (!at) return undefined;
  if (!locked) return "Only something locked can have unlocksAt.";
  const m = minutesOf(at.at);
  return m >= minutesOf("09:00") && m < minutesOf("17:00")
    ? undefined
    : `Unlock time ${at.at} is outside the workday (09:00–16:59).`;
}

/** Rewards of tasks, epics and answers may only unlock doors and floors of the blueprint. */
function checkUnlockRewards(files: WorldFiles, known: (id: string) => boolean): WorldProblem[] {
  const { taskBank, questionBank = "" } = files.setup.files;
  const rewards = [
    ...[...files.taskBank.tasks, ...(files.taskBank.epics ?? [])].map((t) => ({
      file: taskBank,
      id: t.id,
      unlock: t.reward?.unlock ?? [],
    })),
    ...files.questionBank.reputation.flatMap((p) =>
      p.choices.map((c) => ({ file: questionBank, id: p.id, unlock: c.reward.unlock ?? [] })),
    ),
  ];
  return rewards.flatMap((r) =>
    r.unlock
      .filter((id) => !known(id))
      .map((id) => ({
        file: r.file,
        id: r.id,
        message: `The reward unlocks "${id}", which is not a door or floor of the blueprint.`,
      })),
  );
}

/** A door may wait for a task only if it starts locked and the player is offered that task. */
function acceptProblem(
  files: WorldFiles,
  locked: boolean,
  taskId: string | undefined,
): string | undefined {
  if (taskId === undefined) return undefined;
  if (!locked) return "Only something locked can have unlocksOnAccept.";
  if (!files.taskBank.tasks.some((t) => t.id === taskId))
    return `unlocksOnAccept names the unknown task "${taskId}".`;
  return firstOffers(files).has(taskId)
    ? undefined
    : `No mail or NPC offers task "${taskId}", so accepting it cannot open the door.`;
}

/** Reference and shape checks of the Access element against the blueprint (SCR-201). */
export function checkAccessConfig(files: WorldFiles, plan: Blueprint): WorldProblem[] {
  const doors = new Map(plan.floors.flatMap((f) => f.connections.map((c) => [c.id, c.kind])));
  const floors = new Set(plan.floors.map((f) => f.id));
  const out = checkUnlockRewards(files, (id) => doors.has(id) || floors.has(id));
  const config = files.access;
  const file = files.setup.files.access;
  if (!config || file === undefined) return out;
  const add = (id: string, message: string): void => void out.push({ file, id, message });
  if (config.buildingId !== plan.building.id)
    add(config.buildingId, "The Access element's building id differs from the plan's.");
  const seen = new Set<string>();
  const once = (id: string): void => {
    if (seen.has(id)) add(id, "Listed more than once.");
    seen.add(id);
  };
  for (const d of config.doors) {
    const id = d.connectionId;
    once(id);
    for (const message of [
      doorKindProblem(id, doors.get(id)),
      d.access === "locked" && d.state === "open" ? "A locked door must be closed." : undefined,
      unlockTimeProblem(d.access === "locked", d.unlocksAt),
      acceptProblem(files, d.access === "locked", d.unlocksOnAccept),
    ])
      if (message !== undefined) add(id, message);
  }
  for (const f of config.floors) {
    once(f.floorId);
    if (!floors.has(f.floorId)) add(f.floorId, `Unknown floor "${f.floorId}".`);
    const time = unlockTimeProblem(!f.accessible, f.unlocksAt);
    if (time !== undefined) add(f.floorId, time);
  }
  return out;
}
