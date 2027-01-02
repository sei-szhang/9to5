import type { Reaction } from "../rewards/react";
import { useRewardFx } from "../rewards/useRewardFx";
import { PeoplePanel } from "../PeoplePanel";
import { QuestionHost } from "../questions/QuestionHost";
import type { PeopleSource } from "../people";
import type { JSX } from "preact";
import type { WorkWeekRun } from "../../workweek";
import type { HudState } from "../session/types";
import { TaskPanel } from "../WorkWeekPanels";
import { NpcDock } from "../dock/NpcDock";
import { CollectibleDock, PictureDock } from "../dock/ThingDocks";
import { ObjectPanel } from "../ObjectPanel";
import { TrophyPanel } from "../TrophyPanel";
import { MinigameLooks, minigameLooks } from "../minigames/looks";
import { PausedContext, useRun } from "../ww-hooks";
import { CalendarPanel, type TeleportFn } from "../Calendar";
import { JoinMeetingDialog, MeetingDialog } from "../MeetingDialog";
import type { ChatSpot } from "../chat";
import { type SetBadges, useBadges } from "./badges";
import type { WorkWeekModal } from "./modal";
import { type WorkWeekNotify, useNotifications } from "./use-notifications";
import { useTasksHotkey } from "./hotkeys";
import { LeaveDialog } from "./LeaveDialog";
import { useJoinPrompt } from "./use-join-prompt";
import { useBelowMinimum, useAutoEnd } from "./use-day-end";
import { TaskListPanel } from "../tasks/TaskListPanel";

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
          <TopPanels {...props} />
        </div>
      </PausedContext.Provider>
    </MinigameLooks.Provider>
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
function TopPanels(
  props: Parameters<typeof ListPanels>[0] & { readonly onAutoEnd: () => void },
): JSX.Element {
  return (
    <>
      <ListPanels {...props} />
      {props.modal?.t === "leave" ? (
        <LeaveDialog
          run={props.run}
          onLeaveWork={props.onAutoEnd}
          onClose={() => {
            props.setModal(undefined);
          }}
        />
      ) : null}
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
