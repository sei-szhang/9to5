/**
 * The rendering style in force. One renderer draws at a time, and the canvas painters are called
 * from many places, so the choice is module state the renderer sets.
 */
import type { StyleId } from "../../core";
import { LIFELIKE_SKIN, TOYBOX_SKIN, type Skin } from "./skin";

let current: StyleId = "lifelike";

/** Chooses the style everything is drawn in from now on. */
export function setStyleId(id: StyleId): void {
  current = id;
}

/** The style in force. */
export function styleId(): StyleId {
  return current;
}

/** How the style in force draws the details. */
export function skin(): Skin {
  return current === "lifelike" ? LIFELIKE_SKIN : TOYBOX_SKIN;
}
