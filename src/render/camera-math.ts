import type { Vec2 } from "../core";

/** Camera defaults (doc 07 §5, ADR-011). */
export const CAMERA_CONFIG = {
  fovDeg: 30,
  yawDeg: 45,
  pitchDeg: 55,
  /** Start and reset about halfway in, so a room mostly fills the view (SCR-2432). */
  distance: 22,
  minDistance: 12,
  maxDistance: 34,
  followTimeConstant: 0.15,
  lookAhead: 1.0,
  /** Time constant (s) of the look-ahead offset: slower than the follow spring (issue #37). */
  lookAheadTimeConstant: 0.6,
  zoomTimeConstant: 0.12,
  /** Yaw change per pixel of right-button drag (SCR-019). */
  rotateRadPerPx: 0.008,
  /** Time constant of the eased return to the default yaw (Home). */
  yawTimeConstant: 0.12,
} as const;

/** Wraps an angle into (−π, π]. */
export function wrapAngle(a: number): number {
  const t = (((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return t === 0 ? Math.PI : t - Math.PI;
}

/**
 * Yaw after a right-button drag of `dxPx` screen pixels (SCR-019): dragging right turns the view
 * to the right, as if the scene were grabbed and pulled the other way.
 */
export function yawAfterDrag(yawRad: number, dxPx: number): number {
  return wrapAngle(yawRad + dxPx * CAMERA_CONFIG.rotateRadPerPx);
}

/** Offset from the target to the camera for a yaw, pitch and distance (y up). */
export function cameraOffset(
  yawRad: number,
  pitchRad: number,
  distance: number,
): [number, number, number] {
  const h = Math.cos(pitchRad) * distance;
  return [Math.sin(yawRad) * h, Math.sin(pitchRad) * distance, Math.cos(yawRad) * h];
}

/**
 * Plan direction for a screen-relative input (doc 07 §5): `up` = W, `right` = D. W maps to
 * (−sin yaw, −cos yaw).
 */
export function screenToPlanDirection(up: number, right: number, yawRad: number): Vec2 {
  const fx = -Math.sin(yawRad);
  const fz = -Math.cos(yawRad);
  // Right is forward turned 90° clockwise seen from above: (−fz, fx)… in plan (x east, z south).
  const rx = -fz;
  const rz = fx;
  const x = fx * up + rx * right;
  const z = fz * up + rz * right;
  const len = Math.hypot(x, z);
  return len < 1e-9 ? [0, 0] : [x / len, z / len];
}

/**
 * Critically damped spring step toward `target` (doc 07 §5: time constant 0.15 s). Returns the
 * new value and velocity. Frame-rate independent.
 */
export function springStep(
  value: number,
  velocity: number,
  target: number,
  timeConstant: number,
  dt: number,
): [number, number] {
  const omega = 2 / timeConstant;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = value - target;
  const temp = (velocity + omega * change) * dt;
  const newVelocity = (velocity - omega * temp) * exp;
  return [target + (change + temp) * exp, newVelocity];
}

/** Intersection of a ray with the horizontal plane y = h, or undefined if parallel or behind. */
export function rayPlaneY(
  origin: readonly [number, number, number],
  dir: readonly [number, number, number],
  h: number,
): Vec2 | undefined {
  if (Math.abs(dir[1]) < 1e-9) return undefined;
  const t = (h - origin[1]) / dir[1];
  if (t < 0) return undefined;
  return [origin[0] + dir[0] * t, origin[2] + dir[2] * t];
}

/** Interpolates angles along the shorter arc. */
export function lerpAngle(a: number, b: number, t: number): number {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * t;
}

/** Camera yaw that looks along a plan facing (0 = +x, π/2 = +z), so the camera sits behind it. */
export function lockedYaw(facing: number): number {
  return Math.atan2(-Math.cos(facing), -Math.sin(facing));
}
