import type { SpawnPoint } from "../world";
import type { RoomEntrance, WorkWeekRun } from "../workweek";

/** What the teleport needs from the game: the spot by a door, and a way to move there. */
export interface MeetingMover {
  entranceSpot(entrance: RoomEntrance): SpawnPoint | undefined;
  teleportTo(spot: SpawnPoint): void;
}

/**
 * The calendar teleport (SCR-140): checks the run's rule (starting, once per meeting), finds the
 * spot outside the room's door and moves the player there. Returns an error text, or undefined.
 */
export function teleportToMeeting(
  run: WorkWeekRun,
  session: MeetingMover | undefined,
  meetingId: string,
): string | undefined {
  const check = run.canTeleport(meetingId);
  if (!check.ok) return check.message;
  const spot = session?.entranceSpot(check.meeting);
  if (!spot) return "There is no free spot by that room's door.";
  run.teleport(meetingId);
  session?.teleportTo(spot);
  return undefined;
}
