import * as THREE from "three";
import type { Mood, Vec2 } from "../core";
import {
  glazedParts,
  doorKnobs,
  hingedLeaves,
  placeWindows,
  type DynamicDoor,
  type WorldConfig,
  type FloorModel,
  type PlanMesh,
  type PropKind,
  type WindowConfig,
  type WindowPlacement,
} from "../world";
import {
  CAMERA_CONFIG,
  cameraOffset,
  lerpAngle,
  lockedYaw,
  rayPlaneY,
  springStep,
  wrapAngle,
  yawAfterDrag,
} from "./camera-math";
import { shapeChatCone, type ChatConeShape } from "./chat-cone";
export type { ChatConeShape } from "./chat-cone";
import { Character, type CharacterPose } from "./character";
import { ConnectorLabels, type ConnectorState } from "./connector-labels";
import { DoorFrames, type DoorFrameState } from "./door-frames";
import { PathDots } from "./path-dots";
import { UseMarks, type OverheadMark, type Usable } from "./use-marks";
import { animateCuts, CUTAWAY_CONFIG, cutTargets } from "./cutaway";
import { boxBatch, boxMatrix, planGeometry, unitBox, WallMesh } from "./meshes";
import { PALETTE } from "./palette";
import {
  cutWallHeight,
  nearestWithin,
  resolvePick,
  type PickResult,
  type SceneHit,
} from "./picking";
import { WindowMeshes, WINDOW_COLORS } from "./windows";
import { PictureMeshes } from "./pictures";
import { CollectibleSprites, type CollectibleVisual } from "./collectibles";
import { DOOR_KNOB_COLOR, knobGeometry } from "./door-knobs";
import { plaqueMeshes } from "./plaques";
import { propGeometry } from "./props";
import {
  FurnishingLayer,
  type SceneDecor,
  type SurfaceFinishes,
  concealed,
  type RoomViews,
} from "./furnishings";
import { seesFigure } from "./sight";
import type { NpcBadge } from "./badge";
import { drawSpeech } from "./speech";

/** Graphics presets (doc 07 §9). */
export type QualityPreset = "low" | "medium" | "high";

/** Options of {@link createRenderer}. */
export interface RenderOptions {
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
}

/** An entity as the renderer sees it (built from sim snapshots by the game). */
export interface RenderEntity {
  readonly id: number;
  readonly previous: { readonly position: Vec2; readonly facing: number };
  readonly current: { readonly position: Vec2; readonly facing: number };
  readonly pose: CharacterPose;
}

/** Per-frame input (doc 07 §8). */
export interface FrameInput {
  readonly entities: readonly RenderEntity[];
  /** Interpolation between previous and current snapshots, 0..1. */
  readonly alpha: number;
  /** Real seconds since the last frame. */
  readonly dt: number;
  /** Which entity the camera follows. */
  readonly followId: number;
  /** Highlighted interactable position, if any. */
  readonly highlight: Vec2 | undefined;
  /** Where a walk under way ends, if any. */
  readonly marker: Vec2 | undefined;
  /** The path still ahead of that walk, from the player on; drawn as a dotted line. */
  readonly route?: readonly Vec2[];
}

/** Where the first-person camera looks (SCR-049). */
export interface FirstPersonCamera {
  /** Plan angle of the view (0 = +x, π/2 = +z). */
  readonly yaw: number;
  /** Radians above (positive) or below the horizon. */
  readonly pitch: number;
  /** Eye height above the floor (m). */
  readonly eyeHeightM: number;
  /** Vertical field of view (degrees). */
  readonly fovDeg: number;
}

/** Near plane of the first-person camera, so walls right in front of the eye still show. */
const FIRST_PERSON_NEAR_M = 0.05;
/** Near plane of the third-person camera. */
const THIRD_PERSON_NEAR_M = 0.5;

/** Renderer counters for the F3 overlay. */
export interface RenderStats {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly frameMs: number;
}

/** Handle returned by {@link createRenderer} (doc 07 §8). */
export interface RenderHandle {
  loadFloor(model: FloorModel): void;
  update(frame: FrameInput): void;
  pick(screenX: number, screenY: number): PickResult;
  setQuality(q: QualityPreset): void;
  setLowWalls(on: boolean): void;
  /** Which usable doors of the loaded floor are open; doors swing or slide to match (SCR-031). */
  setOpenDoors(open: ReadonlySet<string>): void;
  /** The color of the player's arrow, target ring and dotted path (SCR-977). */
  setPlayerColor(color: string): void;
  /** The expression on the player's face (SCR-1470). */
  setPlayerMood(mood: Mood): void;
  /** Colored frames around doors, by door id (SCR-971). */
  setDoorFrames(frames: ReadonlyMap<string, DoorFrameState>): void;
  /** Ring colors of the stairs and elevator icons, by connector id (SCR-972). */
  setConnectorStates(states: ReadonlyMap<string, ConnectorState>): void;
  /** Closed rooms whose contents are hidden: props are hidden and the floor is shaded (SCR-031). */
  setHiddenRooms(hidden: ReadonlySet<string>): void;
  /** Work Week furnishings, NPCs and finishes (SCR-033); call before the first floor loads. */
  setDecor(decor: SceneDecor): void;
  /** The items that get an exclamation mark overhead; call before the first floor loads. */
  setUsables(items: readonly Usable[]): void;
  /** What can be found, on every floor (SCR-1070). */
  setCollectibles(items: readonly CollectibleVisual[]): void;
  /** The collectibles that have been picked up, so no longer show. */
  setCollected(ids: ReadonlySet<string>): void;
  /** Which usable items carry a quest mark, by item id. */
  setUseMarks(marks: ReadonlyMap<string, OverheadMark>): void;
  /** The weekday (0 = Monday): pictures and furnishings can be there on some days only (SCR-1062). */
  setDay(day: number): void;
  /** Ids of the NPCs whose overhead label is shown. */
  labelledNpcs(): string[];
  /** How many windows the loaded floor draws (SCR-180). */
  windowCount(): number;
  /** How many pictures the loaded floor draws (SCR-550). */
  pictureCount(): number;
  /** What each NPC's badge shows (undefined hides it). */
  setNpcBadges(badges: ReadonlyMap<string, NpcBadge | undefined>): void;
  /** A chat bubble over the player (`"player"`) or an NPC id; undefined clears it. */
  setSpeech(who: string, text: string | undefined): void;
  /** Shows the flashing chat triangle on the ground (undefined hides it); round-3 item 17. */
  setChatCone(cone: ChatConeShape | undefined): void;
  zoomBy(steps: number): void;
  /** Plan direction the camera looks along (for the minimap view cone). */
  viewDirection(): Vec2;
  /** Canvas pixel of a plan point `heightM` above the loaded floor (undefined when behind the camera). */
  screenOf(plan: Vec2, heightM: number): Vec2 | undefined;
  /** Camera yaw in radians (for camera-relative WASD). */
  yaw(): number;
  /** Turns the camera around the player by a right-button drag of `dxPx` pixels (SCR-019). */
  rotateByDrag(dxPx: number): void;
  /** Eases the camera back to the default yaw (doc 07 §5). */
  resetYaw(): void;
  /** Locks the camera behind the player: its yaw follows the player's facing (no drag turns it). */
  setCameraLock(locked: boolean): void;
  /**
   * First-person view at head height (SCR-049), or undefined for the third-person camera. The
   * player's own body and speech bubble are hidden, the rooms get ceilings and every wall stands
   * at full height, also with Low walls on.
   */
  setFirstPerson(view: FirstPersonCamera | undefined): void;
  resize(width: number, height: number, pixelRatio: number): void;
  stats(): RenderStats;
  dispose(): void;
}

/** Box kinds that belong to a door: a click on them selects that door (issue #20). */
/** Far enough to reach the horizon from inside any building. */
const OUTDOOR_RADIUS_M = 500;
const DOOR_PARTS = new Set(["lintel", "door-leaf", "elevator-frame", "elevator-panel"]);
/** Seconds a door takes to swing or slide fully open or shut. */
const DOOR_ANIMATE_S = 0.35;

/** Instanced leaves (or panels) of the floor's usable doors, animated per door (SCR-031). */
interface DoorBatch {
  readonly mesh: THREE.InstancedMesh;
  readonly doors: readonly DynamicDoor[];
  /** First instance index of each door. */
  readonly offsets: readonly number[];
  readonly shape: (d: DynamicDoor, open: number) => ReturnType<typeof hingedLeaves>;
}
/** How far a door part reaches from its door's center (a leaf of a 2 m double door). */
const DOOR_PART_REACH_M = 2;

const PIXEL_RATIO_CAP: Record<QualityPreset, number> = { low: 1, medium: 1.5, high: 2 };
/** Low draws below the screen's resolution, so it differs even on a 1× screen. */
const LOW_RESOLUTION_SCALE = 0.75;

/** Device pixels drawn per CSS pixel for a quality preset on a screen. */
export function renderPixelRatio(quality: QualityPreset, devicePixelRatio: number): number {
  const ratio = Math.min(devicePixelRatio, PIXEL_RATIO_CAP[quality]);
  return quality === "low" ? ratio * LOW_RESOLUTION_SCALE : ratio;
}

/** Creates the Three.js renderer bound to a canvas (doc 07 §8). */
export function createRenderer(canvas: HTMLCanvasElement, options: RenderOptions): RenderHandle {
  return new ThreeRenderer(canvas, options);
}

class ThreeRenderer implements RenderHandle {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly sun: THREE.DirectionalLight;
  private player = new Character({ clothingColor: "#3a4a5c" }, PALETTE.accent);
  private playerBubble: THREE.Sprite | undefined;
  private placedWindows: readonly WindowPlacement[] = [];
  private coneMesh: THREE.Mesh | undefined;
  private coneShape: ChatConeShape | undefined;
  private coneClock = 0;
  private playerXZ: Vec2 = [0, 0];
  private readonly highlightRing: THREE.Mesh;
  private readonly marker: THREE.Mesh;
  private readonly pathDots = new PathDots(PALETTE.accent);
  private playerColor: string = PALETTE.accent;
  private playerMood: Mood = "neutral";
  private doorFrames: DoorFrames | undefined;
  private floorGroup = new THREE.Group();
  private readonly furnish = new FurnishingLayer();
  private walls: WallMesh | undefined;
  private windows: WindowMeshes | undefined;
  private pictures: PictureMeshes | undefined;
  private day = 0;
  private connectorLabels: ConnectorLabels | undefined;
  private useMarks: UseMarks | undefined;
  private usables: readonly Usable[] = [];
  private collectibles: readonly CollectibleVisual[] = [];
  private collected: ReadonlySet<string> = new Set();
  private collectibleSprites: CollectibleSprites | undefined;
  private marks: ReadonlyMap<string, OverheadMark> = new Map();
  private ceiling: THREE.Mesh | undefined;
  private readonly outdoors = outdoorGround();
  private doorBatches: DoorBatch[] = [];
  /** Current open amount (0..1) and target per usable door id. */
  private doorOpen = new Map<string, { now: number; target: number }>();
  private roomOverlays = new Map<string, THREE.Mesh>();
  private propRooms: { mesh: THREE.InstancedMesh; rooms: readonly (string | undefined)[] }[] = [];
  private hiddenRooms: ReadonlySet<string> = new Set();
  private views: RoomViews = new Map();
  private doorPoints: readonly Vec2[] = [];
  private cuts = new Float32Array(0);
  private elevation = 0;
  private quality: QualityPreset;
  private lowWalls: boolean;
  private distance: number = CAMERA_CONFIG.distance;
  private targetDistance: number = CAMERA_CONFIG.distance;
  private follow = { x: 0, z: 0, vx: 0, vz: 0, ready: false };
  /** Smoothed look-ahead offset, so starting, stopping and turning never jump the target (#37). */
  private ahead = { x: 0, z: 0 };
  private size = { width: 1, height: 1, ratio: 1 };
  private frameMs = 0;
  private readonly defaultYaw = (CAMERA_CONFIG.yawDeg * Math.PI) / 180;
  private yawRad = this.defaultYaw;
  private targetYaw = this.defaultYaw;
  /** The camera stays behind the player (camera lock button). */
  private lockBehind = false;
  private readonly pitchRad = (CAMERA_CONFIG.pitchDeg * Math.PI) / 180;
  /** The first-person view, when on (SCR-049). */
  private firstPerson: FirstPersonCamera | undefined;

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
    this.renderer.setClearColor(PALETTE.background);
    this.camera = new THREE.PerspectiveCamera(CAMERA_CONFIG.fovDeg, 1, THIRD_PERSON_NEAR_M, 200);
    this.scene.add(new THREE.HemisphereLight("#ffffff", "#8a8f98", 1.6));
    this.sun = new THREE.DirectionalLight("#ffffff", 1.4);
    this.sun.shadow.mapSize.set(2048, 2048);
    this.scene.add(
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

  loadFloor(model: FloorModel): void {
    this.disposeFloor();
    this.elevation = model.elevationM;
    this.doorPoints = model.doors.map((d) => d.position);
    const g = model.geometry;
    const group = new THREE.Group();
    const finishes = this.furnish.finishes();
    const roomFinish = (roomId: string | undefined) =>
      roomId === undefined ? undefined : finishes?.rooms.get(`${model.floorId}/${roomId}`);
    this.addSlabs(group, g.slabs, (s) => roomFinish(s.roomId)?.floor ?? finishes?.defaultFloor);
    group.add(groundPlane(model, this.elevation));
    if (g.decals.length > 0) {
      const decal = new THREE.Mesh(
        planGeometry(g.decals, this.elevation + 0.006),
        new THREE.MeshBasicMaterial({
          color: PALETTE.decal,
          transparent: true,
          opacity: 0.18,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      group.add(decal);
    }
    // Windows are placed first: the walls are built with openings behind them.
    const placed = floorWindows(model, finishes?.windows);
    this.placedWindows = placed ?? [];
    this.walls = new WallMesh(
      g.walls,
      this.elevation,
      CUTAWAY_CONFIG.cutHeightM,
      (roomId) => roomFinish(roomId)?.wall ?? finishes?.defaultWall ?? PALETTE.wall,
      placed,
    );
    this.walls.mesh.userData.pick = "wall";
    this.walls.setMode(this.fullWalls() ? "fade" : "cut");
    group.add(this.walls.mesh, this.walls.ghost);
    this.cuts = new Float32Array(g.walls.length).fill(this.fullWalls() ? 0 : 1);
    this.walls.setCuts(this.cuts);
    const colors: Record<string, string> = {
      lintel: PALETTE.wall,
      "door-leaf": PALETTE.door,
      "elevator-frame": PALETTE.elevatorFrame,
      "elevator-panel": PALETTE.elevatorPanel,
      column: PALETTE.column,
      shaft: PALETTE.shaft,
      stair: PALETTE.stair,
      "stair-down": PALETTE.stairDown,
    };
    for (const batch of g.boxes) {
      const mesh = boxBatch(batch.instances, colors[batch.kind] ?? PALETTE.wall, this.elevation);
      if (mesh) {
        mesh.name = `boxes:${batch.kind}`;
        mesh.userData.pick = "box";
        mesh.userData.doorPart = DOOR_PARTS.has(batch.kind);
        // Lintels drop with the walls in cutaway view; hide them instead of cutting.
        if (batch.kind === "lintel") mesh.visible = this.fullWalls();
        group.add(mesh);
      }
    }
    if (placed) {
      this.windows = new WindowMeshes(placed, this.elevation);
      this.windows.setCuts(this.cuts, this.fullWalls());
      group.add(this.windows.group);
    }
    this.addPictures(group, model);
    this.addFloorLabels(group, model);
    this.addDoors(group, g.doors, model.config, finishes);
    this.addDoorFrames(group, g.doors, model.config);
    this.views = new Map(g.slabs.map((s) => [s.roomId, s.views]));
    this.furnish.setHidden(this.hiddenRooms, this.views);
    this.addRoomOverlays(group, g.slabs);
    this.addProps(group, g.props);
    for (const p of plaqueMeshes(g.plaques, this.elevation)) group.add(p);
    this.floorGroup = group;
    this.scene.add(group);
    this.furnish.show(model.floorId, this.elevation);
    this.outdoors.position.y = this.elevation - 0.05;
    this.follow.ready = false;
  }

  private addPictures(group: THREE.Group, model: FloorModel): void {
    this.pictures = new PictureMeshes(this.furnish.pictures(model), this.elevation, this.day);
    this.pictures.setCuts(this.cuts, this.fullWalls());
    this.pictures.setHidden(this.hiddenRooms);
    group.add(this.pictures.group);
  }

  /** The stair and elevator floor labels, the marks over usable items and the ceiling first person sees. */
  private addFloorLabels(group: THREE.Group, model: FloorModel): void {
    const g = model.geometry;
    this.connectorLabels = new ConnectorLabels(model.connectors, this.elevation);
    group.add(this.connectorLabels.group);
    this.useMarks = new UseMarks(
      this.usables.filter((u) => u.floorId === model.floorId),
      this.elevation,
      model.wallHeightM,
      this.marks,
    );
    this.useMarks.setHidden(this.hiddenRooms);
    group.add(this.useMarks.group);
    this.collectibleSprites = new CollectibleSprites(
      this.collectibles.filter((c) => c.floorId === model.floorId),
      this.elevation,
    );
    this.collectibleSprites.setHidden(this.hiddenRooms);
    this.collectibleSprites.setCollected(this.collected);
    group.add(this.collectibleSprites.group);
    this.ceiling = ceilingPlane(g.slabs, this.elevation + model.wallHeightM);
    this.ceiling.visible = Boolean(this.firstPerson);
    group.add(this.ceiling);
  }

  update(frame: FrameInput): void {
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
    this.renderer.render(this.scene, this.camera);
    this.frameMs = performance.now() - start;
  }

  /** First person shows an NPC's labels only while the eye can see them (SCR-630). */
  private updateSight(): void {
    const walls = this.walls;
    if (!this.firstPerson || !walls) {
      this.furnish.setSight(undefined);
      return;
    }
    const scene = {
      walls,
      windows: this.placedWindows,
      boxes: this.floorGroup.children.filter((o) => o.userData.pick === "box"),
      elevation: this.elevation,
    };
    this.furnish.setSight((x, z) => seesFigure(scene, this.camera.position, x, z));
  }

  labelledNpcs(): string[] {
    return this.furnish.labelled();
  }

  pick(screenX: number, screenY: number): PickResult {
    const ndc = new THREE.Vector2(
      (screenX / this.size.width) * 2 - 1,
      -(screenY / this.size.height) * 2 + 1,
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    const o = ray.ray.origin;
    const d = ray.ray.direction;
    const at = rayPlaneY([o.x, o.y, o.z], [d.x, d.y, d.z], this.elevation);
    const floor = at && {
      at,
      distance: Math.hypot(at[0] - o.x, this.elevation - o.y, at[1] - o.z),
    };
    return resolvePick(this.sceneHits(ray), floor, [o.x, o.z]);
  }

  /** Wall, box and prop hits nearest first; walls count only below their cutaway height. */
  private sceneHits(ray: THREE.Raycaster): SceneHit[] {
    const targets: THREE.Object3D[] = [];
    for (const root of [this.floorGroup, this.furnish.group]) {
      root.traverseVisible((obj) => {
        if (obj.userData.pick) targets.push(obj);
      });
    }
    const hits: SceneHit[] = [];
    for (const h of ray.intersectObjects(targets, false)) {
      const at: Vec2 = [h.point.x, h.point.z];
      if (h.object.userData.pick === "wall") {
        const piece = h.instanceId === undefined ? undefined : this.walls?.pieceOf(h.instanceId);
        if (this.wallCovers(piece, h.point.y - this.elevation)) {
          hits.push({ kind: "wall", distance: h.distance, at });
        }
        continue;
      }
      const anchors = h.object.userData.anchors as readonly Vec2[] | undefined;
      const anchor =
        h.instanceId !== undefined && anchors
          ? anchors[h.instanceId]
          : (h.object.userData.anchor as Vec2 | undefined)
            ? (h.object.userData.anchor as Vec2)
            : h.object.userData.doorPart
              ? nearestWithin(at, this.doorPoints, DOOR_PART_REACH_M)
              : undefined;
      hits.push({ kind: "object", distance: h.distance, at, ...(anchor ? { anchor } : {}) });
    }
    return hits;
  }

  /** True when wall piece `i` (as currently cut) reaches height `y` above the floor. */
  private wallCovers(i: number | undefined, y: number): boolean {
    const piece = i === undefined ? undefined : this.walls?.pieces[i];
    if (i === undefined || !piece || !this.walls) return false;
    if (this.walls.faded(i)) return false;
    const ratio = this.walls.cut[i * 2 + 1] ?? 1;
    return y <= cutWallHeight(piece.height, this.cuts[i] ?? 0, ratio) + 1e-3;
  }

  setQuality(q: QualityPreset): void {
    this.quality = q;
    const high = q === "high";
    this.renderer.shadowMap.enabled = high;
    this.sun.castShadow = high;
    this.resize(this.size.width, this.size.height, window.devicePixelRatio || 1);
  }

  setLowWalls(on: boolean): void {
    this.lowWalls = on;
    this.showWalls();
  }

  /** First person always has full walls under its ceiling, also with Low walls on. */
  private fullWalls(): boolean {
    return !this.lowWalls || Boolean(this.firstPerson);
  }

  private showWalls(): void {
    this.walls?.setMode(this.fullWalls() ? "fade" : "cut");
    this.windows?.setCuts(this.cuts, this.fullWalls());
    this.pictures?.setCuts(this.cuts, this.fullWalls());
    this.doorFrames?.setHeight(this.fullWalls() ? undefined : CUTAWAY_CONFIG.cutHeightM);
    const lintels = this.floorGroup.getObjectByName("boxes:lintel");
    if (lintels) lintels.visible = this.fullWalls();
  }

  setPlayerMood(mood: Mood): void {
    this.playerMood = mood;
    this.player.setMood(mood);
  }

  setPlayerColor(color: string): void {
    if (color === this.playerColor) return;
    this.playerColor = color;
    this.paintPlayer();
  }

  private paintPlayer(): void {
    this.player.setAccent(this.playerColor);
    (this.marker.material as THREE.MeshBasicMaterial).color.set(this.playerColor);
    this.pathDots.setColor(this.playerColor);
  }

  setDoorFrames(frames: ReadonlyMap<string, DoorFrameState>): void {
    this.doorFrames?.set(frames);
  }

  setConnectorStates(states: ReadonlyMap<string, ConnectorState>): void {
    this.connectorLabels?.setStates(states);
  }

  setOpenDoors(open: ReadonlySet<string>): void {
    for (const [id, s] of this.doorOpen) s.target = open.has(id) ? 1 : 0;
  }

  setDecor(decor: SceneDecor): void {
    // Finishes apply to floors loaded from now on; GLB furnishings appear once parsed.
    void this.furnish.setDecor(decor);
    if (decor.playerLook) {
      // The player's look comes with the scenario: swap the figure for one that matches.
      const old = this.player;
      this.player = new Character(decor.playerLook, PALETTE.accent, this.playerMood);
      this.player.root.visible = old.root.visible;
      this.scene.remove(old.root);
      old.dispose();
      this.scene.add(this.player.root);
      this.paintPlayer();
    }
  }

  setNpcBadges(badges: ReadonlyMap<string, NpcBadge | undefined>): void {
    this.furnish.setBadges(badges);
  }

  setChatCone(cone: ChatConeShape | undefined): void {
    this.coneShape = cone;
    if (!cone && this.coneMesh) this.coneMesh.visible = false;
  }

  /** Lays the translucent triangle on the floor in front of the player and pulses it. */
  private updateChatCone(dt: number): void {
    const c = this.coneShape;
    if (!c) return;
    if (!this.coneMesh) {
      this.coneMesh = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshBasicMaterial({
          color: "#ffd24a",
          transparent: true,
          opacity: 0.3,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      this.coneMesh.renderOrder = 5;
      this.scene.add(this.coneMesh);
    }
    shapeChatCone(this.coneMesh.geometry, c, this.elevation);
    this.coneMesh.visible = true;
    this.coneClock += dt;
    (this.coneMesh.material as THREE.MeshBasicMaterial).opacity =
      0.28 + 0.2 * Math.sin(this.coneClock * 7);
  }

  setSpeech(who: string, text: string | undefined): void {
    if (who !== "player") {
      this.furnish.setSpeech(who, text);
      return;
    }
    if (this.playerBubble) {
      this.scene.remove(this.playerBubble);
      this.playerBubble.material.map?.dispose();
      this.playerBubble.material.dispose();
      this.playerBubble = undefined;
    }
    if (text === undefined) return;
    const canvas = drawSpeech(text, PALETTE.accent);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map, depthTest: false, transparent: true }),
    );
    sprite.renderOrder = 6;
    sprite.scale.set(canvas.width / 110, canvas.height / 110, 1);
    sprite.userData.height = canvas.height / 110;
    sprite.position.set(
      this.playerXZ[0],
      this.elevation + 2.0 + canvas.height / 220,
      this.playerXZ[1],
    );
    sprite.visible = !this.firstPerson;
    this.playerBubble = sprite;
    this.scene.add(sprite);
  }

  setHiddenRooms(hidden: ReadonlySet<string>): void {
    this.hiddenRooms = hidden;
    this.furnish.setHidden(hidden, this.views);
    this.useMarks?.setHidden(hidden);
    this.collectibleSprites?.setHidden(hidden);
    this.pictures?.setHidden(hidden);
    for (const [id, overlay] of this.roomOverlays) overlay.visible = hidden.has(id);
    const m = new THREE.Matrix4();
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const { mesh, rooms } of this.propRooms) {
      const base = mesh.userData.matrices as THREE.Matrix4[];
      rooms.forEach((room, i) => {
        const at = (mesh.userData.anchors as Vec2[])[i];
        const out = room !== undefined && at !== undefined;
        mesh.setMatrixAt(i, out && concealed(hidden, this.views, room, at) ? zero : (base[i] ?? m));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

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
    this.player.root.visible = !view;
    // At eye height a window looks out: give it a sky and ground to the horizon (SCR-270).
    this.renderer.setClearColor(view ? PALETTE.sky : PALETTE.background);
    this.outdoors.visible = Boolean(view);
    if (this.ceiling) this.ceiling.visible = Boolean(view);
    this.showWalls();
    if (this.playerBubble) this.playerBubble.visible = !view;
    this.camera.fov = view ? view.fovDeg : CAMERA_CONFIG.fovDeg;
    this.camera.near = view ? FIRST_PERSON_NEAR_M : THIRD_PERSON_NEAR_M;
    this.camera.updateProjectionMatrix();
    if (!view && was) {
      // Back in third person: start behind where the player was looking, no spring from afar.
      this.yawRad = lockedYaw(was.yaw);
      this.targetYaw = this.yawRad;
      this.follow.ready = false;
    }
  }

  rotateByDrag(dxPx: number): void {
    if (this.lockBehind) return;
    this.yawRad = yawAfterDrag(this.yawRad, dxPx);
    this.targetYaw = this.yawRad;
  }

  resetYaw(): void {
    this.targetYaw = this.defaultYaw;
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
  }

  private updateCamera(x: number, z: number, facing: number, moving: boolean, dt: number): void {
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
    this.sun.position.set(fx + sx, this.elevation + 18, fz + sz);
    this.sun.target.position.set(fx, this.elevation, fz);
    const cam = this.sun.shadow.camera;
    cam.left = -14;
    cam.right = 14;
    cam.top = 14;
    cam.bottom = -14;
    cam.updateProjectionMatrix();
  }

  /** Head-height camera looking along the first-person view (SCR-049). */
  private updateFirstPersonCamera(x: number, z: number, view: FirstPersonCamera): void {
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

  private updateCutaway(player: Vec2, dt: number): void {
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

  /** The empty holder of the colored borders; the session says which doors get one. */
  private addDoorFrames(
    group: THREE.Group,
    doors: readonly DynamicDoor[],
    config: WorldConfig,
  ): void {
    const lowered = this.fullWalls() ? undefined : CUTAWAY_CONFIG.cutHeightM;
    this.doorFrames = new DoorFrames(doors, this.elevation, config.lintelBottomM, lowered);
    group.add(this.doorFrames.group);
  }

  /** Hinged leaves of the automatic doors, all shut at first (SCR-031). */
  private addDoors(
    group: THREE.Group,
    doors: readonly DynamicDoor[],
    config: WorldConfig,
    finishes: SurfaceFinishes | undefined,
  ): void {
    this.doorOpen = new Map(doors.map((d) => [d.door.id, { now: 0, target: 0 }]));
    const colorOf = (d: DynamicDoor): string =>
      finishes?.doors?.get(d.door.id) ?? finishes?.defaultDoor ?? PALETTE.door;
    const make = (
      kind: "door-leaf" | "door-glass" | "door-knob",
      list: readonly DynamicDoor[],
      material: THREE.Material,
      shape: DoorBatch["shape"],
      geometry: THREE.BufferGeometry = unitBox(),
    ): void => {
      if (list.length === 0) return;
      const offsets: number[] = [];
      let count = 0;
      for (const d of list) {
        offsets.push(count);
        count += shape(d, 0).length;
      }
      const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, count));
      mesh.name = `boxes:${kind}`;
      // Glass is not picked or sight-blocking: a click or a look goes through it into the room.
      if (kind === "door-knob") {
        mesh.userData.pick = "box";
        mesh.userData.doorPart = true;
      }
      if (kind === "door-leaf") {
        mesh.userData.pick = "box";
        mesh.userData.doorPart = true;
        mesh.castShadow = true;
        const color = new THREE.Color();
        list.forEach((d, i) => {
          color.set(colorOf(d));
          for (let k = offsets[i] ?? 0; k < (offsets[i + 1] ?? count); k += 1)
            mesh.setColorAt(k, color);
        });
      }
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const batch: DoorBatch = { mesh, doors: list, offsets, shape };
      list.forEach((_, i) => {
        this.placeDoor(batch, i, 0);
      });
      this.doorBatches.push(batch);
      group.add(mesh);
    };
    make("door-leaf", doors, new THREE.MeshLambertMaterial(), (d, o) =>
      d.door.glazed ? glazedParts(d.door, config, o).frame : hingedLeaves(d.door, config, o),
    );
    make(
      "door-knob",
      doors,
      new THREE.MeshLambertMaterial({ color: DOOR_KNOB_COLOR }),
      (d, o) => doorKnobs(d.door, config, o),
      knobGeometry(config.doorLeafThicknessM),
    );
    make(
      "door-glass",
      doors.filter((d) => d.door.glazed),
      new THREE.MeshLambertMaterial({
        color: WINDOW_COLORS.glass,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      }),
      (d, o) => glazedParts(d.door, config, o).glass,
    );
  }

  private placeDoor(batch: DoorBatch, i: number, open: number): void {
    const d = batch.doors[i];
    if (!d) return;
    const m = new THREE.Matrix4();
    batch.shape(d, open).forEach((box, k) => {
      batch.mesh.setMatrixAt((batch.offsets[i] ?? 0) + k, boxMatrix(box, this.elevation, m));
    });
    // Ray tests (picking, sight) use these bounds: a moved leaf needs them measured again.
    batch.mesh.boundingSphere = null;
    batch.mesh.instanceMatrix.needsUpdate = true;
  }

  private animateDoors(dt: number): void {
    const step = dt > 0 ? dt / DOOR_ANIMATE_S : 1;
    for (const batch of this.doorBatches)
      batch.doors.forEach((d, i) => {
        const s = this.doorOpen.get(d.door.id);
        if (!s || s.now === s.target) return;
        s.now =
          s.target > s.now ? Math.min(s.target, s.now + step) : Math.max(s.target, s.now - step);
        this.placeDoor(batch, i, s.now);
      });
  }

  /** Room floors batched by color: a Work Week finish, else the room type's palette color. */
  private addSlabs(
    group: THREE.Group,
    slabs: FloorModel["geometry"]["slabs"],
    finish: (s: FloorModel["geometry"]["slabs"][number]) => string | undefined,
  ): void {
    const byColor = new Map<string, (typeof slabs)[number][]>();
    for (const s of slabs) {
      const color = finish(s) ?? PALETTE.floor[s.material];
      byColor.set(color, [...(byColor.get(color) ?? []), s]);
    }
    for (const [color, list] of byColor) {
      const mesh = new THREE.Mesh(
        planGeometry(list, this.elevation + 0.001),
        new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }),
      );
      mesh.receiveShadow = true;
      group.add(mesh);
    }
  }

  /** A shaded slab over each closed room, shown while its contents are hidden (SCR-031). */
  private addRoomOverlays(group: THREE.Group, slabs: FloorModel["geometry"]["slabs"]): void {
    this.roomOverlays = new Map();
    const material = new THREE.MeshBasicMaterial({
      color: PALETTE.hiddenRoom,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const s of slabs) {
      if (!s.enclosed) continue;
      const mesh = new THREE.Mesh(planGeometry([shade(s)], this.elevation + 0.012), material);
      mesh.visible = this.hiddenRooms.has(s.roomId);
      mesh.renderOrder = 1;
      this.roomOverlays.set(s.roomId, mesh);
      group.add(mesh);
    }
  }

  private addProps(group: THREE.Group, props: FloorModel["geometry"]["props"]): void {
    const byKind = new Map<PropKind, (typeof props)[number][]>();
    for (const p of props) byKind.set(p.kind, [...(byKind.get(p.kind) ?? []), p]);
    const q = new THREE.Quaternion();
    for (const [kind, list] of byKind) {
      const mesh = new THREE.InstancedMesh(
        propGeometry(kind),
        new THREE.MeshLambertMaterial({ vertexColors: true }),
        list.length,
      );
      const matrices = list.map((p) => {
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotationY);
        return new THREE.Matrix4().compose(
          new THREE.Vector3(p.position[0], this.elevation, p.position[1]),
          q,
          new THREE.Vector3(1, 1, 1),
        );
      });
      matrices.forEach((mat, i) => {
        mesh.setMatrixAt(i, mat);
      });
      mesh.userData.matrices = matrices;
      this.propRooms.push({ mesh, rooms: list.map((p) => p.roomId) });
      mesh.castShadow = true;
      mesh.name = `props:${kind}`;
      mesh.userData.pick = "prop";
      mesh.userData.anchors = list.map((p) => p.position);
      group.add(mesh);
    }
  }

  private disposeFloor(): void {
    this.scene.remove(this.floorGroup);
    this.walls = undefined;
    this.windows?.dispose();
    this.pictures?.dispose();
    this.pictures = undefined;
    this.windows = undefined;
    this.connectorLabels?.dispose();
    this.connectorLabels = undefined;
    this.doorFrames?.dispose();
    this.doorFrames = undefined;
    this.useMarks?.dispose();
    this.useMarks = undefined;
    this.collectibleSprites?.dispose();
    this.collectibleSprites = undefined;
    this.ceiling = undefined;
    this.doorBatches = [];
    this.propRooms = [];
    this.roomOverlays = new Map();
    this.floorGroup.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const mesh = o as THREE.Mesh;
      mesh.geometry.dispose();
      const mats: THREE.Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if ("map" in mat && mat.map instanceof THREE.Texture) mat.map.dispose();
        mat.dispose();
      }
    });
    this.floorGroup = new THREE.Group();
  }
}

/** A hidden room's shade, with a hole for each view through a window door (SCR-1131). */
function shade(slab: FloorModel["geometry"]["slabs"][number]): PlanMesh {
  if (slab.views.length === 0) return slab;
  const points = (p: readonly Vec2[]): THREE.Vector2[] =>
    p.map(([x, z]) => new THREE.Vector2(x, z));
  const outline: Vec2[] = [];
  for (let i = 0; i < slab.positions.length; i += 2)
    outline.push([slab.positions[i] ?? 0, slab.positions[i + 1] ?? 0]);
  const all = [...outline, ...slab.views.flat()];
  const faces = THREE.ShapeUtils.triangulateShape(points(outline), slab.views.map(points));
  return { positions: Float32Array.from(all.flat()), indices: Uint32Array.from(faces.flat()) };
}

/** The land around the building, shown in first person only: what the windows look out on. */
function outdoorGround(): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(OUTDOOR_RADIUS_M, 48),
    new THREE.MeshBasicMaterial({ color: PALETTE.outdoorGround }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  return mesh;
}

/** The windows of one floor, or none when its finishes ask for none. */
function floorWindows(
  model: FloorModel,
  config: WindowConfig | undefined,
): WindowPlacement[] | undefined {
  if (!config) return undefined;
  const { walls } = model.geometry;
  return placeWindows(model.floorId, walls, model.rooms, config, model.wallHeightM).placements;
}

function ring(inner: number, outer: number, color: string): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(inner, outer, 32),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.visible = false;
  return mesh;
}

function placeRing(mesh: THREE.Mesh, at: Vec2 | undefined, y: number): void {
  mesh.visible = at !== undefined;
  if (at) mesh.position.set(at[0], y, at[1]);
}

/** A dark slab under the whole building footprint, slightly below the room slabs. */
/** A ceiling over every room at wall height, shown in first person only. */
function ceilingPlane(slabs: FloorModel["geometry"]["slabs"], y: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    planGeometry(slabs, y),
    // Unlit: a ceiling faces away from the sun and would otherwise come out near black.
    new THREE.MeshBasicMaterial({ color: PALETTE.ceiling, side: THREE.DoubleSide }),
  );
  mesh.name = "ceiling";
  return mesh;
}

function groundPlane(model: FloorModel, elevation: number): THREE.Mesh {
  const g = model.grid;
  const w = g.width * g.cellM;
  const h = g.height * g.cellM;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshLambertMaterial({ color: PALETTE.ground }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(g.origin[0] + w / 2, elevation - 0.01, g.origin[1] + h / 2);
  mesh.receiveShadow = true;
  return mesh;
}
