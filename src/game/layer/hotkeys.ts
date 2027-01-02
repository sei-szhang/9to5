import { closeLocked, overlayEsc } from "../close-lock";
import { isKey, type KeyAction } from "../keybindings";
import { useEffect, useRef } from "preact/hooks";
import { dismissPopover } from "../../ui";
import { type WorkWeekModal, isMeetingModal } from "./modal";

/** True for a key that opens or closes one of the Menu's windows, outside a text field. */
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

/**
 * T opens the task list, C the calendar and R the Directory; each closes any open Work Week
 * panel (typing in a field is exempt).
 */
export function useTasksHotkey(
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
