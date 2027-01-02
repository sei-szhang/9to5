import { afterEach, describe, expect, it, vi } from "vitest";
import { off, watchOff } from "./why";

/** As much of a button and its popup as the popup code touches; there is no DOM here. */
function page() {
  const attributes = new Map([["data-why", "Ready in 10 min."]]);
  const tips: { textContent: string; shown: boolean }[] = [];
  const heard = new Map<string, (e: unknown) => void>();
  let changed = (): void => undefined;
  const box = () => ({ top: 10, bottom: 30, left: 10, width: 40, height: 20 });
  const button = {
    getAttribute: (name: string) => attributes.get(name) ?? null,
    closest: (selector: string): unknown => (selector === "dialog" ? null : button),
    contains: (node: unknown) => node === button,
    getBoundingClientRect: box,
  };
  const body = { append: () => undefined };
  vi.stubGlobal("window", { innerHeight: 600, innerWidth: 800 });
  vi.stubGlobal("document", {
    body,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    createElement: () => {
      const tip = {
        textContent: "",
        shown: true,
        style: {},
        setAttribute: () => undefined,
        getBoundingClientRect: box,
        remove: () => {
          tip.shown = false;
        },
      };
      tips.push(tip);
      return tip;
    },
  });
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(fn: () => void) {
        changed = fn;
      }
      observe = (): void => undefined;
      disconnect = (): void => undefined;
    },
  );
  const doc = {
    addEventListener: (type: string, fn: (e: unknown) => void) => heard.set(type, fn),
    removeEventListener: (type: string) => heard.delete(type),
  } as unknown as Document;
  const point = (type: string, pointerType = "mouse") => {
    heard.get(type)?.({ target: button, relatedTarget: null, pointerType });
  };
  return {
    attributes,
    tips,
    doc,
    point,
    change: () => {
      changed();
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("why a button is off", () => {
  it("leaves a countdown out of the browser's tooltip, which would stand still", () => {
    expect(off(false)).toEqual({});
    expect(off("Locked.")).toMatchObject({ title: "Locked." });
    expect(off("Ready in 10 min.", true)).toMatchObject({ title: "", "data-ticks": true });
  });

  it("counts down in the popup while the pointer is on the button", () => {
    const p = page();
    const stop = watchOff(p.doc);
    p.point("pointerover", "touch");
    expect(p.tips).toHaveLength(0);
    p.point("pointerover");
    expect(p.tips[0]?.textContent).toBe("Ready in 10 min.");
    p.attributes.set("data-why", "Ready in 9 min.");
    p.change();
    expect(p.tips[0]?.textContent).toBe("Ready in 9 min.");
    p.point("pointerout");
    expect(p.tips[0]?.shown).toBe(false);
    p.point("pointerover");
    p.attributes.delete("data-why");
    p.change();
    expect(p.tips[1]?.shown).toBe(false);
    stop();
  });
});
