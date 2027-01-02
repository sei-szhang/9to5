/** The steps that work on accepted tasks and meetings. */
import type { WorkWeekRun } from "../run";
import {
  type PlanContext,
  type PlanStep,
  today,
  nodeOf,
  MEETING_LEAD_MINUTES,
  roomOfNpc,
  roomOfPlacement,
  type Goals,
  type Candidate,
} from "./types";
import { minutesOf, deadlineMinute, weekMinute } from "../time";
import type { TaskAttempt } from "../run/types";
import type { RoomRef } from "../access-check";
import type { NpcPlacement, TaskDefinition } from "../types";
import type { Aims } from "../aims";
import { needed } from "./worth";
import { objectiveDay } from "../objectives";

/** The step of the meeting that is on, or about to be. */
export function meetingStep(run: WorkWeekRun, ctx: PlanContext): PlanStep | undefined {
  const { day, minute } = today(run);
  for (const { meeting: m, state } of run.calendar(day)) {
    if (state.attendance === "joined") return { kind: "meeting-step", meetingId: m.id };
    if (state.attendance !== "none" || !ctx.reachable.has(nodeOf(m))) continue;
    const start = minutesOf(m.start);
    if (minute < start - MEETING_LEAD_MINUTES || minute >= start + run.joinMinutes) continue;
    return { kind: "room", room: m, action: { type: "meeting", meetingId: m.id } };
  }
  return undefined;
}

/** Whether a quiz or minigame attempt has something to play. */
export function playable(a: TaskAttempt): boolean {
  return a.trivia !== undefined || a.sudoku !== undefined || a.game !== undefined;
}

/** A step and where it happens (nowhere in particular: anywhere will do). */
type Option = readonly [PlanStep, RoomRef | undefined, "anywhere"?];

const npcWith = (run: WorkWeekRun, personKey: string): NpcPlacement | undefined => {
  const id = run.files.setup.personBindings.find((b) => b.key === personKey)?.npcId;
  return run.files.setup.npcPlacements.find((c) => c.id === id);
};

/** The ways a carried item gets where it goes. */
function deliveries(run: WorkWeekRun, ctx: PlanContext, a: TaskAttempt, key: string): Option[] {
  const out: Option[] = [];
  const c = npcWith(run, key);
  if (c) out.push([{ kind: "npc", npcId: c.id, action: { type: "turn-in" } }, roomOfNpc(c, ctx)]);
  for (const r of run.files.setup.roomBindings)
    if (r.key === key)
      out.push([{ kind: "room", room: r, action: { type: "deliver", attemptId: a.id } }, r]);
  return out;
}

/** The ways to get on with one accepted task. */
function waysFor(run: WorkWeekRun, ctx: PlanContext, a: TaskAttempt): Option[] {
  const act = a.offer.task.activity;
  const at = (placementId: string): Option => [
    { kind: "object", placementId, attemptId: a.id },
    roomOfPlacement(run, placementId),
  ];
  if (act.type === "talk") {
    const c = npcWith(run, act.personKey);
    const action = { type: "confirm", attemptId: a.id } as const;
    return c ? [[{ kind: "npc", npcId: c.id, action }, roomOfNpc(c, ctx)]] : [];
  }
  if (act.type === "fetch") {
    if (a.carrying) return deliveries(run, ctx, a, act.recipientKey);
    const id = run.files.setup.objectBindings.find((b) => b.key === act.pickupKey)?.placementId;
    return id === undefined ? [] : [at(id)];
  }
  if (!playable(a)) return [];
  const place = run.placeOf(a.offer.task);
  return place
    ? [at(place.placementId)]
    : [[{ kind: "play", attemptId: a.id }, undefined, "anywhere"]];
}

/** Whether the week's plan keeps this task for a later day. */
function held(run: WorkWeekRun, ctx: PlanContext, a: TaskAttempt): boolean {
  const day = ctx.plan?.hold.get(a.offer.task.id);
  if (day === undefined || day <= today(run).day) return false;
  return deadlineMinute(a.offer.deadline) > weekMinute(day, "09:00");
}

/** Accepted tasks that can still be finished and are not kept for later. */
function openAttempts(run: WorkWeekRun, ctx: PlanContext): TaskAttempt[] {
  return run
    .activeAttempts()
    .filter(
      (a) =>
        !a.id.startsWith("meeting:") &&
        deadlineMinute(a.offer.deadline) > run.now &&
        !held(run, ctx, a),
    );
}

/** Whether a way to get on with a task can be taken now. */
const canTake = (ctx: PlanContext, [, room, anywhere]: Option): boolean =>
  anywhere !== undefined || (room !== undefined && ctx.reachable.has(nodeOf(room)));

/** Whether a task an objective needs is somewhere a lock keeps the player from. */
export function stuck(run: WorkWeekRun, ctx: PlanContext, aims: Aims): boolean {
  const shut = (room: RoomRef): boolean => !ctx.reachable.has(nodeOf(room));
  const waiting = openAttempts(run, ctx).some((a) => {
    if (!aims.tasks.has(a.offer.task.id)) return false;
    const ways = waysFor(run, ctx, a);
    return ways.length > 0 && !ways.some((w) => canTake(ctx, w));
  });
  const meeting = run
    .invitations()
    .some(({ meeting: m }) => shut(m) && run.meetingTasks(m.id).some((t) => aims.tasks.has(t.id)));
  const offer = run.files.setup.npcPlacements.some((c) => {
    if (!shut(roomOfNpc(c, ctx))) return false;
    const task = run.view(c.id)?.offer?.task;
    return task !== undefined && aims.tasks.has(task.id);
  });
  return waiting || meeting || offer;
}

/** What finishes each accepted task an objective has a use for. */
export function attemptSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
  const short = goals.pp(today(run).day) > 0;
  return openAttempts(run, ctx).flatMap((a) => {
    const favor = a.offer.favor ? 1 : undefined;
    const extra = !needed(run, goals, a.offer.task);
    // A favor in hand is finished.
    if (favor === undefined && extra && !(short && a.offer.task.reward.ppMax > 0)) return [];
    const by = deadlineMinute(a.offer.deadline);
    return waysFor(run, ctx, a)
      .filter((w) => canTake(ctx, w))
      .map(([step]) => ({ step, by, extra, ...(favor === undefined ? {} : { favor }) }));
  });
}

/**
 * The PP today's work can still pay without extras: what is accepted, and the day's main tasks
 * that are still to come.
 */
function promisedPp(run: WorkWeekRun, ctx: PlanContext): number {
  const main = objectiveDay(run.scenarioRules, today(run).day)?.goHome?.tasks ?? [];
  const taken = new Set([...run.attempts.values()].map((a) => a.offer.task.id));
  const coming = run.files.taskBank.tasks.filter((t) => main.includes(t.id) && !taken.has(t.id));
  const accepted = openAttempts(run, ctx).map((a) => a.offer.task);
  return [...accepted, ...coming].reduce((s, t) => s + t.reward.ppMax, 0);
}

/**
 * Whether to take up an offered task: an objective needs it, or today's PP goal needs more than
 * the day's work can pay.
 */
export function wanted(
  run: WorkWeekRun,
  ctx: PlanContext,
  goals: Goals,
  task: TaskDefinition,
): { extra: boolean } | undefined {
  if (needed(run, goals, task)) return { extra: false };
  const short = goals.pp(today(run).day) > promisedPp(run, ctx);
  return short && task.reward.ppMax > 0 ? { extra: true } : undefined;
}
