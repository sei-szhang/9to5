import { useEffect, useRef } from "preact/hooks";
import { isKey } from "./keybindings";

/**
 * Keys of the popup that starts a run or a day (SCR-860). Esc closes it; every other key stops
 * here, so no hotkey moves the player or opens a window behind it. The focus goes to the dialog,
 * not its button, so Enter does not press it by accident.
 */
export function useStartPopupKeys(onClose: () => void): { current: HTMLDivElement | null } {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    dialog.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent): void => {
      e.stopImmediatePropagation();
      if (isKey(e, "cancel")) {
        e.preventDefault();
        close.current();
      } else if (e.code === "Tab") {
        // The focus stays in the popup.
        e.preventDefault();
        dialog.current?.querySelector("button")?.focus();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, []);
  return dialog;
}
