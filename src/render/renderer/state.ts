import type { Effects } from "../styles/effects";
import { backgroundColor, dressSurfaces } from "../styles/scene";
import type { FramePass } from "../styles/ink";
import * as THREE from "three";
import type { hingedLeaves } from "../../world";
import { type DynamicDoor, type WindowPlacement } from "../../world";
import { type Mood, type Vec2 } from "../../core";
import { Character } from "../character";
import { PALETTE } from "../palette";
import { type ChatConeShape } from "../chat-cone";
import { PathDots } from "../path-dots";
import type { DoorFrames } from "../door-frames";
import { FurnishingLayer, type RoomViews } from "../furnishings";
import type { WallMesh } from "../meshes";
import type { WindowMeshes } from "../windows";
import type { PictureMeshes } from "../pictures";
import type { ConnectorLabels } from "../connector-labels";
import type { UseMarks } from "../use-marks";
import { type OverheadMark, type Usable } from "../use-marks";
import type { CollectibleSprites } from "../collectibles";
import { type CollectibleVisual } from "../collectibles";
import { CAMERA_CONFIG, lerpAngle } from "../camera-math";
import {
  type FirstPersonCamera,
  type FrameInput,
  type QualityPreset,
  type RenderOptions,
} from "./types";
import { HANDHELD } from "../device";
import { outdoorGround, placeRing, ring } from "./scenery";

/** Near plane of the third-person camera. */
export const THIRD_PERSON_NEAR_M = 0.5;

/** Instanced leaves (or panels) of the floor's usable doors, animated per door (SCR-031). */
export interface DoorBatch {
  readonly mesh: THREE.InstancedMesh;
  readonly doors: readonly DynamicDoor[];
  /** First instance index of each door. */
  readonly offsets: readonly number[];
  readonly shape: (d: DynamicDoor, open: number) => ReturnType<typeof hingedLeaves>;
}

/** The scene, camera and meshes every part shares. */
export abstract class RendererState {
  /** Implemented in the main layer. */
  abstract setQuality(q: QualityPreset): void;
  /** Implemented in the main layer. */
  protected abstract applyDaylight(): void;
  /** Implemented in the view layer. */
  protected abstract updateFirstPersonCamera(x: number, z: number, view: FirstPersonCamera): void;
  /** Implemented in the view layer. */
  protected abstract updateCamera(
    x: number,
    z: number,
    facing: number,
    moving: boolean,
    dt: number,
  ): void;
  /** Implemented in the view layer. */
  protected abstract updateCutaway(player: Vec2, dt: number): void;
  /** Implemented in the view layer. */
  abstract viewDirection(): Vec2;
  /** Implemented in the doors layer. */
  protected abstract animateDoors(dt: number): void;
  /** Implemented in the main layer. */
  protected abstract updateChatCone(dt: number): void;
  /** Implemented in the main layer. */
  protected abstract updateSight(): void;

  protected readonly renderer: THREE.WebGLRenderer;
  protected readonly scene = new THREE.Scene();
  protected readonly camera: THREE.PerspectiveCamera;
  protected readonly sun: THREE.DirectionalLight;
  protected readonly hemi = new THREE.HemisphereLight();
  protected player = new Character({ clothingColor: "#3a4a5c" }, PALETTE.accent);
  /** The style's particles around the player; none on Low. */
  protected effects: Effects | undefined;
  protected playerBubble: THREE.Sprite | undefined;
  protected placedWindows: readonly WindowPlacement[] = [];
  protected coneMesh: THREE.Mesh | undefined;
  protected coneShape: ChatConeShape | undefined;
  protected coneClock = 0;
  protected playerXZ: Vec2 = [0, 0];
  private readonly highlightRing: THREE.Mesh;
  protected readonly marker: THREE.Mesh;
  protected readonly pathDots = new PathDots(PALETTE.accent);
  protected playerColor: string = PALETTE.accent;
  protected playerMood: Mood = "neutral";
  protected doorFrames: DoorFrames | undefined;
  /** The drawing pass of the styles that have one: outlines or glow. */
  protected ink: FramePass | undefined;
  protected floorGroup = new THREE.Group();
  protected readonly furnish = new FurnishingLayer();
  protected walls: WallMesh | undefined;
  protected windows: WindowMeshes | undefined;
  protected pictures: PictureMeshes | undefined;
  protected day = 0;
  /** Minutes since midnight that light the scene; undefined without a clock. */
  protected minute: number | undefined;
  /** How high the sun stands over the floor (m). */
  protected sunHeight = 18;
  protected connectorLabels: ConnectorLabels | undefined;
  protected useMarks: UseMarks | undefined;
  protected usables: readonly Usable[] = [];
  protected collectibles: readonly CollectibleVisual[] = [];
  protected collected: ReadonlySet<string> = new Set();
  protected collectibleSprites: CollectibleSprites | undefined;
  protected marks: ReadonlyMap<string, OverheadMark> = new Map();
  protected ceiling: THREE.Mesh | undefined;
  protected readonly outdoors = outdoorGround();
  protected doorBatches: DoorBatch[] = [];
  /** Current open amount (0..1) and target per usable door id. */
  protected doorOpen = new Map<string, { now: number; target: number }>();
  protected roomOverlays = new Map<string, THREE.Mesh>();
  protected propRooms: { mesh: THREE.InstancedMesh; rooms: readonly (string | undefined)[] }[] = [];
  protected hiddenRooms: ReadonlySet<string> = new Set();
  protected views: RoomViews = new Map();
  protected doorPoints: readonly Vec2[] = [];
  protected cuts = new Float32Array(0);
  protected elevation = 0;
  protected quality: QualityPreset;
  protected lowWalls: boolean;
  protected distance: number = CAMERA_CONFIG.distance;
  protected targetDistance: number = CAMERA_CONFIG.distance;
  protected follow = { x: 0, z: 0, vx: 0, vz: 0, ready: false };
  /** Smoothed look-ahead offset, so starting, stopping and turning never jump the target (#37). */
  protected ahead = { x: 0, z: 0 };
  protected size = { width: 1, height: 1, ratio: 1 };
  protected frameMs = 0;
  protected readonly defaultYaw = (CAMERA_CONFIG.yawDeg * Math.PI) / 180;
  protected yawRad = this.defaultYaw;
  protected targetYaw = this.defaultYaw;
  /** The camera stays behind the player (camera lock button). */
  protected lockBehind = false;
  protected readonly pitchRad = (CAMERA_CONFIG.pitchDeg * Math.PI) / 180;
  /** The first-person view, when on (SCR-049). */
  protected firstPerson: FirstPersonCamera | undefined;

  constructor(canvas: HTMLCanvasElement, options: RenderOptions) {
    this.quality = options.quality;
    this.lowWalls = options.lowWalls;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      // Fixed for the context's lifetime, so it can't follow a preset changed during a run.
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(backgroundColor());
    this.camera = new THREE.PerspectiveCamera(CAMERA_CONFIG.fovDeg, 1, THIRD_PERSON_NEAR_M, 200);
    this.sun = new THREE.DirectionalLight();
    const shadowPx = HANDHELD ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowPx, shadowPx);
    this.scene.add(
      this.hemi,
      this.sun,
      this.sun.target,
      this.floorGroup,
      this.player.root,
      this.furnish.group,
    );
    this.highlightRing = ring(0.9, 1.1, PALETTE.accent);
    this.marker = ring(0.18, 0.28, PALETTE.accent);
    // A white edge, so the neutral grey target shows on a grey floor (SCR-977).
    const markerRim = ring(0.28, 0.33, "#FFFFFF");
    markerRim.rotation.x = 0;
    markerRim.visible = true;
    this.marker.add(markerRim);
    this.scene.add(this.highlightRing, this.marker, this.pathDots.mesh, this.outdoors);
    this.furnish.onShown = () => {
      dressSurfaces(this.furnish.group, this.quality);
    };
    this.setQuality(options.quality);
  }

  /** Windows drawn on the floor on screen (SCR-180). */
  pictureCount(): number {
    return this.pictures?.count ?? 0;
  }

  windowCount(): number {
    return this.windows?.count ?? 0;
  }

  setCollectibles(items: readonly CollectibleVisual[]): void {
    this.collectibles = items;
  }

  setCollected(ids: ReadonlySet<string>): void {
    this.collected = ids;
    this.collectibleSprites?.setCollected(ids);
  }

  setUsables(items: readonly Usable[]): void {
    this.usables = items;
  }

  setUseMarks(marks: ReadonlyMap<string, OverheadMark>): void {
    this.marks = marks;
    this.useMarks?.setMarks(marks);
  }

  setDay(day: number): void {
    if (day === this.day) return;
    this.day = day;
    this.furnish.setDay(day);
    this.pictures?.setDay(day);
  }

  /** Lights the scene for a time of day (SCR-2290). */
  setTimeOfDay(minute: number | undefined): void {
    if (minute === this.minute) return;
    this.minute = minute;
    this.applyDaylight();
  }

  update(frame: FrameInput): void {
    // A style's extra passes would otherwise leave only the last pass counted (SCR-2327).
    this.renderer.info.autoReset = false;
    this.renderer.info.reset();
    const start = performance.now();
    const followed = frame.entities.find((e) => e.id === frame.followId);
    if (followed) {
      const a = frame.alpha;
      const x =
        followed.previous.position[0] +
        (followed.current.position[0] - followed.previous.position[0]) * a;
      const z =
        followed.previous.position[1] +
        (followed.current.position[1] - followed.previous.position[1]) * a;
      const facing = lerpAngle(followed.previous.facing, followed.current.facing, a);
      this.player.update(x, this.elevation, z, facing, followed.pose, frame.dt);
      const walker = { x, y: this.elevation, z, moving: followed.pose.state !== "idle" };
      this.effects?.tick(frame.dt, walker);
      this.playerXZ = [x, z];
      this.playerBubble?.position.set(
        x,
        this.elevation + 2.0 + (this.playerBubble.userData.height as number) / 2,
        z,
      );
      if (this.firstPerson) this.updateFirstPersonCamera(x, z, this.firstPerson);
      else this.updateCamera(x, z, facing, followed.pose.state !== "idle", frame.dt);
      this.updateCutaway([x, z], frame.dt);
    }
    this.connectorLabels?.face(this.viewDirection());
    this.useMarks?.place((id) => this.furnish.topOf(id) ?? this.pictures?.topOf(id));
    this.animateDoors(frame.dt);
    this.updateChatCone(frame.dt);
    this.furnish.update(frame.dt);
    this.collectibleSprites?.update(frame.dt);
    this.updateSight();
    const highlight = this.connectorLabels?.ringAt(frame.highlight) ?? frame.highlight;
    placeRing(this.highlightRing, highlight, this.elevation + 0.015);
    placeRing(this.marker, frame.marker, this.elevation + 0.02);
    this.useMarks?.tick(performance.now());
    this.pathDots.show(frame.route ?? [], this.elevation + 0.019);
    if (this.ink) this.ink.render(this.scene, this.camera);
    else this.renderer.render(this.scene, this.camera);
    this.frameMs = performance.now() - start;
  }
}
