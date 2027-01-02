import { useEffect, useRef } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";
import { MeetingRoomWatcher } from "../../workweek";
import type { HudState } from "../session/types";
import type { ChatSpot } from "../chat";
import { type WorkWeekModal, isMenuModal } from "./modal";

/**
 * Offers to join a starting meeting once each time the player is in its room (status turns
 * "starting" while there, or the player walks in during it). Waits while another panel is open,
 * except one of the Menu's windows, whose place it takes (SCR-2360).
 */
export function useJoinPrompt(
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
