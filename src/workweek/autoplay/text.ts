/** A step in words, for a hint. */
import type { WorkWeekRun } from "../run";
import type { RoomRef } from "../access-check";
import { type Of, roomOfPlacement, type PlanStep } from "./types";
import { fillStation } from "../starting-point";
import { aimsOf } from "../aims";
import { type SocialAxis, SOCIAL_AXIS_INFO } from "../social";
import { assertNever } from "../../core";
import { playable } from "./work";
import { formatClock, minutesOf } from "../time";

const roomText = (run: WorkWeekRun, r: RoomRef): string => {
  const label = run.roomLabel(r.floorId, r.spaceId);
  if (label === undefined) return "";
  return /^\d/.test(label) ? ` in room ${label}` : ` in the ${label}`;
};

const attemptTitle = (run: WorkWeekRun, id: string): string =>
  run.attempts.get(id)?.offer.task.title ?? "the task";

const offerTitle = (run: WorkWeekRun, id: string): string =>
  run.offers.get(id)?.task.title ?? "the task";

const meetingName = (run: WorkWeekRun, id: string): string => `"${run.meeting(id)?.title ?? id}"`;

/** "Nell Sato in room 104". */
function npcName(run: WorkWeekRun, id: string): string {
  const c = run.files.setup.npcPlacements.find((x) => x.id === id);
  const p = run.files.peopleBank.people.find((x) => x.id === c?.personId);
  return `${p?.name ?? id}${c ? roomText(run, c) : ""}`;
}

function computerText(run: WorkWeekRun, a: Of<"computer">["action"]): string {
  if (a.type === "accept") return `Accept "${offerTitle(run, a.offerId)}" in your Inbox.`;
  if (a.type === "invite") return `Accept the invitation to ${meetingName(run, a.meetingId)}.`;
  return fillStation("Leave Work at your {station}: today's work is done.", run.words);
}

function npcText(run: WorkWeekRun, id: string, a: Of<"npc">["action"]): string {
  const name = npcName(run, id);
  switch (a.type) {
    case "accept":
      return `Ask ${name} for "${offerTitle(run, a.offerId)}".`;
    case "meeting":
      return `Accept the invitation from ${name} to ${meetingName(run, a.meetingId)}.`;
    case "talk":
      return `Talk about work with ${name}.`;
    case "social": {
      const needs = Object.keys(aimsOf(run).social) as SocialAxis[];
      const what =
        needs.length > 2
          ? "social capital"
          : needs.map((x) => SOCIAL_AXIS_INFO[x].label).join(" and ");
      const down = Object.values(aimsOf(run).social).every((n) => n < 0);
      return `Chat with ${name} to ${down ? "lower" : "build"} ${what}.`;
    }
    case "confirm":
      return `Talk to ${name} for "${attemptTitle(run, a.attemptId)}".`;
    case "turn-in":
      return `Hand what you carry to ${name}.`;
  }
  return assertNever(a);
}

function objectText(run: WorkWeekRun, step: Of<"object">): string {
  const a = run.attempts.get(step.attemptId);
  const at = roomOfPlacement(run, step.placementId);
  const where = at ? roomText(run, at) : "";
  const game = step.attemptId.startsWith("object:") && run.objectTask(step.placementId);
  if (game) return `Play "${game.name}"${where}.`;
  if (a && playable(a))
    return `Do "${a.offer.task.title}" ${run.placeText(a.offer.task) ?? where.trim()}.`;
  const item = a ? run.itemLabel(a) : undefined;
  return `Pick up: ${item ?? "the item"}${where}.`;
}

function roomStepText(run: WorkWeekRun, step: Of<"room">): string {
  const where = roomText(run, step.room);
  if (step.action.type === "deliver")
    return `Take "${attemptTitle(run, step.action.attemptId)}"${where}.`;
  const m = run.meeting(step.action.meetingId);
  const at = m ? ` at ${formatClock(minutesOf(m.start))}` : "";
  return `Join ${meetingName(run, step.action.meetingId)}${where}${at}.`;
}

/**
 * The rows of the task list a step is about, as attempt ids and, for an offer of a started epic
 * that is still to be accepted, its task id (SCR-1563). Empty when no row stands for the step.
 */
export function stepTaskIds(run: WorkWeekRun, step: PlanStep): string[] {
  if (step.kind === "object" || step.kind === "play") return [step.attemptId];
  if (step.kind === "room") return step.action.type === "deliver" ? [step.action.attemptId] : [];
  if (step.kind !== "npc" && step.kind !== "computer") return [];
  const action = step.action;
  if (action.type === "confirm") return [action.attemptId];
  if (action.type === "turn-in" && step.kind === "npc")
    return (run.view(step.npcId)?.turnInTasks ?? []).map((a) => a.id);
  if (action.type !== "accept") return [];
  const task = run.offers.get(action.offerId)?.task.id;
  return task === undefined ? [action.offerId] : [action.offerId, task];
}

/** A step in words, for a hint or the auto play banner. It says where, not the answers. */
export function stepText(run: WorkWeekRun, step: PlanStep): string {
  switch (step.kind) {
    case "computer":
      return computerText(run, step.action);
    case "npc":
      return npcText(run, step.npcId, step.action);
    case "object":
      return objectText(run, step);
    case "room":
      return roomStepText(run, step);
    case "play":
      return `Do "${attemptTitle(run, step.attemptId)}" from your task list.`;
    case "meeting-step":
      return "Carry on with the meeting.";
    case "wait":
      return `Nothing to do until ${formatClock(step.until)} (${step.for}).`;
    case "day-over":
      return "The day is over.";
  }
  return assertNever(step);
}
