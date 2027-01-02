import type { PerfRecord } from "./perf-record";
import type { FpsCap, StyleId } from "../../core";
import { type FloorChoice } from "../../sim";
import { type Mood, type Vec2 } from "../../core";
import { type QualityPreset } from "../../render";
import { type SessionScene } from "../workweek-scene";
import { type AccessState } from "../../workweek";
import { type SessionPerks } from "../map-info";
import { type RunStats } from "../run-stats";

/** HUD state published to the Play screen (doc 08 §8). */
export interface HudState {
  readonly floorName: string;
  readonly roomLabel: string | undefined;
  readonly hint: string | undefined;
  readonly choice: FloorChoice | undefined;
  readonly fade: number;
  /** How many teleports there have been: each one plays a short effect (SCR-1782). */
  readonly warp: number;
  readonly debug: DebugInfo | undefined;
  /** The 9to5 clock (issue #29). */
  readonly clock:
    | {
        readonly label: string;
        readonly dayName: string;
        readonly progress: number;
        /** 0-based weekday (0 = Monday), counting up past Friday. */
        readonly day: number;
        /** Minutes since midnight, 540 … 1020. */
        readonly minute: number;
        /** The label with seconds ("9:05:09 AM"), for the clock bar. */
        readonly labelSeconds: string;
      }
    | undefined;
}

/** F3 overlay values (doc 07 §9). */
export interface DebugInfo {
  readonly fps: number;
  readonly frameMs: number;
  readonly drawCalls: number;
  readonly triangles: number;
  readonly tickMs: number;
  readonly cellFlags: string;
  /** How long preparing the floors took before the first frame, ms. */
  readonly floorLoadMs: number | undefined;
}

/** The player's frontal view cone (SCR-049; the chat cone of round-3 item 17 uses it). */
export interface ViewCone {
  readonly floorId: string;
  readonly origin: Vec2;
  /** Plan angle the player faces. */
  readonly facing: number;
  /** Unit plan vector of `facing`. */
  readonly direction: Vec2;
  readonly halfAngle: number;
  readonly range: number;
  /** True when a plan point on `floorId` lies in the cone. */
  readonly contains: (p: Vec2) => boolean;
}

/** What the session tells the sound player. */
export type SessionSound =
  | { readonly t: "floor"; readonly floorId: string }
  | { readonly t: "cue"; readonly cue: "door" | "door-locked" | "stairs" | "elevator" };

/** Options of `GameSession`. */
export interface SessionOptions {
  readonly canvas: HTMLCanvasElement;
  readonly minimap: HTMLCanvasElement;
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
  /** Camera turn speed multiplier for drags (settings). */
  readonly cameraRotationSpeed?: number;
  /** Show the performance overlay (settings; no hotkey). */
  readonly perfStats?: boolean;
  /** Most frames drawn a second (settings). */
  readonly fpsCap?: FpsCap;
  /** Takes newly counted frame timings to keep (SCR-2190). */
  readonly onPerf?: ((record: PerfRecord) => void) | undefined;
  /** The frame rate has stayed low at a quality that can be lowered (SCR-2323). */
  readonly onSlow?: ((fps: number) => void) | undefined;
  /** Rendering style (settings). */
  readonly style?: StyleId;
  readonly seed: number;
  /**
   * Where to start: a room (`{ floorId, roomId }`, the blueprint Test button), "random" for a
   * random room (human feedback 5), or undefined for the building's spawn rules.
   */
  readonly start?: { readonly floorId: string; readonly roomId: string } | "random" | undefined;
  /** A blueprint test: the map shows every floor and room, and teleports to any of them. */
  readonly testing?: boolean | undefined;
  /** Real minutes per workday (settings `game.dayLengthMinutes`); undefined = no clock. */
  readonly dayLengthMinutes?: number | undefined;
  /** False keeps the light still (a Challenge has no time of day). */
  readonly daylight?: boolean | undefined;
  /** Game speed (SCR-1110): 1 is normal. Change it in a run with `setSpeed`. */
  readonly speed?: number | undefined;
  readonly onHud: (hud: HudState) => void;
  readonly onNotice: (text: string) => void;
  /** Opens the computer station's screen (issue #40). */
  readonly onComputer?: () => void;
  /** The player tries a way out that is open: ask whether to leave work (SCR-2591). */
  readonly onExitDoor?: () => void;
  /** Work Week furnishings, NPCs, start computer and spawn (SCR-033). */
  readonly scene?: SessionScene | undefined;
  /** Locked doors and floors of the run (SCR-201). */
  readonly access?: AccessState | undefined;
  /** The run's perks (SCR-1300). */
  readonly perks?: SessionPerks | undefined;
  /** The player changed floor, or did something that makes a sound (SCR-820). */
  readonly onSound?: (sound: SessionSound) => void;
  /** An NPC who greets says hello to the player (once a day each, SCR-170). */
  readonly onGreet?: (npcId: string) => void;
  /** An NPC says hello to another one on the player's floor (SCR-1111). */
  readonly onPeerGreet?: (npcId: string, text: string, near: boolean) => void;
  /** NPCs in the player's room: seeing one reveals their personality type (SCR-670). */
  readonly onSee?: (npcIds: readonly string[]) => void;
  /** The player uses a spot (talks to an NPC) within reach. */
  readonly onSpot?: (id: string) => void;
  /** The player uses a pickup (a shelf or parcel a fetch task names) within reach (SCR-190). */
  readonly onPickup?: (id: string) => void;
  /** True once a collectible is out of the office (SCR-1070). */
  readonly collected?: (id: string) => boolean;
  /** How much of a floor has been explored (SCR-1075). */
  readonly explored?: (
    floorId: string,
  ) =>
    { readonly seen: number; readonly total: number; readonly left: readonly string[] } | undefined;
  /** The player is now in this room (SCR-190: room recipients of a fetch task). */
  readonly onEnterRoom?: (floorId: string, roomId: string) => void;
  /** The player moved or clicked somewhere themselves: auto play lets go. */
  readonly onManual?: () => void;
  /** A click on the minimap opens the full-floor map (human feedback). */
  readonly onOpenMap?: () => void;
  /**
   * The workday `day` (0-based) reached 17:00 (human feedback 26). With this set, the session holds
   * at 17:00 until `GameSession.nextDay` or `GameSession.restartAt`; without it the
   * next day starts by itself.
   */
  readonly onDayEnd?: (day: number) => void;
  /** Per-day counters for the scorecard: distance, rooms and floor changes (SCR-039). */
  readonly stats?: RunStats;
  /** The color of the player's arrow and target; neutral grey when unset (SCR-977). */
  readonly playerColor?: () => string;
  /** The player's expression (SCR-1470). */
  readonly playerMood?: () => Mood;
  /** A world with no scenario is only a building: nothing in it is unknown (SCR-1685). */
  readonly everythingKnown?: boolean;
}

/** Where the player is, for the full-floor map (issue #23). */
export interface MapView {
  readonly floorId: string;
  readonly pos: Vec2;
  readonly facing: number;
  readonly viewDir: Vec2;
}
