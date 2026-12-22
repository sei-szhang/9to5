import { Rng, type Vec2 } from "../core";
import type { CoworkerVisual, FurnishingVisual, SceneDecor, Usable } from "../render";
import type { FloorModelCache, SpawnPoint } from "../world";
import {
  formatScenarioProblem,
  startSpawn,
  Walkers,
  type CoworkerPose,
  type PlacedFurnishing,
  type Scenario,
  roomCenter,
  roomMarkId,
} from "../workweek";
import type { ComputerStation } from "./computer";
import type { MapMarker } from "./discovery";

/** How close (m) the player must stand to a coworker to talk. */
export const SPOT_USE_M = 1.8;

/** Something the player can walk up to and use (a coworker), in game meters; live for walkers. */
export interface Spot {
  readonly id: string;
  readonly floorId: string;
  readonly roomId: string;
  readonly position: Vec2;
  /** Where to walk to use it. */
  readonly approach: Vec2;
  /** "Talk to Devon Hale". */
  readonly label: string;
}

/** What a Work Week scenario adds to a play session (SCR-033). */
export interface SessionScene {
  readonly decor: SceneDecor;
  readonly spawn: SpawnPoint;
  readonly station: ComputerStation;
  readonly spots: readonly Spot[];
  /** Pickups a fetch task names (a shelf, a parcel): walk up and use to take the item (SCR-190). */
  readonly pickups: readonly Spot[];
  /** Rooms a task or meeting can end in: each carries a "?" while it is the player's goal. */
  readonly goalRooms: readonly Usable[];
  /** Every coworker's live pose and the walkers' movement (SCR-110). */
  readonly walkers: Walkers;
  /** The start computer's placement id. */
  readonly startId: string;
  /** Coworkers flagged `greets` (SCR-170). */
  readonly greeters: ReadonlySet<string>;
  /** Floor models the scenario's checks built; the session reuses them (SCR-040). */
  readonly models?: FloorModelCache;
  /** Checks of a floor not checked at load, run on its first visit; returns problem lines. */
  readonly checkFloor?: (floorId: string) => readonly string[];
  /** Map symbols: the start computer and the people (shown once their room is explored). */
  readonly markers: readonly MapMarker[];
}

/**
 * Picks the run's start computer with the run seed: from those in the variant's start room when
 * it names one (SCR-050), else from every eligible one.
 */
export function pickStart(scenario: Scenario, seed: number): PlacedFurnishing | undefined {
  const room = scenario.variant?.player.startRoom;
  const starts = scenario.world.starts
    .filter((s) => !room || (s.floorId === room.floorId && s.spaceId === room.spaceId))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (starts.length === 0) return undefined;
  return starts[new Rng(seed).int(0, starts.length - 1)];
}

/** The renderer's view of one placed furnishing. */
function furnishingVisual(f: PlacedFurnishing): FurnishingVisual {
  return {
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    rotationY: -f.yaw,
    scale: f.scale,
    size: f.size,
    kind: f.def.kind,
    ...(f.def.assetPath !== undefined ? { asset: f.def.assetPath } : {}),
    ...(f.paletteId !== undefined ? { paletteId: f.paletteId } : {}),
    ...(f.def.color !== undefined ? { color: f.def.color } : {}),
  };
}

type PeopleBankPerson = Scenario["files"]["peopleBank"]["people"][number];
type Personality = Scenario["files"]["peopleBank"]["personalities"][number];

/**
 * The renderer's view of one placed coworker: name, title, personality and looks. Where they are
 * reads the live pose, so walkers move without rebuilding the scene (SCR-110).
 */
function coworkerVisual(
  c: Scenario["world"]["coworkers"][number],
  pose: CoworkerPose,
  people: ReadonlyMap<string, PeopleBankPerson>,
  personalities: ReadonlyMap<string, Personality>,
): CoworkerVisual {
  const person = people.get(c.placement.personId);
  const personality = personalities.get(person?.personalityId ?? "");
  return {
    id: c.placement.id,
    get floorId() {
      return pose.floorId;
    },
    get roomId() {
      return pose.roomId;
    },
    get position() {
      return pose.position;
    },
    get facing() {
      return pose.facing;
    },
    get moving() {
      return pose.moving;
    },
    get phase() {
      return pose.phase;
    },
    walker: pose.walker,
    name: person?.name ?? c.placement.id,
    title: person?.title ?? "",
    personality: { label: personality?.label ?? "", color: personality?.color ?? "#888888" },
    look: person?.person,
  };
}

/** Coworkers flagged `greets` (SCR-170). */
function greeterIds(scenario: Scenario): ReadonlySet<string> {
  return new Set(
    scenario.world.coworkers.filter((c) => c.placement.greets).map((c) => c.placement.id),
  );
}

/** The map symbol of the start computer. */
function startMarker(start: PlacedFurnishing): MapMarker {
  return {
    id: start.id,
    floorId: start.floorId,
    roomId: start.spaceId,
    position: start.position,
    kind: "computer",
    label: "Your computer",
  };
}

/** A map symbol on every item a fetch task can use, shown once its room is explored. */
export function itemMarkers(scenario: Scenario): MapMarker[] {
  return boundFurnishings(scenario).map((f) => ({
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    kind: "item",
    label: f.def.label,
  }));
}

/** The placements an object binding names (SCR-190). */
function boundFurnishings(scenario: Scenario): PlacedFurnishing[] {
  const bound = new Set(scenario.files.setup.objectBindings.map((b) => b.placementId));
  return scenario.world.furnishings.filter((f) => bound.has(f.id));
}

/** One spot per placement an object binding names (SCR-190). */
function pickupSpots(scenario: Scenario): Spot[] {
  return boundFurnishings(scenario).map((f) => ({
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    approach: f.approach ?? f.position,
    label: `Search the ${f.def.label.toLowerCase()}`,
  }));
}

/**
 * Builds the session scene: furnishings and coworkers for the renderer, the spawn beside the
 * seeded start computer, the computer station, and one spot per coworker.
 */
export function sessionScene(
  scenario: Scenario,
  seed: number,
  assets: ReadonlyMap<string, ArrayBuffer>,
): SessionScene | undefined {
  const start = pickStart(scenario, seed);
  if (!start) return undefined;
  const walkers = new Walkers(scenario.world.coworkers, seed);
  const { files } = scenario;
  const people = new Map(files.peopleBank.people.map((p) => [p.id, p]));
  const personalities = new Map(files.peopleBank.personalities.map((p) => [p.id, p]));
  const furnishings = scenario.world.furnishings.map(furnishingVisual);
  const coworkers: CoworkerVisual[] = [];
  const spots: Spot[] = [];
  const markers: MapMarker[] = [startMarker(start)];
  for (const c of scenario.world.coworkers) {
    const pose = walkers.pose(c.placement.id);
    if (!pose) continue;
    const visual = coworkerVisual(c, pose, people, personalities);
    const name = visual.name;
    coworkers.push(visual);
    markers.push({
      id: c.placement.id,
      get floorId() {
        return pose.floorId;
      },
      get roomId() {
        return pose.roomId;
      },
      get position() {
        return pose.position;
      },
      kind: "person",
      label: name,
    });
    spots.push({
      id: c.placement.id,
      get floorId() {
        return pose.floorId;
      },
      get roomId() {
        return pose.roomId;
      },
      get position() {
        return pose.position;
      },
      // A walker is talked to where they are now; others from their approach point.
      get approach() {
        return pose.walker ? pose.position : (c.approach ?? c.position);
      },
      label: `Talk to ${name}`,
    });
  }
  markers.push(...itemMarkers(scenario), ...meetingRoomMarkers(scenario));
  return {
    decor: {
      finishes: scenario.finishes,
      furnishings,
      coworkers,
      assets,
      playerLook: scenario.variant?.player.person,
    },
    spawn: startSpawn(start),
    station: { floorId: start.floorId, position: start.position },
    spots,
    pickups: pickupSpots(scenario),
    goalRooms: goalRooms(scenario),
    walkers,
    greeters: greeterIds(scenario),
    startId: start.id,
    markers,
    models: scenario.world.models,
    checkFloor: (floorId) => scenario.world.checkFloor(floorId).map(formatScenarioProblem),
  };
}

/** The rooms a delivery or a meeting can end in (SCR-560). */
function goalRooms(scenario: Scenario): Usable[] {
  const { files } = scenario;
  const keys = new Set([
    ...files.taskBank.tasks.flatMap((t) =>
      t.activity.type === "fetch" ? [t.activity.recipientKey] : [],
    ),
    ...files.playerSchedule.days.flatMap((d) => d.meetingCandidates.map((c) => c.roomKey)),
  ]);
  const rooms = new Map<string, Usable>();
  for (const r of files.setup.roomBindings) {
    if (!keys.has(r.key)) continue;
    const position = roomCenter(scenario.world.spec, r.floorId, r.spaceId);
    if (!position) continue;
    const id = roomMarkId(r.floorId, r.spaceId);
    rooms.set(id, { id, floorId: r.floorId, roomId: r.spaceId, position });
  }
  return [...rooms.values()];
}

/** A map symbol on every room that hosts a meeting, shown from the start (SCR-140). */
export function meetingRoomMarkers(scenario: Scenario): MapMarker[] {
  const keys = new Set(
    scenario.files.playerSchedule.days.flatMap((d) => d.meetingCandidates.map((c) => c.roomKey)),
  );
  return scenario.files.setup.roomBindings.flatMap((r) => {
    if (!keys.has(r.key)) return [];
    const position = roomCenter(scenario.world.spec, r.floorId, r.spaceId);
    if (!position) return [];
    const space = scenario.plan.floors
      .find((f) => f.id === r.floorId)
      ?.spaces.find((sp) => sp.id === r.spaceId);
    const name = space?.label ?? space?.name;
    return [
      {
        id: `meeting:${r.key}`,
        floorId: r.floorId,
        roomId: r.spaceId,
        position,
        kind: "meeting" as const,
        label: name ? `Meeting room ${name}` : "Meeting room",
        always: true,
      },
    ];
  });
}
