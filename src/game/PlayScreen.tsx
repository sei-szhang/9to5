import type { EventKind, NotifyAction } from "./events";
import { countAiReply, finishDay, type DayEndInfo, type EpBanking } from "./day-end";
import { codeOf, isKey } from "./keybindings";
import type { ComponentChildren, ComponentProps, JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { BuildingSpec, Mood } from "../core";
import type { QualityPreset } from "../render";
import type { FloorChoice } from "../sim";
import { Button, Tabs, type TabSpec, CloseButton } from "../ui";
import "./play.css";
import { FloorMap } from "./FloorMap";
import type { ObjectAction } from "./object-info";
import { aiContext, officeContext, type AiContext, type AiLine } from "./ai-chat";
import { closeLocked } from "./close-lock";
import { ComputerScreen, type ChatPort } from "./ComputerScreen";
import { menuApps } from "./menu-apps";
import {
  GameSession,
  type DebugInfo,
  type HudState,
  type ObjectMenu,
  type SessionOptions,
  type SessionSound,
  prepareSession,
} from "./session";
import type { SessionScene } from "./workweek-scene";
import { leadColor, minutesOf, type Meeting, type World, type WorkWeekRun } from "../workweek";
import {
  useWorkWeekRun,
  WorkWeekLayer,
  isMeetingModal,
  workWeekApps,
  type WorkWeekModal,
  type WorkWeekNotify,
} from "./WorkWeekLayer";
import { teleportToMeeting } from "./meeting-teleport";
import type { ComputerApp } from "./ComputerScreen";
import { HelpApp } from "./HelpApp";
import { IntroPopup } from "./IntroPopup";
import { StartWait } from "./StartWait";
import { afterFirstFrame, startPopupReady } from "./start-popup";
import { ObjectivesPopup } from "./Objectives";
import { RunStats } from "./run-stats";
import {
  applySave,
  QuitButton,
  SavesList,
  Scorecard,
  weekdayName,
  useRunSaves,
  type RunSave,
  type RunSaves,
} from "./Scorecard";
import { ChatLayer } from "./ChatLayer";
import { useUiScaleStyle, type UiSettings } from "./ui-scale";
import { EventLog } from "./events";
import type { RunLogs } from "./day-end";
import { LogPanel, type LogPort } from "./LogWindow";
import { StartMenu, useEntryHotkeys, type StartMenuEntry } from "./StartMenu";
import { runSocial, type ChatController, type ChatPerson } from "./chat";
import { CharacterHud } from "./CharacterHud";
import { playerMood } from "./mood";
import type { PeopleSource } from "./people";
import { ANONYMOUS_PLAYER, CharacterSheet, type PlayerCard } from "./CharacterSheet";
import { placeName, recordInteraction } from "./interactions";
import { Tracker } from "./Tracker";
import { openTaskCount } from "./tracker-model";
import { useNewMeetings } from "./new-meetings";
import "./compact.css";
import "./assist.css";
import { AssistBanner } from "./AssistBanner";
import { ChallengeResults } from "./ChallengeResults";
import { useNoticePlacement } from "./notices";
import { AssistContext } from "./AssistBar";
import { useAssist, type Assistance, type AssistScreen } from "./use-assist";
import { GameSound, type PlaySound } from "./sound/context";
import { useMenuSounds, useSounds } from "./sound/hooks";
import type { SoundPlayer } from "./sound/player";
import type { Volumes } from "./sound/player";

/** Graphics settings the Play screen applies (doc 07 §8). */
export interface PlayGraphics {
  readonly quality: QualityPreset;
  readonly lowWalls: boolean;
  readonly cameraRotationSpeed: number;
  readonly perfStats: boolean;
  /** Size of the HUD and windows (SCR-250). */
  readonly ui: UiSettings;
}

/** Props for {@link PlayScreen}. */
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
  /** Real minutes per workday for the 9to5 clock; undefined = no clock. */
  readonly dayLengthMinutes?: number | undefined;
  /** Game speed (SCR-1110): 1 is normal. */
  readonly speed?: number | undefined;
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
  readonly renderSettings?: (extraTabs: readonly TabSpec[]) => ComponentChildren;
  /** The app log shown on the Settings dialog's Log tab; without it there is no Log tab. */
  readonly log?: LogPort | undefined;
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

/** What the session reads from the run: its locks, the player's color, finds and explored rooms. */
function runHandlers(
  run: WorkWeekRun | undefined,
): Pick<
  SessionSetters,
  "access" | "perks" | "playerColor" | "playerMood" | "collected" | "explored" | "everythingKnown"
> {
  return {
    everythingKnown: run === undefined,
    access: run?.access,
    perks: run,
    playerColor: () => leadColor(run?.capitalLead),
    playerMood: () => playerMood(run),
    collected: (id) => run?.collected(id) === true,
    explored: (floorId) => run?.exploredOn(floorId),
  };
}

/** Brings earlier finds into the run and keeps new ones. */
function useCollectibleRecord(
  run: WorkWeekRun | undefined,
  progress: PlayProgress | undefined,
): void {
  useEffect(() => {
    if (!run || !progress) return undefined;
    run.loadRecord(progress.found);
    return run.onFound(progress.onFound);
  }, [run]);
}

/** What the app keeps of a world's runs. */
export interface PlayProgress {
  /** The collectibles earlier runs found (SCR-1071). */
  readonly found: readonly string[];
  /** One was found for the first time: kept at once, whatever becomes of the run. */
  readonly onFound: (id: string) => void;
  /** A day ended (its scorecard is up): records it and says what reached the EP bank. */
  readonly onDayEnd: (info: DayEndInfo) => Promise<EpBanking>;
}

const MINIMAP_PX = 200;

/**
 * Fullscreen Play mode (doc 08 §8): 3D view, minimap, HUD, floor picker,
 * Settings dialog (T) with settings and controls, and the optional performance overlay.
 */
export function PlayScreen(rawProps: PlayScreenProps): JSX.Element {
  const { canvas, minimap, session } = useViewRefs();
  const [hud, setHud] = useState<HudState | undefined>(undefined);
  const { props, events } = useEventfulProps(rawProps, hud);
  const o = useOverlayState(props.world !== undefined);
  const uiStyle = useApplySettings(props, session);
  const ww = usePlayWorkWeek(props, session, o, hud !== undefined);
  const [loading, setLoading] = useState<Loading | undefined>(FIRST_LOADING);
  const sounds = useSounds(props.world, ww.run, props.volumes);
  usePickupNews(ww.run, sounds.player, props.onNotice);
  const recap = useRecap(ww, session, o, events, props.progress);
  const greet = useGreeting(ww.run, sounds.player);
  const start = startState(o, !loading, hud);
  const assist = useAssistedSession(props, { canvas, minimap, session }, ww, start, recap, hud, {
    setHud,
    setLoading,
    ...spotHandlers(props, recap, ww, sounds),
    ...greet.handlers,
  });
  const entries = usePlayInput(props, session, o, recap, ww, hud, sounds.player);
  return (
    <PlayContexts assist={assist} player={sounds.player}>
      <div class="play" style={uiStyle}>
        <canvas ref={canvas} class="play__view" aria-label={`3D view of ${props.spec.name}`} />
        {loading ? <LoadingScreen name={props.title ?? props.spec.name} loading={loading} /> : null}
        <Corner hud={hud} minimap={minimap} session={session} />
        <Hud hud={hud} autoPlaying={assist.active} session={session} />
        <PlayerHud hud={hud} world={props.world} ww={ww} o={o} />
        {o.paused ? null : (
          <Popups
            spec={props.spec}
            session={session.current}
            bigMap={o.bigMap}
            menu={o.menu}
            setBigMap={o.setBigMap}
            setMenu={o.setMenu}
          />
        )}
        <PlayChat
          sound={sounds.player}
          props={props}
          session={session}
          ww={ww}
          recap={recap}
          blocked={chatBlocked(o, hud)}
          openSignal={o.chatOpen}
          {...greet.sinks}
          events={events}
        />
        <DayAndComputer
          hud={hud}
          computer={ww.computer}
          chat={countedChat(props.chat, recap.countAi)}
          ww={ww}
          paused={o.paused || props.held === true}
          popupOpen={o.popupOpen}
          session={session}
          recap={recap}
          hintMark={assist.mark}
          ai={() => aiContext(props.world, ww.run, events)}
          screen={props}
          sound={sounds.player}
        />
        <div class="play__fade" style={{ opacity: hud?.fade ?? 1 }} aria-hidden="true" />
        <PickerAndStats hud={hud} paused={o.paused} session={session} />
        <AssistBanner assist={assist} />
        <StartMenu entries={entries} open={o.startOpen} onOpenChange={o.setStartOpen} />
        <Dialogs
          props={props}
          recap={recap}
          ww={ww}
          session={session}
          paused={o.paused}
          setPaused={o.setPaused}
          overlays={start}
        />
      </div>
    </PlayContexts>
  );
}

/** What anything on the Play screen can reach: the auto play helper and the sounds. */
function PlayContexts(props: {
  readonly assist: ComponentProps<typeof AssistContext.Provider>["value"];
  readonly player: SoundPlayer | undefined;
  readonly children: ComponentChildren;
}): JSX.Element {
  const play: PlaySound = (sound, rate) => props.player?.ui(sound, rate);
  return (
    <AssistContext.Provider value={props.assist}>
      <GameSound.Provider value={play}>{props.children}</GameSound.Provider>
    </AssistContext.Provider>
  );
}

/**
 * The screen's props with every notification (mail, rewards, notices) also written to the event
 * history, stamped with the game's week minute (none without a clock).
 */
function useEventfulProps(
  raw: PlayScreenProps,
  hud: HudState | undefined,
): { props: PlayScreenProps; events: EventLog } {
  const clock = useRef(hud?.clock);
  clock.current = hud?.clock;
  const events = useMemo(
    () =>
      new EventLog(() =>
        clock.current ? clock.current.day * 1440 + clock.current.minute : undefined,
      ),
    [],
  );
  const latest = useRef(raw);
  latest.current = raw;
  const props: PlayScreenProps = {
    ...raw,
    onNotify: (kind, text, action) => {
      events.add(kind, text, action);
      latest.current.onNotify?.(kind, text, action);
    },
    onNotice: (text) => {
      events.add("info", text);
      latest.current.onNotice(text);
    },
  };
  return { props, events };
}

/** The Menu window on screen, if any: Map, Tasks, Calendar, People, Me or Settings. */
function menuDialog(o: ReturnType<typeof useOverlayState>, ww: PlayWorkWeek): string | undefined {
  if (o.paused) return "settings";
  if (o.sheetOpen) return "me";
  if (o.bigMap) return "map";
  const t = ww.modal?.t;
  return t === "tasks" || t === "calendar" || t === "people" ? t : undefined;
}

/** Esc/Tab keys and the start menu's entries with their hotkeys. */
function usePlayInput(
  props: PlayScreenProps,
  session: { current: GameSession | undefined },
  o: ReturnType<typeof useOverlayState>,
  recap: Recap,
  ww: PlayWorkWeek,
  hud: HudState | undefined,
  sound: SoundPlayer | undefined,
): readonly StartMenuEntry[] {
  useMenuSounds(sound, menuDialog(o, ww));
  const { paused, setPaused, setChatOpen, menu, setMenu } = o;
  const { bigMap, setBigMap } = o;
  usePlayKeys(
    session,
    {
      menu: menu !== undefined,
      bigMap,
      // A meeting dialog cannot be closed either.
      dayEnd: recap.dayEnd !== undefined || isMeetingModal(ww.modal),
      sheet: o.sheetOpen,
      paused,
      other: ww.computer || ww.modal !== undefined,
    },
    {
      setMenu,
      setPaused,
      setBigMap,
      setSheetOpen: o.setSheetOpen,
      toggleStart: () => {
        o.setStartOpen((s) => !s);
      },
    },
  );
  const newMeeting = useNewMeetings(ww.run, ww.modal?.t === "calendar");
  return useStartEntries({
    ww,
    newMeeting,
    extra: props.menuEntries,
    set: { setMenu, setBigMap, setChatOpen, setPaused, setSheetOpen: o.setSheetOpen },
    blocked:
      paused ||
      o.popupOpen ||
      recap.dayEnd !== undefined ||
      hud?.choice !== undefined ||
      ww.computer ||
      isMeetingModal(ww.modal),
  });
}

/** The open dialogs, and whether a start popup may show yet (SCR-1500). */
type StartState = ReturnType<typeof useOverlayState> & { readonly popupShown: boolean };

function startState(
  o: ReturnType<typeof useOverlayState>,
  drawn: boolean,
  hud: HudState | undefined,
): StartState {
  return { ...o, popupShown: startPopupReady(drawn, o.briefDay, hud?.clock, hud?.fade) };
}

/** Which dialogs are open: Settings, Log, chat input, object menu and full-floor map. */
function useOverlayState(intro: boolean) {
  const [paused, setPaused] = useState(false);
  const [chatOpen, setChatOpen] = useState(0);
  const [menu, setMenu] = useState<ObjectMenu | undefined>(undefined);
  const [bigMap, setBigMap] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  /** The start-of-run popup (item 7): open at the start of a run. */
  const [introOpen, setIntroOpen] = useState(intro);
  /** The day whose objectives popup is up (SCR-531). */
  const [briefDay, setBriefDay] = useState<number | undefined>(undefined);
  /** The objective and task tracker is on screen (SCR-1030). */
  const [shown, setShown] = useState(true);
  const openMap = (): void => {
    setMenu(undefined);
    setBigMap(true);
  };
  /** Closes Settings, the object menu and the big map (a resumed save starts clean). */
  const closeAll = (): void => {
    setMenu(undefined);
    setBigMap(false);
    setPaused(false);
    setSheetOpen(false);
  };
  const popupOpen = introOpen || briefDay !== undefined;
  // The Menu left open behind a popup would take the popup's Esc.
  useEffect(() => {
    if (popupOpen) setStartOpen(false);
  }, [popupOpen]);
  return {
    tracker: { shown, setShown },
    introOpen,
    setIntroOpen,
    /** A start-of-run or start-of-day popup is up: the clock waits. */
    popupOpen,
    briefDay,
    setBriefDay,
    sheetOpen,
    setSheetOpen,
    closeAll,
    paused,
    setPaused,
    chatOpen,
    setChatOpen,
    menu,
    setMenu,
    bigMap,
    setBigMap,
    startOpen,
    setStartOpen,
    openMap,
  };
}

/** The session with auto play and hints wired to it; moving or clicking takes the wheel back. */
function useAssistedSession(
  props: PlayScreenProps,
  refs: ReturnType<typeof useViewRefs>,
  ww: PlayWorkWeek,
  o: StartState,
  recap: Recap,
  hud: HudState | undefined,
  set: Pick<
    SessionSetters,
    | "setHud"
    | "setLoading"
    | "openSpot"
    | "see"
    | "pickup"
    | "enterRoom"
    | "sound"
    | "greet"
    | "peerGreet"
  >,
): Assistance {
  const { session } = refs;
  const assist = useAssist({
    world: props.world,
    scene: props.scene,
    run: ww.run,
    seed: props.seed,
    speed: props.speed ?? 1,
    session,
    screen: {
      // Auto play presses no popup away before the player could have seen it (SCR-1500).
      ...assistScreen(o, ww, recap, hud, props.held === true || (o.popupOpen && !o.popupShown)),
      met: (id) => {
        recap.stats.talkedTo(id);
        logInteraction(props, recap, id);
      },
    },
    closeWindows: () => {
      ww.setModal(undefined);
      ww.setComputer(false);
      o.closeAll();
    },
  });
  // The session is made once: it reaches the latest auto play through a ref.
  const stop = useRef(assist.stop);
  stop.current = assist.stop;
  useGameSession(props, refs.canvas, refs.minimap, session, {
    ...o,
    ...set,
    setMenu: o.setMenu,
    setComputer: ww.setComputer,
    openMap: o.openMap,
    recap,
    ...runHandlers(ww.run),
    manual: () => {
      stop.current();
    },
  });
  return assist;
}

/** What auto play needs to know of the screen. */
function assistScreen(
  o: ReturnType<typeof useOverlayState>,
  ww: PlayWorkWeek,
  recap: Recap,
  hud: HudState | undefined,
  held: boolean,
): Omit<AssistScreen, "met"> {
  const meeting = isMeetingModal(ww.modal);
  return {
    dayEnd: recap.dayEnd !== undefined,
    busy:
      held ||
      o.paused ||
      o.sheetOpen ||
      o.bigMap ||
      ww.computer ||
      (ww.modal !== undefined && !meeting),
    pass: () => {
      if (held) return;
      if (o.introOpen) o.setIntroOpen(false);
      if (o.briefDay !== undefined) o.setBriefDay(undefined);
      if (meeting) ww.setModal(undefined);
    },
    minute: hud?.clock?.minute,
  };
}

/** The Log window, the end-of-day scorecard and the Settings dialog. */
function Dialogs(p: {
  readonly props: PlayScreenProps;
  readonly recap: Recap;
  readonly ww: PlayWorkWeek;
  readonly session: { current: GameSession | undefined };
  readonly paused: boolean;
  readonly setPaused: (on: boolean) => void;
  /** The character sheet and the intro popup are among these. */
  readonly overlays: StartState;
}): JSX.Element {
  return (
    <>
      {p.overlays.sheetOpen && p.recap.dayEnd === undefined ? (
        <CharacterSheet
          player={playerCard(p.props.world)}
          run={p.ww.run}
          images={p.ww.images}
          stats={p.recap.stats}
          placeOf={(floorId, roomId) => placeName(p.props.world, floorId, roomId)}
          onClose={() => {
            p.overlays.setSheetOpen(false);
          }}
        />
      ) : null}
      {p.overlays.introOpen && p.overlays.popupShown && p.recap.dayEnd === undefined ? (
        <IntroPopup
          title={p.props.title ?? p.props.spec.name}
          objectives={p.ww.run?.dayReport(0)}
          lives={p.ww.run?.spareMisses}
          onClose={() => {
            p.overlays.setIntroOpen(false);
          }}
        />
      ) : null}
      <Briefing
        title={p.props.title ?? p.props.spec.name}
        day={
          p.overlays.popupShown && p.recap.dayEnd === undefined ? p.overlays.briefDay : undefined
        }
        run={p.ww.run}
        onClose={() => {
          p.overlays.setBriefDay(undefined);
        }}
      />
      <StartWait active={p.overlays.popupOpen && !p.overlays.popupShown} />
      <RecapCard recap={p.recap} run={p.ww.run} session={p.session} onQuit={p.props.onQuit} />
      {p.paused ? (
        <SettingsFor props={p.props} setPaused={p.setPaused} recap={p.recap} run={p.ww.run} />
      ) : null}
    </>
  );
}

/** What the start menu's entries need from the Play screen. */
interface StartEntryDeps {
  readonly ww: PlayWorkWeek;
  /** A meeting invitation the player has not looked at (SCR-1031). */
  readonly newMeeting: boolean;
  readonly extra: readonly StartMenuEntry[] | undefined;
  readonly blocked: boolean;
  readonly set: {
    readonly setMenu: (m: ObjectMenu | undefined) => void;
    readonly setBigMap: (update: (m: boolean) => boolean) => void;
    readonly setChatOpen: (update: (n: number) => number) => void;
    readonly setPaused: (on: boolean) => void;
    readonly setSheetOpen: (update: (o: boolean) => boolean) => void;
  };
}

/** The start menu's lines (Map, Tasks, Calendar, Me, Chat, Settings, extras) and their hotkeys. */
function useStartEntries(d: StartEntryDeps): readonly StartMenuEntry[] {
  const { ww, set } = d;
  const entries: readonly StartMenuEntry[] = [
    {
      id: "map",
      label: "Map",
      key: "M",
      code: codeOf("map"),
      run: () => {
        set.setMenu(undefined);
        set.setBigMap((m) => !m);
      },
    },
    {
      id: "tasks",
      label: ww.run ? `Tasks (${String(openTaskCount(ww.run.attempts.values()))})` : "Tasks",
      key: "T",
      enabled: ww.run !== undefined,
      run: () => {
        ww.setModal({ t: "tasks" });
      },
    },
    {
      id: "calendar",
      label: "Calendar",
      key: "C",
      mark: d.newMeeting ? "New meeting" : undefined,
      enabled: ww.run !== undefined,
      run: () => {
        ww.setModal({ t: "calendar" });
      },
    },
    {
      id: "people",
      label: "People",
      key: "P",
      enabled: ww.run !== undefined,
      run: () => {
        ww.setModal({ t: "people" });
      },
    },
    {
      id: "sheet",
      label: "Me",
      key: "H",
      code: codeOf("sheet"),
      run: () => {
        ww.setModal(undefined);
        set.setSheetOpen((s) => !s);
      },
    },
    {
      id: "chat",
      label: "Chat",
      key: "Enter",
      run: () => {
        set.setChatOpen((n) => n + 1);
      },
    },
    {
      id: "settings",
      label: "Settings",
      key: "G",
      code: codeOf("settings"),
      run: () => {
        set.setPaused(true);
      },
    },
    ...(d.extra ?? []),
  ];
  useEntryHotkeys(entries, d.blocked);
  return entries;
}

/** End-of-day state: the counters, the saves, the day whose scorecard is up (SCR-039). */
interface Recap {
  readonly stats: RunStats;
  readonly saves: RunSaves;
  readonly dayEnd: number | undefined;
  /** What the day on the scorecard added to the EP bank, once recorded. */
  readonly banking: EpBanking | undefined;
  readonly onDayEnd: (day: number) => void;
  readonly setDayEnd: (day: number | undefined) => void;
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

/** The lines of the chat window and AI Chat, kept here so a save can hold them (SCR-781). */
function useRunLogs(events: EventLog) {
  const chat = useRef<ChatController | undefined>(undefined);
  const [history, setHistory] = useState<AiLine[]>([]);
  const ai = useRef(history);
  ai.current = history;
  return {
    chat,
    history,
    setHistory,
    take: (): RunLogs => ({
      events: [...events.entries],
      chat: [...(chat.current?.log ?? [])],
      ai: ai.current,
    }),
    put: (logs: RunLogs): void => {
      events.restore(logs.events);
      chat.current?.restore(logs.chat);
      setHistory([...logs.ai]);
    },
  };
}

/** Counters, saves and the end-of-day scorecard of the run on screen (human feedback 26). */
function useRecap(
  ww: PlayWorkWeek,
  session: { current: GameSession | undefined },
  overlays: ReturnType<typeof useOverlayState>,
  events: EventLog,
  progress?: PlayProgress,
): Recap {
  const logs = useRunLogs(events);
  const stats = useMemo(() => new RunStats(), []);
  const saves = useRunSaves(
    ww.run,
    stats,
    () => session.current?.discovery.toJSON(),
    logs.take,
    () => session.current?.keptDoors(),
  );
  const [dayEnd, setDayEnd] = useState<number | undefined>(undefined);
  const [banking, setBanking] = useState<EpBanking | undefined>(undefined);
  const run = useRef(ww.run);
  run.current = ww.run;
  return {
    stats,
    saves,
    logs,
    dayEnd,
    banking,
    setDayEnd,
    now: () => events.now(),
    countAi: () => {
      countAiReply(run.current, stats);
    },
    onDayEnd: (day) => {
      setBanking(undefined);
      void finishDay(day, run.current, stats, saves.save, progress?.onDayEnd)?.then(setBanking);
      overlays.closeAll();
      setDayEnd(day);
    },
    resume: (save) => {
      const target = save ?? saves.start;
      applySave(target, ww.run, stats);
      logs.put(target.logs);
      session.current?.restoreWorld(target);
      session.current?.restartAt(target.day);
      setDayEnd(undefined);
      ww.setModal(undefined);
      ww.setComputer(false);
      overlays.closeAll();
      overlays.setIntroOpen(false);
      overlays.setBriefDay(target.day);
    },
    startNextDay: (ended) => {
      setDayEnd(undefined);
      overlays.setBriefDay(ended + 1);
      session.current?.nextDay();
    },
  };
}

/** The scorecard while a day has ended. */
function RecapCard(props: {
  readonly recap: Recap;
  readonly run: PlayWorkWeek["run"];
  readonly session: { current: GameSession | undefined };
  readonly onQuit: () => void;
}): JSX.Element | null {
  const { recap } = props;
  const day = recap.dayEnd;
  if (day === undefined) return null;
  if (props.run?.challenge)
    return (
      <ChallengeResults
        run={props.run}
        banking={recap.banking?.day === day ? recap.banking : undefined}
        onRestart={() => {
          recap.resume(undefined);
        }}
        onEndRun={props.onQuit}
      />
    );
  return (
    <Scorecard
      day={day}
      stats={recap.stats}
      run={props.run}
      banking={recap.banking?.day === day ? recap.banking : undefined}
      onNextDay={() => {
        recap.startNextDay(day);
      }}
      onRetry={() => {
        // The morning of this day: its save, or the start of the run for Monday.
        recap.resume(recap.saves.list.find((s) => s.day === day));
      }}
      onRestart={() => {
        recap.resume(undefined);
      }}
      onEndRun={props.onQuit}
    />
  );
}

/** The objectives popup of a new day, when that day has any. */
function Briefing(props: {
  readonly title: string;
  readonly day: number | undefined;
  readonly run: PlayWorkWeek["run"];
  readonly onClose: () => void;
}): JSX.Element | null {
  const report = props.day === undefined ? undefined : props.run?.dayReport(props.day);
  useEffect(() => {
    // A day without objectives has no popup to close.
    if (props.day !== undefined && !report) props.onClose();
  }, [props.day, report === undefined]);
  if (props.day === undefined || !report) return null;
  return (
    <ObjectivesPopup
      title={props.title}
      day={weekdayName(props.day)}
      report={report}
      onClose={props.onClose}
    />
  );
}

/** Enter-to-chat: bubbles, the chat log and NPC replies. */
function PlayChat(props: {
  readonly props: PlayScreenProps;
  readonly session: { current: GameSession | undefined };
  readonly ww: PlayWorkWeek;
  /** Counts each NPC LLM reply; no chat while its scorecard is up. */
  readonly recap: Recap;
  /** The Settings dialog, a map, the Log, the object menu or a floor choice is open. */
  readonly blocked: boolean;
  /** Counts up each time the start menu's Chat line is chosen. */
  readonly openSignal: number;
  readonly greetSink: { current: ((id: string, text: string) => void) | undefined };
  readonly thoughtSink: { current: ((text: string) => void) | undefined };
  /** The notification history for the Notifications and Updates tabs (also the source of time stamps). */
  readonly events: EventLog;
  readonly sound: SoundPlayer | undefined;
}): JSX.Element {
  const { ww, recap } = props;
  const { chat, scene } = props.props;
  const people = useMemo(() => chatPeople(scene), [scene]);
  return (
    <ChatLayer
      llm={chat}
      office={() => officeContext(props.props.world, props.events.now())}
      people={people}
      spot={() => props.session.current?.chatSpot()}
      cone={() => props.session.current?.viewCone()}
      onAim={(on) => {
        props.session.current?.setChatAim(on);
      }}
      speak={(who, text) => {
        props.session.current?.setSpeech(who, text);
      }}
      onAiMessage={recap.countAi}
      onInteraction={(id) => {
        logInteraction(props.props, recap, id);
      }}
      onAddress={(id) => {
        props.session.current?.pauseNpc(id);
      }}
      social={ww.run ? runSocial(ww.run) : undefined}
      openSignal={props.openSignal}
      greetSink={props.greetSink}
      logSink={recap.logs.chat}
      thoughtSink={props.thoughtSink}
      events={props.events}
      onSay={() => props.sound?.say()}
      busy={props.blocked || recap.dayEnd !== undefined || ww.modal !== undefined || ww.computer}
    />
  );
}

/** The NPCs chat can reach: who they are and where they stand. */
/** Who can answer a chat; floor, room and position stay live for walkers (SCR-110). */
function chatPeople(scene: SessionScene | undefined): ChatPerson[] {
  return (scene?.decor.npcs ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    title: c.title,
    personality: c.manner ?? c.personality.label,
    get floorId() {
      return c.floorId;
    },
    get roomId() {
      return c.roomId;
    },
    get position() {
      return c.position;
    },
  }));
}

/** The AI Chat port, counting each reply as an AI message (run and scorecard). */
function countedChat(chat: ChatPort | undefined, count: () => void): ChatPort | undefined {
  if (!chat) return chat;
  return {
    ...chat,
    send: async (messages, signal) => {
      const reply = await chat.send(messages, signal);
      count();
      return reply;
    },
  };
}

/** The Settings dialog for this screen. */
function SettingsFor(p: {
  readonly props: PlayScreenProps;
  readonly setPaused: (on: boolean) => void;
  readonly recap: Recap;
  readonly run: PlayWorkWeek["run"];
}): JSX.Element {
  return (
    <SettingsDialog
      name={p.props.title ?? p.props.spec.name}
      renderSettings={p.props.renderSettings}
      saves={p.recap.saves.list}
      onLoad={p.recap.resume}
      ep={p.run?.ep ?? 0}
      pp={p.run?.pp ?? 0}
      onClose={() => {
        p.setPaused(false);
      }}
      onQuit={p.props.onQuit}
      log={p.props.log}
    />
  );
}

/** The floor picker (stairs/elevator) and the performance overlay. */
function PickerAndStats(props: {
  readonly hud: HudState | undefined;
  readonly paused: boolean;
  readonly session: { current: GameSession | undefined };
}): JSX.Element {
  const { hud } = props;
  return (
    <>
      {hud?.choice && !props.paused ? (
        <FloorPicker
          choice={hud.choice}
          onPick={(floorId) => {
            props.session.current?.chooseFloor(floorId);
          }}
        />
      ) : null}
      {hud?.debug ? <DebugOverlay info={hud.debug} /> : null}
    </>
  );
}

/** Which overlays are open, for the play keys. */
interface OpenOverlays {
  readonly menu: boolean;
  readonly bigMap: boolean;
  /** The character sheet. */
  readonly sheet: boolean;
  /** The Settings dialog. */
  readonly paused: boolean;
  /** The end-of-day scorecard or a meeting dialog is up: Esc and Tab do nothing. */
  readonly dayEnd: boolean;
  /** The computer or a Work Week panel is open (it handles its own Esc). */
  readonly other: boolean;
}

/** Setters the play keys use. */
interface PlayKeySetters {
  readonly setMenu: (menu: ObjectMenu | undefined) => void;
  readonly setPaused: (update: (p: boolean) => boolean) => void;
  readonly setBigMap: (update: (m: boolean) => boolean) => void;
  readonly setSheetOpen: (open: boolean) => void;
  /** Opens the start menu, or closes it. */
  readonly toggleStart: () => void;
}

/**
 * Esc closes the active dialog: the full-floor map, the Settings dialog, the object
 * menu, or the floor picker; with none open it opens (or closes) the start menu (D-103). Tab toggles the full-floor map
 * (issue #23). M and L come from the start menu's entries.
 */
function usePlayKeys(
  session: { current: GameSession | undefined },
  open: OpenOverlays,
  set: PlayKeySetters,
): void {
  const current = useRef(open);
  current.current = open;
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (current.current.dayEnd) return;
      if (isKey(e, "cancel")) {
        if (isTyping(e)) return;
        if (current.current.bigMap) set.setBigMap(() => false);
        else if (current.current.sheet) set.setSheetOpen(false);
        else if (current.current.paused) set.setPaused(() => false);
        else if (current.current.menu) set.setMenu(undefined);
        else if (session.current?.sim.choice) session.current.chooseFloor(undefined);
        else if (!current.current.other) set.toggleStart();
      } else if (isKey(e, "mapAlt")) {
        e.preventDefault();
        if (e.repeat) return;
        set.setMenu(undefined);
        set.setBigMap((m) => !m);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  // A radio (the map's floor buttons) is not typing: Esc still closes the map.
  if (t instanceof HTMLInputElement) return t.type !== "radio";
  return t?.tagName === "TEXTAREA";
}

/** Applies saved display settings to the running session whenever they change. */
function useApplyGraphics(g: PlayGraphics, session: { current: GameSession | undefined }): void {
  useEffect(() => {
    session.current?.applyGraphics(g);
  }, [g.quality, g.lowWalls, g.cameraRotationSpeed, g.perfStats]);
}

const FIRST_LOADING: Loading = { fraction: 0.1, label: "Loading…" };

/** Loading progress: a fraction 0–1 and what is happening. */
export interface Loading {
  readonly fraction: number;
  readonly label: string;
}

/** Simple loading screen with a progress bar while a building is prepared (human feedback 10). */
export function LoadingScreen(props: {
  readonly name: string;
  readonly loading: Loading;
}): JSX.Element {
  const percent = Math.round(props.loading.fraction * 100);
  return (
    <div
      class="play__loading"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <p class="play__loading-name">{props.name}</p>
      <div class="play__loading-bar">
        <div class="play__loading-fill" style={{ width: `${String(percent)}%` }} />
      </div>
      <p class="play__loading-label">{props.loading.label}</p>
    </div>
  );
}

interface SessionSetters {
  /** A start popup is up, so the session begins paused. */
  readonly popupOpen: boolean;
  readonly setHud: (hud: HudState) => void;
  readonly setMenu: (menu: ObjectMenu | undefined) => void;
  readonly setComputer: (open: boolean) => void;
  readonly setLoading: (loading: Loading | undefined) => void;
  readonly openMap: () => void;
  readonly openSpot: (id: string) => void;
  readonly greet: (id: string) => void;
  readonly peerGreet: (id: string, text: string, near: boolean) => void;
  readonly sound: (sound: SessionSound) => void;
  readonly see: (ids: readonly string[]) => void;
  readonly pickup: (id: string) => void;
  readonly enterRoom: (floorId: string, roomId: string) => void;
  readonly recap: Pick<Recap, "stats" | "onDayEnd">;
  /** Locked doors and floors of the run (SCR-201). */
  readonly access: WorkWeekRun["access"] | undefined;
  readonly perks: WorkWeekRun | undefined;
  /** True once a collectible is out of the office. */
  readonly collected: (id: string) => boolean;
  readonly explored: (floorId: string) => ReturnType<WorkWeekRun["exploredOn"]>;
  /** There is no run: the whole building is known (SCR-1685). */
  readonly everythingKnown: boolean;
  /** The player moved or clicked themselves. */
  readonly manual: () => void;
  /** The color of the player's arrow and target (SCR-977). */
  readonly playerColor: () => string;
  /** The expression on the player's face (SCR-1470). */
  readonly playerMood: () => Mood;
}

/** The 3D canvas, the minimap canvas and the session they host. */
function useViewRefs(): {
  readonly canvas: { current: HTMLCanvasElement | null };
  readonly minimap: { current: HTMLCanvasElement | null };
  readonly session: { current: GameSession | undefined };
} {
  return {
    canvas: useRef<HTMLCanvasElement>(null),
    minimap: useRef<HTMLCanvasElement>(null),
    session: useRef<GameSession | undefined>(undefined),
  };
}

/** NPC greetings (SCR-170): the line comes from the run, the chat shows it. */
function useGreeting(
  run: WorkWeekRun | undefined,
  player: SoundPlayer | undefined,
): {
  /** What the chat fills: greetings and the run's thoughts (SCR-854) are drawn there. */
  readonly sinks: {
    readonly greetSink: {
      current: ((id: string, text: string, overheard?: boolean) => void) | undefined;
    };
    readonly thoughtSink: { current: ((text: string) => void) | undefined };
  };
  readonly handlers: {
    readonly greet: (id: string) => void;
    /** One NPC greets another: a bubble, and their voice when `near` (SCR-1211). */
    readonly peerGreet: (id: string, text: string, near: boolean) => void;
  };
} {
  const sink = useRef<((id: string, text: string, overheard?: boolean) => void) | undefined>(
    undefined,
  );
  const latest = useRef(run);
  latest.current = run;
  const voices = useRef(player);
  voices.current = player;
  const thoughts = useRef<((text: string) => void) | undefined>(undefined);
  useEffect(
    () =>
      run?.onThought((text) => {
        thoughts.current?.(text);
      }),
    [run],
  );
  return {
    sinks: { greetSink: sink, thoughtSink: thoughts },
    handlers: {
      greet: (id) => {
        const line = latest.current?.greetingLine(id);
        if (!line) return;
        sink.current?.(id, line.text);
        voices.current?.greet(id);
      },
      peerGreet: (id, text, near) => {
        if (near) voices.current?.overhear(id);
        sink.current?.(id, text, true);
      },
    },
  };
}

/** Talking to an NPC (logged on the run), using a pickup, entering a room. */
function spotHandlers(
  props: PlayScreenProps,
  recap: Recap,
  ww: PlayWorkWeek,
  sounds: ReturnType<typeof useSounds>,
): Pick<SessionSetters, "openSpot" | "see" | "pickup" | "enterRoom" | "sound"> {
  return {
    sound: sounds.hear,
    see: (ids) => {
      ww.run?.see(ids);
    },
    openSpot: (id) => {
      sounds.player?.greet(id);
      logInteraction(props, recap, id, ww.openSpot);
    },
    ...fetchHandlers(ww, props.onNotice, sounds),
  };
}

/** A task item taken in hand is heard and told, however it was picked up (SCR-1121). */
function usePickupNews(
  run: WorkWeekRun | undefined,
  player: SoundPlayer | undefined,
  notify: (text: string) => void,
): void {
  const tell = useRef(notify);
  tell.current = notify;
  useEffect(() => {
    return run?.onPickedUp((got) => {
      player?.ui("pickup");
      const what = got.map((a) => run.itemLabel(a) ?? "item").join(", ");
      tell.current(`You picked up: ${what}.`);
    });
  }, [run, player]);
}

/** Picks up the collectible at this spot, if one lies there, with its sound (SCR-1120). */
function collect(ww: PlayWorkWeek, player: SoundPlayer | undefined, id: string): boolean {
  const find = ww.run?.takeCollectible(id);
  if (!find) return false;
  player?.ui(find.first ? "collect-new" : "collect-again");
  ww.setModal({ t: "collectible", id, first: find.first });
  return true;
}

/**
 * Fetch task hooks (SCR-190): using a pickup tells the player what they picked up (or that there
 * is nothing for them); entering a room turns in items addressed to it.
 */
function fetchHandlers(
  ww: PlayWorkWeek,
  notify: (text: string) => void,
  sounds: ReturnType<typeof useSounds>,
): Pick<SessionSetters, "pickup" | "enterRoom"> {
  const { run } = ww;
  return {
    pickup: (id) => {
      if (collect(ww, sounds.player, id)) return;
      // A picture with a popup is looked at, not picked up (SCR-550).
      if (run?.viewPicture(id)) {
        ww.setModal({ t: "picture", id });
        return;
      }
      // A Challenge's trophy ends the run, once its path is done (SCR-1670).
      if (run?.trophyPath(id)) {
        if (run.trophyReady(id)) ww.setModal({ t: "trophy", id });
        else notify("Finish this path first.");
        return;
      }
      const used = run?.useObject(id);
      // A task played at this object opens here (SCR-570).
      if (used?.task) ww.setModal({ t: "task", id: used.task.id, atPlace: true });
      else if (run?.objectTask(id)) ww.setModal({ t: "object", id });
      else if (!used?.got.length) notify("There is nothing here for your tasks.");
    },
    enterRoom: (floorId, roomId) => {
      run?.enterRoom(floorId, roomId);
    },
  };
}

/** Creates the session once the canvases exist and keeps the canvas size in sync. */
function useGameSession(
  props: PlayScreenProps,
  canvas: { current: HTMLCanvasElement | null },
  minimap: { current: HTMLCanvasElement | null },
  session: { current: GameSession | undefined },
  set: SessionSetters,
): void {
  // Read when the session is made, which is after the loading screen (SCR-980).
  const held = useRef(set.popupOpen);
  held.current = set.popupOpen;
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const report = (fraction: number, label: string): void => {
      if (!cancelled) set.setLoading({ fraction, label });
    };
    const options = { seed: props.seed, start: props.start, scene: props.scene };
    void prepareSession(props.spec, options, report).then((prepared) => {
      if (cancelled || !canvas.current || !minimap.current) return;
      const s = new GameSession(
        props.spec,
        {
          canvas: canvas.current,
          minimap: minimap.current,
          quality: props.graphics.quality,
          lowWalls: props.graphics.lowWalls,
          cameraRotationSpeed: props.graphics.cameraRotationSpeed,
          perfStats: props.graphics.perfStats,
          seed: props.seed,
          start: props.start,
          scene: props.scene,
          ...runHooks(set),
          onSpot: set.openSpot,
          onManual: set.manual,
          ...greetingHooks(set),
          onSound: set.sound,
          onSee: set.see,
          onPickup: set.pickup,
          onEnterRoom: set.enterRoom,
          stats: set.recap.stats,
          onDayEnd: set.recap.onDayEnd,
          dayLengthMinutes: workdayMinutes(props),
          speed: props.speed,
          onHud: set.setHud,
          onNotice: props.onNotice,
          onFloorDiscovered: (name) => {
            props.onNotify?.("info", `New floor map discovered: ${name}.`);
          },
          onObjectMenu: set.setMenu,
          onComputer: () => {
            set.setComputer(true);
          },
          onOpenMap: set.openMap,
        },
        prepared,
      );
      session.current = s;
      const view = canvas.current;
      const observer = new ResizeObserver(() => {
        s.resize(view.clientWidth, view.clientHeight);
      });
      observer.observe(view);
      s.resize(view.clientWidth, view.clientHeight);
      // A start popup holds the clock from the first frame, so it reads 9:00:00 (SCR-980).
      s.setPaused(held.current);
      s.start();
      // The loading screen stays until the first frame is drawn: the start popup waits for it.
      const stopWaiting = afterFirstFrame(() => {
        set.setLoading(undefined);
      });
      cleanup = () => {
        stopWaiting();
        observer.disconnect();
        s.dispose();
        session.current = undefined;
      };
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [props.spec]);
}

/** What the session reads from the run. */
function runHooks(set: SessionSetters) {
  const { access, perks, collected, explored, playerColor, playerMood, everythingKnown } = set;
  return { access, perks, collected, explored, playerColor, playerMood, everythingKnown };
}

/** The hellos the session reports: to the player, and between NPCs. */
function greetingHooks(set: SessionSetters) {
  return { onGreet: set.greet, onPeerGreet: set.peerGreet };
}

/**
 * Display settings and the game speed reach a running session at once (SCR-1110); returns the
 * interface scale.
 */
function useApplySettings(
  props: PlayScreenProps,
  session: { current: GameSession | undefined },
): Record<string, number> {
  useApplyGraphics(props.graphics, session);
  useEffect(() => {
    session.current?.setSpeed(props.speed ?? 1);
  }, [props.speed]);
  const style = useUiScaleStyle(props.graphics.ui);
  useNoticePlacement(Object.values(style).join());
  return style;
}

/** The corner block: the view buttons at the very top, then the minimap with its labels. */
function Corner(props: {
  readonly hud: HudState | undefined;
  readonly minimap: { current: HTMLCanvasElement | null };
  readonly session: { current: GameSession | undefined };
}): JSX.Element {
  const [showMap, setShowMap] = useState(true);
  const [firstPerson, setFirstPerson] = useState(false);
  const [locked, setLocked] = useState(false);
  const ready = props.hud !== undefined;
  const onReset = (): void => {
    props.session.current?.resetCamera();
  };
  const onFirstPerson = (): void => {
    const on = !firstPerson;
    props.session.current?.setFirstPerson(on);
    setFirstPerson(on);
  };
  const onLock = (on: boolean): void => {
    setLocked(on);
    props.session.current?.setCameraLock(on);
  };
  return (
    <div class="play__corner">
      {firstPerson && ready && TOUCH_SCREEN ? <Joystick session={props.session} /> : null}
      <div class="play__icons">
        <IconButton
          label={firstPerson ? "Third-person view" : "First-person view"}
          pressed={firstPerson}
          disabled={!ready}
          onClick={onFirstPerson}
          path="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"
        />
        <IconButton
          label="Reset camera"
          disabled={!ready}
          onClick={onReset}
          path="M4 12a8 8 0 1 1 3 6.2M4 19v-5h5"
        />
        <IconButton
          label={locked ? "Unlock camera" : "Lock camera behind the player"}
          pressed={locked}
          disabled={!ready || firstPerson}
          onClick={() => {
            onLock(!locked);
          }}
          path={
            locked
              ? "M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"
              : "M7 11V8a5 5 0 0 1 9.5-2M5 11h14v9H5z"
          }
        />
        <IconButton
          label={showMap ? "Hide minimap" : "Show minimap"}
          pressed={!showMap}
          onClick={() => {
            setShowMap((m) => !m);
          }}
          path={showMap ? "M3 5h18v14H3zM8 5v14M16 5v14" : "M3 5h18v14H3zM4 4l16 16"}
        />
      </div>
      <Minimap
        canvas={props.minimap}
        shown={showMap}
        floor={props.hud?.floorName}
        room={props.hud?.roomLabel}
      />
    </div>
  );
}

/** The minimap, its floor named at the top inside the frame and the room at the bottom. */
function Minimap(props: {
  readonly canvas: { current: HTMLCanvasElement | null };
  readonly shown: boolean;
  readonly floor: string | undefined;
  readonly room: string | undefined;
}): JSX.Element {
  return (
    <div class="play__minimap-frame">
      <canvas
        ref={props.canvas}
        class="play__minimap"
        width={MINIMAP_PX}
        height={MINIMAP_PX}
        hidden={!props.shown}
        aria-label="Minimap. Click to open the floor map."
      />
      {props.floor !== undefined ? (
        <span class="play__floor" aria-live="polite">
          {props.floor}
        </span>
      ) : null}
      {props.room ? (
        <span class="play__room" aria-live="polite">
          {props.room}
        </span>
      ) : null}
    </div>
  );
}

/** Hides and shows the task tracker, as the minimap's button does the minimap (SCR-1030). */
function TrackerToggle(props: {
  readonly shown: boolean;
  readonly setShown: (on: boolean) => void;
}): JSX.Element {
  return (
    <IconButton
      label={props.shown ? "Hide task tracker" : "Show task tracker"}
      pressed={!props.shown}
      onClick={() => {
        props.setShown(!props.shown);
      }}
      path={props.shown ? "M4 6l2 2 3-3M12 7h8M4 16l2 2 3-3M12 17h8" : "M12 7h8M12 17h8M4 4l16 16"}
    />
  );
}

/** A small square button with a line icon (no hotkey); `pressed` shows it as switched on. */
function IconButton(props: {
  readonly label: string;
  readonly path: string;
  readonly onClick: () => void;
  readonly pressed?: boolean;
  readonly disabled?: boolean;
}): JSX.Element {
  return (
    <button
      type="button"
      class="play__icon-button"
      title={props.label}
      aria-label={props.label}
      aria-pressed={props.pressed}
      disabled={props.disabled}
      onClick={props.onClick}
    >
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path
          d={props.path}
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  );
}

/** The full-floor map and the object info menu, while not paused. */
function Popups(props: {
  readonly spec: BuildingSpec;
  readonly session: GameSession | undefined;
  readonly bigMap: boolean;
  readonly menu: ObjectMenu | undefined;
  readonly setBigMap: (open: boolean) => void;
  readonly setMenu: (menu: ObjectMenu | undefined) => void;
}): JSX.Element | null {
  const { session, menu } = props;
  if (!session) return null;
  if (props.bigMap) {
    return (
      <FloorMap
        spec={props.spec}
        session={session}
        onClose={() => {
          props.setBigMap(false);
        }}
      />
    );
  }
  if (!menu) return null;
  return (
    <ObjectMenuPopup
      menu={menu}
      onAction={(action) => {
        session.runObjectAction(menu.info, action);
      }}
      onClose={() => {
        props.setMenu(undefined);
      }}
    />
  );
}

function Hud(props: {
  readonly hud: HudState | undefined;
  /** Auto play does the clicking, so the bar saying what to click goes (SCR-1221). */
  readonly autoPlaying: boolean;
  readonly session: { current: GameSession | undefined };
}): JSX.Element | null {
  const { hud } = props;
  if (!hud) return null;
  return (
    <>
      {hud.hint && !props.autoPlaying ? (
        <div aria-live="polite">
          <button
            type="button"
            class="play__hint"
            // Keeps the keyboard with the game after a press.
            onMouseDown={(e) => {
              e.preventDefault();
            }}
            onClick={() => {
              props.session.current?.useNearby();
            }}
          >
            {hud.hint}
          </button>
        </div>
      ) : null}
    </>
  );
}

/** Info menu of a clicked object (SCR-020): what it is, where, its state, then actions. */
function ObjectMenuPopup(props: {
  readonly menu: ObjectMenu;
  readonly onAction: (action: ObjectAction["id"]) => void;
  readonly onClose: () => void;
}): JSX.Element {
  const { info, x, y } = props.menu;
  // Keep the 240 px wide menu inside the window, between the HUD and the clock (SCR-960).
  const left = Math.max(8, Math.min(x + 12, window.innerWidth - 248));
  const top = y + 12;
  return (
    <div
      class="play__menu"
      role="dialog"
      aria-label={info.title}
      style={{
        // Divided by the zoom a phone puts on the menu, so it opens where the click was.
        left: `calc(${String(left)}px / var(--menu-zoom, 1))`,
        top: `calc(clamp(var(--popup-top, 8px), ${String(top)}px, 100dvh - var(--popup-bottom, 8px) - 220px) / var(--menu-zoom, 1))`,
      }}
    >
      <div class="dialog-head">
        <h2 class="play__menu-title">{info.title}</h2>
        <CloseButton onClose={props.onClose} />
      </div>
      <ul class="play__menu-lines">
        {info.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div class="play__menu-actions">
        {info.actions.map((a, i) => (
          <Button
            key={a.id}
            variant={i === 0 ? "primary" : "secondary"}
            autoFocus={i === 0}
            onClick={() => {
              props.onAction(a.id);
            }}
          >
            {a.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function FloorPicker({
  choice,
  onPick,
}: {
  readonly choice: FloorChoice;
  readonly onPick: (floorId: string | undefined) => void;
}): JSX.Element {
  const title = choice.kind === "elevator" ? "Which floor?" : `${choice.name}: up or down?`;
  return (
    <div class="play__dialog" role="dialog" aria-modal="true" aria-label={title}>
      <div class="dialog-head">
        <h2>{title}</h2>
        <CloseButton
          label="Stay here"
          onClose={() => {
            onPick(undefined);
          }}
        />
      </div>
      <div class="play__floors">
        {[...choice.options]
          .sort((a, b) => b.level - a.level)
          .map((o) => (
            <Button
              key={o.floorId}
              variant="primary"
              disabled={o.floorId === choice.currentFloorId || o.locked !== undefined}
              onClick={() => {
                onPick(o.floorId);
              }}
            >
              {o.direction === "up" ? "↑ " : o.direction === "down" ? "↓ " : ""}
              {o.name}
              {o.locked !== undefined ? " (locked)" : ""}
            </Button>
          ))}
      </div>
      {choice.options.map((o) =>
        o.locked !== undefined ? (
          <p key={o.floorId} class="play__floor-locked">
            {o.locked}
          </p>
        ) : null,
      )}
    </div>
  );
}

/** True on phones and tablets: the first-person view shows a joystick (SCR-049). */
const TOUCH_SCREEN =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(any-pointer: coarse)").matches;

/** Joystick radius in CSS pixels (the knob travels this far from the center). */
const JOYSTICK_RADIUS_PX = 48;

/**
 * Translucent joystick bottom left for moving in first person on touch screens (SCR-049): up
 * and down walk forward and back, sideways turns (as W/S and A/D do).
 */
function Joystick(props: { readonly session: { current: GameSession | undefined } }): JSX.Element {
  const [knob, setKnob] = useState<readonly [number, number]>([0, 0]);
  const center = useRef<readonly [number, number] | undefined>(undefined);
  const send = (x: number, y: number): void => {
    setKnob([x, y]);
    const r = JOYSTICK_RADIUS_PX;
    const dead = 0.15;
    const axis = (v: number): number => (Math.abs(v / r) < dead ? 0 : v / r);
    props.session.current?.setJoystick(axis(x), -axis(y));
  };
  const move = (e: PointerEvent): void => {
    const c = center.current;
    if (!c) return;
    // The UI scale zooms the joystick: screen pixels are not its own.
    const el = e.currentTarget as HTMLElement;
    const k = el.clientWidth / Math.max(el.getBoundingClientRect().width, 1);
    let dx = (e.clientX - c[0]) * k;
    let dy = (e.clientY - c[1]) * k;
    const len = Math.hypot(dx, dy);
    if (len > JOYSTICK_RADIUS_PX) {
      dx = (dx / len) * JOYSTICK_RADIUS_PX;
      dy = (dy / len) * JOYSTICK_RADIUS_PX;
    }
    send(dx, dy);
  };
  const end = (): void => {
    center.current = undefined;
    send(0, 0);
  };
  useEffect(
    () => () => {
      props.session.current?.setJoystick(0, 0);
    },
    [],
  );
  return (
    <div
      class="play__joystick"
      role="application"
      aria-label="Move joystick"
      onPointerDown={(e) => {
        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
        center.current = [r.left + r.width / 2, r.top + r.height / 2];
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <div
        class="play__joystick-knob"
        style={{ transform: `translate(${knob[0]}px, ${knob[1]}px)` }}
      />
    </div>
  );
}

/** Every control, shown on the Settings dialog's Controls tab (human feedback). */
export const CONTROLS: readonly (readonly [string, string])[] = [
  ["WASD or arrows", "Move"],
  ["Q / E", "Sidestep (first person)"],
  ["Click or tap", "Walk or use"],
  ["Right-drag or touch drag", "Turn view"],
  ["Wheel or pinch", "Zoom"],
  ["Joystick", "Move (first person)"],
  ["M or Tab", "Map"],
  ["T", "Tasks"],
  ["C", "Calendar"],
  ["P", "People"],
  ["H", "Me"],
  ["G", "Settings"],
  ["Enter", "Chat"],
  ["Esc", "Menu"],
];

/**
 * The Settings dialog: Saves, Controls, the settings tabs and Log (the start menu's Settings line,
 * or key G). Its top stays put while the tabs change its height.
 */
function SettingsDialog(props: {
  readonly name: string;
  readonly renderSettings: PlayScreenProps["renderSettings"];
  readonly saves: readonly RunSave[];
  /** The run's EP and PP, for the quit confirmation. */
  readonly ep: number;
  readonly pp: number;
  readonly onLoad: (save: RunSave | undefined) => void;
  readonly onClose: () => void;
  readonly onQuit: () => void;
  readonly log: LogPort | undefined;
}): JSX.Element {
  const [tab, setTab] = useState("saves");
  const extra: readonly TabSpec[] = [
    {
      id: "saves",
      label: "Saves",
      content: <SavesList saves={props.saves} onResume={props.onLoad} />,
    },
    {
      id: "controls",
      label: "Controls",
      content: (
        <dl class="play__controls">
          {CONTROLS.map(([keys, what]) => (
            <div key={keys}>
              <dt>{keys}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    ...(props.log ? [{ id: "log", label: "Log", content: <LogPanel log={props.log} /> }] : []),
  ];
  return (
    <div class="play__scrim play__scrim--top">
      <div
        class="play__dialog play__dialog--pause"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
      >
        <div class="dialog-head">
          <div>
            <h2>Settings</h2>
            <p class="dialog-head__sub">{props.name}</p>
          </div>
          <CloseButton onClose={props.onClose} autoFocus />
        </div>
        <div class="play__pause-body">
          {props.renderSettings ? (
            props.renderSettings(extra)
          ) : (
            <Tabs label="Settings" tabs={extra} selected={tab} onSelect={setTab} />
          )}
        </div>
        <div class="play__pause-actions">
          <QuitButton ep={props.ep} pp={props.pp} onQuit={props.onQuit} />
        </div>
      </div>
    </div>
  );
}

function DebugOverlay({ info }: { readonly info: DebugInfo }): JSX.Element {
  return (
    <pre class="play__debug" aria-label="Performance overlay">
      {[
        `fps    ${info.fps.toFixed(0)}`,
        `frame  ${info.frameMs.toFixed(1)} ms`,
        `tick   ${info.tickMs.toFixed(2)} ms`,
        `floor  ${info.floorLoadMs === undefined ? "–" : `${info.floorLoadMs.toFixed(0)} ms load`}`,
        `draws  ${String(info.drawCalls)}`,
        `tris   ${String(info.triangles)}`,
        `cell   ${info.cellFlags}`,
      ].join("\n")}
    </pre>
  );
}

/** A workday so long, in real minutes, that its clock does not move: a Challenge's. */
const NO_CLOCK_MINUTES = 1e7;

/** Real minutes of the workday: a Challenge has no time of day to run out of (SCR-1630). */
function workdayMinutes(props: PlayScreenProps): number | undefined {
  return props.world?.scenario?.challenge ? NO_CLOCK_MINUTES : props.dayLengthMinutes;
}

/** The 9to5 clock at the bottom: day, ticking digital time and the workday's progress (#29). */
function DayClock({ clock }: { readonly clock: NonNullable<HudState["clock"]> }): JSX.Element {
  const pct = Math.floor(clock.progress * 100);
  return (
    <div class="play__clock" role="timer" aria-label={`${clock.dayName} ${clock.labelSeconds}`}>
      <span class="play__clock-time">
        {clock.dayName} {clock.labelSeconds}
      </span>
      <span class="play__clock-bar" aria-hidden="true">
        <span class="play__clock-fill" style={{ width: `${pct}%` }} />
      </span>
      <span class="play__clock-pct">{pct}%</span>
    </div>
  );
}

/** Work Week state of the Play screen: the run, its open panel and the computer. */
interface PlayWorkWeek {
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

/** The run, the open Work Week panel, and the computer; the clock holds while either is open. */
function usePlayWorkWeek(
  props: PlayScreenProps,
  session: { current: GameSession | undefined },
  o: ReturnType<typeof useOverlayState>,
  ready: boolean,
): PlayWorkWeek {
  const held = props.held === true;
  const run = useWorkWeekRun(props.world, props.seed);
  useCollectibleRecord(run, props.progress);
  const [modal, setModal] = useState<WorkWeekModal | undefined>(undefined);
  const [computer, setComputer] = usePausingComputer(
    session,
    held || o.paused || o.sheetOpen || o.popupOpen || modal !== undefined,
    ready,
  );
  const openSpot = (id: string): void => {
    setModal({ t: "npc", id });
  };
  const images = props.world?.images;
  const objectModel = props.scene?.objectModel;
  return { run, modal, setModal, computer, setComputer, images, objectModel, openSpot };
}

/** What the Work Week layer needs of the open panel. */
function layerModal(
  ww: PlayWorkWeek,
): Pick<PlayWorkWeek, "modal" | "setModal" | "images" | "objectModel"> {
  const { modal, setModal, images, objectModel } = ww;
  return { modal, setModal, images, objectModel };
}

/** The world's people and floor names, for the People directory. */
function peopleSource(props: PlayScreenProps): PeopleSource {
  return {
    people: props.scene?.decor.npcs ?? [],
    floorName: (id) => props.spec.floors.find((f) => f.id === id)?.name ?? id,
  };
}

/** The 9to5 clock, the computer station's screen (issues #29, #40) and the Work Week layer. */
/**
 * The start computer's apps: its own (Inbox and Help!), then the Menu's windows (SCR-1000), then
 * "Leave Work", which ends the day and closes the computer (SCR-571).
 */
function computerApps(props: {
  readonly ww: PlayWorkWeek;
  readonly session: { current: GameSession | undefined };
  readonly spec: BuildingSpec;
  readonly world: World | undefined;
  readonly recap: Recap;
  readonly directory: PeopleSource;
  readonly notify: WorkWeekNotify | undefined;
}): ComputerApp[] {
  const { run, setComputer, setModal } = props.ww;
  const play = (id: string): void => {
    setComputer(false);
    setModal({ t: "task", id });
  };
  const leaveWork = (): void => {
    if (!run?.leaveForToday()) return;
    setComputer(false);
    props.session.current?.advanceClockTo(minutesOf("17:00"));
  };
  const leave = (): void => {
    setComputer(false);
  };
  return [
    ...workWeekApps(run, leaveWork, play),
    helpApp(),
    ...menuApps({
      run,
      spec: props.spec,
      session: props.session.current,
      directory: props.directory,
      player: playerCard(props.world),
      images: props.ww.images,
      stats: props.recap.stats,
      placeOf: (floorId, roomId) => placeName(props.world, floorId, roomId),
      onTeleport: (id) => {
        if (!run) return undefined;
        return teleport(run, props.session.current, id, props.notify, leave);
      },
      onWalk: leave,
    }),
  ];
}

/** The calendar's teleport: says why not, else moves the player, closes and tells (SCR-140). */
function teleport(
  run: WorkWeekRun,
  session: GameSession | undefined,
  id: string,
  notify: WorkWeekNotify | undefined,
  close: () => void,
): string | undefined {
  const msg = teleportToMeeting(run, session, id);
  if (msg !== undefined) return msg;
  close();
  const m = run.meeting(id);
  if (m) notify?.("info", `Teleported to the door of ${m.title}.`);
  return undefined;
}

function DayAndComputer(props: {
  readonly hud: HudState | undefined;
  readonly computer: boolean;
  readonly chat: ChatPort | undefined;
  readonly ww: PlayWorkWeek;
  readonly paused: boolean;
  /** A start-of-run or start-of-day popup is up. */
  readonly popupOpen: boolean;
  readonly session: { current: GameSession | undefined };
  /** While a scorecard is up the task-list key does nothing. */
  readonly recap: Recap;
  readonly ai: () => AiContext; // The assistant's game state, read at each send.
  /** The Play screen's own props: the plan, the world and where notices go. */
  readonly screen: PlayScreenProps;
  /** For the computer's clicks. */
  readonly sound: SoundPlayer | undefined;
  /** What a hint points at. */
  readonly hintMark: string | undefined;
}): JSX.Element {
  const { run, setModal } = props.ww;
  const directory: PeopleSource = {
    ...peopleSource(props.screen),
    walkTo: (id) => {
      props.ww.setComputer(false);
      props.ww.setModal(undefined);
      props.session.current?.walkToNpc(id);
    },
  };
  const notify = props.screen.onNotify;
  // "Details" on a notification is used later: read the latest screen then.
  const latest = useRef(props);
  latest.current = props;
  return (
    <>
      {props.hud?.clock && !run?.challenge ? <DayClock clock={props.hud.clock} /> : null}
      {run ? (
        <WorkWeekLayer
          run={run}
          directory={directory}
          hud={props.hud}
          {...layerModal(props.ww)}
          paused={props.paused}
          {...held(props)}
          notify={(kind, text, action) => {
            notify?.(kind, text, action);
          }}
          onShowMeeting={(meetingId) => {
            // A meeting or the day's scorecard cannot be left for the calendar.
            const now = latest.current;
            if (isMeetingModal(now.ww.modal) || now.recap.dayEnd !== undefined) return;
            now.ww.setComputer(false);
            // A notice must not take the window of a question or game under way.
            if (!closeLocked()) now.ww.setModal({ t: "calendar", meetingId });
          }}
          hintMark={props.hintMark}
          setBadges={(badges, marks) => {
            props.session.current?.setMarks(badges, marks);
            props.session.current?.syncCollected();
          }}
          spot={() => props.session.current?.chatSpot()}
          dayOver={props.recap.dayEnd !== undefined}
          onBelowMinimum={() => {
            props.ww.setComputer(false);
            setModal(undefined);
            props.session.current?.endDayNow();
          }}
          onDeclineMeeting={(id) => {
            stepOut(run.meeting(id), props.session.current);
            setModal(undefined);
          }}
          onLeaveMeeting={(id) => {
            const m = run.leaveMeeting(id);
            stepOut(m, props.session.current);
            if (m) props.session.current?.advanceClockTo(minutesOf(m.end));
            setModal(undefined);
          }}
          onTeleport={(id) =>
            teleport(run, props.session.current, id, notify, () => {
              setModal(undefined);
            })
          }
        />
      ) : null}
      {props.computer ? <StartComputer {...props} directory={directory} notify={notify} /> : null}
    </>
  );
}

/** The start computer's screen with its apps. */
function StartComputer(
  props: Parameters<typeof DayAndComputer>[0] & {
    readonly directory: PeopleSource;
    readonly notify: WorkWeekNotify | undefined;
  },
): JSX.Element {
  return (
    <ComputerScreen
      chat={props.chat}
      apps={computerApps({ ...props, spec: props.screen.spec, world: props.screen.world })}
      logo={desktopLogo(props.screen.world)}
      onOpenApp={() => props.sound?.ui("app-open")}
      history={props.recap.logs.history}
      onHistory={props.recap.logs.setHistory}
      context={props.ai}
      onClose={() => {
        props.ww.setComputer(false);
      }}
    />
  );
}

/** What holds the Work Week layer back: busy keys, or a start popup that holds the day. */
function held(p: Parameters<typeof keysBusy>[0]): { keysBusy: boolean; holdDay: boolean } {
  return { keysBusy: keysBusy(p), holdDay: p.popupOpen };
}

/** The computer, a start popup, the scorecard or a floor choice has the keys. */
function keysBusy(p: {
  readonly computer: boolean;
  readonly popupOpen: boolean;
  readonly recap: Recap;
  readonly hud: HudState | undefined;
}): boolean {
  return p.computer || p.popupOpen || p.recap.dayEnd !== undefined || p.hud?.choice !== undefined;
}

/** A dialog, a map, the object menu or a floor choice is up: the chat takes no input. */
function chatBlocked(o: ReturnType<typeof useOverlayState>, hud: HudState | undefined): boolean {
  return o.paused || o.popupOpen || o.bigMap || o.menu !== undefined || hud?.choice !== undefined;
}

/** Puts the player just outside the meeting room's door. */
function stepOut(m: Meeting | undefined, session: GameSession | undefined): void {
  const spot = m ? session?.entranceSpot(m) : undefined;
  if (spot) session?.teleportTo(spot);
}

/** Computer screen state; the simulation holds while it or the pause menu is open (#40). */
function usePausingComputer(
  session: { current: GameSession | undefined },
  paused: boolean,
  /** The session exists; it is made after loading, so a popup already up must pause it then. */
  ready: boolean,
): [boolean, (open: boolean) => void] {
  const [computer, setComputer] = useState(false);
  useEffect(() => {
    session.current?.setPaused(paused || computer);
  }, [paused, computer, ready]);
  return [computer, setComputer];
}

/** The picture the world's picture layout names for the computer's desktop (SCR-1001). */
function desktopLogo(world: World | undefined): string | undefined {
  const id = world?.files.pictures?.desktopImageId;
  return id === undefined ? undefined : world?.images.get(id);
}

/** Who the player is in the scenario being played. */
function playerCard(world: World | undefined): PlayerCard {
  const p = world?.scenario?.player;
  return p ? { name: p.name, title: p.title, person: p.person } : ANONYMOUS_PLAYER;
}

/** Logs a conversation with NPC `id` (a dialog opened or a chat answered) for the run. */
function logInteraction(
  props: PlayScreenProps,
  recap: Recap,
  id: string,
  open?: (id: string) => void,
): void {
  if (open) {
    recap.stats.talkedTo(id);
    open(id);
  }
  const c = props.scene?.decor.npcs.find((x) => x.id === id);
  if (!c) return;
  recordInteraction(recap.stats, props.world, c, recap.now());
}

/** The character block at the top left and the tracker under it, once the session is up. */
function PlayerHud(props: {
  readonly hud: HudState | undefined;
  readonly world: World | undefined;
  readonly ww: PlayWorkWeek;
  readonly o: ReturnType<typeof useOverlayState>;
}): JSX.Element | null {
  const { run, setModal } = props.ww;
  if (!props.hud) return null;
  return (
    <>
      <CharacterHud
        player={playerCard(props.world)}
        run={run}
        onOpenSheet={() => {
          props.o.setSheetOpen(true);
        }}
        below={run ? <TrackerToggle {...props.o.tracker} /> : null}
        onComputer={() => {
          props.ww.setComputer(true);
        }}
      />
      {run && props.o.tracker.shown ? (
        <Tracker
          run={run}
          onOpen={() => {
            setModal({ t: "tasks" });
          }}
        />
      ) : null}
    </>
  );
}

/** The Help! app on the computer's desktop (item 7). */
function helpApp(): ComputerApp {
  return { id: "help", label: "Help!", icon: "?", render: () => <HelpApp /> };
}
