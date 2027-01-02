import type { JSX } from "preact";
import { createPortal } from "preact/compat";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { CloseButton } from "./CloseButton";
import "./zoom.css";

/** The closer of the open zoom, if any. */
let closeOpen: (() => void) | undefined;

// Added when this module loads, so it runs before the key handlers of any window or panel: while a
// picture is zoomed, keys reach nothing behind it, and Esc closes the zoom alone.
if (typeof window !== "undefined") {
  window.addEventListener(
    "keydown",
    (e) => {
      if (!closeOpen) return;
      e.stopImmediatePropagation();
      if (e.key === "Escape") closeOpen();
    },
    { capture: true },
  );
}

/** How far a tap zooms in, and the furthest a pinch goes. */
const TAP_SCALE = 2.5;
const MAX_SCALE = 5;

/**
 * A picture that carries information (a screenshot, a diagram, a picture to read): click or tap it
 * to fill the screen with it, tap again or pinch to look closer. `class` styles the button that
 * holds the picture in the page.
 */
export function ZoomImage(props: {
  readonly src: string;
  readonly alt: string;
  readonly class?: string;
  readonly imageClass?: string;
  /** Show a magnifier button beside the picture, for players who don't think to tap it. */
  readonly button?: boolean;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const picture = (
    <button
      type="button"
      class={props.class === undefined ? "ui-zoom" : `ui-zoom ${props.class}`}
      title="Show larger"
      onClick={() => {
        setOpen(true);
      }}
    >
      <img class={props.imageClass} src={props.src} alt={props.alt} />
    </button>
  );
  return (
    <>
      {props.button ? (
        <div class="ui-zoom-row">
          {picture}
          <button
            type="button"
            class="ui-button ui-zoom-row__button"
            aria-label="Zoom picture"
            title="Zoom picture"
            onClick={() => {
              setOpen(true);
            }}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path
                d="M10 4a6 6 0 104 10.5l5 5M7 10h6M10 7v6"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>
      ) : (
        picture
      )}
      {open
        ? createPortal(
            <ZoomView
              src={props.src}
              alt={props.alt}
              onClose={() => {
                setOpen(false);
              }}
            />,
            document.body,
          )
        : null}
    </>
  );
}

/** A point of the view, and the share of the zoomed picture that should stay under it. */
interface Anchor {
  readonly x: number;
  readonly y: number;
  readonly atX: number;
  readonly atY: number;
}

/** Two fingers on the view zoom it, and the page behind stays as it is. */
function usePinch(
  view: { readonly current: HTMLDivElement | null },
  scaleNow: { readonly current: number },
  zoom: (next: number, clientX: number, clientY: number) => void,
): void {
  const act = useRef(zoom);
  act.current = zoom;
  useEffect(() => {
    const el = view.current;
    if (!el) return undefined;
    let start: { readonly gap: number; readonly scale: number } | undefined;
    const move = (e: TouchEvent): void => {
      const [a, b] = [e.touches[0], e.touches[1]];
      if (!a || !b) {
        start = undefined;
        return;
      }
      e.preventDefault();
      const gap = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      start ??= { gap, scale: scaleNow.current };
      act.current(
        (start.scale * gap) / start.gap,
        (a.clientX + b.clientX) / 2,
        (a.clientY + b.clientY) / 2,
      );
    };
    const end = (): void => {
      start = undefined;
    };
    el.addEventListener("touchmove", move, { passive: false });
    el.addEventListener("touchend", end);
    return () => {
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
    };
  }, [view, scaleNow]);
}

function ZoomView(props: {
  readonly src: string;
  readonly alt: string;
  readonly onClose: () => void;
}): JSX.Element {
  const view = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const anchor = useRef<Anchor>(undefined);
  const [scale, setScale] = useState(1);
  const scaleNow = useRef(scale);
  scaleNow.current = scale;
  const close = useRef(props.onClose);
  close.current = props.onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeOpen = () => {
      close.current();
    };
    root.current?.querySelector("button")?.focus({ preventScroll: true });
    return () => {
      closeOpen = undefined;
      previous?.focus({ preventScroll: true });
    };
  }, []);

  /** Zooms to `next`, keeping what is under the screen point in place. */
  const zoom = (next: number, clientX: number, clientY: number): void => {
    const el = view.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    const x = clientX - box.left;
    const y = clientY - box.top;
    anchor.current = {
      x,
      y,
      atX: (el.scrollLeft + x) / el.scrollWidth,
      atY: (el.scrollTop + y) / el.scrollHeight,
    };
    setScale(Math.min(MAX_SCALE, Math.max(1, next)));
  };

  useLayoutEffect(() => {
    const el = view.current;
    const a = anchor.current;
    if (!el || !a) return;
    el.scrollLeft = a.atX * el.scrollWidth - a.x;
    el.scrollTop = a.atY * el.scrollHeight - a.y;
  }, [scale]);

  usePinch(view, scaleNow, zoom);

  const size = `${String(scale * 100)}%`;
  return (
    <div
      ref={root}
      class="ui-zoom-view"
      role="dialog"
      aria-modal="true"
      aria-label={props.alt || "Picture"}
    >
      <div ref={view} class="ui-zoom-view__scroll">
        <img
          src={props.src}
          alt={props.alt}
          style={{ width: size, height: size }}
          class={scale > 1 ? "ui-zoom-view__in" : undefined}
          onClick={(e) => {
            zoom(scale > 1 ? 1 : TAP_SCALE, e.clientX, e.clientY);
          }}
        />
      </div>
      <CloseButton onClose={props.onClose} />
    </div>
  );
}
