import type { Vec2 } from "../core";
import { screenToPlanDirection } from "../render";

/** Keys held for movement. */
export interface HeldKeys {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  hurry: boolean;
}

const KEY_MAP: Record<string, keyof HeldKeys | undefined> = {
  KeyW: "up",
  ArrowUp: "up",
  KeyS: "down",
  ArrowDown: "down",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "hurry",
  ShiftRight: "hurry",
};

/**
 * Updates held keys for a key event; returns true when the key is a movement key. Shift toggles
 * between walking and running on each press (human feedback), so its release changes nothing.
 */
export function applyKey(keys: HeldKeys, code: string, down: boolean, repeat = false): boolean {
  const k = KEY_MAP[code];
  if (!k) return false;
  if (k === "hurry") {
    if (down && !repeat) keys.hurry = !keys.hurry;
  } else keys[k] = down;
  return true;
}

/** Camera-relative plan direction for the held keys (doc 07 §5). */
export function directionFor(keys: HeldKeys, yawRad: number): Vec2 {
  const up = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
  const right = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
  return screenToPlanDirection(up, right, yawRad);
}

/** Creates an empty key state. */
export function noKeys(): HeldKeys {
  return { up: false, down: false, left: false, right: false, hurry: false };
}
