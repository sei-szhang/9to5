import {
  distanceToSegment,
  Rng,
  type BuildingSpec,
  type CoreEvents,
  type EventBus,
  type Vec2,
} from "../core";
import {
  beyondDoor,
  Navigator,
  roomAt,
  type ConnectorZone,
  type FloorModel,
  type FloorModelCache,
  type RoomInfo,
  type SpawnPoint,
  inRoom,
} from "../world";
import { moveCircle } from "./collision";
import {
  DOOR_CONFIG,
  doorBlocker,
  DoorStates,
  pushesOn,
  routeCrosses,
  type DoorBlocker,
  type SimAccess,
} from "./doors";
import type { Command } from "./commands";
import { SIM_CONFIG, type SimConfig } from "./config";
import { EntityStore, type EntityId } from "./ecs";
import { connectorDistance, connectorUse, type FloorOption } from "./interaction";

/** Game-time scale consulted each tick (FR-EXT-05). Phase 1 always returns 1. */
interface TimeScaleProvider {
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
  /** Locked doors and floors (SCR-201); absent: nothing is locked. */
  readonly access?: SimAccess | undefined;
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
  /** {@link nav} with the locked doors shut, for the lock state named by its key. */
  private lockedNav: { key: string; nav: Navigator } | undefined;
  /** Locked doors the player was already told about, until they walk away. */
  private readonly refused = new Set<string>();
  private roomId: string | undefined;
  private previous: EntitySnapshot[] = [];
  private current: EntitySnapshot[] = [];
  private pendingCommands: Command[] = [];
  /** How much faster than usual the player walks (the walking perks, SCR-1300). */
  pace: () => number = () => 1;
  /** Doors the player opened (SCR-031), and those that start open (SCR-201). */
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
    this.openStartDoors();
    this.current = this.takeSnapshots();
    this.previous = this.current;
  }

  /** The floor the player is on. */
  get model(): FloorModel {
    return this.currentModel;
  }

  /** Pathfinding on the current floor for the player's radius; locked doors are shut. */
  get nav(): Navigator {
    const access = this.options.access;
    if (!access) return this.navigator;
    const key = `${this.currentModel.floorId}#${String(access.revision)}`;
    if (this.lockedNav?.key !== key) {
      const shut = this.lockedCells(access);
      this.lockedNav = {
        key,
        nav:
          shut.size > 0
            ? new Navigator(this.currentModel, this.config.playerRadius, shut)
            : this.navigator,
      };
    }
    return this.lockedNav.nav;
  }

  /** Pathfinding as if every door were unlocked, to walk up to a locked one. */
  get openNav(): Navigator {
    return this.navigator;
  }

  /** Grid cells across the gaps of the current floor's locked doors. */
  private lockedCells(access: SimAccess): Set<number> {
    const { grid, geometry } = this.currentModel;
    const out = new Set<number>();
    for (const d of geometry.doors) {
      // A way out needs no shutting here: the bar across it holds the player (SCR-2591).
      if (d.door.exterior || access.message(d.door.id) === undefined) continue;
      const { a, b } = doorBlocker(d);
      const reach = grid.cellM;
      const lo = grid.cellOf([Math.min(a[0], b[0]) - reach, Math.min(a[1], b[1]) - reach]);
      const hi = grid.cellOf([Math.max(a[0], b[0]) + reach, Math.max(a[1], b[1]) + reach]);
      for (let y = lo.y; y <= hi.y; y += 1)
        for (let x = lo.x; x <= hi.x; x += 1)
          if (distanceToSegment(grid.center(x, y), a, b) <= reach) out.add(grid.index(x, y));
    }
    return out;
  }

  /** Opens the doors the Access config leaves open at the start of a day. */
  private openStartDoors(): void {
    const ids = this.options.access?.openAtStart();
    if (!ids || ids.size === 0) return;
    for (const f of this.spec.floors)
      for (const d of f.doors)
        if (ids.has(d.id) && !d.leadsOutside) this.doors.holdOpen(f.id, d.id);
  }

  /** Runs one fixed step with the commands due this tick. */
  step(commands: readonly Command[]): void {
    const dt = 1 / this.config.tickHz;
    this.pendingCommands = [...commands];
    for (const system of this.systems) system.run(this, dt);
    this.autoDoors();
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

  /** Ends a walk where the player stands. */
  stopPlayer(): void {
    this.entities.path.delete(this.player);
    const motion = this.entities.motion.get(this.player);
    if (motion) motion.vel = [0, 0];
  }

  /**
   * Turns the player's body to `facing` (plan angle), e.g. to whom they talk. It shows at once,
   * also while time stands still: a turn left out of the snapshots would be seen only after the
   * dialog had closed (SCR-1957).
   */
  setPlayerFacing(facing: number): void {
    const t = this.entities.transform.get(this.player);
    if (!t) return;
    t.facing = facing;
    const turned = (list: EntitySnapshot[]): EntitySnapshot[] =>
      list.map((s) => (s.id === this.player ? { ...s, facing } : s));
    this.previous = turned(this.previous);
    this.current = turned(this.current);
  }

  /** The room under the player. */
  currentRoom(): RoomInfo | undefined {
    return roomAt(this.currentModel, this.playerTransform().pos);
  }

  /** Whether the player can use these stairs or this elevator: near, and in its room (SCR-2490). */
  canUseConnector(z: ConnectorZone): boolean {
    const p = this.playerTransform().pos;
    const room = roomAt(this.currentModel, z.spot)?.id;
    return connectorDistance(z, p) <= z.radius && inRoom(this.currentModel, p, room);
  }

  /** The nearest connector zone within reach of the player, in the player's room. */
  nearbyConnector(): ConnectorZone | undefined {
    const p = this.playerTransform().pos;
    let best: ConnectorZone | undefined;
    let bestD = Infinity;
    for (const z of this.currentModel.connectors) {
      const d = connectorDistance(z, p);
      if (d < bestD && this.canUseConnector(z)) {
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
    const options = (use.t === "choose" ? use.options : use.t === "go" ? [use.option] : []).map(
      (o) => ({ ...o, locked: this.options.access?.message(o.floorId) }),
    );
    if (use.t === "nowhere") {
      this.notices.push(`${connector.name} doesn't lead to another floor in this building.`);
    } else if (options.every((o) => o.locked !== undefined)) {
      // Nowhere to go for now: say why instead of asking.
      this.notices.push(options.map((o) => o.locked).join(" "));
    } else if (use.t === "go") {
      this.startTransition(use.option.floorId, connector.id);
    } else {
      this.choice = {
        connectorId: connector.id,
        kind: connector.kind,
        name: connector.name,
        currentFloorId: this.currentModel.floorId,
        options,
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
    e.intent.set(this.player, { moveDir: [0, 0], hurry: true });
    // Standing, not frozen mid-step: nothing steps the animation while the night holds (SCR-2581).
    e.animation.set(this.player, { state: "idle", phase: 0 });
    this.transition = { phase: "idle" };
    this.choice = undefined;
    this.doors.clear();
    this.refused.clear();
    this.openStartDoors();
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
   * Doors are automatic (SCR-034): a closed ordinary door opens when the player comes up to it
   * heading through it (SCR-830), not when they only pass by, and an open one closes once the player is {@link DOOR_CONFIG.closeDistanceM} away. Elevator doors
   * are static (SCR-037) and not part of this. A locked door does not open: the player is told why,
   * once per visit (SCR-201).
   */
  private autoDoors(): void {
    const floorId = this.currentModel.floorId;
    const p = this.playerTransform().pos;
    for (const d of this.currentModel.geometry.doors) {
      const open = this.doors.isOpen(floorId, d.door.id);
      const b = doorBlocker(d);
      const c = d.door.center;
      const away = Math.hypot(p[0] - c[0], p[1] - c[1]) > DOOR_CONFIG.closeDistanceM;
      if (!open) {
        const reach = this.config.playerRadius + b.half + DOOR_CONFIG.bumpM;
        if (distanceToSegment(p, b.a, b.b) <= reach && this.tries(d)) this.bumpDoor(floorId, d);
        else if (away) this.refused.delete(d.door.id);
      } else if (!away) {
        this.doors.release(floorId, d.door.id);
      } else if (!this.doors.isHeld(floorId, d.door.id)) {
        this.doors.closeDoor(floorId, d.door.id);
      }
    }
  }

  /**
   * Whether the player means to use this door: walking through it, or, for a way out that nothing
   * lies beyond, walking up to it (SCR-2591).
   */
  private tries(d: FloorModel["geometry"]["doors"][number]): boolean {
    if (this.headsThrough(d)) return true;
    const end = d.door.exterior ? this.entities.path.get(this.player)?.target : undefined;
    const c = d.door.center;
    return end !== undefined && Math.hypot(end[0] - c[0], end[1] - c[1]) <= d.door.width / 2 + 0.4;
  }

  /** Whether the player is walking or steering through this door (SCR-830). */
  private headsThrough(d: FloorModel["geometry"]["doors"][number]): boolean {
    const p = this.playerTransform().pos;
    const dir = this.entities.intent.get(this.player)?.moveDir ?? [0, 0];
    if (dir[0] !== 0 || dir[1] !== 0) return pushesOn(d, p, dir);
    const path = this.entities.path.get(this.player);
    if (!path) return false;
    return routeCrosses(d, p, path.waypoints.slice(path.index), DOOR_CONFIG.lookAheadM);
  }

  /** The player tries a shut door: it opens, says why not, or, a way out, asks to leave. */
  private bumpDoor(floorId: string, d: FloorModel["geometry"]["doors"][number]): void {
    const { exterior, id } = d.door;
    const pos = this.playerTransform().pos;
    const locked = this.options.access?.message(id, beyondDoor(this.currentModel, d, pos));
    if (locked === undefined && !exterior) {
      this.refused.delete(id);
      this.doors.openDoor(floorId, d);
      return;
    }
    // A walk that was only possible up to this door ends here.
    const path = this.entities.path.get(this.player);
    if (path?.toLock || (path && exterior)) this.entities.path.delete(this.player);
    if (this.refused.has(id)) return;
    this.refused.add(id);
    if (locked === undefined) {
      this.options.events?.emit("ExitReached", { id });
      return;
    }
    this.notices.push(locked);
    this.options.events?.emit("AccessRefused", { id });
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
    e.intent.set(id, { moveDir: [0, 0], hurry: true });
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
