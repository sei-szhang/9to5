// Which Work Week window is open.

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
  /** "Leave Work", asked at a door out of the building (SCR-2591). */
  | { readonly t: "leave" }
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
