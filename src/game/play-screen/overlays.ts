import { type GameSession } from "../session";
import { type HudState } from "../session/types";
import { type SoundPlayer } from "../sound/player";
import type { HelpTopic } from "../help-watch";
import { type StartMenuEntry, useEntryHotkeys } from "../StartMenu";
import { useMenuSounds } from "../sound/hooks";
import { isMeetingModal } from "../layer/modal";
import { useNewMeetings } from "../new-meetings";
import { startPopupReady } from "../start-popup";
import { useEffect, useRef, useState } from "preact/hooks";
import { codeOf, isKey } from "../keybindings";
import { meetingStarting, needsTasksWindow } from "../tracker-model";
import { type PlayScreenProps, type PlayWorkWeek, type Recap } from "./types";

/** The Menu window on screen, if any: Map, Tasks, Calendar, Directory, Me or Settings. */
function menuDialog(o: ReturnType<typeof useOverlayState>, ww: PlayWorkWeek): string | undefined {
  if (o.paused) return "settings";
  if (o.sheetOpen) return "me";
  if (o.bigMap) return "map";
  const t = ww.modal?.t;
  return t === "tasks" || t === "calendar" || t === "people" ? t : undefined;
}

/** Esc/Tab keys and the start menu's entries with their hotkeys. */
export function usePlayInput(
  props: PlayScreenProps,
  session: { current: GameSession | undefined },
  o: ReturnType<typeof useOverlayState>,
  recap: Recap,
  ww: PlayWorkWeek,
  hud: HudState | undefined,
  sound: SoundPlayer | undefined,
): readonly StartMenuEntry[] {
  useMenuSounds(sound, menuDialog(o, ww));
  const { paused, setPaused, setChatOpen } = o;
  const { bigMap, setBigMap } = o;
  usePlayKeys(
    session,
    {
      bigMap,
      // A meeting dialog cannot be closed either.
      dayEnd: recap.dayEnd !== undefined || isMeetingModal(ww.modal),
      sheet: o.sheetOpen,
      paused,
      other: o.exitOpen || ww.computer || ww.modal !== undefined,
    },
    {
      setPaused,
      setBigMap,
      setSheetOpen: o.setSheetOpen,
      toggleStart: () => {
        o.setStartOpen((s) => !s);
      },
    },
  );
  useInteractKey(session, o, recap, ww, hud);
  const newMeeting = useNewMeetings(ww.run, ww.modal?.t === "calendar");
  return useStartEntries({
    ww,
    newMeeting,
    extra: props.menuEntries,
    set: {
      setBigMap,
      setChatOpen,
      setPaused,
      setSheetOpen: o.setSheetOpen,
      setExitOpen: o.setExitOpen,
    },
    blocked:
      paused ||
      o.exitOpen ||
      o.popupOpen ||
      recap.dayEnd !== undefined ||
      hud?.choice !== undefined ||
      ww.computer ||
      isMeetingModal(ww.modal),
  });
}

/** A window is up over the game (the Menu's own list is not one). */
export function windowOpen(
  o: ReturnType<typeof useOverlayState>,
  recap: Recap,
  ww: PlayWorkWeek,
  hud: HudState | undefined,
): boolean {
  return [
    o.paused,
    o.exitOpen,
    o.popupOpen,
    o.sheetOpen,
    o.bigMap,
    ww.computer,
    ww.modal !== undefined,
    recap.dayEnd !== undefined,
    hud?.choice !== undefined,
  ].includes(true);
}

/**
 * F uses what is in reach, with no window up (SCR-1959). A hotkey like the Menu's lines, but it is
 * none of them.
 */
function useInteractKey(
  session: { current: GameSession | undefined },
  o: ReturnType<typeof useOverlayState>,
  recap: Recap,
  ww: PlayWorkWeek,
  hud: HudState | undefined,
): void {
  const entry = {
    id: "interact",
    label: "Interact",
    key: "F",
    code: codeOf("interact"),
    run: () => {
      session.current?.useNearby();
    },
  };
  useEntryHotkeys([entry], windowOpen(o, recap, ww, hud));
}

/** The open dialogs, and whether a start popup may show yet (SCR-1500). */
export type StartState = ReturnType<typeof useOverlayState> & { readonly popupShown: boolean };

/** The state a run starts from. */
export function startState(
  o: ReturnType<typeof useOverlayState>,
  drawn: boolean,
  hud: HudState | undefined,
): StartState {
  return { ...o, popupShown: startPopupReady(drawn, o.briefDay, hud?.clock, hud?.fade) };
}

/** Which dialogs are open: Settings, Log, chat input and full-floor map. */
export function useOverlayState(intro: boolean, helpOn = false) {
  const [paused, setPaused] = useState(false);
  const [chatOpen, setChatOpen] = useState(0);
  const [bigMap, setBigMap] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  /** The Menu's Exit is asking (SCR-1782). */
  const [exitOpen, setExitOpen] = useState(false);
  /** The start-of-run popup (item 7): open at the start of a run. */
  const [introOpen, setIntroOpen] = useState(intro);
  /** The day whose objectives popup is up (SCR-531). */
  const [briefDay, setBriefDay] = useState<number | undefined>(undefined);
  /** The objective and task tracker is on screen (SCR-1030). */
  const [shown, setShown] = useState(true);
  /** The basic controls are still to be shown, after the start popup. */
  const [controlsDue, setControlsDue] = useState(intro && helpOn);
  const dismissControls = (): void => {
    setControlsDue(false);
  };
  /** The in-game help dialog on screen (SCR-2480). */
  const [help, setHelp] = useState<HelpTopic | undefined>(undefined);
  /** Counts the runs started on this screen: each one explains its firsts anew. */
  const [runNumber, setRunNumber] = useState(0);
  const latestHelp = useRef(helpOn);
  latestHelp.current = helpOn;
  const startRun = (): void => {
    setRunNumber((n) => n + 1);
    setControlsDue(latestHelp.current);
    setHelp(undefined);
  };
  const openMap = (): void => {
    setBigMap(true);
  };
  /** The tab Settings opens on; undefined for its first. */
  const [settingsTab, setSettingsTab] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!paused) setSettingsTab(undefined);
  }, [paused]);
  /** Settings on its Display tab, from the slow-game notice (SCR-2323). */
  const openDisplay = (): void => {
    setSettingsTab("graphics");
    setPaused(true);
  };
  /** Closes Settings and the big map (a resumed save starts clean). */
  const closeAll = (): void => {
    setBigMap(false);
    setPaused(false);
    setSheetOpen(false);
    setExitOpen(false);
  };
  const popupOpen = introOpen || controlsDue || briefDay !== undefined || help !== undefined;
  // The Menu left open behind a popup would take the popup's Esc.
  useEffect(() => {
    if (popupOpen) setStartOpen(false);
  }, [popupOpen]);
  return {
    tracker: { shown, setShown },
    introOpen,
    setIntroOpen,
    controlsOpen: controlsDue && !introOpen && briefDay === undefined,
    dismissControls,
    help,
    setHelp,
    runNumber,
    startRun,
    /** A start-of-run or start-of-day popup, or an in-game help dialog, is up: the clock waits. */
    popupOpen,
    briefDay,
    setBriefDay,
    sheetOpen,
    setSheetOpen,
    exitOpen,
    setExitOpen,
    closeAll,
    paused,
    setPaused,
    chatOpen,
    setChatOpen,
    bigMap,
    setBigMap,
    startOpen,
    setStartOpen,
    openMap,
    openDisplay,
    settingsTab,
  };
}

/** What the start menu's entries need from the Play screen. */
interface StartEntryDeps {
  readonly ww: PlayWorkWeek;
  /** A meeting invitation the player has not looked at (SCR-1031). */
  readonly newMeeting: boolean;
  readonly extra: readonly StartMenuEntry[] | undefined;
  readonly blocked: boolean;
  readonly set: {
    readonly setBigMap: (update: (m: boolean) => boolean) => void;
    readonly setChatOpen: (update: (n: number) => number) => void;
    readonly setPaused: (on: boolean) => void;
    readonly setSheetOpen: (update: (o: boolean) => boolean) => void;
    readonly setExitOpen: (on: boolean) => void;
  };
}

/** The "!" on Calendar: a meeting is starting, or an invitation has not been looked at. */
function meetingMark(run: PlayWorkWeek["run"], newMeeting: boolean): string | undefined {
  if (run?.calendar().some(meetingStarting)) return "A meeting is starting";
  return newMeeting ? "New meeting" : undefined;
}

/** The Menu's last line: it asks before going back to the menus (SCR-1782). */
function exitEntry(d: StartEntryDeps): StartMenuEntry {
  return {
    id: "exit",
    label: "Exit",
    key: "X",
    code: codeOf("exit"),
    run: () => {
      d.ww.setModal(undefined);
      d.set.setExitOpen(true);
    },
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
        set.setBigMap((m) => !m);
      },
    },
    {
      id: "tasks",
      label: "Tasks",
      key: "T",
      mark: ww.run && needsTasksWindow(ww.run) ? "A task waits in Tasks" : undefined,
      enabled: ww.run !== undefined,
      run: () => {
        ww.setModal({ t: "tasks" });
      },
    },
    {
      id: "calendar",
      label: "Calendar",
      key: "C",
      mark: meetingMark(ww.run, d.newMeeting),
      enabled: ww.run !== undefined,
      run: () => {
        ww.setModal({ t: "calendar" });
      },
    },
    {
      id: "people",
      label: "Directory",
      key: "R",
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
    exitEntry(d),
  ];
  useEntryHotkeys(entries, d.blocked);
  return entries;
}

/** Which overlays are open, for the play keys. */
interface OpenOverlays {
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
  readonly setPaused: (update: (p: boolean) => boolean) => void;
  readonly setBigMap: (update: (m: boolean) => boolean) => void;
  readonly setSheetOpen: (open: boolean) => void;
  /** Opens the start menu, or closes it. */
  readonly toggleStart: () => void;
}

/**
 * Esc closes the active dialog: the full-floor map, the Settings dialog or the floor picker; with
 * none open it opens (or closes) the start menu (D-103). Tab toggles the full-floor map (issue #23). M and L come from the start menu's entries.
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
        else if (session.current?.sim.choice) session.current.chooseFloor(undefined);
        else if (!current.current.other) set.toggleStart();
      } else if (isKey(e, "mapAlt")) {
        e.preventDefault();
        if (e.repeat) return;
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
