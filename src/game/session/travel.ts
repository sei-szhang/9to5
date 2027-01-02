import { SPOT_USE_M, type Spot } from "../workweek-scene";
import type { knownFloorAccess } from "../access-map";
import { type Vec2 } from "../../core";
import { inRoom, roomAt, type ConnectorZone, type FloorModel } from "../../world";
import { standSpot } from "../stand-spot";
import { nextLeg, type RouteLeg } from "../floor-map";
import { SessionState, type Route, type Thing } from "./state";
import { type MapView } from "./types";

/** How close (m) a click must land to an NPC to pick them. */
const SPOT_CLICK_M = 0.8;

/** How near a click on an object must be to a pickup's center. */
const PICKUP_CLICK_M = 1.0;

/** Radius of the ring shown around the stairs icon in reach, and of the icon itself (m). */
const CONNECTOR_RING_M = 1.1;

const CONNECTOR_ICON_M = 0.85;

/** Walking: clicks, routes across floors and facing what was walked to. */
export abstract class SessionTravel extends SessionState {
  /** Implemented in the map layer. */
  protected abstract lyingCollectibles(): readonly Spot[];
  /** Implemented in the map layer. */
  abstract floorAccess(floorId: string): ReturnType<typeof knownFloorAccess>;
  /** Implemented in the map layer. */
  protected abstract spotNear(p: Vec2, radius: number): Spot | undefined;
  /** Implemented in the loop layer. */
  protected abstract atStation(p: Vec2): boolean;
  /** Implemented in the loop layer. */
  protected abstract onStation(p: Vec2): boolean;
  /** Implemented in the map layer. */
  protected abstract pickupNear(p: Vec2, radius: number): Spot | undefined;
  /** Implemented in the map layer. */
  protected abstract pickupInReach(): Spot | undefined;
  /** Implemented in the input layer. */
  abstract get walking(): boolean;
  /** Implemented in the session layer. */
  abstract chooseFloor(floorId: string | undefined): void;
  /** Implemented in the map layer. */
  protected abstract withinTalk(spot: Spot): boolean;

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
  protected turnTo(thing: Thing): void {
    this.route = undefined;
    this.toFace = undefined;
    this.sim.stopPlayer();
    this.facePoint(thing.position);
  }

  private inFrontOf(thing: Thing): Vec2 {
    const { nav, model } = this.sim;
    const canUseFrom = (p: Vec2): boolean => nav.canStand(p) && inRoom(model, p, thing.roomId);
    return (
      standSpot(this.sim.playerTransform().pos, thing, SPOT_USE_M, canUseFrom) ??
      nav.nearestStandable(thing.approach, SPOT_USE_M) ??
      thing.approach
    );
  }

  /** The turn that ends a walk up to something, once the player has come to a stop. */
  protected settleFacing(): void {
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

  protected get computer(): Thing | undefined {
    if (!this.station) return undefined;
    const { floorId, position } = this.station;
    const approach = this.options.scene?.spawn.position ?? position;
    const roomId = roomAt(this.models.get(floorId), position)?.id;
    return { floorId, position, approach, ...(roomId !== undefined ? { roomId } : {}) };
  }

  /** The usable thing whose map symbol stands at `p` of a floor. */
  protected thingAt(floorId: string, p: Vec2): Thing | undefined {
    const { spots = [], pickups = [], readables = [] } = this.options.scene ?? {};
    const all = [
      ...(this.computer ? [this.computer] : []),
      ...spots,
      ...pickups.filter((s) => !this.options.collected?.(s.id)),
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

  protected followLeg(floorId: string, target: Vec2, leg: RouteLeg, thing?: Thing): void {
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
  protected followRoute(): void {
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

  /**
   * A click walks there (a click on a connector badge also uses it); a click on the computer
   * within reach opens it. Returns true when the computer opened.
   */
  protected clickAt(clientX: number, clientY: number): boolean {
    const rect = this.options.canvas.getBoundingClientRect();
    const picked = this.renderer.pick(clientX - rect.left, clientY - rect.top);
    const hit = picked.floorPoint;
    if (!hit) return false;
    this.options.onManual?.();
    const computer = this.computer;
    if (computer && picked.objectPoint && this.onStation(picked.objectPoint)) {
      // Only within reach (issue #2 feedback); from afar a click walks toward the desk.
      if (this.atStation(this.sim.playerTransform().pos)) {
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
    this.route = undefined;
    this.moveTo(hit, picked.objectPoint !== undefined);
    return false;
  }

  /** A click on a pickup uses it within reach and walks up to it otherwise (SCR-190). */
  protected clickPickup(pickup: Spot): boolean {
    this.route = undefined;
    if (this.pickupInReach() === pickup) {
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
  protected clickSpot(spot: Spot): boolean {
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
  protected moveTo(target: Vec2, allowInteract: boolean): void {
    this.toFace = undefined;
    const zone = allowInteract ? this.connectorAt(target) : undefined;
    this.queue.push(
      zone
        ? { t: "MoveTo", tick: this.sim.tick, target: zone.spot, interact: zone.connectorId }
        : { t: "MoveTo", tick: this.sim.tick, target },
    );
  }

  protected continueHold(now: number): void {
    if (!this.holding || now - this.lastHoldMs < 200 || !this.cursorScreen) return;
    this.lastHoldMs = now;
    const rect = this.options.canvas.getBoundingClientRect();
    const hit = this.renderer.pick(
      this.cursorScreen[0] - rect.left,
      this.cursorScreen[1] - rect.top,
    ).floorPoint;
    if (hit) this.moveTo(hit, false);
  }
}
