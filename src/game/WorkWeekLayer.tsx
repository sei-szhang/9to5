import type { Reaction } from "./rewards/react";
import { useRewardFx } from "./rewards/useRewardFx";
import { APP_NAMES, COMPUTER_WORDS } from "../workweek";
import { closeLocked, overlayEsc } from "./close-lock";
import { PeoplePanel } from "./PeoplePanel";
import { QuestionHost } from "./QuestionDialog";
import type { PeopleSource } from "./people";
import { leaveNews, type LeaveTold } from "./leave-news";
import { isKey, type KeyAction } from "./keybindings";
import type { JSX } from "preact";
import { useEffect, useMemo, useRef } from "preact/hooks";
import { COMPUTER_CALL, type NpcBadge } from "../render";
import {
  accessNames,
  checkInNotice,
  basePp,
  npcMark,
  itemMarks,
  type QuestMark,
  WorkWeekRun,
  MeetingRoomWatcher,
  startingNotice,
  type BadgeKind,
  type World,
  type TalkDone,
  type TaskAttempt,
  type Unlocked,
  type EpicDefinition,
  signed,
  SOCIAL_AXES,
  type SocialAward,
  type MeetingDone,
  type TaskDefinition,
  type Discovered,
} from "../workweek";
import { socialSummary } from "./chat";
import type { HudState } from "./session/types";
import { TaskPanel } from "./WorkWeekPanels";
import { NpcDock } from "./dock/NpcDock";
import { CollectibleDock, PictureDock } from "./dock/ThingDocks";
import { ObjectPanel } from "./ObjectPanel";
import { TrophyPanel } from "./TrophyPanel";
import { MinigameLooks, minigameLooks } from "./minigames/looks";
import { InboxApp, PausedContext, TasksList, useRun } from "./WorkWeekUi";
import { LeaveWorkApp } from "./LeaveWork";
import type { ComputerApp } from "./ComputerScreen";
import { CalendarPanel, type TeleportFn } from "./Calendar";
import type { EventKind, NotifyAction } from "./events";
import { JoinMeetingDialog, MeetingDialog } from "./MeetingDialog";
import type { ChatSpot } from "./chat";
import "./workweek.css";
import { CloseButton, dismissPopover } from "../ui";

/** An open Work Week panel. */
export type WorkWeekModal =
  | { readonly t: "npc"; readonly id: string }
  | {
      readonly t: "task";
      readonly id: string;
      readonly atPlace?: boolean;
      /** The NPC it was started from, whose panel stays under it (SCR-1880). */
      readonly from?: string;
    }
  | { readonly t: "tasks" }
  | { readonly t: "people" }
  | { readonly t: "picture"; readonly id: string }
  | { readonly t: "collectible"; readonly id: string; readonly first: boolean }
  /** An object with a task of its own (SCR-1052), by placement id. */
  | { readonly t: "object"; readonly id: string }
  /** A Challenge path's trophy (SCR-1670), by placement id. */
  | { readonly t: "trophy"; readonly id: string }
  | { readonly t: "calendar"; readonly meetingId?: string }
  | { readonly t: "meeting-join"; readonly id: string }
  | { readonly t: "meeting"; readonly id: string };

/** True while a meeting dialog is up: the play keys leave it alone. */
export function isMeetingModal(m: WorkWeekModal | undefined): boolean {
  return m?.t === "meeting-join" || m?.t === "meeting";
}

/**
 * True for the Menu's own windows (Tasks, Calendar, Directory): the clock runs under them
 * (SCR-2360), and anything that needs an answer takes their place.
 */
export function isMenuModal(m: WorkWeekModal | undefined): boolean {
  return m?.t === "tasks" || m?.t === "calendar" || m?.t === "people";
}

const BADGE_LABEL: Readonly<Record<BadgeKind, string>> = {
  meeting: "Meeting invite",
  ambient: "Chat",
  conversation: "Work talk",
  task: "Task offer",
};

/** What the Work Week layer tells the player through the shared notification stack. */
export type WorkWeekNotify = (kind: EventKind, text: string, action?: NotifyAction) => void;

/** "+8 EP, +5 PP": the EP only where the run pays it (SCR-1962). */
function earned(ep: number | undefined, ...rest: string[]): string {
  return [...(ep === undefined ? [] : [`+${String(ep)} EP`]), ...rest].join(", ");
}

/** The text of a task-completion notification: outcome and the EP and PP it earned (SCR-039). */
export function rewardNotice(a: TaskAttempt, challengePaid?: number, pays = true): string {
  const { title, reward } = a.offer.task;
  const ep = pays ? reward.ep : undefined;
  const paid = (words: string): string => (words === "" ? `${title}.` : `${title}: ${words}.`);
  if (a.offer.source === "object") return paid(earned(ep));
  // A Challenge says what a right answer or a solved game paid (SCR-1670).
  if (challengePaid !== undefined)
    return paid(earned(ep, ...(challengePaid > 0 ? [`+${String(challengePaid)} PP`] : [])));
  const reputation =
    reward.reputation && a.quality === 1 ? [`Reputation ${signed(reward.reputation)}`] : [];
  // A favor's social capital has a notice of its own (SCR-2250).
  if (a.offer.favor)
    return reputation.length > 0
      ? `Favor done: ${title}. Rewards: ${reputation.join()}.`
      : `Favor done: ${title}.`;
  const pp = `${signed(basePp(reward, a.score ?? a.quality ?? 0))} PP`;
  const rewards = earned(ep, pp, ...reputation);
  if (a.outcome === "failed") return `${title}: submitted, not solved. Earned ${rewards}.`;
  return `Task complete: ${title}. Rewards: ${rewards}.`;
}

/** The text of the notification for a finished work talk (it earned EP, no PP). */
export function talkNotice(t: TalkDone, pays = true): string {
  const rep = t.reputation === 0 ? [] : [`Reputation ${signed(t.reputation)}`];
  const rewards = earned(pays ? t.ep : undefined, ...rep);
  return `Work talk done with ${t.name}.${rewards === "" ? "" : ` Rewards: ${rewards}.`}`;
}

/** The text of the notification when a meeting question moves Reputation. */
export function meetingAnswerNotice(change: number): string {
  return `Meeting question answered: Reputation ${signed(change)}.`;
}

/** The text of the notification when a meeting is over, with its total rewards. */
export function meetingDoneNotice(d: MeetingDone, pays = true): string {
  const head = d.attended ? "Meeting complete" : "Meeting left early";
  const moved = d.reputation === 0 ? [] : [`Reputation ${signed(d.reputation)}`];
  const rewards = earned(pays ? d.ep : undefined, `${signed(d.pp)} PP`, ...moved);
  return `${head}: ${d.meeting.title}. Rewards: ${rewards}.`;
}

/** The text of the notification for social capital gained or lost with an NPC. */
export function socialNotice(name: string, award: SocialAward): string {
  return `Social capital with ${name}: ${socialSummary(award.scores)}.`;
}

/** The notification of an award, or undefined when no axis moved. */
export function socialAwardNotice(run: WorkWeekRun, award: SocialAward): string | undefined {
  if (SOCIAL_AXES.every((a) => award.scores[a] === 0)) return undefined;
  return socialNotice(run.view(award.npcId)?.name ?? award.npcId, award);
}

/** The text of the notification for discovering a room, a floor or all of a floor. */
export function discoveryNotice(d: Discovered): string {
  const what = {
    room: `Discovered ${d.name ?? "a room"}`,
    floor: `Discovered ${d.name ?? "a floor"}`,
    all: `All of ${d.name ?? "the floor"} discovered`,
  }[d.kind];
  return d.ep > 0 ? `${what}: +${String(d.ep)} EP.` : `${what}.`;
}

/** The text of the notification when doors or floors unlock, by time or as a reward. */
export function unlockNotice(u: Unlocked): string {
  const what = u.names.join(" and ");
  if (u.by === "time" || u.by === "accept" || u.by === "cheat") return `Now unlocked: ${what}.`;
  return `${u.by === "task" ? "Task" : "Talk"} reward: you unlocked ${what}.`;
}

/** The text of the notification when a chained task becomes available (SCR-360). */
export function openedNotice(t: TaskDefinition, where: string): string {
  return `Now available: ${t.title}. ${where}.`;
}

/** The text of the notification when the last task of an epic is finished (SCR-242). */
export function epicNotice(e: EpicDefinition, pays = true): string {
  // An epic may only open a door: then there is no reward to name.
  const ep = pays ? e.reward?.ep : undefined;
  const reward =
    e.reward && ((ep ?? 0) > 0 || e.reward.pp > 0)
      ? ` Epic reward: ${earned(ep, `${signed(e.reward.pp)} PP`)}.`
      : "";
  return `Epic complete: ${e.name}.${reward}`;
}

type SetBadges = (
  badges: ReadonlyMap<string, NpcBadge | undefined>,
  marks: ReadonlyMap<string, QuestMark>,
) => void;

/** The run of a Work Week world, made once per screen. */
export function useWorkWeekRun(world: World | undefined, seed: number): WorkWeekRun | undefined {
  return useMemo(
    () =>
      world
        ? new WorkWeekRun(
            world.files,
            seed,
            roomLabels(world),
            accessNames(world.plan),
            world.scenario,
            world.rooms,
          )
        : undefined,
    [world],
  );
}

/** Room number (else name) of every space, by `floorId/spaceId`. */
export function roomLabels(world: World): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of world.plan.floors)
    for (const sp of f.spaces) out.set(`${f.id}/${sp.id}`, sp.label);
  return out;
}

/** Why the day cannot be left early; undefined when it can (SCR-1421). */
export function leaveBlocked(run: WorkWeekRun | undefined): string | undefined {
  const leave = run?.goHome();
  if (leave?.ready) return undefined;
  if (!leave) return "You can't leave early today.";
  const [first, ...more] = leave.waiting;
  if (first === undefined) return "The workday is over.";
  return `First: ${first}${more.length > 0 ? ` (+${String(more.length)} more)` : ""}`;
}

/** Inbox on the start computer (WW1.1-02), and Leave Work, which every world has. */
export function workWeekApps(
  run: WorkWeekRun | undefined,
  /** The player chose to end the day early (SCR-571); the clock then moves to 17:00. */
  onLeaveWork: () => void,
  /** A repeatable minigame picked in the Inbox: close the computer and open it (SCR-650). */
  onPlay: (attemptId: string) => void,
): ComputerApp[] {
  const blocked = leaveBlocked(run);
  const words = run?.words ?? COMPUTER_WORDS;
  const leaveWork: ComputerApp = {
    id: "leave-work",
    label: words.apps.leaveWork,
    icon: words.icons.leaveWork ?? "⌂",
    last: true,
    blocked,
    badge: blocked === undefined ? 1 : 0,
    ...(run ? { render: () => <LeaveWorkApp run={run} onLeaveWork={onLeaveWork} /> } : {}),
  };
  if (!run) return [leaveWork];
  return [
    {
      id: "inbox",
      label: words.apps.inbox,
      icon: words.icons.inbox ?? "✉",
      badge: run.unread(),
      render: () => <InboxApp run={run} onPlay={onPlay} />,
    },
    // A Challenge has no workday to leave (SCR-1630).
    ...(run.challenge ? [] : [leaveWork]),
  ];
}

/**
 * The Work Week layer of the Play screen: moves the run's time with the clock, raises a
 * notification for new mail, keeps the NPC badges current and shows
 * the NPC, task and task-list panels (the task list opens from the start menu or T). The clock is
 * paused while one is open, except the Menu's windows (SCR-2360).
 */
export function WorkWeekLayer(props: {
  readonly run: WorkWeekRun;
  /** For the Directory. */
  readonly directory: PeopleSource;
  readonly hud: HudState | undefined;
  /** Sends the NPC labels, and the quest marks of items and goal rooms, to the 3D view. */
  readonly hintMark?: string | undefined;
  readonly setBadges: SetBadges;
  readonly modal: WorkWeekModal | undefined;
  /** The model of a placed object, for its dialog (SCR-1052). */
  readonly objectModel?: ((placementId: string) => ArrayBuffer | undefined) | undefined;
  /** The image bank's pictures by id (SCR-550). */
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly setModal: (m: WorkWeekModal | undefined) => void;
  /** The game menu is open on top: panels show but take no input. */
  readonly paused: boolean;
  /** Something else (the computer, a floor choice) owns the keyboard: Q does nothing. */
  readonly keysBusy: boolean;
  /** A start popup is up: the run waits at the start of the day. */
  readonly holdDay: boolean;
  readonly notify: WorkWeekNotify;
  /** Opens the calendar with a meeting selected ("Details" on its notification). */
  readonly onShowMeeting: (id: string) => void;
  /** Moves the player to a meeting room's door (the calendar teleport, SCR-140). */
  readonly onTeleport?: TeleportFn;
  /** Where the player stands (joining a meeting is offered inside its room, SCR-210). */
  readonly spot: () => ChatSpot | undefined;
  /** "Not now" on the join dialog: put the player outside the meeting room's door. */
  readonly onDeclineMeeting: (id: string) => void;
  /** The meeting was finished or abandoned: move out and on to the meeting's end. */
  readonly onLeaveMeeting: (id: string) => void;
  /** Reputation fell below the minimum and its result has been seen: end the day (SCR-1450). */
  readonly onBelowMinimum: () => void;
  /** A day that ends by itself is ready to (SCR-1972). */
  readonly onAutoEnd: () => void;
  readonly dayOver: boolean;
  /** Buzz the phone on a reward (SCR-2300). */
  readonly vibrate: boolean;
  /** An NPC's figure cheers or slumps (SCR-2300). */
  readonly react: (npcId: string, kind: Reaction) => void;
}): JSX.Element {
  const { run, hud, modal, setModal } = props;
  useRun(run);
  useFeedback(props);
  useTasksHotkey(modal, setModal, props.paused || props.keysBusy);
  useJoinPrompt(run, hud, props.spot, modal, setModal, props.paused || props.keysBusy);
  const close = (): void => {
    setModal(undefined);
  };
  return (
    <>
      <MinigameLooks.Provider value={minigameLooks(run, props.images)}>
        <PausedContext.Provider value={props.paused}>
          <div class={props.paused ? "ww-inert" : undefined}>
            <NpcDialog run={run} modal={modal} setModal={setModal} />
            {modal?.t === "task" ? (
              <TaskPanel
                run={run}
                attemptId={modal.id}
                atPlace={modal.atPlace === true}
                onClose={() => {
                  setModal(modal.from === undefined ? undefined : { t: "npc", id: modal.from });
                }}
              />
            ) : null}
            <ThingPanels
              run={run}
              modal={modal}
              images={props.images}
              objectModel={props.objectModel}
              onClose={close}
            />
            {modal?.t === "calendar" ? (
              <CalendarPanel
                key={modal.meetingId ?? ""}
                run={run}
                focus={modal.meetingId}
                onClose={close}
                onTeleport={props.onTeleport}
              />
            ) : null}
            <MeetingDialogs
              run={run}
              modal={modal}
              images={props.images}
              setModal={setModal}
              onDecline={props.onDeclineMeeting}
              onLeave={props.onLeaveMeeting}
            />
            <TopPanels run={run} modal={modal} setModal={setModal} directory={props.directory} />
          </div>
        </PausedContext.Provider>
      </MinigameLooks.Provider>
    </>
  );
}

/** What the run tells the player and the office as it changes. */
function useFeedback(props: Parameters<typeof WorkWeekLayer>[0]): void {
  const { run, hud } = props;
  useNotifications(run, hud, props.notify, props.onShowMeeting, props.holdDay);
  useBadges(run, hud, props.setBadges, props.hintMark);
  useBelowMinimum(run, props.modal, props.dayOver, props.onBelowMinimum);
  useRewardFx({
    run,
    day: hud?.clock?.day,
    quiet: props.holdDay || props.dayOver,
    vibrate: props.vibrate,
    react: props.react,
  });
  const busy = props.paused || props.keysBusy || props.holdDay || props.dayOver;
  useAutoEnd(run, busy || props.modal !== undefined, props.onAutoEnd);
}

/** How long the last reward stays on screen before a day that ends by itself does, in ms. */
const AUTO_END_MS = 2500;

/**
 * Ends a day whose `goHome` is `auto` once it is ready and nothing is open, so that a talk, a
 * result or the computer is closed by the player first (SCR-1972).
 */
function useAutoEnd(run: WorkWeekRun, busy: boolean, onAutoEnd: () => void): void {
  const home = run.goHome();
  const due = !busy && home?.ready === true && home.auto;
  const end = useRef(onAutoEnd);
  end.current = onAutoEnd;
  useEffect(() => {
    if (!due) return undefined;
    const timer = setTimeout(() => {
      end.current();
    }, AUTO_END_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [due]);
}

/**
 * Ends the day once Reputation is below the minimum. A talk or meeting dialog shows the answer
 * that caused it, so the day ends when the player closes it (SCR-1450).
 */
function useBelowMinimum(
  run: WorkWeekRun,
  modal: WorkWeekModal | undefined,
  dayOver: boolean,
  end: () => void,
): void {
  // A Challenge is also played from a task's window and the task list: their answers stay up too.
  const reading =
    modal?.t === "npc" ||
    modal?.t === "meeting" ||
    (modal?.t === "task" && modal.from !== undefined) ||
    (run.challenge !== undefined && (modal?.t === "task" || modal?.t === "tasks"));
  useEffect(() => {
    if (run.over && !reading && !dayOver) end();
  }, [run.over, reading, dayOver]);
}

/** The dialogs of things in the building: an object with a game, a picture, a new find. */
function ThingPanels(props: {
  readonly run: WorkWeekRun;
  readonly modal: WorkWeekModal | undefined;
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly objectModel: ((placementId: string) => ArrayBuffer | undefined) | undefined;
  readonly onClose: () => void;
}): JSX.Element | null {
  const { run, modal, onClose } = props;
  if (modal?.t === "picture")
    return <PictureDock run={run} pictureId={modal.id} images={props.images} onClose={onClose} />;
  if (modal?.t === "collectible")
    return (
      <CollectibleDock
        run={run}
        id={modal.id}
        first={modal.first}
        images={props.images}
        onClose={onClose}
      />
    );
  if (modal?.t === "trophy")
    return <TrophyPanel run={run} placementId={modal.id} onClose={onClose} />;
  if (modal?.t !== "object") return null;
  return (
    <ObjectPanel
      key={modal.id}
      run={run}
      placementId={modal.id}
      glb={props.objectModel?.(modal.id)}
      onClose={onClose}
    />
  );
}

/** The NPC's panel; a task started from it opens above, with the panel kept under it. */
function NpcDialog(props: {
  readonly run: WorkWeekRun;
  readonly modal: WorkWeekModal | undefined;
  readonly setModal: (m: WorkWeekModal | undefined) => void;
}): JSX.Element | null {
  const { run, modal, setModal } = props;
  const npcId = modal?.t === "npc" ? modal.id : modal?.t === "task" ? modal.from : undefined;
  if (npcId === undefined) return null;
  return (
    <NpcDock
      key={npcId}
      run={run}
      npcId={npcId}
      onClose={() => {
        setModal(undefined);
      }}
      onStart={(id) => {
        setModal({ t: "task", id, from: npcId });
      }}
    />
  );
}

/** The panels that lie over the rest: the lists, then a timed question over whatever asked it. */
function TopPanels(props: Parameters<typeof ListPanels>[0]): JSX.Element {
  return (
    <>
      <ListPanels {...props} />
      <QuestionHost run={props.run} />
    </>
  );
}

/** The task list and the Directory. */
function ListPanels(props: {
  readonly run: WorkWeekRun;
  readonly modal: WorkWeekModal | undefined;
  readonly setModal: (m: WorkWeekModal | undefined) => void;
  readonly directory: PeopleSource;
}): JSX.Element | null {
  const { run, modal, setModal } = props;
  const close = (): void => {
    setModal(undefined);
  };
  if (modal?.t === "people") return <PeoplePanel run={run} {...props.directory} onClose={close} />;
  if (modal?.t !== "tasks") return null;
  return (
    <TaskListPanel
      run={run}
      onClose={close}
      onOpen={(id) => {
        setModal({ t: "task", id });
      }}
    />
  );
}

/** The join dialog and the meeting itself (SCR-210). */
function MeetingDialogs(props: {
  readonly run: WorkWeekRun;
  readonly modal: WorkWeekModal | undefined;
  readonly images: ReadonlyMap<string, string> | undefined;
  readonly setModal: (m: WorkWeekModal | undefined) => void;
  readonly onDecline: (id: string) => void;
  readonly onLeave: (id: string) => void;
}): JSX.Element | null {
  const { run, modal, setModal } = props;
  if (modal?.t === "meeting-join")
    return (
      <JoinMeetingDialog
        run={run}
        meetingId={modal.id}
        onJoin={() => {
          setModal(run.joinMeeting(modal.id) ? { t: "meeting", id: modal.id } : undefined);
        }}
        onDecline={() => {
          props.onDecline(modal.id);
        }}
      />
    );
  if (modal?.t !== "meeting") return null;
  return (
    <MeetingDialog
      run={run}
      meetingId={modal.id}
      images={props.images}
      onLeave={() => {
        props.onLeave(modal.id);
      }}
    />
  );
}

/**
 * T opens the task list, C the calendar and R the Directory; each closes any open Work Week
 * panel (typing in a field is exempt).
 */
function isTasksKey(e: KeyboardEvent): boolean {
  if (
    e.repeat ||
    !["tasks", "calendar", "people", "cancel"].some((a) => isKey(e, a as KeyAction))
  ) {
    return false;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const t = e.target as HTMLElement | null;
  return t?.tagName !== "INPUT" && t?.tagName !== "TEXTAREA";
}

function useTasksHotkey(
  modal: WorkWeekModal | undefined,
  setModal: (m: WorkWeekModal | undefined) => void,
  blocked: boolean,
): void {
  const state = useRef({ modal, setModal, blocked });
  state.current = { modal, setModal, blocked };
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!isTasksKey(e)) return;
      const s = state.current;
      // A meeting dialog cannot be closed or replaced by the task list or the calendar.
      if (s.blocked || isMeetingModal(s.modal) || closeLocked()) return;
      if (isKey(e, "cancel")) {
        if (dismissPopover()) {
          e.stopImmediatePropagation();
          return;
        }
        // A hint over the task list goes first (SCR-1563).
        if (overlayEsc.current) {
          e.stopImmediatePropagation();
          overlayEsc.current();
          return;
        }
        // Esc closes the task list, calendar and directory; other panels close themselves.
        if (!["tasks", "calendar", "people"].includes(s.modal?.t ?? "")) return;
        e.stopImmediatePropagation();
        s.setModal(undefined);
        return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      const t = isKey(e, "calendar") ? "calendar" : isKey(e, "people") ? "people" : "tasks";
      s.setModal(s.modal ? undefined : { t });
    };
    // Capture and registered at mount, so it runs before an open panel's own key trap.
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
}

/**
 * Offers to join a starting meeting once each time the player is in its room (status turns
 * "starting" while there, or the player walks in during it). Waits while another panel is open,
 * except one of the Menu's windows, whose place it takes (SCR-2360).
 */
function useJoinPrompt(
  run: WorkWeekRun,
  hud: HudState | undefined,
  spot: () => ChatSpot | undefined,
  modal: WorkWeekModal | undefined,
  setModal: (m: WorkWeekModal | undefined) => void,
  busy: boolean,
): void {
  const watcher = useRef(new MeetingRoomWatcher());
  useEffect(() => {
    const at = spot();
    if (busy || (modal !== undefined && !isMenuModal(modal)) || !at) return;
    const id = watcher.current.update(run.calendar(), at.floorId, at.roomId);
    if (id !== undefined) setModal({ t: "meeting-join", id });
  }, [hud, modal, busy]);
}

/** The Tasks window, of the Menu and of the computer's Tasks app. */
export function TaskListPanel(props: {
  readonly run: WorkWeekRun;
  readonly onClose: () => void;
  readonly onOpen: (id: string) => void;
}): JSX.Element {
  const { tasks } = props.run.words.apps;
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label={tasks}>
      <div class="computer__screen computer__screen--task ww-panel">
        <div class="computer__bar">
          <span>{tasks}</span>
          <CloseButton onClose={props.onClose} />
        </div>
        <div class="ww-panel__body">
          <TasksList run={props.run} onOpen={props.onOpen} />
        </div>
      </div>
    </div>
  );
}

/** "New mail: …", or the world's own name for its Inbox. */
function mailNotice(run: WorkWeekRun, fresh: readonly { readonly subject: string }[]): string {
  const { inbox } = run.words.apps;
  const from = inbox === APP_NAMES.inbox ? "mail" : `in ${inbox}`;
  return `New ${from}: ${fresh.map((m) => m.subject).join(", ")}`;
}

/** Says when the primary objectives are met and where to leave early from (SCR-2362). */
function useLeaveNotice(
  run: WorkWeekRun,
  day: number | undefined,
  send: { readonly current: WorkWeekNotify },
): void {
  const told = useRef<LeaveTold | undefined>(undefined);
  const home = run.goHome();
  const passed = home !== undefined && run.dayReport(Math.floor(run.now / 1440))?.passed !== false;
  useEffect(() => {
    // A reload moves the run before the clock: say nothing while they are on different days.
    if (!home || day === undefined || Math.floor(run.now / 1440) !== day) return;
    const { ready, auto, waiting } = home;
    const now = run.now;
    const news = leaveNews(
      told.current,
      { day, now, passed, ready, auto, waiting },
      run.words.name,
    );
    told.current = news.told;
    if (news.text !== undefined) send.current("info", news.text);
  }, [passed, home?.ready, day]);
}

/**
 * Advances the run with the clock; raises a mail notification per delivered batch and a reward
 * notification for every task completed (WW1.1 playtest 19, 21).
 */
function useNotifications(
  run: WorkWeekRun,
  hud: HudState | undefined,
  notify: WorkWeekNotify,
  showMeeting: (id: string) => void,
  /** A start popup is up: the day's mail and meetings wait for it to close (SCR-1500). */
  hold: boolean,
): void {
  const send = useRef(notify);
  send.current = notify;
  const show = useRef(showMeeting);
  show.current = showMeeting;
  const day = hud?.clock?.day;
  const minute = hud?.clock?.minute;
  useEffect(() => {
    if (hold || day === undefined || minute === undefined) return;
    const fresh = run.advance(day, minute);
    if (fresh.length === 0) return;
    send.current("mail", mailNotice(run, fresh));
  }, [day, minute, hold]);
  useLeaveNotice(run, hud?.clock?.day, send);
  useEffect(() => {
    const offs = [
      run.onCheckIn((report) => {
        send.current("info", checkInNotice(report));
      }),
      run.onCompleted((a) => {
        const won = run.challenge ? (run.paidFor(a.id)?.pp ?? 0) : undefined;
        send.current("reward", rewardNotice(a, won, run.earnsEp));
      }),
      run.onTaskOpened((t) => {
        send.current("reward", openedNotice(t, run.whereToGet(t)));
      }),
      run.onEpicCompleted((e) => {
        send.current("reward", epicNotice(e, run.earnsEp));
      }),
      run.onTalkDone((t) => {
        send.current("reward", talkNotice(t, run.earnsEp));
      }),
      run.onMeetingAnswer((change) => {
        if (change !== 0) send.current("reward", meetingAnswerNotice(change));
      }),
      run.onMeetingDone((d) => {
        send.current("reward", meetingDoneNotice(d, run.earnsEp));
      }),
      run.onSocialAward((a) => {
        const text = socialAwardNotice(run, a);
        if (text) send.current("reward", text);
      }),
      run.onMet(({ name, ep }) => {
        send.current("reward", ep > 0 ? `Met ${name}: +${String(ep)} EP.` : `Met ${name}.`);
      }),
      run.onDiscovered((d) => {
        send.current("reward", discoveryNotice(d));
      }),
      run.onUnlocked((u) => {
        send.current("reward", unlockNotice(u));
      }),
      run.onMeetingStatus(({ meeting: m, status }) => {
        const e = run.calendar(m.day).find((x) => x.meeting.id === m.id);
        if (status !== "starting" || !e) return;
        send.current("mail", startingNotice(m.title, e.room ?? m.spaceId), {
          label: "Details",
          run: () => {
            show.current(m.id);
          },
        });
      }),
    ];
    return () => {
      for (const off of offs) off();
    };
  }, [run]);
}

/** Sends the NPC badges to the 3D view when they change. */
/** What each NPC's label shows: availability badge and social capital circles. */
export function npcBadges(run: WorkWeekRun): Map<string, NpcBadge> {
  const badges = new Map<string, NpcBadge>();
  for (const c of run.files.setup.npcPlacements) {
    const kind = run.badge(c.id);
    const mark = npcMark(run, c.id);
    badges.set(c.id, {
      kind,
      label: BADGE_LABEL[kind],
      social: run.socialCount(c.id),
      chat: run.chatScoredToday(c.id),
      mark,
    });
  }
  return badges;
}

function useBadges(
  run: WorkWeekRun,
  hud: HudState | undefined,
  setBadges: SetBadges,
  /** What a hint points at gets a flag of its own. */
  hint: string | undefined,
): void {
  const last = useRef("");
  const badges = npcBadges(run);
  const marks = itemMarks(run);
  // The computer calls while a door waits for a task from its Inbox (SCR-1010).
  if (run.access.awaitsMail()) marks.set(COMPUTER_CALL, "!");
  if (hint !== undefined) {
    const badge = badges.get(hint);
    if (badge) badges.set(hint, { ...badge, mark: badge.mark ?? "flag" });
    else if (!marks.has(hint)) marks.set(hint, "flag");
  }
  const key = [
    ...[...badges].map(
      ([id, b]) => `${id}:${b.kind}:${String(b.social ?? 0)}:${String(b.chat)}:${b.mark ?? ""}`,
    ),
    ...[...marks].map(([id, m]) => `${id}:${m}`),
    String(run.gainsOff),
    ...run.collections().flatMap((s) => s.slots.filter((x) => x.here).map((x) => x.item.id)),
  ].join("|");
  useEffect(() => {
    // The 3D view exists once the HUD reports; send again whenever a badge changes.
    if (!hud || key === last.current) return;
    last.current = key;
    setBadges(badges, marks);
  }, [key, hud === undefined]);
}
