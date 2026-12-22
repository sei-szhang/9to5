import * as THREE from "three";
import type { Vec2 } from "../core";

/** The ground triangle chat aims with: where it starts, which way it points, how wide and far. */
export interface ChatConeShape {
  readonly origin: Vec2;
  readonly facing: number;
  readonly halfAngle: number;
  readonly range: number;
}

/** Height of the chat triangle above the floor, over the decals and floor pictures. */
const LIFT_M = 0.03;
/** Thin triangles from the player out to the arc. */
const STEPS = 8;

/**
 * Lays the chat triangle for `c` into `geometry` (SCR-051). The bounding sphere is recomputed with
 * every shape: three.js keeps the first one, and would stop drawing the triangle once the player
 * walked far enough that the first place left the screen (SCR-642).
 */
export function shapeChatCone(
  geometry: THREE.BufferGeometry,
  c: ChatConeShape,
  elevation: number,
): void {
  // A fan, so the edge matches the cone test.
  const pts: number[] = [];
  const y = elevation + LIFT_M;
  for (let i = 0; i < STEPS; i += 1) {
    const a0 = c.facing - c.halfAngle + (2 * c.halfAngle * i) / STEPS;
    const a1 = c.facing - c.halfAngle + (2 * c.halfAngle * (i + 1)) / STEPS;
    pts.push(
      c.origin[0],
      y,
      c.origin[1],
      c.origin[0] + Math.cos(a0) * c.range,
      y,
      c.origin[1] + Math.sin(a0) * c.range,
      c.origin[0] + Math.cos(a1) * c.range,
      y,
      c.origin[1] + Math.sin(a1) * c.range,
    );
  }
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  geometry.computeBoundingSphere();
}
