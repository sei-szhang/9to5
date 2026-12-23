/** Auto play in the headless game: the game's own autopilot with the playtest as its body. */
import { Autopilot, type AutoBody } from "../../src/game/autopilot";
import {
  entranceSpot,
  planWeek,
  reachability,
  type PlanStep,
  type Scenario,
  type WeekPlan,
  type WorkWeekRun,
} from "../../src/workweek";
import { Playtest } from "./playtest";

export interface AutoPlayResult {
  readonly g: Playtest;
  readonly plan: WeekPlan;
  /** Whether each day met its objectives (true for a day that asks nothing). */
  readonly passed: boolean[];
}

/** The week worked out ahead, as the game does while loading. */
export function weekPlan(scenario: Scenario, seed: number): WeekPlan {
  const work = planWeek(scenario, seed);
  let next = work.next();
  while (!next.done) next = work.next();
  return next.value;
}

function body(g: Playtest, reach: (run: WorkWeekRun) => ReadonlySet<string>): AutoBody {
  const here = (step: PlanStep): boolean => {
    switch (step.kind) {
      case "computer":
        return g.canUseComputer();
      case "coworker":
        return g.canTalkTo(step.coworkerId);
      case "object":
      case "game": {
        const s = g.scene.pickups.find((x) => x.id === step.placementId);
        return !!s && s.floorId === g.floorId() && g.distanceTo(s.position) <= 1.8;
      }
      case "room":
        return g.floorId() === step.room.floorId && g.roomId() === step.room.spaceId;
      default:
        return true;
    }
  };
  return {
    context: () => ({
      reachable: reach(g.run),
      whereIs: (id) => {
        const pose = g.scene.walkers.pose(id);
        return pose && { floorId: pose.floorId, spaceId: pose.roomId };
      },
    }),
    minute: () => g.state().minute,
    at: here,
    walk: (step) => {
      if (step.kind === "computer") g.walkToComputer();
      else if (step.kind === "coworker") g.walkToCoworker(step.coworkerId);
      else if (step.kind === "object" || step.kind === "game") g.walkToPickup(step.placementId);
      else if (step.kind === "room") g.walkToRoom(step.room.floorId, step.room.spaceId);
    },
    walking: () => false,
    skipTo: (minute) => {
      if (minute >= 17 * 60) g.endDay();
      else if (minute > g.state().minute) g.skipTo(g.state().day, minute);
    },
    teleport: (id) => {
      g.teleportToMeeting(id);
    },
    stepOut: (entrance) => {
      const spot = entranceSpot(g.models.get(entrance.floorId), entrance);
      if (spot) g.sim.respawn(spot);
    },
  };
}

/** Plays the week from Monday to Friday. */
export function autoPlay(
  scenario: Scenario,
  seed = 7,
  log?: (line: string) => void,
): AutoPlayResult {
  const g = new Playtest(scenario, { seed, dayLengthMinutes: 8 });
  const plan = weekPlan(scenario, seed);
  const pilot = new Autopilot(g.run, body(g, reachability(scenario)), () => plan);
  const passed: boolean[] = [];
  for (let day = 0; day < 5; day += 1) {
    if (day > 0) g.nextDay();
    for (let i = 0; i < 2000 && !g.dayOver; i += 1) {
      const did = pilot.tick();
      if (did !== "walking") log?.(`${String(day)} ${g.state().clockLabel} ${pilot.text}`);
      if (did === "day-over") break;
    }
    if (!g.dayOver) g.endDay();
    passed.push(g.run.dayReport(day)?.passed ?? true);
  }
  return { g, plan, passed };
}
