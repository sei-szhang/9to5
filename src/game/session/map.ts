import { computerTeleport, type ComputerTeleport } from "../computer-teleport";
import { jumpSpot, restoreWorld, treasureMarkers, useTeleportCommand } from "../perks-in-play";
import { type MapMarker } from "../discovery";
import {
  goalMarkers,
  mapMarkers,
  mapSources,
  type MapCommand,
  type MapSources,
  type SessionPerks,
} from "../map-info";
import { SPOT_USE_M, type Spot } from "../workweek-scene";
import { knownFloorAccess } from "../access-map";
import { onDay, type Vec2 } from "../../core";
import { Navigator, inRoom } from "../../world";
import { standSpot } from "../stand-spot";
import { SessionDay } from "./day";
import { type SessionOptions } from "./types";

/** A jump longer than this within one frame is a teleport, not walking (meters). */
const MAX_STEP_M = 2;
/** A player who moved less than this in a frame stood still. */
const STILL_M = 0.001;

/** Discovery, the maps and what is near the player. */
export abstract class SessionMap extends SessionDay {
  /** Adds the distance walked since the last frame and the room entered (scorecard). */
  /** Counts the way walked and, of the `ran` seconds of the clock, those spent standing still. */
  protected countWalk(ran: number): void {
    const stats = this.options.stats;
    if (!stats) return;
    const t = this.sim.playerTransform();
    const from = this.walkedFrom;
    // A floor change or a respawn moves the player without walking.
    const d =
      from?.floorId === t.floorId
        ? Math.hypot(t.pos[0] - from.pos[0], t.pos[1] - from.pos[1])
        : undefined;
    if (d !== undefined && d < MAX_STEP_M) stats.walk(d);
    // On stairs or in an elevator the player is on the way, though not moving.
    if (ran > 0)
      stats.pass(ran, d !== undefined && d < STILL_M && this.sim.transition.phase === "idle");
    this.walkedFrom = { floorId: t.floorId, pos: [t.pos[0], t.pos[1]] };
    this.countRoom();
  }

  protected countRoom(): void {
    const room = this.sim.currentRoom()?.id;
    if (room === undefined) return;
    const key = `${this.sim.model.floorId}/${room}`;
    if (key === this.countedRoom) return;
    this.countedRoom = key;
    this.options.stats?.enteredRoom(key);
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
    const { access } = this.options;
    return mapMarkers(this.discovery, access, markers, model, this.day, goals, this.at(floorId));
  }

  /** Where the player stands, if on `floorId`. */
  private at(floorId: string): Vec2 | undefined {
    return floorId === this.sim.model.floorId ? this.sim.playerTransform().pos : undefined;
  }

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
      playerPos: this.at(floorId),
      discovery: this.discovery,
      access: this.options.access,
      markers: [
        ...(scene?.markers ?? []),
        ...treasureMarkers(this.options.perks, this.lyingCollectibles()),
      ],
      perks: this.options.perks,
      words: scene?.words,
      testing: this.options.testing,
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

  /** Networker: jumps to beside an NPC and faces them (SCR-1750). */
  teleportToNpc(id: string): void {
    const npc = this.options.scene?.spots.find((s) => s.id === id);
    if (!npc) return;
    this.options.onManual?.();
    // Beside them: a walker's approach point, and that of many others, is where they stand.
    const model = this.models.get(npc.floorId);
    const nav = new Navigator(model, this.sim.config.playerRadius);
    const from =
      npc.floorId === this.sim.model.floorId ? this.sim.playerTransform().pos : npc.approach;
    const beside = standSpot(
      from,
      npc,
      SPOT_USE_M,
      (p) => nav.canStand(p) && inRoom(model, p, npc.roomId),
    );
    const to = useTeleportCommand(
      { teleport: "networker", floorId: npc.floorId, target: beside ?? npc.approach },
      {
        perks: this.options.perks,
        models: this.models,
        radius: this.sim.config.playerRadius,
        start: this.spawn,
        facing: this.playerFacing(),
      },
    );
    if (!to) return;
    this.teleportTo(to);
    this.facePoint(npc.position);
  }

  /** From the mail icon: walks back to the computer, across floors (SCR-2494). */
  walkToComputer(): void {
    const computer = this.computer;
    if (!computer) return;
    this.options.onManual?.();
    this.walkUpTo(computer);
  }

  /** How the computer can be teleported to from where the player is (SCR-1910). */
  computerTeleport(): ComputerTeleport | undefined {
    const perks = this.options.perks;
    return perks && computerTeleport(perks, this.sim.model.floorId === this.spawn.floorId);
  }

  /** From the mail icon: jumps to the day's start, by the computer (SCR-1782). */
  teleportToComputer(): void {
    const teleport = this.computerTeleport()?.perk;
    if (!teleport) return;
    this.options.onManual?.();
    const to = useTeleportCommand(
      { teleport, floorId: this.spawn.floorId, target: this.spawn.position },
      {
        perks: this.options.perks,
        models: this.models,
        radius: this.sim.config.playerRadius,
        start: this.spawn,
        facing: this.playerFacing(),
      },
    );
    if (to) this.teleportTo(to);
  }

  /** Runs a map popup's command: walks there, by the named stairs or elevator if it is here. */
  runMapCommand(c: MapCommand): void {
    this.options.onManual?.();
    if (c.jump) {
      const spot = jumpSpot(c, this.models, this.sim.config.playerRadius, this.playerFacing());
      if (spot) this.teleportTo(spot);
      return;
    }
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

  /** True once the player has been on the floor: its map can be shown (SCR-350). */
  floorDiscovered(floorId: string): boolean {
    const here = floorId === this.sim.model.floorId;
    return here || this.options.testing === true || this.discovery.visitedFloor(floorId);
  }

  /** The nearest NPC the player can use from where they stand: in reach and in their room. */
  protected spotInReach(): Spot | undefined {
    const pos = this.sim.playerTransform().pos;
    return this.spotNear(pos, SPOT_USE_M, (s) => inRoom(this.sim.model, pos, s.roomId));
  }

  /** The nearest thing the player can use from where they stand, likewise. */
  protected pickupInReach(): Spot | undefined {
    const pos = this.sim.playerTransform().pos;
    return this.pickupNear(pos, SPOT_USE_M, (s) => inRoom(this.sim.model, pos, s.roomId));
  }

  /** The nearest pickup within `radius` of `p` on the current floor. */
  protected pickupNear(p: Vec2, radius: number, accept?: (s: Spot) => boolean): Spot | undefined {
    let best: { spot: Spot; d: number } | undefined;
    const { pickups = [], readables = [] } = this.options.scene ?? {};
    const hidden = this.lyingCollectibles();
    const room = (spot: Spot): boolean => {
      // A picture is looked at from its own room, not through the wall behind it.
      const ownRoom = readables.includes(spot) || hidden.some((h) => h === spot);
      return !ownRoom || inRoom(this.sim.model, p, spot.roomId);
    };
    const left = pickups.filter((s) => !this.options.collected?.(s.id));
    for (const spot of [...left, ...readables, ...hidden]) {
      if (spot.floorId !== this.sim.model.floorId || !onDay(spot.days, this.day)) continue;
      if (!room(spot) || (accept && !accept(spot))) continue;
      const d = Math.hypot(p[0] - spot.position[0], p[1] - spot.position[1]);
      if (d <= radius && (!best || d < best.d)) best = { spot, d };
    }
    return best?.spot;
  }

  /** The collectibles still lying where they were put. */
  protected lyingCollectibles(): readonly Spot[] {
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

  /** Tells the run when the player steps into another room (SCR-190). */
  protected checkRoom(): void {
    const onEnter = this.options.onEnterRoom;
    if (!onEnter) return;
    const room = this.sim.currentRoom()?.id;
    const key = room === undefined ? undefined : `${this.sim.model.floorId}/${room}`;
    if (key === this.lastRoom) return;
    this.lastRoom = key;
    if (room !== undefined) onEnter(this.sim.model.floorId, room);
  }

  /** Whether a click on an NPC talks from where the player stands. */
  protected withinTalk(spot: Spot): boolean {
    return this.spotInReach() === spot;
  }

  /** The nearest spot (NPC) within `radius` of `p` on the current floor. */
  protected spotNear(p: Vec2, radius: number, accept?: (s: Spot) => boolean): Spot | undefined {
    let best: { spot: Spot; d: number } | undefined;
    for (const spot of this.options.scene?.spots ?? []) {
      if (spot.floorId !== this.sim.model.floorId) continue;
      const d = Math.hypot(p[0] - spot.position[0], p[1] - spot.position[1]);
      if (d <= radius && (!best || d < best.d) && (accept?.(spot) ?? true)) best = { spot, d };
    }
    return best?.spot;
  }
}
