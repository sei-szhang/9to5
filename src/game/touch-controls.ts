/**
 * Touch on the 3D view. A tap walks or uses, as a click does. In the third person a drag turns the
 * camera and two fingers pinch to zoom. In first person a finger that lands on the left half holds
 * a floating joystick there, and any other finger looks around (SCR-2470). Each finger is followed
 * by its own pointer id, so moving and looking work together.
 */
import { signal } from "@preact/signals";
import type { Vec2 } from "../core";

/** The joystick's feel. */
export const STICK_CONFIG = {
  /** How far the knob travels from the base (CSS px, before the UI scale). */
  radiusPx: 48,
  /** Share of the radius within which an axis stays at zero. */
  deadZone: 0.15,
  /** A finger that stays this close to where it landed has not dragged. */
  slopPx: 10,
  /** The longest press on the joystick's half that still counts as a tap. */
  tapMs: 300,
} as const;

/** The joystick on screen, in client pixels. Off, it keeps its place while it fades. */
export interface StickView {
  readonly on: boolean;
  readonly base: Vec2;
  readonly knob: Vec2;
}

/** The joystick as the HUD draws it. */
export const stickView = signal<StickView>({ on: false, base: [0, 0], knob: [0, 0] });

/**
 * The base and knob for a finger at `finger`: a finger past the rim drags the base along, so that
 * turning back answers at once.
 */
export function followFinger(base: Vec2, finger: Vec2, radius: number): [Vec2, Vec2] {
  const dx = finger[0] - base[0];
  const dy = finger[1] - base[1];
  const len = Math.hypot(dx, dy);
  if (len <= radius) return [base, [dx, dy]];
  const knob: Vec2 = [(dx / len) * radius, (dy / len) * radius];
  return [[finger[0] - knob[0], finger[1] - knob[1]], knob];
}

/** The deflection for a knob offset: x right, y up, each −1..1, with the dead zone. */
export function stickAxes(knob: Vec2, radius: number): Vec2 {
  const axis = (v: number): number =>
    Math.abs(v / radius) < STICK_CONFIG.deadZone ? 0 : v / radius;
  return [axis(knob[0]), axis(0 - knob[1])];
}

const released = new Set<() => void>();

/** Lets go of the joystick, as when a window opens: a thumb still down must not keep walking. */
export function releaseSticks(): void {
  for (const release of released) release();
}

/** What touches on the 3D view do. */
export interface TouchHooks {
  firstPerson(): boolean;
  tap(x: number, y: number): void;
  /** The view is dragged by this many screen pixels. */
  drag(dx: number, dy: number): void;
  endDrag(): void;
  /** Positive zooms out, as a wheel step does. */
  zoom(steps: number): void;
  joystick(x: number, y: number): void;
}

interface Finger {
  x: number;
  y: number;
  readonly startX: number;
  readonly startY: number;
  dragging: boolean;
}

interface Stick {
  readonly id: number;
  readonly startX: number;
  readonly startY: number;
  readonly downMs: number;
  readonly radius: number;
  base: Vec2;
  moved: boolean;
}

class Touches {
  /** The fingers that are not on the joystick. */
  private readonly fingers = new Map<number, Finger>();
  /** The one finger that drags the view and may tap. */
  private viewer: number | undefined;
  private pinch: number | undefined;
  private stick: Stick | undefined;

  constructor(
    private readonly canvas: HTMLElement,
    private readonly hooks: TouchHooks,
  ) {}

  down(e: PointerEvent): void {
    const first = this.hooks.firstPerson();
    if (first && !this.stick && this.onStickSide(e.clientX)) {
      this.press(e);
      return;
    }
    const x = e.clientX;
    const y = e.clientY;
    this.fingers.set(e.pointerId, { x, y, startX: x, startY: y, dragging: false });
    if (first) this.viewer ??= e.pointerId;
    else if (this.fingers.size === 1) this.viewer = e.pointerId;
    else {
      this.viewer = undefined;
      this.pinch = this.spread();
    }
  }

  move(e: PointerEvent): void {
    if (this.stick?.id === e.pointerId) {
      this.push(this.stick, e);
      return;
    }
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x;
    const dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    if (!this.hooks.firstPerson() && this.fingers.size >= 2 && this.pinch !== undefined) {
      const now = this.spread();
      if (now > 0 && this.pinch > 0) this.hooks.zoom(Math.log(this.pinch / now) / Math.log(1.1));
      this.pinch = now;
    } else if (this.viewer === e.pointerId) {
      if (dragged(f.startX, f.startY, e)) f.dragging = true;
      if (f.dragging) this.hooks.drag(dx, dy);
    }
  }

  up(e: PointerEvent): void {
    const tapped = e.type === "pointerup";
    const s = this.stick;
    if (s?.id === e.pointerId) {
      this.release();
      if (tapped && !s.moved && performance.now() - s.downMs < STICK_CONFIG.tapMs)
        this.hooks.tap(e.clientX, e.clientY);
      return;
    }
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    this.fingers.delete(e.pointerId);
    if (this.fingers.size < 2) this.pinch = undefined;
    // In first person every finger off the joystick may tap; the dragging one only if it stayed.
    const mayTap = this.hooks.firstPerson() || this.viewer === e.pointerId;
    if (this.viewer === e.pointerId) {
      this.viewer = undefined;
      if (f.dragging) this.hooks.endDrag();
    }
    if (tapped && mayTap && !f.dragging && !dragged(f.startX, f.startY, e))
      this.hooks.tap(e.clientX, e.clientY);
  }

  release(): void {
    if (!this.stick) return;
    this.stick = undefined;
    this.hooks.joystick(0, 0);
    stickView.value = { ...stickView.value, on: false };
  }

  private onStickSide(x: number): boolean {
    const r = this.canvas.getBoundingClientRect();
    return x < r.left + r.width / 2;
  }

  private press(e: PointerEvent): void {
    const style = getComputedStyle(this.canvas);
    const scale = Number.parseFloat(style.getPropertyValue("--ui-joystick")) || 1;
    const base: Vec2 = [e.clientX, e.clientY];
    this.stick = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      downMs: performance.now(),
      radius: STICK_CONFIG.radiusPx * scale,
      base,
      moved: false,
    };
    stickView.value = { on: true, base, knob: [0, 0] };
  }

  private push(s: Stick, e: PointerEvent): void {
    if (dragged(s.startX, s.startY, e)) s.moved = true;
    const [base, knob] = followFinger(s.base, [e.clientX, e.clientY], s.radius);
    s.base = base;
    stickView.value = { on: true, base, knob };
    if (s.moved) this.hooks.joystick(...stickAxes(knob, s.radius));
  }

  private spread(): number {
    const [a, b] = [...this.fingers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }
}

function dragged(startX: number, startY: number, e: PointerEvent): boolean {
  return Math.hypot(e.clientX - startX, e.clientY - startY) > STICK_CONFIG.slopPx;
}

/** Listens on the 3D view; returns what undoes it. */
export function bindTouchControls(canvas: HTMLElement, hooks: TouchHooks): () => void {
  const touches = new Touches(canvas, hooks);
  const onTouch = (e: Event): void => {
    const p = e as PointerEvent;
    if (p.pointerType !== "touch") return;
    if (p.type === "pointerdown") touches.down(p);
    else if (p.type === "pointermove") touches.move(p);
    else touches.up(p);
  };
  const types = ["pointerdown", "pointermove", "pointerup", "pointercancel"];
  for (const type of types) canvas.addEventListener(type, onTouch);
  const release = (): void => {
    touches.release();
  };
  released.add(release);
  return () => {
    release();
    released.delete(release);
    for (const type of types) canvas.removeEventListener(type, onTouch);
  };
}
