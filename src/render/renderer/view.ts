import {
  CAMERA_CONFIG,
  cameraOffset,
  lerpAngle,
  lockedYaw,
  springStep,
  wrapAngle,
  yawAfterDrag,
} from "../camera-math";
import { type Vec2 } from "../../core";
import * as THREE from "three";
import { CUTAWAY_CONFIG, animateCuts, cutTargets } from "../cutaway";
import { type FirstPersonCamera, type QualityPreset, type RenderStats } from "./types";
import { RendererFloor } from "./floor";
import { THIRD_PERSON_NEAR_M } from "./state";

/** Near plane of the first-person camera, so walls right in front of the eye still show. */
const FIRST_PERSON_NEAR_M = 0.05;

const PIXEL_RATIO_CAP: Record<QualityPreset, number> = { low: 1, medium: 1.5, high: 2 };

/** Low draws below the screen's resolution, so it differs even on a 1× screen. */
const LOW_RESOLUTION_SCALE = 0.75;

/** Device pixels drawn per CSS pixel for a quality preset on a screen. */
export function renderPixelRatio(quality: QualityPreset, devicePixelRatio: number): number {
  const ratio = Math.min(devicePixelRatio, PIXEL_RATIO_CAP[quality]);
  return quality === "low" ? ratio * LOW_RESOLUTION_SCALE : ratio;
}

/** Camera, zoom, first person and wall cutaways. */
export abstract class RendererView extends RendererFloor {
  /** Implemented in the main layer. */
  protected abstract showWalls(): void;

  zoomBy(steps: number): void {
    this.targetDistance = Math.max(
      CAMERA_CONFIG.minDistance,
      Math.min(CAMERA_CONFIG.maxDistance, this.targetDistance * Math.pow(1.1, steps)),
    );
  }

  screenOf(plan: Vec2, heightM: number): Vec2 | undefined {
    this.camera.updateMatrixWorld();
    const v = new THREE.Vector3(plan[0], this.elevation + heightM, plan[1]).project(this.camera);
    if (v.z > 1) return undefined;
    return [((v.x + 1) / 2) * this.size.width, ((1 - v.y) / 2) * this.size.height];
  }

  viewDirection(): Vec2 {
    if (this.firstPerson) return [Math.cos(this.firstPerson.yaw), Math.sin(this.firstPerson.yaw)];
    return [-Math.sin(this.yawRad), -Math.cos(this.yawRad)];
  }

  yaw(): number {
    return this.firstPerson ? lockedYaw(this.firstPerson.yaw) : this.yawRad;
  }

  setFirstPerson(view: FirstPersonCamera | undefined): void {
    const was = this.firstPerson;
    this.firstPerson = view;
    if (Boolean(was) === Boolean(view)) return;
    this.player.setOwnView(Boolean(view));
    // At eye height a window looks out: give it a sky and ground to the horizon (SCR-270).
    this.applyDaylight();
    this.outdoors.visible = Boolean(view);
    if (this.ceiling) this.ceiling.visible = Boolean(view);
    this.showWalls();
    if (this.playerBubble) this.playerBubble.visible = !view;
    this.camera.fov = view ? view.fovDeg : CAMERA_CONFIG.fovDeg;
    this.camera.near = view ? FIRST_PERSON_NEAR_M : THIRD_PERSON_NEAR_M;
    this.camera.updateProjectionMatrix();
    if (!view && was) {
      // Back in third person: the camera starts over, with no spring from afar.
      this.resetView();
      this.yawRad = this.targetYaw;
      this.distance = this.targetDistance;
      this.follow.ready = false;
    }
  }

  rotateByDrag(dxPx: number): void {
    if (this.lockBehind) return;
    this.yawRad = yawAfterDrag(this.yawRad, dxPx);
    this.targetYaw = this.yawRad;
  }

  /** Back to the default angle and zoom (SCR-1732). */
  resetView(): void {
    this.targetYaw = this.defaultYaw;
    this.targetDistance = CAMERA_CONFIG.distance;
  }

  setCameraLock(locked: boolean): void {
    this.lockBehind = locked;
    this.targetYaw = locked ? this.yawRad : this.targetYaw;
  }

  resize(width: number, height: number, pixelRatio: number): void {
    this.size = { width: Math.max(1, width), height: Math.max(1, height), ratio: pixelRatio };
    this.renderer.setPixelRatio(renderPixelRatio(this.quality, pixelRatio));
    this.renderer.setSize(this.size.width, this.size.height, false);
    this.camera.aspect = this.size.width / this.size.height;
    this.camera.updateProjectionMatrix();
  }

  stats(): RenderStats {
    const info = this.renderer.info.render;
    return { drawCalls: info.calls, triangles: info.triangles, frameMs: this.frameMs };
  }

  dispose(): void {
    this.disposeFloor();
    this.pathDots.dispose();
    this.furnish.dispose();
    this.player.dispose();
    this.renderer.dispose();
    // Give the graphics context back now: the browser allows few, and each holds GPU memory.
    this.renderer.forceContextLoss();
  }

  protected updateCamera(x: number, z: number, facing: number, moving: boolean, dt: number): void {
    const ahead = moving ? CAMERA_CONFIG.lookAhead : 0;
    const ka = dt > 0 ? 1 - Math.exp(-dt / CAMERA_CONFIG.lookAheadTimeConstant) : 1;
    this.ahead.x += (Math.cos(facing) * ahead - this.ahead.x) * ka;
    this.ahead.z += (Math.sin(facing) * ahead - this.ahead.z) * ka;
    const tx = x + this.ahead.x;
    const tz = z + this.ahead.z;
    if (!this.follow.ready || dt <= 0) {
      this.follow = { x: tx, z: tz, vx: 0, vz: 0, ready: true };
    } else {
      [this.follow.x, this.follow.vx] = springStep(
        this.follow.x,
        this.follow.vx,
        tx,
        CAMERA_CONFIG.followTimeConstant,
        dt,
      );
      [this.follow.z, this.follow.vz] = springStep(
        this.follow.z,
        this.follow.vz,
        tz,
        CAMERA_CONFIG.followTimeConstant,
        dt,
      );
    }
    const k = dt > 0 ? 1 - Math.exp(-dt / CAMERA_CONFIG.zoomTimeConstant) : 1;
    this.distance += (this.targetDistance - this.distance) * k;
    if (this.lockBehind) this.targetYaw = lockedYaw(facing);
    const ky = dt > 0 ? 1 - Math.exp(-dt / CAMERA_CONFIG.yawTimeConstant) : 1;
    this.yawRad = wrapAngle(lerpAngle(this.yawRad, this.targetYaw, ky));
    if (Math.abs(wrapAngle(this.targetYaw - this.yawRad)) < 1e-4) this.yawRad = this.targetYaw;
    const off = cameraOffset(this.yawRad, this.pitchRad, this.distance);
    const y = this.elevation + 1.0;
    this.camera.position.set(this.follow.x + off[0], y + off[1], this.follow.z + off[2]);
    this.camera.lookAt(this.follow.x, y, this.follow.z);
    this.placeSun();
  }

  private placeSun(): void {
    // The sun keeps its place relative to the camera (upper left) at any yaw.
    const turn = this.yawRad - this.defaultYaw;
    const [sx, sz] = [
      -8 * Math.cos(turn) + 4 * Math.sin(turn),
      8 * Math.sin(turn) + 4 * Math.cos(turn),
    ];
    // Move the shadow frustum in whole shadow-map texels, or shadows crawl as the camera follows.
    const texel = 28 / this.sun.shadow.mapSize.x;
    const fx = Math.round(this.follow.x / texel) * texel;
    const fz = Math.round(this.follow.z / texel) * texel;
    this.sun.position.set(fx + sx, this.elevation + this.sunHeight, fz + sz);
    this.sun.target.position.set(fx, this.elevation, fz);
    const cam = this.sun.shadow.camera;
    cam.left = -14;
    cam.right = 14;
    cam.top = 14;
    cam.bottom = -14;
    cam.updateProjectionMatrix();
  }

  /** Head-height camera looking along the first-person view (SCR-049). */
  protected updateFirstPersonCamera(x: number, z: number, view: FirstPersonCamera): void {
    const y = this.elevation + view.eyeHeightM;
    const c = Math.cos(view.pitch);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(
      x + Math.cos(view.yaw) * c,
      y + Math.sin(view.pitch),
      z + Math.sin(view.yaw) * c,
    );
    // Shadows follow the player; the sun stays where the third-person camera left it.
    this.follow = { x, z, vx: 0, vz: 0, ready: true };
    this.placeSun();
  }

  protected updateCutaway(player: Vec2, dt: number): void {
    if (!this.walls) return;
    const targets = this.firstPerson
      ? new Uint8Array(this.cuts.length)
      : this.lowWalls
        ? new Uint8Array(this.cuts.length).fill(1)
        : cutTargets(this.walls.pieces, player, [this.camera.position.x, this.camera.position.z]);
    if (animateCuts(this.cuts, targets, dt, CUTAWAY_CONFIG.animateS)) {
      this.walls.setCuts(this.cuts);
      this.windows?.setCuts(this.cuts, this.fullWalls());
      this.pictures?.setCuts(this.cuts, this.fullWalls());
    }
  }
}
