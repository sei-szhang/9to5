/**
 * Auto play and hints (docs/spec/autoplay.md): one planner that reads a run and says what to do next.
 * Auto play does the step; a hint only says it. It needs nothing from the world's author and
 * never looks at the outcome of a roll that has not happened yet. Pure: no DOM, no movement.
 */
import { APP_NAMES, fillStation } from "./starting-point";
import { aimsOf, type Aims } from "./aims";
import { objectiveDay } from "./objectives";
import { deadlineMinute, formatClock, minutesOf, weekMinute } from "./time";
import { findLevel, rulesOf } from "./minigames";
import type { TaskAttempt } from "./run/types";
import type { WorkWeekRun } from "./run";
import type { RoomRef } from "./access-check";
import { SOCIAL_AXES, SOCIAL_AXIS_INFO, type SocialAxis } from "./social";
import {
  WEEKDAYS,
  type NpcPlacement,
  type DialoguePrompt,
  type SudokuPuzzle,
  type TaskDefinition,
} from "./types";

/** Game minutes before a meeting's start at which the player heads for its room. */
export const MEETING_LEAD_MINUTES = 30;
const DAY_END = minutesOf("17:00");

/** One thing to do, and where. */
export type PlanStep =
  /** At the start computer. */
  | {
      readonly kind: "computer";
      readonly action:
        | { readonly type: "accept"; readonly offerId: string }
        | { readonly type: "invite"; readonly meetingId: string }
        | { readonly type: "leave-work" };
    }
  /** Next to an NPC. */
  | {
      readonly kind: "npc";
      readonly npcId: string;
      readonly action:
        | { readonly type: "accept"; readonly offerId: string }
        | { readonly type: "meeting"; readonly meetingId: string }
        | { readonly type: "talk"; readonly choiceId: string }
        | { readonly type: "social"; readonly answerIndex: number }
        | { readonly type: "confirm"; readonly attemptId: string }
        | { readonly type: "turn-in" };
    }
  /** At an object: an item to pick up, or a task played there. */
  | { readonly kind: "object"; readonly placementId: string; readonly attemptId: string }
  /** In a room: a delivery, or a meeting to join (or to wait for). */
  | {
      readonly kind: "room";
      readonly room: RoomRef;
      readonly action:
        | { readonly type: "deliver"; readonly attemptId: string }
        | { readonly type: "meeting"; readonly meetingId: string };
    }
  /** A quiz or minigame that opens anywhere. */
  | { readonly kind: "play"; readonly attemptId: string }
  /** The next step of the meeting the player is in. */
  | { readonly kind: "meeting-step"; readonly meetingId: string }
  /** Nothing to do before `until` (minutes since midnight). */
  | { readonly kind: "wait"; readonly until: number; readonly for: string }
  /** 17:00: the day is over. */
  | { readonly kind: "day-over" };

type Of<K extends PlanStep["kind"]> = Extract<PlanStep, { kind: K }>;

/** What the planner knows besides the run. */
export interface PlanContext {
  /** The spaces the player can get to now ({@link reachableRooms}). */
  readonly reachable: ReadonlySet<string>;
  /** Where an NPC is now; their seat when left out. */
  readonly whereIs?: ((npcId: string) => RoomRef | undefined) | undefined;
  /** How far a step is from the player, any unit; used to order steps that are equally urgent. */
  readonly distance?: ((step: PlanStep) => number) | undefined;
  /** What was worked out for the week when it loaded ({@link planWeek}). */
  readonly plan?: WeekPlan | undefined;
  /** Steps that were tried and did not work ({@link stepKey}). */
  readonly skip?: ReadonlySet<string> | undefined;
  /** Takes up every task and meeting on offer, not only what the objectives need (SCR-1991). */
  readonly all?: boolean | undefined;
}

/** What was worked out ahead for a whole week. */
export interface WeekPlan {
  /**
   * Tasks to leave unfinished until a later weekday (task id to 0-based day), because that day's
   * objectives need their points.
   */
  readonly hold: ReadonlyMap<string, number>;
  /** Whether each day met its objectives when the week was rehearsed. */
  readonly passes: readonly boolean[];
}

/** A step's identity, for noticing that it is done or that it failed. */
export function stepKey(s: PlanStep): string {
  return JSON.stringify(s);
}

const nodeOf = (r: RoomRef): string => `${r.floorId}/${r.spaceId}`;

/**
 * A candidate step: urgent ones first (the lowest `by`), then work an objective names before work
 * that only adds PP (`extra`), then the nearest.
 */
interface Candidate {
  readonly step: PlanStep;
  readonly by: number;
  readonly extra?: boolean;
  /** A favor: only when there is nothing else to do; the one helping more goals first. */
  readonly favor?: number;
}

/** What the objectives ask for, and whether a lock is in the way of it. */
interface Goals extends Aims {
  readonly stuck: boolean;
}

function today(run: WorkWeekRun): { day: number; minute: number } {
  return { day: Math.floor(run.now / 1440), minute: run.now % 1440 };
}

function roomOfNpc(c: NpcPlacement, ctx: PlanContext): RoomRef {
  return ctx.whereIs?.(c.id) ?? { floorId: c.floorId, spaceId: c.spaceId };
}

function roomOfPlacement(run: WorkWeekRun, placementId: string): RoomRef | undefined {
  return run.files.furnishingLayout.placements.find((p) => p.id === placementId);
}

/** The answer to an NPC's social question that helps the goals most, when one helps at all. */
function socialAnswer(run: WorkWeekRun, npcId: string, needs: Aims["social"]): number | undefined {
  if (Object.keys(needs).length === 0) return undefined;
  // Odds and stakes are on the screen, so auto play reads them too.
  const stakes = run.socialAnswerStakes(npcId) ?? [];
  const gains = (run.socialAnswerOdds(npcId) ?? []).map((odds, i) => {
    const stake = stakes[i] ?? 0;
    return SOCIAL_AXES.reduce((sum, a) => {
      const need = needs[a];
      if (need === undefined) return sum;
      // A color that has to come down is helped by a loss.
      return sum + (odds[a] / 100) * Math.min(Math.abs(need), stake * Math.sign(need));
    }, 0);
  });
  const best = Math.max(0, ...gains);
  return best > 0 ? gains.indexOf(best) : undefined;
}

/**
 * The answer to a Reputation question with the best expected result, never risking a day's
 * Reputation floor when another answer does not. A chance to open a lock counts for a lot.
 */
export function bestChoice(
  run: WorkWeekRun,
  prompt: DialoguePrompt,
  odds: Readonly<Record<string, number>>,
): { choiceId: string; breaksLimit: boolean; risk: number } | undefined {
  const { day } = today(run);
  const minimum = run.minReputation;
  const floor = Math.max(
    -Infinity,
    ...(run.scenarioRules.objectives?.find((d) => d.day === WEEKDAYS[day])?.limits ?? []).flatMap(
      (l) => (l.kind === "reputation-floor" ? [l.min] : []),
    ),
  );
  const scored = prompt.choices.map((c) => {
    const p = (odds[c.id] ?? c.reward.percent) / 100;
    const worst = p < 1 ? c.penalty.reputation : c.reward.reputation;
    const opens = (c.reward.unlock ?? []).some((id) => run.access.isLocked(id));
    // The chance this answer drops Reputation below the scenario's minimum (SCR-1450).
    const fails = (change: number): boolean => run.reputation + run.softened(change) < minimum;
    const risk = (fails(c.reward.reputation) ? p : 0) + (fails(c.penalty.reputation) ? 1 - p : 0);
    return {
      choiceId: c.id,
      risk,
      breaksLimit: run.reputation + Math.min(0, worst) < floor,
      value: p * c.reward.reputation + (1 - p) * c.penalty.reputation + (opens ? 100 * p : 0),
    };
  });
  scored.sort(
    (a, b) => a.risk - b.risk || Number(a.breaksLimit) - Number(b.breaksLimit) || b.value - a.value,
  );
  return scored[0];
}

/** What a meeting is worth: every point its tasks can pay. */
function meetingValue(run: WorkWeekRun, id: string): number {
  return run.meetingTasks(id).reduce((s, t) => s + t.reward.ep + t.reward.ppMax, 1);
}

/** Whether something `task` pays or opens is locked. */
function opens(run: WorkWeekRun, task: TaskDefinition): boolean {
  const epic = run.files.taskBank.epics?.find((e) => e.id === task.epicId);
  const onAccept = (run.files.access?.doors ?? []).flatMap((d) =>
    d.unlocksOnAccept === task.id ? [d.connectionId] : [],
  );
  return [...(task.reward.unlock ?? []), ...(epic?.reward?.unlock ?? []), ...onAccept].some((id) =>
    run.access.isLocked(id),
  );
}

/** Whether an objective needs `task`: by name, or to get through a lock. */
function needed(run: WorkWeekRun, goals: Goals, task: TaskDefinition): boolean {
  return goals.everything || goals.tasks.has(task.id) || (goals.stuck && opens(run, task));
}

/** Whether a meeting does anything for the objectives. */
function meetingCounts(run: WorkWeekRun, goals: Goals, id: string): boolean {
  const m = run.meeting(id);
  if (!m) return false;
  return (
    goals.everything ||
    (goals.reputation && m.promptIds.length > 0) ||
    run
      .meetingTasks(id)
      .some((t) => needed(run, goals, t) || (goals.pp(m.day) > 0 && t.reward.ppMax > 0))
  );
}

/** Whether accepting meeting `id` keeps the calendar free of overlaps worth more than it. */
function worthAccepting(run: WorkWeekRun, ctx: PlanContext, goals: Goals, id: string): boolean {
  const m = run.meeting(id);
  if (!m || !run.canAcceptMeeting(id) || !ctx.reachable.has(nodeOf(m))) return false;
  if (!meetingCounts(run, goals, id)) return false;
  const value = meetingValue(run, id);
  return !run.meetings.some((other) => {
    if (other.id === id || other.day !== m.day) return false;
    if (other.start >= m.end || m.start >= other.end) return false;
    const booked = run.onCalendar(other.id);
    const offered = run.invitations().some((e) => e.meeting.id === other.id);
    const better = meetingCounts(run, goals, other.id) && meetingValue(run, other.id) > value;
    return booked || (offered && better);
  });
}

/** The step of the meeting that is on, or about to be. */
function meetingStep(run: WorkWeekRun, ctx: PlanContext): PlanStep | undefined {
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
function playable(a: TaskAttempt): boolean {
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
function stuck(run: WorkWeekRun, ctx: PlanContext, aims: Aims): boolean {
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
function attemptSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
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
function wanted(
  run: WorkWeekRun,
  ctx: PlanContext,
  goals: Goals,
  task: TaskDefinition,
): { extra: boolean } | undefined {
  if (needed(run, goals, task)) return { extra: false };
  const short = goals.pp(today(run).day) > promisedPp(run, ctx);
  return short && task.reward.ppMax > 0 ? { extra: true } : undefined;
}

/** What can be taken up at the computer: mail offers and meeting invitations. */
function computerSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
  const out: Candidate[] = [];
  for (const o of run.offers.values()) {
    if (o.source !== "mail" || !run.canAccept(o.id)) continue;
    const want = wanted(run, ctx, goals, o.task);
    if (want)
      out.push({
        step: { kind: "computer", action: { type: "accept", offerId: o.id } },
        by: deadlineMinute(o.deadline),
        ...want,
      });
  }
  for (const { meeting: m } of run.invitations())
    if (worthAccepting(run, ctx, goals, m.id))
      out.push({
        step: { kind: "computer", action: { type: "invite", meetingId: m.id } },
        by: weekMinute(m.day, m.start),
      });
  return out;
}

/** The work talk answer to give, when the talk is any use to the objectives. */
function talkChoice(
  run: WorkWeekRun,
  goals: Goals,
  prompt: DialoguePrompt,
  odds: Readonly<Record<string, number>>,
): string | undefined {
  const unlocks = prompt.choices.some((x) =>
    (x.reward.unlock ?? []).some((id) => run.access.isLocked(id)),
  );
  if (!(goals.everything || goals.reputation || (goals.stuck && unlocks))) return undefined;
  const best = bestChoice(run, prompt, odds);
  return best && !best.breaksLimit && best.risk === 0 ? best.choiceId : undefined;
}

/** The favors that raise a goal of today, unless one is in hand (SCR-2250). */
function favorSteps(run: WorkWeekRun, ctx: PlanContext): Candidate[] {
  const { day, minute } = today(run);
  if (minute >= DAY_END || run.activeAttempts().some((a) => a.offer.favor)) return [];
  return run.files.setup.npcPlacements.flatMap((c) => {
    if (c.favor === undefined || !ctx.reachable.has(nodeOf(roomOfNpc(c, ctx)))) return [];
    const offer = run.view(c.id)?.favor;
    const favor = offer ? run.favorHelpsToday(c.id) : 0;
    if (!offer || favor === 0) return [];
    const action = { type: "accept", offerId: offer.id } as const;
    const step: PlanStep = { kind: "npc", npcId: c.id, action };
    return [{ step, by: weekMinute(day, DAY_END), favor }];
  });
}

/** What the NPCs have for the player today. */
function npcSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
  const out: Candidate[] = [];
  const { day, minute } = today(run);
  const tonight = weekMinute(day, DAY_END);
  if (minute >= DAY_END) return out;
  for (const c of run.files.setup.npcPlacements) {
    if (!ctx.reachable.has(nodeOf(roomOfNpc(c, ctx)))) continue;
    const view = run.view(c.id);
    if (!view) continue;
    const add = (
      action: Extract<PlanStep, { kind: "npc" }>["action"],
      by: number = tonight,
      extra = false,
    ): void => {
      out.push({ step: { kind: "npc", npcId: c.id, action }, by, extra });
    };
    const want = view.offer && wanted(run, ctx, goals, view.offer.task);
    if (view.offer && want)
      add(
        { type: "accept", offerId: view.offer.id },
        deadlineMinute(view.offer.deadline),
        want.extra,
      );
    const m = view.meetingOffer?.meeting;
    if (m && worthAccepting(run, ctx, goals, m.id)) add({ type: "meeting", meetingId: m.id });
    const reply = view.prompt && talkChoice(run, goals, view.prompt, view.promptOdds);
    if (reply) add({ type: "talk", choiceId: reply });
    const answer = socialAnswer(run, c.id, goals.social);
    if (answer !== undefined) add({ type: "social", answerIndex: answer });
  }
  out.push(...favorSteps(run, ctx));
  return out;
}

/** The next time of day at which something new can happen, at the latest 17:00. */
function nextEvent(run: WorkWeekRun, ctx: PlanContext): { until: number; for: string } {
  const { day, minute } = today(run);
  let best = { until: DAY_END, for: "the end of the day" };
  const at = (time: number, what: string): void => {
    if (time > minute && time < best.until) best = { until: time, for: what };
  };
  const { inbox } = run.words.apps;
  const newMail = inbox === APP_NAMES.inbox ? "new mail" : `news in ${inbox}`;
  for (const e of run.files.playerSchedule.days[day]?.emails ?? []) at(minutesOf(e.at), newMail);
  for (const m of run.meetings) {
    if (m.day !== day) continue;
    if (m.automatic) at(m.invitationAt % 1440, "a meeting invitation");
    if (run.onCalendar(m.id) && ctx.reachable.has(nodeOf(m)))
      at(minutesOf(m.start) - MEETING_LEAD_MINUTES, `the meeting "${m.title}"`);
  }
  for (const time of unlockTimes(run, day)) at(time, "a door to open");
  return best;
}

/** When locked doors and floors open by themselves on `day`. */
function unlockTimes(run: WorkWeekRun, day: number): number[] {
  const access = run.files.access;
  return [...(access?.doors ?? []), ...(access?.floors ?? [])].flatMap(({ unlocksAt }) =>
    unlocksAt && unlocksAt.day === WEEKDAYS[day] ? [minutesOf(unlocksAt.at)] : [],
  );
}

/** The objects whose game of today is still to be played, when the objectives ask for games. */
function gameSteps(run: WorkWeekRun, ctx: PlanContext, goals: Goals): Candidate[] {
  if (goals.games <= 0) return [];
  const by = weekMinute(today(run).day, DAY_END);
  const weekday = WEEKDAYS[today(run).day] ?? "fri";
  return (run.files.setup.objectTasks ?? []).flatMap((t) => {
    const room = roomOfPlacement(run, t.placementId);
    if (!room || !ctx.reachable.has(nodeOf(room))) return [];
    if (!run.objectOffer(t.placementId)?.fresh) return [];
    const attemptId = `object:${t.placementId}:${weekday}`;
    const step: PlanStep = { kind: "object", placementId: t.placementId, attemptId };
    return [{ step, by }];
  });
}

/** The best thing to do now. */
export function nextStep(run: WorkWeekRun, ctx: PlanContext): PlanStep {
  if (run.belowMinimum) return { kind: "day-over" };
  const open = (s: PlanStep): boolean => !ctx.skip?.has(stepKey(s));
  const meeting = meetingStep(run, ctx);
  if (meeting && open(meeting)) return meeting;
  const { minute } = today(run);
  if (minute >= DAY_END) return { kind: "day-over" };
  const aims = aimsOf(run);
  const goals: Goals = {
    ...aims,
    everything: ctx.all === true || aims.everything,
    stuck: stuck(run, ctx, aims),
  };
  const all = [
    ...gameSteps(run, ctx, goals),
    ...attemptSteps(run, ctx, goals),
    ...computerSteps(run, ctx, goals),
    ...npcSteps(run, ctx, goals),
  ].filter((c) => open(c.step));
  // Deadlines of a later day are all equally far off: then only the distance counts.
  const urgency = (c: Candidate): number => Math.min(c.by, weekMinute(today(run).day, DAY_END));
  const distance = (s: PlanStep): number => ctx.distance?.(s) ?? 0;
  const extra = (c: Candidate): number => Number(c.extra ?? false);
  const last = (c: Candidate): number => Number(c.favor !== undefined);
  all.sort(
    (a, b) =>
      last(a) - last(b) ||
      urgency(a) - urgency(b) ||
      extra(a) - extra(b) ||
      (b.favor ?? 0) - (a.favor ?? 0) ||
      distance(a.step) - distance(b.step),
  );
  if (all[0]) return all[0].step;
  const next = nextEvent(run, ctx);
  const home: PlanStep = { kind: "computer", action: { type: "leave-work" } };
  // Leaving work ends the day, so only once nothing else is on its way.
  if (next.until === DAY_END && run.goHome()?.ready && open(home)) return home;
  return { kind: "wait", ...next };
}

/** Plays an accepted quiz, Sudoku or minigame perfectly. */
export function solveAttempt(run: WorkWeekRun, attemptId: string): void {
  const a = run.attempts.get(attemptId);
  if (a) solve(run, a);
}

function solve(run: WorkWeekRun, a: TaskAttempt): void {
  if (a.status !== "active") return;
  const attemptId = a.id;
  if (a.trivia) {
    for (const q of a.trivia.questions) run.answer(attemptId, q.id, q.correctChoiceId);
  } else if (a.sudoku) {
    const level = findLevel(run.files, a.sudoku.gameType, a.sudoku.puzzleId) as
      SudokuPuzzle | undefined;
    if (!level) return;
    run.setBoard(attemptId, level.solution);
    run.submitSudoku(attemptId);
  } else if (a.game) {
    const rules = rulesOf(a.game.gameType);
    run.submitGame(attemptId, rules.solve(a.game.level));
  }
}

function atComputer(run: WorkWeekRun, a: Of<"computer">["action"]): boolean {
  if (a.type === "accept") return run.accept(a.offerId) !== undefined;
  if (a.type === "invite") return run.respondToInvitation(a.meetingId, true);
  return run.leaveForToday();
}

function withNpc(run: WorkWeekRun, id: string, a: Of<"npc">["action"]): boolean {
  switch (a.type) {
    case "accept":
      return run.accept(a.offerId) !== undefined;
    case "meeting":
      return run.respondToMeetingOffer(id, true);
    case "talk":
      return run.answerPrompt(id, a.choiceId) !== undefined;
    case "social":
      return run.testSocial(id, a.answerIndex) !== undefined;
    case "confirm":
      return run.confirmTalk(a.attemptId);
    case "turn-in":
      return run.turnIn(id).length > 0;
  }
}

function atObject(run: WorkWeekRun, step: Of<"object">): boolean {
  if (step.attemptId.startsWith("object:")) {
    const game = run.playObject(step.placementId);
    if (!game || !playable(game)) return false;
    solve(run, game);
    return true;
  }
  const got = run.useObject(step.placementId).got.length > 0;
  const a = run.attempts.get(step.attemptId);
  if (!a || !playable(a)) return got;
  solveAttempt(run, step.attemptId);
  return true;
}

function inMeeting(run: WorkWeekRun, meetingId: string): boolean {
  const view = run.meetingView(meetingId);
  if (!view) return false;
  if (view.stepDone) return run.nextMeetingStep(meetingId);
  if (view.talk) return run.hearMeetingLine(meetingId);
  if (view.step.kind === "task") solveAttempt(run, view.step.attempt.id);
  else {
    const best = bestChoice(run, view.step.prompt, view.step.odds);
    if (best) run.answerMeetingPrompt(meetingId, best.choiceId);
  }
  return true;
}

/**
 * Does a step once the player is where it happens. Walking there, waiting, going to a meeting's
 * room in time and moving out of it again are the caller's. Returns false when nothing happened.
 */
export function performStep(run: WorkWeekRun, step: PlanStep): boolean {
  switch (step.kind) {
    case "computer":
      return atComputer(run, step.action);
    case "npc":
      return withNpc(run, step.npcId, step.action);
    case "object":
      return atObject(run, step);
    case "play":
      solveAttempt(run, step.attemptId);
      return true;
    case "room":
      if (step.action.type === "meeting") return run.joinMeeting(step.action.meetingId);
      return run.enterRoom(step.room.floorId, step.room.spaceId).length > 0;
    case "meeting-step":
      return inMeeting(run, step.meetingId);
    case "wait":
    case "day-over":
      return false;
  }
}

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
  if (a.type === "accept")
    return `Accept "${offerTitle(run, a.offerId)}" in your ${run.words.apps.inbox}.`;
  if (a.type === "invite") return `Accept the invitation to ${meetingName(run, a.meetingId)}.`;
  return fillStation("{leaveWork} at your {station}: today's work is done.", run.words);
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
}
