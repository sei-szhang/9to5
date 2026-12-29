import { type StartingPoint } from "./starting-point";
import type { PerksConfig } from "./perks";
import type { PictureSpec } from "../world";
/**
 * Work Week content as the game reads it (docs/spec/04-world-format.md). The JSON schemas in
 * docs/schemas are the authority; these types cover the fields the game uses and are
 * only applied to documents that passed those schemas.
 */
import type { Levels, MinigameType } from "./minigames/types";
import type { PersonLookInput } from "../core";
import type { ManualWindow } from "../world";
import type { SocialAxis, SocialQuestion } from "./social";

/** A workday. */
export type Weekday = "mon" | "tue" | "wed" | "thu" | "fri";
/** Workdays in order, Monday first. */
export const WEEKDAYS: readonly Weekday[] = ["mon", "tue", "wed", "thu", "fri"];
/** How many days the world is played, Monday first: its `days`, else all five (SCR-1585). */
export const dayCount = (files: { readonly days?: number | undefined }): number =>
  files.days ?? WEEKDAYS.length;
/** Authored difficulty of a task, question or puzzle. */
export type Difficulty = "easy" | "medium" | "hard" | "extreme";
/** A plan point or size pair, meters. */
export type Pt = readonly [number, number];

/** A weekday and "HH:MM" time. */
export interface DayTime {
  readonly day: Weekday;
  readonly at: string;
}

/** Inclusive Reputation bounds that gate an NPC entry. */
export interface ReputationGate {
  readonly min?: number;
  readonly max?: number;
}

/** An NPC's nonambient entry for one day: a work conversation or a task offer. */
export type NpcOffer =
  | {
      readonly type: "conversation";
      readonly ep: number;
      readonly reputation?: ReputationGate;
      /** The work prompt to ask that day; left out, one is drawn (SCR-710). */
      readonly promptId?: string;
    }
  | {
      readonly type: "task";
      readonly taskId: string;
      readonly deadline: DayTime;
      readonly reputation?: ReputationGate;
    };

/**
 * Where a walking NPC goes (SCR-110): a random room of `rooms` each time, or the next room of
 * `rooms` in order, round and round.
 */
export type WalkWhere =
  | { readonly type: "random"; readonly rooms: readonly WalkRoom[] }
  | { readonly type: "route"; readonly rooms: readonly WalkRoom[] };

/** A walker's room: a space id on their own floor, or a space on any floor (SCR-450). */
export type WalkRoom = string | { readonly floorId: string; readonly spaceId: string };

/**
 * When a walking NPC sets off (SCR-110): after a random wait of `everyMinutes` game minutes,
 * again and again through the day, or at fixed times of day.
 */
export type WalkWhen =
  | {
      readonly type: "random";
      readonly everyMinutes: { readonly min: number; readonly max: number };
    }
  | { readonly type: "scheduled"; readonly times: readonly string[] };

/** An NPC who walks around the floor during the day (round-3 item 25, SCR-110). */
export interface NpcWalk {
  readonly where: WalkWhere;
  readonly when: WalkWhen;
}

/** An NPC: a person placed in a space, with an ambient pool and five daily entries. */
export interface NpcPlacement {
  readonly id: string;
  readonly personId: string;
  readonly floorId: string;
  readonly spaceId: string;
  /** Where they stand when idle, and where a walker starts each day. */
  readonly at: Pt;
  readonly ambientPoolId: string;
  /**
   * A fetch task this person offers again and again while the run is short of a day's Reputation
   * or social capital goal that its reward raises (SCR-2250): the sure way to that goal.
   */
  readonly favor?: string;
  /** The same for a low social goal: a task whose capital is below 0 (SCR-2340). */
  readonly favorLow?: string;
  readonly days: readonly {
    readonly day: Weekday;
    /** The scenarios this entry is for; left out, all of them (SCR-1521). */
    readonly scenarios?: readonly string[];
    readonly offer?: NpcOffer;
    /** A meeting of that day they offer, beside any other offer (SCR-290). */
    readonly meetingOffer?: {
      readonly meetingCandidateId: string;
      readonly reputation?: ReputationGate;
    };
  }[];
  /** Walks around the floor; omitted = stays at `at` all day (SCR-110). */
  readonly walk?: NpcWalk;
  /** Strolls about their own room now and then instead of standing still (SCR-976). */
  readonly wander?: boolean;
  /** Greets the player once a day (SCR-170); needs a greeting pool for their personality. */
  readonly greets?: boolean;
}

/** Where each file of a loaded world came from: paths relative to the world folder. */
export interface WorldPaths {
  /** The scenario's `9to5-setup` file (cfg/). */
  readonly setup: string;
  readonly blueprint: string;
  readonly furnishingBank: string;
  readonly furnishingLayout: string;
  readonly peopleBank: string;
  readonly dialogueBank: string;
  readonly triviaBank: string;
  readonly taskBank: string;
  readonly scheduleBank: string;
  readonly playerSchedule: string;
  readonly rules: string;
  readonly finishes?: string;
  readonly access?: string;
  readonly decorationBank?: string;
  readonly imageBank?: string;
  readonly pictures?: string;
  readonly audioBank?: string;
  readonly sounds?: string;
  readonly questionBank?: string;
  readonly endings?: string;
  readonly collectibles?: string;
  readonly perks?: string;
}

/**
 * `9to5-setup` v3 (SCR-050): how one scenario sets up the world (NPCs and bindings). The
 * file list moved to the `.world` package; the loader fills in `files` and `puzzleBanks` from it.
 */
export interface Setup {
  readonly format: "9to5-setup";
  readonly version: 3;
  readonly id: string;
  readonly buildingId: string;
  /** From the `.world` package (not in the setup file). */
  readonly files: WorldPaths;
  /** From the `.world` package's library (not in the setup file). */
  readonly puzzleBanks: readonly { readonly gameType: string; readonly file: string }[];
  readonly npcPlacements: readonly NpcPlacement[];
  readonly roomBindings: readonly {
    readonly key: string;
    readonly floorId: string;
    readonly spaceId: string;
    readonly entranceConnectionId: string;
  }[];
  readonly personBindings: readonly { readonly key: string; readonly npcId: string }[];
  readonly objectBindings: readonly { readonly key: string; readonly placementId: string }[];
  /** Objects with a task of their own (SCR-1050). */
  readonly objectTasks?: readonly ObjectTask[];
  /** Things to take and keep, with no task (SCR-1913). */
  readonly keptItems?: readonly KeptItem[];
  /** Shows the desktop's picture faintly behind every minigame (SCR-1054). */
  readonly minigameLogo?: boolean;
  /** The world's own words inside minigames (SCR-1053). */
  readonly minigameText?: readonly MinigameText[];
}

/** A thing the player takes from a bound object and keeps for the rest of the run (SCR-1913). */
export interface KeptItem {
  readonly id: string;
  /** An `objectBindings` key: where it is taken. */
  readonly key: string;
  readonly label: string;
  /** A picture for the inventory, from the image bank. */
  readonly imageId?: string;
  readonly scenarios?: readonly string[];
}

/** A title and a flavor line for one game, shown above its board. */
export interface MinigameText {
  readonly scenarios?: readonly string[];
  readonly gameType: string;
  readonly title?: string;
  readonly line?: string;
}

/** A task an object offers (SCR-1050): only minigames for now. */
export interface ObjectTask {
  readonly placementId: string;
  readonly name: string;
  readonly lines: readonly string[];
  readonly activity: { readonly type: "minigame"; readonly gameType: string };
  readonly days: readonly {
    readonly day: Weekday;
    readonly difficulty: Difficulty;
    readonly ep: number;
    readonly scenarios?: readonly string[];
  }[];
}

/** What a furnishing is for (interaction kind). */
export type FurnishingKind = "workstation" | "seat" | "pickup" | "decor" | "furniture";

/** A reusable furnishing type from the furnishing bank. */
export interface FurnishingDefinition {
  readonly id: string;
  readonly label: string;
  readonly kind: FurnishingKind;
  readonly sizeM: Pt;
  readonly solid: boolean;
  readonly color?: string;
  readonly modelKey?: string;
  /** A color mixed into every color of a base library model (SCR-2200). */
  readonly tint?: string;
  readonly assetPath?: string;
  readonly interactionOffsetM?: Pt;
}

/** `9to5-furnishing-bank`. */
export interface FurnishingBank {
  readonly format: "9to5-furnishing-bank";
  readonly version: 1 | 2;
  readonly id: string;
  readonly definitions: readonly FurnishingDefinition[];
}

/** One placed furnishing instance from the layout. */
export interface FurnishingPlacement {
  readonly id: string;
  readonly furnishingId: string;
  readonly floorId: string;
  readonly spaceId: string;
  readonly at?: Pt;
  readonly atPct?: Pt;
  readonly yawDeg: number;
  readonly interactionAt?: Pt;
  readonly canStart?: boolean;
  readonly scale?: number;
  readonly paletteId?: string;
  /** The days it is there; every day when unset (SCR-1062). */
  readonly days?: readonly Weekday[];
}

/** `9to5-furnishing-layout`. */
export interface FurnishingLayout {
  readonly format: "9to5-furnishing-layout";
  readonly version: 1 | 2;
  readonly id: string;
  readonly buildingId: string;
  readonly placements: readonly FurnishingPlacement[];
}

/** One picture of the image bank: SVG text or a picture file (SCR-550). */
export interface ImageDef {
  readonly id: string;
  readonly label: string;
  readonly svg?: string;
  readonly file?: string;
}

/** `9to5-image-bank`: the pictures walls and floors can show. */
export interface ImageBank {
  readonly format: "9to5-image-bank";
  readonly version: 1;
  readonly id: string;
  readonly images: readonly ImageDef[];
}

/** One picture on a wall or floor; `popup` makes it something to look at. */
export interface PictureEntry extends PictureSpec {
  readonly scenarios?: readonly string[];
  readonly imageId: string;
  readonly popup?: { readonly title?: string; readonly text: string };
}

/** `9to5-picture-layout`: where pictures hang and lie. */
export interface PictureLayout {
  readonly format: "9to5-picture-layout";
  readonly version: 1;
  readonly id: string;
  readonly buildingId: string;
  readonly pictures: readonly PictureEntry[];
  /** The company's picture behind the computer's desktop (SCR-1001). */
  readonly desktopImageId?: string;
}

/** `9to5-decoration-bank` v2: floor and wall color presets. */
export interface DecorationBank {
  readonly format: "9to5-decoration-bank";
  readonly version: 2;
  readonly id: string;
  readonly presets: readonly {
    readonly id: string;
    readonly label: string;
    readonly floorColor?: string;
    readonly wallColor?: string;
  }[];
}

/** `9to5-building-finishes`: default and per-room color presets. */
export interface BuildingFinishes {
  readonly format: "9to5-building-finishes";
  readonly version: 1;
  readonly id: string;
  readonly buildingId: string;
  readonly decorationBank?: string;
  readonly defaultPresetId?: string;
  readonly proceduralWindows?: boolean;
  /** Wall sign colors; white on dark grey when left out. */
  readonly signColors?: { readonly board: string; readonly text: string };
  /** Color of every door leaf without one of its own (SCR-975). */
  readonly defaultDoorColor?: string;
  /** Door leaves with their own color, by blueprint connection id. */
  readonly doorColors?: readonly { readonly connectionId: string; readonly color: string }[];
  /** Windows set by hand on a room's exterior wall (SCR-180). */
  readonly windows?: readonly ManualWindow[];
  readonly roomOverrides?: readonly {
    readonly floorId: string;
    readonly spaceId: string;
    readonly presetId?: string;
    readonly windows?: boolean;
  }[];
}

/** One door of an Access element. */
export interface DoorAccess {
  /** A door or double-door connection of the blueprint. */
  readonly connectionId: string;
  /** How the door stands at the start of every day. */
  readonly state: "open" | "closed";
  /** Access at the start of the run. */
  readonly access: "locked" | "unlocked";
  /** When a locked door unlocks by itself. */
  readonly unlocksAt?: DayTime;
  /** A task whose acceptance unlocks the door at once (SCR-1010). */
  readonly unlocksOnAccept?: string;
}

/** One floor of an Access element. */
export interface FloorAccess {
  readonly floorId: string;
  /** False: stairs and elevators refuse to go there until it unlocks. */
  readonly accessible: boolean;
  /** When an inaccessible floor opens by itself. */
  readonly unlocksAt?: DayTime;
}

/** `9to5-access`: which doors and floors a scenario starts with locked (SCR-201). */
export interface AccessConfig {
  readonly format: "9to5-access";
  readonly version: 1;
  readonly id: string;
  readonly buildingId: string;
  /** Doors not listed are closed and unlocked. */
  readonly doors: readonly DoorAccess[];
  /** Floors not listed are accessible. */
  readonly floors: readonly FloorAccess[];
}

/** One condition of an ending text (SCR-572); all conditions of a list must hold. */
export type EndingCondition =
  | { readonly kind: "choice"; readonly promptId: string; readonly choiceId: string }
  | { readonly kind: "task"; readonly taskId: string }
  /** Every item of a collectible set has been found, in this or an earlier run (SCR-1072). */
  | { readonly kind: "collection"; readonly setId: string }
  | { readonly kind: "epic"; readonly epicId: string }
  | { readonly kind: "reputation" | "pp"; readonly min?: number; readonly max?: number }
  | {
      readonly kind: "social";
      readonly axis: "skill" | "vibe" | "power" | "rules";
      readonly min?: number;
      readonly max?: number;
    };

/** One thing hidden in the building (SCR-1070). */
export interface Collectible {
  readonly id: string;
  readonly name: string;
  /** Shown in the inventory until it is found. */
  readonly hint: string;
  /** Shown once it has been found. */
  readonly flavor: string;
  readonly imageId: string;
  readonly floorId: string;
  readonly spaceId: string;
  /** Plan meters; else `atPct`, percent of the room's bounding box (default the middle). */
  readonly at?: readonly [number, number];
  readonly atPct?: readonly [number, number];
}

/** A group of collectibles; finishing it can add a line to an ending. */
export interface CollectibleSet {
  readonly id: string;
  readonly name: string;
  readonly items: readonly Collectible[];
}

/** `9to5-collectibles`: what there is to find. */
export interface CollectiblesConfig {
  readonly format: "9to5-collectibles";
  readonly version: 1;
  readonly id: string;
  readonly sets: readonly CollectibleSet[];
}

/** `9to5-endings`: how a scenario's week ends, put together from parts (SCR-572). */
export interface EndingsConfig {
  readonly format: "9to5-endings";
  readonly version: 1;
  readonly id: string;
  /** The first one whose conditions hold is shown; the last has none (the default). */
  readonly headlines: readonly {
    readonly id: string;
    readonly title: string;
    readonly text?: string;
    readonly when?: readonly EndingCondition[];
    readonly scenarios?: readonly string[];
    /** The goodbye chat that opens before the results (SCR-2220). */
    readonly farewell?: {
      readonly personId: string;
      readonly lines: readonly string[];
    };
    /** The week's EP and PP are multiplied by these when this ending is reached (SCR-1510). */
    readonly epMultiplier?: number;
    readonly ppMultiplier?: number;
  }[];
  /** Every one whose conditions hold is added, in order. */
  readonly lines: readonly {
    readonly id: string;
    readonly scenarios?: readonly string[];
    readonly text: string;
    readonly when?: readonly EndingCondition[];
  }[];
}

/** `9to5-people-bank`: fictional people and personalities. */
export interface PeopleBank {
  readonly format: "9to5-people-bank";
  readonly personalities: readonly {
    readonly id: string;
    readonly label: string;
    /** Left out when `capital` is given: the capital's bar color is shown (SCR-670). */
    readonly color?: string | undefined;
    /** The social capital this type stands for (SCR-670). */
    readonly capital?: SocialAxis | undefined;
    /** Instead of `capital`: two for a pair type, none for a neutral one (SCR-750). */
    readonly capitals?: readonly SocialAxis[] | undefined;
  }[];
  readonly people: readonly {
    readonly id: string;
    readonly name: string;
    readonly title: string;
    readonly personalityId: string;
    /** Looks (SCR-052); any field left out takes the default figure's. */
    readonly person?: PersonLookInput | undefined;
    /** How they speak in AI chat; without it, the personality's label (SCR-670). */
    readonly manner?: string | undefined;
  }[];
}

/** One line of an ambient, follow-up or greeting pool. */
export interface DialogueLine {
  readonly id: string;
  readonly text: string;
  /** Said on these days only, before the pool's other lines (SCR-1061). */
  readonly days?: readonly Weekday[];
  /** Said only once all these tasks are finished, before the pool's other lines (SCR-2510). */
  readonly after?: readonly string[];
}

/** One possible Reputation result of a work-talk answer: a signed amount and its chance. */
export interface ReputationOutcome {
  /** Reputation points (positive for a reward, negative for a penalty). */
  readonly reputation: number;
  /** Chance in percent (0 to 100). The reward and penalty chances of a choice add up to 100. */
  readonly percent: number;
}

/** A work conversation prompt: exactly three lettered choices that each risk Reputation. */
export interface DialoguePrompt {
  /** Seconds to answer; left out, by how much there is to read. */
  readonly seconds?: number;
  readonly id: string;
  /** Exactly one of `personalityId` (everyone of that type) and `personId` (one person). */
  readonly personalityId?: string;
  readonly personId?: string;
  readonly question: string;
  readonly choices: readonly {
    readonly id: string;
    readonly text: string;
    /** Doors and floors in `unlock` open when the roll gives the reward (SCR-331). */
    readonly reward: ReputationOutcome & { readonly unlock?: readonly string[] };
    readonly penalty: ReputationOutcome;
    /** The picture that gave this answer away, on an {@link DialoguePrompt.insight}. */
    readonly pictureId?: string;
  }[];
  readonly followUpPoolId: string;
  /** The scenarios that use it; left out, all of them (SCR-1520). */
  readonly scenarios?: readonly string[];
  /** One more answer for a player who has looked at the picture it names (SCR-1063). */
  readonly insight?: DialogueInsight;
}

/** An answer the player has to find out first. */
export interface DialogueInsight {
  readonly id: string;
  readonly pictureId: string;
  readonly text: string;
  readonly reward: ReputationOutcome;
  readonly penalty: ReputationOutcome;
}

/** `9to5-dialogue-bank`. */
export interface DialogueBank {
  readonly format: "9to5-dialogue-bank";
  readonly linePools: readonly {
    readonly id: string;
    readonly personalityId?: string;
    readonly personId?: string;
    readonly use: "ambient" | "follow-up" | "greeting";
    readonly scenarios?: readonly string[];
    readonly lines: readonly DialogueLine[];
  }[];
}

/** `9to5-question-bank`: every question NPCs ask, but trivia. */
export interface QuestionBank {
  readonly format: "9to5-question-bank";
  /** Work talks, which change Reputation. */
  readonly reputation: readonly DialoguePrompt[];
  /** The social test without an AI, which changes social capital. */
  readonly social: readonly SocialQuestion[];
}

/** A five-choice question. */
export interface TriviaQuestion {
  /** Seconds to answer; left out, by how much there is to read. */
  readonly seconds?: number;
  readonly id: string;
  readonly categoryId: string;
  readonly subcategoryId?: string;
  readonly difficulty?: Difficulty;
  readonly question: string;
  readonly choices: readonly { readonly id: string; readonly text: string }[];
  readonly correctChoiceId: string;
  readonly explanation: string;
  readonly sourceUrl?: string;
}

/** `9to5-trivia-bank`. */
export interface TriviaBank {
  readonly format: "9to5-trivia-bank";
  readonly categories: readonly {
    readonly id: string;
    readonly label: string;
    readonly subcategories?: readonly { readonly id: string; readonly label: string }[];
  }[];
  readonly questions: readonly TriviaQuestion[];
}

/** One prebuilt Sudoku level (4×4 or 6×6). */
export interface SudokuPuzzle {
  readonly id: string;
  readonly difficulty: Difficulty;
  readonly givens: readonly (readonly number[])[];
  readonly solution: readonly (readonly number[])[];
  /** Time limit (SCR-760); untimed when left out. */
  readonly seconds?: number;
}

/** `9to5-puzzle-bank` (the levels of one minigame). */
export interface PuzzleBank {
  readonly format: "9to5-puzzle-bank";
  readonly gameType: string;
  readonly id: string;
  /** Sudoku levels, or the levels of the bank's minigame (SCR-500). */
  readonly puzzles: readonly (SudokuPuzzle | Levels[MinigameType])[];
}

/** How a trivia task picks its questions. */
export type TriviaSelection =
  | { readonly mode: "fixed"; readonly questionIds: readonly string[] }
  | {
      readonly mode: "draw";
      readonly categoryId: string;
      readonly subcategoryId?: string;
      readonly count: number;
      readonly difficulty?: Difficulty;
    };

/** How a minigame task picks its puzzles. */
export type PuzzleSelection =
  | { readonly mode: "fixed"; readonly puzzleIds: readonly string[] }
  | { readonly mode: "draw"; readonly count: number; readonly difficulty?: Difficulty };

/** What a task asks the player to do. */
export type TaskActivity =
  | { readonly type: "talk"; readonly personKey: string }
  | {
      readonly type: "fetch";
      readonly pickupKey: string;
      readonly recipientKey: string;
      readonly itemLabel: string;
      /** A picture of the item for the inventory, from the image bank (SCR-1073). */
      readonly itemImageId?: string;
    }
  | {
      readonly type: "trivia";
      readonly selection: TriviaSelection;
      /** Object binding key: the task is played at that object (SCR-570). */
      readonly placeKey?: string;
    }
  | {
      readonly type: "minigame";
      readonly gameType: string;
      readonly selection: PuzzleSelection;
      readonly placeKey?: string;
      /** A shorter time limit than the level's own (SCR-760). */
      readonly seconds?: number;
      /** A finished attempt can be played again, and pays again (SCR-650). */
      readonly repeatable?: boolean;
      /** An abandoned attempt is taken back: the task is offered again (SCR-1551). */
      readonly retryAfterAbandon?: boolean;
    };

/** A reusable task from the task bank. */
export interface TaskDefinition {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly difficulty: Difficulty;
  readonly activity: TaskActivity;
  /** Ids of tasks that must be finished before this one can be accepted (SCR-240). */
  readonly requires?: readonly string[];
  /** The epic this task belongs to (SCR-240). */
  readonly epicId?: string;
  readonly reward: {
    readonly ep: number;
    readonly ppMin: number;
    readonly ppMax: number;
    /** Reputation a fully right result adds (SCR-2250). */
    readonly reputation?: number;
    /** Points a fully right result adds to each social capital the offering person's type stands for. */
    readonly capital?: number;
    /** Blueprint door and floor ids a fully right result unlocks for the rest of the run (SCR-330). */
    readonly unlock?: readonly string[];
  };
}

/** A group of related tasks, with an optional reward for finishing all of them (SCR-240). */
export interface EpicDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly reward?: {
    readonly ep: number;
    readonly pp: number;
    readonly unlock?: readonly string[];
  };
}

/** `9to5-task-bank`. */
export interface TaskBank {
  readonly format: "9to5-task-bank";
  readonly epics?: readonly EpicDefinition[];
  readonly tasks: readonly TaskDefinition[];
}

/** `9to5-schedule-bank`: email texts and meeting definitions. */
export interface ScheduleBank {
  readonly format: "9to5-schedule-bank";
  /** The picture of a meeting here, shown while people talk in one (SCR-2460). */
  readonly meetingImageId?: string;
  readonly emails: readonly {
    readonly id: string;
    readonly sender: string;
    readonly subject: string;
    readonly body: string;
  }[];
  readonly meetings: readonly {
    readonly id: string;
    readonly title: string;
    readonly taskIds: readonly string[];
    /** Authored opening dialogue shown when the meeting starts (SCR-210). */
    readonly dialogue?: readonly { readonly speaker: string; readonly text: string }[];
    /** Reputation questions (dialogue bank prompt ids) asked after the tasks (SCR-210). */
    readonly promptIds?: readonly string[];
    /**
     * What whoever sent the meeting says at a step, by its task or prompt id: the context, and why
     * it has to be done (SCR-1941).
     */
    readonly briefing?: Readonly<Record<string, string>>;
  }[];
}

/** A task offer attached to a scheduled email. */
export interface ScheduledOffer {
  readonly id: string;
  readonly taskId: string;
  readonly deadline: DayTime;
}

/** An email occurrence at a fixed time of a weekday. */
export interface ScheduledEmail {
  readonly id: string;
  readonly emailId: string;
  readonly at: string;
  readonly offers?: readonly ScheduledOffer[];
  readonly meetingCandidateId?: string;
}

/** A meeting occurrence that the day may draw. */
export interface MeetingCandidate {
  readonly id: string;
  readonly meetingId: string;
  readonly start: string;
  readonly end: string;
  readonly roomKey: string;
  /**
   * For a meeting no email or NPC offers: "HH:MM" on its day when the game sends its
   * invitation (before its start). Absent: 09:00.
   */
  readonly appearsAt?: string;
}

/** `9to5-player-schedule-setup`: the week of mail and meeting pools. */
export interface PlayerSchedule {
  readonly format: "9to5-player-schedule-setup";
  readonly days: readonly {
    readonly day: Weekday;
    readonly emails: readonly ScheduledEmail[];
    readonly meetingsToSelect: number;
    readonly meetingCandidates: readonly MeetingCandidate[];
  }[];
}

/** `9to5-gameplay-rules`: clock and system constants. */
export interface GameplayRules {
  readonly format: "9to5-gameplay-rules";
  readonly clock: {
    readonly dayStart: string;
    readonly dayEnd: string;
  };
  readonly reputation: { readonly start: number; readonly min: number; readonly max: number };
  readonly meeting: { readonly joinCutoffMinutes: number; readonly latestEnd: string };
}

/** Every file of a loaded world, after schema validation. */
export interface WorldFiles {
  readonly setup: Setup;
  readonly furnishingBank: FurnishingBank;
  readonly furnishingLayout: FurnishingLayout;
  readonly peopleBank: PeopleBank;
  readonly dialogueBank: DialogueBank;
  readonly triviaBank: TriviaBank;
  readonly taskBank: TaskBank;
  readonly scheduleBank: ScheduleBank;
  readonly playerSchedule: PlayerSchedule;
  /** How many days the world is played; five when left out (see {@link dayCount}). */
  readonly days?: number | undefined;
  /** What the world calls its starting point (SCR-2000); a computer when left out. */
  readonly startingPoint?: StartingPoint | undefined;
  readonly rules: GameplayRules;
  readonly puzzleBanks: readonly PuzzleBank[];
  readonly finishes: BuildingFinishes | undefined;
  /** Locked doors and closed floors (SCR-201); absent: everything is open to the player. */
  readonly access?: AccessConfig | undefined;
  /** The texts a finished week ends with (SCR-572); absent: the scorecard alone. */
  readonly endings?: EndingsConfig | undefined;
  /** Things hidden in the building (SCR-1070). */
  readonly collectibles?: CollectiblesConfig | undefined;
  /** Perks to buy with EP (SCR-1290). */
  readonly perks?: PerksConfig | undefined;
  readonly decorationBank: DecorationBank | undefined;
  readonly imageBank: ImageBank | undefined;
  readonly pictures: PictureLayout | undefined;
  readonly audioBank: AudioBank | undefined;
  readonly sounds: SoundLayout | undefined;
  /** Questions for "Test social interaction" without an LLM (SCR-160); a built-in one if absent. */
  readonly questionBank: QuestionBank;
}

/** A problem found while loading a world, naming the file and the affected ID. */
export interface WorldProblem {
  readonly file: string;
  readonly id: string | undefined;
  readonly message: string;
  /** A warning is shown to the author but stops neither saving nor playing (SCR-332). */
  readonly severity?: "warning";
}

/** What can make a sound effect, in the order the editor lists them. */
export const SOUND_CUES = [
  "door",
  "door-locked",
  "stairs",
  "elevator",
  "mail",
  "task-done",
  "points",
  "minigame-win",
  "minigame-miss",
  "meeting-start",
] as const;
/** Something that happens in play and can make a sound. */
export type SoundCue = (typeof SOUND_CUES)[number];

/** Music loops; effects and voices play once. */
export type ClipKind = "music" | "effect" | "voice";

/** One sound of the audio bank. */
export interface AudioClip {
  readonly id: string;
  readonly label: string;
  readonly kind: ClipKind;
  /** The file, relative to the bank. */
  readonly file: string;
  /** How it should sound; added to the prompt an audio AI gets. */
  readonly mood?: string;
  /** Who made it, a person or an AI. */
  readonly credit?: string;
}

/** `9to5-audio-bank`: the sounds a world can play. */
export interface AudioBank {
  readonly format: "9to5-audio-bank";
  readonly version: 1;
  readonly id: string;
  readonly clips: readonly AudioClip[];
}

/** `9to5-sound-layout`: which clip plays on which floor and for which event. */
export interface SoundLayout {
  readonly format: "9to5-sound-layout";
  readonly version: 1;
  readonly id: string;
  readonly buildingId: string;
  /** The feel of the whole world's music, for the prompts. */
  readonly mood?: string;
  readonly music?: {
    /** Plays on a floor that names no music of its own. */
    readonly default?: string;
    readonly floors?: readonly { readonly floorId: string; readonly clipId: string }[];
  };
  /** Several clips for one cue are variations: one is picked each time. */
  readonly effects?: readonly { readonly cue: SoundCue; readonly clipIds: readonly string[] }[];
  readonly greetings?: {
    /** The voices NPCs share out between them. */
    readonly voices: readonly string[];
    /** An NPC who always has one voice. */
    readonly people?: readonly { readonly personId: string; readonly clipId: string }[];
  };
}
