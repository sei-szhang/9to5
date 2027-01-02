import type { ComponentChildren, JSX } from "preact";
import { useLayoutEffect, useRef } from "preact/hooks";
import type { WorkWeekRun } from "../../workweek";
import { CloseButton, HoldButton } from "../../ui";
import { Character } from "../Character";
import { overlayEsc, useCloseLock } from "../close-lock";
import { useStage } from "../dock/stage";
import { useModalKeys } from "../ww-hooks";

/** What every kind of question is given: `id` is the coworker, attempt or meeting. */
export interface ViewProps {
  readonly run: WorkWeekRun;
  readonly id: string;
  readonly onClose: () => void;
}

/**
 * The window. `onAbandon` is offered while there is something to give up; `onClose` only once
 * there is not.
 */
export function Frame(props: {
  readonly title: string;
  readonly theme: "person" | "task";
  /** The dialog's accessible name, where the title alone does not say which. */
  readonly label?: string;
  readonly kind?: "conversation" | undefined;
  readonly onAbandon?: (() => void) | undefined;
  readonly onClose?: (() => void) | undefined;
  readonly children: ComponentChildren;
}): JSX.Element {
  const close = useRef(props.onClose);
  close.current = props.onClose;
  useCloseLock(true);
  useModalKeys(() => undefined);
  const inStrip = useStage(props.onAbandon);
  useLayoutEffect(() => {
    const esc = (): void => close.current?.();
    overlayEsc.current = esc;
    return () => {
      if (overlayEsc.current === esc) overlayEsc.current = undefined;
    };
  }, []);
  return (
    <div
      class="computer ww-question"
      role="dialog"
      aria-modal="true"
      aria-label={props.label ?? props.title}
      data-testid="question-dialog"
    >
      <div
        class={`computer__screen computer__screen--${props.theme} ww-panel${props.kind ? ` ww-panel--${props.kind}` : ""}`}
      >
        <div class="computer__bar">
          <span>{props.title}</span>
          <span class="computer__bar-actions">
            {props.onAbandon && !inStrip ? (
              <HoldButton class="computer__button ui-button--danger" onHold={props.onAbandon}>
                Abandon
              </HoldButton>
            ) : null}
            {props.onClose ? <CloseButton onClose={props.onClose} /> : null}
          </span>
        </div>
        <div class="ww-panel__body">{props.children}</div>
      </div>
    </div>
  );
}

/** Who the question is from, under a title that says what kind of talk it is (SCR-1562). */
export function WithWho({ run, id }: { readonly run: WorkWeekRun; readonly id: string }) {
  const view = run.view(id);
  if (!view) return null;
  return (
    <p class="ww-question__who">
      <Character look={view.look} size={40} label={`Portrait of ${view.name}`} />
      <strong>{view.name}</strong>
    </p>
  );
}

/** The button that leaves an answered question. */
export function Continue(props: {
  readonly onClick: () => void;
  readonly label?: string;
}): JSX.Element {
  return (
    <p>
      <button
        type="button"
        class="computer__button ww-offer__accept"
        data-testid="question-continue"
        onClick={props.onClick}
      >
        {props.label ?? "Continue"}
      </button>
    </p>
  );
}
