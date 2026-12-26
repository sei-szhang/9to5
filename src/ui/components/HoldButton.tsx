import type { ComponentChildren, JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { off } from "../why";

/** How long a {@link HoldButton} has to be held. */
export const HOLD_MS = 1000;

/** How long "Keep holding" stays up after a button was let go too soon. */
const HINT_MS = 1500;

const isHoldKey = (key: string): boolean => key === "Enter" || key === " ";

/** The hold: how far it is, and whether the last one was let go too soon. */
function useHold(onHold: () => void, disabled: boolean) {
  const [progress, setProgress] = useState(0);
  const [early, setEarly] = useState(false);
  const holding = useRef(false);
  const frame = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hint = useRef<ReturnType<typeof setTimeout>>(undefined);
  const act = useRef(onHold);
  act.current = onHold;

  const stop = (): void => {
    holding.current = false;
    clearTimeout(timer.current);
    cancelAnimationFrame(frame.current);
    setProgress(0);
  };
  const release = (): void => {
    if (!holding.current) return;
    stop();
    setEarly(true);
    clearTimeout(hint.current);
    hint.current = setTimeout(() => {
      setEarly(false);
    }, HINT_MS);
  };
  const start = (): void => {
    if (holding.current || disabled) return;
    holding.current = true;
    setEarly(false);
    const from = performance.now();
    // The bar is drawn frame by frame, so that it also fills when animations are turned off.
    const draw = (now: number): void => {
      setProgress(Math.min(1, Math.max(0, (now - from) / HOLD_MS)));
      frame.current = requestAnimationFrame(draw);
    };
    frame.current = requestAnimationFrame(draw);
    timer.current = setTimeout(() => {
      stop();
      act.current();
    }, HOLD_MS);
  };
  useEffect(
    () => () => {
      stop();
      clearTimeout(hint.current);
    },
    [],
  );

  return { progress, early, start, release };
}

/**
 * A button for what cannot be undone: it acts only after being held for one second, by pointer,
 * touch, Space or Enter, while a bar fills it from left to right. Letting go earlier does nothing.
 */
export function HoldButton(props: {
  readonly onHold: () => void;
  readonly class?: string;
  readonly disabled?: boolean;
  /** Why the button is off: it shows grayed, and says so when pressed. */
  readonly why?: string | false | undefined;
  readonly "aria-label"?: string;
  readonly children: ComponentChildren;
}): JSX.Element {
  const { progress, early, start, release } = useHold(
    props.onHold,
    Boolean(props.why) || props.disabled === true,
  );
  return (
    <button
      type="button"
      class={`ui-hold ${props.class ?? "ui-button"}`}
      disabled={!props.why && props.disabled}
      aria-label={props["aria-label"]}
      aria-description="Hold for 1 second"
      title="Hold for 1 second"
      {...off(props.why)}
      data-holding={progress > 0 ? "true" : undefined}
      onPointerDown={(e) => {
        if (e.button === 0) start();
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onPointerMove={(e) => {
        // A finger stays captured by the button it went down on, so leaving it is checked here.
        const box = e.currentTarget.getBoundingClientRect();
        const out =
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom;
        if (out) release();
      }}
      onKeyDown={(e) => {
        // An off button lets the key become a click, which shows why.
        if (!isHoldKey(e.key) || props.why) return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) start();
      }}
      onKeyUp={(e) => {
        if (!isHoldKey(e.key)) return;
        e.preventDefault();
        release();
      }}
      onBlur={release}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
    >
      <span
        class="ui-hold__fill"
        aria-hidden="true"
        style={{ width: `${String(progress * 100)}%` }}
      />
      <span class="ui-hold__label" style={{ visibility: early ? "hidden" : "visible" }}>
        {props.children}
      </span>
      {early ? (
        <span class="ui-hold__hint" aria-live="polite">
          Hold
        </span>
      ) : null}
    </button>
  );
}
