import {
  EventBus,
  eyeHeightM,
  Rng,
  seedFromString,
  type BuildingSpec,
  type CoreEvents,
  type Vec2,
} from "../../core";
import { PerfTracker, SlowWatch } from "./perf-record";
import { FrameCap } from "./frame-cap";
import { type RouteLeg } from "../floor-map";
import { CommandQueue, FixedStepLoop, createSimulation, type Simulation } from "../../sim";
import type { FloorModelCache } from "../../world";
import { type SpawnPoint } from "../../world";
import { type ComputerStation } from "../computer";
import {
  createRenderer,
  type MinimapTransform,
  type RenderHandle,
  type QualityPreset,
} from "../../render";
import { noKeys, type HeldKeys } from "../input";
import type { FirstPersonView } from "../first-person";
import { FIRST_PERSON_CONFIG } from "../first-person";
import { applyPerks } from "../perks-in-play";
import { Discovery } from "../discovery";
import type { GreetingWatcher, PeerGreetings } from "../../workweek";
import { type SessionOptions, type SessionSound } from "./types";
import { prepareNow, type PreparedSession, usables } from "./prepare";

/** A walk to a room on another floor, one stairs or elevator leg at a time (SCR-022). */
/** Something the player can walk up to: where it is, and where to stand for it if that is known. */
export interface Thing {
  readonly floorId: string;
  readonly roomId?: string;
  readonly position: Vec2;
  readonly approach: Vec2;
}

/** A walk that may cross floors. */
export interface Route {
  readonly floorId: string;
  readonly target: Vec2;
  readonly thing: Thing | undefined;
  readonly leg: RouteLeg;
  readonly legFrom: string;
  readonly tick: number;
  chosen: boolean;
}

/** The state of a play session: the simulation, the renderer and the fields every part shares. */
export abstract class SessionState {
  /** Implemented in the map layer. */
  abstract syncCollected(): void;
  /** Implemented in the loop layer. */
  protected abstract syncFloor(): void;
  /** Implemented in the input layer. */
  protected abstract bindInput(): void;
  /** Implemented in the view layer. */
  protected abstract cue(cue: Extract<SessionSound, { t: "cue" }>["cue"]): void;
  /** Implemented in the map layer. */
  protected abstract countRoom(): void;

  readonly events = new EventBus<CoreEvents>();
  readonly sim: Simulation;
  protected readonly models: FloorModelCache;
  protected readonly station: ComputerStation | undefined;
  protected readonly queue = new CommandQueue();
  protected readonly loop: FixedStepLoop;
  protected readonly renderer: RenderHandle;
  protected readonly keys: HeldKeys = noKeys();
  protected lastDir: Vec2 = [0, 0];
  /** First-person view, when on (SCR-049). */
  protected fp: FirstPersonView | undefined;
  /** Touch joystick deflection (x right, y up), first person only. */
  protected joystick: Vec2 = [0, 0];
  /** Screen y of the last right-button drag event (first person looks up and down too). */
  protected rotateFromY: number | undefined;
  protected loadedFloor = "";
  protected minimapT: MinimapTransform | undefined;
  protected frameHandle = 0;
  protected readonly frameCap = new FrameCap();
  /** Frame timing for working on performance (SCR-2190). */
  protected readonly perf: PerfTracker;
  protected perfKey: string;
  protected readonly slow = new SlowWatch();
  protected quality: QualityPreset;
  protected paused = false;
  protected debug = false;
  protected lastHud = 0;
  protected fpsFrames = 0;
  protected fpsSince = 0;
  protected fps = 0;
  protected tickMs = 0;
  protected holding = false;
  /** A Menu window is over the game: the movement keys are not the player's (SCR-2360). */
  protected keysLocked = false;
  protected lastHoldMs = 0;
  protected cursorPlan: Vec2 | undefined;
  /** Screen x of the last right-button drag event, while rotating the camera (SCR-019). */
  protected rotateFromX: number | undefined;
  protected readonly cleanups: (() => void)[] = [];
  protected route: Route | undefined;
  /** What the walk under way ends turned to, and the tick the walk started on. */
  protected toFace: { readonly thing: Thing; readonly tick: number } | undefined;
  /** A floor choice was answered; let the sim step until it clears the choice. */
  protected choiceAnswered = false;

  constructor(
    readonly spec: BuildingSpec,
    protected readonly options: SessionOptions,
    prepared: PreparedSession = prepareNow(spec, options),
  ) {
    const { spawn, placed } = prepared;
    this.spawn = spawn;
    this.rotationSpeed = options.cameraRotationSpeed ?? 1;
    this.debug = options.perfStats ?? false;
    this.perf = new PerfTracker(options.onPerf);
    this.perfKey = `${options.style ?? "lifelike"}/${options.quality}`;
    this.quality = options.quality;
    this.frameCap.set(options.fpsCap ?? "off");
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
      ...(options.style ? { style: options.style } : {}),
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
      this.events.on("ExitReached", () => {
        options.onExitDoor?.();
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
  protected walkedFrom: { floorId: string; pos: Vec2 } | undefined;
  protected countedRoom = "";

  protected speed = 1;

  protected rotationSpeed = 1;

  /** Rooms explored so far; lives as long as the run, so it carries over between days. */
  readonly discovery = new Discovery();

  /** The ids flagged overhead, as last sent by {@link setMarks}. */
  protected goals: readonly string[] = [];

  protected doorKey = "";
  protected floorLoads = 0;
  /** The floor and its open doors at the last look, to hear a door open. */
  protected heardDoors: { floorId: string; open: ReadonlySet<string> } | undefined;

  protected greetings: GreetingWatcher | undefined;

  protected peers: PeerGreetings | undefined;
  /** Draws who waves with a hello (SCR-2662). */
  protected readonly waves = new Rng(seedFromString("waves"));

  protected lockKey = "";

  protected lastRoom: string | undefined;

  /** Eye height of the first-person camera: scales with the player's height attribute. */
  protected eyeHeightM: number = FIRST_PERSON_CONFIG.eyeHeightM;

  protected chatAim = false;

  /** Floors whose deferred world checks have run (or that never needed them). */
  protected readonly checkedFloors = new Set<string>();
  /** Milliseconds preparing the floors took (perf overlay). */
  protected readonly floorLoadMs: number | undefined;

  protected lastFrame: number | undefined;
  /** Where every workday starts: the first spawn, all week (issue #29). */
  protected readonly spawn: SpawnPoint;
  protected day = 0;
  protected dayStartSeconds = 0;
  protected nightStart: number | undefined;
  protected nightRespawned = false;
  protected nightFade = 0;
  /** Teleports so far, for their effect (SCR-1782). */
  protected warps = 0;

  /** At 17:00 with `onDayEnd`: the session holds until the player moves on (human feedback 26). */
  protected dayOver = false;
  protected alpha = 0;

  protected baseImage: ImageData | undefined;

  protected cursorScreen: Vec2 | undefined;
}
