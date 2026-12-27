import { fillStation, stationWords, type StationWords } from "../starting-point";
import { paysEp, type PerkId } from "../perks";
import type { Rng } from "../../core";
import { weekMinute } from "../time";
import {
  NO_LEAD,
  type CapitalLead,
  type SocialAward,
  type SocialAxis,
  zeroScores,
} from "../social";
import {
  dayCount,
  type EpicDefinition,
  type TaskDefinition,
  type KeptItem,
  type WorldFiles,
} from "../types";
import { AccessState, firstOffers, type Unlocked } from "../access";
import { resolveMeetings, type Meeting, type MeetingStatus } from "../meetings";
import { type DayReport, type ScenarioRules } from "../objectives";
import { DEFAULT_HELP_COOLDOWN_MINUTES } from "../help";
import { pinnedPromptIds } from "../personality";
import { AUTOPLAY_THOUGHTS, BREAK_THOUGHT, type Mark } from "../thoughts";
import {
  type CheatCode,
  type Discovered,
  type Earning,
  type InboxMessage,
  type InventoryEntry,
  type MeetingDone,
  type MeetingState,
  type MeetingStatusChange,
  type Offer,
  type TalkDone,
  type TaskAttempt,
} from "./types";
import { sample } from "./shared";

/** First Impression: Reputation on top of the start. */
const FIRST_IMPRESSION_BONUS = 20;

/** The state of a run, its listeners and its random streams. */
export abstract class RunState {
  /** Implemented in the perks layer. */
  abstract hasPerk(id: PerkId): boolean;
  /** Implemented in the reputation layer. */
  protected abstract rng(event: string): Rng;
  /** Implemented in the meetings layer. */
  protected abstract syncMeetings(emit: boolean): boolean;

  readonly inbox: InboxMessage[] = [];
  readonly offers = new Map<string, Offer>();
  readonly attempts = new Map<string, TaskAttempt>();
  /** EP and PP earned so far, in order (SCR-039). */
  readonly earnings: Earning[] = [];
  /** Pick-ups, deliveries and drops of fetched items, oldest first (SCR-340). */
  readonly inventory: InventoryEntry[] = [];
  /** The room the player entered last, for the inventory log. */
  protected playerRoom: { floorId: string; spaceId: string } | undefined;
  reputation: number;
  /** Rooms the player has been in, as `floorId/spaceId` (SCR-1075). */
  protected readonly entered = new Set<string>();
  /** Collectibles picked up in this run (SCR-1070). */
  protected readonly picked = new Set<string>();
  /** Kept items taken in this run, by id (SCR-1913). */
  protected readonly kept = new Set<string>();
  /** Every collectible ever found: the world's records, not part of a day's save. */
  protected readonly record = new Set<string>();
  protected readonly discoveredListeners = new Set<(d: Discovered) => void>();
  protected readonly foundListeners = new Set<(id: string) => void>();
  protected readonly metListeners = new Set<(m: { name: string; ep: number }) => void>();
  /** Auto play had the wheel at some point: the run earns no EP and sets no records. */
  autoplayed = false;
  /** Tester codes typed in chat (SCR-1751). They stay for the whole run, reloads included. */
  readonly cheats = new Set<CheatCode>();
  /** LLM replies received in chat (local chat and AI Chat); the end-of-day scorecard reads it. */
  aiMessages = 0;
  /** Week minute of the last {@link advance}. */
  now = weekMinute(0, "09:00");
  /** Social capital totals, -100..100 per axis (SCR-090). */
  social: Record<SocialAxis, number> = zeroScores();
  /** The leading social capital, which colors the player's arrow and target (SCR-977). */
  capitalLead: CapitalLead = NO_LEAD;
  /** Person ids the player has talked with (SCR-1770). */
  protected readonly met = new Set<string>();
  /** Floor labels and door names by id. */
  protected readonly placeNames: ReadonlyMap<string, string>;
  /** Person ids the player has shared a room with. */
  protected readonly seen = new Set<string>();
  /** Every social capital award of the run, oldest first. */
  readonly socialAwards: SocialAward[] = [];
  protected readonly delivered = new Set<string>();
  protected readonly retired = new Set<string>();
  /** Frozen prompt per `npc/day`, and conversations finished that day. */
  protected readonly prompts = new Map<string, string>();
  protected readonly talked = new Set<string>();
  /** Social questions given up, by NPC. */
  protected readonly socialSkips = new Map<string, number>();
  /** Social questions a hint was used on, as `npc:number`. */
  protected readonly socialHints = new Set<string>();
  /** Misses of a Challenge run so far (SCR-1630). */
  misses = 0;
  /** True once a Challenge's trophy was taken. */
  won = false;
  /** Counts restores, so that a Challenge tried again draws new questions. */
  protected round = 0;
  /** Help boost (probability points, 0.05 to 0.25) on today's prompt, by `npc/day`. */
  protected readonly promptBoost = new Map<string, number>();
  protected readonly ambientCount = new Map<string, number>();
  protected readonly listeners = new Set<() => void>();
  protected readonly completedListeners = new Set<(a: TaskAttempt) => void>();
  protected readonly pickedListeners = new Set<
    (got: readonly TaskAttempt[], kept: readonly KeptItem[]) => void
  >();
  protected readonly talkListeners = new Set<(t: TalkDone) => void>();
  protected readonly meetingAnswerListeners = new Set<(change: number) => void>();
  protected readonly meetingDoneListeners = new Set<(d: MeetingDone) => void>();
  protected readonly socialListeners = new Set<(a: SocialAward) => void>();
  protected readonly openedListeners = new Set<(t: TaskDefinition) => void>();
  protected readonly epicListeners = new Set<(e: EpicDefinition) => void>();
  protected readonly unlockListeners = new Set<(u: Unlocked) => void>();
  /** Locked doors and floors of the run (SCR-201). */
  readonly access: AccessState;
  protected readonly tasks: ReadonlyMap<string, TaskDefinition>;
  /** The week's meetings, resolved at run start from the Schedule element (SCR-140). */
  readonly meetings: readonly Meeting[];
  protected readonly meetingStates = new Map<string, MeetingState>();
  /** Questions authored for meetings: work talks do not use them. */
  protected readonly meetingPromptIds: ReadonlySet<string>;
  /** Work prompts that a day of the setup names; other days do not draw them (SCR-710). */
  protected readonly pinnedPrompts: ReadonlySet<string>;
  protected readonly lastStatus = new Map<string, MeetingStatus>();
  protected readonly lowReputation = new Map<number, number>();
  /** Set once Reputation has fallen below the scenario's minimum: the run is lost (SCR-1450). */
  protected lost = false;
  protected readonly helpByDay = new Map<number, number>();
  /** The answer picked for each reputation question, by prompt id, for the endings (SCR-572). */
  protected readonly choices = new Map<string, string>();
  protected readonly checkedIn = new Set<number>();
  protected readonly checkInListeners = new Set<(r: DayReport) => void>();
  protected readonly statusListeners = new Set<(c: MeetingStatusChange) => void>();
  private readonly thoughtListeners = new Set<(text: string) => void>();
  private thoughtCount = 0;

  /** The Reputation the run began with. */
  protected readonly startReputation: number;
  /** What the world calls its starting point and apps (SCR-2000). */
  readonly words: StationWords;

  constructor(
    readonly files: WorldFiles,
    readonly seed: number,
    /** Room number or name by `floorId/spaceId`, for "where is it" texts. */
    protected readonly roomLabels: ReadonlyMap<string, string> = new Map(),
    /** The scenario's Task Help Request cooldown in in-game hours (1 to 8, default 4). */
    helpCooldownHours?: number,
    /** Names of the blueprint's doors and floors by id ({@link accessNames}). */
    names?: ReadonlyMap<string, string>,
    /** The scenario's starting values and daily objectives (SCR-530). */
    readonly scenarioRules: ScenarioRules = {},
    /** The rooms of each floor that count as explorable ({@link explorableRooms}). */
    protected readonly rooms: ReadonlyMap<string, readonly string[]> = new Map(),
  ) {
    this.words = stationWords(files.startingPoint);
    this.placeNames = names ?? new Map();
    this.helpCooldownMinutes =
      helpCooldownHours === undefined
        ? DEFAULT_HELP_COOLDOWN_MINUTES
        : Math.round(Math.min(8, Math.max(1, helpCooldownHours)) * 60);
    if (this.hasPerk("quick-recharge")) this.helpCooldownMinutes /= 2;
    this.reputation = scenarioRules.start?.reputation ?? files.rules.reputation.start;
    if (this.hasPerk("first-impression"))
      this.reputation = Math.min(
        files.rules.reputation.max,
        this.reputation + FIRST_IMPRESSION_BONUS,
      );
    this.startReputation = this.reputation;
    this.social = { ...this.social, ...scenarioRules.start?.social } as Record<SocialAxis, number>;
    this.tasks = new Map(files.taskBank.tasks.map((t) => [t.id, t]));
    this.access = new AccessState(
      files.access,
      files.taskBank,
      names,
      files.questionBank.reputation,
      firstOffers(files),
      this.words,
    );
    this.access.advance(this.now);
    this.meetings = resolveMeetings(files, (event) => this.rng(event));
    this.meetingPromptIds = new Set(files.scheduleBank.meetings.flatMap((m) => m.promptIds ?? []));
    this.pinnedPrompts = pinnedPromptIds(files.setup.npcPlacements);
    this.syncMeetings(false);
  }

  /**
   * Whether this run pays EP: only where the world lets perks be enabled with it (SCR-1962).
   * Elsewhere nothing is earned, shown or banked.
   */
  get earnsEp(): boolean {
    return paysEp(this.files.perks);
  }

  /** Records an earning, without its EP where the run pays none; returns the EP recorded. */
  protected earn(e: Earning): number {
    const ep = this.earnsEp ? e.ep : 0;
    this.earnings.push({ ...e, ep });
    return ep;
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
          ? AUTOPLAY_THOUGHTS.map((t) => fillStation(t, this.words))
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
  onPickedUp(fn: (got: readonly TaskAttempt[], kept: readonly KeptItem[]) => void): () => void {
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

  /** Week minute at which every help charge is full again; 0 when none has been used. */
  protected helpFullAt = 0;
  /** When each teleport perk is ready again, in week minutes. */
  protected readonly teleportReady = new Map<PerkId, number>();
  /** Times help was used in this run. */
  helpUses = 0;

  /** Help cooldown in in-game minutes (the scenario's `helpCooldownHours`, default 4 h). */
  readonly helpCooldownMinutes: number;

  // --- Objects with a task (SCR-1050) ---

  /** Games played at objects, rewarded and practice, apart from the player's tasks. */
  protected readonly objectGames = new Map<string, TaskAttempt>();

  /** The 0-based weekday and minute of day now. */
  protected today(): { day: number; minute: number } {
    return { day: Math.floor(this.now / 1440), minute: this.now % 1440 };
  }

  // --- Pictures (SCR-550) ---

  /** Ids of the pictures the player has looked at in this run; kept in save points (SCR-1063). */
  protected readonly seenPictures = new Set<string>();
}
