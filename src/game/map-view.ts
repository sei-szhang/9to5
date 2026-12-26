/** Pinch and drag on the full map, and the zoom a phone's map opens at (SCR-1590). */
import type { TargetedPointerEvent, TargetedWheelEvent } from "preact";
import { useRef, useState } from "preact/hooks";
import type { Vec2 } from "../core";
import type { MinimapTransform } from "../render";
import type { FloorModel } from "../world";
import { moveView, openZoom, viewPlan, type PlanView } from "./floor-map";

/** The phone layout's screens, as in compact.css. */
const PHONE = "(max-width: 40rem), (max-height: 30rem)";
/** A finger that moves less than this (CSS pixels) is a tap. */
const DRAG_PX = 8;

/** The map's view as the canvas loop reads it, and the gestures that change it. */
export interface MapViewing {
  /** The transform for a canvas of this size. */
  readonly transformFor: (width: number, height: number) => MinimapTransform;
  /** Counts up whenever the view changed, so the base layer is drawn again. */
  readonly version: { current: number };
  /** How far in the view is; 1 is the whole floor. */
  readonly zoom: number;
  /** Zooms about the middle of the frame (the slider). */
  readonly zoomTo: (zoom: number) => void;
  /** Zooms about the pointer. */
  readonly onWheel: (e: TargetedWheelEvent<HTMLCanvasElement>) => void;
  /** Shows the whole floor: the reset button and a room search. */
  readonly showAll: () => void;
  readonly gestures: {
    readonly onPointerDown: (e: TargetedPointerEvent<HTMLCanvasElement>) => void;
    readonly onPointerMove: (e: TargetedPointerEvent<HTMLCanvasElement>) => void;
    readonly onPointerUp: (e: TargetedPointerEvent<HTMLCanvasElement>) => void;
    readonly onPointerCancel: (e: TargetedPointerEvent<HTMLCanvasElement>) => void;
  };
  /** True when the gesture that just ended was a drag or pinch, not a tap. */
  readonly dragged: () => boolean;
}

interface Held {
  floorId: string;
  /** Undefined until the canvas has a size. */
  view: PlanView | undefined;
  last: MinimapTransform | undefined;
  size: Vec2;
}

/** A pointer's position in the element's own pixels; the UI scale zooms what is on screen. */
export function localPoint(el: HTMLElement, e: MouseEvent): [number, number] {
  const rect = el.getBoundingClientRect();
  const k = el.clientWidth / Math.max(rect.width, 1);
  return [(e.clientX - rect.left) * k, (e.clientY - rect.top) * k];
}

/** Zoom and position of the map; each floor starts over, around the player when they are on it. */
export function useMapView(
  model: FloorModel,
  player: () => { readonly floorId: string; readonly pos: Vec2 },
  discovered: boolean,
  onDrag: () => void,
): MapViewing {
  const [phone] = useState(() => window.matchMedia(PHONE).matches);
  const [zoom, setZoom] = useState(1);
  const version = useRef(0);
  const held = useRef<Held>({ floorId: "", view: undefined, last: undefined, size: [1, 1] });
  if (held.current.floorId !== model.floorId) {
    held.current = { floorId: model.floorId, view: undefined, last: undefined, size: [1, 1] };
  }

  const opening = (width: number, height: number): PlanView => {
    const at = player();
    const middle = viewPlan(model, width, height, { zoom: 1, center: [0, 0] }).view.center;
    return {
      zoom: phone && discovered ? openZoom(model, width, height) : 1,
      center: at.floorId === model.floorId ? at.pos : middle,
    };
  };
  const apply = (view: PlanView): MinimapTransform => {
    const [width, height] = held.current.size;
    const next = viewPlan(model, width, height, view);
    held.current.view = next.view;
    held.current.last = next.t;
    version.current += 1;
    setZoom(next.view.zoom);
    return next.t;
  };
  const gestures = useGestures((at, factor, drag) => {
    const { view, last, size } = held.current;
    if (!view || !last) return;
    apply(moveView(last, size[0], size[1], view, at, factor, drag));
    onDrag();
  });

  return {
    transformFor: (width, height) => {
      held.current.size = [width, height];
      return apply(held.current.view ?? opening(width, height));
    },
    version,
    zoom,
    zoomTo: (next) => {
      const view = held.current.view;
      if (!view) return;
      apply({ ...view, zoom: next });
      onDrag();
    },
    onWheel: (e) => {
      const { view, last, size } = held.current;
      if (!view || !last) return;
      e.preventDefault();
      // A trackpad pinch arrives as a wheel with Ctrl and small steps; some wheels count lines.
      const step = e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (e.ctrlKey ? 0.01 : 0.0015);
      const at = localPoint(e.currentTarget, e);
      apply(moveView(last, size[0], size[1], view, at, Math.exp(-step), [0, 0]));
      onDrag();
    },
    showAll: () => {
      if (held.current.view) apply({ ...held.current.view, zoom: 1 });
    },
    ...gestures,
  };
}

/** Turns one finger or mouse drag into a pan, and two fingers into a zoom. */
function useGestures(
  move: (at: Vec2, factor: number, drag: Vec2) => void,
): Pick<MapViewing, "gestures" | "dragged"> {
  const down = useRef(new Map<number, { start: Vec2; at: Vec2 }>());
  const dragging = useRef(false);
  const end = (e: TargetedPointerEvent<HTMLCanvasElement>): void => {
    down.current.delete(e.pointerId);
  };
  return {
    dragged: () => dragging.current,
    gestures: {
      onPointerDown: (e) => {
        if (down.current.size === 0) dragging.current = false;
        const at = localPoint(e.currentTarget, e);
        down.current.set(e.pointerId, { start: at, at });
        if (down.current.size > 1) dragging.current = true;
      },
      onPointerMove: (e) => {
        const p = down.current.get(e.pointerId);
        if (!p) return;
        const at = localPoint(e.currentTarget, e);
        const far = Math.hypot(at[0] - p.start[0], at[1] - p.start[1]) > DRAG_PX;
        if (!dragging.current && !far) return;
        dragging.current = true;
        const other = [...down.current].find(([id]) => id !== e.pointerId)?.[1];
        const from = p.at;
        p.at = at;
        if (!other) {
          move(at, 1, [at[0] - from[0], at[1] - from[1]]);
          return;
        }
        const before = Math.hypot(from[0] - other.at[0], from[1] - other.at[1]);
        const after = Math.hypot(at[0] - other.at[0], at[1] - other.at[1]);
        const mid: Vec2 = [(from[0] + other.at[0]) / 2, (from[1] + other.at[1]) / 2];
        move(mid, after / Math.max(before, 1), [(at[0] - from[0]) / 2, (at[1] - from[1]) / 2]);
      },
      onPointerUp: end,
      onPointerCancel: end,
    },
  };
}
