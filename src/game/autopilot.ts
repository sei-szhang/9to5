/**
 * Auto play: takes the planner's next step, walks the character there and does it, one
 * {@link Autopilot.tick} at a time (docs/spec/autoplay.md). The game and the headless tests give it
 * their own {@link AutoBody}. No DOM.
 */
import {
  minutesOf,
  nextStep,
  performStep,
  stepKey,
  stepText,
  type PlanContext,
  type PlanStep,
  type RoomEntrance,
  type WeekPlan,
  type WorkWeekRun,
} from "../workweek";

/** The character and the clock, as auto play moves them. */
export interface AutoBody {
  /** What the planner knows about where things are. */
  context(): Pick<PlanContext, "reachable" | "whereIs" | "distance" | "all">;
  /** Minutes since midnight. */
  minute(): number;
  /** Close enough to do the step. */
  at(step: PlanStep): boolean;
  /** Starts (or finishes) walking to where the step happens. */
  walk(step: PlanStep): void;
  /** Turns to what the step is done with; true when the character had to turn. */
  face?(step: PlanStep): boolean;
  /** Still on the way. */
  walking(): boolean;
  /** Jumps the clock forward to a time of today. */
  skipTo(minute: number): void;
  /** Lets the clock run on to a time of today, with nothing to do until then. */
  wait(minute: number): void;
  /** The calendar teleport to a meeting's door. */
  teleport(meetingId: string): void;
  /** Puts the player outside a room after a meeting. */
  stepOut(entrance: RoomEntrance): void;
  /** An NPC was dealt with, for the day's list of who the player talked to. */
  met?(npcId: string): void;
}

/** What a tick did. */
export type TickResult = "walking" | "did" | "waited" | "day-over";

/** Walks that ended elsewhere before a step is put aside. */
const TRIES = 4;
/** Game minutes a step that did not work is put aside for. */
const RETRY_MINUTES = 30;
const DAY_END = minutesOf("17:00");

/** Plays a run by the plan. */
export class Autopilot {
  /** The step in hand, in words. */
  text = "";
  private current = "";
  private tries = 0;
  /** Steps put aside, by key, until this week minute. */
  private readonly aside = new Map<string, number>();

  constructor(
    private readonly run: WorkWeekRun,
    private readonly body: AutoBody,
    private readonly plan: () => WeekPlan | undefined = () => undefined,
  ) {}

  /** The best step now, leaving out what has just failed. */
  next(): PlanStep {
    const skip = new Set<string>();
    for (const [key, until] of this.aside) if (until > this.run.now) skip.add(key);
    return nextStep(this.run, { ...this.body.context(), plan: this.plan(), skip });
  }

  tick(): TickResult {
    const step = this.next();
    // A walk under way is finished first, unless a meeting calls: what is nearest keeps changing.
    if (this.current !== "" && this.body.walking() && step.kind !== "room") return "walking";
    const key = stepKey(step);
    this.text = stepText(this.run, step);
    if (key !== this.current) {
      this.current = key;
      this.tries = 0;
    } else if (this.body.walking()) return "walking";
    if (step.kind === "day-over") return "day-over";
    if (step.kind === "wait") {
      this.body.wait(step.until);
      return "waited";
    }
    const getting = this.arrive(step, key);
    if (getting) return getting;
    if (step.kind === "room" && step.action.type === "meeting") {
      const m = this.run.meeting(step.action.meetingId);
      if (m && this.body.minute() < minutesOf(m.start)) {
        this.body.wait(minutesOf(m.start));
        return "waited";
      }
    }
    if (!performStep(this.run, step)) this.putAside(key);
    else this.after(step);
    this.current = "";
    return "did";
  }

  /** Gets to a step and turns to it; undefined once it can be done. */
  private arrive(step: PlanStep, key: string): TickResult | undefined {
    if (!this.body.at(step)) return this.head(step, key);
    // The turn gets a tick of its own, so that it is seen (SCR-1595).
    return this.body.face?.(step) ? "walking" : undefined;
  }

  /** Walks toward a step, giving up on it for a while when walking does not get there. */
  private head(step: PlanStep, key: string): TickResult {
    if (this.tries >= TRIES) {
      // A room delivery is done by walking in: there may be nothing left to do.
      this.putAside(key);
      this.current = "";
      return "did";
    }
    this.tries += 1;
    if (step.kind === "room" && step.action.type === "meeting" && this.tries > 1) {
      const id = step.action.meetingId;
      if (this.run.canTeleport(id).ok) this.body.teleport(id);
    }
    this.body.walk(step);
    return "walking";
  }

  private putAside(key: string): void {
    this.aside.set(key, this.run.now + RETRY_MINUTES);
  }

  /** What follows a done step: the clock moves on after a meeting or leaving work. */
  private after(step: PlanStep): void {
    if (step.kind === "npc") this.body.met?.(step.npcId);
    if (step.kind === "computer" && step.action.type === "leave-work") {
      this.body.skipTo(DAY_END);
      return;
    }
    if (step.kind !== "meeting-step") return;
    const view = this.run.meetingView(step.meetingId);
    if (!view?.stepDone || view.index + 1 < view.total) return;
    const m = this.run.leaveMeeting(step.meetingId);
    if (!m) return;
    this.body.stepOut(m);
    this.body.skipTo(minutesOf(m.end));
  }
}
