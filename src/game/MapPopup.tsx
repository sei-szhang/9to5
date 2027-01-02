import type { JSX } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Vec2 } from "../core";
import { Button, CloseButton, dismissPopover } from "../ui";
import { isKey } from "./keybindings";
import type { MapCommand, MapInfo } from "./map-info";

/** Gap between the picked point and the popup, CSS pixels. */
const GAP_PX = 14;

/**
 * The info popup of a point of interest on the full-floor map (SCR-230): beside the point on a
 * wide screen, docked at the far edge of the map on a narrow one (`styles/map.css`). Esc closes it before
 * it closes the map.
 */
export function MapPopup(props: {
  readonly info: MapInfo;
  /** The picked point in CSS pixels of the map frame. */
  readonly anchor: () => Vec2;
  readonly onCommand: (command: MapCommand) => void;
  readonly onClose: () => void;
}): JSX.Element {
  const { info } = props;
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<Vec2>([0, 0]);
  const close = useRef(props.onClose);
  close.current = props.onClose;
  // Keeps the popup inside the map frame, flipping to the other side of the point at an edge.
  useLayoutEffect(() => {
    const el = box.current;
    const frame = el?.parentElement;
    if (!el || !frame) return;
    const [x, y] = props.anchor();
    const fit = (p: number, size: number, room: number): number =>
      Math.round(
        Math.max(0, p + GAP_PX + size <= room ? p + GAP_PX : Math.min(p - GAP_PX, room) - size),
      );
    // Docked on a narrow screen: at the edge away from the point, so it stays in view.
    el.dataset.dock = y > frame.clientHeight / 2 ? "top" : "bottom";
    const next: Vec2 = [
      fit(x, el.offsetWidth, frame.clientWidth),
      fit(y, el.offsetHeight, frame.clientHeight),
    ];
    if (next[0] !== at[0] || next[1] !== at[1]) setAt(next);
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!isKey(e, "cancel")) return;
      e.stopPropagation();
      if (!dismissPopover()) close.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
    };
  }, []);
  return (
    <div
      ref={box}
      class="play__map-popup"
      role="dialog"
      aria-label={info.title}
      style={{ left: `${String(at[0])}px`, top: `${String(at[1])}px` }}
    >
      <div class="dialog-head">
        <h3 class="play__menu-title">{info.title}</h3>
        <CloseButton onClose={props.onClose} />
      </div>
      <ul class="play__menu-lines">
        {info.lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div class="play__menu-actions">
        {info.commands.map((c, i) => (
          <Button
            key={c.id}
            variant={i === 0 ? "primary" : "secondary"}
            why={c.disabled && (c.why ?? "Not available now.")}
            ticks={c.ticks === true}
            onClick={() => {
              props.onCommand(c);
            }}
          >
            {c.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
