/** Just enough of a browser to run a play session in Node: canvases, a window and a document. */
import { vi } from "vitest";

/** A 2D context that accepts everything and draws nothing. */
export function fakeContext(): CanvasRenderingContext2D {
  const values: Record<string | symbol, unknown> = {};
  const gradient = { addColorStop: () => undefined };
  const results: Record<string, unknown> = {
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    createPattern: {},
    getImageData: { data: new Uint8ClampedArray(4), width: 1, height: 1 },
  };
  return new Proxy(values, {
    get: (own, key) => {
      if (key in own) return own[key];
      if (key === "measureText") return (text: string) => ({ width: text.length * 6 });
      return () => results[String(key)];
    },
  }) as unknown as CanvasRenderingContext2D;
}

/** A canvas with listeners, a size and a context. */
export class FakeCanvas extends EventTarget {
  width = 300;
  height = 200;
  clientWidth = 300;
  clientHeight = 200;
  readonly style: Record<string, string> = {};
  private readonly context = fakeContext();

  getContext(): CanvasRenderingContext2D {
    return this.context;
  }

  getBoundingClientRect(): DOMRect {
    return { left: 0, top: 0, width: 300, height: 200 } as DOMRect;
  }

  setPointerCapture(): void {
    /* A fake pointer is never lost. */
  }
}

/** A picture that loads only when a test calls `onload`. */
export class FakeImage {
  width = 64;
  height = 64;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
}

/** An event with the fields a handler reads. */
export function event(type: string, fields: Record<string, unknown> = {}): Event {
  return Object.assign(new Event(type, { cancelable: true }), fields);
}

/** The window and document as stubbed globals; `vi.unstubAllGlobals()` takes them away. */
export function stubBrowser(): { window: EventTarget; document: { hidden: boolean } } {
  const window = Object.assign(new EventTarget(), { devicePixelRatio: 2 });
  const document = { hidden: false, createElement: () => new FakeCanvas() };
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", document);
  vi.stubGlobal("Path2D", Object);
  vi.stubGlobal("Image", FakeImage);
  return { window, document };
}
