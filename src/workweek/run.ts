import { endingOf, type Ending } from "./endings";
import { collectiblesOf, completeSets } from "./collectibles";
import { objectDifficulty, objectGameTask } from "./object-tasks";
import {
  dayReport,
  goalNames,
  objectiveDay,
  type DayReport,
  type ChallengePath,
  type ScenarioRules,
} from "./objectives";
import { onDay, Rng, type PersonLookInput } from "../core";
import { AccessState, type Unlocked, firstOffers } from "./access";
import { puzzlePool, triviaPool } from "./check";
import {
  boostedProbability,
  DEFAULT_HELP_COOLDOWN_MINUTES,
  pickEliminations,
  reputationHelpBoost,
  solveMost,
} from "./help";
import type { PerkId } from "./perks";
import {
  SOCIAL_AWARD_CAP,
  SOCIAL_AXES,
  boundScores,
  addScores,
  dampenHalo,
  spanOf,
  presetRanges,
  rangesFor,
  rollScores,
  zeroScores,
  askSocialQuestion,
  hasResults,
  type AskedSocialQuestion,
  type SocialAward,
  type SocialAxis,
  type SocialRanges,
  type SocialScores,
  type SocialRange,
  nextLead,
  NO_LEAD,
  type CapitalLead,
} from "./social";
import {
  AUTOPLAY_THOUGHTS,
  BREAK_THOUGHT,
  markPassed,
  REPUTATION_MARKS,
  SOCIAL_MARKS,
  strongest,
  type Mark,
} from "./thoughts";
import {
  greetingPoolsFor,
  personalityLook,
  pinnedPromptIds,
  socialPreset,
  socialQuestionsFor,
  workPromptsFor,
  type Person,
  type PersonalityLook,
} from "./personality";
import {
  DEFAULT_JOIN_MINUTES,
  meetingStatus,
  resolveMeetings,
  type Meeting,
  type MeetingStatus,
} from "./meetings";
import { isSolved, startBoard, type Board } from "./sudoku";
import {
  capSeconds,
  findLevel,
  GAME_SECONDS,
  gameScore,
  isMinigameType,
  rulesOf,
  type Answers,
  type Levels,
  type MinigameType,
} from "./minigames";
import { dayName, deadlineMinute, formatClock, minutesOf, weekMinute } from "./time";
import {
  WEEKDAYS,
  dayCount,
  type NpcPlacement,
  type DayTime,
  type DialogueLine,
  type DialoguePrompt,
  type EpicDefinition,
  type WorldFiles,
  type ScheduledEmail,
  type TaskDefinition,
  type TriviaQuestion,
  type SudokuPuzzle,
  type Collectible,
  type ObjectTask,
  type Difficulty,
} from "./types";

/** "09:05" for 545. */
function clockText(minute: number): string {
  const two = (n: number): string => String(n).padStart(2, "0");
  return `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
}

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
/** 17:00: no offer can be accepted or activity started at or after it. */
const DAY_END = minutesOf("17:00");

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
  rsvp: "none" | "accepted" | "declined" | "removed";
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
  /** EP and PP the meeting's tasks paid, once the player attended or left it. */
  readonly result: { readonly ep: number; readonly pp: number } | undefined;
}

/** A meeting status change seen by {@link WorkWeekRun.advance}. */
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
  /** Title of the task the item belongs to. */
  readonly task: string;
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
  /** Where to get it: "Accept it in your Inbox" ({@link WorkWeekRun.whereToGet}). */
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
 * Opaque to callers: pass it back to {@link WorkWeekRun.restore} of the same world.
 */
export interface RunSnapshot {
  readonly misses?: number;
  readonly won?: boolean;
  readonly inventory?: InventoryEntry[];
  readonly entered?: Set<string>;
  readonly helpFullAt?: number;
  readonly teleportReady?: Map<PerkId, number>;
  readonly windUntil?: number;
  readonly picked?: Set<string>;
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

/**
 * Base PP of a submitted result (docs/spec/05-gameplay.md, "Rewards"): PP min plus quality
 * times the range, to the nearest integer with exact halves rounded up. May be negative.
 */
export function basePp(
  reward: { readonly ppMin: number; readonly ppMax: number },
  quality: number,
): number {
  return Math.floor(reward.ppMin + quality * (reward.ppMax - reward.ppMin) + 0.5);
}

/** Leaving work early (SCR-571). */
export interface GoHome {
  readonly ready: boolean;
  /** What still has to be done first. */
  readonly waiting: readonly string[];
  /** What leaving now would miss. */
  readonly missed: readonly string[];
}

/** The place key of a task played at a place (SCR-570). */
/** A practice game at an object: no reward. */
export function isPractice(a: TaskAttempt): boolean {
  return a.offer.source === "object" && a.offer.task.reward.ep === 0;
}

function placeKeyOf(t: TaskDefinition): string | undefined {
  const a = t.activity;
  return a.type === "trivia" || a.type === "minigame" ? a.placeKey : undefined;
}

/** The availability badge of an NPC. */
export type BadgeKind = "ambient" | "conversation" | "task" | "meeting";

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
  /** The meeting they offer today that can still be accepted (SCR-290). */
  readonly meetingOffer: CalendarEntry | undefined;
  /** Active talk tasks whose objective is this NPC. */
  readonly talkTasks: readonly TaskAttempt[];
  /** Active fetch tasks whose item is carried and whose recipient is this NPC (SCR-190). */
  readonly turnInTasks: readonly TaskAttempt[];
}

/** What of `lines` can be said on `day`: the lines of that day, else those of every day (SCR-1061). */
function linesToday(lines: readonly DialogueLine[], day: number): readonly DialogueLine[] {
  const today = lines.filter((l) => l.days && onDay(l.days, day));
  return today.length > 0 ? today : lines.filter((l) => !l.days);
}

/** The tasks of one epic, each after the tasks of the epic it requires; else in bank order. */
function chainOrder(tasks: readonly TaskDefinition[]): TaskDefinition[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const out = new Set<TaskDefinition>();
  const seen = new Set<string>();
  const visit = (t: TaskDefinition): void => {
    if (seen.has(t.id)) return;
    seen.add(t.id);
    for (const id of t.requires ?? []) {
      const before = byId.get(id);
      if (before) visit(before);
    }
    out.add(t);
  };
  for (const t of tasks) visit(t);
  return [...out];
}

/** Perk tuning (SCR-1300): the walking perks, and how long a teleport takes to recharge. */
const BRISK_PACE = 1.1;
const WIND_PACE = 1.25;
const WIND_MINUTES = 30;
const TELEPORT_COOLDOWN_MINUTES = 120;

/** EP for the first time a room is entered, and for having entered every room of a floor (SCR-1075). */
export const DISCOVERY_EP = { room: 1, floor: 5 } as const;

/** A room, or a whole floor, the player has just explored. */
export interface Discovered {
  readonly kind: "room" | "floor";
  readonly floorId: string;
  readonly ep: number;
  /** The room's number or name; none for a whole floor or an unlabeled room. */
  readonly room?: string | undefined;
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

/** Stable 32-bit hash of a string (FNV-1a), for per-event random streams. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

function sample<T>(items: readonly T[], count: number, rng: Rng): T[] {
  const pool = [...items];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = rng.int(0, i);
    [pool[i], pool[j]] = [pool[j] as T, pool[i] as T];
  }
  return pool.slice(0, count);
}

/** The open quiz question, when help can still gray a wrong answer of it. */
function helpableQuestion(t: TriviaState): TriviaState["questions"][number] | undefined {
  const q = t.questions.find((x) => t.answers[x.id] === undefined);
  const wrong = q?.choices.filter(
    (c) => c.id !== q.correctChoiceId && !t.eliminated[q.id]?.includes(c.id),
  );
  return (wrong?.length ?? 0) >= 2 ? q : undefined;
}

/** Whether help can still raise a chance (in percent) of a reputation question. */
function canBoost(percents: readonly number[]): boolean {
  return percents.some((p) => boostedProbability(p / 100, 0.05) * 100 > p);
}

/**
 * One Work Week run (Work Week 1.1 rules): Inbox delivery, offers and their deadlines, task
 * attempts with trivia and Sudoku state, NPC badges and work conversations. Time comes in
 * through {@link advance}; every random choice uses a stream seeded by the run seed and the
 * logical event (offer id, npc/day), so unrelated actions never change it. Pure: no DOM.
 */
export class WorkWeekRun {
  readonly inbox: InboxMessage[] = [];
  readonly offers = new Map<string, Offer>();
  readonly attempts = new Map<string, TaskAttempt>();
  /** EP and PP earned so far, in order (SCR-039). */
  readonly earnings: Earning[] = [];
  /** Pick-ups, deliveries and drops of fetched items, oldest first (SCR-340). */
  readonly inventory: InventoryEntry[] = [];
  /** The room the player entered last, for the inventory log. */
  private playerRoom: { floorId: string; spaceId: string } | undefined;
  reputation: number;
  /** Rooms the player has been in, as `floorId/spaceId` (SCR-1075). */
  private readonly entered = new Set<string>();
  /** Collectibles picked up in this run (SCR-1070). */
  private readonly picked = new Set<string>();
  /** Every collectible ever found: the world's records, not part of a day's save. */
  private readonly record = new Set<string>();
  private readonly discoveredListeners = new Set<(d: Discovered) => void>();
  private readonly foundListeners = new Set<(id: string) => void>();
  /** Auto play had the wheel at some point: the run earns no EP and sets no records. */
  autoplayed = false;
  /** LLM replies received in chat (local chat and AI Chat); the end-of-day scorecard reads it. */
  aiMessages = 0;
  /** Week minute of the last {@link advance}. */
  now = weekMinute(0, "09:00");
  /** Social capital totals, -100..100 per axis (SCR-090). */
  social: Record<SocialAxis, number> = zeroScores();
  /** The leading social capital, which colors the player's arrow and target (SCR-977). */
  capitalLead: CapitalLead = NO_LEAD;
  /** Person ids the player has shared a room with. */
  private readonly seen = new Set<string>();
  /** Every social capital award of the run, oldest first. */
  readonly socialAwards: SocialAward[] = [];
  private readonly delivered = new Set<string>();
  private readonly retired = new Set<string>();
  /** Frozen prompt per `npc/day`, and conversations finished that day. */
  private readonly prompts = new Map<string, string>();
  private readonly talked = new Set<string>();
  /** Social questions given up, by NPC. */
  private readonly socialSkips = new Map<string, number>();
  /** Misses of a Challenge run so far (SCR-1630). */
  misses = 0;
  /** True once a Challenge's trophy was taken. */
  won = false;
  /** Counts restores, so that a Challenge tried again draws new questions. */
  private round = 0;
  /** Help boost (probability points, 0.05 to 0.25) on today's prompt, by `npc/day`. */
  private readonly promptBoost = new Map<string, number>();
  private readonly ambientCount = new Map<string, number>();
  private readonly listeners = new Set<() => void>();
  private readonly completedListeners = new Set<(a: TaskAttempt) => void>();
  private readonly pickedListeners = new Set<(got: readonly TaskAttempt[]) => void>();
  private readonly talkListeners = new Set<(t: TalkDone) => void>();
  private readonly meetingAnswerListeners = new Set<(change: number) => void>();
  private readonly meetingDoneListeners = new Set<(d: MeetingDone) => void>();
  private readonly socialListeners = new Set<(a: SocialAward) => void>();
  private readonly openedListeners = new Set<(t: TaskDefinition) => void>();
  private readonly epicListeners = new Set<(e: EpicDefinition) => void>();
  private readonly unlockListeners = new Set<(u: Unlocked) => void>();
  /** Locked doors and floors of the run (SCR-201). */
  readonly access: AccessState;
  private readonly tasks: ReadonlyMap<string, TaskDefinition>;
  /** The week's meetings, resolved at run start from the Schedule element (SCR-140). */
  readonly meetings: readonly Meeting[];
  private readonly meetingStates = new Map<string, MeetingState>();
  /** Questions authored for meetings: work talks do not use them. */
  private readonly meetingPromptIds: ReadonlySet<string>;
  /** Work prompts that a day of the setup names; other days do not draw them (SCR-710). */
  private readonly pinnedPrompts: ReadonlySet<string>;
  private readonly lastStatus = new Map<string, MeetingStatus>();
  private readonly lowReputation = new Map<number, number>();
  /** Set once Reputation has fallen below the scenario's minimum: the run is lost (SCR-1450). */
  private lost = false;
  private readonly helpByDay = new Map<number, number>();
  /** The answer picked for each reputation question, by prompt id, for the endings (SCR-572). */
  private readonly choices = new Map<string, string>();
  private readonly checkedIn = new Set<number>();
  private readonly checkInListeners = new Set<(r: DayReport) => void>();
  private readonly statusListeners = new Set<(c: MeetingStatusChange) => void>();
  private readonly thoughtListeners = new Set<(text: string) => void>();
  private thoughtCount = 0;

  constructor(
    readonly files: WorldFiles,
    readonly seed: number,
    /** Room number or name by `floorId/spaceId`, for "where is it" texts. */
    private readonly roomLabels: ReadonlyMap<string, string> = new Map(),
    /** The scenario's Task Help Request cooldown in in-game hours (1 to 8, default 2). */
    helpCooldownHours?: number,
    /** Names of the blueprint's doors and floors by id ({@link accessNames}). */
    names?: ReadonlyMap<string, string>,
    /** The scenario's starting values and daily objectives (SCR-530). */
    readonly scenarioRules: ScenarioRules = {},
    /** The rooms of each floor that count as explorable ({@link explorableRooms}). */
    private readonly rooms: ReadonlyMap<string, readonly string[]> = new Map(),
  ) {
    this.helpCooldownMinutes =
      helpCooldownHours === undefined
        ? DEFAULT_HELP_COOLDOWN_MINUTES
        : Math.round(Math.min(8, Math.max(1, helpCooldownHours)) * 60);
    if (this.hasPerk("quick-recharge")) this.helpCooldownMinutes /= 2;
    this.reputation = scenarioRules.start?.reputation ?? files.rules.reputation.start;
    if (this.hasPerk("first-impression"))
      this.reputation = Math.min(files.rules.reputation.max, this.reputation + 10);
    this.social = { ...this.social, ...scenarioRules.start?.social } as Record<SocialAxis, number>;
    this.tasks = new Map(files.taskBank.tasks.map((t) => [t.id, t]));
    this.access = new AccessState(
      files.access,
      files.taskBank,
      names,
      files.dialogueBank.prompts,
      firstOffers(files),
    );
    this.access.advance(this.now);
    this.meetings = resolveMeetings(files, (event) => this.rng(event));
    this.meetingPromptIds = new Set(files.scheduleBank.meetings.flatMap((m) => m.promptIds ?? []));
    this.pinnedPrompts = pinnedPromptIds(files.setup.npcPlacements);
    this.syncMeetings(false);
  }

  /** How many days the run has, Monday first (SCR-1585). */
  get dayCount(): number {
    return dayCount(this.files);
  }

  /** Calls `fn` with each thought the player has; returns the unsubscribe function (SCR-854). */
  onThought(fn: (text: string) => void): () => void {
    this.thoughtListeners.add(fn);
    return () => this.thoughtListeners.delete(fn);
  }

  /**
   * The player thinks: at a mark just reached, `"break"` after leaving a minigame, or `"autoplay"`
   * now and then while auto play has the wheel.
   */
  think(about: "break" | "autoplay" | Mark): void {
    const thoughts = this.scenarioRules.thoughts;
    const lines =
      about === "break"
        ? (thoughts?.break ?? [BREAK_THOUGHT])
        : about === "autoplay"
          ? AUTOPLAY_THOUGHTS
          : thoughts?.[about.topic]?.[String(about.mark)];
    if (!lines?.length) return;
    this.thoughtCount += 1;
    const [text] = sample(lines, 1, this.rng(`thought:${String(this.thoughtCount)}`));
    if (text !== undefined) for (const fn of this.thoughtListeners) fn(text);
  }

  /** Calls `fn` after every change; returns the unsubscribe function. */
  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Calls `fn` whenever a task is completed (solved, failed or finished); returns the unsubscribe. */
  onCompleted(fn: (a: TaskAttempt) => void): () => void {
    this.completedListeners.add(fn);
    return () => this.completedListeners.delete(fn);
  }

  /** Calls `fn` when task items are picked up, by hand or by auto play (SCR-1121). */
  onPickedUp(fn: (got: readonly TaskAttempt[]) => void): () => void {
    this.pickedListeners.add(fn);
    return () => this.pickedListeners.delete(fn);
  }

  /** Calls `fn` when a room or a whole floor is explored for the first time (SCR-1075). */
  onDiscovered(fn: (d: Discovered) => void): () => void {
    this.discoveredListeners.add(fn);
    return () => this.discoveredListeners.delete(fn);
  }

  /** Calls `fn` with each collectible found for the first time ever; returns the unsubscribe. */
  onFound(fn: (id: string) => void): () => void {
    this.foundListeners.add(fn);
    return () => this.foundListeners.delete(fn);
  }

  /** The rooms of a floor explored so far, of those that can be; undefined when none count. */
  exploredOn(floorId: string): { seen: number; total: number; left: string[] } | undefined {
    const rooms = this.rooms.get(floorId) ?? [];
    if (rooms.length === 0) return undefined;
    const left = rooms.filter((id) => !this.entered.has(`${floorId}/${id}`));
    return { seen: rooms.length - left.length, total: rooms.length, left };
  }

  /** Pays the first visit of a room and of a floor's last room. The start room pays nothing. */
  private explore(floorId: string, spaceId: string): void {
    const key = `${floorId}/${spaceId}`;
    if (this.entered.has(key)) return;
    const first = this.entered.size === 0;
    this.entered.add(key);
    if (!first) this.payDiscovery("room", floorId, `room:${key}`, this.roomLabel(floorId, spaceId));
    const all = this.exploredOn(floorId);
    if (all?.left.length === 0 && this.rooms.get(floorId)?.includes(spaceId))
      this.payDiscovery("floor", floorId, `floor:${floorId}`);
    this.changed();
  }

  private payDiscovery(
    kind: Discovered["kind"],
    floorId: string,
    source: string,
    room?: string,
  ): void {
    const ep = DISCOVERY_EP[kind];
    this.earnings.push({ day: this.today().day, ep, pp: 0, source });
    for (const fn of this.discoveredListeners) fn({ kind, floorId, ep, room });
  }

  // --- Collectibles (SCR-1070) ---

  /** Brings in what earlier runs of the world found. */
  loadRecord(ids: Iterable<string>): void {
    for (const id of ids) this.record.add(id);
    this.changed();
  }

  /**
   * True while the collectible is not lying in the office: picked up in this run, or the reward of
   * a Challenge path that is not done yet (SCR-1672).
   */
  collected(id: string): boolean {
    return this.picked.has(id) || this.sealed(id);
  }

  private sealed(id: string): boolean {
    const path = this.challenge?.paths.find((p) => p.collectible === id);
    return path !== undefined && !this.pathDone(path);
  }

  /** Every set with its places, for the inventory. */
  collections(): { id: string; name: string; slots: CollectibleSlot[] }[] {
    return (this.files.collectibles?.sets ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      slots: s.items.map((item) => ({
        item,
        here: this.picked.has(item.id),
        found: this.record.has(item.id) || this.picked.has(item.id),
      })),
    }));
  }

  /** Picks up collectible `id`; undefined for none such or one already picked up in this run. */
  takeCollectible(id: string): CollectibleFind | undefined {
    const item = collectiblesOf(this.files.collectibles).find((c) => c.id === id);
    if (!item || this.collected(id)) return undefined;
    const first = !this.record.has(id);
    this.picked.add(id);
    this.record.add(id);
    if (first) for (const fn of this.foundListeners) fn(id);
    this.changed();
    return this.findOf(id, first);
  }

  /** What the popup of a picked up collectible shows. */
  findOf(id: string, first: boolean): CollectibleFind | undefined {
    for (const s of this.files.collectibles?.sets ?? []) {
      const item = s.items.find((c) => c.id === id);
      if (!item) continue;
      const got = s.items.filter((c) => this.record.has(c.id)).length;
      return { item, set: s.name, first, got, total: s.items.length };
    }
    return undefined;
  }

  /** Calls `fn` when a work conversation is answered (it earned EP); returns the unsubscribe. */
  onTalkDone(fn: (t: TalkDone) => void): () => void {
    this.talkListeners.add(fn);
    return () => this.talkListeners.delete(fn);
  }

  /** Calls `fn` with the Reputation change of each answered meeting question. */
  onMeetingAnswer(fn: (change: number) => void): () => void {
    this.meetingAnswerListeners.add(fn);
    return () => this.meetingAnswerListeners.delete(fn);
  }

  /** Calls `fn` when the player finishes or leaves a meeting; returns the unsubscribe. */
  onMeetingDone(fn: (d: MeetingDone) => void): () => void {
    this.meetingDoneListeners.add(fn);
    return () => this.meetingDoneListeners.delete(fn);
  }

  /** Calls `fn` for every social capital award; returns the unsubscribe. */
  onSocialAward(fn: (a: SocialAward) => void): () => void {
    this.socialListeners.add(fn);
    return () => this.socialListeners.delete(fn);
  }

  /** Calls `fn` when doors or floors unlock (by time or as a reward); returns the unsubscribe. */
  onUnlocked(fn: (u: Unlocked) => void): () => void {
    this.unlockListeners.add(fn);
    return () => this.unlockListeners.delete(fn);
  }

  /** Calls `fn` when finishing a task meets the last requirement of another. */
  onTaskOpened(fn: (t: TaskDefinition) => void): () => void {
    this.openedListeners.add(fn);
    return () => this.openedListeners.delete(fn);
  }

  private announceOpened(done: TaskDefinition): void {
    for (const t of this.files.taskBank.tasks) {
      if (!t.requires?.includes(done.id) || this.missingRequirements(t).length > 0) continue;
      if ([...this.attempts.values()].some((a) => a.offer.task.id === t.id)) continue;
      // Only the first time: a repeat of `done` opens nothing new.
      const times = [...this.attempts.values()].filter(
        (a) => a.status === "completed" && a.offer.task.id === done.id,
      ).length;
      if (times === 1) for (const fn of this.openedListeners) fn(t);
    }
  }

  /** Calls `fn` when the last task of an epic is finished; returns the unsubscribe. */
  onEpicCompleted(fn: (e: EpicDefinition) => void): () => void {
    this.epicListeners.add(fn);
    return () => this.epicListeners.delete(fn);
  }

  // ---- Task chains and epics (SCR-240 to SCR-242) -----------------------------------------

  private finishedTaskIds(): Set<string> {
    return new Set(
      [...this.attempts.values()]
        .filter((a) => a.status === "completed")
        .map((a) => a.offer.task.id),
    );
  }

  /** Titles of the tasks `task` requires that are not finished yet; empty when it can be taken. */
  missingRequirements(task: TaskDefinition): string[] {
    if (!task.requires) return [];
    const done = this.finishedTaskIds();
    return task.requires.filter((id) => !done.has(id)).map((id) => this.tasks.get(id)?.title ?? id);
  }

  private personName(npcId: string): string {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return this.files.peopleBank.people.find((p) => p.id === c?.personId)?.name ?? npcId;
  }

  /** The delivered Inbox offer of a task that can still be taken. */
  private inInbox(taskId: string): boolean {
    return [...this.offers.values()].some(
      (o) =>
        o.source === "mail" &&
        o.task.id === taskId &&
        o.status === "open" &&
        deadlineMinute(this.graced(o.deadline)) > this.now,
    );
  }

  /** The offers of a task still to come: who or what makes them, and from which week minute. */
  private laterOffers(taskId: string): { at: number; text: string }[] {
    const today = this.today().day;
    const out: { at: number; text: string }[] = [];
    for (const c of this.files.setup.npcPlacements)
      for (const d of c.days) {
        const day = WEEKDAYS.indexOf(d.day);
        if (d.offer?.type !== "task" || d.offer.taskId !== taskId || day < today) continue;
        const made = this.offers.get(`${c.id}/${String(day)}`);
        if (made && made.status !== "open") continue;
        if (deadlineMinute(d.offer.deadline) <= this.now) continue;
        if (day === today && !this.gateOpen(d.offer.reputation)) continue;
        const room = this.roomOf(c.id);
        const where = room ? ` in room ${room}` : "";
        const name = this.personName(c.id);
        const text =
          day === today
            ? `Ask ${name}${where} for it`
            : `${name} offers it on ${DAY_NAMES[day] ?? d.day}`;
        out.push({ at: weekMinute(day, "09:00"), text });
      }
    this.files.playerSchedule.days.forEach((d, day) => {
      for (const e of d.emails) {
        if (this.delivered.has(e.id) || !e.offers?.some((o) => o.taskId === taskId)) continue;
        const at = weekMinute(day, e.at);
        const when = `${DAY_NAMES[day] ?? d.day} ${formatClock(minutesOf(e.at))}`;
        out.push({ at, text: `It arrives by mail on ${when}` });
      }
    });
    return out.sort((a, b) => a.at - b.at);
  }

  /** What the player does next to get a task they have not accepted (SCR-360). */
  whereToGet(task: TaskDefinition): string {
    if (this.inInbox(task.id)) return "Accept it in your Inbox, at your computer";
    const meetings = this.meetings.filter((m) => m.taskIds.includes(task.id));
    const booked = meetings.find((m) => this.onCalendar(m.id) && this.statusOf(m.id) !== "done");
    if (booked) return `It is part of the meeting "${booked.title}"`;
    const invite = meetings.find((m) => this.invited(m) && this.canAcceptMeeting(m.id));
    if (invite) return `Accept the invitation to "${invite.title}" in your Inbox`;
    return this.laterOffers(task.id)[0]?.text ?? "It is not offered again this week";
  }

  /**
   * What an NPC says about chained tasks that involve them and cannot be taken from them yet:
   * what has to be finished first, or where to accept the task (SCR-360).
   */
  chainHints(npcId: string): string[] {
    const keys = new Set(this.personKeyOf(npcId));
    const own = this.files.setup.npcPlacements.find((c) => c.id === npcId);
    const today = own?.days[this.today().day % WEEKDAYS.length]?.offer;
    const offersToday = today?.type === "task" ? today.taskId : undefined;
    const attempts = [...this.attempts.values()];
    const started = new Set(attempts.map((a) => a.offer.task.epicId));
    return this.files.taskBank.tasks.flatMap((t) => {
      if (!t.requires && t.epicId === undefined) return [];
      if (attempts.some((a) => a.offer.task.id === t.id)) return [];
      const a = t.activity;
      const about =
        (a.type === "talk" && keys.has(a.personKey)) ||
        (a.type === "fetch" && keys.has(a.recipientKey));
      const mine = offersToday === t.id;
      // Only what the player has heard of: nothing about tasks still hidden from them.
      const known = this.inInbox(t.id) || (t.epicId !== undefined && started.has(t.epicId));
      if (!mine && !(about && known)) return [];
      const waiting = this.missingRequirements(t);
      if (waiting.length > 0) {
        const first = waiting.map((w) => `"${w}"`).join(" and ");
        return [`"${t.title}" comes after ${first}. Finish that first.`];
      }
      // Their own offer is on the panel already.
      return mine ? [] : [`About "${t.title}": ${this.whereToGet(t)}.`];
    });
  }

  /** The epics the player has started (accepted one of their tasks), in bank order. */
  epics(): EpicView[] {
    const done = this.finishedTaskIds();
    const attempts = [...this.attempts.values()];
    return (this.files.taskBank.epics ?? [])
      .filter((e) => attempts.some((a) => a.offer.task.epicId === e.id))
      .map((epic) => {
        const tasks = chainOrder(this.files.taskBank.tasks.filter((t) => t.epicId === epic.id)).map(
          (task): EpicTask => {
            const waitingFor = this.missingRequirements(task);
            const active = attempts.some(
              (a) => a.status === "active" && a.offer.task.id === task.id,
            );
            const state = done.has(task.id)
              ? "done"
              : active
                ? "active"
                : waitingFor.length > 0
                  ? "locked"
                  : "open";
            return { task, state, waitingFor, next: this.whereToGet(task) };
          },
        );
        const missed = attempts.filter(
          (a) => a.offer.task.epicId === epic.id && a.status === "completed" && a.quality !== 1,
        );
        const ids = missed.flatMap((a) => a.offer.task.reward.unlock ?? []);
        const stillLocked = [...new Set(ids)]
          .filter((id) => this.access.isLocked(id))
          .map((id) => this.access.nameOf(id));
        return { epic, tasks, stillLocked, done: tasks.filter((t) => t.state === "done").length };
      });
  }

  /** Pays the epic's reward when `a` finished its last task; returns the epic, once. */
  private completeEpic(a: TaskAttempt): { epic: EpicDefinition; unlocked?: Unlocked } | undefined {
    const epic = this.files.taskBank.epics?.find((e) => e.id === a.offer.task.epicId);
    if (!epic) return undefined;
    const source = `epic:${epic.id}`;
    if (this.earnings.some((e) => e.source === source)) return undefined;
    const done = this.finishedTaskIds();
    if (this.files.taskBank.tasks.some((t) => t.epicId === epic.id && !done.has(t.id)))
      return undefined;
    const { ep = 0, pp = 0, unlock = [] } = epic.reward ?? {};
    this.earnings.push({ day: this.today().day, ep, pp, source });
    const unlocked = this.access.unlock(unlock);
    return unlocked ? { epic, unlocked } : { epic };
  }

  private announce(u: Unlocked | undefined): boolean {
    if (!u) return false;
    for (const fn of this.unlockListeners) fn(u);
    return true;
  }

  /** Calls `fn` at a day's midday check-in when the player is behind; returns the unsubscribe. */
  onCheckIn(fn: (r: DayReport) => void): () => void {
    this.checkInListeners.add(fn);
    return () => this.checkInListeners.delete(fn);
  }

  /** Where the player stands on a 0-based weekday's objectives; undefined when it has none. */
  dayReport(day: number): DayReport | undefined {
    const bank = this.files.taskBank;
    const report = dayReport(
      this.scenarioRules,
      {
        names: goalNames(this.files),
        reputation: this.reputation,
        social: this.social,
        ppOn: (d) => this.earnings.filter((e) => e.day === d).reduce((s, e) => s + e.pp, 0),
        finished: this.finishedTaskIds(),
        epicTasks: (id) => bank.tasks.filter((t) => t.epicId === id).map((t) => t.id),
        lowestReputation: (d) =>
          Math.min(this.lowReputation.get(d) ?? this.reputation, this.reputation),
        helpOn: (d) => this.helpByDay.get(d) ?? 0,
        reputationRange: this.files.rules.reputation,
        minimumReputation: this.minReputation,
      },
      day,
    );
    // The day Reputation fell below the minimum is not passed, whatever its goals say (SCR-1450).
    return report && this.lost && day === this.today().day ? { ...report, passed: false } : report;
  }

  /**
   * Ends a day's objectives: pays the EP of the bonus goals met on a passed day, once, and returns
   * the report (undefined when the day asks for nothing).
   */
  closeDay(day: number): DayReport | undefined {
    const report = this.dayReport(day);
    if (!report?.passed) return report;
    report.bonus.forEach((b, i) => {
      const source = `bonus:${String(day)}:${String(i)}`;
      if (!b.met || this.earnings.some((e) => e.source === source)) return;
      this.earnings.push({ day, ep: b.ep ?? 0, pp: 0, source });
    });
    this.changed();
    return report;
  }

  /** Sends today's midday check-in once, when the time has come and the day is not on track. */
  private checkIn(): void {
    const { day, minute } = this.today();
    const at = objectiveDay(this.scenarioRules, day)?.checkIn?.at;
    if (at === undefined || this.checkedIn.has(day) || minute < minutesOf(at)) return;
    this.checkedIn.add(day);
    const report = this.dayReport(day);
    if (report && !report.passed) for (const fn of this.checkInListeners) fn(report);
  }

  /** Week minute at which every help charge is full again; 0 when none has been used. */
  private helpFullAt = 0;
  /** When each teleport perk is ready again, in week minutes. */
  private readonly teleportReady = new Map<PerkId, number>();
  /** Second Wind lasts until this week minute. */
  private windUntil = 0;
  /** Times help was used in this run. */
  helpUses = 0;

  /** Help cooldown in in-game minutes (the scenario's `helpCooldownHours`, default 2 h). */
  readonly helpCooldownMinutes: number;

  /** The rules of a Challenge scenario (SCR-1630); undefined otherwise. */
  get challenge(): ScenarioRules["challenge"] {
    return this.scenarioRules.challenge;
  }

  /** How many more misses a Challenge survives; undefined elsewhere. */
  get spareMisses(): number | undefined {
    const c = this.challenge;
    if (!c) return undefined;
    return Math.max(0, Math.floor((this.reputation - this.minReputation) / c.missCost));
  }

  /** True once nothing more can be played: the run is lost, or a Challenge is won. */
  get over(): boolean {
    return this.lost || this.won;
  }

  /** A miss of a Challenge costs a life's worth of Reputation; elsewhere nothing happens. */
  private miss(): void {
    const c = this.challenge;
    if (!c) return;
    this.misses += 1;
    this.changeReputation(-c.missCost);
  }

  /** The path of a Challenge whose trophy stands at `placementId`. */
  trophyPath(placementId: string): ChallengePath | undefined {
    return this.challenge?.paths.find((p) => p.trophy === placementId);
  }

  /** True once the last task of `path` is answered. */
  pathDone(path: ChallengePath): boolean {
    return this.finishedTaskIds().has(path.finalTask);
  }

  /** True when the trophy at `placementId` can be taken: its path is done and the run goes on. */
  trophyReady(placementId: string): boolean {
    const path = this.trophyPath(placementId);
    return path !== undefined && !this.over && this.pathDone(path);
  }

  /** Takes a ready trophy: the Challenge is won and over. False when it is not ready. */
  takeTrophy(placementId: string): boolean {
    if (!this.trophyReady(placementId)) return false;
    // Finished paths' collectibles come along, so that none is left behind by ending the run.
    for (const p of this.challenge?.paths ?? [])
      if (p.collectible !== undefined) this.takeCollectible(p.collectible);
    this.won = true;
    this.changed();
    return true;
  }

  /** True when the run has this perk (SCR-1290). */
  hasPerk(id: PerkId): boolean {
    return this.scenarioRules.perks?.includes(id) ?? false;
  }

  /** The tooltip of a button that needs a perk this run could have had and does not. */
  perkLock(id: PerkId): string | undefined {
    const name = this.scenarioRules.lockedPerks?.[id];
    return name === undefined ? undefined : `Unlocks with perk: ${name}`;
  }

  /** How much faster the player walks: Brisk Walk, and Second Wind after a task. */
  walkPace(): number {
    const brisk = this.hasPerk("brisk-walk") ? BRISK_PACE : 1;
    return brisk * (this.now < this.windUntil ? WIND_PACE : 1);
  }

  /** Game minutes until a teleport perk can be used again; 0 when it is ready. */
  teleportWait(id: PerkId): number {
    return Math.max(0, (this.teleportReady.get(id) ?? 0) - this.now);
  }

  /** Starts a teleport's cooldown; false when the run lacks the perk or it is recharging. */
  useTeleport(id: PerkId): boolean {
    if (!this.hasPerk(id) || this.teleportWait(id) > 0) return false;
    const share = this.hasPerk("quick-recharge") ? 0.5 : 1;
    this.teleportReady.set(id, this.now + TELEPORT_COOLDOWN_MINUTES * share);
    this.changed();
    return true;
  }

  /** Whether the player has been in a room this run. */
  hasEntered(floorId: string, spaceId: string): boolean {
    return this.entered.has(`${floorId}/${spaceId}`);
  }

  /** What an NPC has for the player today, whether or not it is on offer yet (Early Word). */
  todaysOffers(npcId: string): string[] {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const today = c?.days[this.today().day % WEEKDAYS.length];
    if (!today) return [];
    const { offer, meetingOffer } = today;
    const out: string[] = [];
    if (offer?.type === "task") out.push(`task "${this.tasks.get(offer.taskId)?.title ?? ""}"`);
    if (offer?.type === "conversation") out.push("work talk");
    const meeting = meetingOffer && this.meeting(meetingOffer.meetingCandidateId);
    if (meeting) out.push(`meeting "${meeting.title}"`);
    return out;
  }

  /** Help charges the player can hold. */
  get helpCharges(): number {
    return this.hasPerk("two-in-the-tank") ? 2 : 1;
  }

  /**
   * The help cooldown state: ready now, or minutes until it is. Charges refill one at a time, so
   * with two of them help stays ready while one is left.
   */
  get help(): {
    readonly ready: boolean;
    readonly minutesLeft: number;
    readonly uses: number;
    readonly charges: number;
    /** Minutes until each used charge is back, the next one first. */
    readonly recharge: readonly number[];
  } {
    const cd = this.helpCooldownMinutes;
    const refilling = Math.max(0, this.helpFullAt - this.now);
    const charges = this.helpCharges - Math.ceil(refilling / cd);
    const minutesLeft = charges > 0 ? 0 : refilling - (this.helpCharges - 1) * cd;
    const ready = Math.max(0, charges);
    const used = this.helpCharges - ready;
    const recharge = Array.from({ length: used }, (_, i) => refilling - (used - 1 - i) * cd);
    return {
      ready: ready > 0 && !this.challenge,
      minutesLeft,
      uses: this.helpUses,
      charges: ready,
      recharge,
    };
  }

  /** A hint about what to do next costs a help: false (nothing spent) while it cools down. */
  useHint(): boolean {
    if (!this.help.ready) return false;
    this.spendHelp();
    this.changed();
    return true;
  }

  private spendHelp(): void {
    this.helpFullAt = Math.max(this.helpFullAt, this.now) + this.helpCooldownMinutes;
    this.helpUses += 1;
    const { day } = this.today();
    this.helpByDay.set(day, (this.helpByDay.get(day) ?? 0) + 1);
  }

  /**
   * Quiz help: hides about half of the wrong choices of the question asked now (the first
   * unanswered one), if two or more are still visible. Starts the cooldown. Returns their ids.
   */
  helpTrivia(attemptId: string): string[] | undefined {
    const a = this.attempts.get(attemptId);
    if (!this.canProgress(a) || !a.trivia || !this.help.ready) return undefined;
    const t = a.trivia;
    const q = helpableQuestion(t);
    if (!q) return undefined;
    const wrong = q.choices
      .filter((c) => c.id !== q.correctChoiceId && !t.eliminated[q.id]?.includes(c.id))
      .map((c) => c.id);
    const hide = pickEliminations(
      wrong,
      this.rng(`help:${a.id}:${String(this.helpUses)}`),
      // Better Hints grays three, always leaving the right one.
      this.hasPerk("better-hints") ? 3 : undefined,
    );
    t.eliminated[q.id] = [...(t.eliminated[q.id] ?? []), ...hide];
    this.spendHelp();
    this.changed();
    return hide;
  }

  /** Whether help would gray out anything more of a quiz. */
  canHelpTrivia(attemptId: string): boolean {
    const t = this.attemptOf(attemptId)?.trivia;
    return t !== undefined && helpableQuestion(t) !== undefined;
  }

  /** Whether help would fill in any cell: it always leaves one open. */
  canHelpSudoku(attemptId: string): boolean {
    const s = this.attemptOf(attemptId)?.sudoku;
    if (!s) return false;
    const level = findLevel(this.files, s.gameType, s.puzzleId) as SudokuPuzzle | undefined;
    const open = (level?.solution ?? []).flatMap((row, r) =>
      row.filter((v, c) => s.board[r]?.[c] !== v),
    );
    return open.length >= 2;
  }

  /** Whether help would raise any answer's chance on today's work talk. */
  canHelpPrompt(npcId: string): boolean {
    const view = this.view(npcId);
    if (!view?.prompt || view.promptHelped) return false;
    return canBoost(Object.values(view.promptOdds));
  }

  /** As {@link canHelpPrompt}, for a meeting's question. */
  canHelpMeeting(id: string): boolean {
    const v = this.meetingView(id);
    if (v?.step.kind !== "prompt" || v.stepDone || v.step.helped) return false;
    return canBoost(Object.values(v.step.odds));
  }

  /**
   * The answer picked when a question's time runs out: any of those still open, by chance. A
   * Challenge picks none, so that running out of time is a miss (SCR-1630).
   */
  timeoutChoice(event: string, choiceIds: readonly string[]): string | undefined {
    if (this.challenge) return undefined;
    return sample(choiceIds, 1, this.rng(`timeout:${event}`))[0];
  }

  /** Gives up today's work talk with an NPC: nothing earned or lost, and it is over. */
  abandonPrompt(npcId: string): void {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const conv = c && this.conversation(c);
    if (!c || !conv) return;
    this.talked.add(this.slot(c).key);
    this.retired.add(conv.prompt.id);
    this.changed();
  }

  /** Gives up the social question an NPC asked: it counts as asked and scores nothing. */
  abandonSocial(npcId: string): void {
    if (!this.socialQuestion(npcId)) return;
    this.socialSkips.set(npcId, (this.socialSkips.get(npcId) ?? 0) + 1);
    this.changed();
  }

  /** Gives up the meeting's current question: the meeting goes on. */
  abandonMeetingPrompt(id: string): void {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (v?.step.kind !== "prompt" || v.stepDone || !flow) return;
    flow.skipped = v.step.prompt.id;
    this.changed();
  }

  /** Sudoku help: fills most of the board with the solution's values. Starts the cooldown. */
  helpSudoku(attemptId: string): boolean {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.sudoku || !this.helpAllowed(a)) return false;
    const { gameType, puzzleId } = a.sudoku;
    const level = findLevel(this.files, gameType, puzzleId) as SudokuPuzzle | undefined;
    const solution = level?.solution;
    if (!solution) return false;
    a.sudoku.board = solveMost(
      a.sudoku.board,
      solution,
      this.rng(`help:${a.id}:${String(this.helpUses)}`),
      this.hasPerk("better-hints") ? 0.9 : undefined,
    );
    if (!isPractice(a)) this.spendHelp();
    this.changed();
    return true;
  }

  /** Practice takes help any time and spends nothing (SCR-1050). */
  private helpAllowed(a: TaskAttempt): boolean {
    return isPractice(a) || this.help.ready;
  }

  /** Minigame help (SCR-500): the game applies its effect. Starts the cooldown. */
  helpGame(attemptId: string): boolean {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.game || a.game.helped || !this.helpAllowed(a)) return false;
    a.game.helped = true;
    if (!isPractice(a)) this.spendHelp();
    this.changed();
    return true;
  }

  /** Keeps a minigame's progress while its panel is closed. */
  setGameProgress(attemptId: string, progress: unknown): void {
    const a = this.attemptOf(attemptId);
    if (a?.status === "active" && a.game) a.game.progress = progress;
  }

  /** Ends a minigame with what the player did: solved, partly done or failed. */
  submitGame(
    attemptId: string,
    answer: unknown,
    /** Share of the time limit used; 0 for the games whose pace is fixed. */
    used = 0,
  ): "solved" | "failed" | "done" | undefined {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.game) return undefined;
    const g = a.game;
    const rules = rulesOf(g.gameType);
    const typed = answer as Answers[MinigameType];
    const quality = rules.score(g.level, typed, g.helped);
    if (quality < 1 && a.offer.source !== "object") this.miss();
    const outcome = quality === 1 ? "solved" : quality === 0 ? "failed" : "done";
    const care = rules.care?.(g.level, typed, g.helped) ?? 1;
    this.finish(a, quality, outcome, gameScore(quality * care, used));
    return outcome;
  }

  /** Counts one AI message (a reply from the LLM). */
  countAiMessage(): void {
    this.aiMessages += 1;
  }

  private changed(): void {
    for (const fn of this.listeners) fn();
  }

  /** Total EP earned. */
  get ep(): number {
    return this.earnings.reduce((s, e) => s + e.ep, 0);
  }

  /** The part of {@link ep} that came from exploring rooms and floors. */
  get discoveryEp(): number {
    return this.earnings
      .filter((e) => e.source.startsWith("room:") || e.source.startsWith("floor:"))
      .reduce((s, e) => s + e.ep, 0);
  }

  /** Total PP earned. */
  get pp(): number {
    return this.earnings.reduce((s, e) => s + e.pp, 0);
  }

  // --- Objects with a task (SCR-1050) ---

  /** Games played at objects, rewarded and practice, apart from the player's tasks. */
  private readonly objectGames = new Map<string, TaskAttempt>();

  /** The attempt with `id`: a task's, or an object's game. */
  private attemptOf(id: string): TaskAttempt | undefined {
    return this.attempts.get(id) ?? this.objectGames.get(id);
  }

  /** The task of the object at `placementId`, if it has one. */
  objectTask(placementId: string): ObjectTask | undefined {
    return this.files.setup.objectTasks?.find((t) => t.placementId === placementId);
  }

  /** What the object at `placementId` offers now; undefined for an object without a task. */
  objectOffer(placementId: string): ObjectOffer | undefined {
    const task = this.objectTask(placementId);
    if (!task) return undefined;
    const { day, minute } = this.today();
    const weekday = WEEKDAYS[day] ?? "fri";
    const ep = task.days.find((d) => d.day === weekday)?.ep;
    const game = this.objectGames.get(`object:${placementId}:${weekday}`);
    const last = this.objectGames.get(`practice:${placementId}`);
    const practice = last?.offer.deadline.day === weekday ? last : undefined;
    const open = day < this.dayCount && minute < DAY_END;
    return {
      task,
      difficulty: objectDifficulty(task, weekday),
      ep,
      game,
      practice,
      fresh: open && ep !== undefined && !game,
    };
  }

  /** Starts today's rewarded game of an object; a started one is returned as it is. */
  playObject(placementId: string): TaskAttempt | undefined {
    const o = this.objectOffer(placementId);
    if (!o) return undefined;
    if (o.game) return o.game;
    if (!o.fresh || o.ep === undefined) return undefined;
    const weekday = WEEKDAYS[this.today().day] ?? "fri";
    return this.startObjectGame(`object:${placementId}:${weekday}`, o, o.ep, 0);
  }

  /** Starts a new practice game of an object: no reward, as often as wanted. */
  practiceObject(placementId: string): TaskAttempt | undefined {
    const o = this.objectOffer(placementId);
    if (!o || this.today().minute >= DAY_END) return undefined;
    const id = `practice:${placementId}`;
    const plays = (this.objectGames.get(id)?.plays ?? -1) + 1;
    return this.startObjectGame(id, o, 0, plays);
  }

  private startObjectGame(
    id: string,
    o: ObjectOffer,
    ep: number,
    plays: number,
  ): TaskAttempt | undefined {
    const weekday = WEEKDAYS[this.today().day] ?? "fri";
    const task = objectGameTask(o.task, o.difficulty, ep);
    const offer: Offer = {
      id,
      task,
      deadline: { day: weekday, at: "17:00" },
      source: "object",
      origin: o.task.name,
      status: "accepted",
    };
    const seed = `${id}:${weekday}:${String(plays)}`;
    const puzzle = this.pickPuzzle(task, seed, this.rng(`select:${seed}`));
    if (!puzzle.game && !puzzle.sudoku) return undefined;
    const attempt: TaskAttempt = {
      id,
      offer,
      status: "active",
      acceptedAt: this.now,
      plays,
      ...puzzle,
    };
    this.objectGames.set(id, attempt);
    this.changed();
    return attempt;
  }

  /** A finished object game pays its EP and nothing else (SCR-1050). */
  private finishObjectGame(a: TaskAttempt): void {
    const { ep } = a.offer.task.reward;
    if (ep > 0) this.earnings.push({ day: this.today().day, ep, pp: 0, source: a.id });
    this.changed();
    for (const fn of this.completedListeners) fn(a);
  }

  /** A deep copy of the run's state (a save point at a day boundary, SCR-039). */
  snapshot(): RunSnapshot {
    return structuredClone({
      inbox: this.inbox,
      offers: this.offers,
      attempts: this.attempts,
      objectGames: this.objectGames,
      reputation: this.reputation,
      now: this.now,
      delivered: this.delivered,
      retired: this.retired,
      prompts: this.prompts,
      promptBoost: this.promptBoost,
      talked: this.talked,
      socialSkips: this.socialSkips,
      ambientCount: this.ambientCount,
      earnings: this.earnings,
      inventory: this.inventory,
      entered: this.entered,
      picked: this.picked,
      aiMessages: this.aiMessages,
      autoplayed: this.autoplayed,
      social: this.social,
      capitalLead: this.capitalLead,
      socialAwards: this.socialAwards,
      seen: this.seen,
      meetingStates: this.meetingStates,
      choices: this.choices,
      lowReputation: this.lowReputation,
      lost: this.lost,
      misses: this.misses,
      won: this.won,
      helpByDay: this.helpByDay,
      helpFullAt: this.helpFullAt,
      teleportReady: this.teleportReady,
      windUntil: this.windUntil,
      checkedIn: this.checkedIn,
      seenPictures: this.seenPictures,
      unlocked: new Set(this.access.unlocked),
    });
  }

  /** Puts the run back to a {@link snapshot}; the snapshot itself stays reusable. */
  restore(snapshot: RunSnapshot): void {
    const s = structuredClone(snapshot);
    this.restoreChallenge(s);
    const refill = <K, V>(into: Map<K, V>, from: Map<K, V>): void => {
      into.clear();
      for (const [k, v] of from) into.set(k, v);
    };
    const reset = <T>(into: Set<T>, from: Set<T>): void => {
      into.clear();
      for (const v of from) into.add(v);
    };
    this.inbox.splice(0, this.inbox.length, ...s.inbox);
    this.earnings.splice(0, this.earnings.length, ...s.earnings);
    this.inventory.splice(0, this.inventory.length, ...(s.inventory ?? []));
    this.restoreExploration(s);
    refill(this.offers, s.offers);
    refill(this.attempts, s.attempts);
    refill(this.objectGames, s.objectGames ?? new Map<string, TaskAttempt>());
    refill(this.prompts, s.prompts);
    refill(this.promptBoost, s.promptBoost);
    refill(this.ambientCount, s.ambientCount);
    reset(this.delivered, s.delivered);
    reset(this.retired, s.retired);
    reset(this.talked, s.talked);
    refill(this.socialSkips, s.socialSkips);
    this.reputation = s.reputation;
    this.now = s.now;
    this.aiMessages = s.aiMessages;
    this.autoplayed = s.autoplayed ?? false;
    this.social = s.social ?? zeroScores();
    this.capitalLead = s.capitalLead ?? NO_LEAD;
    this.socialAwards.splice(0, this.socialAwards.length, ...(s.socialAwards ?? []));
    reset(this.seen, s.seen ?? new Set<string>());
    refill(this.meetingStates, s.meetingStates ?? new Map<string, MeetingState>());
    refill(this.choices, s.choices ?? new Map<string, string>());
    refill(this.lowReputation, s.lowReputation ?? new Map<number, number>());
    refill(this.helpByDay, s.helpByDay ?? new Map<number, number>());
    this.restorePerks(s);
    reset(this.checkedIn, s.checkedIn ?? new Set<number>());
    reset(this.seenPictures, s.seenPictures ?? new Set<string>());
    this.access.restore(s.unlocked ?? []);
    this.access.advance(this.now);
    this.lastStatus.clear();
    this.syncMeetings(false);
    this.changed();
  }

  /** Puts back a Challenge's misses; the next draws of questions are new ones. */
  private restoreChallenge(s: RunSnapshot): void {
    this.round += 1;
    this.misses = s.misses ?? 0;
    this.won = s.won ?? false;
  }

  /** Puts back the Help and teleport cooldowns, Second Wind and whether the run is lost. */
  private restorePerks(s: RunSnapshot): void {
    this.helpFullAt = s.helpFullAt ?? 0;
    this.teleportReady.clear();
    for (const [id, at] of s.teleportReady ?? []) this.teleportReady.set(id, at);
    this.windUntil = s.windUntil ?? 0;
    this.lost = s.lost ?? false;
  }

  /** Puts back the rooms entered and collectibles picked up; the player's room is found again. */
  private restoreExploration(s: RunSnapshot): void {
    this.playerRoom = undefined;
    this.entered.clear();
    for (const key of s.entered ?? []) this.entered.add(key);
    this.picked.clear();
    for (const id of s.picked ?? []) this.picked.add(id);
  }

  /** Adds `delta` to Reputation within the rules' range, keeping the day's lowest value. */
  private changeReputation(change: number): void {
    const delta = this.softened(change);
    const r = this.files.rules.reputation;
    const before = this.reputation;
    this.reputation = Math.max(r.min, Math.min(r.max, before + delta));
    const { day } = this.today();
    this.lowReputation.set(day, Math.min(this.lowReputation.get(day) ?? before, this.reputation));
    if (this.reputation < this.minReputation) this.lost = true;
    const mark = markPassed(REPUTATION_MARKS, before, this.reputation);
    if (mark !== undefined) this.think({ topic: "reputation", mark });
  }

  /** The Reputation the run must not fall below; 0 unless the scenario says (SCR-1450). */
  get minReputation(): number {
    return this.scenarioRules.minReputation ?? 0;
  }

  /** True once Reputation has been below {@link minReputation}: the run is over. */
  get belowMinimum(): boolean {
    return this.lost;
  }

  /** A Reputation change as it lands: Thick Skin halves a loss (SCR-1290). */
  softened(delta: number): number {
    return delta < 0 && this.hasPerk("thick-skin") ? -Math.ceil(-delta / 2) : delta;
  }

  private newDayPerks(): void {
    this.helpFullAt = 0;
    this.windUntil = 0;
    this.teleportReady.clear();
  }

  private rng(event: string): Rng {
    return new Rng(hashString(`${String(this.seed)}:${event}`));
  }

  /** The 0-based weekday and minute of day now. */
  private today(): { day: number; minute: number } {
    return { day: Math.floor(this.now / 1440), minute: this.now % 1440 };
  }

  /**
   * Moves time to `day` (0 = Monday) at `minute` of the day: delivers mail and expires offers and
   * tasks whose deadline passed, in time order. Returns the newly delivered messages.
   */
  advance(day: number, minute: number): InboxMessage[] {
    const target = weekMinute(day, minute);
    if (target < this.now) return [];
    // Help and the teleports are ready again at the start of every day.
    if (Math.floor(target / 1440) > Math.floor(this.now / 1440)) this.newDayPerks();
    this.now = target;
    const fresh = this.deliver(day, minute);
    this.expire();
    const unlocked = this.announce(this.access.advance(target));
    const meetingsChanged = this.syncMeetings(true);
    if (fresh.length > 0 || meetingsChanged || unlocked) this.changed();
    this.checkIn();
    return fresh;
  }

  private deliver(day: number, minute: number): InboxMessage[] {
    const fresh: InboxMessage[] = [];
    this.files.playerSchedule.days.forEach((d, i) => {
      if (i > day) return;
      for (const e of d.emails) {
        if (this.delivered.has(e.id) || (i === day && minutesOf(e.at) > minute)) continue;
        this.delivered.add(e.id);
        // An invitation to a meeting the seed did not pick is never sent (content-formats "Runtime").
        if (e.meetingCandidateId !== undefined && !this.meeting(e.meetingCandidateId)) continue;
        // Already answered through an NPC: the invitation has nothing left to offer.
        const rsvp = this.meetingStates.get(e.meetingCandidateId ?? "")?.rsvp;
        const answered = rsvp === "accepted" || rsvp === "removed";
        if (answered && (e.offers ?? []).length === 0) continue;
        const msg = this.message(e, i);
        if (answered) delete msg.meetingId;
        this.inbox.unshift(msg);
        fresh.push(msg);
      }
    });
    this.deliverAutomatic(day * 1440 + minute, fresh);
    return fresh;
  }

  /** Invitations to meetings that no email or NPC offers (SCR-290). */
  private deliverAutomatic(now: number, fresh: InboxMessage[]): void {
    for (const m of this.meetings) {
      const id = m.invitationId;
      if (!m.automatic || id === undefined || this.delivered.has(id) || m.invitationAt > now)
        continue;
      this.delivered.add(id);
      const day = dayName(WEEKDAYS[m.day] ?? "mon");
      const msg: InboxMessage = {
        id,
        day: m.day,
        at: clockText(m.invitationAt % 1440),
        sender: "Calendar",
        subject: `Meeting invitation: ${m.title}`,
        body: `You are invited to ${m.title} on ${day}, ${m.start} to ${m.end}, in room ${this.roomLabel(m.floorId, m.spaceId) ?? m.spaceId}. Accept to put it on your calendar.`,
        offerIds: [],
        meetingId: m.id,
        read: false,
      };
      this.inbox.unshift(msg);
      fresh.push(msg);
    }
  }

  /** A task's deadline as this run has it: Grace Period adds 2 hours, up to 17:00. */
  private graced(d: DayTime): DayTime {
    if (!this.hasPerk("grace-period")) return d;
    const at = Math.max(minutesOf(d.at), Math.min(DAY_END, minutesOf(d.at) + 120));
    return { day: d.day, at: clockText(at) };
  }

  /** Builds a delivered message and opens its offers. */
  private message(e: ScheduledEmail, day: number): InboxMessage {
    const text = this.files.scheduleBank.emails.find((t) => t.id === e.emailId);
    const offerIds: string[] = [];
    for (const o of e.offers ?? []) {
      const task = this.tasks.get(o.taskId);
      if (!task) continue;
      this.offers.set(o.id, {
        id: o.id,
        task,
        deadline: this.graced(o.deadline),
        source: "mail",
        origin: text?.sender ?? "",
        status: "open",
      });
      offerIds.push(o.id);
    }
    return {
      id: e.id,
      day,
      at: e.at,
      sender: text?.sender ?? "",
      subject: text?.subject ?? e.emailId,
      body: text?.body ?? "",
      offerIds,
      ...(e.meetingCandidateId !== undefined ? { meetingId: e.meetingCandidateId } : {}),
      read: false,
    };
  }

  // ---- Meetings (round 3 item 27, #102, #103; SCR-140) ------------------------------------

  /** Length of the "starting" window in minutes (gameplay rules `meeting.joinCutoffMinutes`). */
  get joinMinutes(): number {
    return this.files.rules.meeting.joinCutoffMinutes || DEFAULT_JOIN_MINUTES;
  }

  /** A resolved meeting by occurrence id. */
  meeting(id: string): Meeting | undefined {
    return this.meetings.find((m) => m.id === id);
  }

  /** The status of a meeting now. */
  statusOf(id: string): MeetingStatus | undefined {
    const m = this.meeting(id);
    return m ? meetingStatus(m, this.now, this.joinMinutes) : undefined;
  }

  /** The player's answer, teleport and attendance for a meeting. */
  meetingState(id: string): MeetingState {
    let st = this.meetingStates.get(id);
    if (!st) {
      st = { rsvp: "none", teleported: false, attendance: "none" };
      this.meetingStates.set(id, st);
    }
    return st;
  }

  /** True while the meeting is on the calendar: accepted and not deleted (SCR-290). */
  onCalendar(id: string): boolean {
    return this.meetingStates.get(id)?.rsvp === "accepted";
  }

  /** A meeting with its status, state and result, whether or not it is on the calendar. */
  meetingEntry(id: string): CalendarEntry | undefined {
    const m = this.meeting(id);
    if (!m) return undefined;
    const state: Readonly<MeetingState> = this.meetingStates.get(m.id) ?? {
      rsvp: "none",
      teleported: false,
      attendance: "none",
    };
    const paid = this.earnings.filter((x) => x.source.startsWith(`meeting:${m.id}/`));
    const over = state.attendance === "attended" || state.attendance === "abandoned";
    return {
      meeting: m,
      status: meetingStatus(m, this.now, this.joinMinutes),
      state,
      room: this.roomLabels.get(`${m.floorId}/${m.spaceId}`),
      taskCount: m.taskIds.length + m.promptIds.length,
      result: over
        ? { ep: paid.reduce((s, x) => s + x.ep, 0), pp: paid.reduce((s, x) => s + x.pp, 0) }
        : undefined,
    };
  }

  private entries(list: readonly Meeting[]): CalendarEntry[] {
    return list.flatMap((m) => this.meetingEntry(m.id) ?? []);
  }

  /** The calendar: accepted meetings in time order; only day `day` (0-based) when given. */
  calendar(day?: number): CalendarEntry[] {
    return this.entries(
      this.meetings.filter((m) => this.onCalendar(m.id) && (day === undefined || m.day === day)),
    );
  }

  /** Meetings whose Inbox invitation has arrived and can still be accepted. */
  invitations(): CalendarEntry[] {
    return this.entries(
      this.meetings.filter((m) => this.invited(m) && this.canAcceptMeeting(m.id)),
    );
  }

  private invited(m: Meeting): boolean {
    return m.invitationId !== undefined && this.delivered.has(m.invitationId);
  }

  /** Whether an offered meeting can still be answered: not answered yet, and not past starting. */
  canAcceptMeeting(id: string): boolean {
    const m = this.meeting(id);
    if (!m) return false;
    const st = this.meetingStates.get(id);
    if (st && (st.rsvp !== "none" || st.attendance !== "none")) return false;
    const status = meetingStatus(m, this.now, this.joinMinutes);
    return status === "not-started" || status === "starting";
  }

  /** The meeting's ordered tasks, from its template (the meeting flow runs them in order). */
  meetingTasks(id: string): TaskDefinition[] {
    const m = this.meeting(id);
    if (!m) return [];
    return m.taskIds.flatMap((t) => {
      const task = this.tasks.get(t);
      return task ? [task] : [];
    });
  }

  /**
   * Answers a meeting invitation from the Inbox; false when there is nothing to answer. Accepting
   * puts it on the calendar and takes the invitation out of the Inbox.
   */
  respondToInvitation(id: string, accept: boolean): boolean {
    const m = this.meeting(id);
    if (!m || !this.invited(m)) return false;
    const from = this.inbox.find((x) => x.meetingId === id)?.sender ?? "Calendar";
    return this.respond(id, accept, from);
  }

  /** The same for the meeting an NPC offers today (SCR-290). */
  respondToMeetingOffer(npcId: string, accept: boolean): boolean {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const m = c ? this.npcMeeting(c) : undefined;
    if (!c || !m) return false;
    return this.respond(m.id, accept, this.personOf(c).person?.name ?? c.id);
  }

  private respond(id: string, accept: boolean, from: string): boolean {
    if (!this.canAcceptMeeting(id)) return false;
    const st = this.meetingState(id);
    st.rsvp = accept ? "accepted" : "declined";
    if (accept) {
      st.acceptedAt = this.now;
      st.acceptedFrom = from;
      this.clearInvitations(id);
    }
    this.changed();
    return true;
  }

  private clearInvitations(id: string): void {
    for (let i = this.inbox.length - 1; i >= 0; i -= 1) {
      const msg = this.inbox[i];
      if (msg?.meetingId !== id) continue;
      if (msg.offerIds.length === 0) this.inbox.splice(i, 1);
      else delete msg.meetingId;
    }
  }

  /** Deletes a meeting from the calendar for good; not while the player is in it. */
  removeMeeting(id: string): boolean {
    const st = this.meetingStates.get(id);
    if (st?.rsvp !== "accepted" || st.attendance === "joined") return false;
    st.rsvp = "removed";
    this.changed();
    return true;
  }

  /** The meeting an NPC offers today, while it can still be accepted. */
  private npcMeeting(c: NpcPlacement): Meeting | undefined {
    const { day } = this.today();
    const entry = c.days[day % WEEKDAYS.length]?.meetingOffer;
    if (!entry || !this.gateOpen(entry.reputation)) return undefined;
    const m = this.meeting(entry.meetingCandidateId);
    return m?.day === day && this.canAcceptMeeting(m.id) ? m : undefined;
  }

  /** Whether the calendar teleport to the meeting's entrance can be used now. */
  canTeleport(id: string): TeleportCheck {
    const m = this.meeting(id);
    if (!m || !this.onCalendar(id))
      return { ok: false, reason: "unknown", message: "That meeting is not on your calendar." };
    const st = this.meetingStates.get(id);
    if (st?.teleported)
      return {
        ok: false,
        reason: "used",
        message: "You already used the teleport for this meeting.",
      };
    if (meetingStatus(m, this.now, this.joinMinutes) !== "starting")
      return {
        ok: false,
        reason: "not-starting",
        message: `Teleport works only while the meeting is starting (the first ${String(this.joinMinutes)} minutes).`,
      };
    const locked = this.access.message(m.floorId) ?? this.access.message(m.entranceConnectionId);
    if (locked !== undefined) return { ok: false, reason: "locked", message: locked };
    return { ok: true, meeting: m };
  }

  /**
   * Uses the meeting's one teleport: the caller moves the player to the entrance
   * ({@link entranceSpot}). Returns the check; on success the teleport is spent.
   */
  teleport(id: string): TeleportCheck {
    const check = this.canTeleport(id);
    if (!check.ok) return check;
    this.meetingState(id).teleported = true;
    this.changed();
    return check;
  }

  // ---- Attending a meeting (round 3 items 28 and 29, #104, #105; SCR-210) -----------------

  /** Whether the meeting can be joined now: on the calendar, still starting and not attended before. */
  canJoin(id: string): boolean {
    const m = this.meeting(id);
    return (
      !!m &&
      this.onCalendar(id) &&
      meetingStatus(m, this.now, this.joinMinutes) === "starting" &&
      (this.meetingStates.get(id)?.attendance ?? "none") === "none"
    );
  }

  /** Joins a meeting that is starting; the caller checks that the player is in its room. */
  joinMeeting(id: string): boolean {
    const m = this.meeting(id);
    if (!m || !this.canJoin(id)) return false;
    const st = this.meetingState(id);
    st.attendance = "joined";
    st.flow = { step: 0, answers: {} };
    this.startStep(m, 0);
    this.changed();
    return true;
  }

  private stepAttemptId(meetingId: string, taskId: string): string {
    return `meeting:${meetingId}/${taskId}`;
  }

  /** Starts the attempt of task step `index` (a question step needs none). */
  private startStep(m: Meeting, index: number): void {
    const task = this.tasks.get(m.taskIds[index] ?? "");
    if (!task) return;
    const id = this.stepAttemptId(m.id, task.id);
    const offer: Offer = {
      id,
      task,
      deadline: { day: WEEKDAYS[m.day] ?? "mon", at: m.end },
      source: "meeting",
      origin: m.title,
      status: "accepted",
    };
    const rng = this.rng(`select:${id}`);
    const puzzle = task.activity.type === "minigame" ? this.pickPuzzle(task, id, rng) : {};
    this.attempts.set(id, {
      id,
      offer,
      status: "active",
      acceptedAt: this.now,
      ...(task.activity.type === "trivia" ? { trivia: this.pickTrivia(task, rng) } : {}),
      ...puzzle,
    });
  }

  /** The joined meeting's current step; undefined unless the player is in the meeting. */
  meetingView(id: string): MeetingView | undefined {
    const m = this.meeting(id);
    const st = this.meetingStates.get(id);
    const flow = st?.flow;
    if (!m || st?.attendance !== "joined" || !flow) return undefined;
    const total = m.taskIds.length + m.promptIds.length;
    const base = { meeting: m, total, index: flow.step };
    const taskId = m.taskIds[flow.step];
    if (taskId !== undefined) {
      const attempt = this.attempts.get(this.stepAttemptId(id, taskId));
      return attempt
        ? { ...base, step: { kind: "task", attempt }, stepDone: attempt.status !== "active" }
        : undefined;
    }
    const prompt = this.meetingPrompt(m, flow.step);
    if (!prompt) return undefined;
    const result = flow.answers[prompt.id];
    const odds: Record<string, number> = {};
    for (const c of prompt.choices)
      odds[c.id] = Math.round(boostedProbability(c.reward.percent / 100, flow.boost ?? 0) * 100);
    return {
      ...base,
      step: { kind: "prompt", prompt, odds, helped: flow.boost !== undefined, result },
      stepDone: result !== undefined || flow.skipped === prompt.id,
    };
  }

  private meetingPrompt(m: Meeting, step: number): DialoguePrompt | undefined {
    const id = m.promptIds[step - m.taskIds.length];
    const prompt = this.files.dialogueBank.prompts.find((p) => p.id === id);
    return prompt && this.withInsight(prompt);
  }

  /** A prompt with its insight among the answers once its picture has been looked at (SCR-1063). */
  private withInsight(prompt: DialoguePrompt): DialoguePrompt {
    const { insight } = prompt;
    if (!insight || !this.seenPictures.has(insight.pictureId)) return prompt;
    return { ...prompt, choices: [...prompt.choices, insight] };
  }

  /** Answers the current reputation question, rolled on the run seed like a work talk. */
  answerMeetingPrompt(id: string, choiceId: string): PromptResult | undefined {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (this.lost || v?.step.kind !== "prompt" || v.stepDone || !flow) return undefined;
    const choice = v.step.prompt.choices.find((c) => c.id === choiceId);
    if (!choice) return undefined;
    const percent = v.step.odds[choiceId] ?? choice.reward.percent;
    const roll = this.rng(`roll:meeting:${id}/${v.step.prompt.id}/${choiceId}`).next();
    const won = roll * 100 < percent;
    const raw = won ? choice.reward.reputation : choice.penalty.reputation;
    const delta = this.softened(raw);
    const before = this.reputation;
    this.changeReputation(raw);
    const result = { choiceId, delta, won, percent };
    flow.answers[v.step.prompt.id] = result;
    this.choices.set(v.step.prompt.id, choiceId);
    const unlocked = won ? this.access.unlock(choice.reward.unlock ?? [], "talk") : undefined;
    this.changed();
    this.announce(unlocked);
    for (const fn of this.meetingAnswerListeners) fn(this.reputation - before);
    return result;
  }

  /** Task Help on the current reputation question (as {@link helpPrompt}). */
  helpMeetingPrompt(id: string): boolean {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (v?.step.kind !== "prompt" || v.stepDone || v.step.helped || !flow || !this.help.ready)
      return false;
    flow.boost = reputationHelpBoost(this.rng(`help:meeting:${id}:${String(this.helpUses)}`));
    this.spendHelp();
    this.changed();
    return true;
  }

  /** Moves to the next step once the current one is finished. */
  nextMeetingStep(id: string): boolean {
    const v = this.meetingView(id);
    const flow = this.meetingStates.get(id)?.flow;
    if (!v?.stepDone || !flow || v.index + 1 >= v.total) return false;
    flow.step += 1;
    delete flow.boost;
    this.startStep(v.meeting, flow.step);
    this.changed();
    return true;
  }

  /**
   * Ends the player's attendance: "attended" after the last step is finished, else "abandoned".
   * Rewards of finished tasks are kept either way; an unfinished one pays nothing. The caller
   * then moves the player out and the clock to the meeting's end. Returns the meeting.
   */
  leaveMeeting(id: string): Meeting | undefined {
    const v = this.meetingView(id);
    if (!v) return undefined;
    if (v.step.kind === "task") this.abandon(v.step.attempt.id);
    const attended = v.stepDone && v.index + 1 === v.total;
    this.setAttendance(id, attended ? "attended" : "abandoned");
    const done = this.meetingTotals(v.meeting, attended);
    for (const fn of this.meetingDoneListeners) fn(done);
    return v.meeting;
  }

  /** The sum of what the meeting's tasks paid and its questions moved. */
  private meetingTotals(meeting: Meeting, attended: boolean): MeetingDone {
    const paid = this.earnings.filter((e) => e.source.startsWith(`meeting:${meeting.id}/`));
    const answers = Object.values(this.meetingStates.get(meeting.id)?.flow?.answers ?? {});
    return {
      meeting,
      attended,
      ep: paid.reduce((s, e) => s + e.ep, 0),
      pp: paid.reduce((s, e) => s + e.pp, 0),
      reputation: answers.reduce((s, a) => s + a.delta, 0),
    };
  }

  /** Records attendance (the meeting flow: joined, abandoned, attended). */
  setAttendance(id: string, attendance: MeetingState["attendance"]): void {
    if (!this.meeting(id)) return;
    this.meetingState(id).attendance = attendance;
    this.changed();
  }

  /** Calls `fn` when a meeting's status changes (e.g. to "starting"); returns the unsubscribe. */
  onMeetingStatus(fn: (c: MeetingStatusChange) => void): () => void {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  /**
   * Reports meeting status changes. With `emit` false (run start, restore) it only records the
   * current state. Returns true when anything changed.
   */
  private syncMeetings(emit: boolean): boolean {
    let changed = false;
    for (const m of this.meetings) {
      const status = meetingStatus(m, this.now, this.joinMinutes);
      const previous = this.lastStatus.get(m.id);
      if (status === previous) continue;
      this.lastStatus.set(m.id, status);
      if (previous === undefined && !emit) continue;
      changed = true;
      if (emit) for (const fn of this.statusListeners) fn({ meeting: m, status, previous });
    }
    return changed;
  }

  private expire(): void {
    let changed = false;
    for (const o of this.offers.values()) {
      if (o.status === "open" && deadlineMinute(o.deadline) <= this.now) {
        o.status = "expired";
        changed = true;
      }
    }
    for (const a of this.attempts.values()) {
      if (a.status === "active" && deadlineMinute(a.offer.deadline) <= this.now) {
        a.status = "expired";
        this.drop(a);
        changed = true;
      }
    }
    for (const a of this.objectGames.values()) {
      if (a.status === "active" && deadlineMinute(a.offer.deadline) <= this.now) {
        a.status = "expired";
        changed = true;
      }
    }
    if (changed) this.changed();
  }

  /** Number of unread Inbox messages. */
  unread(): number {
    return this.inbox.filter((m) => !m.read).length;
  }

  /** Marks a message read. */
  markRead(id: string): void {
    const m = this.inbox.find((x) => x.id === id);
    if (m && !m.read) {
      m.read = true;
      this.changed();
    }
  }

  /** True when the offer can be accepted now: open, before 17:00 and before its deadline. */
  canAccept(offerId: string): boolean {
    const o = this.offers.get(offerId);
    const { minute } = this.today();
    return (
      o?.status === "open" &&
      minute < DAY_END &&
      deadlineMinute(o.deadline) > this.now &&
      this.missingRequirements(o.task).length === 0
    );
  }

  /** Accepts an offer: starts an attempt and resolves its questions or puzzle once. */
  accept(offerId: string): TaskAttempt | undefined {
    const offer = this.offers.get(offerId);
    if (!offer || !this.canAccept(offerId)) return undefined;
    offer.status = "accepted";
    const a = offer.task.activity;
    // A task taken back after Abandon draws a new puzzle.
    const seed = offer.abandoned ? `${offerId}:again-${String(offer.abandoned)}` : offerId;
    const rng = this.rng(`select:${seed}`);
    const puzzle = a.type === "minigame" ? this.pickPuzzle(offer.task, seed, rng) : {};
    const attempt: TaskAttempt = {
      id: offerId,
      offer,
      status: "active",
      acceptedAt: this.now,
      ...(a.type === "trivia" ? { trivia: this.pickTrivia(offer.task, rng) } : {}),
      ...puzzle,
    };
    this.attempts.set(offerId, attempt);
    this.announce(this.access.accepted(offer.task.id));
    this.changed();
    return attempt;
  }

  /**
   * Whether a finished minigame can be played again: its task says `repeatable`, and it is still
   * before 17:00 and its deadline (SCR-650).
   */
  canReplay(attemptId: string): boolean {
    const a = this.attempts.get(attemptId);
    const act = a?.offer.task.activity;
    return (
      !!a &&
      a.status === "completed" &&
      !a.closed &&
      act?.type === "minigame" &&
      act.repeatable === true &&
      this.today().minute < DAY_END &&
      deadlineMinute(a.offer.deadline) > this.now
    );
  }

  /** Starts a finished repeatable minigame over, with a newly picked puzzle and shuffle. */
  replay(attemptId: string): TaskAttempt | undefined {
    const last = this.attempts.get(attemptId);
    if (!last || !this.canReplay(attemptId)) return undefined;
    const plays = (last.plays ?? 0) + 1;
    // One play back is enough to return to.
    const previous = { ...last };
    delete previous.previous;
    delete previous.gaveUp;
    const seedId = `${attemptId}:${String(plays)}`;
    const attempt: TaskAttempt = {
      id: attemptId,
      offer: last.offer,
      status: "active",
      acceptedAt: this.now,
      plays,
      previous,
      ...this.pickPuzzle(last.offer.task, seedId, this.rng(`select:${seedId}`)),
    };
    this.attempts.set(attemptId, attempt);
    this.changed();
    return attempt;
  }

  /** A Challenge's pool: without the questions this run has asked, while enough are left. */
  private freshPool(pool: readonly string[], count: number): readonly string[] {
    const asked = new Set(
      [...this.attempts.values()].flatMap((x) => x.trivia?.questions.map((q) => q.id) ?? []),
    );
    const fresh = pool.filter((id) => !asked.has(id));
    return fresh.length >= count ? fresh : pool;
  }

  private pickTrivia(task: TaskDefinition, taskRng: Rng): TriviaState {
    const a = task.activity;
    let rng = taskRng;
    let pool = triviaPool(this.files, task);
    if (this.challenge) {
      // New draws every time the run is tried again.
      rng = this.rng(`challenge:${task.id}:${String(this.round)}`);
      pool = this.freshPool(
        pool,
        a.type === "trivia" && a.selection.mode === "draw" ? a.selection.count : 0,
      );
    }
    const ids =
      a.type === "trivia" && a.selection.mode === "draw"
        ? sample(pool, a.selection.count, rng)
        : pool;
    const byId = new Map(this.files.triviaBank.questions.map((q) => [q.id, q]));
    const drawn = ids.flatMap((id) => byId.get(id) ?? []);
    // A Challenge also mixes the answers, so that their place tells nothing.
    const questions = this.challenge
      ? drawn.map((q) => ({ ...q, choices: sample(q.choices, q.choices.length, rng) }))
      : drawn;
    const eliminated: Record<string, string[]> = {};
    if (this.hasPerk("process-of-elimination")) {
      for (const q of questions) {
        const wrong = q.choices.filter((c) => c.id !== q.correctChoiceId).map((c) => c.id);
        eliminated[q.id] = pickEliminations(wrong, this.rng(`perk:${task.id}:${q.id}`), 1);
      }
    }
    return { questions, answers: {}, eliminated };
  }

  private pickPuzzle(
    task: TaskDefinition,
    attemptId: string,
    rng: Rng,
  ): { sudoku?: SudokuState; game?: GameState } {
    const a = task.activity;
    if (a.type !== "minigame") return {};
    const pool = puzzlePool(this.files, task);
    const id = a.selection.mode === "draw" ? sample(pool, 1, rng)[0] : pool[0];
    const found = id === undefined ? undefined : findLevel(this.files, a.gameType, id);
    if (!found) return {};
    const level = capSeconds(a.gameType, found, a.seconds);
    if (isMinigameType(a.gameType)) {
      const seed = this.rng(`game:${attemptId}`).int(0, 1_000_000);
      return {
        game: {
          gameType: a.gameType,
          level: level as Levels[MinigameType],
          seed,
          helped: false,
        },
      };
    }
    const { givens, seconds } = level as SudokuPuzzle;
    const sudoku = { gameType: a.gameType, puzzleId: level.id, givens, board: startBoard(givens) };
    // No game waits forever: a level without a limit of its own gets one (SCR-810).
    return { sudoku: { ...sudoku, seconds: seconds ?? GAME_SECONDS, elapsed: 0 } };
  }

  /** The room number (or name) an NPC sits in, if the plan labels it. */
  roomOf(npcId: string): string | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c ? this.roomLabels.get(`${c.floorId}/${c.spaceId}`) : undefined;
  }

  /** The room number (or name) of a room by floor and space id, if the plan labels it. */
  roomLabel(floorId: string, spaceId: string): string | undefined {
    return this.roomLabels.get(`${floorId}/${spaceId}`);
  }

  /** Where a pickup key's item is: "Floor room label", for the task list. */
  pickupLabel(pickupKey: string): string | undefined {
    const id = this.files.setup.objectBindings.find((b) => b.key === pickupKey)?.placementId;
    const p = this.files.furnishingLayout.placements.find((x) => x.id === id);
    if (!p) return undefined;
    const room = this.roomLabel(p.floorId, p.spaceId);
    return room ? `in room ${room}` : undefined;
  }

  // --- Tasks played at a place (SCR-570) ---

  /** The object a task is played at; undefined when it opens anywhere. */
  placeOf(
    task: TaskDefinition,
  ): { readonly placementId: string; readonly name: string; readonly room?: string } | undefined {
    const key = placeKeyOf(task);
    if (key === undefined) return undefined;
    const id = this.files.setup.objectBindings.find((b) => b.key === key)?.placementId;
    const p = this.files.furnishingLayout.placements.find((x) => x.id === id);
    if (!p) return undefined;
    const def = this.files.furnishingBank.definitions.find((d) => d.id === p.furnishingId);
    const room = this.roomLabel(p.floorId, p.spaceId);
    return {
      placementId: p.id,
      name: (def?.label ?? "object").toLowerCase(),
      ...(room === undefined ? {} : { room }),
    };
  }

  /** "at the copier in room 110", for the task list and offers. */
  placeText(task: TaskDefinition): string | undefined {
    const place = this.placeOf(task);
    if (!place) return undefined;
    return `at the ${place.name}${place.room === undefined ? "" : ` in room ${place.room}`}`;
  }

  /** The place an attempt must be played at: none for a meeting's task or a finished attempt. */
  placeToGo(a: TaskAttempt): string | undefined {
    if (a.status !== "active" || a.id.startsWith("meeting:")) return undefined;
    return this.placeText(a.offer.task);
  }

  /** Whether an active game was started and left (SCR-880): it offers Resume. */
  underway(attemptId: string): boolean {
    const a = this.attemptOf(attemptId);
    if (a?.status !== "active") return false;
    return a.game?.progress !== undefined || (a.sudoku?.elapsed ?? 0) > 0;
  }

  /** Active quiz and minigame tasks this NPC gave, for "Start now" in their dialog. */
  startableFrom(npcId: string): TaskAttempt[] {
    return this.activeAttempts().filter(
      (a) =>
        a.offer.source === "npc" &&
        a.offer.npcId === npcId &&
        (a.trivia !== undefined || a.sudoku !== undefined || a.game !== undefined),
    );
  }

  /** Active tasks played at placement `placementId`, the earliest deadline first. */
  tasksAt(placementId: string): TaskAttempt[] {
    return this.activeAttempts()
      .filter(
        (a) =>
          !a.id.startsWith("meeting:") && this.placeOf(a.offer.task)?.placementId === placementId,
      )
      .sort((a, b) => deadlineMinute(a.offer.deadline) - deadlineMinute(b.offer.deadline));
  }

  /**
   * The player uses placement `placementId`: items fetched there are picked up, and the task
   * played there (if any) is the one to open.
   */
  useObject(placementId: string): {
    readonly got: readonly TaskAttempt[];
    readonly task: TaskAttempt | undefined;
  } {
    const got = this.pickUp(placementId);
    return { got, task: this.tasksAt(placementId)[0] };
  }

  // --- Leaving work early (SCR-571) ---

  /** Where today stands on leaving work early; undefined when the day does not offer it. */
  goHome(): GoHome | undefined {
    const { day, minute } = this.today();
    const entry = objectiveDay(this.scenarioRules, day);
    if (!entry?.goHome) return undefined;
    const report = this.dayReport(day);
    const finished = this.finishedTaskIds();
    const waiting = [
      ...(report && !report.passed
        ? [
            ...(report.met < report.need ? report.goals.filter((g) => !g.met) : []),
            ...report.limits.filter((l) => !l.met),
          ].map((g) => (g.target === "Finished" ? g.text : `${g.text} (now ${g.current})`))
        : []),
      ...(entry.goHome.tasks ?? [])
        .filter((id) => !finished.has(id))
        .map((id) => `Finish the task "${this.tasks.get(id)?.title ?? id}"`),
    ];
    // A main task that is also a goal is listed once.
    const once = [...new Set(waiting)];
    const tonight = weekMinute(day, DAY_END);
    const lastDay = (at: number): boolean => at > this.now && at <= tonight;
    const missed = [
      ...this.activeAttempts()
        .filter((a) => lastDay(deadlineMinute(a.offer.deadline)))
        .map((a) => `Unfinished task: ${a.offer.task.title}`),
      ...[...this.offers.values()]
        .filter((o) => o.status === "open" && lastDay(deadlineMinute(o.deadline)))
        .map((o) => `Unanswered offer: ${o.task.title}`),
      ...this.calendar(day)
        .filter((e) => e.state.rsvp === "accepted" && weekMinute(day, e.meeting.start) > this.now)
        .map((e) => `Meeting at ${formatClock(minutesOf(e.meeting.start))}: ${e.meeting.title}`),
      ...(report?.bonus ?? []).filter((b) => !b.met).map((b) => `Bonus goal: ${b.text}`),
    ];
    return { ready: once.length === 0 && minute < DAY_END, waiting: once, missed };
  }

  /** Ends the workday early: time moves to 17:00 as usual. False when leaving early is not offered. */
  leaveForToday(): boolean {
    if (!this.goHome()?.ready) return false;
    this.advance(this.today().day, DAY_END);
    this.changed();
    return true;
  }

  // --- Endings (SCR-572) ---

  /** The ending the run has earned so far; undefined when the world has no endings. */
  ending(): Ending | undefined {
    if (!this.files.endings) return undefined;
    const bank = this.files.taskBank;
    return endingOf(this.files.endings, {
      choices: this.choices,
      finished: this.finishedTaskIds(),
      epicTasks: (id) => bank.tasks.filter((t) => t.epicId === id).map((t) => t.id),
      reputation: this.reputation,
      social: this.social,
      pp: this.pp,
      collections: completeSets(this.files.collectibles, this.record),
    });
  }

  /** Active attempts, oldest first. */
  activeAttempts(): TaskAttempt[] {
    return [...this.attempts.values()].filter((a) => a.status === "active");
  }

  private canProgress(a: TaskAttempt | undefined): a is TaskAttempt {
    return a?.status === "active" && deadlineMinute(a.offer.deadline) > this.now;
  }

  private finish(
    a: TaskAttempt,
    quality: number,
    outcome: TaskAttempt["outcome"],
    score?: number,
  ): void {
    a.status = "completed";
    a.quality = quality;
    if (score !== undefined) a.score = score;
    a.completedAt = this.now;
    if (outcome) a.outcome = outcome;
    if (a.offer.source === "object") {
      this.finishObjectGame(a);
      return;
    }
    if (this.hasPerk("second-wind")) this.windUntil = this.now + WIND_MINUTES;
    // Every submitted result earns the full EP; PP scales with quality (gameplay-design "Rewards").
    const reward = a.offer.task.reward;
    this.earnings.push({
      day: this.today().day,
      ep: reward.ep,
      pp: this.challenge ? this.rightPp(a) : basePp(reward, score ?? quality),
      source: a.id,
    });
    // Doors and floors only open for a fully right result (SCR-330).
    const unlocked = quality === 1 ? this.access.unlock(reward.unlock ?? []) : undefined;
    const epic = this.completeEpic(a);
    this.changed();
    for (const fn of this.completedListeners) fn(a);
    this.announce(unlocked);
    this.announceOpened(a.offer.task);
    if (!epic) return;
    for (const fn of this.epicListeners) fn(epic.epic);
    this.announce(epic.unlocked);
  }

  /** A Challenge pays for each right answer, or a solved game. */
  private rightPp(a: TaskAttempt): number {
    const each = this.challenge?.ppPerRight ?? 0;
    if (!a.trivia) return a.quality === 1 ? each : 0;
    const { questions, answers } = a.trivia;
    return each * questions.filter((q) => answers[q.id] === q.correctChoiceId).length;
  }

  /** Answers one trivia question; completes the task after the last answer. */
  answer(attemptId: string, questionId: string, choiceId: string): boolean | undefined {
    const a = this.attempts.get(attemptId);
    if (!this.canProgress(a) || !a.trivia || a.trivia.answers[questionId] !== undefined)
      return undefined;
    const q = a.trivia.questions.find((x) => x.id === questionId);
    if (!q) return undefined;
    a.trivia.answers[questionId] = choiceId;
    if (q.correctChoiceId !== choiceId) this.miss();
    const qs = a.trivia.questions;
    if (qs.every((x) => a.trivia?.answers[x.id] !== undefined)) {
      const right = qs.filter((x) => a.trivia?.answers[x.id] === x.correctChoiceId).length;
      this.finish(a, right / qs.length, "done");
    } else this.changed();
    return q.correctChoiceId === choiceId;
  }

  /** Keeps the current Sudoku entries (restored when the panel reopens). */
  setBoard(attemptId: string, board: Board): void {
    const a = this.attemptOf(attemptId);
    if (a?.status === "active" && a.sudoku) a.sudoku.board = board;
  }

  /** Keeps the seconds used of a timed Sudoku while its window is closed (SCR-760). */
  setSudokuElapsed(attemptId: string, seconds: number): void {
    const a = this.attemptOf(attemptId);
    if (a?.status === "active" && a.sudoku) a.sudoku.elapsed = seconds;
  }

  /** Submits a filled Sudoku: solved or a failed attempt. */
  submitSudoku(attemptId: string): "solved" | "failed" | undefined {
    const a = this.attemptOf(attemptId);
    if (!this.canProgress(a) || !a.sudoku) return undefined;
    const solved = isSolved(a.sudoku.board);
    const { seconds, elapsed = 0 } = a.sudoku;
    const quality = solved ? 1 : 0;
    if (!solved && a.offer.source !== "object") this.miss();
    const used = seconds ? elapsed / seconds : 0;
    this.finish(a, quality, solved ? "solved" : "failed", gameScore(quality, used));
    return solved ? "solved" : "failed";
  }

  /** Explicitly abandons an attempt: no reward. */
  abandon(attemptId: string): void {
    const a = this.attemptOf(attemptId);
    if (a?.status !== "active") return;
    if (this.challenge && a.offer.source !== "object") {
      this.giveUp(a);
      return;
    }
    this.drop(a);
    const act = a.offer.task.activity;
    const retry = act.type === "minigame" && act.retryAfterAbandon === true;
    const offer = this.offers.get(attemptId);
    // A replay given up leaves the task as it was finished before; only a task that may be taken
    // back (SCR-1551) offers another try.
    if (a.previous)
      this.attempts.set(attemptId, {
        ...a.previous,
        gaveUp: true,
        ...(retry ? {} : { closed: true }),
      });
    else if (retry && offer?.status === "accepted") {
      offer.status = "open";
      offer.abandoned = (offer.abandoned ?? 0) + 1;
      this.attempts.delete(attemptId);
    } else a.status = "abandoned";
    this.changed();
  }

  /**
   * A Challenge's Abandon: each question left is a miss, and the task still counts as answered, so
   * that its room can be finished (SCR-1630).
   */
  private giveUp(a: TaskAttempt): void {
    let right = 0;
    for (const q of a.trivia?.questions ?? []) {
      const given = a.trivia?.answers[q.id];
      if (given === q.correctChoiceId) right += 1;
      if (!a.trivia || given !== undefined) continue;
      a.trivia.answers[q.id] = "";
      this.miss();
    }
    if (!a.trivia) this.miss();
    this.drop(a);
    this.finish(a, a.trivia ? right / a.trivia.questions.length : 0, "failed");
  }

  // --- Pictures (SCR-550) ---

  /** Ids of the pictures the player has looked at in this run; kept in save points (SCR-1063). */
  private readonly seenPictures = new Set<string>();

  /** True once picture `id` has been looked at. */
  pictureSeen(id: string): boolean {
    return this.seenPictures.has(id);
  }

  /** What a picture's popup shows, or undefined when it has none or is not there today. */
  picture(id: string): { title: string; text: string; imageId: string } | undefined {
    const p = this.files.pictures?.pictures.find((x) => x.id === id);
    if (!p?.popup || !onDay(p.days, this.today().day)) return undefined;
    const label = this.files.imageBank?.images.find((i) => i.id === p.imageId)?.label ?? "Picture";
    return { title: p.popup.title ?? label, text: p.popup.text, imageId: p.imageId };
  }

  /** The player looks at picture `id`; returns what it shows, or undefined for no such popup. */
  viewPicture(id: string): ReturnType<WorkWeekRun["picture"]> {
    const view = this.picture(id);
    if (view && !this.seenPictures.has(id)) {
      this.seenPictures.add(id);
      this.changed();
    }
    return view;
  }

  // --- Fetch tasks (SCR-190) ---

  /** Placement ids of the pickups some task of the world names (objects bound to a fetch). */
  pickupIds(): Set<string> {
    const keys = new Set<string>();
    for (const t of this.tasks.values()) {
      if (t.activity.type === "fetch") keys.add(t.activity.pickupKey);
      else {
        const place = placeKeyOf(t);
        if (place !== undefined) keys.add(place);
      }
    }
    return new Set(
      this.files.setup.objectBindings.filter((b) => keys.has(b.key)).map((b) => b.placementId),
    );
  }

  /** Active fetch attempts whose pickup is placement `placementId` and whose item is not yet carried. */
  private waitingFor(placementId: string): TaskAttempt[] {
    const keys = new Set(
      this.files.setup.objectBindings
        .filter((b) => b.placementId === placementId)
        .map((b) => b.key),
    );
    return this.activeAttempts().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "fetch" && keys.has(act.pickupKey) && !a.carrying;
    });
  }

  /**
   * The player uses pickup `placementId`: every active fetch task bound to it that is not yet
   * carried now has its item in hand. Returns those attempts (none: nothing to pick up here).
   */
  pickUp(placementId: string): TaskAttempt[] {
    const got = this.waitingFor(placementId).filter((a) => this.canProgress(a));
    for (const a of got) {
      a.carrying = true;
      this.logItem("picked-up", a);
    }
    if (got.length > 0) {
      this.changed();
      for (const fn of this.pickedListeners) fn(got);
    }
    return got;
  }

  /** Active fetch attempts whose item the player carries, oldest first. */
  carried(): TaskAttempt[] {
    return this.activeAttempts().filter((a) => a.carrying === true);
  }

  /** The label of what an attempt's fetch task carries ("Handoff notebook"). */
  itemLabel(a: TaskAttempt): string | undefined {
    const act = a.offer.task.activity;
    return act.type === "fetch" ? act.itemLabel : undefined;
  }

  /** The image bank picture of a fetch task's item, when it names one (SCR-1073). */
  itemImage(a: TaskAttempt): string | undefined {
    const act = a.offer.task.activity;
    return act.type === "fetch" ? act.itemImageId : undefined;
  }

  /** Turns in every carried item addressed to `npcId`; returns the finished attempts. */
  turnIn(npcId: string): TaskAttempt[] {
    const keys = new Set(this.personKeyOf(npcId));
    const done = this.carried().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "fetch" && keys.has(act.recipientKey) && this.canProgress(a);
    });
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const name = this.files.peopleBank.people.find((p) => p.id === c?.personId)?.name;
    for (const a of done) this.deliverItem(a, name ?? npcId);
    return done;
  }

  /**
   * The player is in `floorId/spaceId`: carried items addressed to that room (a room binding as
   * the recipient) are turned in. Returns the finished attempts.
   */
  enterRoom(floorId: string, spaceId: string): TaskAttempt[] {
    this.playerRoom = { floorId, spaceId };
    this.explore(floorId, spaceId);
    const rooms = new Set(
      this.files.setup.roomBindings
        .filter((b) => b.floorId === floorId && b.spaceId === spaceId)
        .map((b) => b.key),
    );
    if (rooms.size === 0) return [];
    const done = this.carried().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "fetch" && rooms.has(act.recipientKey) && this.canProgress(a);
    });
    for (const a of done) this.deliverItem(a);
    return done;
  }

  private logItem(action: InventoryEntry["action"], a: TaskAttempt, to?: string): void {
    this.inventory.push({
      action,
      minute: this.now,
      item: this.itemLabel(a) ?? "item",
      ...(this.itemImage(a) === undefined ? {} : { imageId: this.itemImage(a) }),
      task: a.offer.task.title,
      ...this.playerRoom,
      ...(to === undefined ? {} : { to }),
    });
  }

  /** The task holding an item ends unfinished: the item is gone. */
  private drop(a: TaskAttempt): void {
    if (!a.carrying) return;
    delete a.carrying;
    this.logItem("dropped", a);
  }

  private deliverItem(a: TaskAttempt, to?: string): void {
    delete a.carrying;
    this.logItem("delivered", a, to);
    this.finish(a, 1, "done");
  }

  private personKeyOf(npcId: string): string[] {
    return this.files.setup.personBindings.filter((b) => b.npcId === npcId).map((b) => b.key);
  }

  private gateOpen(g: { min?: number; max?: number } | undefined): boolean {
    return (
      (g?.min === undefined || this.reputation >= g.min) &&
      (g?.max === undefined || this.reputation <= g.max)
    );
  }

  private slot(c: NpcPlacement): { day: number; key: string } {
    const { day } = this.today();
    return { day, key: `${c.id}/${String(day)}` };
  }

  /** The NPC's task offer for today (created once), if any. */
  private npcOffer(c: NpcPlacement): Offer | undefined {
    const { day, key } = this.slot(c);
    const entry = c.days[day % WEEKDAYS.length]?.offer;
    if (entry?.type !== "task") return undefined;
    const existing = this.offers.get(key);
    if (existing) return existing;
    const task = this.tasks.get(entry.taskId);
    if (
      !task ||
      !this.gateOpen(entry.reputation) ||
      deadlineMinute(this.graced(entry.deadline)) <= this.now
    )
      return undefined;
    // A chained task is not offered before the tasks it requires are finished (SCR-240).
    if (this.missingRequirements(task).length > 0) return undefined;
    const offer: Offer = {
      id: key,
      task,
      deadline: this.graced(entry.deadline),
      source: "npc",
      npcId: c.id,
      origin: this.files.peopleBank.people.find((p) => p.id === c.personId)?.name ?? "",
      status: "open",
    };
    this.offers.set(key, offer);
    return offer;
  }

  /** Today's work conversation prompt, frozen once offered; undefined when none is left. */
  private conversation(c: NpcPlacement): { prompt: DialoguePrompt; ep: number } | undefined {
    const { day, key } = this.slot(c);
    const entry = c.days[day % WEEKDAYS.length]?.offer;
    if (entry?.type !== "conversation" || this.talked.has(key) || !this.gateOpen(entry.reputation))
      return undefined;
    const all = this.files.dialogueBank.prompts;
    if (entry.promptId !== undefined) {
      const named = all.find((p) => p.id === entry.promptId && !this.retired.has(p.id));
      return named && { prompt: this.withInsight(named), ep: entry.ep };
    }
    const frozen = this.prompts.get(key);
    if (frozen !== undefined && !this.retired.has(frozen)) {
      const p = all.find((x) => x.id === frozen);
      if (p) return { prompt: this.withInsight(p), ep: entry.ep };
    }
    // Meeting questions are not work talk, so they do not count as a person's own.
    const mine = workPromptsFor(
      all.filter((p) => !this.meetingPromptIds.has(p.id)),
      this.personOf(c).person,
    );
    const open = mine.filter((p) => !this.retired.has(p.id) && !this.pinnedPrompts.has(p.id));
    const pick = sample(open, 1, this.rng(`prompt:${key}:${frozen ?? ""}`))[0];
    if (!pick) return undefined;
    this.prompts.set(key, pick.id);
    return { prompt: this.withInsight(pick), ep: entry.ep };
  }

  /** The availability badge: task offer, work conversation, or ambient chat. */
  badge(npcId: string): BadgeKind {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c) return "ambient";
    const offer = this.npcOffer(c);
    if (offer?.status === "open" && this.canAccept(offer.id)) return "task";
    if (this.npcMeeting(c)) return "meeting";
    if (this.today().minute < DAY_END && this.conversation(c)) return "conversation";
    return "ambient";
  }

  /** The work talk the panel offers beside a meeting invitation or on its own. */
  private openConversation(c: NpcPlacement, badge: BadgeKind) {
    return this.today().minute < DAY_END && badge !== "task" ? this.conversation(c) : undefined;
  }

  /** Everything the NPC panel shows (the ambient line comes from {@link nextAmbient}). */
  view(npcId: string): NpcView | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c) return undefined;
    const { person, personality } = this.personOf(c);
    const badge = this.badge(npcId);
    const conv = this.openConversation(c, badge);
    const meeting = this.npcMeeting(c);
    const offer = this.npcOffer(c);
    const keys = new Set(this.personKeyOf(npcId));
    const talkTasks = this.activeAttempts().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "talk" && keys.has(act.personKey);
    });
    const offerOpen = offer?.status === "open" && this.canAccept(offer.id);
    const { gate, closed } = this.shownGate(c, offerOpen || conv !== undefined);
    return {
      placement: c,
      ...this.identity(c, person),
      personality,
      badge,
      prompt: conv?.prompt,
      promptOdds: conv ? this.oddsOf(c, conv.prompt) : {},
      promptHelped: conv ? this.promptBoost.has(this.slot(c).key) : false,
      gateHint: this.gateHint(closed),
      gate,
      conversationEp: conv?.ep,
      offer: offerOpen ? offer : undefined,
      meetingOffer: meeting ? this.meetingEntry(meeting.id) : undefined,
      talkTasks,
      turnInTasks: this.carried().filter((a) => {
        const act = a.offer.task.activity;
        return act.type === "fetch" && keys.has(act.recipientKey);
      }),
    };
  }

  /** Who the NPC dialog is about: the portrait header's facts. */
  private identity(
    c: NpcPlacement,
    person: WorldFiles["peopleBank"]["people"][number] | undefined,
  ): { name: string; title: string; look: PersonLookInput | undefined } {
    return { name: person?.name ?? c.id, title: person?.title ?? "", look: person?.person };
  }

  /** Reward chance (percent) of each choice today, with the help boost if help was used. */
  private oddsOf(c: NpcPlacement, prompt: DialoguePrompt): Record<string, number> {
    const boost = this.promptBoost.get(this.slot(c).key) ?? 0;
    const odds: Record<string, number> = {};
    for (const ch of prompt.choices) {
      odds[ch.id] = Math.round(boostedProbability(ch.reward.percent / 100, boost) * 100);
    }
    return odds;
  }

  /** Today's and the coming days' Reputation requirements with this NPC, in day order. */
  private gates(c: NpcPlacement): ReputationGate[] {
    const first = this.today().day % WEEKDAYS.length;
    const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    return c.days.slice(first).flatMap((d, i) => {
      const entry = d.offer;
      const g = entry?.reputation;
      if (!entry || !g) return [];
      return [
        {
          min: g.min,
          max: g.max,
          day: i === 0 ? "Today" : (names[first + i] ?? d.day),
          what: entry.type === "task" ? ("task offer" as const) : ("work talk" as const),
          met: this.gateOpen(g),
        },
      ];
    });
  }

  /**
   * The requirement the dialog draws: today's, while it is closed or what it gates is on the
   * table, else the next closed one (which the hint names).
   */
  private shownGate(
    c: NpcPlacement,
    onTable: boolean,
  ): { gate: ReputationGate | undefined; closed: ReputationGate | undefined } {
    const gates = this.gates(c);
    const today = gates.find((g) => g.day === "Today");
    const closed = gates.find((g) => !g.met);
    return { gate: today && (!today.met || onTable) ? today : closed, closed };
  }

  /**
   * "More from this person at another Reputation": names the day of the next closed entry, so a
   * requirement for a later day is not mistaken for today's (SCR-080, SCR-302).
   */
  private gateHint(g: ReputationGate | undefined): string | undefined {
    if (!g) return undefined;
    const need =
      g.min !== undefined && this.reputation < g.min
        ? `a Reputation of ${String(g.min)} or more`
        : `a Reputation of ${String(g.max)} or less`;
    return `${g.day}'s ${g.what} from here needs ${need}. Yours is ${String(Math.round(this.reputation))}.`;
  }

  /**
   * Reputation-question help (SCR-080): raises the chance of every positive outcome of today's
   * prompt by a random 5 to 25 points. Starts the cooldown. Once per prompt.
   * Returns the boost, or undefined when nothing happened.
   */
  helpPrompt(npcId: string): number | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c || this.today().minute >= DAY_END || !this.help.ready) return undefined;
    if (!this.conversation(c)) return undefined;
    const { key } = this.slot(c);
    if (this.promptBoost.has(key)) return undefined;
    const boost = reputationHelpBoost(this.rng(`help:${key}:${String(this.helpUses)}`));
    this.promptBoost.set(key, boost);
    this.spendHelp();
    this.changed();
    return boost;
  }

  private personOf(c: NpcPlacement): {
    person: WorldFiles["peopleBank"]["people"][number] | undefined;
    personality: { label: string; color: string };
  } {
    const person = this.files.peopleBank.people.find((p) => p.id === c.personId);
    const p = this.files.peopleBank.personalities.find((x) => x.id === person?.personalityId);
    return { person, personality: personalityLook(p) };
  }

  /** The NPC's next ambient line, from a stream of its own (it changes no other draw). */
  nextAmbient(npcId: string): DialogueLine | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c ? this.ambientLine(c) : undefined;
  }

  /**
   * The NPC's greeting for today, drawn from their own pools or their personality's on a stream of the run seed and the
   * day (no LLM, SCR-170); undefined when they do not greet or have no greeting pool.
   */
  greetingLine(npcId: string): DialogueLine | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c?.greets) return undefined;
    const { person } = this.personOf(c);
    const pools = greetingPoolsFor(this.files.dialogueBank, person);
    const { day } = this.today();
    const lines = linesToday(
      pools.flatMap((p) => p.lines),
      day,
    );
    return sample(lines, 1, this.rng(`greet:${c.id}:${String(day)}`))[0];
  }

  private ambientLine(c: NpcPlacement): DialogueLine | undefined {
    const pool = this.files.dialogueBank.linePools.find((p) => p.id === c.ambientPoolId);
    const n = this.ambientCount.get(c.id) ?? 0;
    this.ambientCount.set(c.id, n + 1);
    return this.lineOf(pool?.lines, `ambient:${c.id}:${String(n)}`);
  }

  /** One of a pool's lines for today, drawn on the stream `event`. */
  private lineOf(lines: readonly DialogueLine[] = [], event: string): DialogueLine | undefined {
    return sample(linesToday(lines, this.today().day), 1, this.rng(event))[0];
  }

  /**
   * Answers today's work conversation: rolls the choice's reward or penalty, applies it
   * (clamped), retires the
   * prompt for the run, earns the conversation's EP and returns a follow-up line.
   */
  answerPrompt(npcId: string, choiceId: string): TalkReply | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    if (!c || this.talkingIsOver()) return undefined;
    const conv = this.conversation(c);
    const choice = conv?.prompt.choices.find((x) => x.id === choiceId);
    if (!conv || !choice) return undefined;
    const { key } = this.slot(c);
    // Roll the reward chance (raised by help) on a stream of the run seed: reward, else penalty.
    const percent = this.oddsOf(c, conv.prompt)[choice.id] ?? choice.reward.percent;
    const won = this.rng(`roll:${key}:${choice.id}`).next() * 100 < percent;
    const raw = won ? choice.reward.reputation : choice.penalty.reputation;
    const delta = this.softened(raw);
    this.talked.add(key);
    this.retired.add(conv.prompt.id);
    this.choices.set(conv.prompt.id, choice.id);
    const before = this.reputation;
    this.changeReputation(raw);
    // A finished conversation earns its own EP and no PP (gameplay-design "Rewards").
    this.earnings.push({ day: this.today().day, ep: conv.ep, pp: 0, source: `talk:${key}` });
    const pool = this.files.dialogueBank.linePools.find((p) => p.id === conv.prompt.followUpPoolId);
    const line = this.lineOf(pool?.lines, `follow:${key}`);
    const who = this.files.peopleBank.people.find((p) => p.id === c.personId)?.name ?? c.id;
    for (const fn of this.talkListeners)
      fn({ npcId: c.id, name: who, ep: conv.ep, reputation: this.reputation - before });
    const ids = choice.reward.unlock ?? [];
    const unlocked = won ? this.access.unlock(ids, "talk") : undefined;
    this.changed();
    this.announce(unlocked);
    const access = this.access.resultText(ids, won);
    return { line, delta, won, percent, ...(access ? { access } : {}) };
  }

  /** No work talk is answered after 17:00, or once the run is lost (SCR-1450). */
  private talkingIsOver(): boolean {
    return this.lost || this.today().minute >= DAY_END;
  }

  /** Confirms a talk task's objective with its NPC (separate from the daily slot). */
  confirmTalk(attemptId: string): boolean {
    const a = this.attempts.get(attemptId);
    if (!this.canProgress(a) || a.offer.task.activity.type !== "talk") return false;
    this.finish(a, 1, "done");
    return true;
  }

  // --- People the player has seen (SCR-670) ---

  /** Notes NPCs the player shares a room with; their personality type is then known. */
  see(npcIds: Iterable<string>): void {
    let added = false;
    for (const id of npcIds) {
      const c = this.files.setup.npcPlacements.find((x) => x.id === id);
      if (!c || this.seen.has(c.personId)) continue;
      this.seen.add(c.personId);
      added = true;
    }
    if (added) this.changed();
  }

  /** The NPC's personality type, or undefined while the player has not seen them. */
  knownPersonality(npcId: string): PersonalityLook | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c && this.seen.has(c.personId) ? this.personOf(c).personality : undefined;
  }

  // --- Social capital (round-3 item 37, SCR-090) ---

  /**
   * "Test social interaction" awards NPC `npcId` has given this run (0..3: the circles
   * over their head). AI chat awards do not count here (SCR-671).
   */
  socialCount(npcId: string): number {
    const answered = this.socialAwards.filter(
      (a) => a.npcId === npcId && a.source === "test",
    ).length;
    return answered + (this.socialSkips.get(npcId) ?? 0);
  }

  /** Scored social questions per NPC in a run: one more with Networker. */
  get socialCap(): number {
    return SOCIAL_AWARD_CAP + (this.hasPerk("networker") ? 1 : 0);
  }

  /** True once today's chat with this NPC has been scored. */
  chatScoredToday(npcId: string): boolean {
    const { day } = this.today();
    return this.socialAwards.some((a) => a.npcId === npcId && a.source === "llm" && a.day === day);
  }

  /** True while an AI chat with this NPC can still be scored today. */
  canAwardSocial(npcId: string): boolean {
    // A Challenge has no chat bonus.
    return !this.challenge && !this.chatScoredToday(npcId);
  }

  /** The person and personality behind an NPC, for their social capital ranges. */
  private socialOf(
    npcId: string,
    byResult = false,
  ): { person: Person | undefined; preset: Partial<SocialRanges> } {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const person = this.files.peopleBank.people.find((p) => p.id === c?.personId);
    const type = this.files.peopleBank.personalities.find((x) => x.id === person?.personalityId);
    return { person, preset: socialPreset(person, type, byResult) };
  }

  /**
   * The NPC's three preset ranges per axis (defaults where the people bank gives none).
   * `byResult`: for a question whose answers say how they land, good, okay and poor.
   */
  socialRanges(npcId: string, byResult = false): SocialRanges {
    return presetRanges(this.socialOf(npcId, byResult).preset);
  }

  /**
   * Per axis, the lowest to the highest the NPC's questions can give: the range an AI chat
   * with them is scored in (SCR-873).
   */
  socialSpan(npcId: string): Record<SocialAxis, SocialRange> {
    const pool = socialQuestionsFor(
      this.files.socialQuestionBank?.questions ?? [],
      this.socialOf(npcId).person,
    );
    const kinds = new Set(pool.map(hasResults));
    if (kinds.size === 0) kinds.add(false);
    return spanOf([...kinds].map((byResult) => this.socialRanges(npcId, byResult)));
  }

  /** What the NPC said to the player's latest answer, if the bank gives that answer a reply. */
  socialReply(npcId: string): string | undefined {
    const last = this.socialAwards.findLast((a) => a.npcId === npcId && a.question)?.question;
    return this.files.socialQuestionBank?.questions
      .find((q) => q.id === last?.id)
      ?.answers.find((a) => a.id === last?.answerId)?.reply;
  }

  /** The player's messages that earned this NPC's earlier LLM awards (anti-spam context). */
  socialTexts(npcId: string): string[] {
    return this.socialAwards
      .filter((a) => a.npcId === npcId && a.text !== undefined)
      .map((a) => a.text ?? "");
  }

  private recordSocial(award: SocialAward): SocialAward {
    const before = this.social;
    this.social = addScores(this.social, award.scores);
    this.socialAwards.push(award);
    this.capitalLead = nextLead(this.capitalLead, before, this.social, this.socialAwards.length);
    this.changed();
    for (const fn of this.socialListeners) fn(award);
    const passed = strongest(
      SOCIAL_AXES.flatMap((a) => {
        const mark = markPassed(SOCIAL_MARKS, before[a], this.social[a]);
        return mark === undefined ? [] : [{ topic: a, mark }];
      }),
    );
    if (passed) this.think(passed);
    return award;
  }

  /**
   * "Test social interaction" (no LLM): answer `answerIndex` (0..2) of {@link socialQuestion}
   * rolls the award from the preset range that answer is mapped to, with a stream seeded by the
   * run seed; applies it and returns it. Undefined once the NPC has awarded three times.
   */
  testSocial(npcId: string, answerIndex: number): SocialAward | undefined {
    const asked = this.socialQuestion(npcId);
    if (!asked) return undefined;
    const answer = asked.question.answers[answerIndex];
    if (!answer) return undefined;
    const n = this.socialCount(npcId);
    const ranges = rangesFor(
      this.socialRanges(npcId, hasResults(asked.question)),
      asked.rangeOf[answerIndex] ?? 0,
    );
    const scores = rollScores(ranges, this.rng(`social:${npcId}:${String(n)}`));
    const { day } = this.today();
    return this.recordSocial({
      npcId,
      day,
      minute: this.now,
      source: "test",
      scores,
      ranges,
      question: { id: asked.question.id, answerId: answer.id },
    });
  }

  /**
   * The question "Test social interaction" asks next (SCR-160): drawn from the world's social
   * question bank on the run seed: the NPC's own questions, else their type's, else the ones
   * for anyone (SCR-800). An answer rolls from the range its result names, else from one by chance.
   * Undefined for an unknown NPC or once they have awarded three times.
   */
  socialQuestion(npcId: string): AskedSocialQuestion | undefined {
    if (!this.files.setup.npcPlacements.some((c) => c.id === npcId)) return undefined;
    const n = this.socialCount(npcId);
    if (n >= this.socialCap) return undefined;
    return askSocialQuestion(
      socialQuestionsFor(
        this.files.socialQuestionBank?.questions ?? [],
        this.socialOf(npcId).person,
      ),
      n,
      this.rng(`socialq:${npcId}`),
      this.rng(`socialmap:${npcId}:${String(n)}`),
    );
  }

  /**
   * Applies an LLM score of the player's message `text` (already validated): the anti-halo guard,
   * then the NPC's span. An all-zero score is "not enough to judge" and leaves today's chat
   * open. Undefined when today's chat with this NPC was already scored or the score was
   * neutral.
   */
  awardSocial(npcId: string, scores: SocialScores, text: string): SocialAward | undefined {
    if (!this.files.setup.npcPlacements.some((c) => c.id === npcId)) return undefined;
    if (!this.canAwardSocial(npcId)) return undefined;
    const ranges = this.socialSpan(npcId);
    const s = boundScores(dampenHalo(scores), ranges);
    if (SOCIAL_AXES.every((a) => s[a] === 0)) return undefined;
    return this.recordSocial({
      npcId,
      day: this.today().day,
      minute: this.now,
      source: "llm",
      scores: s,
      ranges,
      text,
    });
  }

  /** The change of each axis on 0-based weekday `day` (the end-of-day scorecard). */
  socialOnDay(day: number): Record<SocialAxis, number> {
    const out = zeroScores();
    for (const a of this.socialAwards)
      if (a.day === day) for (const k of SOCIAL_AXES) out[k] += a.scores[k];
    return out;
  }
}
