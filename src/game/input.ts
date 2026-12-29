import type { Vec2 } from "../core";
import { screenToPlanDirection } from "../render";
import type { FirstPersonInput } from "./first-person";
import { KEYS } from "./keybindings";

/** Keys held for movement. */
export interface HeldKeys {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  /** Q: strafe left in first person (SCR-049). */
  strafeLeft: boolean;
  /** E: strafe right in first person. */
  strafeRight: boolean;
}

const KEY_MAP: Record<string, keyof HeldKeys | undefined> = {};
for (const action of [
  "moveUp",
  "moveDown",
  "moveLeft",
  "moveRight",
  "strafeLeft",
  "strafeRight",
] as const) {
  const held: keyof HeldKeys =
    action === "moveUp"
      ? "up"
      : action === "moveDown"
        ? "down"
        : action === "moveLeft"
          ? "left"
          : action === "moveRight"
            ? "right"
            : action;
  for (const code of KEYS[action]) KEY_MAP[code] = held;
}

/**
 * Updates held keys for a key event; returns true when the key is a movement key. The player
 * always runs (SCR-034), so there is no walk/run key.
 */
export function applyKey(
  keys: HeldKeys,
  code: string,
  down: boolean,
  firstPerson = false,
): boolean {
  const k = KEY_MAP[code];
  if (!k) return false;
  // Q and E only strafe in first person; in third person they are not movement keys.
  if (!firstPerson && (k === "strafeLeft" || k === "strafeRight")) {
    if (!down) keys[k] = false;
    return false;
  }
  keys[k] = down;
  return true;
}

/** Camera-relative plan direction for the held keys (doc 07 §5). */
export function directionFor(keys: HeldKeys, yawRad: number): Vec2 {
  const up = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
  const right = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  return screenToPlanDirection(up, right, yawRad);
}

/**
 * First-person input for the held keys (SCR-049): W/S move, A/D (and ←/→) turn, Q/E strafe.
 * `joystick` adds the touch joystick (x right, y up, each −1..1): up moves, sideways steps sideways (SCR-2472).
 */
export function firstPersonInput(keys: HeldKeys, joystick: Vec2 = [0, 0]): FirstPersonInput {
  const clamp = (v: number): number => Math.max(-1, Math.min(1, v));
  return {
    forward: clamp((keys.up ? 1 : 0) - (keys.down ? 1 : 0) + joystick[1]),
    strafe: clamp((keys.strafeRight ? 1 : 0) - (keys.strafeLeft ? 1 : 0) + joystick[0]),
    turn: (keys.right ? 1 : 0) - (keys.left ? 1 : 0),
  };
}

/** Creates an empty key state. */
export function noKeys(): HeldKeys {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    strafeLeft: false,
    strafeRight: false,
  };
}
