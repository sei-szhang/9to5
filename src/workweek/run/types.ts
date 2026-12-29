import type { TalkLine } from "../meeting-talk";
import {
  type Collectible,
  type DayTime,
  type DialogueLine,
  type DialoguePrompt,
  type Difficulty,
  type EpicDefinition,
  type NpcPlacement,
  type ObjectTask,
  type TaskDefinition,
  type TriviaQuestion,
} from "../types";
import { type Meeting, type MeetingStatus } from "../meetings";
import { type Board } from "../sudoku";
import { type Levels, type MinigameType } from "../minigames";
import { type PerkId } from "../perks";
import { type CapitalLead, type SocialAward, type SocialAxis } from "../social";
import { type PersonLookInput } from "../../core";

/** An offer from Inbox or an NPC (docs/spec/05-gameplay.md, "Offers"). */
export interface Offer {
  readonly id: string;
  readonly task: TaskDefinition;
  readonly deadline: DayTime;
  /** "object": a game an object offers (SCR-1050), rewarded or practice. */
  readonly source: "mail" | "npc" | "meeting" | "object";
  readonly npcId?: string;
  /** Who it came from: the email's sender or the NPC's name. */
  readonly origin?: string;
  status: "open" | "accepted" | "expired";
  /** A favor, offered while a Reputation or social capital goal is short (SCR-2250). */
  readonly favor?: boolean;
  /** How often the task was abandoned and offered again (SCR-1551). */
  abandoned?: number;
}

/** A delivered Inbox message. */
export interface InboxMessage {
  readonly id: string;
  readonly day: number;
  readonly at: string;
  readonly sender: string;
  readonly subject: string;
  readonly body: string;
  readonly offerIds: readonly string[];
  /** For a meeting invitation: the meeting occurrence it invites to. */
  meetingId?: string;
  read: boolean;
}

/** What the player did about a meeting (round 3 items 27–29). */
export interface MeetingState {
  /**
   * Answer to the invitation: none yet, accepted, declined, or deleted from the calendar. Only
   * accepted meetings are on the calendar (SCR-290).
   */
  rsvp: "none" | "accepted" | "declined";
  /** Week minute the meeting was accepted, and who it was accepted from. */
  acceptedAt?: number;
  acceptedFrom?: string;
  /** The calendar teleport to the entrance was used (once per meeting). */
  teleported: boolean;
  /** Attendance, set by the meeting flow: joined (in the room), abandoned or attended. */
  attendance: "none" | "joined" | "abandoned" | "attended";
  /** Progress through the meeting's chain, once joined (SCR-210). */
  flow?: MeetingFlow;
}

/** Where the player is in a joined meeting. */
export interface MeetingFlow {
  /** Index into the chain: the tasks, then the reputation questions. */
  step: number;
  /** Lines of the step's talk the player has heard (SCR-2460). */
  heard?: number;
  /** Help raised the chances of the current question by this much. */
  boost?: number;
  /** The question given up, so that the meeting can go on. */
  skipped?: string;
  /** The outcome of each answered question, by prompt id. */
  readonly answers: Record<string, PromptResult>;
}

/** What answering a reputation question did. */
export interface PromptResult {
  readonly choiceId: string;
  readonly delta: number;
  readonly won: boolean;
  readonly percent: number;
}

/** What answering a work talk did. */
export interface TalkReply {
  readonly line: DialogueLine | undefined;
  readonly delta: number;
  readonly won: boolean;
  readonly percent: number;
  /** What it did to the locks the answer names (SCR-331). */
  readonly access?: string;
}

/** What the meeting dialog shows. */
export interface MeetingView {
  /** The line being said before this step can start (SCR-2460); undefined once all are heard. */
  readonly talk: (TalkLine & { readonly index: number; readonly total: number }) | undefined;
  readonly meeting: Meeting;
  /** Meeting tasks and questions in the chain, and the 0-based one shown. */
  readonly total: number;
  readonly index: number;
  readonly step:
    | { readonly kind: "task"; readonly attempt: TaskAttempt }
    | {
        readonly kind: "prompt";
        readonly prompt: DialoguePrompt;
        readonly odds: Readonly<Record<string, number>>;
        readonly helped: boolean;
        readonly result: PromptResult | undefined;
      };
  /** The current step is finished; the chain can move on (or be submitted, if it is the last). */
  readonly stepDone: boolean;
}

/** A meeting as the calendar and the invitations show it. */
export interface CalendarEntry {
  readonly meeting: Meeting;
  readonly status: MeetingStatus;
  readonly state: Readonly<MeetingState>;
  /** Room number or name, when the plan has one. */
  readonly room: string | undefined;
  readonly taskCount: number;
  /** The run pays EP, so the meeting's rewards name it. */
  readonly paysEp: boolean;
  /** EP and PP the meeting's tasks paid, once the player attended or left it. */
  readonly result: { readonly ep: number; readonly pp: number } | undefined;
}

/** A meeting status change seen by `WorkWeekRun.advance`. */
export interface MeetingStatusChange {
  readonly meeting: Meeting;
  readonly status: MeetingStatus;
  readonly previous: MeetingStatus | undefined;
}

/** Whether the calendar teleport may be used now, and why not. */
export type TeleportCheck =
  | { readonly ok: true; readonly meeting: Meeting }
  | {
      readonly ok: false;
      readonly reason: "unknown" | "not-starting" | "used" | "declined" | "locked";
      readonly message: string;
    };

/** Trivia progress of an attempt: the selected questions and the answers given. */
export interface TriviaState {
  readonly questions: readonly TriviaQuestion[];
  readonly answers: Record<string, string>;
  /** Wrong choice ids hidden by help, by question id. */
  readonly eliminated: Record<string, string[]>;
}

/** Sudoku progress of an attempt: the selected puzzle and the current entries. */
export interface SudokuState {
  readonly gameType: string;
  readonly puzzleId: string;
  /** The time limit, and the seconds of it used (SCR-760); untimed without one. */
  readonly seconds?: number;
  elapsed?: number;
  readonly givens: Board;
  board: Board;
}

/** Progress of a minigame attempt other than Sudoku (SCR-500). */
export interface GameState {
  readonly gameType: MinigameType;
  readonly level: Levels[MinigameType];
  /** Seeds what the game shuffles, so reopening the panel shows the same board. */
  readonly seed: number;
  helped: boolean;
  /** The game's own progress, kept while the panel is closed. */
  progress?: unknown;
}

/** An accepted task (one attempt per offer). */
export interface TaskAttempt {
  /** Mastermind solved it: the panel goes straight to the result (SCR-1750). */
  solvedByHint?: boolean;
  readonly id: string;
  readonly offer: Offer;
  status: "active" | "completed" | "abandoned" | "expired";
  /** How many times a repeatable task was started over (SCR-650). */
  readonly plays?: number;
  /** Week minute at which the offer was accepted. */
  readonly acceptedAt: number;
  /** Week minute at which it was completed (solved, failed or done). */
  completedAt?: number;
  /** For a completed attempt: base quality 0…1. */
  quality?: number;
  /** For a completed minigame: the quality times what speed or misses took off; scales PP. */
  score?: number;
  /** The finished play a replay started from: abandoning the replay goes back to it. */
  previous?: TaskAttempt;
  /** No more replays: a replay was abandoned. */
  closed?: boolean;
  /** The play given up last was a replay: this is the finished one it started from. */
  gaveUp?: boolean;
  /** "solved", "failed" (submitted unsuccessful) or "done". */
  outcome?: "solved" | "failed" | "done";
  readonly trivia?: TriviaState;
  readonly sudoku?: SudokuState;
  readonly game?: GameState;
  /** Fetch tasks: true while the player carries the item this attempt owns (SCR-190). */
  carrying?: boolean;
}

/** What an object with a task offers now (SCR-1050). */
export interface ObjectOffer {
  readonly task: ObjectTask;
  /** What a game started now would be. */
  readonly difficulty: Difficulty;
  /** EP of today's rewarded game; undefined when today has none. */
  readonly ep: number | undefined;
  /** Today's rewarded game, once started. */
  readonly game: TaskAttempt | undefined;
  /** The last practice game started today. */
  readonly practice: TaskAttempt | undefined;
  /** Today's rewarded game is there to be started. */
  readonly fresh: boolean;
}

/** One line of the inventory log: what happened to a fetched item, when and where (SCR-340). */
export interface InventoryEntry {
  /** The item\'s own picture, when its task names one. */
  readonly imageId?: string | undefined;
  readonly action: "picked-up" | "delivered" | "dropped";
  /** Week minute. */
  readonly minute: number;
  /** The task's item label ("Welcome parcel"). */
  readonly item: string;
  /** Title of the task the item belongs to; none for a kept item. */
  readonly task?: string;
  /** Where the player was: the last room they entered, if any. */
  readonly floorId?: string;
  readonly spaceId?: string;
  /** For a delivery to a person: their name. */
  readonly to?: string;
}

/** One task of an epic as the task list shows it (SCR-242). */
export interface EpicTask {
  readonly task: TaskDefinition;
  /** Locked: a required task is not finished yet. Open: nothing stands in the way. */
  readonly state: "locked" | "open" | "active" | "done";
  /** Titles of the required tasks still to finish. */
  readonly waitingFor: readonly string[];
  /** Where to get it: "Accept it in your Inbox" (`WorkWeekRun.whereToGet`). */
  readonly next: string;
}

/** An epic with the progress of the run. */
export interface EpicView {
  readonly epic: EpicDefinition;
  /** In chain order: a task comes after the tasks it requires. */
  readonly tasks: readonly EpicTask[];
  /** Doors and floors a finished task of the epic failed to unlock and that are still locked. */
  readonly stillLocked: readonly string[];
  readonly done: number;
}

/** A meeting the player finished or left, with what it paid in total (SCR-304). */
export interface MeetingDone {
  readonly meeting: Meeting;
  readonly attended: boolean;
  readonly ep: number;
  readonly pp: number;
  readonly reputation: number;
}

/** A finished work conversation: who it was with and the EP it earned. */
export interface TalkDone {
  readonly npcId: string;
  readonly name: string;
  readonly ep: number;
  /** How far the answer moved Reputation, after clamping. */
  readonly reputation: number;
  /** A talk with Reputation at stake that did not pay off. */
  readonly backfired: boolean;
}

/** A Reputation requirement as the NPC dialog shows it (SCR-302). */
export interface ReputationGate {
  readonly min: number | undefined;
  readonly max: number | undefined;
  /** "Today" or the weekday name the entry belongs to. */
  readonly day: string;
  readonly what: "task offer" | "work talk";
  /** True when the present Reputation satisfies it. */
  readonly met: boolean;
}

/** EP and PP earned once, by a completed task or a finished work conversation. */
export interface Earning {
  /** 0-based weekday it was earned on. */
  readonly day: number;
  readonly ep: number;
  readonly pp: number;
  /** The attempt id, or `talk:<NPC>/<day>` for a conversation. */
  readonly source: string;
}

/**
 * Everything a run changes, copied at a day boundary so the run can go back to it (SCR-039).
 * Opaque to callers: pass it back to `WorkWeekRun.restore` of the same world.
 */
export interface RunSnapshot {
  readonly misses?: number;
  readonly won?: boolean;
  readonly inventory?: InventoryEntry[];
  readonly entered?: Set<string>;
  readonly helpFullAt?: number;
  readonly teleportReady?: Map<PerkId, number>;
  readonly picked?: Set<string>;
  readonly kept?: Set<string>;
  readonly inbox: InboxMessage[];
  readonly offers: Map<string, Offer>;
  readonly attempts: Map<string, TaskAttempt>;
  readonly reputation: number;
  readonly now: number;
  readonly delivered: Set<string>;
  readonly retired: Set<string>;
  readonly prompts: Map<string, string>;
  readonly promptBoost: Map<string, number>;
  readonly talked: Set<string>;
  readonly socialSkips: Map<string, number>;
  readonly socialHints: Set<string>;
  readonly ambientCount: Map<string, number>;
  readonly objectGames?: Map<string, TaskAttempt>;
  readonly earnings: Earning[];
  readonly aiMessages: number;
  readonly autoplayed?: boolean;
  /** Social capital totals and awards (SCR-090); absent in older saves. */
  readonly social?: Record<SocialAxis, number>;
  readonly capitalLead?: CapitalLead;
  readonly socialAwards?: SocialAward[];
  /** Person ids the player has seen (SCR-670); absent in older saves. */
  readonly seen?: Set<string>;
  /** Person ids the player has talked with (SCR-1770); absent in older saves. */
  readonly met?: Set<string>;
  /** Meeting answers, teleports and attendance, and the meetings already announced (SCR-140). */
  readonly meetingStates?: Map<string, MeetingState>;
  /** The answer picked for each reputation question (SCR-572). */
  readonly choices?: Map<string, string>;
  /** For day objectives (SCR-531): lowest Reputation and Help uses by day, days checked in. */
  readonly lowReputation?: Map<number, number>;
  readonly lost?: boolean;
  readonly helpByDay?: Map<number, number>;
  readonly checkedIn?: Set<number>;
  /** Pictures looked at (SCR-1063); absent in older saves. */
  readonly seenPictures?: Set<string>;
  /** Doors and floors unlocked so far (SCR-202); absent in older saves. */
  readonly unlocked?: Set<string>;
}

/** Leaving work early (SCR-571). */
export interface GoHome {
  readonly ready: boolean;
  /** The day ends by itself once ready (SCR-1972). */
  readonly auto: boolean;
  /** What still has to be done first. */
  readonly waiting: readonly string[];
  /** What leaving now would miss. */
  readonly missed: readonly string[];
}

/** The availability badge of an NPC. */
export type BadgeKind = "ambient" | "conversation" | "task" | "meeting";

/** A Reputation requirement on something an NPC has today (SCR-2492). */
export interface NpcRequirement {
  readonly what: "task" | "talk" | "meeting";
  readonly min?: number | undefined;
  readonly max?: number | undefined;
  readonly met: boolean;
}

/** What the NPC panel shows. */
export interface NpcView {
  readonly placement: NpcPlacement;
  readonly name: string;
  readonly title: string;
  readonly personality: { readonly label: string; readonly color: string };
  readonly badge: BadgeKind;
  readonly prompt: DialoguePrompt | undefined;
  /** Reward chance in percent for each choice of {@link prompt} after any help (penalty = 100 - it). */
  readonly promptOdds: Readonly<Record<string, number>>;
  /** True when help already raised today's odds. */
  readonly promptHelped: boolean;
  /** Says more of this NPC's entries open at another Reputation, when there are any. */
  readonly gateHint: string | undefined;
  /** Today's Reputation requirement, else the next one still closed (SCR-302). */
  readonly gate: ReputationGate | undefined;
  /** The NPC's looks, for the portrait. */
  readonly look: PersonLookInput | undefined;
  readonly conversationEp: number | undefined;
  readonly offer: Offer | undefined;
  /** Their favor, while it helps a goal the run is short of (SCR-2250). */
  readonly favor: Offer | undefined;
  /** The meeting they offer today that can still be accepted (SCR-290). */
  readonly meetingOffer: CalendarEntry | undefined;
  /** Active talk tasks whose objective is this NPC. */
  readonly talkTasks: readonly TaskAttempt[];
  /** Active fetch tasks whose item is carried and whose recipient is this NPC (SCR-190). */
  readonly turnInTasks: readonly TaskAttempt[];
}

/** A room, or a whole floor, the player has just explored. */
export interface Discovered {
  /** A room entered, a floor reached, or every room of a floor entered. */
  readonly kind: "room" | "floor" | "all";
  readonly floorId: string;
  readonly ep: number;
  /** The room's number or name for a room, else the floor's label; none when unlabeled. */
  readonly name?: string | undefined;
}

/** One place of a collectible set as the inventory shows it. */
export interface CollectibleSlot {
  readonly item: Collectible;
  /** Picked up in this run, so gone from the office. */
  readonly here: boolean;
  /** Found at some time, in this run or an earlier one. */
  readonly found: boolean;
}

/** What picking a collectible up shows. */
export interface CollectibleFind {
  readonly item: Collectible;
  readonly set: string;
  /** Never found before, in any run. */
  readonly first: boolean;
  /** Items of the set found so far, over all runs. */
  readonly got: number;
  readonly total: number;
}

/** A tester code typed in chat (SCR-1751). */
export type CheatCode = "epm" | "win" | "unl" | "auto";

/** The roll of a reputation answer: under `percent` it pays off. */
export interface PromptRoll {
  /** 0 up to 100. */
  readonly roll: number;
  readonly percent: number;
  readonly won: boolean;
}
