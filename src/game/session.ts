import { type FpsCap, type StyleId, type Vec2 } from "../core";
import { type QualityPreset } from "../render";
import { noKeys } from "./input";
import { SessionLoop } from "./session/loop";

/**
 * Play mode: composes sim, renderer, input, minimap and HUD for one building (doc 08 §8).
 * Pauses while hidden or while Settings or a dialog is open, and resumes without a time jump.
 */
export class GameSession extends SessionLoop {
  /** Starts the frame loop. */
  start(): void {
    const frame = (now: number): void => {
      this.frameHandle = requestAnimationFrame(frame);
      if (!this.frameCap.due(now)) return;
      this.frame(now);
      this.frameCap.drawn(now, this.renderer.stats().frameMs);
      this.perf.drawn(now, this.perfKey);
      this.watchSpeed(now);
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
      /** Draw calls, triangles and frame time of the last frame. */
      renderStats: () => this.renderer.stats(),
      /**
       * Draws every door of the floor open and every room's contents, the heaviest the floor can
       * be, until the doors next change (the load test).
       */
      openAllDoors: (): number => {
        const ids = this.sim.model.geometry.doors.map((d) => d.door.id);
        this.renderer.setOpenDoors(new Set(ids));
        this.renderer.setHiddenRooms(new Set());
        return ids.length;
      },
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

  /** How fast the office runs from now on (SCR-1110). */
  setSpeed(speed: number): void {
    this.speed = speed;
  }

  /** While on, the movement keys do nothing and the ones held are let go (SCR-2360). */
  setKeysLocked(on: boolean): void {
    this.keysLocked = on;
    if (!on) return;
    Object.assign(this.keys, noKeys());
    this.holding = false;
    this.pushMoveDir();
  }

  /** Pauses or resumes the simulation (pause menu, doc 08 §2). */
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
    readonly fpsCap: FpsCap;
    readonly style: StyleId;
  }): void {
    this.renderer.setStyle(g.style);
    this.renderer.setQuality(g.quality);
    this.renderer.setLowWalls(g.lowWalls);
    this.rotationSpeed = g.cameraRotationSpeed;
    this.debug = g.perfStats;
    this.perfKey = `${g.style}/${g.quality}`;
    this.quality = g.quality;
    this.frameCap.set(g.fpsCap);
  }

  /** Compiles what the first frame draws, before the loading screen goes. */
  ready(): Promise<void> {
    return this.renderer.ready();
  }

  /** Low is the least there is, so only higher qualities are worth a notice. */
  private watchSpeed(now: number): void {
    const fps = this.slow.drawn(now);
    if (fps === undefined || this.quality === "low") return;
    // Automated browsers draw in software and are always slow: their tests ask for the notice.
    if (navigator.webdriver && !(globalThis as Record<string, unknown>).__nineToFiveSlow) return;
    this.options.onSlow?.(fps);
  }

  /** Stops the loop and frees GPU resources. */
  dispose(): void {
    cancelAnimationFrame(this.frameHandle);
    this.perf.flush();
    delete (globalThis as Record<string, unknown>).__nineToFiveE2E;
    for (const c of this.cleanups) c();
    this.renderer.dispose();
  }

  /** Resizes the canvas drawing buffer. */
  resize(width: number, height: number): void {
    this.renderer.resize(width, height, window.devicePixelRatio || 1);
  }
}
