import type { JSX } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { CoworkerBadge } from "../render";
import { WorkWeekRun, type BadgeKind, type Scenario } from "../workweek";
import type { HudState } from "./session";
import { CoworkerPanel, TaskPanel } from "./WorkWeekPanels";
import { InboxApp, TasksList, useRun } from "./WorkWeekUi";
import type { ComputerApp } from "./ComputerScreen";
import "./workweek.css";

/** An open Work Week panel. */
export type WorkWeekModal =
  | { readonly t: "coworker"; readonly id: string }
  | { readonly t: "task"; readonly id: string }
  | { readonly t: "tasks" };

const BADGE_LABEL: Readonly<Record<BadgeKind, string>> = {
  ambient: "Chat",
  conversation: "Work talk",
  task: "Task offer",
};
const TOAST_MS = 6000;

/** The run of a Work Week scenario, made once per screen. */
export function useWorkWeekRun(
  scenario: Scenario | undefined,
  seed: number,
): WorkWeekRun | undefined {
  return useMemo(() => (scenario ? new WorkWeekRun(scenario.files, seed) : undefined), [scenario]);
}

/** Inbox, Tasks and AI Chat on the start computer (WW1.1-02). */
export function workWeekApps(
  run: WorkWeekRun | undefined,
  openTask: (id: string) => void,
): ComputerApp[] {
  if (!run) return [];
  return [
    {
      id: "inbox",
      label: "Inbox",
      icon: "✉",
      badge: run.unread(),
      render: () => <InboxApp run={run} />,
    },
    {
      id: "tasks",
      label: "Tasks",
      icon: "✓",
      badge: run.activeAttempts().length,
      render: () => <TasksList run={run} onOpen={openTask} />,
    },
  ];
}

/**
 * The Work Week layer of the Play screen: moves the run's time with the clock, raises a
 * notification for new mail, keeps the coworker badges current, shows the top-left status and
 * the coworker, task and task-list panels (the clock is paused while one is open).
 */
export function WorkWeekLayer(props: {
  readonly run: WorkWeekRun;
  readonly hud: HudState | undefined;
  readonly setBadges: (badges: ReadonlyMap<string, CoworkerBadge | undefined>) => void;
  readonly modal: WorkWeekModal | undefined;
  readonly setModal: (m: WorkWeekModal | undefined) => void;
}): JSX.Element {
  const { run, hud, modal, setModal } = props;
  useRun(run);
  const toast = useMailToast(run, hud);
  useBadges(run, hud, props.setBadges);
  const close = (): void => {
    setModal(undefined);
  };
  const active = run.activeAttempts().length;
  const unread = run.unread();
  return (
    <>
      <div class="ww-hud">
        <span class="ww-hud__line">
          {unread > 0 ? `✉ ${String(unread)} unread · check your computer` : "✉ Inbox read"}
        </span>
        <button
          type="button"
          class="play__pause-button"
          onClick={() => {
            setModal({ t: "tasks" });
          }}
        >
          Tasks ({active})
        </button>
      </div>
      {toast ? (
        <div class="ww-toast" role="status">
          {toast}
        </div>
      ) : null}
      {modal?.t === "coworker" ? (
        <CoworkerPanel run={run} coworkerId={modal.id} onClose={close} />
      ) : null}
      {modal?.t === "task" ? <TaskPanel run={run} attemptId={modal.id} onClose={close} /> : null}
      {modal?.t === "tasks" ? (
        <TaskListPanel
          run={run}
          onClose={close}
          onOpen={(id) => {
            setModal({ t: "task", id });
          }}
        />
      ) : null}
    </>
  );
}

function TaskListPanel(props: {
  readonly run: WorkWeekRun;
  readonly onClose: () => void;
  readonly onOpen: (id: string) => void;
}): JSX.Element {
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label="Tasks">
      <div class="computer__screen ww-panel">
        <div class="computer__bar">
          <span>Tasks</span>
          <button type="button" class="computer__button" onClick={props.onClose}>
            Close
          </button>
        </div>
        <div class="ww-panel__body">
          <TasksList run={props.run} onOpen={props.onOpen} />
        </div>
      </div>
    </div>
  );
}

/** Advances the run with the clock and shows "New mail: …" once per delivered message. */
function useMailToast(run: WorkWeekRun, hud: HudState | undefined): string | undefined {
  const [toast, setToast] = useState<string | undefined>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const day = hud?.clock?.day;
  const minute = hud?.clock?.minute;
  useEffect(() => {
    if (day === undefined || minute === undefined) return;
    const fresh = run.advance(day, minute);
    if (fresh.length === 0) return;
    setToast(`New mail: ${fresh.map((m) => m.subject).join(", ")}`);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setToast(undefined);
    }, TOAST_MS);
  }, [day, minute]);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );
  return toast;
}

/** Sends the coworker badges to the 3D view when they change. */
function useBadges(
  run: WorkWeekRun,
  hud: HudState | undefined,
  setBadges: (badges: ReadonlyMap<string, CoworkerBadge | undefined>) => void,
): void {
  const last = useRef("");
  const badges = new Map<string, CoworkerBadge>();
  for (const c of run.files.setup.coworkerPlacements) {
    const kind = run.badge(c.id);
    badges.set(c.id, { kind, label: BADGE_LABEL[kind] });
  }
  const key = [...badges].map(([id, b]) => `${id}:${b.kind}`).join("|");
  useEffect(() => {
    // The 3D view exists once the HUD reports; send again whenever a badge changes.
    if (!hud || key === last.current) return;
    last.current = key;
    setBadges(badges);
  }, [key, hud === undefined]);
}
