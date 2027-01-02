// A task in words: its status and what to do next.
import { type TaskAttempt, type WorkWeekRun, isMinigameType, rulesOf } from "../../workweek";

/** A task's status: Open, Done or Abandoned, which also covers one that ran out (SCR-1780). */
export function attemptStatus(a: TaskAttempt): string {
  if (a.status === "active") return "Open";
  return a.status === "completed" ? "Done" : "Abandoned";
}

/** The name of the NPC a person binding points at (else the key itself). */
function personName(run: WorkWeekRun, key: string): { name: string; npc: string | undefined } {
  const npc = run.files.setup.personBindings.find((b) => b.key === key)?.npcId;
  const person = run.files.setup.npcPlacements.find((c) => c.id === npc)?.personId;
  return { name: run.files.peopleBank.people.find((p) => p.id === person)?.name ?? key, npc };
}

/** "Take it to ...": the recipient is a room or a person. */
function recipientText(run: WorkWeekRun, key: string): string {
  const room = run.files.setup.roomBindings.find((b) => b.key === key);
  if (room) return `room ${run.roomLabel(room.floorId, room.spaceId) ?? key}`;
  const { name, npc } = personName(run, key);
  const label = npc ? run.roomOf(npc) : undefined;
  return label ? `${name} in room ${label}` : name;
}

/** What to do next for an active task. */
export function objective(a: TaskAttempt, run: WorkWeekRun): string {
  const act = a.offer.task.activity;
  if (act.type === "talk") return `Find ${recipientText(run, act.personKey)} and confirm.`;
  if (act.type === "fetch") {
    const target = `Take it to ${recipientText(run, act.recipientKey)}.`;
    if (a.carrying) return `You have the ${act.itemLabel}. ${target}`;
    return `Find the ${act.itemLabel} (${run.pickupLabel(act.pickupKey) ?? "pickup"}). ${target}`;
  }
  if (act.type === "trivia") return "Answer the question.";
  return isMinigameType(act.gameType) ? rulesOf(act.gameType).instruction : "Solve the Sudoku.";
}
