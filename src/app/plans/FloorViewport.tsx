import type { JSX, SVGAttributes } from "preact";
import { useRef } from "preact/hooks";
import type { Blueprint, PlanFloor } from "../../plan";
import { FloorSvg } from "./FloorSvg";
import {
  boxOf,
  floorPoints,
  pixelsPerMeter,
  planPoint,
  spaceAt,
  zoomBox,
  type Box,
} from "./plan-geometry";

type P = readonly [number, number];
type Change = (box: Box) => Box;

/** A press that moves further than this (screen pixels) is a drag, not a click. */
const DRAG_PX = 6;
/** The narrowest view, in meters. */
const MIN_WIDTH_M = 3;

const middle = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const distance = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Drag to pan, wheel or pinch to zoom, and a press that did not move is a click. */
function usePanZoom(props: {
  readonly home: Box;
  readonly maxWidth: number;
  readonly box: Box | undefined;
  readonly onBox: (box: Box) => void;
  readonly onClick: (at: P) => void;
}): SVGAttributes<SVGSVGElement> {
  // Kept in a ref too, so several events before the next render build on each other.
  const view = useRef(props.box ?? props.home);
  view.current = props.box ?? props.home;
  const pointers = useRef(new Map<number, P>());
  const press = useRef<{ at: P; moved: boolean }>({ at: [0, 0], moved: false });
  const apply = (change: Change): void => {
    view.current = change(view.current);
    props.onBox(view.current);
  };
  const zoom = (el: Element, at: P, factor: number): void => {
    const screen = el.getBoundingClientRect();
    apply((b) => zoomBox(b, planPoint(b, screen, at), factor, MIN_WIDTH_M, props.maxWidth));
  };
  const pan = (el: Element, from: P, to: P): void => {
    const screen = el.getBoundingClientRect();
    apply((b) => {
      const s = pixelsPerMeter(b, screen);
      return { ...b, x: b.x - (to[0] - from[0]) / s, y: b.y - (to[1] - from[1]) / s };
    });
  };
  const end = (id: number): void => {
    pointers.current.delete(id);
  };
  return {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      const at: P = [e.clientX, e.clientY];
      e.currentTarget.setPointerCapture(e.pointerId);
      pointers.current.set(e.pointerId, at);
      press.current = { at, moved: pointers.current.size > 1 };
    },
    onPointerMove: (e) => {
      const from = pointers.current.get(e.pointerId);
      if (!from) return;
      const to: P = [e.clientX, e.clientY];
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
      if (other) {
        pointers.current.set(e.pointerId, to);
        pan(e.currentTarget, middle(from, other), middle(to, other));
        const spread = distance(to, other);
        if (spread > 0) zoom(e.currentTarget, middle(to, other), distance(from, other) / spread);
        return;
      }
      if (!press.current.moved && distance(press.current.at, to) < DRAG_PX) return;
      press.current.moved = true;
      pointers.current.set(e.pointerId, to);
      pan(e.currentTarget, from, to);
    },
    onPointerUp: (e) => {
      if (!pointers.current.has(e.pointerId)) return;
      end(e.pointerId);
      if (press.current.moved || pointers.current.size > 0) return;
      const screen = e.currentTarget.getBoundingClientRect();
      props.onClick(planPoint(view.current, screen, [e.clientX, e.clientY]));
    },
    onPointerCancel: (e) => {
      end(e.pointerId);
    },
    onWheel: (e) => {
      e.preventDefault();
      // A trackpad pinch arrives as a wheel with Ctrl and small steps; some wheels count lines.
      const step = e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (e.ctrlKey ? 0.01 : 0.0015);
      zoom(e.currentTarget, [e.clientX, e.clientY], Math.exp(step));
    },
  };
}

/** The floor map that can be dragged and zoomed, and reports which room was clicked (SCR-742). */
export function FloorViewport(props: {
  readonly plan: Blueprint;
  readonly floor: PlanFloor;
  /** What shows before any drag or zoom. */
  readonly home: Box;
  readonly box: Box | undefined;
  readonly onBox: (box: Box) => void;
  readonly highlight: ReadonlySet<string>;
  readonly flash: string | undefined;
  /** The clicked space, or undefined for a click outside every space. */
  readonly onClick: (spaceId: string | undefined) => void;
}): JSX.Element {
  const { floor } = props;
  const box = props.box ?? props.home;
  const handlers = usePanZoom({
    home: props.home,
    maxWidth: boxOf(floorPoints(floor), 1).w * 2,
    box: props.box,
    onBox: props.onBox,
    onClick: (at) => {
      props.onClick(spaceAt(floor, at));
    },
  });
  return (
    <FloorSvg
      plan={props.plan}
      floor={floor}
      viewBox={`${String(box.x)} ${String(box.y)} ${String(box.w)} ${String(box.h)}`}
      highlight={props.highlight}
      flash={props.flash}
      handlers={handlers}
    />
  );
}
