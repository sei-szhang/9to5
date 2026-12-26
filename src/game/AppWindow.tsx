import type { ComponentChildren, JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { CloseButton, dismissPopover } from "../ui";
import { isKey } from "./keybindings";
import { releaseFocus } from "./ww-hooks";

/**
 * The frame of the Map and Me windows (SCR-1000): the same title bar and border as Tasks, Calendar
 * and Directory, around a body that follows the light or dark theme. The in-game Menu and the
 * computer's apps both show these windows.
 */
export function AppWindow(props: {
  readonly title: string;
  /** The dialog's accessible name. */
  readonly label: string;
  readonly class: string;
  readonly onClose: () => void;
  readonly children: ComponentChildren;
}): JSX.Element {
  return (
    <div class="computer" role="dialog" aria-modal="true" aria-label={props.label}>
      <div class={`computer__screen computer__screen--task app-window ${props.class}`}>
        <div class="computer__bar">
          <span>{props.title}</span>
          <CloseButton onClose={props.onClose} autoFocus />
        </div>
        {props.children}
      </div>
    </div>
  );
}

/**
 * The keys of a window opened as a computer app: Esc goes back to the computer, Enter still works in
 * a field, and nothing else reaches the game behind.
 */
export function AppKeys(props: {
  readonly onClose: () => void;
  readonly children: ComponentChildren;
}): JSX.Element {
  const close = useRef(props.onClose);
  close.current = props.onClose;
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Enter" && e.target instanceof HTMLInputElement) return;
      e.stopImmediatePropagation();
      if (isKey(e, "cancel") && !dismissPopover()) close.current();
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      releaseFocus();
    };
  }, []);
  return <>{props.children}</>;
}
