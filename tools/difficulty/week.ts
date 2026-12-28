/**
 * One week of a world played by auto play in the headless game, with every game minute of each
 * day counted as walking, in a meeting, waiting or left over (docs/engineering/simulated-playtesting.md).
 */
import type { Vec2 } from "../../src/core";
import { Autopilot, type AutoBody } from "../../src/game/autopilot";
import type { Spot } from "../../src/game/workweek-scene";
import {
  entranceSpot,
  minutesOf,
  planWeek,
  reachability,
  type PerkId,
  type PlanStep,
  type World,
  type WeekPlan,
} from "../../src/workweek";
import { weekTotals } from "../../src/game/day-end";
import { Playtest } from "../../test/helpers/playtest";
import { handicap, type Player } from "./players";

/** Real minutes per workday in the game (src/app/play/day-length.ts). */
const DAY_MINUTES = 6;
const DAY_END = minutesOf("17:00");

/** Where the 480 game minutes of a day went. */
export interface Minutes {
  walking: number;
  meetings: number;
  /** Idle: waiting for new mail or a meeting invitation. */
  forMail: number;
  /** Idle: waiting for a meeting to start. */
  forMeeting: number;
  /** Idle: waiting for a door to open by itself. */
  forDoor: number;
  /** Idle: the day's work done, time left until 17:00. */
  leftOver: number;
}

/** One measured day. */
export interface Day {
  readonly minutes: Minutes;
  /** Tasks finished and NPCs spoken with; the clock holds for both. */
  tasks: number;
  talks: number;
  passed: boolean;
  /** How far the day's goals got: the value over the target of the `need`th best goal. */
  margin: number | undefined;
  /** Every goal of the day with where it ended. */
  goals: { label: string; value: number; target: number }[];
  /** PP earned that day. */
  pp: number;
}

/** One measured week. */
export interface Week {
  readonly days: Day[];
  readonly ep: number;
  readonly pp: number;
  readonly reputation: number;
  /** PP as the week's result counts it, for Completion: Reputation and the ending included. */
  readonly total: number;
  /** Reputation fell below the scenario's minimum, which ends the run (SCR-1450). */
  readonly lost: boolean;
}

const empty = (): Minutes => ({
  walking: 0,
  meetings: 0,
  forMail: 0,
  forMeeting: 0,
  forDoor: 0,
  leftOver: 0,
});

function weekPlan(world: World, seed: number): WeekPlan {
  const work = planWeek(world, seed);
  let next = work.next();
  while (!next.done) next = work.next();
  return next.value;
}

/** Why the clock is about to jump, for the step auto play is on. */
function idleKind(step: PlanStep): keyof Minutes {
  if (step.kind === "meeting-step") return "meetings";
  if (step.kind === "room") return "forMeeting";
  if (step.kind !== "wait" || step.until >= DAY_END) return "leftOver";
  if (step.for.startsWith("the meeting")) return "forMeeting";
  return step.for === "a door to open" ? "forDoor" : "forMail";
}

/** Where steps are, as the game's body sees it: close enough, and how far. */
function senses(g: Playtest): { at: AutoBody["at"]; distance: (s: PlanStep) => number } {
  /** Where a step happens, to choose the nearest, as the game's body does. */
  const distance = (s: PlanStep): number => {
    const spot =
      s.kind === "npc"
        ? g.scene.spots.find((x) => x.id === s.npcId)
        : s.kind === "object"
          ? g.scene.pickups.find((x) => x.id === s.placementId)
          : s.kind === "computer"
            ? g.scene.station
            : undefined;
    const room =
      s.kind === "room"
        ? g.models.get(s.room.floorId).rooms.find((r) => r.id === s.room.spaceId)
        : undefined;
    const at = spot?.position ?? room?.interiorPoint;
    if (!at) return 0;
    const floorId = spot?.floorId ?? (s.kind === "room" ? s.room.floorId : g.floorId());
    return g.distanceTo(at) + (floorId === g.floorId() ? 0 : 1000);
  };

  const at = (s: PlanStep): boolean => {
    switch (s.kind) {
      case "computer":
        return g.canUseComputer();
      case "npc":
        return g.canTalkTo(s.npcId);
      case "object": {
        const p = g.scene.pickups.find((x) => x.id === s.placementId);
        return !!p && p.floorId === g.floorId() && g.distanceTo(p.position) <= 1.8;
      }
      case "room":
        return g.floorId() === s.room.floorId && g.sim.currentRoom()?.id === s.room.spaceId;
      default:
        return true;
    }
  };

  return { at, distance };
}

/** A walk this far (meters, another floor counts as 1000) is worth a teleport. */
const TELEPORT_FROM_M = 12;

/** Mail this late in the day leaves little time to act on it. */
const LATE_MAIL = minutesOf("16:00");
/** How long a teleport takes to recharge, in game minutes. */
const COOLDOWN = 240;

/**
 * Takes a teleport the run's perks allow instead of walking to `step`, when the walk is long:
 * Back to Work to the computer, Room Hop to a room already visited, Networker to a person met.
 */
function teleport(g: Playtest, step: PlanStep, distance: number): boolean {
  if (distance < TELEPORT_FROM_M) return false;
  const use = (perk: PerkId, floorId: string, target: Vec2): boolean =>
    g.run.hasPerk(perk) &&
    g.teleportBy({ id: perk, teleport: perk, floorId, target, label: "", disabled: false });
  if (step.kind === "computer") {
    const s = g.scene.station;
    return !!s && use("back-to-work", s.floorId, g.scene.spawn.position);
  }
  if (step.kind === "room") {
    const { floorId, spaceId } = step.room;
    const at = g.models.get(floorId).rooms.find((r) => r.id === spaceId)?.interiorPoint;
    return !!at && g.run.hasEntered(floorId, spaceId) && use("room-hop", floorId, at);
  }
  const spot = stepSpot(g, step);
  if (!spot) return false;
  const known = step.kind === "npc" && g.run.hasMet(step.npcId);
  if (known && use("networker", spot.floorId, spot.approach)) return true;
  const { floorId, roomId } = spot;
  return g.run.hasEntered(floorId, roomId) && use("room-hop", floorId, spot.approach);
}

/** The NPC or item a step happens at. */
function stepSpot(g: Playtest, step: PlanStep): Spot | undefined {
  if (step.kind === "npc") return g.scene.spots.find((x) => x.id === step.npcId);
  if (step.kind === "object") return g.scene.pickups.find((x) => x.id === step.placementId);
  return undefined;
}

/** A player after 100 % keeps teleports ready for an errand that arrives late in the day. */
function saving(g: Playtest, world: World): boolean {
  const { day, minute } = g.state();
  const mail = world.files.playerSchedule.days[day]?.emails ?? [];
  return mail.some((e) => {
    const at = minutesOf(e.at);
    const offers = e.offers?.length ?? 0;
    return offers > 0 && at >= LATE_MAIL && minute < at && minute >= at - COOLDOWN;
  });
}

/**
 * Plays the week once. With `all`, auto play also takes up the work the objectives do not need, as a
 * player after 100 % Completion does.
 */
export function playWeek(world: World, seed: number, player: Player, all = false): Week {
  const g = new Playtest(world, { seed, dayLengthMinutes: DAY_MINUTES });
  const plan = weekPlan(world, seed);
  handicap(g.run, player, seed);
  const reach = reachability(world);
  let today: Minutes = empty();
  let step: PlanStep | undefined;
  const perSecond = 480 / (DAY_MINUTES * 60);

  const jump = (to: number): void => {
    const gap = Math.min(to, DAY_END) - g.state().minute;
    if (gap <= 0 || !step) return;
    today[idleKind(step)] += gap;
    if (to >= DAY_END) g.endDay();
    else g.skipTo(g.state().day, to);
  };

  const { at, distance } = senses(g);

  const walk = (s: PlanStep): void => {
    if (!(all && saving(g, world))) teleport(g, s, distance(s));
    const from = g.sim.gameSeconds;
    if (s.kind === "computer") g.walkToComputer();
    else if (s.kind === "npc") {
      g.scene.walkers.pause(s.npcId, g.position());
      g.walkToNpc(s.npcId);
    } else if (s.kind === "object") g.walkToPickup(s.placementId);
    else if (s.kind === "room") g.walkToRoom(s.room.floorId, s.room.spaceId);
    const walked = (g.sim.gameSeconds - from) * perSecond;
    today.walking += walked;
    // A player who looks around or takes a wrong turn walks longer.
    const extra = Math.min(walked * (player.detour - 1), DAY_END - g.state().minute);
    if (extra > 0 && !g.dayOver) {
      g.wait(extra);
      today.walking += extra;
    }
  };

  const body: AutoBody = {
    context: () => ({
      reachable: reach(g.run),
      whereIs: (id) => {
        const pose = g.scene.walkers.pose(id);
        return pose && { floorId: pose.floorId, spaceId: pose.roomId };
      },
      distance,
      all,
    }),
    minute: () => g.state().minute,
    // Remote Work: the computer is wherever the player is.
    at: (s) => (s.kind === "computer" && g.run.hasPerk("remote-work")) || at(s),
    walk,
    walking: () => false,
    skipTo: jump,
    wait: jump,
    teleport: (id) => {
      g.teleportToMeeting(id);
    },
    stepOut: (entrance) => {
      const spot = entranceSpot(g.models.get(entrance.floorId), entrance);
      if (spot) g.sim.respawn(spot);
    },
  };

  const pilot = new Autopilot(g.run, body, () => plan);
  const days: Day[] = [];
  for (let day = 0; day < g.run.dayCount; day += 1) {
    if (day > 0) g.nextDay();
    today = empty();
    const talked = new Set<string>();
    for (let i = 0; i < 2000 && !g.dayOver; i += 1) {
      step = pilot.next();
      const did = pilot.tick();
      if (step.kind === "npc" && did === "did") talked.add(step.npcId);
      if (did === "day-over") break;
    }
    // Auto play stopped with nothing to do: the rest of the day is left over.
    step = { kind: "day-over" };
    if (!g.dayOver) jump(DAY_END);
    if (!g.dayOver) g.endDay();
    days.push(dayResult(g, day, today, talked.size));
    if (g.run.belowMinimum) break;
  }
  const { ep, pp, reputation, belowMinimum: lost } = g.run;
  return { days, ep, pp, reputation, lost, total: weekTotals(g.run).pp };
}

function dayResult(g: Playtest, day: number, minutes: Minutes, talks: number): Day {
  const report = g.run.dayReport(day);
  const goals = (report?.goals ?? []).map((s) => ({
    label: s.meter.label,
    value: s.meter.value,
    target: s.meter.target,
  }));
  const reached = goals.map((x) => (x.target > 0 ? x.value / x.target : 1)).sort((a, b) => b - a);
  const done = [...g.run.attempts.values()].filter(
    (a) => a.completedAt !== undefined && Math.floor(a.completedAt / 1440) === day,
  );
  return {
    minutes,
    tasks: done.length,
    talks,
    passed: !g.run.belowMinimum && (report?.passed ?? true),
    margin: report ? reached[report.need - 1] : undefined,
    goals,
    pp: Math.round(
      g.run
        .snapshot()
        .earnings.filter((e) => e.day === day)
        .reduce((s, e) => s + e.pp, 0),
    ),
  };
}
