import { stationWords, type StartingPoint, type StationWords } from "../workweek";
import { Rng, type Vec2, type WeekdayKey } from "../core";
import type {
  CollectibleVisual,
  NpcVisual,
  FurnishingVisual,
  PictureVisual,
  SceneDecor,
  Usable,
} from "../render";
import { chooseSpawn, type FloorModel, type FloorModelCache, type SpawnPoint } from "../world";
import {
  formatWorldProblem,
  startSpawn,
  Walkers,
  type NpcPose,
  type PlacedFurnishing,
  type World,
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

/** How close (m) the player must stand to an NPC to talk. */
export const SPOT_USE_M = 1.8;

/** Something the player can walk up to and use (an NPC), in game meters; live for walkers. */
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

/** What a Work Week world adds to a play session (SCR-033). */
export interface SessionScene {
  readonly decor: SceneDecor;
  readonly spawn: SpawnPoint;
  /** The start computer; a Challenge may have none (SCR-1671). */
  readonly station?: ComputerStation | undefined;
  readonly spots: readonly Spot[];
  /** Pickups a fetch task names (a shelf, a parcel): walk up and use to take the item (SCR-190). */
  readonly pickups: readonly Spot[];
  /** Pictures with a popup: walk up and use to read one (SCR-550). */
  readonly readables: readonly Spot[];
  /** Things to find (SCR-1070): their pictures in the office and the spots to pick them up. */
  readonly collectibles: readonly (CollectibleVisual & Spot)[];
  /** Rooms a task or meeting can end in: each carries a flag while it is the player's goal. */
  readonly goalRooms: readonly Usable[];
  /** Every NPC's live pose and the walkers' movement (SCR-110). */
  readonly walkers: Walkers;
  /** The start computer's placement id. */
  readonly startId?: string | undefined;
  /** What the world calls its starting point (SCR-2000). */
  readonly words?: StationWords;
  /** The model shown in an object's dialog (SCR-1052). */
  readonly objectModel?: (placementId: string) => ArrayBuffer | undefined;
  /** NPCs flagged `greets` (SCR-170). */
  readonly greeters: ReadonlySet<string>;
  /** For NPCs greeting each other (SCR-1111). */
  readonly peers: PeerVoices;
  /** Floor models the world's checks built; the session reuses them (SCR-040). */
  readonly models?: FloorModelCache;
  /** Checks of a floor not checked at load, run on its first visit; returns problem lines. */
  readonly checkFloor?: (floorId: string) => readonly string[];
  /** Map symbols: the start computer and the people (shown once their room is explored). */
  readonly markers: readonly MapMarker[];
}

/**
 * Picks the run's start computer with the run seed: from those in the scenario's start room when
 * it names one (SCR-050), else from every eligible one.
 */
export function pickStart(world: World, seed: number): PlacedFurnishing | undefined {
  const room = world.scenario?.player.startRoom;
  const starts = world.office.starts
    .filter((s) => !room || (s.floorId === room.floorId && s.spaceId === room.spaceId))
    .sort((a, b) => a.id.localeCompare(b.id));
  if (starts.length === 0) return undefined;
  return starts[new Rng(seed).int(0, starts.length - 1)];
}

/** The GLB a furnishing shows: its own, else the built-in prop its model key names. */
function assetKeyOf(def: PlacedFurnishing["def"]): string | undefined {
  if (def.assetPath !== undefined) return def.assetPath;
  return def.modelKey !== undefined && builtinProp(def.modelKey)
    ? builtinAssetKey(def.modelKey, def.tint)
    : undefined;
}

/** The world's GLBs with the built-in props its furnishings name (SCR-1051). */
function withBuiltins(
  world: World,
  assets: ReadonlyMap<string, ArrayBuffer>,
): ReadonlyMap<string, ArrayBuffer> {
  const out = new Map(assets);
  for (const { def } of world.office.furnishings) {
    const key = def.assetPath === undefined ? assetKeyOf(def) : undefined;
    if (key === undefined || out.has(key)) continue;
    const glb = builtinProp(def.modelKey, def.tint);
    if (glb) out.set(key, glb);
  }
  return out;
}

/** The picture model of an object with a task: its own, else its game's built-in prop. */
export function objectModel(
  world: World,
  assets: ReadonlyMap<string, ArrayBuffer>,
  placementId: string,
): ArrayBuffer | undefined {
  const own = world.office.furnishings.find((f) => f.id === placementId);
  const key = own && assetKeyOf(own.def);
  const found = key === undefined ? undefined : withBuiltins(world, assets).get(key);
  const task = world.files.setup.objectTasks?.find((t) => t.placementId === placementId);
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

type PeopleBankPerson = World["files"]["peopleBank"]["people"][number];
type Personality = World["files"]["peopleBank"]["personalities"][number];

/**
 * The renderer's view of one placed NPC: name, title, personality and looks. Where they are
 * reads the live pose, so walkers move without rebuilding the scene (SCR-110).
 */
function npcVisual(
  c: World["office"]["npcs"][number],
  pose: NpcPose,
  people: ReadonlyMap<string, PeopleBankPerson>,
  personalities: ReadonlyMap<string, Personality>,
): NpcVisual {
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

/** Who every NPC is, and the lines they greet each other with (SCR-1111). */
function peerVoices(world: World, seed: number): PeerVoices {
  const byId = new Map(world.files.peopleBank.people.map((p) => [p.id, p]));
  const people = new Map(
    world.office.npcs.flatMap((c) => {
      const person = byId.get(c.placement.personId);
      return person ? [[c.placement.id, person] as const] : [];
    }),
  );
  return { bank: world.peerBank, people, seed };
}

/** NPCs flagged `greets` (SCR-170). */
function greeterIds(world: World): ReadonlySet<string> {
  return new Set(world.office.npcs.filter((c) => c.placement.greets).map((c) => c.placement.id));
}

/**
 * The scene's starting point: where it stands and how far a click on its object reaches, its
 * placement and the world's words for it.
 */
function startingPointOf(
  start: PlacedFurnishing | undefined,
  config: StartingPoint | undefined,
): Pick<SessionScene, "station" | "startId" | "words"> {
  const words = stationWords(config);
  if (!start) return { words };
  const { id, floorId, position, approach, size } = start;
  const station = { floorId, position, approach, reach: Math.hypot(...size) * 0.5 };
  return { words, startId: id, station };
}

/** The map symbol of the start computer. */
function startMarker(start: PlacedFurnishing, words: StationWords): MapMarker {
  return {
    id: start.id,
    floorId: start.floorId,
    roomId: start.spaceId,
    position: start.position,
    kind: "computer",
    label: `Your ${words.name}`,
    ...(words.mark !== undefined ? { glyph: words.mark } : {}),
  };
}

/**
 * One spot per picture with a popup (SCR-550). Its place is worked out when first asked for, from
 * its floor's model, so floors are still built only when they are visited.
 */
function readableSpots(world: World): Spot[] {
  const { files, office } = world;
  const shown = (files.pictures?.pictures ?? []).filter(
    (p) => p.popup !== undefined && world.images.has(p.imageId),
  );
  return shown.map((p) => {
    let at: ReturnType<typeof floorPictures>["placements"][number] | undefined;
    const placed = () =>
      (at ??= floorPictures(office.spec, files, office.models.get(p.floorId)).placements.find(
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

const imageLabel = (files: World["files"], id: string): string =>
  files.imageBank?.images.find((i) => i.id === id)?.label ?? "the picture";

/** One thing to find per collectible whose picture and spot exist; placed when first asked for. */
function collectibleSpots(world: World): (CollectibleVisual & Spot)[] {
  const { files, office } = world;
  return collectiblesOf(files.collectibles).flatMap((c) => {
    const url = world.images.get(c.imageId);
    if (url === undefined) return [];
    let at: readonly [number, number] | undefined;
    const placed = () =>
      (at ??= collectibleSpot(office.spec, office.models.get(c.floorId), c) ?? [0, 0]);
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
function pictureMarkers(world: World, spots: readonly Spot[]): MapMarker[] {
  return spots.map((spot) => {
    const entry = world.files.pictures?.pictures.find((p) => p.id === spot.id);
    return {
      id: spot.id,
      floorId: spot.floorId,
      roomId: spot.roomId,
      get position() {
        return spot.position;
      },
      kind: "item",
      label: entry?.popup?.title ?? imageLabel(world.files, entry?.imageId ?? ""),
      days: spot.days,
    };
  });
}

/** The pictures of a floor as the renderer draws them (SCR-550). */
function floorVisuals(world: World, model: FloorModel): PictureVisual[] {
  const { files, office } = world;
  return floorPictures(office.spec, files, model).placements.flatMap((placement) => {
    const entry = files.pictures?.pictures.find((p) => p.id === placement.id);
    const url = entry && world.images.get(entry.imageId);
    return url === undefined
      ? []
      : [{ ...placement, url, readable: Boolean(entry?.popup), days: entry?.days }];
  });
}

/** The map symbols of places: items, pictures with a popup and meeting rooms. */
function placeMarkers(world: World, readables: readonly Spot[]): MapMarker[] {
  return [...itemMarkers(world), ...pictureMarkers(world, readables), ...meetingRoomMarkers(world)];
}

const objectName = (world: World, id: string): string | undefined =>
  world.files.setup.objectTasks?.find((t) => t.placementId === id)?.name;

/** "Search the parcel shelf", "Use the copier", or "Play with Old Chompy". */
function spotLabel(world: World, f: PlacedFurnishing, searched: boolean): string {
  if (searched) return `Search the ${f.def.label.toLowerCase()}`;
  const name = objectName(world, f.id);
  return name === undefined ? `Use the ${f.def.label.toLowerCase()}` : `Play with ${name}`;
}

/** A map symbol on every item a fetch task can use, shown once its room is explored. */
export function itemMarkers(world: World): MapMarker[] {
  return boundFurnishings(world).map((f) => ({
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    kind: "item",
    label: objectName(world, f.id) ?? f.def.label,
  }));
}

/** The placements the player can use: those a binding names (SCR-190) or with a task. */
function boundFurnishings(world: World): PlacedFurnishing[] {
  const { objectBindings, objectTasks = [] } = world.files.setup;
  const bound = new Set([...objectBindings, ...objectTasks].map((b) => b.placementId));
  return world.office.furnishings.filter((f) => bound.has(f.id));
}

/** One spot per placement an object binding names (SCR-190). */
function pickupSpots(world: World): Spot[] {
  const { setup, taskBank } = world.files;
  const pickups = new Set([
    ...taskBank.tasks.flatMap((t) => (t.activity.type === "fetch" ? [t.activity.pickupKey] : [])),
    ...(setup.keptItems ?? []).map((i) => i.key),
  ]);
  const searched = new Set(
    setup.objectBindings.filter((b) => pickups.has(b.key)).map((b) => b.placementId),
  );
  const trophies = new Set(world.scenario?.challenge?.paths.map((p) => p.trophy));
  const bound = [
    ...boundFurnishings(world),
    ...world.office.furnishings.filter((f) => trophies.has(f.id)),
  ];
  return bound.map((f) => ({
    id: f.id,
    floorId: f.floorId,
    roomId: f.spaceId,
    position: f.position,
    approach: f.approach ?? f.position,
    label: trophies.has(f.id) ? "Trophy" : spotLabel(world, f, searched.has(f.id)),
  }));
}

/** Where a run without a computer starts: the blueprint's start point, facing north. */
function entrySpawn(world: World, seed: number): SpawnPoint {
  const { spec, models } = world.office;
  const spawn = chooseSpawn(spec, (id) => models.get(id), new Rng(seed));
  return { ...spawn, facing: -Math.PI / 2 };
}

/**
 * Builds the session scene: furnishings and NPCs for the renderer, the spawn beside the
 * seeded start computer, the computer station, and one spot per NPC.
 */
export function sessionScene(
  world: World,
  seed: number,
  assets: ReadonlyMap<string, ArrayBuffer>,
): SessionScene | undefined {
  const start = pickStart(world, seed);
  if (!start && !world.scenario?.challenge) return undefined;
  const walkers = new Walkers(world.office.npcs, seed);
  const { files } = world;
  const people = new Map(files.peopleBank.people.map((p) => [p.id, p]));
  const personalities = new Map(files.peopleBank.personalities.map((p) => [p.id, p]));
  const furnishings = world.office.furnishings.map(furnishingVisual);
  const npcs: NpcVisual[] = [];
  const spots: Spot[] = [];
  const markers: MapMarker[] = start ? [startMarker(start, stationWords(files.startingPoint))] : [];
  for (const c of world.office.npcs) {
    const pose = walkers.pose(c.placement.id);
    if (!pose) continue;
    const visual = npcVisual(c, pose, people, personalities);
    const name = visual.name;
    npcs.push(visual);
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
  const readables = readableSpots(world);
  markers.push(...placeMarkers(world, readables));
  return {
    decor: {
      finishes: world.finishes,
      pictures: (model) => floorVisuals(world, model),
      furnishings,
      npcs,
      assets: withBuiltins(world, assets),
      playerLook: world.scenario?.player.person,
    },
    spawn: start ? startSpawn(start) : entrySpawn(world, seed),
    ...startingPointOf(start, files.startingPoint),
    spots,
    pickups: pickupSpots(world),
    readables,
    collectibles: collectibleSpots(world),
    goalRooms: goalRooms(world),
    objectModel: (id) => objectModel(world, assets, id),
    walkers,
    greeters: greeterIds(world),
    peers: peerVoices(world, seed),
    markers,
    models: world.office.models,
    checkFloor: (floorId) => world.office.checkFloor(floorId).map(formatWorldProblem),
  };
}

/** The rooms a delivery or a meeting can end in (SCR-560). */
function goalRooms(world: World): Usable[] {
  const { files } = world;
  const keys = new Set([
    ...files.taskBank.tasks.flatMap((t) =>
      t.activity.type === "fetch" ? [t.activity.recipientKey] : [],
    ),
    ...files.playerSchedule.days.flatMap((d) => d.meetingCandidates.map((c) => c.roomKey)),
  ]);
  const rooms = new Map<string, Usable>();
  for (const r of files.setup.roomBindings) {
    if (!keys.has(r.key)) continue;
    const position = roomCenter(world.office.spec, r.floorId, r.spaceId);
    if (!position) continue;
    const id = roomMarkId(r.floorId, r.spaceId);
    rooms.set(id, { id, floorId: r.floorId, roomId: r.spaceId, position });
  }
  return [...rooms.values()];
}

/** A map symbol on every room that hosts a meeting, shown from the start (SCR-140). */
export function meetingRoomMarkers(world: World): MapMarker[] {
  const keys = new Set(
    world.files.playerSchedule.days.flatMap((d) => d.meetingCandidates.map((c) => c.roomKey)),
  );
  return world.files.setup.roomBindings.flatMap((r) => {
    if (!keys.has(r.key)) return [];
    const position = roomCenter(world.office.spec, r.floorId, r.spaceId);
    if (!position) return [];
    const space = world.plan.floors
      .find((f) => f.id === r.floorId)
      ?.spaces.find((sp) => sp.id === r.spaceId);
    const name = space?.label;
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
