import { useMemo } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";

/**
 * Whether an invitation waits that the player has not looked at: not answered, its mail not opened
 * and the calendar not opened since it came (SCR-1031).
 */
export function newMeetingIds(run: WorkWeekRun, seen: ReadonlySet<string>): string[] {
  const read = new Set(run.inbox.filter((m) => m.read).map((m) => m.meetingId));
  return run
    .invitations()
    .map((e) => e.meeting.id)
    .filter((id) => !seen.has(id) && !read.has(id));
}

/** {@link newMeetingIds} for the Play screen; `calendarOpen` counts as looking at all of them. */
export function useNewMeetings(run: WorkWeekRun | undefined, calendarOpen: boolean): boolean {
  const seen = useMemo(() => new Set<string>(), [run]);
  if (!run) return false;
  const fresh = newMeetingIds(run, seen);
  if (calendarOpen) for (const id of fresh) seen.add(id);
  return !calendarOpen && fresh.length > 0;
}
