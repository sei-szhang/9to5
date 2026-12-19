import {
  distanceToSegment,
  Rng,
  type BuildingSpec,
  type CoreEvents,
  type EventBus,
  type Vec2,
} from "../core";
import {
  Navigator,
  roomAt,
  type ConnectorZone,
  type FloorModel,
  type FloorModelCache,
  type RoomInfo,
  type SpawnPoint,
} from "../world";
import { moveCircle } from "./collision";
import { DOOR_CONFIG, doorBlocker, DoorStates, type DoorBlocker } from "./doors";
import type { Command } from "./commands";
import { SIM_CONFIG, type SimConfig } from "./config";
import { EntityStore, type EntityId } from "./ecs";
import { connectorUse, type FloorOption } from "./interaction";

/** Game-time scale consulted each tick (FR-EXT-05). Phase 1 always returns 1. */
export interface TimeScaleProvider {
  scale(): number;
}

/** Immutable view of an entity for the renderer (doc 07 §8). */
export interface EntitySnapshot {
  readonly id: EntityId;
  readonly kind: "player";
  readonly floorId: string;
  readonly position: Vec2;
  readonly facing: number;
  readonly anim: { readonly state: "idle" | "walk" | "hurry"; readonly phase: number };
  readonly highlight: boolean;
}

/** A pending Up/Down or floor-picker choice shown by the UI. */
export interface FloorChoice {
  readonly connectorId: string;
  readonly kind: "stairs" | "elevator";
  readonly name: string;
  readonly currentFloorId: string;
  readonly options: readonly FloorOption[];
}

/** Floor transition state machine (doc 08 §6). */
export type TransitionState =
  | { readonly phase: "idle" }
  | {
      readonly phase: "fading-out" | "fading-in";
      readonly t: number;
      readonly to: string;
      readonly via: string;
    };

/** One step of the tick, run in order (doc 08 §2). Phase 2 inserts more (FR-EXT-01). */
export interface SimSystem {
  readonly name: string;
  run(sim: Simulation, dt: number): void;
}

/** Options of {@link Simulation}. */
export interface SimOptions {
  readonly seed: number;
  readonly spawn: SpawnPoint;
  readonly config?: SimConfig;
  readonly events?: EventBus<CoreEvents>;
  readonly timeScale?: TimeScaleProvider;
  /** Systems in tick order; `createSimulation` passes the doc 08 §2 defaults. */
  readonly systems: readonly SimSystem[];
}

/**
 * Deterministic fixed-step simulation of one building (ADR-007, doc 08). Same building, seed and
 * command log give identical snapshots.
 */
export class Simulation {
  readonly config: SimConfig;
  readonly entities = new EntityStore();
  readonly rng: Rng;
  readonly player: EntityId;
  readonly systems: SimSystem[];
  tick = 0;
  gameSeconds = 0;
  transition: TransitionState = { phase: "idle" };
  choice: FloorChoice | undefined;
  /** Short messages for the UI ("Can't go there."), drained by the game each frame. */
  readonly notices: string[] = [];
  private currentModel: FloorModel;
  private navigator: Navigator;
  private roomId: string | undefined;
  private previous: EntitySnapshot[] = [];
  private current: EntitySnapshot[] = [];
  private pendingCommands: Command[] = [];
  /** Doors the player opened (SCR-031); all start closed. */
  readonly doors = new DoorStates();
  private blockerCache: { key: string; blockers: DoorBlocker[] } = { key: "", blockers: [] };

  constructor(
    readonly spec: BuildingSpec,
    readonly models: FloorModelCache,
    readonly options: SimOptions,
  ) {
    this.config = options.config ?? SIM_CONFIG;
    this.rng = new Rng(options.seed);
    this.currentModel = models.get(options.spawn.floorId);
    this.navigator = new Navigator(this.currentModel, this.config.playerRadius);
    this.player = this.createPlayer(options.spawn);
    this.roomId = roomAt(this.currentModel, options.spawn.position)?.id;
    this.systems = [...options.systems];
    this.current = this.takeSnapshots();
    this.previous = this.current;
  }

  /** The floor the player is on. */
  get model(): FloorModel {
    return this.currentModel;
  }

  /** Pathfinding on the current floor for the player's radius. */
  get nav(): Navigator {
    return this.navigator;
  }

  /** Runs one fixed step with the commands due this tick. */
  step(commands: readonly Command[]): void {
    const dt = 1 / this.config.tickHz;
    this.pendingCommands = [...commands];
    for (const system of this.systems) system.run(this, dt);
    this.doors.tick(dt, (floorId, doorId) => !this.playerInDoor(floorId, doorId));
    if (this.entities.path.has(this.player)) this.openDoorsOnPath();
    this.gameSeconds += dt * (this.options.timeScale?.scale() ?? 1);
    this.previous = this.current;
    this.current = this.takeSnapshots();
    this.tick += 1;
  }

  /** Snapshots before and after the last tick, for interpolation. */
  snapshots(): {
    readonly previous: readonly EntitySnapshot[];
    readonly current: readonly EntitySnapshot[];
  } {
    return { previous: this.previous, current: this.current };
  }

  /** Opacity of the black fade overlay, 0..1. */
  fade(): number {
    const tr = this.transition;
    if (tr.phase === "idle") return 0;
    const k = Math.min(1, tr.t / this.config.fadeS);
    return tr.phase === "fading-out" ? k : 1 - k;
  }

  /** Player position, facing and floor. */
  playerTransform(): { readonly floorId: string; readonly pos: Vec2; readonly facing: number } {
    const t = this.entities.transform.get(this.player);
    if (!t) throw new Error("Player has no transform");
    return t;
  }

  /** The room under the player. */
  currentRoom(): RoomInfo | undefined {
    return roomAt(this.currentModel, this.playerTransform().pos);
  }

  /** The nearest connector zone within reach of the player. */
  nearbyConnector(): ConnectorZone | undefined {
    const p = this.playerTransform().pos;
    let best: ConnectorZone | undefined;
    let bestD = Infinity;
    for (const z of this.currentModel.connectors) {
      const d = Math.hypot(z.position[0] - p[0], z.position[1] - p[1]);
      if (d <= z.radius && d < bestD) {
        bestD = d;
        best = z;
      }
    }
    return best;
  }

  /** Commands for this tick (read by the command system). */
  takeCommands(): Command[] {
    const c = this.pendingCommands;
    this.pendingCommands = [];
    return c;
  }

  /** Uses a connector from the current floor (doc 08 §6). */
  useConnector(connectorId: string): void {
    const connector = this.spec.connectors.find((c) => c.id === connectorId);
    if (!connector || this.transition.phase !== "idle") return;
    const use = connectorUse(this.spec, connector, this.currentModel.floorId);
    if (use.t === "nowhere") {
      this.notices.push(`${connector.name} doesn't lead to another floor in this building.`);
    } else if (use.t === "go") {
      this.startTransition(use.option.floorId, connector.id);
    } else {
      this.choice = {
        connectorId: connector.id,
        kind: connector.kind,
        name: connector.name,
        currentFloorId: this.currentModel.floorId,
        options: use.options,
      };
    }
    this.options.events?.emit("PlayerInteracted", {
      kind: "connector",
      ref: connector.id,
      floorId: this.currentModel.floorId,
    });
  }

  /** Starts fading out toward another floor; input is ignored until the fade-in ends. */
  startTransition(to: string, via: string): void {
    this.choice = undefined;
    this.transition = { phase: "fading-out", t: 0, to, via };
    this.entities.path.delete(this.player);
    const intent = this.entities.intent.get(this.player);
    if (intent) intent.moveDir = [0, 0];
    const motion = this.entities.motion.get(this.player);
    if (motion) motion.vel = [0, 0];
  }

  /**
   * Puts the player back at a spawn point with no motion, path or open choice (the next workday,
   * issue #29). Previous and current snapshots match, so the view does not slide there.
   */
  respawn(spawn: SpawnPoint): void {
    this.currentModel = this.models.get(spawn.floorId);
    this.navigator = new Navigator(this.currentModel, this.config.playerRadius);
    const e = this.entities;
    e.transform.set(this.player, {
      floorId: spawn.floorId,
      pos: spawn.position,
      facing: spawn.facing,
    });
    const m = e.motion.get(this.player);
    if (m) m.vel = [0, 0];
    e.path.delete(this.player);
    e.intent.set(this.player, { moveDir: [0, 0], hurry: false });
    this.transition = { phase: "idle" };
    this.choice = undefined;
    this.doors.clear();
    this.roomId = roomAt(this.currentModel, spawn.position)?.id;
    this.current = this.takeSnapshots();
    this.previous = this.current;
  }

  /** The closed usable doors of the current floor as collision capsules. */
  closedBlockers(): readonly DoorBlocker[] {
    const floorId = this.currentModel.floorId;
    const key = `${floorId}#${this.doors.revision}`;
    if (this.blockerCache.key !== key) {
      const open = this.doors.openOn(floorId);
      this.blockerCache = {
        key,
        blockers: this.currentModel.geometry.doors
          .filter((d) => !open.has(d.door.id))
          .map(doorBlocker),
      };
    }
    return this.blockerCache.blockers;
  }

  /**
   * Opens or closes a usable door on the current floor if the player is within reach
   * (SCR-031). A door the player stands in does not close. Returns what happened.
   */
  toggleDoor(doorId: string): "opened" | "closed" | "far" | "blocked" | "none" {
    const floorId = this.currentModel.floorId;
    const d = this.currentModel.geometry.doors.find((x) => x.door.id === doorId);
    if (!d) return "none";
    const p = this.playerTransform().pos;
    if (Math.hypot(p[0] - d.door.center[0], p[1] - d.door.center[1]) > DOOR_CONFIG.useRangeM)
      return "far";
    if (!this.doors.isOpen(floorId, doorId)) {
      this.doors.openDoor(floorId, d);
      return "opened";
    }
    if (this.playerInDoor(floorId, doorId)) return "blocked";
    this.doors.closeDoor(floorId, doorId);
    return "closed";
  }

  /** True when the player's circle overlaps the door's gap. */
  private playerInDoor(floorId: string, doorId: string): boolean {
    if (floorId !== this.currentModel.floorId) return false;
    const d = this.currentModel.geometry.doors.find((x) => x.door.id === doorId);
    if (!d) return false;
    const b = doorBlocker(d);
    const p = this.playerTransform().pos;
    return distanceToSegment(p, b.a, b.b) < this.config.playerRadius + b.half + 0.05;
  }

  /** A walking path (a click to go somewhere) opens the closed ordinary door it reaches. */
  private openDoorsOnPath(): void {
    const floorId = this.currentModel.floorId;
    const p = this.playerTransform().pos;
    for (const d of this.currentModel.geometry.doors) {
      if (this.doors.isOpen(floorId, d.door.id)) continue;
      const c = d.door.center;
      if (Math.hypot(p[0] - c[0], p[1] - c[1]) <= DOOR_CONFIG.pathOpenM + d.door.width / 2)
        this.doors.openDoor(floorId, d);
    }
  }

  /** Switches the player to the target floor at the connector's arrival point. */
  arriveOnFloor(to: string, via: string): void {
    const from = this.currentModel.floorId;
    this.currentModel = this.models.get(to);
    this.navigator = new Navigator(this.currentModel, this.config.playerRadius);
    const zone = this.currentModel.connectors.find((z) => z.connectorId === via);
    const t = this.entities.transform.get(this.player);
    if (t) {
      t.floorId = to;
      t.pos = zone?.arrival ?? this.navigator.nearestStandable(t.pos, 50) ?? t.pos;
      t.facing = zone?.arrivalFacing ?? t.facing;
    }
    this.roomId = undefined;
    // The car's doors open on arrival and close by themselves (SCR-031).
    for (const d of this.currentModel.geometry.doors)
      if (d.door.elevatorId === via) this.doors.openDoor(to, d);
    this.options.events?.emit("FloorChanged", { from, to, via });
  }

  /** Emits RoomEntered when the player's room changed. */
  trackRoom(): void {
    const room = this.currentRoom();
    if (room?.id === this.roomId) return;
    this.roomId = room?.id;
    this.options.events?.emit("RoomEntered", {
      floorId: this.currentModel.floorId,
      roomId: room?.id,
      position: this.playerTransform().pos,
    });
  }

  /** Moves the player circle with collision; returns the distance moved. */
  moveWithCollision(delta: Vec2): { moved: number; blockedX: boolean; blockedZ: boolean } {
    const t = this.playerTransform() as { pos: Vec2 };
    const c = this.config;
    const r = moveCircle(this.currentModel, t.pos, delta, c.playerRadius, {
      stepM: c.collisionStepM,
      tolerance: c.maxOverlap,
      nudge: c.cornerNudgeM,
      blockers: this.closedBlockers(),
    });
    const moved = Math.hypot(r.position[0] - t.pos[0], r.position[1] - t.pos[1]);
    t.pos = r.position;
    return { moved, blockedX: r.blockedX, blockedZ: r.blockedZ };
  }

  private createPlayer(spawn: SpawnPoint): EntityId {
    const e = this.entities;
    const id = e.create();
    e.player.add(id);
    e.transform.set(id, { floorId: spawn.floorId, pos: spawn.position, facing: spawn.facing });
    e.motion.set(id, { vel: [0, 0], maxSpeed: this.config.walkSpeed, accel: this.config.accel });
    e.collider.set(id, { radius: this.config.playerRadius });
    e.intent.set(id, { moveDir: [0, 0], hurry: false });
    e.animation.set(id, { state: "idle", phase: 0 });
    e.appearance.set(id, { bodyColor: "#3a4a5c", accentColor: "#2f80ed", scale: 1 });
    e.stats.set(id, {});
    e.inventory.set(id, { slots: [] });
    return id;
  }

  private takeSnapshots(): EntitySnapshot[] {
    const out: EntitySnapshot[] = [];
    for (const id of this.entities.player) {
      const t = this.entities.transform.get(id);
      const a = this.entities.animation.get(id);
      if (!t || !a) continue;
      out.push({
        id,
        kind: "player",
        floorId: t.floorId,
        position: t.pos,
        facing: t.facing,
        anim: { state: a.state, phase: a.phase },
        highlight: false,
      });
    }
    return out;
  }
}
