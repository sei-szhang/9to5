/**
 * The rendering style in force. One renderer draws at a time, and the canvas painters are called
 * from many places, so the choice is module state the renderer sets.
 */
import type { StyleId } from "../../core";
import {
  COMIC_SKIN,
  CYBER_SKIN,
  LIFELIKE_SKIN,
  NOIR_SKIN,
  PAPERCRAFT_SKIN,
  PIXEL_SKIN,
  SKETCH_SKIN,
  STORYBOOK_SKIN,
  TOYBOX_SKIN,
  type Skin,
} from "./skin";

const SKINS: Readonly<Record<StyleId, Skin>> = {
  lifelike: LIFELIKE_SKIN,
  comic: COMIC_SKIN,
  pixel: PIXEL_SKIN,
  storybook: STORYBOOK_SKIN,
  sketch: SKETCH_SKIN,
  noir: NOIR_SKIN,
  papercraft: PAPERCRAFT_SKIN,
  cyber: CYBER_SKIN,
  toybox: TOYBOX_SKIN,
};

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
  return SKINS[current];
}
