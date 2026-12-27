/** Auto play and hints on the live Play screen: the wiring around {@link Autopilot}. */
import { useEffect, useRef, useState } from "preact/hooks";
import {
  nextStep,
  planWeek,
  reachability,
  stepKey,
  stepTaskIds,
  stepText,
  type PlanStep,
  type World,
  type WeekPlan,
  type WorkWeekRun,
  roomMarkId,
} from "../workweek";
import type { Assist } from "./AssistBar";
import { sessionBody } from "./auto-body";
import { Autopilot } from "./autopilot";
import type { GameSession } from "./session";
import type { SessionScene } from "./workweek-scene";

/** Milliseconds between auto play's actions: quick, but slow enough to follow. */
const TICK_MS = 600;
/** Milliseconds between thoughts on auto play. */
const THOUGHT_MS = 25_000;
const FIRST_THOUGHT_MS = 4_000;
/** The plan is worked out in slices, after the first screen is up. */
const PLAN_DELAY_MS = 800;

/** What the Play screen is showing, as far as auto play cares. */
export interface AssistScreen {
  /** The day's results are up: only the player moves on. */
  readonly dayEnd: boolean;
  /** The week's goodbye chat is up; it goes on by itself (SCR-2220). */
  readonly farewell: boolean;
  /** Something the player opened themselves: auto play waits. */
  readonly busy: boolean;
  /** Closes the popups the game opens by itself (start of day, meeting). */
  readonly pass: () => void;
  /** Notes a conversation with an NPC on the day's counters. */
  readonly met: (npcId: string) => void;
  /** Minutes since midnight on the clock. */
  readonly minute: number | undefined;
}

/** Auto play and hints as the Play screen shows them. */
export interface Assistance extends Assist {
  /** The banner: what auto play is doing, or the hint. */
  readonly banner: string | undefined;
  /** Gives the wheel back to the player (they moved). */
  readonly stop: () => void;
  readonly dismiss: () => void;
  /** The id of what a hint marks: an NPC, an object or a room. */
  readonly mark: string | undefined;
}

/** What auto play needs of the Play screen. */
interface AssistProps {
  readonly world: World | undefined;
  readonly scene: SessionScene | undefined;
  readonly run: WorkWeekRun | undefined;
  readonly seed: number;
  /** Game speed: auto play acts in step with it (SCR-1110). */
  readonly speed: number;
  readonly session: { current: GameSession | undefined };
  readonly screen: AssistScreen;
  /** Puts away the window auto play was asked for in. */
  readonly closeWindows: () => void;
}

/** The week's plan, worked out while the player reads the first popup. */
function useWeekPlan(world: World | undefined, seed: number) {
  const plan = useRef<WeekPlan | undefined>(undefined);
  useEffect(() => {
    plan.current = undefined;
    if (!world) return;
    const work = planWeek(world, seed);
    let timer = setTimeout(function slice() {
      const next = work.next();
      if (next.done) plan.current = next.value;
      else timer = setTimeout(slice, 30);
    }, PLAN_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [world, seed]);
  return plan;
}

function markOf(step: PlanStep): string | undefined {
  if (step.kind === "npc") return step.npcId;
  if (step.kind === "object") return step.placementId;
  if (step.kind === "room") return roomMarkId(step.room.floorId, step.room.spaceId);
  return undefined;
}

/** Ticks the autopilot while it has the wheel; returns what it is doing. */
function useAutoPlay(
  active: boolean,
  setActive: (on: boolean) => void,
  plan: { readonly current: WeekPlan | undefined },
  screen: { readonly current: AssistScreen },
  props: Pick<AssistProps, "world" | "scene" | "run" | "session" | "speed">,
): string {
  const { world, run, session } = props;
  const [doing, setDoing] = useState("");
  useEffect(() => {
    const s = session.current;
    if (!active || !run || !world || !props.scene || !s) return;
    const body = sessionBody(s, props.scene, world, run, () => screen.current.minute ?? 0);
    const met = (id: string): void => {
      screen.current.met(id);
    };
    const pilot = new Autopilot(run, { ...body, met }, () => plan.current);
    const tick = (): void => {
      const now = screen.current;
      if (now.dayEnd) {
        // After the last day there is nothing left to play.
        if (!now.farewell && Math.floor(run.now / 1440) >= run.dayCount - 1) setActive(false);
        return;
      }
      // The run is lost (SCR-1450): there is nothing more to play.
      if (run.belowMinimum) {
        setActive(false);
        return;
      }
      now.pass();
      if (now.busy) return;
      pilot.tick();
      setDoing(pilot.text);
    };
    const think = (): void => {
      if (!screen.current.dayEnd && !screen.current.busy) run.think("autoplay");
    };
    const timer = setInterval(tick, TICK_MS / props.speed);
    const first = setTimeout(think, FIRST_THOUGHT_MS);
    const thoughts = setInterval(think, THOUGHT_MS);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
      clearInterval(thoughts);
      setDoing("");
    };
  }, [active, run, props.speed]);

  return doing;
}

/** Runs auto play on the live session and keeps the current hint. */
export function useAssist(props: AssistProps): Assistance {
  const { world, run } = props;
  // A Challenge has no auto play or hints, so there is nothing to plan.
  const plan = useWeekPlan(world?.scenario?.challenge ? undefined : world, props.seed);
  const screen = useRef(props.screen);
  screen.current = props.screen;
  const [active, setActive] = useState(false);
  const [hint, setHint] = useState<{ step: PlanStep; key: string; text: string }>();

  const peek = (): PlanStep | undefined =>
    run && world && nextStep(run, { reachable: reachability(world)(run), plan: plan.current });

  const doing = useAutoPlay(active, setActive, plan, screen, props);

  // A hint goes once its step is no longer the next one.
  const current = hint && peek();
  const stale = hint !== undefined && (current === undefined || stepKey(current) !== hint.key);
  useEffect(() => {
    if (stale) setHint(undefined);
  }, [stale]);

  return {
    active,
    banner: active ? doing || "Auto play" : hint && !stale ? hint.text : undefined,
    mark: hint && !stale ? markOf(hint.step) : undefined,
    toggle: () => {
      if (!run) return;
      if (!active) {
        run.autoplayed = true;
        setHint(undefined);
        props.closeWindows();
      }
      setActive(!active);
    },
    stop: () => {
      setActive(false);
    },
    dismiss: () => {
      setHint(undefined);
    },
    future: () => {
      const step = peek();
      return run && step && stepText(run, step);
    },
    hint: () => {
      const step = peek();
      if (!run || !step) return undefined;
      // Nothing to point at costs nothing.
      if (step.kind !== "wait" && step.kind !== "day-over" && !run.useHint()) return undefined;
      const text = stepText(run, step);
      setHint({ step, key: stepKey(step), text });
      return { text, taskIds: stepTaskIds(run, step) };
    },
  };
}
