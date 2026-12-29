import { type FirstPersonInput } from "../first-person";
import { applyKey, directionFor, noKeys } from "../input";
import { bindTouchControls, releaseSticks } from "../touch-controls";
import { SessionUse } from "./use";

/** Keyboard, mouse and touch input. */
export abstract class SessionInput extends SessionUse {
  /** Implemented in the view layer. */
  protected abstract fpInput(): FirstPersonInput;

  protected pushMoveDir(): void {
    const dir = this.fp
      ? this.fp.moveDir(this.fpInput())
      : directionFor(this.keys, this.renderer.yaw());
    if (dir[0] === this.lastDir[0] && dir[1] === this.lastDir[1]) return;
    // Turning in first person changes the direction a little every frame; skip tiny changes.
    const turned =
      Math.abs(dir[0] - this.lastDir[0]) + Math.abs(dir[1] - this.lastDir[1]) < 0.01 &&
      (dir[0] !== 0 || dir[1] !== 0);
    if (this.fp && turned) return;
    this.lastDir = dir;
    this.queue.push({ t: "MoveDir", tick: this.sim.tick, dir, hurry: true });
    if (dir[0] !== 0 || dir[1] !== 0) {
      this.options.onManual?.();
      this.route = undefined;
      this.toFace = undefined;
    }
  }

  /** Whether a walk is under way, stairs and elevators included. */
  get walking(): boolean {
    return (
      this.route !== undefined ||
      this.sim.entities.path.has(this.sim.player) ||
      this.sim.transition.phase !== "idle"
    );
  }

  /** Right-button drag turns the camera around the player (SCR-019). */
  private bindRotate(): void {
    const canvas = this.options.canvas;
    const listen = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
    ): void => {
      canvas.addEventListener(type, fn);
      this.cleanups.push(() => {
        canvas.removeEventListener(type, fn);
      });
    };
    listen("contextmenu", (e) => {
      e.preventDefault();
    });
    listen("pointerdown", (e) => {
      if (e.button !== 2) return;
      this.rotateFromX = e.clientX;
      this.rotateFromY = e.clientY;
      if (this.fp) this.fp.looking = true;
      canvas.setPointerCapture(e.pointerId);
    });
    listen("pointermove", (e) => {
      if (this.rotateFromX === undefined) return;
      this.dragView(e.clientX - this.rotateFromX, e.clientY - (this.rotateFromY ?? e.clientY));
      this.rotateFromX = e.clientX;
      this.rotateFromY = e.clientY;
    });
    const stop = (e: PointerEvent): void => {
      if (e.button !== 2 && e.type === "pointerup") return;
      this.endDrag();
    };
    listen("pointerup", stop);
    listen("pointercancel", stop);
    listen("lostpointercapture", () => {
      this.endDrag();
    });
  }

  /**
   * A view drag: turns the third-person camera around the player, or looks around in first
   * person (right button held, SCR-049).
   */
  private dragView(dxPx: number, dyPx: number): void {
    if (this.fp) {
      this.toFace = undefined;
      this.fp.looking = true;
      this.fp.look(dxPx * this.rotationSpeed, dyPx * this.rotationSpeed);
    } else this.renderer.rotateByDrag(dxPx * this.rotationSpeed);
  }

  private endDrag(): void {
    this.rotateFromX = undefined;
    this.rotateFromY = undefined;
    if (this.fp) this.fp.looking = false;
  }

  /** Touch (human feedback): see `touch-controls.ts`. */
  private bindTouch(): void {
    this.cleanups.push(
      bindTouchControls(this.options.canvas, {
        firstPerson: () => this.fp !== undefined,
        tap: (x, y) => {
          this.clickAt(x, y);
        },
        drag: (dx, dy) => {
          this.dragView(dx, dy);
        },
        endDrag: () => {
          if (this.fp) this.fp.looking = false;
        },
        zoom: (steps) => {
          this.renderer.zoomBy(steps);
        },
        joystick: (x, y) => {
          this.joystick = this.fp ? [x, y] : [0, 0];
        },
      }),
    );
  }

  protected bindInput(): void {
    const canvas = this.options.canvas;
    const on = <K extends keyof WindowEventMap>(
      target: EventTarget,
      type: K,
      fn: (e: WindowEventMap[K]) => void,
    ): void => {
      target.addEventListener(type, fn as EventListener);
      this.cleanups.push(() => {
        target.removeEventListener(type, fn as EventListener);
      });
    };
    on(window, "keydown", (e) => {
      if (this.keysLocked || isTyping(e)) return;
      if (applyKey(this.keys, e.code, true, this.fp !== undefined)) {
        e.preventDefault();
        this.pushMoveDir();
      }
    });
    on(window, "keyup", (e) => {
      if (applyKey(this.keys, e.code, false, this.fp !== undefined)) this.pushMoveDir();
    });
    on(window, "blur", () => {
      Object.assign(this.keys, noKeys());
      releaseSticks();
      this.pushMoveDir();
    });
    this.bindRotate();
    this.bindTouch();
    on(canvas, "pointerdown", (e) => {
      if (e.button !== 0 || e.pointerType === "touch") return;
      this.cursorScreen = [e.clientX, e.clientY];
      this.holding = !this.clickAt(e.clientX, e.clientY);
      this.lastHoldMs = performance.now();
    });
    on(window, "pointerup", () => {
      this.holding = false;
    });
    on(canvas, "pointermove", (e) => {
      this.cursorScreen = [e.clientX, e.clientY];
      const rect = canvas.getBoundingClientRect();
      this.cursorPlan = this.renderer.pick(e.clientX - rect.left, e.clientY - rect.top).floorPoint;
    });
    on(canvas, "wheel", (e) => {
      e.preventDefault();
      if (!this.fp) this.renderer.zoomBy(Math.sign(e.deltaY));
    });
    // A click on the minimap opens the full-floor map; it no longer walks there.
    // On click, not pointerdown: a tap's click would otherwise land on the map just opened.
    on(this.options.minimap, "click", () => {
      this.options.onOpenMap?.();
    });
  }
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return t?.tagName === "INPUT" || t?.tagName === "TEXTAREA" || t?.tagName === "SELECT";
}
