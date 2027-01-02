import type { ComponentChildren, JSX } from "preact";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { off } from "../../ui";
import { closeLocked, overlayEsc, useCloseLocked } from "../close-lock";
import { isKey } from "../keybindings";
import { releaseSticks } from "../touch-controls";
import { PausedContext, releaseFocus } from "../ww-hooks";
import { Speech } from "./Speech";
import { stageOpen, useDockStrip } from "./stage";

/** One choice of the panel's menu. */
export interface DockOption {
  readonly label: string;
  /** A short note beside it: a reward, a count, a task's name. */
  readonly tag?: ComponentChildren;
  readonly testId?: string | undefined;
  /** Why it cannot be chosen now. */
  readonly off?: string | undefined;
  /** While off, it does not count as a choice: a click anywhere still leaves (SCR-2670). */
  readonly passive?: boolean | undefined;
  readonly onPick: () => void;
}

/** What the panel shows and offers. */
export interface DockProps {
  /** The dialog's accessible name. */
  readonly label: string;
  /** Who or what this is: the headshot or the object's picture. */
  readonly picture: ComponentChildren;
  readonly name: string;
  readonly under?: ComponentChildren;
  readonly testId?: string | undefined;
  /** A small line over the speech: a job and a personality, a kind of game. */
  readonly role?: ComponentChildren;
  readonly line: string;
  readonly children?: ComponentChildren;
  readonly options: readonly DockOption[];
  /** Short notes that rise from the picture and fade: what an answer gained. */
  readonly floats?: ComponentChildren;
  /** The picture cheers or slumps, once for each `n` (SCR-2300). */
  readonly reaction?: { readonly kind: "cheer" | "slump"; readonly n: number } | undefined;
  readonly leave?: string | undefined;
  /** The panel has no way out: no leave choice, and Esc does nothing (SCR-2460). */
  readonly stay?: boolean | undefined;
  readonly onClose: () => void;
}

/** Esc leaves, unless something under way holds the panel open or it has no way out. */
function leave(props: DockProps): void {
  if (!closeLocked() && !props.stay) props.onClose();
}

/**
 * With nothing to choose but leaving, a click or tap anywhere leaves. Only a press that began on
 * the panel or its backdrop counts, so the tap that opened it cannot close it again.
 */
function useClickAway(props: DockProps, strip: boolean) {
  const pressed = useRef(false);
  const idle = props.options.every((o) => o.passive && o.off !== undefined) && !strip;
  return {
    onPointerDown: () => {
      pressed.current = idle;
    },
    onClick: (e: Event) => {
      // A press on a locked choice reads it; it does not leave.
      const on = e.target instanceof Element && e.target.closest('[aria-disabled="true"]');
      const meant = pressed.current && idle && !on;
      pressed.current = false;
      if (meant) leave(props);
    },
  };
}

/** One key press at the panel; no other listener gets it. */
function panelKey(
  e: KeyboardEvent,
  panel: { readonly props: DockProps; readonly skip: () => void },
): void {
  const on = e.target instanceof Element ? e.target.closest("button, a, input") : null;
  // Enter or Space on a focused button presses it.
  if (on && (e.key === "Enter" || e.key === " ")) return;
  e.stopImmediatePropagation();
  if (isKey(e, "cancel")) {
    if (overlayEsc.current) overlayEsc.current();
    else leave(panel.props);
    return;
  }
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === " ") {
    e.preventDefault();
    panel.skip();
    return;
  }
  const option = panel.props.options[Number(e.key) - 1];
  if (option && option.off === undefined) option.onPick();
}

/**
 * The keys of the panel: 1 to 9 choose, Space shows the rest of the line, Esc leaves. A window
 * above the panel has the keys while it is open.
 */
function useDockKeys(props: DockProps, skip: () => void): void {
  const latest = useRef({ props, skip });
  latest.current = { props, skip };
  const paused = useRef(false);
  paused.current = useContext(PausedContext);
  useLayoutEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!paused.current && !stageOpen()) panelKey(e, latest.current);
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      releaseFocus();
    };
  }, []);
}

/** Tells the windows above how tall the panel stands, so that they end over it. */
function useDockHeight(): { current: HTMLDivElement | null } {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const app = el?.closest<HTMLElement>(".app");
    if (!el || !app || typeof ResizeObserver !== "function") return undefined;
    const measure = (): void => {
      const gap = 6;
      app.style.setProperty("--dock-h", `${String(el.getBoundingClientRect().height + gap)}px`);
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    measure();
    return () => {
      sizes.disconnect();
      app.style.removeProperty("--dock-h");
    };
  }, []);
  return ref;
}

/**
 * The interaction panel (SCR-1880): above the time bar, the picture on the left, what is said in
 * the middle and the choices on the right. Under an open window it is a slim strip.
 */
export function Dock(props: DockProps): JSX.Element {
  const [skip, setSkip] = useState(0);
  useDockKeys(props, () => {
    setSkip((n) => n + 1);
  });
  const strip = useDockStrip();
  const locked = useCloseLocked();
  const ref = useDockHeight();
  const away = useClickAway(props, strip);
  // What was focused before the panel opened gives the keys back to it.
  // A thumb still on the joystick as the panel opens must not leave the player walking.
  useEffect(() => {
    releaseFocus();
    releaseSticks();
  }, []);
  return (
    <>
      <div class="dock__backdrop" {...away} />
      <div
        {...away}
        ref={ref}
        class={`dock${strip ? " dock--strip" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={props.label}
        data-testid="dock"
      >
        <div class="dock__card dock__who" data-testid={props.testId}>
          <div
            key={props.reaction?.n ?? 0}
            class={`dock__picture${props.reaction ? ` is-${props.reaction.kind}` : ""}`}
          >
            {props.picture}
          </div>
          <strong class="dock__name">{props.name}</strong>
          {props.under}
          <div class="dock__floats">{props.floats}</div>
        </div>
        <div class="dock__card dock__talk">
          <div class="dock__role">{props.role}</div>
          <Speech line={props.line} skip={skip} />
          <div class="dock__more">{props.children}</div>
        </div>
        {strip ? null : (
          <div class="dock__card dock__menu">
            {props.options.map((o, i) => (
              <button
                key={o.testId ?? o.label}
                type="button"
                class="dock__option"
                data-testid={o.testId}
                {...off(o.off)}
                onClick={() => {
                  if (o.off === undefined) o.onPick();
                }}
              >
                <kbd>{i + 1}</kbd>
                <span class="dock__label">{o.label}</span>
                {o.tag === undefined ? null : <em class="dock__tag">{o.tag}</em>}
              </button>
            ))}
            {locked || props.stay ? null : (
              <button type="button" class="dock__option" onClick={props.onClose}>
                <kbd>Esc</kbd>
                <span class="dock__label">{props.leave ?? "Goodbye"}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}
