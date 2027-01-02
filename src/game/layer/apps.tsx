import type { WorkWeekRun } from "../../workweek";
import { COMPUTER_WORDS } from "../../workweek";
import { InboxApp } from "../tasks/InboxApp";
import { LeaveWorkApp } from "../LeaveWork";
import type { ComputerApp } from "../ComputerScreen";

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
