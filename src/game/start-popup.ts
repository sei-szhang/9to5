import { useLayoutEffect, useRef } from "preact/hooks";
import { isKey } from "./keybindings";

/**
 * Calls `done` once the running session has drawn its first frame and it is on screen, which takes
 * a while (its shaders compile then). Returns how to cancel.
 */
export function afterFirstFrame(done: () => void): () => void {
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(done);
  });
  return () => {
    cancelAnimationFrame(frame);
  };
}

/** The minute a workday starts at, 9:00. */
const DAY_START = 9 * 60;

/**
 * True once a start popup may show (SCR-1500): the 3D office is drawn and, for the popup of a later
 * or reloaded `day`, the clock has reached that morning and the night's fade is over.
 */
export function startPopupReady(
  drawn: boolean,
  day: number | undefined,
  clock: { readonly day: number; readonly minute: number } | undefined,
  fade: number | undefined,
): boolean {
  if (!drawn) return false;
  if (day === undefined) return true;
  return clock?.day === day && clock.minute === DAY_START && (fade ?? 0) === 0;
}

/**
 * Keys of the popup that starts a run or a day (SCR-860). Esc closes it; every other key stops
 * here, so no hotkey moves the player or opens a window behind it. The focus goes to the dialog,
 * not its button, so Enter does not press it by accident.
 */
export function useStartPopupKeys(onClose: () => void): { current: HTMLDivElement | null } {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // A layout effect: the keys are taken as soon as the popup is on screen. A plain effect waits
  // for the next frame, and an Esc pressed before that was lost.
  useLayoutEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent): void => {
      e.stopImmediatePropagation();
      if (isKey(e, "cancel")) {
        e.preventDefault();
        close.current();
      } else if (e.code === "Tab") {
        // The focus stays in the popup, going round its buttons and switch.
        e.preventDefault();
        const stops = [...(dialog.current?.querySelectorAll<HTMLElement>("input, button") ?? [])];
        const at = stops.indexOf(document.activeElement as HTMLElement);
        const step = e.shiftKey ? -1 : 1;
        stops[at < 0 ? 0 : (at + step + stops.length) % stops.length]?.focus();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return dialog;
}
