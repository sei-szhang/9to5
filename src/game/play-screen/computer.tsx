import { COMPUTER_WORDS, type StationWords } from "../../workweek";
import { useTeleportAsk, type TeleportAsk } from "../TeleportConfirm";
import { type GameSession } from "../session";
import { WorkWeekLayer } from "../layer/WorkWeekLayer";
import { isMeetingModal, isMenuModal, type WorkWeekModal } from "../layer/modal";
import { type WorkWeekNotify } from "../layer/use-notifications";
import { useWorkWeekRun } from "../layer/run";
import { workWeekApps } from "../layer/apps";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { type PeopleSource } from "../people";
import { type BuildingSpec } from "../../core";
import {
  reachability,
  minutesOf,
  type Meeting,
  type WorkWeekRun,
  type World,
} from "../../workweek";
import { ComputerScreen, type ChatPort, type ComputerApp } from "../ComputerScreen";
import { menuApps } from "../menu-apps";
import { placeName } from "../interactions";
import { teleportToMeeting } from "../meeting-teleport";
import { type HudState } from "../session/types";
import { type AiContext } from "../ai-chat";
import { type SoundPlayer } from "../sound/player";
import { type JSX } from "preact";
import { closeLocked } from "../close-lock";
import { HelpApp } from "../HelpApp";
import { type PlayScreenProps, type PlayWorkWeek, type Recap } from "./types";
import { type useOverlayState } from "./overlays";
import { useCollectibleRecord } from "./use-session";
import { DayClock, playerCard } from "./hud";

/**
 * The run, the open Work Week panel, and the computer; the clock holds while either is open, but
 * runs on under the Menu's windows (SCR-2360).
 */
export function usePlayWorkWeek(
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
    held || o.paused || o.popupOpen || (modal !== undefined && !isMenuModal(modal)),
    ready,
  );
  useMenuWindows(session, o, modal, computer, ready);
  const openSpot = (id: string): void => {
    setModal({ t: "npc", id });
  };
  const images = props.world?.images;
  const objectModel = props.scene?.objectModel;
  return { run, modal, setModal, computer, setComputer, images, objectModel, openSpot };
}

/**
 * What running time asks of the Menu's windows (SCR-2360): the movement keys do not walk the
 * player behind one, and whatever needs an answer (a meeting, the person walked up to, the
 * computer) closes the ones it would open under.
 */
function useMenuWindows(
  session: { current: GameSession | undefined },
  o: ReturnType<typeof useOverlayState>,
  modal: WorkWeekModal | undefined,
  computer: boolean,
  ready: boolean,
): void {
  const covered = o.sheetOpen || o.exitOpen || isMenuModal(modal);
  // Before the window is painted: an effect waits for a frame, and a key can come first.
  useLayoutEffect(() => {
    session.current?.setKeysLocked(covered);
  }, [covered, ready]);
  const asks = computer || (modal !== undefined && !isMenuModal(modal));
  useEffect(() => {
    if (!asks) return;
    o.setSheetOpen(false);
    o.setExitOpen(false);
    o.setBigMap(false);
  }, [asks, modal, computer]);
}

/** What the Work Week layer needs of the open panel. */
function layerModal(
  ww: PlayWorkWeek,
): Pick<PlayWorkWeek, "modal" | "setModal" | "images" | "objectModel"> {
  const { modal, setModal, images, objectModel } = ww;
  return { modal, setModal, images, objectModel };
}

/** The world's people and floor names, for the Directory. */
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
    helpApp(run?.words),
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

/** The Directory's source, with walking and teleporting to a person (SCR-1750). */
function directoryFor(props: {
  readonly askTeleport: TeleportAsk;
  readonly ww: PlayWorkWeek;
  readonly session: { current: GameSession | undefined };
  readonly screen: PlayScreenProps;
}): PeopleSource {
  const { askTeleport } = props;
  const leave = (): void => {
    props.ww.setComputer(false);
    props.ww.setModal(undefined);
  };
  return {
    ...peopleSource(props.screen),
    walkTo: (id) => {
      leave();
      props.session.current?.walkToNpc(id);
    },
    teleportTo: (id) => {
      askTeleport("networker", () => {
        leave();
        props.session.current?.teleportToNpc(id);
      });
    },
    canReach: (id) => {
      const { world, scene } = props.screen;
      const { run } = props.ww;
      const npc = scene?.decor.npcs.find((c) => c.id === id);
      if (!world || !run || !npc) return true;
      return reachability(world)(run).has(`${npc.floorId}/${npc.roomId}`);
    },
  };
}

/** The day's clock and the computer on the desk. */
export function DayAndComputer(props: {
  readonly hud: HudState | undefined;
  readonly computer: boolean;
  readonly chat: ChatPort | undefined;
  readonly ww: PlayWorkWeek;
  readonly paused: boolean;
  /** A Menu window that lets the clock run is up: the time bar stands over it (SCR-2360). */
  readonly menuOpen: boolean;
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
  const askTeleport = useTeleportAsk();
  const directory = directoryFor({ ...props, askTeleport });
  const notify = props.screen.onNotify;
  // "Details" on a notification is used later: read the latest screen then.
  const latest = useRef(props);
  latest.current = props;
  return (
    <>
      <Clock {...props} />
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
          {...felt(props)}
          onBelowMinimum={() => {
            props.ww.setComputer(false);
            setModal(undefined);
            props.session.current?.endDayNow();
          }}
          onAutoEnd={() => {
            if (!run.leaveForToday()) return;
            props.session.current?.advanceClockTo(minutesOf("17:00"));
          }}
          onStepOutOfMeeting={(id) => {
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

/** The day's time bar, which stands over a Menu window the clock runs under (SCR-2360). */
function Clock(props: Parameters<typeof DayAndComputer>[0]): JSX.Element | null {
  const clock = props.ww.run?.challenge ? undefined : props.hud?.clock;
  const front = props.menuOpen || isMenuModal(props.ww.modal);
  return clock ? <DayClock clock={clock} front={front} /> : null;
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
/** How a reward is felt: the phone's buzz and the NPC's figure (SCR-2300). */
function felt(p: {
  readonly screen: PlayScreenProps;
  readonly session: { current: GameSession | undefined };
}): { vibrate: boolean; react: (npcId: string, kind: "cheer" | "slump") => void } {
  return {
    vibrate: p.screen.vibrate ?? true,
    react: (npcId, kind) => {
      p.session.current?.react(npcId, kind);
    },
  };
}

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

/** The Help! app on the computer's desktop (item 7). */
function helpApp(words: StationWords = COMPUTER_WORDS): ComputerApp {
  const icon = words.icons.help ?? "?";
  return { id: "help", label: words.apps.help, icon, render: () => <HelpApp /> };
}
