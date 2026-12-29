import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  bindTouchControls,
  followFinger,
  releaseSticks,
  stickAxes,
  stickView,
  type TouchHooks,
} from "./touch-controls";

describe("the floating joystick (SCR-2470)", () => {
  it("lets the base follow a finger past the rim", () => {
    expect(followFinger([0, 0], [30, 0], 48)).toEqual([
      [0, 0],
      [30, 0],
    ]);
    expect(followFinger([0, 0], [100, 0], 48)).toEqual([
      [52, 0],
      [48, 0],
    ]);
  });

  it("has a small dead zone, and up is forward", () => {
    expect(stickAxes([5, -48], 48)).toEqual([0, 1]);
    expect(stickAxes([24, 0], 48)).toEqual([0.5, 0]);
  });
});

describe("touch on the 3D view", () => {
  let canvas: HTMLElement;
  let undo: () => void;
  let first: boolean;
  const calls = {
    tap: vi.fn<TouchHooks["tap"]>(),
    drag: vi.fn<TouchHooks["drag"]>(),
    zoom: vi.fn<TouchHooks["zoom"]>(),
    joystick: vi.fn<TouchHooks["joystick"]>(),
  };
  const touch = (type: string, pointerId: number, x: number, y: number): void => {
    const e = { pointerType: "touch", pointerId, clientX: x, clientY: y };
    canvas.dispatchEvent(Object.assign(new Event(type), e));
  };

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "" }));
    first = true;
    canvas = Object.assign(new EventTarget(), {
      getBoundingClientRect: () => ({ left: 0, width: 400 }),
    }) as unknown as HTMLElement;
    undo = bindTouchControls(canvas, {
      ...calls,
      firstPerson: () => first,
      endDrag: vi.fn<TouchHooks["endDrag"]>(),
    });
  });
  afterEach(() => {
    undo();
    vi.unstubAllGlobals();
  });

  it("puts the joystick where the left thumb lands, while the right one looks", () => {
    touch("pointerdown", 1, 80, 600);
    expect(stickView.value).toMatchObject({ on: true, base: [80, 600] });
    touch("pointerdown", 2, 300, 500);
    touch("pointermove", 1, 80, 552);
    touch("pointermove", 2, 330, 500);
    expect(calls.joystick).toHaveBeenLastCalledWith(0, 1);
    expect(calls.drag).toHaveBeenLastCalledWith(30, 0);
    touch("pointerup", 1, 80, 552);
    expect(calls.joystick).toHaveBeenLastCalledWith(0, 0);
    expect(stickView.value.on).toBe(false);
    touch("pointerdown", 3, 120, 700);
    expect(stickView.value).toMatchObject({ on: true, base: [120, 700] });
    expect(calls.tap).not.toHaveBeenCalled();
  });

  it("counts a quick press on the left half as a tap, and a long one as nothing", () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    touch("pointerdown", 1, 80, 600);
    touch("pointerup", 1, 82, 600);
    expect(calls.tap).toHaveBeenCalledWith(82, 600);
    touch("pointerdown", 2, 80, 600);
    now.mockReturnValue(2000);
    touch("pointerup", 2, 80, 600);
    expect(calls.tap).toHaveBeenCalledTimes(1);
  });

  it("lets go when a window opens", () => {
    touch("pointerdown", 1, 80, 600);
    touch("pointermove", 1, 80, 500);
    releaseSticks();
    expect(calls.joystick).toHaveBeenLastCalledWith(0, 0);
    calls.joystick.mockClear();
    touch("pointermove", 1, 80, 400);
    expect(calls.joystick).not.toHaveBeenCalled();
  });

  it("has no joystick in third person: one finger turns, two pinch", () => {
    first = false;
    touch("pointerdown", 1, 80, 600);
    touch("pointermove", 1, 110, 600);
    expect(calls.drag).toHaveBeenLastCalledWith(30, 0);
    touch("pointerdown", 2, 300, 600);
    touch("pointermove", 2, 400, 600);
    expect(calls.zoom).toHaveBeenCalled();
    touch("pointerup", 2, 400, 600);
    touch("pointerup", 1, 110, 600);
    expect(calls.joystick).not.toHaveBeenCalled();
    expect(calls.tap).not.toHaveBeenCalled();
  });
});
