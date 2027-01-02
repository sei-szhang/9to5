import { dismissPopover } from "../ui";
import { closeLocked, overlayEsc } from "./close-lock";
import { isKey } from "./keybindings";
import { createContext } from "preact";
import { useContext, useEffect, useReducer, useRef, useState } from "preact/hooks";
import type { WorkWeekRun } from "../workweek";

/** Re-renders the caller whenever the run changes. */
export function useRun(run: WorkWeekRun | undefined): void {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(
    () =>
      run?.subscribe(() => {
        bump(undefined);
      }),
    [run],
  );
}

/**
 * Re-renders the caller as the run's clock passes each game minute, for countdowns: the run
 * itself only reports changes when there is news.
 */
export function useRunMinute(run: WorkWeekRun | undefined): void {
  const [, setMinute] = useState(0);
  useEffect(() => {
    if (!run) return undefined;
    const timer = window.setInterval(() => {
      setMinute(Math.floor(run.now));
    }, 250);
    return () => {
      window.clearInterval(timer);
    };
  }, [run]);
}

/** True while the game menu is open on top of a panel: the panel shows but takes no input. */
export const PausedContext = createContext(false);

/**
 * Captures keys while a panel is open (typing never moves the player); Esc closes it. While the
 * game menu is on top of the panel it lets every key through to the menu.
 */
export function useModalKeys(onClose: () => void): void {
  const close = useRef(onClose);
  close.current = onClose;
  const paused = useRef(false);
  paused.current = useContext(PausedContext);
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (paused.current) return;
      // Space or Enter held on a hold button has to reach it.
      const hold = e.target instanceof Element && e.target.closest(".ui-hold") !== null;
      if (hold && (e.key === "Enter" || e.key === " ")) return;
      e.stopImmediatePropagation();
      if (!isKey(e, "cancel")) return;
      if (dismissPopover()) return;
      if (overlayEsc.current) overlayEsc.current();
      else if (!closeLocked()) close.current();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      releaseFocus();
    };
  }, []);
}

/**
 * Gives the keys back to the page when a panel closes: a button clicked in the panel (e.g. the
 * Calendar's Week) can keep focus as it is removed, and Chrome may then send the next key press (G for
 * Settings) to that detached button, where no window hotkey sees it (SCR-140).
 */
export function releaseFocus(): void {
  const a = document.activeElement;
  if (
    a instanceof HTMLElement &&
    a !== document.body &&
    (!a.isConnected || a.closest('[role="dialog"]'))
  )
    a.blur();
}
