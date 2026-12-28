import { describe, expect, it } from "vitest";
import { holdPageZoom } from "./page-zoom";

function fakeWindow(touchPoints = 5) {
  const document = Object.assign(new EventTarget(), {
    classes: new Set<string>(),
    documentElement: {
      classList: {
        toggle: (name: string, on?: boolean): boolean => {
          if (on) document.classes.add(name);
          else document.classes.delete(name);
          return on === true;
        },
      },
    },
  });
  const visualViewport = Object.assign(new EventTarget(), { scale: 1 });
  return { document, visualViewport, navigator: { maxTouchPoints: touchPoints } };
}

/** Sends an event and says whether the browser's default was cancelled. */
function blocked(target: EventTarget, type: string, fingers?: number): boolean {
  const event = new Event(type, { cancelable: true });
  if (fingers !== undefined) {
    Object.defineProperty(event, "touches", { value: { length: fingers } });
  }
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

describe("holdPageZoom", () => {
  it("cancels a pinch of the page, and leaves one finger to scroll", () => {
    const win = fakeWindow();
    holdPageZoom(win);
    expect(blocked(win.document, "gesturestart")).toBe(true);
    expect(blocked(win.document, "gesturechange")).toBe(true);
    expect(blocked(win.document, "touchmove", 2)).toBe(true);
    expect(blocked(win.document, "touchmove", 1)).toBe(false);
  });

  it("lets a page that is zoomed all the same be pinched back", () => {
    const win = fakeWindow();
    holdPageZoom(win);
    win.visualViewport.scale = 2;
    win.visualViewport.dispatchEvent(new Event("resize"));
    expect(win.document.classes.has("page-zoomed")).toBe(true);
    expect(blocked(win.document, "gesturestart")).toBe(false);
    expect(blocked(win.document, "touchmove", 2)).toBe(false);
    win.visualViewport.scale = 1;
    win.visualViewport.dispatchEvent(new Event("resize"));
    expect(win.document.classes.has("page-zoomed")).toBe(false);
    expect(blocked(win.document, "touchmove", 2)).toBe(true);
  });

  it("leaves a desktop trackpad alone, and stops when asked", () => {
    const desktop = fakeWindow(0);
    holdPageZoom(desktop);
    expect(blocked(desktop.document, "gesturestart")).toBe(false);
    const phone = fakeWindow();
    holdPageZoom(phone)();
    expect(blocked(phone.document, "gesturestart")).toBe(false);
  });
});
