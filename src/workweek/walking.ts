import { polygonContains, Rng, seedFromString, type Vec2 } from "../core";
import { Navigator, roomAt, toGameSpec, type FloorModel, type FloorModelCache } from "../world";
import { minutesOf } from "./time";
import { WALK_CONFIG } from "./walk-config";
import type { NpcWalk } from "./types";
import { nextHop, roomMiddle, walkRooms, type Hop, type SpaceRef } from "./walk-route";
import type { PlacedFurnishing, PlacedNpc } from "./office";
import { nearest, strollSpot, thingsIn, type Thing } from "./strolling";

export { WALK_CONFIG } from "./walk-config";

/** What a walker's own spot is called among the things they stroll to. */
const OWN_SPOT = "own spot";

/**
 * Walking NPCs (round-3 item 25, SCR-110). Each walker's day is a list of departures that is a
 * pure function of the run seed, the NPC and the day: when they set off and which room they
 * head for. Movement itself is stepped in real time along a navigation path on their floor; a room
 * on another floor is reached by walking to stairs or an elevator and riding it (SCR-450).
 */

/** Where an NPC is and what they are doing right now (live; the session draws from it). */
export interface NpcPose {
  readonly id: string;
  floorId: string;
  /** The room they are in (the last room, while in a doorway). */
  roomId: string;
  position: Vec2;
  /** Plan facing angle (radians). */
  facing: number;
  moving: boolean;
  /** Walk cycle phase (radians), from distance walked. */
  phase: number;
  /** True for NPCs who move: with a `walk`, or wandering their room (others never do). */
  readonly walker: boolean;
}

/** One departure of a walker's day. */
export interface Departure {
  /** Minute of the day (540 = 09:00). */
  readonly minute: number;
  /** The floor they head for. */
  readonly floorId: string;
  /** The space they head for. */
  readonly roomId: string;
}

const rngFor = (seed: number, ...parts: (string | number)[]): Rng =>
  new Rng(seedFromString([seed, ...parts].join("/")));

/**
 * The departures of one walker on `day` (0 = Monday), in time order. Random waits draw from the
 * seed; random rooms never repeat the room they are leaving when there is a choice.
 */
export function departures(
  walk: NpcWalk,
  home: SpaceRef,
  seed: number,
  npcId: string,
  day: number,
): Departure[] {
  const times: number[] = [];
  const when = walk.when;
  if (when.type === "scheduled") {
    for (const t of when.times) {
      const m = minutesOf(t);
      if (m >= WALK_CONFIG.dayStart && m < WALK_CONFIG.dayEnd) times.push(m);
    }
    times.sort((a, b) => a - b);
  } else {
    const rng = rngFor(seed, npcId, day, "when");
    const lo = Math.max(1, Math.min(when.everyMinutes.min, when.everyMinutes.max));
    const hi = Math.max(lo, when.everyMinutes.max);
    for (let t = WALK_CONFIG.dayStart + rng.int(lo, hi); t < WALK_CONFIG.dayEnd;) {
      times.push(t);
      t += rng.int(lo, hi);
    }
  }
  const rooms = walkRooms(walk, home.floorId);
  const out: Departure[] = [];
  let here = home;
  times.forEach((minute, i) => {
    let room: SpaceRef;
    if (walk.where.type === "route") {
      room = rooms[i % rooms.length] ?? home;
    } else {
      const choices = rooms.filter((r) => !sameSpace(r, here));
      const pool = choices.length > 0 ? choices : rooms;
      room = pool[rngFor(seed, npcId, day, i, "room").int(0, pool.length - 1)] ?? home;
    }
    out.push({ minute, floorId: room.floorId, roomId: room.spaceId });
    here = room;
  });
  return out;
}

const strideSpeed = (s: WalkerState): number =>
  s.walk ? WALK_CONFIG.speed : WALK_CONFIG.wanderSpeed;

const sameSpace = (a: SpaceRef, b: SpaceRef): boolean =>
  a.floorId === b.floorId && a.spaceId === b.spaceId;

const homeOf = (c: PlacedNpc): SpaceRef => ({
  floorId: c.placement.floorId,
  spaceId: c.placement.spaceId,
});

/**
 * A standable point inside a room, away from walls and furniture, drawn with `rng`; the room's
 * interior point when no such point turns up.
 */
function stopPoint(nav: Navigator, roomId: string, rng: Rng): Vec2 | undefined {
  const model = nav.model;
  const room = model.rooms.find((r) => r.id === roomId);
  if (!room) return undefined;
  const xs = room.polygon.map((p) => p[0]);
  const ys = room.polygon.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  for (let i = 0; i < 40; i += 1) {
    const p: Vec2 = [x0 + rng.next() * (x1 - x0), y0 + rng.next() * (y1 - y0)];
    if (polygonContains(room.polygon, p) && nav.canStand(p) && roomAt(model, p)?.id === roomId)
      return p;
  }
  return room.interiorPoint;
}

interface WalkerState {
  readonly npc: PlacedNpc;
  readonly pose: NpcPose;
  readonly walk: NpcWalk | undefined;
  day: number;
  plan: readonly Departure[];
  /** Index of the departure under way or done (−1 = still at home). */
  leg: number;
  path: Vec2[];
  /** The ride at the end of `path`, when the room they head for is on another floor. */
  hop: Hop | undefined;
  /** Position still to be worked out once their floor is loaded. */
  unplaced: boolean;
  pausedUntil: number;
  waited: number;
  /** Wandering (SCR-976): when the next stroll starts, and how many there have been. */
  restUntil: number;
  strolls: number;
  /** The object a stroll is going to, which they face on arriving (SCR-2663). */
  thing: Thing | undefined;
}

/** Someone a walker yields to: the player, on a floor. */
export interface WalkObstacle {
  readonly floorId: string;
  readonly position: Vec2;
}

/**
 * Every NPC's live pose, and the walkers' movement. Call {@link update} once per simulation
 * step with the game clock; floors whose model is not built yet (SCR-040) are not simulated, their
 * walkers are put where they should be when the floor loads.
 */
export class Walkers {
  private readonly states = new Map<string, WalkerState>();
  private time = 0;
  private readonly navs = new Map<FloorModel, Navigator>();
  /** Navigators that keep the clearance of a place to stop. */
  private readonly stops = new Map<FloorModel, Navigator>();

  constructor(
    npcs: readonly PlacedNpc[],
    private readonly seed: number,
    private readonly furnishings: readonly PlacedFurnishing[] = [],
  ) {
    for (const c of npcs) {
      const walk = c.placement.walk;
      this.states.set(c.placement.id, {
        npc: c,
        walk,
        pose: {
          id: c.placement.id,
          floorId: c.placement.floorId,
          roomId: c.placement.spaceId,
          position: c.position,
          facing: c.facing,
          moving: false,
          phase: 0,
          walker: walk !== undefined || c.placement.wander === true,
        },
        day: -1,
        plan: [],
        leg: -1,
        path: [],
        hop: undefined,
        unplaced: false,
        pausedUntil: 0,
        waited: 0,
        restUntil: 0,
        strolls: 0,
        thing: undefined,
      });
    }
  }

  /** Every NPC's pose (idle ones too), by placement id. */
  poses(): ReadonlyMap<string, NpcPose> {
    return new Map([...this.states].map(([id, s]) => [id, s.pose]));
  }

  pose(id: string): NpcPose | undefined {
    return this.states.get(id)?.pose;
  }

  /** The points a walker still has to pass on this floor, in order. */
  route(id: string): readonly Vec2[] {
    return this.states.get(id)?.path ?? [];
  }

  /** The departures of a walker on `day` (for tests and the docs' examples). */
  plan(id: string, day: number): readonly Departure[] {
    const s = this.states.get(id);
    if (!s?.walk) return [];
    return departures(s.walk, homeOf(s.npc), this.seed, id, day);
  }

  /** Stops a walker for {@link WALK_CONFIG.pauseSeconds}, turned toward `toward` if given. */
  pause(id: string, toward?: Vec2, seconds: number = WALK_CONFIG.pauseSeconds): void {
    const s = this.states.get(id);
    if (!s?.pose.walker) return;
    s.pausedUntil = Math.max(s.pausedUntil, this.time + seconds);
    s.pose.moving = false;
    if (toward) {
      const p = s.pose.position;
      if (Math.hypot(toward[0] - p[0], toward[1] - p[1]) > 1e-3)
        s.pose.facing = Math.atan2(toward[1] - p[1], toward[0] - p[0]);
    }
  }

  /** True while a click or chat holds the walker. */
  isPaused(id: string): boolean {
    const s = this.states.get(id);
    return s !== undefined && this.time < s.pausedUntil;
  }

  /**
   * Advances `dt` real seconds at game time `day` / `minute` (fractional minutes of the day).
   * `models` is the session's floor cache: only floors it holds are simulated.
   */
  update(
    dt: number,
    day: number,
    minute: number,
    models: FloorModelCache,
    player?: WalkObstacle,
  ): void {
    this.time += dt;
    for (const s of this.states.values()) {
      if (!s.pose.walker) continue;
      if (s.day !== day) this.startDay(s, day);
      this.depart(s, minute, models);
      if (!models.has(s.pose.floorId)) continue;
      const model = models.get(s.pose.floorId);
      if (s.unplaced) this.place(s, model);
      if (!s.walk) this.wander(s, model);
      this.move(s, model, dt, models, player);
    }
  }

  /**
   * Starts the latest departure that is due: walking from here, or (after a clock jump, or with
   * their floor not loaded) straight there once the floor is available. Someone setting off from
   * a floor that is not loaded to one that is steps out of the stairs or elevator there.
   */
  private depart(s: WalkerState, minute: number, models: FloorModelCache): void {
    let due = s.leg;
    while (due + 1 < s.plan.length && (s.plan[due + 1]?.minute ?? Infinity) <= minute) due += 1;
    const leg = s.plan[due];
    if (due === s.leg || !leg) return;
    const late = minute - leg.minute;
    const skipped = due > s.leg + 1;
    s.leg = due;
    s.path = [];
    s.hop = undefined;
    if (skipped || late > WALK_CONFIG.snapAfterMinutes) {
      this.land(s, models);
    } else if (models.has(s.pose.floorId)) {
      this.setOff(s, models.get(s.pose.floorId), models);
    } else {
      const hop =
        leg.floorId !== s.pose.floorId && models.has(leg.floorId)
          ? this.hopFrom(s.pose.floorId, leg, models, () => 0)
          : undefined;
      if (hop?.floorId === leg.floorId) this.stepOut(s, hop, models);
      else this.land(s, models);
    }
  }

  /** Puts them on the floor of their latest departure, to be placed once it is loaded. */
  private land(s: WalkerState, models: FloorModelCache): void {
    const to = this.goal(s);
    if (to.floorId !== s.pose.floorId) {
      // Somewhere sensible to show them until their floor is loaded.
      s.pose.position = roomMiddle(toGameSpec(models.building), to) ?? s.pose.position;
      s.pose.floorId = to.floorId;
    }
    s.pose.roomId = to.spaceId;
    s.pose.moving = false;
    s.path = [];
    s.hop = undefined;
    s.unplaced = true;
  }

  /** The room of the departure under way (their own before the first). */
  private goal(s: WalkerState): SpaceRef {
    const leg = s.plan[s.leg];
    return leg ? { floorId: leg.floorId, spaceId: leg.roomId } : homeOf(s.npc);
  }

  private hopFrom(
    floorId: string,
    leg: Departure,
    models: FloorModelCache,
    walkTo: (connectorId: string) => number | undefined,
  ): Hop | undefined {
    const to = { floorId: leg.floorId, spaceId: leg.roomId };
    return nextHop(toGameSpec(models.building), floorId, to, walkTo);
  }

  /** Arrives by `hop` on a loaded floor and walks on from there. */
  private stepOut(s: WalkerState, hop: Hop, models: FloorModelCache): void {
    const model = models.get(hop.floorId);
    const zone = model.connectors.find((z) => z.connectorId === hop.connectorId);
    if (!zone) {
      this.land(s, models);
      return;
    }
    Object.assign(s.pose, {
      floorId: hop.floorId,
      position: zone.arrival,
      facing: zone.arrivalFacing,
      roomId: roomAt(model, zone.arrival)?.id ?? s.pose.roomId,
    });
    s.unplaced = false;
    this.setOff(s, model, models);
  }

  /** Back at their desk at 09:00. */
  private startDay(s: WalkerState, day: number): void {
    const c = s.npc;
    s.day = day;
    s.plan = s.walk ? departures(s.walk, homeOf(c), this.seed, c.placement.id, day) : [];
    s.leg = -1;
    s.path = [];
    s.hop = undefined;
    s.unplaced = false;
    s.pausedUntil = 0;
    s.waited = 0;
    s.strolls = 0;
    s.thing = undefined;
    s.restUntil = this.time + this.rest(s);
    Object.assign(s.pose, {
      floorId: c.placement.floorId,
      roomId: c.placement.spaceId,
      position: c.position,
      facing: c.facing,
      moving: false,
    });
  }

  /** Seconds a wanderer rests before their next stroll. */
  private rest(s: WalkerState): number {
    const away = s.thing !== undefined && s.thing.id !== OWN_SPOT;
    const { min, max } = away ? WALK_CONFIG.wanderRestS : WALK_CONFIG.homeRestS;
    const id = s.npc.placement.id;
    return min + rngFor(this.seed, id, s.day, s.strolls, "rest").next() * (max - min);
  }

  /**
   * Sends a rested wanderer from their own spot to an object of their room, and from there to one
   * more or back, by a way that stays inside the room (SCR-2663). A room with no object has them
   * stroll to any free point of it instead.
   */
  private wander(s: WalkerState, model: FloorModel): void {
    if (s.path.length > 0) {
      s.restUntil = this.time + this.rest(s);
      return;
    }
    if (this.time < s.restUntil || this.time < s.pausedUntil) return;
    s.strolls += 1;
    s.restUntil = this.time + this.rest(s);
    const home = s.npc.placement.spaceId;
    const rng = rngFor(this.seed, s.npc.placement.id, s.day, s.strolls, "wander");
    const to = this.nextStop(s, model, rng);
    if (!to) return;
    const found = this.nav(model).find(s.pose.position, to.point);
    if (found.ok && found.value.waypoints.every((p) => roomAt(model, p)?.id === home)) {
      s.thing = to.thing;
      s.path = [...found.value.waypoints];
    }
  }

  /** Where a stroll goes next, and what they will be looking at there. */
  private nextStop(
    s: WalkerState,
    model: FloorModel,
    rng: Rng,
  ): { thing: Thing; point: Vec2 } | undefined {
    const own = { thing: { id: OWN_SPOT, position: s.npc.position }, point: s.npc.position };
    const away = s.thing !== undefined && s.thing.id !== OWN_SPOT;
    if (away && rng.next() < 0.5) return own;
    const home = s.npc.placement.spaceId;
    const things = nearest(thingsIn(model, this.furnishings, home, s.day), s.npc.position).filter(
      (t) => t.id !== s.thing?.id,
    );
    const thing = things[rng.int(0, Math.max(0, things.length - 1))];
    if (thing) {
      const point = strollSpot(this.stopNav(model), home, thing, rng);
      return point && { thing, point };
    }
    if (away) return own;
    const point = stopPoint(this.stopNav(model), home, rng);
    return point && { thing: { id: "free point", position: point }, point };
  }

  /** Turns a wanderer who has arrived to the object they walked to. */
  private arrive(s: WalkerState): void {
    const p = s.pose.position;
    const to = s.thing?.position;
    if (s.walk || s.path.length > 0 || !to) return;
    if (Math.hypot(to[0] - p[0], to[1] - p[1]) < 1e-3) s.pose.facing = s.npc.facing;
    else s.pose.facing = Math.atan2(to[1] - p[1], to[0] - p[0]);
  }

  private stopNav(model: FloorModel): Navigator {
    let nav = this.stops.get(model);
    if (!nav) {
      nav = new Navigator(model, WALK_CONFIG.stopClearance);
      this.stops.set(model, nav);
    }
    return nav;
  }

  /** Where the current leg ends: a point in its room drawn for this leg. */
  private target(s: WalkerState, model: FloorModel): Vec2 | undefined {
    const leg = s.plan[s.leg];
    if (!leg) return s.npc.position;
    const rng = rngFor(this.seed, s.npc.placement.id, s.day, s.leg, "stop");
    return stopPoint(this.stopNav(model), leg.roomId, rng);
  }

  private nav(model: FloorModel): Navigator {
    let nav = this.navs.get(model);
    if (!nav) {
      nav = new Navigator(model, WALK_CONFIG.radius);
      this.navs.set(model, nav);
    }
    return nav;
  }

  /** Plans the walk from here: to the room, or to the stairs or elevator toward its floor. */
  private setOff(s: WalkerState, model: FloorModel, models: FloorModelCache): void {
    s.path = [];
    s.hop = undefined;
    s.waited = 0;
    const leg = s.plan[s.leg];
    if (!leg || leg.floorId === model.floorId) {
      const to = this.target(s, model);
      const found = to && this.nav(model).find(s.pose.position, to);
      if (found?.ok) s.path = [...found.value.waypoints];
      return;
    }
    const paths = new Map<string, readonly Vec2[]>();
    const hop = this.hopFrom(model.floorId, leg, models, (connectorId) => {
      const zone = model.connectors.find((z) => z.connectorId === connectorId);
      const found = zone && this.nav(model).find(s.pose.position, zone.arrival);
      if (!found?.ok) return undefined;
      paths.set(connectorId, found.value.waypoints);
      return found.value.lengthM;
    });
    if (!hop) return;
    s.path = [...(paths.get(hop.connectorId) ?? [])];
    s.hop = hop;
  }

  /** Puts a walker where their latest departure took them (clock jump or floor just loaded). */
  private place(s: WalkerState, model: FloorModel): void {
    s.unplaced = false;
    const at = this.target(s, model);
    if (!at) return;
    s.pose.position = at;
    s.pose.roomId = roomAt(model, at)?.id ?? s.pose.roomId;
    s.pose.moving = false;
  }

  private blocked(s: WalkerState, next: Vec2, player: WalkObstacle | undefined): boolean {
    const p = s.pose.position;
    const dir: Vec2 = [next[0] - p[0], next[1] - p[1]];
    const len = Math.hypot(dir[0], dir[1]) || 1;
    const ahead = (q: Vec2): boolean => {
      const d: Vec2 = [q[0] - p[0], q[1] - p[1]];
      const dist = Math.hypot(d[0], d[1]);
      return dist < WALK_CONFIG.yieldM && (d[0] * dir[0] + d[1] * dir[1]) / len > 0;
    };
    if (player?.floorId === s.pose.floorId && ahead(player.position)) return true;
    // Between walkers, the one with the later id gives way, so two never wait for each other.
    for (const o of this.states.values()) {
      if (o === s || !o.pose.walker || o.pose.floorId !== s.pose.floorId) continue;
      if (o.npc.placement.id < s.npc.placement.id && ahead(o.pose.position)) return true;
    }
    return false;
  }

  /** At the end of a path that leads to stairs or an elevator: to the other floor. */
  private ride(s: WalkerState, models: FloorModelCache): void {
    const hop = s.hop;
    if (!hop) return;
    s.hop = undefined;
    if (models.has(hop.floorId)) this.stepOut(s, hop, models);
    else this.land(s, models);
  }

  private move(
    s: WalkerState,
    model: FloorModel,
    dt: number,
    models: FloorModelCache,
    player?: WalkObstacle,
  ): void {
    const pose = s.pose;
    if (this.time < s.pausedUntil) {
      pose.moving = false;
      return;
    }
    if (s.path.length === 0) {
      pose.moving = false;
      this.ride(s, models);
      return;
    }
    const next = s.path[0];
    if (!next) return;
    const blocked = this.blocked(s, next, player);
    if (blocked && s.waited < WALK_CONFIG.yieldGiveUpS) {
      s.waited += dt;
      pose.moving = false;
      return;
    }
    let budget = strideSpeed(s) * dt;
    let walked = 0;
    let pos = pose.position;
    while (budget > 1e-6 && s.path.length > 0) {
      const w = s.path[0];
      if (!w) break;
      const dx = w[0] - pos[0];
      const dy = w[1] - pos[1];
      const d = Math.hypot(dx, dy);
      if (d > 1e-6) pose.facing = Math.atan2(dy, dx);
      if (d <= budget) {
        pos = w;
        s.path.shift();
        budget -= d;
        walked += d;
      } else {
        pos = [pos[0] + (dx / d) * budget, pos[1] + (dy / d) * budget];
        walked += budget;
        budget = 0;
      }
    }
    pose.position = pos;
    pose.moving = s.path.length > 0 || s.hop !== undefined;
    this.arrive(s);
    pose.phase = (pose.phase + (walked / WALK_CONFIG.strideM) * 2 * Math.PI) % (2 * Math.PI * 1000);
    // Once they stop waiting they keep going until past whoever was in the way.
    if (!blocked) s.waited = 0;
    const room = roomAt(model, pos)?.id;
    if (room !== undefined) pose.roomId = room;
  }
}
