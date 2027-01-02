import { atStation, onStation } from "../computer";
import { encounterAccess, landingKey } from "../access-map";
import { CellFlag, type Vec2 } from "../../core";
import { inRoom, roomAt, roomLine, type ConnectorZone } from "../../world";
import { drawMinimapBase, drawMinimapPlayer, minimapTransform, toMinimap } from "../../render";
import { drawMarkers, drawOffFloorGoals, goalDirections } from "../discovery";
import { SessionMap } from "./map";
import { type HudState } from "./types";

/** The frame loop, the HUD and the minimap. */
export abstract class SessionLoop extends SessionMap {
  protected frame(now: number): void {
    if (!this.sim.choice) this.choiceAnswered = false;
    this.followRoute();
    const night = this.updateNight(now);
    const blocked = this.isBlocked(night);
    let ran = 0;
    if (blocked) {
      this.loop.resume();
    } else {
      this.continueHold(now);
      const t0 = performance.now();
      const { steps, alpha } = this.loop.frame(now, this.speed);
      this.alpha = alpha;
      if (steps > 0) this.tickMs = (performance.now() - t0) / steps;
      ran = steps / this.sim.config.tickHz;
      this.stepWalkers(ran);
      this.checkGreetings();
      this.checkPeerGreetings();
      this.checkSightings();
      this.checkRoom();
    }
    this.syncFloor();
    this.syncDoors();
    if (this.options.access) encounterAccess(this.discovery, this.options.access, this.sim);
    this.countWalk(ran);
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
    this.lightHour();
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

  /** The world is lit for the time on the clock (SCR-2290). */
  private lightHour(): void {
    const still = this.options.daylight === false;
    this.renderer.setTimeOfDay(still ? undefined : this.clock()?.minute);
  }

  /** True when the player at `p` (current floor) can use the computer station. */
  protected atStation(p: Vec2): boolean {
    const s = this.station;
    const model = this.sim.model;
    if (s?.floorId !== model.floorId || !atStation(s, p)) return false;
    return inRoom(model, p, roomAt(model, s.position)?.id);
  }

  /** True when a click at `p` (current floor) is on the station. */
  protected onStation(p: Vec2): boolean {
    const s = this.station;
    return s?.floorId === this.sim.model.floorId && onStation(s, p);
  }

  private frameDt(now: number): number {
    const dt = this.lastFrame === undefined ? 0 : Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    return dt;
  }

  protected hud(near: ConnectorZone | undefined): HudState {
    const room = this.sim.currentRoom();
    const roomLabel = room ? roomLine(room.label, room.name) || undefined : undefined;
    const stats = this.renderer.stats();
    return {
      floorName: this.sim.model.name,
      roomLabel,
      hint: this.hintTarget(near)?.label,
      choice: this.sim.choice,
      fade: Math.max(this.sim.fade(), this.nightFade),
      warp: this.warps,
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

  protected syncFloor(): void {
    const model = this.sim.model;
    if (model.floorId === this.loadedFloor) return;
    this.loadedFloor = model.floorId;
    this.options.onSound?.({ t: "floor", floorId: model.floorId });
    this.discovery.visitFloor(model.floorId);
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
}

/** Names of the set cell flags (F3 overlay). */
function describeFlags(flags: number): string {
  const names = Object.entries(CellFlag)
    .filter(([, bit]) => (flags & bit) !== 0)
    .map(([name]) => name.toLowerCase());
  return names.length > 0 ? names.join(", ") : "none";
}
