import type { Vec2 } from "../core";

/**
 * First-person view (round-3 item 16, SCR-049). Angles are plan angles: 0 = +x (east),
 * π/2 = +z (south), so a larger angle turns right as seen from above.
 */
export const FIRST_PERSON_CONFIG = {
  /** Eye height above the floor (the character is 1.75 m tall, head center at 1.6 m). */
  eyeHeightM: 1.6,
  /** Vertical field of view in first person (third person uses CAMERA_CONFIG.fovDeg). */
  fovDeg: 70,
  /** Turn speed of A/D and the arrow keys (rad/s). */
  turnRadPerS: 2.4,
  /** Look-around per pixel of right-button (or touch) drag, before the rotation speed setting. */
  lookRadPerPx: 0.004,
  /** Highest look up from the horizon. */
  maxPitchRad: (60 * Math.PI) / 180,
  /** Furthest look down: far enough to see one's own body (SCR-2661). */
  maxPitchDownRad: (75 * Math.PI) / 180,
  /** Time constant (s) of the slow ease back to looking straight ahead while moving. */
  easeBackTimeConstant: 0.9,
  /** Time constant (s) of the heading following the body while clicking to walk. */
  followFacingTimeConstant: 0.25,
  /** Default half angle and range of the frontal view cone (for the chat cone). */
  coneHalfAngleRad: (35 * Math.PI) / 180,
  coneRangeM: 4,
} as const;

/** Movement and turning input in first person, each in −1..1. */
export interface FirstPersonInput {
  /** W / joystick up = +1, S = −1. */
  readonly forward: number;
  /** E / joystick right = +1 (right), Q = −1. */
  readonly strafe: number;
  /** D / → = +1 (turn right), A / ← = −1. */
  readonly turn: number;
}

/** What the body is doing this frame. */
export interface BodyMotion {
  readonly moving: boolean;
  /** The simulation's facing of the player. */
  readonly facing: number;
  /** The body follows a clicked path, not the keys or the joystick. */
  readonly walking?: boolean;
}

/** Wraps an angle into (−π, π]. */
function wrap(a: number): number {
  const t = (((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return t === 0 ? Math.PI : t - Math.PI;
}

/** Frame-rate independent exponential ease of `value` toward `target`. */
export function easeToward(
  value: number,
  target: number,
  timeConstant: number,
  dt: number,
): number {
  if (dt <= 0) return value;
  if (timeConstant <= 0) return target;
  return target + (value - target) * Math.exp(-dt / timeConstant);
}

/** Unit plan vector of a plan angle. */
export function planVector(angle: number): Vec2 {
  return [Math.cos(angle), Math.sin(angle)];
}

/**
 * True when `point` is in the frontal cone of someone at `origin` facing `facing`: within
 * `range` meters and within `halfAngle` of the facing (round-3 item 17 builds on this).
 */
export function inViewCone(
  origin: Vec2,
  facing: number,
  point: Vec2,
  halfAngle: number = FIRST_PERSON_CONFIG.coneHalfAngleRad,
  range: number = FIRST_PERSON_CONFIG.coneRangeM,
): boolean {
  const dx = point[0] - origin[0];
  const dz = point[1] - origin[1];
  const d = Math.hypot(dx, dz);
  if (d > range) return false;
  if (d < 1e-9) return true;
  return Math.abs(wrap(Math.atan2(dz, dx) - facing)) <= halfAngle;
}

/**
 * The first-person camera's state: a heading the player steers, plus a look-around offset
 * (right-button drag, up and down only) that eases back to level while the body moves.
 * Dragging sideways turns the heading, and the body with it.
 */
export class FirstPersonView {
  /** Where the player faces (plan angle). Movement keys move relative to it. */
  heading: number;
  /**
   * Sideways look-around offset from the heading. Always 0 since round-3b: looking around turns
   * the body (the heading) so the chat cone always faces the view.
   */
  lookYaw = 0;
  /** Look up (positive) or down from the horizon. */
  lookPitch = 0;
  /** The look-around is being dragged: it does not ease back meanwhile. */
  looking = false;
  /**
   * The body is still under the keys or the joystick, coasting to a stop included: it then keeps
   * facing the heading, however it moves (strafing, backing up).
   */
  driven = false;

  constructor(facing: number) {
    this.heading = wrap(facing);
  }

  /** A right-button or touch drag of `dx`, `dy` pixels (already scaled by the speed setting). */
  look(dxPx: number, dyPx: number): void {
    const k = FIRST_PERSON_CONFIG.lookRadPerPx;
    const max = FIRST_PERSON_CONFIG.maxPitchRad;
    this.heading = wrap(this.heading + dxPx * k);
    const down = FIRST_PERSON_CONFIG.maxPitchDownRad;
    this.lookPitch = Math.max(-down, Math.min(max, this.lookPitch - dyPx * k));
  }

  /** Camera reset: look straight ahead of the character, level with the horizon. */
  reset(): void {
    this.lookYaw = 0;
    this.lookPitch = 0;
  }

  /**
   * Advances one frame. Turning input steers the heading. With no movement input but a moving
   * body (click to walk), the heading follows the body. While moving and not dragging, the
   * look-around eases back.
   */
  update(dt: number, input: FirstPersonInput, body: BodyMotion): void {
    if (dt <= 0) return;
    const steering = input.forward !== 0 || input.strafe !== 0 || input.turn !== 0;
    this.heading = wrap(this.heading + clamp1(input.turn) * FIRST_PERSON_CONFIG.turnRadPerS * dt);
    if (steering) this.driven = true;
    else if (body.walking === true || !body.moving) this.driven = false;
    if (!this.driven && body.moving) {
      const diff = wrap(body.facing - this.heading);
      const eased = easeToward(0, diff, FIRST_PERSON_CONFIG.followFacingTimeConstant, dt);
      this.heading = wrap(this.heading + eased);
    }
    const moving = body.moving || input.forward !== 0 || input.strafe !== 0;
    if (moving && !this.looking) {
      const tc = FIRST_PERSON_CONFIG.easeBackTimeConstant;
      this.lookYaw = easeToward(this.lookYaw, 0, tc, dt);
      this.lookPitch = easeToward(this.lookPitch, 0, tc, dt);
      if (Math.abs(this.lookYaw) < 1e-4) this.lookYaw = 0;
      if (Math.abs(this.lookPitch) < 1e-4) this.lookPitch = 0;
    }
  }

  /** Plan direction to walk for the input (unit, or [0, 0] when none). */
  moveDir(input: FirstPersonInput): Vec2 {
    const f = planVector(this.heading);
    const r: Vec2 = [-f[1], f[0]];
    const fw = clamp1(input.forward);
    const st = clamp1(input.strafe);
    const x = f[0] * fw + r[0] * st;
    const z = f[1] * fw + r[1] * st;
    const len = Math.hypot(x, z);
    return len < 1e-9 ? [0, 0] : [x / len, z / len];
  }

  /** Plan angle the camera looks along. */
  viewYaw(): number {
    return wrap(this.heading + this.lookYaw);
  }
}

function clamp1(v: number): number {
  return Math.max(-1, Math.min(1, v));
}
