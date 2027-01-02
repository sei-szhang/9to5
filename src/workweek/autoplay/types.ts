/** A step of the plan and what the planner reads. */
import { minutesOf } from "../time";
import type { RoomRef } from "../access-check";
import type { Aims } from "../aims";
import type { WorkWeekRun } from "../run";
import type { NpcPlacement } from "../types";

/** Game minutes before a meeting's start at which the player heads for its room. */
export const MEETING_LEAD_MINUTES = 30;

/** When the work day ends. */
export const DAY_END = minutesOf("17:00");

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

/** The steps of one kind. */
export type Of<K extends PlanStep["kind"]> = Extract<PlanStep, { kind: K }>;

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

/** A room as one key. */
export const nodeOf = (r: RoomRef): string => `${r.floorId}/${r.spaceId}`;

/**
 * A candidate step: urgent ones first (the lowest `by`), then work an objective names before work
 * that only adds PP (`extra`), then the nearest.
 */
export interface Candidate {
  readonly step: PlanStep;
  readonly by: number;
  readonly extra?: boolean;
  /** A favor: only when there is nothing else to do; the one helping more goals first. */
  readonly favor?: number;
}

/** What the objectives ask for, and whether a lock is in the way of it. */
export interface Goals extends Aims {
  readonly stuck: boolean;
}

/** The day and the minute of it. */
export function today(run: WorkWeekRun): { day: number; minute: number } {
  return { day: Math.floor(run.now / 1440), minute: run.now % 1440 };
}

/** The room an NPC is in now. */
export function roomOfNpc(c: NpcPlacement, ctx: PlanContext): RoomRef {
  return ctx.whereIs?.(c.id) ?? { floorId: c.floorId, spaceId: c.spaceId };
}

/** The room of a placed object. */
export function roomOfPlacement(run: WorkWeekRun, placementId: string): RoomRef | undefined {
  return run.files.furnishingLayout.placements.find((p) => p.id === placementId);
}
