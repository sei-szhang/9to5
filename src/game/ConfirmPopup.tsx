import type { ComponentChildren, JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import { overlayEsc } from "./close-lock";

/**
 * A yes or no over whatever is open, asked before auto play or a hint is used; Esc cancels
 * (SCR-1783, SCR-1951).
 */
export function ConfirmPopup(props: {
  readonly label: string;
  readonly children: ComponentChildren;
  /** The button that goes ahead. */
  readonly confirm: string;
  readonly testId: string;
  /** The way back's words. */
  readonly cancel?: string;
  /** What goes ahead cannot be undone: its button is red. */
  readonly danger?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}): JSX.Element {
  const cancel = useRef(props.onCancel);
  cancel.current = props.onCancel;
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const under = overlayEsc.current;
    const esc = (): void => {
      cancel.current();
    };
    overlayEsc.current = esc;
    button.current?.focus();
    return () => {
      // The window below, if it had taken Esc, takes it back.
      if (overlayEsc.current === esc) overlayEsc.current = under;
    };
  }, []);
  return (
    <div class="ww-hintpop">
      <div class="ww-hintpop__card" role="alertdialog" aria-label={props.label}>
        <p>{props.children}</p>
        <button
          ref={button}
          type="button"
          class={`computer__button ${props.danger ? "ui-button--danger" : "ww-offer__accept"}`}
          data-testid={props.testId}
          onClick={props.onConfirm}
        >
          {props.confirm}
        </button>{" "}
        <button type="button" class="computer__button" onClick={props.onCancel}>
          {props.cancel ?? "Cancel"}
        </button>
      </div>
    </div>
  );
}
