import { Rng, type Vec2, type WeekdayKey } from "../core";
import type {
  CollectibleVisual,
  CoworkerVisual,
  FurnishingVisual,
  PictureVisual,
  SceneDecor,
  Usable,
} from "../render";
import type { FloorModel, FloorModelCache, SpawnPoint } from "../world";
import {
  formatScenarioProblem,
  startSpawn,
  Walkers,
  type CoworkerPose,
  type PlacedFurnishing,
  type Scenario,
  roomCenter,
  floorPictures,
  roomMarkId,
  personalityLook,
  collectiblesOf,
  collectibleSpot,
  gamePropKey,
  type PeerVoices,
} from "../workweek";
import type { ComputerStation } from "./computer";
import { builtinAssetKey, builtinProp } from "./props";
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
  /** The days it is there; every day when unset (SCR-1062). */
  readonly days?: readonly WeekdayKey[] | undefined;
}

/** What a Work Week scenario adds to a play session (SCR-033). */
export interface SessionScene {
  readonly decor: SceneDecor;
  readonly spawn: SpawnPoint;
  readonly station: ComputerStation;
  readonly spots: readonly Spot[];
  /** Pickups a fetch task names (a shelf, a parcel): walk up and use to take the item (SCR-190). */
  readonly pickups: readonly Spot[];
  /** Pictures with a popup: walk up and use to read one (SCR-550). */
  readonly readables: readonly Spot[];
  /** Things to find (SCR-1070): their pictures in the world and the spots to pick them up. */
  readonly collectibles: readonly (CollectibleVisual & Spot)[];
  /** Rooms a task or meeting can end in: each carries a "?" while it is the player's goal. */
  readonly goalRooms: readonly Usable[];
  /** Every coworker's live pose and the walkers' movement (SCR-110). */
  readonly walkers: Walkers;
  /** The start computer's placement id. */
  readonly startId: string;
  /** The model shown in an object's dialog (SCR-1052). */
  readonly objectModel?: (placementId: string) => ArrayBuffer | undefined;
  /** Coworkers flagged `greets` (SCR-170). */
  readonly greeters: ReadonlySet<string>;
  /** For coworkers greeting each other (SCR-1111). */
  readonly peers: PeerVoices;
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

/** The GLB a furnishing shows: its own, else the built-in prop its model key names. */
function assetKeyOf(def: PlacedFurnishing["def"]): string | undefined {
  if (def.assetPath !== undefined) return def.assetPath;
  return def.modelKey !== undefined && builtinProp(def.modelKey)
    ? builtinAssetKey(def.modelKey)
    : undefined;
}

/** The scenario's GLBs with the built-in props its furnishings name (SCR-1051). */
function withBuiltins(
  scenario: Scenario,
  assets: ReadonlyMap<string, ArrayBuffer>,
): ReadonlyMap<string, ArrayBuffer> {
  const out = new Map(assets);
  for (const { def } of scenario.world.furnishings) {
    const glb = def.assetPath === undefined ? builtinProp(def.modelKey) : undefined;
    if (glb && def.modelKey !== undefined) out.set(builtinAssetKey(def.modelKey), glb);
  }
  return out;
}

/** The picture model of an object with a task: its own, else its game's built-in prop. */
export function objectModel(
  scenario: Scenario,
  assets: ReadonlyMap<string, ArrayBuffer>,
  placementId: string,
): ArrayBuffer | undefined {
  const own = scenario.world.furnishings.find((f) => f.id === placementId);
  const key = own && assetKeyOf(own.def);
  const found = key === undefined ? undefined : withBuiltins(scenario, assets).get(key);
  const task = scenario.files.setup.objectTasks?.find((t) => t.placementId === placementId);
  return found ?? (task && builtinProp(gamePropKey(task.activity.gameType)));
}

/** The renderer's view of one placed furnishing. */
function furnishingVisual(f: PlacedFurnishing): FurnishingVisual {
  const asset = assetKeyOf(f.def);
  return {
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    rotationY: -f.yaw,
    scale: f.scale,
    size: f.size,
    kind: f.def.kind,
    ...(asset !== undefined ? { asset } : {}),
    ...(f.paletteId !== undefined ? { paletteId: f.paletteId } : {}),
    ...(f.def.color !== undefined ? { color: f.def.color } : {}),
    ...(f.days !== undefined ? { days: f.days } : {}),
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
    personality: personalityLook(personality),
    ...(person?.manner ? { manner: person.manner } : {}),
    look: person?.person,
  };
}

/** Who every coworker is, and the lines they greet each other with (SCR-1111). */
function peerVoices(scenario: Scenario, seed: number): PeerVoices {
  const byId = new Map(scenario.files.peopleBank.people.map((p) => [p.id, p]));
  const people = new Map(
    scenario.world.coworkers.flatMap((c) => {
      const person = byId.get(c.placement.personId);
      return person ? [[c.placement.id, person] as const] : [];
    }),
  );
  return { bank: scenario.peerBank, people, seed };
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

/**
 * One spot per picture with a popup (SCR-550). Its place is worked out when first asked for, from
 * its floor's model, so floors are still built only when they are visited.
 */
function readableSpots(scenario: Scenario): Spot[] {
  const { files, world } = scenario;
  const shown = (files.pictures?.pictures ?? []).filter(
    (p) => p.popup !== undefined && scenario.images.has(p.imageId),
  );
  return shown.map((p) => {
    let at: ReturnType<typeof floorPictures>["placements"][number] | undefined;
    const placed = () =>
      (at ??= floorPictures(world.spec, files, world.models.get(p.floorId)).placements.find(
        (x) => x.id === p.id,
      ));
    return {
      id: p.id,
      floorId: p.floorId,
      roomId: p.spaceId,
      get position() {
        return placed()?.center ?? [0, 0];
      },
      get approach() {
        return placed()?.stand ?? [0, 0];
      },
      label: `Look at ${p.popup?.title ?? imageLabel(files, p.imageId)}`,
      days: p.days,
    };
  });
}

const imageLabel = (files: Scenario["files"], id: string): string =>
  files.imageBank?.images.find((i) => i.id === id)?.label ?? "the picture";

/** One thing to find per collectible whose picture and spot exist; placed when first asked for. */
function collectibleSpots(scenario: Scenario): (CollectibleVisual & Spot)[] {
  const { files, world } = scenario;
  return collectiblesOf(files.collectibles).flatMap((c) => {
    const url = scenario.images.get(c.imageId);
    if (url === undefined) return [];
    let at: readonly [number, number] | undefined;
    const placed = () =>
      (at ??= collectibleSpot(world.spec, world.models.get(c.floorId), c) ?? [0, 0]);
    return [
      {
        id: c.id,
        floorId: c.floorId,
        roomId: c.spaceId,
        url,
        get position() {
          return placed();
        },
        get approach() {
          return placed();
        },
        label: "Pick up",
      },
    ];
  });
}

/** A map symbol on every picture with a popup. */
function pictureMarkers(scenario: Scenario, spots: readonly Spot[]): MapMarker[] {
  return spots.map((spot) => {
    const entry = scenario.files.pictures?.pictures.find((p) => p.id === spot.id);
    return {
      id: spot.id,
      floorId: spot.floorId,
      roomId: spot.roomId,
      get position() {
        return spot.position;
      },
      kind: "item",
      label: entry?.popup?.title ?? imageLabel(scenario.files, entry?.imageId ?? ""),
      days: spot.days,
    };
  });
}

/** The pictures of a floor as the renderer draws them (SCR-550). */
function floorVisuals(scenario: Scenario, model: FloorModel): PictureVisual[] {
  const { files, world } = scenario;
  return floorPictures(world.spec, files, model).placements.flatMap((placement) => {
    const entry = files.pictures?.pictures.find((p) => p.id === placement.id);
    const url = entry && scenario.images.get(entry.imageId);
    return url === undefined
      ? []
      : [{ ...placement, url, readable: Boolean(entry?.popup), days: entry?.days }];
  });
}

/** The map symbols of places: items, pictures with a popup and meeting rooms. */
function placeMarkers(scenario: Scenario, readables: readonly Spot[]): MapMarker[] {
  return [
    ...itemMarkers(scenario),
    ...pictureMarkers(scenario, readables),
    ...meetingRoomMarkers(scenario),
  ];
}

const objectName = (scenario: Scenario, id: string): string | undefined =>
  scenario.files.setup.objectTasks?.find((t) => t.placementId === id)?.name;

/** "Search the parcel shelf", "Use the copier", or "Play with Old Chompy". */
function spotLabel(scenario: Scenario, f: PlacedFurnishing, searched: boolean): string {
  if (searched) return `Search the ${f.def.label.toLowerCase()}`;
  const name = objectName(scenario, f.id);
  return name === undefined ? `Use the ${f.def.label.toLowerCase()}` : `Play with ${name}`;
}

/** A map symbol on every item a fetch task can use, shown once its room is explored. */
export function itemMarkers(scenario: Scenario): MapMarker[] {
  return boundFurnishings(scenario).map((f) => ({
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    kind: "item",
    label: objectName(scenario, f.id) ?? f.def.label,
  }));
}

/** The placements the player can use: those a binding names (SCR-190) or with a task. */
function boundFurnishings(scenario: Scenario): PlacedFurnishing[] {
  const { objectBindings, objectTasks = [] } = scenario.files.setup;
  const bound = new Set([...objectBindings, ...objectTasks].map((b) => b.placementId));
  return scenario.world.furnishings.filter((f) => bound.has(f.id));
}

/** One spot per placement an object binding names (SCR-190). */
function pickupSpots(scenario: Scenario): Spot[] {
  const { setup, taskBank } = scenario.files;
  const pickups = new Set(
    taskBank.tasks.flatMap((t) => (t.activity.type === "fetch" ? [t.activity.pickupKey] : [])),
  );
  const searched = new Set(
    setup.objectBindings.filter((b) => pickups.has(b.key)).map((b) => b.placementId),
  );
  return boundFurnishings(scenario).map((f) => ({
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    approach: f.approach ?? f.position,
    label: spotLabel(scenario, f, searched.has(f.id)),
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
  const readables = readableSpots(scenario);
  markers.push(...placeMarkers(scenario, readables));
  return {
    decor: {
      finishes: scenario.finishes,
      pictures: (model) => floorVisuals(scenario, model),
      furnishings,
      coworkers,
      assets: withBuiltins(scenario, assets),
      playerLook: scenario.variant?.player.person,
    },
    spawn: startSpawn(start),
    station: { floorId: start.floorId, position: start.position },
    spots,
    pickups: pickupSpots(scenario),
    readables,
    collectibles: collectibleSpots(scenario),
    goalRooms: goalRooms(scenario),
    objectModel: (id) => objectModel(scenario, assets, id),
    walkers,
    greeters: greeterIds(scenario),
    peers: peerVoices(scenario, seed),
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
