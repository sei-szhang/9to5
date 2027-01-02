import { type EmoteId, type Mood, type StyleId, type Vec2 } from "../../core";
import { type CharacterPose } from "../character";
import { type FloorModel } from "../../world";
import { type PickResult } from "../picking";
import { type DoorFrameState } from "../door-frames";
import { type ConnectorState } from "../connector-labels";
import { type SceneDecor } from "../furnishings";
import { type OverheadMark, type Usable } from "../use-marks";
import { type CollectibleVisual } from "../collectibles";
import { type NpcBadge } from "../badge";
import { type ChatConeShape } from "../chat-cone";

/** Graphics presets (doc 07 §9). */
export type QualityPreset = "low" | "medium" | "high";

/** Options of `createRenderer`. */
export interface RenderOptions {
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
  /** Default: the Lifelike style. */
  readonly style?: StyleId;
}

/** An entity as the renderer sees it (built from sim snapshots by the game). */
interface RenderEntity {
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

/** Renderer counters for the F3 overlay. */
export interface RenderStats {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly frameMs: number;
}

/** Handle returned by `createRenderer` (doc 07 §8). */
export interface RenderHandle {
  loadFloor(model: FloorModel): void;
  update(frame: FrameInput): void;
  pick(screenX: number, screenY: number): PickResult;
  setQuality(q: QualityPreset): void;
  /** Redraws everything in another style; the floor, camera and game state stay. */
  setStyle(style: StyleId): void;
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
  /** Minutes since midnight that light the world; undefined keeps the style's own light. */
  setTimeOfDay(minute: number | undefined): void;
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
  /** The player (`"player"`) or an NPC makes an emote (SCR-2660). */
  emote(who: string, emote: EmoteId): void;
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
  resetView(): void;
  /** Locks the camera behind the player: its yaw follows the player's facing (no drag turns it). */
  setCameraLock(locked: boolean): void;
  /**
   * First-person view at head height (SCR-049), or undefined for the third-person camera. The
   * player's head and speech bubble are hidden (looking down shows their body), the rooms get
   * ceilings and every wall stands at full height, also with Low walls on.
   */
  setFirstPerson(view: FirstPersonCamera | undefined): void;
  resize(width: number, height: number, pixelRatio: number): void;
  stats(): RenderStats;
  /** Settles once the shaders of what is on screen are compiled, or soon after at the latest. */
  ready(): Promise<void>;
  dispose(): void;
}
