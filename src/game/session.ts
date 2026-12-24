import { nextLeg, type RouteLeg } from "./floor-map";
import { type ObjectAction, type ObjectInfo } from "./object-info";
import {
  CellFlag,
  EventBus,
  Rng,
  eyeHeightM,
  type BuildingSpec,
  type CoreEvents,
  type Mood,
  type Vec2,
  onDay,
} from "../core";
import {
  createRenderer,
  drawMinimapBase,
  drawMinimapPlayer,
  toMinimap,
  minimapTransform,
  type MinimapTransform,
  type QualityPreset,
  type RenderHandle,
  type OverheadMark,
  type Usable,
} from "../render";
import {
  CommandQueue,
  createSimulation,
  clockLabelSeconds,
  dayTime,
  DAY_GAME_MINUTES,
  DAY_START_MINUTE,
  FixedStepLoop,
  routeCrosses,
  type FloorChoice,
  type Simulation,
} from "../sim";
import { placeStation, STATION_CLICK_M, STATION_USE_M, type ComputerStation } from "./computer";
import {
  chooseSpawn,
  roomSpawn,
  FloorModelCache,
  roomAt,
  type ConnectorZone,
  type FloorModel,
  type SpawnPoint,
  withBuildingPois,
  roomLine,
} from "../world";
import type { ChatSpot } from "./chat";
import {
  applyPerks,
  restoreWorld,
  talkReachM,
  treasureMarkers,
  useTeleportCommand,
} from "./perks-in-play";
import { applyKey, directionFor, firstPersonInput, noKeys, type HeldKeys } from "./input";
import {
  FIRST_PERSON_CONFIG,
  FirstPersonView,
  inViewCone,
  planVector,
  type FirstPersonInput,
} from "./first-person";
import type { MapMarker } from "./discovery";
import {
  goalIds,
  goalMarkers,
  mapMarkers,
  mapSources,
  type MapCommand,
  type MapSources,
  type SessionPerks,
} from "./map-info";
import {
  GreetingWatcher,
  inSameRoom,
  PeerGreetings,
  NEUTRAL_COLOR,
  type AccessState,
} from "../workweek";
import {
  connectorStates,
  doorFrames,
  encounterAccess,
  floorStatus,
  knownFloorAccess,
  landingKey,
  type FloorStatus,
} from "./access-map";
import { SPOT_USE_M, type SessionScene, type Spot } from "./workweek-scene";
import { standSpot } from "./stand-spot";
import { Discovery, drawMarkers, drawOffFloorGoals, goalDirections, shownRooms } from "./discovery";
import type { NpcBadge, FirstPersonCamera } from "../render";
import type { RunStats } from "./run-stats";
import { entranceSpot, type RoomEntrance } from "../workweek";

export { SPOT_USE_M };
/** A walker's door opens this far ahead of them, and stays open this far behind (SCR-830). */
const WALKER_DOOR_AHEAD_M = 1.2;
const WALKER_DOOR_BEHIND_M = 0.9;

/** How close (m) a click must land to an NPC to pick them. */
const SPOT_CLICK_M = 0.8;
/** How near a click on an object must be to a pickup's center. */
const PICKUP_CLICK_M = 1.0;

/** What the prompt names, and what a press on it does. */
interface HintTarget {
  readonly label: string;
  readonly run: () => void;
}

/** HUD state published to the Play screen (doc 08 §8). */
export interface HudState {
  readonly floorName: string;
  readonly roomLabel: string | undefined;
  readonly hint: string | undefined;
  readonly choice: FloorChoice | undefined;
  readonly fade: number;
  readonly debug: DebugInfo | undefined;
  /** The 9to5 clock (issue #29). */
  readonly clock:
    | {
        readonly label: string;
        readonly dayName: string;
        readonly progress: number;
        /** 0-based weekday (0 = Monday), counting up past Friday. */
        readonly day: number;
        /** Minutes since midnight, 540 … 1020. */
        readonly minute: number;
        /** The label with seconds ("9:05:09 AM"), for the clock bar. */
        readonly labelSeconds: string;
      }
    | undefined;
}

/** F3 overlay values (doc 07 §9). */
export interface DebugInfo {
  readonly fps: number;
  readonly frameMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly tickMs: number;
  readonly cellFlags: string;
  /** How long preparing the floors took before the first frame, ms. */
  readonly floorLoadMs: number | undefined;
}

/** Start point, station and floor models, computed before the 3D scene (loading screen). */
export interface PreparedSession {
  readonly spawn: SpawnPoint;
  readonly placed: {
    readonly spec: BuildingSpec;
    readonly station: ComputerStation | undefined;
  };
  readonly models: FloorModelCache;
  /** Milliseconds spent preparing (start point and floor models). */
  readonly loadMs?: number;
}

function startSession(
  spec: BuildingSpec,
  options: Pick<SessionOptions, "seed" | "start" | "scene">,
  base: FloorModelCache,
): SpawnPoint {
  if (options.scene) return options.scene.spawn;
  const modelFor = (id: string) => base.get(id);
  const rng = new Rng(options.seed);
  const start = options.start;
  return (
    (start === undefined
      ? undefined
      : roomSpawn(spec, modelFor, rng, start === "random" ? undefined : start)) ??
    chooseSpawn(spec, modelFor, rng)
  );
}

/**
 * Builds the start floor, once: a Work Week world brings the models its checks
 * built; otherwise a computer station is put beside the start point (issue #40, session-only and
 * never saved) and the start floor's model just gains the station, without a second build.
 */
function finishPrepare(
  spec: BuildingSpec,
  spawn: SpawnPoint,
  base: FloorModelCache,
  scene?: SessionScene,
): PreparedSession {
  if (scene) {
    base.get(spawn.floorId);
    return { spawn, placed: { spec, station: scene.station }, models: base };
  }
  const placed = placeStation(spec, spawn, base.get(spawn.floorId));
  const models = new FloorModelCache(placed.spec);
  models.put(withBuildingPois(base.get(spawn.floorId), placed.spec));
  // Other floors the start point search built are the same with the station added elsewhere.
  for (const { id } of placed.spec.floors)
    if (id !== spawn.floorId && base.has(id)) models.put(base.get(id));
  return { spawn, placed, models };
}

/** The computer as a usable thing; none where there is no computer. */
function computerUse(
  station: ComputerStation | undefined,
  models: FloorModelCache,
  scene: SessionScene | undefined,
): Usable[] {
  if (!station) return [];
  // A world already knows the room its computer stands in.
  const room =
    scene?.markers.find((m) => m.id === scene.startId)?.roomId ??
    roomAt(models.get(station.floorId), station.position)?.id ??
    "";
  return [{ ...station, id: scene?.startId ?? "station", roomId: room, mark: "computer" }];
}

/** What can carry an overhead mark: the computer, what fetch tasks search, and goal rooms. */
function usables(
  station: ComputerStation | undefined,
  models: FloorModelCache,
  scene: SessionScene | undefined,
): Usable[] {
  return [
    ...computerUse(station, models, scene),
    ...(scene?.pickups ?? []),
    // A picture's mark stands a little off its wall, not half inside it.
    ...(scene?.readables ?? []).map((r) => ({
      id: r.id,
      floorId: r.floorId,
      roomId: r.roomId,
      get position(): Vec2 {
        const [x, y] = r.position;
        const [ax, ay] = r.approach;
        return [x + (ax - x) * 0.25, y + (ay - y) * 0.25];
      },
    })),
    ...(scene?.goalRooms ?? []),
  ];
}

/** The model cache a session starts from: the world's, else a new one. */
function baseModels(spec: BuildingSpec, scene: SessionScene | undefined): FloorModelCache {
  return scene?.models ?? new FloorModelCache(spec);
}

/** {@link prepareSession} without the loading-screen steps. */
function prepareNow(
  spec: BuildingSpec,
  options: Pick<SessionOptions, "seed" | "start" | "scene">,
): PreparedSession {
  const base = baseModels(spec, options.scene);
  return finishPrepare(spec, startSession(spec, options, base), base, options.scene);
}

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

/**
 * Prepares a session in steps, yielding between them so a loading screen can paint its progress
 * (human feedback 10). Every floor is built here (SCR-770), so the maps, their popups and the
 * stairs and elevators never wait for one. Pass the result to the {@link GameSession} constructor.
 */
export async function prepareSession(
  spec: BuildingSpec,
  options: Pick<SessionOptions, "seed" | "start" | "scene">,
  onProgress: (fraction: number, label: string) => void,
): Promise<PreparedSession> {
  onProgress(0.15, "Finding a start point…");
  await nextFrame();
  const t0 = performance.now();
  const base = baseModels(spec, options.scene);
  const spawn = startSession(spec, options, base);
  onProgress(0.5, "Building the floor…");
  await nextFrame();
  const prepared = finishPrepare(spec, spawn, base, options.scene);
  const floors = spec.floors.filter((f) => !prepared.models.has(f.id));
  for (const [i, f] of floors.entries()) {
    onProgress(0.6 + (0.3 * i) / floors.length, `Loading ${f.name}…`);
    await nextFrame();
    prepared.models.get(f.id);
  }
  onProgress(0.9, "Building the 3D scene…");
  await nextFrame();
  return { ...prepared, loadMs: performance.now() - t0 };
}

/** The player's frontal view cone (SCR-049; the chat cone of round-3 item 17 uses it). */
export interface ViewCone {
  readonly floorId: string;
  readonly origin: Vec2;
  /** Plan angle the player faces. */
  readonly facing: number;
  /** Unit plan vector of `facing`. */
  readonly direction: Vec2;
  readonly halfAngle: number;
  readonly range: number;
  /** Projecting Voice (SCR-1300): the cone is a full circle that walls do not stop. */
  readonly throughWalls?: boolean;
  /** True when a plan point on `floorId` lies in the cone. */
  readonly contains: (p: Vec2) => boolean;
}

/** What the session tells the sound player. */
export type SessionSound =
  | { readonly t: "floor"; readonly floorId: string }
  | { readonly t: "cue"; readonly cue: "door" | "door-locked" | "stairs" | "elevator" };

/** Options of {@link GameSession}. */
export interface SessionOptions {
  readonly canvas: HTMLCanvasElement;
  readonly minimap: HTMLCanvasElement;
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
  /** Camera turn speed multiplier for drags (settings). */
  readonly cameraRotationSpeed?: number;
  /** Show the performance overlay (settings; no hotkey). */
  readonly perfStats?: boolean;
  readonly seed: number;
  /**
   * Where to start: a room (`{ floorId, roomId }`, the blueprint Test button), "random" for a
   * random room (human feedback 5), or undefined for the building's spawn rules.
   */
  readonly start?: { readonly floorId: string; readonly roomId: string } | "random" | undefined;
  /** Real minutes per workday (settings `game.dayLengthMinutes`); undefined = no clock. */
  readonly dayLengthMinutes?: number | undefined;
  /** Game speed (SCR-1110): 1 is normal. Change it in a run with `setSpeed`. */
  readonly speed?: number | undefined;
  readonly onHud: (hud: HudState) => void;
  readonly onNotice: (text: string) => void;
  /** Opens the computer station's screen (issue #40). */
  readonly onComputer?: () => void;
  /** Work Week furnishings, NPCs, start computer and spawn (SCR-033). */
  readonly scene?: SessionScene | undefined;
  /** Locked doors and floors of the run (SCR-201). */
  readonly access?: AccessState | undefined;
  /** The run's perks (SCR-1300). */
  readonly perks?: SessionPerks | undefined;
  /** The player is on a floor for the first time, so its map is now shown (SCR-350). */
  readonly onFloorDiscovered?: (floorName: string) => void;
  /** The player changed floor, or did something that makes a sound (SCR-820). */
  readonly onSound?: (sound: SessionSound) => void;
  /** An NPC who greets says hello to the player (once a day each, SCR-170). */
  readonly onGreet?: (npcId: string) => void;
  /** An NPC says hello to another one on the player's floor (SCR-1111). */
  readonly onPeerGreet?: (npcId: string, text: string, near: boolean) => void;
  /** NPCs in the player's room: seeing one reveals their personality type (SCR-670). */
  readonly onSee?: (npcIds: readonly string[]) => void;
  /** The player uses a spot (talks to an NPC) within reach. */
  readonly onSpot?: (id: string) => void;
  /** The player uses a pickup (a shelf or parcel a fetch task names) within reach (SCR-190). */
  readonly onPickup?: (id: string) => void;
  /** True once a collectible is out of the office (SCR-1070). */
  readonly collected?: (id: string) => boolean;
  /** How much of a floor has been explored (SCR-1075). */
  readonly explored?: (
    floorId: string,
  ) =>
    { readonly seen: number; readonly total: number; readonly left: readonly string[] } | undefined;
  /** The player is now in this room (SCR-190: room recipients of a fetch task). */
  readonly onEnterRoom?: (floorId: string, roomId: string) => void;
  /** The player moved or clicked somewhere themselves: auto play lets go. */
  readonly onManual?: () => void;
  /** A click on the minimap opens the full-floor map (human feedback). */
  readonly onOpenMap?: () => void;
  /** Opens (or, with undefined, closes) the info menu of a clicked object (SCR-020). */
  readonly onObjectMenu?: (menu: ObjectMenu | undefined) => void;
  /**
   * The workday `day` (0-based) reached 17:00 (human feedback 26). With this set, the session holds
   * at 17:00 until {@link GameSession.nextDay} or {@link GameSession.restartAt}; without it the
   * next day starts by itself.
   */
  readonly onDayEnd?: (day: number) => void;
  /** Per-day counters for the scorecard: distance, rooms and floor changes (SCR-039). */
  readonly stats?: RunStats;
  /** The color of the player's arrow and target; neutral grey when unset (SCR-977). */
  readonly playerColor?: () => string;
  /** The player's expression (SCR-1470). */
  readonly playerMood?: () => Mood;
  /** A world with no scenario is only a building: nothing in it is unknown (SCR-1685). */
  readonly everythingKnown?: boolean;
}

/** An open object info menu and the screen point (client pixels) it was opened at. */
export interface ObjectMenu {
  readonly info: ObjectInfo;
  readonly x: number;
  readonly y: number;
}

/** Where the player is, for the full-floor map (issue #23). */
export interface MapView {
  readonly floorId: string;
  readonly pos: Vec2;
  readonly facing: number;
  readonly viewDir: Vec2;
}

/** A walk to a room on another floor, one stairs or elevator leg at a time (SCR-022). */
/** Something the player can walk up to: where it is, and where to stand for it if that is known. */
export interface Thing {
  readonly floorId: string;
  readonly roomId?: string;
  readonly position: Vec2;
  readonly approach: Vec2;
}

interface Route {
  readonly floorId: string;
  readonly target: Vec2;
  readonly thing: Thing | undefined;
  readonly leg: RouteLeg;
  readonly legFrom: string;
  readonly tick: number;
  chosen: boolean;
}

const HUD_INTERVAL_MS = 100;
/** End of day: fade out, stay dark, fade in (issue #29). */
const NIGHT_FADE_MS = 1000;
const NIGHT_DARK_MS = 1000;
const NIGHT_TOTAL_MS = 2 * NIGHT_FADE_MS + NIGHT_DARK_MS;
/** A jump longer than this within one frame is a teleport, not walking (meters). */
const MAX_STEP_M = 2;

/** Screen darkness during the end-of-day transition, `t` ms after 17:00. */
export function nightOpacity(t: number): number {
  if (t < NIGHT_FADE_MS) return t / NIGHT_FADE_MS;
  if (t < NIGHT_FADE_MS + NIGHT_DARK_MS) return 1;
  return Math.max(0, 1 - (t - NIGHT_FADE_MS - NIGHT_DARK_MS) / NIGHT_FADE_MS);
}

/** Radius of the ring shown around the stairs icon in reach, and of the icon itself (m). */
const CONNECTOR_RING_M = 1.1;
const CONNECTOR_ICON_M = 0.85;

/**
 * Play mode: composes sim, renderer, input, minimap and HUD for one building (doc 08 §8).
 * Pauses while hidden or while a menu is open, and resumes without a time jump.
 */
export class GameSession {
  readonly events = new EventBus<CoreEvents>();
  readonly sim: Simulation;
  private readonly models: FloorModelCache;
  private readonly station: ComputerStation | undefined;
  private readonly queue = new CommandQueue();
  private readonly loop: FixedStepLoop;
  private readonly renderer: RenderHandle;
  private readonly keys: HeldKeys = noKeys();
  private lastDir: Vec2 = [0, 0];
  /** First-person view, when on (SCR-049). */
  private fp: FirstPersonView | undefined;
  /** Touch joystick deflection (x right, y up), first person only. */
  private joystick: Vec2 = [0, 0];
  /** Screen y of the last right-button drag event (first person looks up and down too). */
  private rotateFromY: number | undefined;
  private loadedFloor = "";
  private minimapT: MinimapTransform | undefined;
  private frameHandle = 0;
  private paused = false;
  private debug = false;
  private lastHud = 0;
  private fpsFrames = 0;
  private fpsSince = 0;
  private fps = 0;
  private tickMs = 0;
  private holding = false;
  private lastHoldMs = 0;
  private cursorPlan: Vec2 | undefined;
  /** Screen x of the last right-button drag event, while rotating the camera (SCR-019). */
  private rotateFromX: number | undefined;
  private readonly cleanups: (() => void)[] = [];
  private route: Route | undefined;
  /** What the walk under way ends turned to, and the tick the walk started on. */
  private toFace: { readonly thing: Thing; readonly tick: number } | undefined;
  /** A floor choice was answered; let the sim step until it clears the choice. */
  private choiceAnswered = false;

  constructor(
    readonly spec: BuildingSpec,
    private readonly options: SessionOptions,
    prepared: PreparedSession = prepareNow(spec, options),
  ) {
    const { spawn, placed } = prepared;
    this.spawn = spawn;
    this.rotationSpeed = options.cameraRotationSpeed ?? 1;
    this.debug = options.perfStats ?? false;
    this.station = placed.station;
    this.models = prepared.models;
    this.floorLoadMs = prepared.loadMs;
    this.speed = options.speed ?? 1;
    // The start floor was checked with the world.
    this.checkedFloors.add(spawn.floorId);
    this.sim = createSimulation(placed.spec, this.models, {
      seed: options.seed,
      spawn,
      events: this.events,
      access: options.access,
    });
    const office = { sim: this.sim, spec, discovery: this.discovery, access: options.access };
    applyPerks(office, options.perks);
    this.loop = new FixedStepLoop(this.sim, this.queue);
    this.renderer = createRenderer(options.canvas, {
      quality: options.quality,
      lowWalls: options.lowWalls,
    });
    if (options.scene) this.renderer.setDecor(options.scene.decor);
    this.renderer.setUsables(usables(this.station, this.models, options.scene));
    this.renderer.setCollectibles(options.scene?.collectibles ?? []);
    this.syncCollected();
    this.eyeHeightM = eyeHeightM(options.scene?.decor.playerLook);
    // The start floor's map is known from the beginning, and all of a building with no run.
    this.discovery.visitFloor(spawn.floorId);
    if (options.everythingKnown === true)
      this.discovery.knowAll(spec.floors.map((f) => this.models.get(f.id)));
    this.syncFloor();
    this.bindInput();
    this.cleanups.push(
      this.events.on("FloorChanged", ({ via }) => {
        const link = this.sim.model.connectors.find((c) => c.connectorId === via);
        this.cue(link?.kind === "elevator" ? "elevator" : "stairs");
      }),
      this.events.on("AccessRefused", () => {
        this.cue("door-locked");
      }),
    );
    const stats = options.stats;
    if (stats) {
      this.cleanups.push(
        this.events.on("FloorChanged", () => {
          stats.changedFloor();
        }),
      );
      this.countRoom();
    }
  }

  /** Last player position counted for distance walked, with its floor. */
  private walkedFrom: { floorId: string; pos: Vec2 } | undefined;
  private countedRoom = "";

  /** Adds the distance walked since the last frame and the room entered (scorecard). */
  private countWalk(): void {
    const stats = this.options.stats;
    if (!stats) return;
    const t = this.sim.playerTransform();
    const from = this.walkedFrom;
    // A floor change or a respawn moves the player without walking.
    if (from?.floorId === t.floorId) {
      const d = Math.hypot(t.pos[0] - from.pos[0], t.pos[1] - from.pos[1]);
      if (d < MAX_STEP_M) stats.walk(d);
    }
    this.walkedFrom = { floorId: t.floorId, pos: [t.pos[0], t.pos[1]] };
    this.countRoom();
  }

  private countRoom(): void {
    const room = this.sim.currentRoom()?.id;
    if (room === undefined) return;
    const key = `${this.sim.model.floorId}/${room}`;
    if (key === this.countedRoom) return;
    this.countedRoom = key;
    this.options.stats?.enteredRoom(key);
  }

  /** Starts the frame loop. */
  start(): void {
    const frame = (now: number): void => {
      this.frameHandle = requestAnimationFrame(frame);
      this.frame(now);
    };
    this.frameHandle = requestAnimationFrame(frame);
    this.exposeE2E();
  }

  /**
   * Under browser automation only (`navigator.webdriver`): lets the smoke test find an NPC on
   * screen, so it can click them like a player would.
   */
  private exposeE2E(): void {
    if (!navigator.webdriver) return;
    const canvas = this.options.canvas;
    (globalThis as Record<string, unknown>).__nineToFiveE2E = {
      /** How many windows the floor on screen draws (SCR-180). */
      windowCount: (): number => this.renderer.windowCount(),
      /** NPCs whose overhead label is shown (SCR-630). */
      labelledNpcs: (): string[] => this.renderer.labelledNpcs(),
      /** How many pictures the floor on screen draws (SCR-550). */
      pictureCount: (): number => this.renderer.pictureCount(),
      /** Client pixel of an NPC's chest, or undefined when they are off screen. */
      spotScreen: (id: string): Vec2 | undefined => {
        const spot = this.options.scene?.spots.find((s) => s.id === id);
        const px = spot && this.renderer.screenOf(spot.position, 1.1);
        if (!px) return undefined;
        const r = canvas.getBoundingClientRect();
        return [r.left + px[0], r.top + px[1]];
      },
      /** An item or object with a game: where to stand and its client pixel (SCR-1052). */
      pickup: (id: string) => {
        const spot = this.options.scene?.pickups.find((p) => p.id === id);
        const px = spot && this.renderer.screenOf(spot.position, 0.8);
        if (!spot) return undefined;
        const r = canvas.getBoundingClientRect();
        const screen: Vec2 | undefined = px ? [r.left + px[0], r.top + px[1]] : undefined;
        return { approach: spot.approach, label: spot.label, screen };
      },
      /** Client pixel of the start computer, or undefined when it is off screen. */
      stationScreen: (): Vec2 | undefined => {
        const station = this.options.scene?.station;
        const px = station && this.renderer.screenOf(station.position, 0.8);
        if (!px) return undefined;
        const r = canvas.getBoundingClientRect();
        return [r.left + px[0], r.top + px[1]];
      },
      /** Client pixel of a point on the floor, for walking there by clicking. */
      floorScreen: (p: Vec2): Vec2 | undefined => {
        const px = this.renderer.screenOf(p, 0);
        if (!px) return undefined;
        const r = canvas.getBoundingClientRect();
        return [r.left + px[0], r.top + px[1]];
      },
      /** What a click at a client pixel hits (surface and the object it names). */
      pick: (x: number, y: number) => {
        const r = canvas.getBoundingClientRect();
        const hit = this.renderer.pick(x - r.left, y - r.top);
        return { surface: hit.surface, objectPoint: hit.objectPoint };
      },
      /** Walks there as a click on the floor would (routing through doors). */
      walkTo: (p: Vec2): void => {
        this.moveTo(p, false);
      },
      spots: () =>
        (this.options.scene?.spots ?? []).map((x) => ({
          id: x.id,
          floorId: x.floorId,
          roomId: x.roomId,
          position: x.position,
          approach: x.approach,
          label: x.label,
        })),
      /** An NPC's live pose: room, position, facing, walking (SCR-110). */
      npc: (id: string) => {
        const p = this.options.scene?.walkers.pose(id);
        return p && { ...p, paused: this.options.scene?.walkers.isPaused(id) ?? false };
      },
      /** Game clock as walkers see it. */
      clock: () => this.clock(),
      playerPos: () => this.sim.playerTransform().pos,
      /** Stairs and elevators of the floor on screen, for clicking them on the map (SCR-230). */
      links: () => this.sim.model.connectors.map((c) => ({ kind: c.kind, position: c.position })),
      /** First-person state and where the player faces (SCR-049). */
      firstPerson: () => this.fp !== undefined,
      facing: () => this.playerFacing(),
      viewDirection: () => this.renderer.viewDirection(),
      floorId: () => this.sim.model.floorId,
    };
  }

  /** Pauses or resumes the simulation (pause menu, doc 08 §2). */
  /** How fast the office runs from now on (SCR-1110). */
  setSpeed(speed: number): void {
    this.speed = speed;
  }

  private speed = 1;

  setPaused(on: boolean): void {
    this.paused = on;
    if (!on) this.loop.resume();
  }

  /** Answers a floor choice (stairs Up/Down or elevator picker). */
  chooseFloor(floorId: string | undefined): void {
    const choice = this.sim.choice;
    if (!choice) return;
    if (!floorId || floorId !== this.route?.leg.floorId) this.route = undefined;
    this.choiceAnswered = true;
    this.queue.push(
      floorId
        ? { t: "ChooseFloor", tick: this.sim.tick, connectorId: choice.connectorId, floorId }
        : { t: "CancelChoice", tick: this.sim.tick },
    );
    this.loop.resume();
  }

  /** Applies display settings while playing. */
  applyGraphics(g: {
    readonly quality: QualityPreset;
    readonly lowWalls: boolean;
    readonly cameraRotationSpeed: number;
    readonly perfStats: boolean;
  }): void {
    this.renderer.setQuality(g.quality);
    this.renderer.setLowWalls(g.lowWalls);
    this.rotationSpeed = g.cameraRotationSpeed;
    this.debug = g.perfStats;
  }

  private rotationSpeed = 1;

  /** Stops the loop and frees GPU resources. */
  dispose(): void {
    cancelAnimationFrame(this.frameHandle);
    delete (globalThis as Record<string, unknown>).__nineToFiveE2E;
    for (const c of this.cleanups) c();
    this.renderer.dispose();
  }

  /** Resizes the canvas drawing buffer. */
  resize(width: number, height: number): void {
    this.renderer.resize(width, height, window.devicePixelRatio || 1);
  }

  /** Rooms explored so far; lives as long as the run, so it carries over between days. */
  readonly discovery = new Discovery();

  /** The doors Hold the Door has open for good, for a day save. */
  keptDoors(): readonly string[] {
    return this.sim.doors.kept();
  }

  /** Puts the explored rooms, locks and doors back to a save, before {@link restartAt}. */
  restoreWorld(save: Parameters<typeof restoreWorld>[1]): void {
    const { access, perks } = this.options;
    const office = { sim: this.sim, spec: this.spec, discovery: this.discovery, access };
    restoreWorld(office, save, this.spawn.floorId, perks);
    // Look again, also when the player stands where they stood: the save forgot those rooms.
    this.doorKey = "";
    this.lockKey = "";
    this.lastRoom = undefined;
    this.countedRoom = "";
  }

  /** Map symbols of explored rooms on `floorId`, and of the locks the player knows there. */
  discoveredMarkers(floorId: string): readonly MapMarker[] {
    const markers = this.options.scene?.markers ?? [];
    const model = this.models.get(floorId);
    const goals = this.taskGoals();
    return mapMarkers(this.discovery, this.options.access, markers, model, this.day, goals);
  }

  /** The ids marked "?" overhead, as last sent by {@link setMarks}. */
  private goals: readonly string[] = [];

  /** Where the goals of active tasks and meetings are now, on every floor (SCR-1040). */
  taskGoals(): readonly MapMarker[] {
    const scene = this.options.scene;
    return scene ? goalMarkers(this.goals, scene.markers, scene.goalRooms) : [];
  }

  /** What the map's info popups read about `floorId` (SCR-230). */
  mapSources(floorId: string): MapSources {
    const scene = this.options.scene;
    return mapSources({
      spec: this.spec,
      model: (id) => this.models.get(id),
      floorId,
      playerFloorId: this.sim.model.floorId,
      discovery: this.discovery,
      access: this.options.access,
      markers: [
        ...(scene?.markers ?? []),
        ...treasureMarkers(this.options.perks, this.lyingCollectibles()),
      ],
      perks: this.options.perks,
      day: this.day,
      goals: this.taskGoals(),
      person: (id) => scene?.decor.npcs.find((c) => c.id === id),
    });
  }

  /** The run's perks. */
  get perks(): SessionPerks | undefined {
    return this.options.perks;
  }

  /** Walks to an NPC wherever they are, and talks on arrival (People Greeter). */
  walkToNpc(id: string): void {
    const spot = this.options.scene?.spots.find((s) => s.id === id);
    if (!spot) return;
    this.options.onManual?.();
    if (spot.floorId === this.sim.model.floorId) this.clickSpot(spot);
    else this.walkUpTo(spot);
  }

  /** Runs a map popup's command: walks there, by the named stairs or elevator if it is here. */
  runMapCommand(c: MapCommand): void {
    this.options.onManual?.();
    if (c.teleport) {
      const spot = useTeleportCommand(
        { ...c, teleport: c.teleport },
        {
          perks: this.options.perks,
          models: this.models,
          radius: this.sim.config.playerRadius,
          start: this.spawn,
          facing: this.playerFacing(),
        },
      );
      if (spot) this.teleportTo(spot);
      return;
    }
    const here = this.sim.model.floorId;
    const zone = this.sim.model.connectors.find((z) => z.connectorId === c.via);
    if (zone && c.floorId !== here && !this.floorAccess(c.floorId)?.locked) {
      const leg = { connectorId: zone.connectorId, position: zone.position, floorId: c.floorId };
      this.followLeg(c.floorId, c.target, leg);
      return;
    }
    const thing = this.thingAt(c.floorId, c.target);
    if (thing) {
      this.walkUpTo(thing);
      return;
    }
    const target =
      c.floorId !== here || this.sim.nav.canStand(c.target)
        ? c.target
        : (this.sim.nav.nearestStandable(c.target, SPOT_USE_M) ?? c.target);
    this.goTo(c.floorId, target);
  }

  /** Whether a floor is locked, once the player knows (SCR-204); undefined for other floors. */
  floorAccess(floorId: string): ReturnType<typeof knownFloorAccess> {
    return knownFloorAccess(this.discovery, this.options.access, floorId);
  }

  /** Unlocked, unknown or locked, as far as the player knows (SCR-351). */
  floorStatus(floorId: string): FloorStatus {
    return floorStatus(this.discovery, this.options.access, floorId);
  }

  /** True once the player has been on the floor: its map can be shown (SCR-350). */
  floorDiscovered(floorId: string): boolean {
    return floorId === this.sim.model.floorId || this.discovery.visitedFloor(floorId);
  }

  private doorKey = "";
  private floorLoads = 0;
  /** The floor and its open doors at the last look, to hear a door open. */
  private heardDoors: { floorId: string; open: ReadonlySet<string> } | undefined;

  private cue(cue: Extract<SessionSound, { t: "cue" }>["cue"]): void {
    this.options.onSound?.({ t: "cue", cue });
  }

  /** A door that opened for the player since the last look makes a sound; a walker's does not. */
  private hearDoors(floorId: string, open: ReadonlySet<string>): void {
    const before = this.heardDoors;
    this.heardDoors = { floorId, open };
    if (before?.floorId !== floorId) return;
    const opened = [...open].some(
      (id) => !before.open.has(id) && !this.sim.doors.isHeld(floorId, id),
    );
    if (opened) this.cue("door");
  }

  /**
   * Moves the walking NPCs on with the game clock (SCR-110). Without a clock (no day length)
   * nobody sets off.
   */
  private stepWalkers(dt: number): void {
    const walkers = this.options.scene?.walkers;
    const len = this.options.dayLengthMinutes;
    if (!walkers || len === undefined || dt <= 0 || this.dayOver) return;
    const t = dayTime(this.sim.gameSeconds - this.dayStartSeconds, len, this.day);
    const player = this.sim.playerTransform();
    walkers.update(dt, this.day, t.minuteOfDay + t.second / 60, this.models, {
      floorId: player.floorId,
      position: player.pos,
    });
  }

  private checkSightings(): void {
    const walkers = this.options.scene?.walkers;
    if (!walkers || !this.options.onSee || this.dayOver) return;
    const t = this.sim.playerTransform();
    const player = { floorId: t.floorId, roomId: this.sim.currentRoom()?.id, position: t.pos };
    const ids = inSameRoom(player, walkers.poses().values());
    if (ids.length > 0) this.options.onSee(ids);
  }

  private greetings: GreetingWatcher | undefined;

  /** NPCs who greet say hello when the player enters their cone or comes close (SCR-170). */
  private checkGreetings(): void {
    const scene = this.options.scene;
    const onGreet = this.options.onGreet;
    if (!scene || !onGreet || scene.greeters.size === 0 || this.dayOver) return;
    this.greetings ??= new GreetingWatcher(scene.greeters);
    const t = this.sim.playerTransform();
    const player = { floorId: t.floorId, roomId: this.sim.currentRoom()?.id, position: t.pos };
    for (const id of this.greetings.update(this.day, player, scene.walkers.poses().values())) {
      this.peers?.hold(id, this.sim.gameSeconds);
      onGreet(id);
    }
  }

  private peers: PeerGreetings | undefined;

  /** NPCs who come to see each other say hello, in bubbles only (SCR-1111). */
  private checkPeerGreetings(): void {
    const scene = this.options.scene;
    const onPeerGreet = this.options.onPeerGreet;
    if (!scene || !onPeerGreet || this.dayOver) return;
    this.peers ??= new PeerGreetings(scene.peers);
    const floorId = this.sim.model.floorId;
    const here = [...scene.walkers.poses().values()].filter((p) => p.floorId === floorId);
    const room = this.sim.currentRoom()?.id;
    for (const g of this.peers.update(this.day, this.sim.gameSeconds, here)) {
      // Heard only in the player's own room (SCR-1211).
      const near = here.find((p) => p.id === g.from)?.roomId === room;
      onPeerGreet(g.from, g.text, near);
    }
  }

  /**
   * Doors a walker is passing through on the current floor: drawn open, but they reveal nothing
   * (only the player's own doors explore rooms, SCR-110).
   */
  private walkerDoors(): string[] {
    const walkers = this.options.scene?.walkers;
    if (!walkers) return [];
    const model = this.sim.model;
    const out: string[] = [];
    const near = [...walkers.poses().values()].filter(
      (p) => p.walker && p.moving && p.floorId === model.floorId,
    );
    if (near.length === 0) return out;
    for (const d of model.geometry.doors) {
      const through = near.some((p) => {
        const behind: Vec2 = [
          p.position[0] - Math.cos(p.facing) * WALKER_DOOR_BEHIND_M,
          p.position[1] - Math.sin(p.facing) * WALKER_DOOR_BEHIND_M,
        ];
        return (
          routeCrosses(d, p.position, walkers.route(p.id), WALKER_DOOR_AHEAD_M) ||
          routeCrosses(d, p.position, [behind], WALKER_DOOR_BEHIND_M)
        );
      });
      if (through) out.push(d.door.id);
    }
    return out;
  }

  /**
   * Sends open doors and hidden rooms to the renderer when they change (SCR-031). A closed room's
   * contents stay hidden unless the player is in it or one of its doors is open.
   */
  private syncDoors(): void {
    const model = this.sim.model;
    const room = this.sim.currentRoom()?.id;
    const walking = this.walkerDoors();
    const key = `${model.floorId}#${this.sim.doors.revision}#${room ?? ""}#${this.floorLoads}#${walking.join(",")}`;
    if (key === this.doorKey) return;
    this.doorKey = key;
    const open = this.sim.doors.openOn(model.floorId);
    this.hearDoors(model.floorId, open);
    this.renderer.setOpenDoors(walking.length > 0 ? new Set([...open, ...walking]) : open);
    const shown = shownRooms(model, open, room);
    // A door left open far away shows its room, but only coming near it explores it (SCR-204).
    this.discovery.discover(
      model.floorId,
      shownRooms(model, this.sim.doors.metOn(model.floorId), room),
    );
    this.renderer.setHiddenRooms(
      new Set(
        model.geometry.slabs.filter((s) => s.enclosed && !shown.has(s.roomId)).map((s) => s.roomId),
      ),
    );
  }

  /** Shows the locks and the stairs the player knows about on their doors and icons. */
  private syncLocks(): void {
    const { access } = this.options;
    const model = this.sim.model;
    const key = `${String(this.floorLoads)}#${String(this.discovery.revision)}#${String(access?.revision ?? 0)}`;
    if (key === this.lockKey) return;
    this.lockKey = key;
    this.renderer.setDoorFrames(doorFrames(this.discovery, access, model));
    this.renderer.setConnectorStates(connectorStates(this.discovery, access, this.spec, model));
  }

  private lockKey = "";

  /** Where a walk under way ends and the path still ahead, for the target ring and dotted line. */
  private walkAhead(): { marker: Vec2 | undefined; route: readonly Vec2[] } {
    const path = this.sim.entities.path.get(this.sim.player);
    if (!path) return { marker: undefined, route: [] };
    const ahead = path.waypoints.slice(path.index);
    return {
      marker: ahead[ahead.length - 1],
      route: [this.sim.playerTransform().pos, ...ahead],
    };
  }

  /** The player's arrow and face, as the run has them now. */
  private paintPlayer(): void {
    this.renderer.setPlayerColor(this.options.playerColor?.() ?? NEUTRAL_COLOR);
    this.renderer.setPlayerMood(this.options.playerMood?.() ?? "neutral");
  }

  private frame(now: number): void {
    if (!this.sim.choice) this.choiceAnswered = false;
    this.followRoute();
    const night = this.updateNight(now);
    const blocked = this.isBlocked(night);
    if (blocked) {
      this.loop.resume();
    } else {
      this.continueHold(now);
      const t0 = performance.now();
      const { steps, alpha } = this.loop.frame(now, this.speed);
      this.alpha = alpha;
      if (steps > 0) this.tickMs = (performance.now() - t0) / steps;
      this.stepWalkers(steps / this.sim.config.tickHz);
      this.checkGreetings();
      this.checkPeerGreetings();
      this.checkSightings();
      this.checkRoom();
    }
    this.syncFloor();
    this.syncDoors();
    if (this.options.access) encounterAccess(this.discovery, this.options.access, this.sim);
    this.countWalk();
    for (const n of this.sim.notices.splice(0)) this.options.onNotice(n);
    const snaps = this.sim.snapshots();
    const near = this.sim.transition.phase === "idle" ? this.sim.nearbyConnector() : undefined;
    if (near) this.discovery.encounter([landingKey(this.sim.model.floorId, near.connectorId)]);
    this.syncLocks();
    this.paintPlayer();
    // What is animated on screen keeps pace with the office.
    const dt = this.frameDt(now) * this.speed;
    this.updateFirstPerson(blocked ? 0 : dt);
    if (this.chatAim) {
      const c = this.viewCone();
      this.renderer.setChatCone({
        origin: c.origin,
        facing: c.facing,
        halfAngle: c.halfAngle,
        range: c.range,
      });
    }
    this.renderer.update({
      entities: snaps.current.map((c) => {
        const p = snaps.previous.find((x) => x.id === c.id) ?? c;
        return { id: c.id, previous: p, current: c, pose: c.anim };
      }),
      alpha: blocked ? 1 : this.alpha,
      dt,
      followId: this.sim.player,
      highlight: near?.spot,
      ...this.walkAhead(),
    });
    if (!blocked) this.settleFacing();
    // WASD stays camera-relative while the camera turns (SCR-019).
    if (!blocked) this.pushMoveDir();
    this.drawMinimap();
    this.countFps(now);
    this.maybeHud(now, near, night);
  }

  /** True when `p` (plan meters, current floor) is within `radius` of the computer station. */
  private nearStation(p: Vec2, radius: number): boolean {
    const s = this.station;
    return (
      s?.floorId === this.sim.model.floorId &&
      Math.hypot(p[0] - s.position[0], p[1] - s.position[1]) <= radius
    );
  }

  /** The nearest pickup within `radius` of `p` on the current floor. */
  private pickupNear(p: Vec2, radius: number): Spot | undefined {
    let best: { spot: Spot; d: number } | undefined;
    const { pickups = [], readables = [] } = this.options.scene ?? {};
    const hidden = this.lyingCollectibles();
    for (const spot of [...pickups, ...readables, ...hidden]) {
      if (spot.floorId !== this.sim.model.floorId || !onDay(spot.days, this.day)) continue;
      // A picture is looked at from its own room, not through the wall behind it.
      const ownRoom = readables.includes(spot) || hidden.some((h) => h === spot);
      if (ownRoom && roomAt(this.sim.model, p)?.id !== spot.roomId) continue;
      const d = Math.hypot(p[0] - spot.position[0], p[1] - spot.position[1]);
      if (d <= radius && (!best || d < best.d)) best = { spot, d };
    }
    return best?.spot;
  }

  /** The collectibles still lying where they were put. */
  private lyingCollectibles(): readonly Spot[] {
    const collected = this.options.collected;
    return (this.options.scene?.collectibles ?? []).filter((c) => !collected?.(c.id));
  }

  /** How much of a floor has been explored, for the map. */
  exploredOn(floorId: string): ReturnType<NonNullable<SessionOptions["explored"]>> {
    return this.options.explored?.(floorId);
  }

  /** Takes picked up collectibles out of the office (and puts them back after a restore). */
  syncCollected(): void {
    const all = this.options.scene?.collectibles ?? [];
    const collected = this.options.collected;
    this.renderer.setCollected(new Set(all.filter((c) => collected?.(c.id)).map((c) => c.id)));
  }

  private lastRoom: string | undefined;

  /** Tells the run when the player steps into another room (SCR-190). */
  private checkRoom(): void {
    const onEnter = this.options.onEnterRoom;
    if (!onEnter) return;
    const room = this.sim.currentRoom()?.id;
    const key = room === undefined ? undefined : `${this.sim.model.floorId}/${room}`;
    if (key === this.lastRoom) return;
    this.lastRoom = key;
    if (room !== undefined) onEnter(this.sim.model.floorId, room);
  }

  /** Whether a click on an NPC talks from where the player stands. */
  private withinTalk(spot: Spot): boolean {
    const p = this.sim.playerTransform().pos;
    const reach = talkReachM(this.options.perks, SPOT_USE_M);
    if (reach === SPOT_USE_M) return this.spotNear(p, reach) === spot;
    const d = Math.hypot(p[0] - spot.position[0], p[1] - spot.position[1]);
    return spot.floorId === this.sim.model.floorId && d <= reach;
  }

  /** The nearest spot (NPC) within `radius` of `p` on the current floor. */
  private spotNear(p: Vec2, radius: number): Spot | undefined {
    let best: { spot: Spot; d: number } | undefined;
    for (const spot of this.options.scene?.spots ?? []) {
      if (spot.floorId !== this.sim.model.floorId) continue;
      const d = Math.hypot(p[0] - spot.position[0], p[1] - spot.position[1]);
      if (d <= radius && (!best || d < best.d)) best = { spot, d };
    }
    return best?.spot;
  }

  /**
   * Eases the camera back to its default angle (the reset camera button). In first person it
   * looks straight ahead of the character, level with the horizon.
   */
  resetCamera(): void {
    if (this.fp) this.fp.reset();
    else this.renderer.resetYaw();
  }

  /** True while the first-person view is on (SCR-049). */
  isFirstPerson(): boolean {
    return this.fp !== undefined;
  }

  /**
   * Switches between the third-person camera and the first-person view at head height
   * (SCR-049). Works while moving: held keys keep moving, now relative to the new view.
   */
  setFirstPerson(on: boolean): void {
    if (on === Boolean(this.fp)) return;
    if (on) {
      this.fp = new FirstPersonView(this.sim.playerTransform().facing);
    } else {
      this.fp = undefined;
      this.joystick = [0, 0];
      this.keys.strafeLeft = false;
      this.keys.strafeRight = false;
    }
    this.rotateFromX = undefined;
    this.rotateFromY = undefined;
    this.renderer.setFirstPerson(this.fpCamera());
    this.pushMoveDir();
  }

  /** Touch joystick deflection in first person: x right (turn), y up (forward), each −1..1. */
  setJoystick(x: number, y: number): void {
    this.joystick = this.fp ? [x, y] : [0, 0];
  }

  /**
   * The direction the player faces (plan angle, 0 = +x, π/2 = +z): the first-person heading,
   * else the body's facing. For the frontal chat cone (round-3 item 17).
   */
  playerFacing(): number {
    return this.fp ? this.fp.heading : this.sim.playerTransform().facing;
  }

  /**
   * The player's frontal view cone on the current floor: position, facing, half angle and range,
   * plus a test for a plan point (round-3 item 17 builds the chat cone on it).
   */
  viewCone(
    halfAngle: number = FIRST_PERSON_CONFIG.coneHalfAngleRad,
    range: number = FIRST_PERSON_CONFIG.coneRangeM,
  ): ViewCone {
    const t = this.sim.playerTransform();
    const facing = this.playerFacing();
    // Projecting Voice: all around, and through walls.
    const around = this.options.perks?.hasPerk("projecting-voice") === true;
    const half = around ? Math.PI : halfAngle;
    return {
      floorId: t.floorId,
      origin: t.pos,
      facing,
      direction: planVector(facing),
      halfAngle: half,
      range,
      throughWalls: around,
      contains: (p: Vec2) =>
        around
          ? Math.hypot(p[0] - t.pos[0], p[1] - t.pos[1]) <= range
          : inViewCone(t.pos, facing, p, half, range),
    };
  }

  /**
   * Holds a walking NPC for a few seconds, facing the player (a chat addressed them, or a
   * talk opened by other means). Does nothing for NPCs who stay put (SCR-110).
   */
  pauseNpc(id: string): void {
    this.options.scene?.walkers.pause(id, this.sim.playerTransform().pos);
  }

  /**
   * An NPC's frontal cone, like {@link viewCone} for the player: where they stand and face now
   * (walkers turn as they walk). For NPC greetings (round-3 item 35).
   */
  npcCone(
    id: string,
    halfAngle: number = FIRST_PERSON_CONFIG.coneHalfAngleRad,
    range: number = FIRST_PERSON_CONFIG.coneRangeM,
  ): ViewCone | undefined {
    const pose = this.options.scene?.walkers.pose(id);
    if (!pose) return undefined;
    const origin = pose.position;
    const facing = pose.facing;
    return {
      floorId: pose.floorId,
      origin,
      facing,
      direction: planVector(facing),
      halfAngle,
      range,
      contains: (p: Vec2) => inViewCone(origin, facing, p, halfAngle, range),
    };
  }

  /** Eye height of the first-person camera: scales with the player's height attribute. */
  private eyeHeightM: number = FIRST_PERSON_CONFIG.eyeHeightM;

  private fpInput(): FirstPersonInput {
    return firstPersonInput(this.keys, this.joystick);
  }

  private fpCamera(): FirstPersonCamera | undefined {
    const fp = this.fp;
    return fp
      ? {
          yaw: fp.viewYaw(),
          pitch: fp.lookPitch,
          eyeHeightM: this.eyeHeightM,
          fovDeg: FIRST_PERSON_CONFIG.fovDeg,
        }
      : undefined;
  }

  private updateFirstPerson(dt: number): void {
    if (!this.fp) return;
    const t = this.sim.playerTransform();
    const moving = this.sim.entities.motion.get(this.sim.player);
    const speed = moving ? Math.hypot(moving.vel[0], moving.vel[1]) : 0;
    this.fp.update(dt, this.fpInput(), { moving: speed > 0.05, facing: t.facing });
    if (speed <= 0.05) this.sim.setPlayerFacing(this.fp.heading);
    this.renderer.setFirstPerson(this.fpCamera());
  }

  /** Locks the camera behind the player, or frees it (the lock camera button). */
  setCameraLock(locked: boolean): void {
    this.renderer.setCameraLock(locked);
  }

  /** What each NPC's label shows, and which items and goal rooms carry a quest mark. */
  setMarks(
    badges: ReadonlyMap<string, NpcBadge | undefined>,
    marks: ReadonlyMap<string, OverheadMark>,
  ): void {
    this.goals = goalIds(badges, marks);
    this.renderer.setNpcBadges(badges);
    this.renderer.setUseMarks(marks);
  }

  /** A chat bubble over the player (`"player"`) or an NPC; undefined clears it. */
  setSpeech(who: string, text: string | undefined): void {
    this.renderer.setSpeech(who, text);
  }

  /** Shows (or hides) the flashing chat triangle in front of the player (round-3 item 17). */
  setChatAim(on: boolean): void {
    this.chatAim = on;
    if (!on) this.renderer.setChatCone(undefined);
  }

  private chatAim = false;

  /** Floor, room and position of the player, for chat. */
  chatSpot(): ChatSpot {
    const t = this.sim.playerTransform();
    return { floorId: t.floorId, roomId: this.sim.currentRoom()?.id, pos: t.pos };
  }

  /**
   * What is usable from where the player stands: the prompt's text, and what a press on it does,
   * the same as a click on the object (SCR-1461).
   */
  private hintTarget(near: ConnectorZone | undefined): HintTarget | undefined {
    const pos = this.sim.playerTransform().pos;
    const computer = this.computer;
    if (computer && this.nearStation(pos, STATION_USE_M)) {
      return {
        label: "Use the computer",
        run: () => {
          this.options.onObjectMenu?.(undefined);
          this.turnTo(computer);
          this.options.onComputer?.();
        },
      };
    }
    const spot = this.spotNear(pos, SPOT_USE_M);
    if (spot) return { label: spot.label, run: () => void this.clickSpot(spot) };
    const pickup = this.pickupNear(pos, SPOT_USE_M);
    if (pickup) return { label: pickup.label, run: () => void this.clickPickup(pickup) };
    if (!near) return undefined;
    return {
      label: near.kind === "elevator" ? "Call the elevator" : `Take ${near.name}`,
      run: () => {
        this.route = undefined;
        this.queue.push({
          t: "MoveTo",
          tick: this.sim.tick,
          target: near.spot,
          interact: near.connectorId,
        });
      },
    };
  }

  /** A press on the prompt that names what is usable here. */
  useNearby(): void {
    const usable = this.hintTarget(this.sim.nearbyConnector());
    if (!usable) return;
    this.options.onManual?.();
    usable.run();
  }

  private isBlocked(night: boolean): boolean {
    const waiting = this.sim.choice !== undefined && !this.choiceAnswered;
    return this.paused || document.hidden || waiting || night;
  }

  /** Floors whose deferred world checks have run (or that never needed them). */
  private readonly checkedFloors = new Set<string>();
  /** Milliseconds preparing the floors took (perf overlay). */
  private readonly floorLoadMs: number | undefined;

  /** Runs the deferred world checks of a floor on its first visit (SCR-040). */
  private checkFloorOnce(floorId: string): void {
    if (this.checkedFloors.has(floorId)) return;
    this.checkedFloors.add(floorId);
    const problems = this.options.scene?.checkFloor?.(floorId) ?? [];
    if (problems.length > 0) this.options.onNotice(`World problems: ${problems.join(" ")}`);
  }

  /** HUD updates every `HUD_INTERVAL_MS`, and every frame while the day turns over. */
  private maybeHud(now: number, near: ConnectorZone | undefined, night: boolean): void {
    if (!night && now - this.lastHud < HUD_INTERVAL_MS) return;
    this.lastHud = now;
    this.options.onHud(this.hud(near));
  }

  private lastFrame: number | undefined;
  /** Where every workday starts: the first spawn, all week (issue #29). */
  private readonly spawn: SpawnPoint;
  private day = 0;
  private dayStartSeconds = 0;
  private nightStart: number | undefined;
  private nightRespawned = false;
  private nightFade = 0;

  private clock(): HudState["clock"] {
    const len = this.options.dayLengthMinutes;
    if (len === undefined) return undefined;
    const t = dayTime(this.sim.gameSeconds - this.dayStartSeconds, len, this.day);
    return {
      label: t.label,
      labelSeconds: clockLabelSeconds(t.minuteOfDay, t.second),
      dayName: t.dayName,
      progress: t.progress,
      day: this.day,
      minute: t.minuteOfDay,
    };
  }

  /** At 17:00 with `onDayEnd`: the session holds until the player moves on (human feedback 26). */
  private dayOver = false;

  /**
   * At 17:00 the screen fades to dark, the player is put back at the day's start point and the next
   * day begins at 9:00 (issue #29). With `onDayEnd`, the session first holds at 17:00 and reports
   * the day; {@link nextDay} then runs the fade. Returns true while either happens (the simulation
   * holds).
   */
  private updateNight(now: number): boolean {
    const len = this.options.dayLengthMinutes;
    if (len === undefined) return false;
    if (this.dayOver) return true;
    if (this.nightStart === undefined) {
      if (!dayTime(this.sim.gameSeconds - this.dayStartSeconds, len).ended) return false;
      if (this.options.onDayEnd) {
        this.dayOver = true;
        this.options.onDayEnd(this.day);
        return true;
      }
      this.startNight(now);
    }
    const t = now - (this.nightStart ?? now);
    if (t >= NIGHT_FADE_MS && !this.nightRespawned) {
      this.nightRespawned = true;
      this.beginDay(this.day + 1);
    }
    this.nightFade = nightOpacity(t);
    if (t < NIGHT_TOTAL_MS) return true;
    this.nightStart = undefined;
    this.nightFade = 0;
    return false;
  }

  /** Ends the day at once: the run is lost (SCR-1450). Holds like 17:00 does. */
  endDayNow(): void {
    if (this.dayOver || !this.options.onDayEnd) return;
    this.nightStart = undefined;
    this.nightFade = 0;
    this.dayOver = true;
    this.options.onDayEnd(this.day);
  }

  private startNight(now: number): void {
    this.nightStart = now;
    this.nightRespawned = false;
  }

  /** Respawns at the start point (doors close) and starts `day` at 9:00. */
  private beginDay(day: number): void {
    this.sim.respawn(this.spawn);
    this.route = undefined;
    this.walkedFrom = undefined;
    this.countedRoom = "";
    this.day = day;
    this.renderer.setDay(day);
    this.dayStartSeconds = this.sim.gameSeconds;
    if (this.options.stats) this.options.stats.day = day;
    this.countRoom();
    this.loop.resume();
  }

  /** Where the player would stand outside a room's entrance (builds that floor if needed). */
  entranceSpot(entrance: RoomEntrance): SpawnPoint | undefined {
    return entranceSpot(this.models.get(entrance.floorId), entrance);
  }

  /**
   * Moves the player straight to `spot`, on any floor (the meeting teleport, SCR-140). Any walk or
   * route stops and doors close, as at a respawn.
   */
  teleportTo(spot: SpawnPoint): void {
    this.sim.respawn(spot);
    this.route = undefined;
    this.toFace = undefined;
    this.walkedFrom = undefined;
    this.countRoom();
  }

  /**
   * Jumps the clock forward to `minute` of today (the end of a meeting, SCR-210). Due mail and
   * deadlines follow when the HUD reports the new time.
   */
  advanceClockTo(minute: number): void {
    const len = this.options.dayLengthMinutes;
    const now = this.clock()?.minute;
    if (len === undefined || now === undefined || minute <= now) return;
    // Half a game second past the minute, so rounding never lands just before it.
    const into = ((minute - DAY_START_MINUTE + 1 / 120) / DAY_GAME_MINUTES) * len * 60;
    this.dayStartSeconds = this.sim.gameSeconds - into;
    this.options.onHud(this.hud(undefined));
  }

  /** The workday being played (0 = Monday). */
  get currentDay(): number {
    return this.day;
  }

  /** After the end-of-day scorecard: fade out, respawn and start the next day (issue #29). */
  nextDay(): void {
    if (!this.dayOver) return;
    this.dayOver = false;
    this.startNight(performance.now());
  }

  /**
   * Starts `day` at 9:00 from the start point right away (a save, or the start of the run;
   * SCR-039), fading in from dark.
   */
  restartAt(day: number): void {
    this.dayOver = false;
    this.beginDay(day);
    // Pretend the night's dark part just ended, so the screen fades in.
    this.nightRespawned = true;
    this.nightStart = performance.now() - NIGHT_FADE_MS - NIGHT_DARK_MS;
    // Dark at once: the HUD's last report would let the morning's briefing show before the fade.
    this.nightFade = 1;
    this.options.onHud(this.hud(undefined));
  }
  private alpha = 0;

  private frameDt(now: number): number {
    const dt = this.lastFrame === undefined ? 0 : Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    return dt;
  }

  private hud(near: ConnectorZone | undefined): HudState {
    const room = this.sim.currentRoom();
    const roomLabel = room ? roomLine(room.label, room.name) || undefined : undefined;
    const stats = this.renderer.stats();
    return {
      floorName: this.sim.model.name,
      roomLabel,
      hint: this.hintTarget(near)?.label,
      choice: this.sim.choice,
      fade: Math.max(this.sim.fade(), this.nightFade),
      clock: this.clock(),
      debug: this.debug
        ? {
            fps: this.fps,
            frameMs: stats.frameMs,
            drawCalls: stats.drawCalls,
            triangles: stats.triangles,
            tickMs: this.tickMs,
            floorLoadMs: this.floorLoadMs,
            cellFlags: this.cursorPlan
              ? describeFlags(this.sim.model.grid.flagsAt(this.cursorPlan))
              : "–",
          }
        : undefined,
    };
  }

  private syncFloor(): void {
    const model = this.sim.model;
    if (model.floorId === this.loadedFloor) return;
    this.loadedFloor = model.floorId;
    this.options.onSound?.({ t: "floor", floorId: model.floorId });
    if (this.discovery.visitFloor(model.floorId)) {
      const name = this.spec.floors.find((f) => f.id === model.floorId)?.name ?? model.floorId;
      this.options.onFloorDiscovered?.(name);
    }
    this.checkFloorOnce(model.floorId);
    this.renderer.loadFloor(model);
    this.floorLoads += 1;
    this.minimapT = minimapTransform(model, this.options.minimap.width);
    const ctx = this.options.minimap.getContext("2d");
    if (ctx) drawMinimapBase(ctx, model, this.minimapT);
    this.baseImage = ctx?.getImageData(
      0,
      0,
      this.options.minimap.width,
      this.options.minimap.height,
    );
  }

  private baseImage: ImageData | undefined;

  private drawMinimap(): void {
    const ctx = this.options.minimap.getContext("2d");
    if (!ctx || !this.minimapT || !this.baseImage) return;
    ctx.putImageData(this.baseImage, 0, 0);
    const t = this.sim.playerTransform();
    const mt = this.minimapT;
    drawMarkers(ctx, this.discoveredMarkers(this.sim.model.floorId), (p) => toMinimap(mt, p), 4);
    drawMinimapPlayer(ctx, this.minimapT, t.pos, t.facing, this.renderer.viewDirection());
    const here = this.sim.model.floorId;
    drawOffFloorGoals(ctx, goalDirections(this.spec.floors, here, this.taskGoals()));
  }

  private countFps(now: number): void {
    this.fpsFrames += 1;
    if (now - this.fpsSince >= 1000) {
      this.fps = (this.fpsFrames * 1000) / (now - this.fpsSince);
      this.fpsFrames = 0;
      this.fpsSince = now;
    }
  }

  private pushMoveDir(): void {
    const dir = this.fp
      ? this.fp.moveDir(this.fpInput())
      : directionFor(this.keys, this.renderer.yaw());
    if (dir[0] === this.lastDir[0] && dir[1] === this.lastDir[1]) return;
    // Turning in first person changes the direction a little every frame; skip tiny changes.
    const turned =
      Math.abs(dir[0] - this.lastDir[0]) + Math.abs(dir[1] - this.lastDir[1]) < 0.01 &&
      (dir[0] !== 0 || dir[1] !== 0);
    if (this.fp && turned) return;
    this.lastDir = dir;
    this.queue.push({ t: "MoveDir", tick: this.sim.tick, dir, hurry: true });
    if (dir[0] !== 0 || dir[1] !== 0) {
      this.options.onManual?.();
      this.route = undefined;
      this.toFace = undefined;
    }
  }

  /** Whether a walk is under way, stairs and elevators included. */
  get walking(): boolean {
    return (
      this.route !== undefined ||
      this.sim.entities.path.has(this.sim.player) ||
      this.sim.transition.phase !== "idle"
    );
  }

  /** A floor's model, for the full-floor map (issue #23). */
  floorModel(floorId: string): FloorModel {
    return this.models.get(floorId);
  }

  /** The player's floor, position, facing and the camera's view direction. */
  mapView(): MapView {
    const t = this.sim.playerTransform();
    return {
      floorId: t.floorId,
      pos: t.pos,
      facing: t.facing,
      viewDir: this.renderer.viewDirection(),
    };
  }

  /**
   * The one way to walk up to something that can be used: ends right in front of it, turned to it
   * (SCR-1641). Steering, or another walk, gives up the turn.
   */
  walkUpTo(thing: Thing): void {
    this.route = undefined;
    if (thing.floorId === this.sim.model.floorId) this.moveTo(this.inFrontOf(thing), false);
    else if (!this.goTo(thing.floorId, thing.approach, false, thing)) return;
    this.toFace = { thing, tick: this.sim.tick };
  }

  /** Stops where the player is and turns to something already in reach. */
  private turnTo(thing: Thing): void {
    this.route = undefined;
    this.toFace = undefined;
    this.sim.stopPlayer();
    this.facePoint(thing.position);
  }

  private inFrontOf(thing: Thing): Vec2 {
    const { nav, model } = this.sim;
    const room = thing.roomId;
    const inRoom = (p: Vec2): boolean =>
      nav.canStand(p) && (room === undefined || roomAt(model, p)?.id === room);
    return (
      standSpot(this.sim.playerTransform().pos, thing, SPOT_USE_M, inRoom) ??
      nav.nearestStandable(thing.approach, SPOT_USE_M) ??
      thing.approach
    );
  }

  /** The turn that ends a walk up to something, once the player has come to a stop. */
  private settleFacing(): void {
    const pending = this.toFace;
    if (!pending || this.sim.tick <= pending.tick + 1 || this.walking || this.moving) return;
    this.toFace = undefined;
    const { floorId, position } = pending.thing;
    const at = this.sim.playerTransform().pos;
    // A walk that was blocked, or an NPC who has gone, leaves the player as they are.
    const near = Math.hypot(position[0] - at[0], position[1] - at[1]) <= SPOT_USE_M + 1;
    if (floorId === this.sim.model.floorId && near) this.facePoint(position);
  }

  /** True until the body has come to rest. */
  get moving(): boolean {
    const vel = this.sim.entities.motion.get(this.sim.player)?.vel;
    return vel !== undefined && Math.hypot(vel[0], vel[1]) > 0.05;
  }

  private get computer(): Thing | undefined {
    if (!this.station) return undefined;
    const { floorId, position } = this.station;
    const approach = this.options.scene?.spawn.position ?? position;
    return { floorId, position, approach };
  }

  /** The usable thing whose map symbol stands at `p` of a floor. */
  private thingAt(floorId: string, p: Vec2): Thing | undefined {
    const { spots = [], pickups = [], readables = [] } = this.options.scene ?? {};
    const all = [
      ...(this.computer ? [this.computer] : []),
      ...spots,
      ...pickups,
      ...readables,
      ...this.lyingCollectibles(),
    ];
    return all.find(
      (t) => t.floorId === floorId && Math.hypot(t.position[0] - p[0], t.position[1] - p[1]) < 0.05,
    );
  }

  /** Turns the player to look at `point`; false when they already do (SCR-1595). */
  facePoint(point: Vec2): boolean {
    const t = this.sim.playerTransform();
    const [dx, dz] = [point[0] - t.pos[0], point[1] - t.pos[1]];
    if (Math.hypot(dx, dz) < 1e-6) return false;
    const angle = Math.atan2(dz, dx);
    const off = Math.atan2(Math.sin(angle - t.facing), Math.cos(angle - t.facing));
    if (Math.abs(off) < 0.05) return false;
    this.sim.setPlayerFacing(angle);
    if (this.fp) this.fp.heading = angle;
    return true;
  }

  /**
   * Walks to `target` on `floorId` (full-floor map, SCR-022). On another floor the player takes
   * stairs or elevators one leg at a time and picks the floor on the way. With `interact`, a
   * target on a connector of the current floor is used. Returns false when no route starts.
   */
  goTo(floorId: string, target: Vec2, interact = false, thing?: Thing): boolean {
    this.route = undefined;
    this.toFace = undefined;
    if (floorId === this.sim.model.floorId) {
      this.moveTo(target, interact);
      return true;
    }
    // Only a lock the player has met refuses from afar; another is found at the stairs (SCR-352).
    const locked = this.floorAccess(floorId);
    if (locked?.locked) {
      this.options.onNotice(locked.text);
      return false;
    }
    return this.startLeg(floorId, target, thing);
  }

  private startLeg(floorId: string, target: Vec2, thing?: Thing): boolean {
    const leg = nextLeg(
      this.spec,
      this.sim.model,
      this.sim.playerTransform().pos,
      floorId,
      (id) => !this.floorAccess(id)?.locked,
    );
    if (!leg) {
      this.route = undefined;
      const name = this.spec.floors.find((f) => f.id === floorId)?.name ?? floorId;
      this.options.onNotice(`No stairs or elevator on this floor lead toward ${name}.`);
      return false;
    }
    this.followLeg(floorId, target, leg, thing);
    return true;
  }

  private followLeg(floorId: string, target: Vec2, leg: RouteLeg, thing?: Thing): void {
    const from = this.sim.model.floorId;
    const tick = this.sim.tick;
    this.route = { floorId, target, thing, leg, legFrom: from, tick, chosen: false };
    this.queue.push({
      t: "MoveTo",
      tick: this.sim.tick,
      target: leg.position,
      interact: leg.connectorId,
    });
  }

  /** The last leg of a route, on the floor it leads to. */
  private arrive(r: Route): void {
    this.route = undefined;
    // Where to stand is worked out here, on the thing's own floor.
    this.moveTo(r.thing ? this.inFrontOf(r.thing) : r.target, false);
    if (r.thing) this.toFace = { thing: r.thing, tick: this.sim.tick };
  }

  /** Answers the route's floor choice, and starts the next leg after each arrival. */
  private followRoute(): void {
    const r = this.route;
    if (!r || this.paused) return;
    const choice = this.sim.choice;
    if (choice) {
      if (r.chosen) return;
      r.chosen = true;
      // The route's floor turns out to be locked: leave the floor picker open, which says so.
      const refusal = choice.options.find((o) => o.floorId === r.leg.floorId)?.locked;
      if (refusal !== undefined) {
        this.route = undefined;
        this.options.onNotice(refusal);
        return;
      }
      if (choice.connectorId === r.leg.connectorId) this.chooseFloor(r.leg.floorId);
      else this.route = undefined;
      return;
    }
    if (this.sim.transition.phase !== "idle") return;
    const floor = this.sim.model.floorId;
    if (floor !== r.legFrom) {
      if (floor === r.floorId) this.arrive(r);
      else this.startLeg(r.floorId, r.target, r.thing);
    } else if (this.sim.tick > r.tick + 1 && !this.sim.entities.path.has(this.sim.player)) {
      // The walk ended on this floor without taking the connector (blocked or cancelled).
      if (!r.chosen) this.route = undefined;
    }
  }

  /** Runs a menu entry: "use" walks to the connector and uses it, "go" walks there. */
  runObjectAction(info: ObjectInfo, action: ObjectAction["id"]): void {
    this.options.onManual?.();
    this.options.onObjectMenu?.(undefined);
    this.route = undefined;
    if (action === "use" && info.connectorId !== undefined) {
      this.queue.push({
        t: "MoveTo",
        tick: this.sim.tick,
        target: info.position,
        interact: info.connectorId,
      });
    } else {
      this.moveTo(info.position, false);
    }
  }

  /**
   * A click walks there (a click on a connector badge also uses it); a click on the computer
   * within reach opens it. Returns true when the computer opened.
   */
  private clickAt(clientX: number, clientY: number): boolean {
    const rect = this.options.canvas.getBoundingClientRect();
    const picked = this.renderer.pick(clientX - rect.left, clientY - rect.top);
    const hit = picked.floorPoint;
    if (!hit) return false;
    this.options.onManual?.();
    const computer = this.computer;
    if (computer && picked.objectPoint && this.nearStation(picked.objectPoint, STATION_CLICK_M)) {
      this.options.onObjectMenu?.(undefined);
      // Only within reach (issue #2 feedback); from afar a click walks toward the desk.
      if (this.nearStation(this.sim.playerTransform().pos, STATION_USE_M)) {
        this.turnTo(computer);
        this.options.onComputer?.();
        return true;
      }
      this.walkUpTo(computer);
      return false;
    }
    const spot = picked.objectPoint ? this.spotNear(picked.objectPoint, SPOT_CLICK_M) : undefined;
    if (spot) return this.clickSpot(spot);
    const pickup = picked.objectPoint
      ? this.pickupNear(picked.objectPoint, PICKUP_CLICK_M)
      : undefined;
    if (pickup) return this.clickPickup(pickup);
    // No info pop-up on click any more (issue #2 feedback 8): a click on an object walks there,
    // and a click on a stair or elevator badge also uses it.
    this.options.onObjectMenu?.(undefined);
    this.route = undefined;
    this.moveTo(hit, picked.objectPoint !== undefined);
    return false;
  }

  /** A click on a pickup uses it within reach and walks up to it otherwise (SCR-190). */
  private clickPickup(pickup: Spot): boolean {
    this.options.onObjectMenu?.(undefined);
    this.route = undefined;
    if (this.pickupNear(this.sim.playerTransform().pos, SPOT_USE_M) === pickup) {
      this.turnTo(pickup);
      this.options.onPickup?.(pickup.id);
      return true;
    }
    this.walkUpTo(pickup);
    return false;
  }

  /**
   * A click on an NPC talks within reach and walks up to them otherwise. A walker stops for a
   * few seconds either way, turned toward the player (SCR-110).
   */
  private clickSpot(spot: Spot): boolean {
    this.options.onObjectMenu?.(undefined);
    this.route = undefined;
    this.options.scene?.walkers.pause(spot.id, this.sim.playerTransform().pos);
    if (this.withinTalk(spot)) {
      this.turnTo(spot);
      this.options.onSpot?.(spot.id);
      return true;
    }
    this.walkUpTo(spot);
    return false;
  }

  /**
   * The stairs or elevator a click at `target` means: on its floor icon (or, while it is ringed,
   * on the ring around it) or on its badge.
   */
  private connectorAt(target: Vec2): ConnectorZone | undefined {
    const here = this.sim.nearbyConnector();
    const { connectors } = this.sim.model;
    const within = (p: Vec2, r: number): boolean =>
      Math.hypot(p[0] - target[0], p[1] - target[1]) <= r;
    return (
      connectors.find((z) => within(z.spot, z === here ? CONNECTOR_RING_M : CONNECTOR_ICON_M)) ??
      connectors.find((z) => within(z.position, 0.8))
    );
  }

  /** Click-to-move; a click near a connector walks there and uses it (doc 08 §3). */
  private moveTo(target: Vec2, allowInteract: boolean): void {
    this.toFace = undefined;
    const zone = allowInteract ? this.connectorAt(target) : undefined;
    this.queue.push(
      zone
        ? { t: "MoveTo", tick: this.sim.tick, target: zone.spot, interact: zone.connectorId }
        : { t: "MoveTo", tick: this.sim.tick, target },
    );
  }

  private continueHold(now: number): void {
    if (!this.holding || now - this.lastHoldMs < 200 || !this.cursorScreen) return;
    this.lastHoldMs = now;
    const rect = this.options.canvas.getBoundingClientRect();
    const hit = this.renderer.pick(
      this.cursorScreen[0] - rect.left,
      this.cursorScreen[1] - rect.top,
    ).floorPoint;
    if (hit) this.moveTo(hit, false);
  }

  private cursorScreen: Vec2 | undefined;

  /** Right-button drag turns the camera around the player (SCR-019). */
  private bindRotate(): void {
    const canvas = this.options.canvas;
    const listen = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ): void => {
      canvas.addEventListener(type, fn);
      this.cleanups.push(() => {
        canvas.removeEventListener(type, fn);
      });
    };
    listen("contextmenu", (e) => {
      e.preventDefault();
    });
    listen("pointerdown", (e) => {
      if (e.button !== 2) return;
      this.rotateFromX = e.clientX;
      this.rotateFromY = e.clientY;
      if (this.fp) this.fp.looking = true;
      canvas.setPointerCapture(e.pointerId);
    });
    listen("pointermove", (e) => {
      if (this.rotateFromX === undefined) return;
      this.dragView(e.clientX - this.rotateFromX, e.clientY - (this.rotateFromY ?? e.clientY));
      this.rotateFromX = e.clientX;
      this.rotateFromY = e.clientY;
    });
    const stop = (e: PointerEvent): void => {
      if (e.button !== 2 && e.type === "pointerup") return;
      this.endDrag();
    };
    listen("pointerup", stop);
    listen("pointercancel", stop);
    listen("lostpointercapture", () => {
      this.endDrag();
    });
  }

  /**
   * A view drag: turns the third-person camera around the player, or looks around in first
   * person (right button held, SCR-049).
   */
  private dragView(dxPx: number, dyPx: number): void {
    if (this.fp) {
      this.toFace = undefined;
      this.fp.looking = true;
      this.fp.look(dxPx * this.rotationSpeed, dyPx * this.rotationSpeed);
    } else this.renderer.rotateByDrag(dxPx * this.rotationSpeed);
  }

  private endDrag(): void {
    this.rotateFromX = undefined;
    this.rotateFromY = undefined;
    if (this.fp) this.fp.looking = false;
  }

  /**
   * Touch (human feedback): a tap walks or uses, as a click does; press and drag turns the camera;
   * two fingers pinch to zoom.
   */
  private bindTouch(): void {
    const canvas = this.options.canvas;
    const touches = new Map<number, Vec2>();
    let start: { x: number; y: number; dragging: boolean } | undefined;
    let pinch: number | undefined;
    const spread = (): number => {
      const [a, b] = [...touches.values()];
      return a && b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
    };
    const listen = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ): void => {
      canvas.addEventListener(type, fn);
      this.cleanups.push(() => {
        canvas.removeEventListener(type, fn);
      });
    };
    listen("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size === 1) start = { x: e.clientX, y: e.clientY, dragging: false };
      else {
        start = undefined;
        pinch = spread();
      }
    });
    listen("pointermove", (e) => {
      const prev = touches.get(e.pointerId);
      if (e.pointerType !== "touch" || !prev) return;
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (touches.size >= 2 && pinch !== undefined) {
        const now = spread();
        if (now > 0 && pinch > 0) this.renderer.zoomBy(Math.log(pinch / now) / Math.log(1.1));
        pinch = now;
      } else if (start) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) start.dragging = true;
        if (start.dragging) this.dragView(e.clientX - prev[0], e.clientY - prev[1]);
      }
    });
    const end = (e: PointerEvent): void => {
      if (e.pointerType !== "touch") return;
      touches.delete(e.pointerId);
      if (e.type === "pointerup" && start && !start.dragging) this.clickAt(e.clientX, e.clientY);
      if (touches.size < 2) pinch = undefined;
      if (start?.dragging && this.fp) this.fp.looking = false;
      start = undefined;
    };
    listen("pointerup", end);
    listen("pointercancel", end);
  }

  private bindInput(): void {
    const canvas = this.options.canvas;
    const on = <K extends keyof WindowEventMap>(
      target: EventTarget,
      type: K,
      fn: (e: WindowEventMap[K]) => void,
    ): void => {
      target.addEventListener(type, fn as EventListener);
      this.cleanups.push(() => {
        target.removeEventListener(type, fn as EventListener);
      });
    };
    on(window, "keydown", (e) => {
      if (isTyping(e)) return;
      if (applyKey(this.keys, e.code, true, this.fp !== undefined)) {
        e.preventDefault();
        this.pushMoveDir();
      }
    });
    on(window, "keyup", (e) => {
      if (applyKey(this.keys, e.code, false, this.fp !== undefined)) this.pushMoveDir();
    });
    on(window, "blur", () => {
      Object.assign(this.keys, noKeys());
      this.pushMoveDir();
    });
    this.bindRotate();
    this.bindTouch();
    on(canvas, "pointerdown", (e) => {
      if (e.button !== 0 || e.pointerType === "touch") return;
      this.cursorScreen = [e.clientX, e.clientY];
      this.holding = !this.clickAt(e.clientX, e.clientY);
      this.lastHoldMs = performance.now();
    });
    on(window, "pointerup", () => {
      this.holding = false;
    });
    on(canvas, "pointermove", (e) => {
      this.cursorScreen = [e.clientX, e.clientY];
      const rect = canvas.getBoundingClientRect();
      this.cursorPlan = this.renderer.pick(e.clientX - rect.left, e.clientY - rect.top).floorPoint;
    });
    on(canvas, "wheel", (e) => {
      e.preventDefault();
      if (!this.fp) this.renderer.zoomBy(Math.sign(e.deltaY));
    });
    // A click on the minimap opens the full-floor map; it no longer walks there.
    // On click, not pointerdown: a tap's click would otherwise land on the map just opened.
    on(this.options.minimap, "click", () => {
      this.options.onOpenMap?.();
    });
  }
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return t?.tagName === "INPUT" || t?.tagName === "TEXTAREA" || t?.tagName === "SELECT";
}

/** Names of the set cell flags (F3 overlay). */
export function describeFlags(flags: number): string {
  const names = Object.entries(CellFlag)
    .filter(([, bit]) => (flags & bit) !== 0)
    .map(([name]) => name.toLowerCase());
  return names.length > 0 ? names.join(", ") : "none";
}
