/** Which drawing pass a style needs at a quality preset. */
import type * as THREE from "three";
import type { StyleId } from "../../core";
import { GlowPass } from "./glow";
import { InkPass, type FramePass } from "./ink";

/**
 * Pixel is its pass, so it keeps it on Low; the other styles drop theirs there. Lifelike and
 * Toybox draw straight to the screen.
 */
export function stylePass(
  renderer: THREE.WebGLRenderer,
  style: StyleId,
  low: boolean,
): FramePass | undefined {
  if (style === "pixel") return new InkPass(renderer, style);
  if (low) return undefined;
  if (style === "comic" || style === "sketch" || style === "noir" || style === "papercraft")
    return new InkPass(renderer, style);
  if (style === "storybook" || style === "cyber") return new GlowPass(renderer, style);
  return undefined;
}
