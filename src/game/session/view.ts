import { type Vec2 } from "../../core";
import { NEUTRAL_COLOR } from "../../workweek";
import {
  FIRST_PERSON_CONFIG,
  FirstPersonView,
  inViewCone,
  planVector,
  type FirstPersonInput,
} from "../first-person";
import { firstPersonInput } from "../input";
import { type FirstPersonCamera, type NpcBadge, type OverheadMark } from "../../render";
import { goalIds } from "../map-info";
import { type ChatSpot } from "../chat";
import { SessionInput } from "./input";
import { type SessionSound, type ViewCone } from "./types";

/** First-person view, cone of sight, marks and speech bubbles. */
export abstract class SessionView extends SessionInput {
  protected cue(cue: Extract<SessionSound, { t: "cue" }>["cue"]): void {
    this.options.onSound?.({ t: "cue", cue });
  }

  /** Where a walk under way ends and the path still ahead, for the target ring and dotted line. */
  protected walkAhead(): { marker: Vec2 | undefined; route: readonly Vec2[] } {
    const path = this.sim.entities.path.get(this.sim.player);
    if (!path) return { marker: undefined, route: [] };
    const ahead = path.waypoints.slice(path.index);
    return {
      marker: ahead[ahead.length - 1],
      route: [this.sim.playerTransform().pos, ...ahead],
    };
  }

  /** The player's arrow and face, as the run has them now. */
  protected paintPlayer(): void {
    this.renderer.setPlayerColor(this.options.playerColor?.() ?? NEUTRAL_COLOR);
    this.renderer.setPlayerMood(this.options.playerMood?.() ?? "neutral");
  }

  /**
   * Eases the camera back to its default angle (the reset camera button). In first person it
   * looks straight ahead of the character, level with the horizon.
   */
  resetCamera(): void {
    if (this.fp) this.fp.reset();
    else this.renderer.resetView();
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
    return {
      floorId: t.floorId,
      origin: t.pos,
      facing,
      direction: planVector(facing),
      halfAngle,
      range,
      contains: (p: Vec2) => inViewCone(t.pos, facing, p, halfAngle, range),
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

  protected fpInput(): FirstPersonInput {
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

  protected updateFirstPerson(dt: number): void {
    if (!this.fp) return;
    const t = this.sim.playerTransform();
    const moving = this.sim.entities.motion.get(this.sim.player);
    const speed = moving ? Math.hypot(moving.vel[0], moving.vel[1]) : 0;
    const walking = this.sim.entities.path.has(this.sim.player);
    this.fp.update(dt, this.fpInput(), { moving: speed > 0.05, facing: t.facing, walking });
    // Strafing and backing up move the body without turning it (SCR-1958).
    if (speed <= 0.05 || this.fp.driven) this.sim.setPlayerFacing(this.fp.heading);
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

  /** An NPC's figure cheers or slumps (SCR-2300). */
  react(npcId: string, kind: "cheer" | "slump"): void {
    this.renderer.react(npcId, kind);
  }

  /** Shows (or hides) the flashing chat triangle in front of the player (round-3 item 17). */
  setChatAim(on: boolean): void {
    this.chatAim = on;
    if (!on) this.renderer.setChatCone(undefined);
  }

  /** Floor, room and position of the player, for chat. */
  chatSpot(): ChatSpot {
    const t = this.sim.playerTransform();
    return { floorId: t.floorId, roomId: this.sim.currentRoom()?.id, pos: t.pos };
  }
}
