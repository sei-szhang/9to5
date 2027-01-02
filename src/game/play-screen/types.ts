import type { HelpSetting } from "../GameHelp";
import type { PerfRecord } from "../session/perf-record";
import type { FpsCap, StyleId, TextSpeed } from "../../core";
import { type QualityPreset } from "../../render";
import { type UiSettings } from "../ui-scale";
import { type BuildingSpec } from "../../core";
import { type Volumes } from "../sound/player";
import { type SessionOptions } from "../session/types";
import { type ChatPort } from "../ComputerScreen";
import { type SessionScene } from "../workweek-scene";
import { type Farewell, type World } from "../../workweek";
import { type TabSpec } from "../../ui";
import { type ComponentChildren } from "preact";
import { type LogPort } from "../LogWindow";
import { type StartMenuEntry } from "../StartMenu";
import { type EventKind, type NotifyAction } from "../events";
import { type DayEndInfo, type EpBanking } from "../day-end";
import { type useWorkWeekRun } from "../layer/run";
import { type WorkWeekModal } from "../layer/modal";
import { type RunStats } from "../run-stats";
import { type RunSave, type RunSaves } from "../Scorecard";
import { type useRunLogs } from "./run-logs";

/** Graphics settings the Play screen applies (doc 07 §8). */
export interface PlayGraphics {
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
  readonly cameraRotationSpeed: number;
  readonly perfStats: boolean;
  readonly fpsCap: FpsCap;
  readonly style: StyleId;
  /** Size of the HUD and windows (SCR-250). */
  readonly ui: UiSettings;
}

/** Props for `PlayScreen`. */
export interface PlayScreenProps {
  readonly spec: BuildingSpec;
  /** The world's name; a lone building goes by its own. */
  readonly title?: string | undefined;
  readonly graphics: PlayGraphics;
  /** Volumes of music, effects and voices (SCR-820). */
  readonly volumes: Volumes;
  readonly seed: number;
  /** Start room or "random" (see `SessionOptions.start`). */
  readonly start?: SessionOptions["start"];
  /** A blueprint test: see `SessionOptions.testing`. */
  readonly testing?: boolean | undefined;
  /** Real minutes per workday for the 9to5 clock; undefined = no clock. */
  readonly dayLengthMinutes?: number | undefined;
  /** Game speed (SCR-1110): 1 is normal. */
  readonly speed?: number | undefined;
  /** How fast spoken lines appear in the interaction panel (SCR-1881). */
  readonly textSpeed?: TextSpeed | undefined;
  /** "Show in-game help" (SCR-2480); off when unset. */
  readonly help?: HelpSetting | undefined;
  /** Buzz the phone on a reward (SCR-2300). */
  readonly vibrate?: boolean | undefined;
  /** The LLM for the computer station's AI Chat app (issue #40). */
  readonly chat?: ChatPort | undefined;
  /** Work Week furnishings, NPCs and start computer (SCR-033). */
  readonly scene?: SessionScene | undefined;
  /** The Work Week world whose run this screen plays (Inbox, tasks, NPCs). */
  readonly world?: World | undefined;
  /**
   * The settings form shown in the Settings dialog; it puts the given tabs (Saves, Controls)
   * after its own. Saved settings come back as props.
   */
  readonly renderSettings?: (
    extraTabs: readonly TabSpec[],
    /** The tab to open on. */
    tab?: string,
  ) => ComponentChildren;
  /** The app log shown on the Settings dialog's Log tab; without it there is no Log tab. */
  readonly log?: LogPort | undefined;
  /** Takes a line for the log about how the game is running. */
  readonly onDiagnostic?: ((text: string) => void) | undefined;
  /** How far loading has come, by name; undefined once the office has run a while, or on leaving. */
  readonly onLoadStep?: ((step: string | undefined) => void) | undefined;
  /** Takes frame timings to keep for working on performance (SCR-2190). */
  readonly onPerf?: ((record: PerfRecord) => void) | undefined;
  /** More lines for the start menu, after the built-in ones (Map, Tasks, Chat, Log, Settings). */
  readonly menuEntries?: readonly StartMenuEntry[] | undefined;
  /** Records scores between plays (round-3 15, 23, #98). */
  readonly progress?: PlayProgress | undefined;
  readonly onQuit: () => void;
  /** The app is asking something over the run, so everything waits (SCR-1130). */
  readonly held?: boolean;
  /** Mail and reward notifications, with the other notifications (bottom right). */
  readonly onNotify?: ((kind: EventKind, text: string, action?: NotifyAction) => void) | undefined;
  readonly onNotice: (text: string) => void;
}

/** What the app keeps of a world's runs. */
export interface PlayProgress {
  /** The collectibles earlier runs found (SCR-1071). */
  readonly found: readonly string[];
  /** One was found for the first time: kept at once, whatever becomes of the run. */
  readonly onFound: (id: string) => void;
  /** The people earlier runs networked with (SCR-2670). */
  readonly networked: readonly string[];
  /** One was networked: kept at once, like a find. */
  readonly onNetworked: (personId: string) => void;
  /** Fills the EP pool and returns its size; absent where the world sells no perks (/epm). */
  readonly fillEp?: (() => number) | undefined;
  /** `ms` more of real time was spent in the run. */
  readonly onPlayed?: ((ms: number) => void) | undefined;
  /** A day ended (its scorecard is up): records it and says what reached the EP bank. */
  readonly onDayEnd: (info: DayEndInfo) => Promise<EpBanking>;
}

/** What the loading screen says before the session reports progress. */
export const FIRST_LOADING: Loading = { fraction: 0.1, label: "Loading…" };

/** Loading progress: a fraction 0–1 and what is happening. */
export interface Loading {
  readonly fraction: number;
  readonly label: string;
}

/** Work Week state of the Play screen: the run, its open panel and the computer. */
export interface PlayWorkWeek {
  readonly run: ReturnType<typeof useWorkWeekRun>;
  readonly modal: WorkWeekModal | undefined;
  readonly setModal: (m: WorkWeekModal | undefined) => void;
  readonly computer: boolean;
  readonly setComputer: (open: boolean) => void;
  /** The image bank's pictures by id, for a picture's popup (SCR-550). */
  readonly images: ReadonlyMap<string, string> | undefined;
  /** The model shown in an object's dialog (SCR-1052). */
  readonly objectModel: SessionScene["objectModel"];
  /** Opens an NPC's panel. */
  readonly openSpot: (id: string) => void;
}

/** End-of-day state: the counters, the saves, the day whose scorecard is up (SCR-039). */
export interface Recap {
  readonly stats: RunStats;
  readonly saves: RunSaves;
  readonly dayEnd: number | undefined;
  /** What the day on the scorecard added to the EP bank, once recorded. */
  readonly banking: EpBanking | undefined;
  readonly onDayEnd: (day: number) => void;
  readonly setDayEnd: (day: number | undefined) => void;
  /** The goodbye chat up before the scorecard (SCR-2220). */
  readonly farewell: Farewell | undefined;
  /** Closes the goodbye chat, so that the scorecard shows. */
  readonly goodbye: () => void;
  /** Resumes a save, or the start of the run with undefined. */
  readonly resume: (save: RunSave | undefined) => void;
  /** Moves on from the scorecard of day `ended` to the next morning. */
  readonly startNextDay: (ended: number) => void;
  /** Counts one AI reply (AI Chat or an NPC's chat answer) on the run and today's column. */
  readonly countAi: () => void;
  /** The chat window's and AI Chat's lines, which a reload puts back (SCR-781). */
  readonly logs: ReturnType<typeof useRunLogs>;
  /** The game's week minute now; undefined without a clock. */
  readonly now: () => number | undefined;
}
